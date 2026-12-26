import fs from "node:fs";
import path from "node:path";
import { CatalogValidationError, validateCatalog } from "@/engine/validate";
import { box } from "./config";
import { itemSchema, type ToolRecord } from "./schema";

export type LoadedToolRecord = ToolRecord & { icon: string };

let cache: LoadedToolRecord[] | null = null;

function loadIconMap(): Map<string, string> {
  const directory = path.join(process.cwd(), "public", "icons");
  const map = new Map<string, string>();
  if (!fs.existsSync(directory)) return map;
  for (const name of fs.readdirSync(directory).sort()) {
    const ext = path.extname(name);
    if (!ext) continue;
    const slug = name.slice(0, -ext.length);
    if (!map.has(slug)) {
      map.set(slug, `/icons/${name}`);
    }
  }
  return map;
}

export function loadItems(): LoadedToolRecord[] {
  if (cache) return cache;
  const directory = path.join(process.cwd(), "data", "tools");
  const sources = fs
    .readdirSync(directory)
    .filter((name) => name.endsWith(".json"))
    .sort();
  const items = sources.map((name) => {
    try {
      return JSON.parse(fs.readFileSync(path.join(directory, name), "utf8")) as unknown;
    } catch {
      throw new CatalogValidationError([`${name}: invalid JSON`]);
    }
  });
  const validated = validateCatalog({ items, schema: itemSchema, config: box, sources });
  const icons = loadIconMap();
  const enriched = validated.map((item) => ({
    ...item,
    icon: icons.get(item.slug) ?? "",
  }));
  cache = enriched;
  return enriched;
}
