// Checks delivered art files against the manifest (SS-17). Pure: no Phaser, no file system. The
// caller reads src/assets/img/ and passes each file's bytes; scripts/art.js, the release check and
// tests/artCheck.test.js all use it.

/** @typedef {import('./manifest.js').AssetEntry} AssetEntry */

const SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

/**
 * A PNG's width and height from its IHDR chunk, or null if the bytes aren't a PNG.
 * @param {Uint8Array} bytes
 * @returns {{width: number, height: number} | null}
 */
export function pngSize(bytes) {
  if (bytes.length < 24) return null;
  if (SIGNATURE.some((b, i) => bytes[i] !== b)) return null;
  // The first chunk must be IHDR: length (4 bytes), then the type at 12..15.
  if (String.fromCharCode(bytes[12], bytes[13], bytes[14], bytes[15]) !== 'IHDR') return null;
  const u32 = (at) => ((bytes[at] << 24) | (bytes[at + 1] << 16) | (bytes[at + 2] << 8) | bytes[at + 3]) >>> 0;
  return { width: u32(16), height: u32(20) };
}

/** The size a delivered file must have: the strip of every frame side by side. @param {AssetEntry} e */
export const expectedSize = (e) => ({ width: e.frameWidth * e.frames, height: e.frameHeight });

/**
 * @typedef {object} ArtReport
 * @property {Record<string, {delivered: string[], missing: string[]}>} byTicket manifest files per Art ticket
 * @property {string[]} missing every manifest file not delivered
 * @property {string[]} problems readable problems; empty when every delivered file is right
 */

/**
 * Compare the art folder with the manifest.
 * @param {AssetEntry[]} manifest
 * @param {Record<string, Uint8Array>} files file name -> bytes, for every PNG in the folder
 * @returns {ArtReport}
 */
export function checkArt(manifest, files) {
  /** @type {ArtReport['byTicket']} */
  const byTicket = {};
  const missing = [];
  const problems = [];
  const declared = new Set(manifest.map((e) => e.file));

  for (const name of Object.keys(files).sort()) {
    if (!declared.has(name)) problems.push(`${name}: unknown file (not in the manifest; check the spelling)`);
  }
  for (const entry of manifest) {
    const ticket = (byTicket[entry.ticket] ??= { delivered: [], missing: [] });
    const bytes = files[entry.file];
    if (!bytes) {
      ticket.missing.push(entry.file);
      missing.push(entry.file);
      continue;
    }
    ticket.delivered.push(entry.file);
    const size = pngSize(bytes);
    const want = expectedSize(entry);
    if (!size) problems.push(`${entry.file}: not a PNG`);
    else if (size.width !== want.width || size.height !== want.height) {
      const frames = entry.frames > 1 ? ` (${entry.frames} frames of ${entry.frameWidth}×${entry.frameHeight})` : '';
      problems.push(
        `${entry.file}: wrong size: ${size.width}×${size.height}, expected ${want.width}×${want.height}${frames}`,
      );
    }
  }
  return { byTicket, missing, problems };
}
