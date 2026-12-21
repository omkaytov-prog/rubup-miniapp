import assetMap from "./asset-map.json";

const map = assetMap as Record<string, string>;

/** Resolve a source image URL to its locally downloaded copy. */
export function asset(url: string): string {
  return map[url] ?? url;
}
