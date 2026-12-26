import { describe, expect, it } from "vitest";
import { z } from "zod";
import type { BoxConfig } from "./types";
import { CatalogValidationError, validateCatalog } from "./validate";
import { faviconSrc, initials, inkForHex } from "./text";

const schema = z
  .object({
    id: z.string().min(1),
    slug: z.string().min(1),
    name: z.string().min(1),
    kind: z.string().min(1),
    url: z.string().min(1),
  })
  .strict();

const box: BoxConfig = {
  id: "validate",
  site: { name: "Validate", shortName: "Validate", tagline: "t", description: "d" },
  item: {
    noun: { one: "item", other: "items" },
    idField: "id",
    slugField: "slug",
    sortField: "name",
    path: "/items",
  },
  search: { fields: ["name"], placeholder: "Search" },
  labels: [
    {
      field: "kind",
      label: "Kind",
      type: "string",
      control: "checkboxes",
      vocabulary: "kinds",
    },
  ],
  card: { titleField: "name", subtitleField: "name" },
  detail: {
    titleField: "name",
    subtitleField: "name",
    bodyField: "name",
    linkField: "url",
    linkLabel: "Open",
    meta: [],
  },
  collections: [],
  library: { path: "/box", label: "My box" },
  vocabularies: { kinds: [{ id: "alpha", label: "Alpha" }] },
};

const good = { id: "one", slug: "one", name: "One", kind: "alpha", url: "https://one.example" };

describe("validateCatalog", () => {
  it("accepts records that match the schema and vocabulary", () => {
    expect(validateCatalog({ items: [good], schema, config: box, sources: ["one.json"] })).toEqual([
      good,
    ]);
  });

  it("reports duplicate ids, unknown labels, and filename mismatches", () => {
    expect(() =>
      validateCatalog({
        items: [good, { ...good, id: "two", slug: "two", kind: "missing" }, { ...good, slug: "again" }],
        schema,
        config: box,
        sources: ["one.json", "wrong.json", "again.json"],
      }),
    ).toThrow(CatalogValidationError);
    try {
      validateCatalog({
        items: [good, { ...good, id: "two", slug: "two", kind: "missing" }, { ...good, slug: "again" }],
        schema,
        config: box,
        sources: ["one.json", "wrong.json", "again.json"],
      });
    } catch (error) {
      expect(error).toBeInstanceOf(CatalogValidationError);
      const issues = (error as CatalogValidationError).issues.join("\n");
      expect(issues).toContain("duplicate");
      expect(issues).toContain("missing");
      expect(issues).toContain("filename");
    }
  });

  it("rejects unknown keys", () => {
    expect(schema.safeParse({ ...good, extra: true }).success).toBe(false);
  });
});

describe("marks", () => {
  it("builds initials and only trusts https favicons", () => {
    expect(initials("GitHub Copilot")).toBe("GC");
    expect(initials("n8n")).toBe("N8");
    expect(faviconSrc("https://cursor.com/docs")).toBe("https://cursor.com/favicon.ico");
    expect(faviconSrc("http://cursor.com")).toBeNull();
    expect(faviconSrc("not a url")).toBeNull();
  });

  it("picks WCAG 2.1 higher-contrast ink for tricky mid-tone colors", () => {
    const lum = (hex: string) => {
      const c = (i: number) => {
        const v = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
        return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * c(1) + 0.7152 * c(3) + 0.0722 * c(5);
    };
    const ratio = (a: string, b: string) => {
      const la = lum(a);
      const lb = lum(b);
      return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
    };

    for (const bg of [
      "#FF0000",
      "#10B981",
      "#00C4CC",
      "#D97706",
      "#10A37F",
      "#6366F1",
      "#238636",
      "#000000",
      "#FFFFFF",
    ]) {
      const ink = inkForHex(bg);
      expect(["#05070a", "#ffffff"]).toContain(ink);
      const other = ink === "#05070a" ? "#ffffff" : "#05070a";
      expect(ratio(bg, ink)).toBeGreaterThanOrEqual(ratio(bg, other));
      expect(ratio(bg, ink)).toBeGreaterThanOrEqual(4.5);
    }

    expect(inkForHex("#000000")).toBe("#ffffff");
    expect(inkForHex("#FFFFFF")).toBe("#05070a");
    expect(inkForHex("#10B981")).toBe("#05070a");
    expect(inkForHex("#00C4CC")).toBe("#05070a");
    expect(inkForHex("#D97706")).toBe("#05070a");
    expect(inkForHex("#10A37F")).toBe("#05070a");
    expect(inkForHex("#FF0000")).toBe("#05070a");
  });
});
