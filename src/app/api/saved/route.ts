import { auth, clerkClient } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { clerkServerEnabled } from "@/auth/config";
import { box } from "@/boxes/aitoolbox/config";
import { loadItems } from "@/boxes/aitoolbox/load";
import { readValues } from "@/engine/access";
import { applySavedChange, readSaveBody, readSavedSlugs, readSavedVersion } from "@/engine/saved";
import { withUserLock } from "./user-lock";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const savedBox = { id: box.id, noun: box.item.noun };
const fetchMetadataHeaders = { Vary: "Sec-Fetch-Dest, Sec-Fetch-Mode, Sec-Fetch-Site" };

function jsonResponse(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: fetchMetadataHeaders });
}

function knownSlugs(): Set<string> {
  const slugs = new Set<string>();
  for (const item of loadItems()) {
    const slug = readValues(item, box.item.slugField)[0];
    if (slug) slugs.add(slug);
  }
  return slugs;
}

function signIn() {
  return jsonResponse({ error: "Sign in to save." }, 401);
}

export async function GET() {
  if (!clerkServerEnabled()) return signIn();
  try {
    const { userId } = await auth();
    if (!userId) return signIn();
    const user = await (await clerkClient()).users.getUser(userId);
    return jsonResponse({ slugs: readSavedSlugs(user.privateMetadata, box.id) });
  } catch {
    return jsonResponse({ error: "Could not load saved records." }, 500);
  }
}

export async function POST(request: Request) {
  if (request.headers.get("sec-fetch-site") === "cross-site") {
    return jsonResponse({ error: "Cross-site requests are not allowed." }, 403);
  }
  if (!clerkServerEnabled()) return signIn();
  const body = await request.json().catch(() => null);
  const parsed = readSaveBody(body);
  if ("error" in parsed) return jsonResponse(parsed, 400);
  try {
    const { userId } = await auth();
    if (!userId) return signIn();
    const known = knownSlugs();
    const client = await clerkClient();
    // replaceUserMetadata overwrites privateMetadata and has no compare-and-swap.
    // One process runs each user's read-modify-write to completion before the next
    // starts, so overlapping saves all persist. Other keys are copied from that read.
    const result = await withUserLock(userId, async () => {
      const user = await client.users.getUser(userId);
      const next = applySavedChange(user.privateMetadata, savedBox, parsed.slug, parsed.action, known);
      if ("error" in next) return next;
      const version = readSavedVersion(user.privateMetadata) + 1;
      await client.users.replaceUserMetadata(userId, {
        privateMetadata: { ...next.metadata, savedVersion: version },
      });
      return { slugs: next.slugs, version };
    });
    if ("error" in result) return jsonResponse(result, 400);
    return jsonResponse(result);
  } catch {
    return jsonResponse({ error: "Could not save." }, 500);
  }
}
