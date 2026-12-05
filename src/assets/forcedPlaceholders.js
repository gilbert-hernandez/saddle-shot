// `?placeholders=key1,key2` (development builds only): use placeholders for these keys even when
// their art is delivered, so the placeholder path stays testable once every file is in (SS-17).

/**
 * The manifest keys the page asks to keep as placeholders; empty in production builds.
 * @param {string} search the page's query string
 * @param {boolean} dev
 * @param {Set<string>} known every manifest key; unknown names are ignored
 * @returns {Set<string>}
 */
export function forcedPlaceholders(search, dev, known) {
  if (!dev) return new Set();
  const raw = new URLSearchParams(search).get('placeholders') ?? '';
  return new Set(
    raw
      .split(',')
      .map((k) => k.trim())
      .filter((k) => known.has(k)),
  );
}
