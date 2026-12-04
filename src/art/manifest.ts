/**
 * Art manifest. Every picture in the scene is a hand-painted image or frame
 * sequence dropped into src/assets/art/. Nothing is drawn in code.
 *
 *   src/assets/art/<name>/01.webp, 02.webp, ...   a frame sequence
 *   src/assets/art/<name>.webp                    a single still
 *
 * See src/assets/art/README.md for the full list of names and sizes.
 */

const modules = import.meta.glob('../assets/art/**/*.{png,webp,avif}', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

const collator = new Intl.Collator('en', { numeric: true });
const registry = new Map<string, string[]>();

for (const [path, url] of Object.entries(modules).sort(([a], [b]) => collator.compare(a, b))) {
  const rel = path.split('/assets/art/')[1];
  const parts = rel.split('/');
  const name = parts.length > 1 ? parts.slice(0, -1).join('/') : parts[0].replace(/\.[^.]+$/, '');
  const list = registry.get(name) ?? [];
  list.push(url);
  registry.set(name, list);
}

/** Frame URLs for an art name, in play order. Empty when no art was supplied. */
export function frames(name: string): string[] {
  return registry.get(name) ?? [];
}

export function hasArt(name: string): boolean {
  return registry.has(name);
}

/** How many numbered variants exist for a prefix: stone-1, stone-2, ... */
export function variantCount(prefix: string): number {
  let n = 0;
  while (registry.has(`${prefix}-${n + 1}`)) n++;
  return n;
}

/** Stable variant name for an entry id, e.g. "stone-3", or null when none were supplied. */
export function variantFor(prefix: string, id: string): string | null {
  const n = variantCount(prefix);
  if (n === 0) return null;
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return `${prefix}-${(h % n) + 1}`;
}

const preloaded = new Set<string>();
/** Warm the browser cache so frame changes never flicker. */
export function preload(name: string): void {
  if (preloaded.has(name)) return;
  preloaded.add(name);
  for (const url of frames(name)) {
    const img = new Image();
    img.src = url;
  }
}
