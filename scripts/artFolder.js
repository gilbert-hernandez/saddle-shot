// Reads src/assets/img/ for the art check (SS-17). Used by `npm run art` and the release check.
import { readdirSync, readFileSync } from 'node:fs';
import { checkArt } from '../src/assets/artCheck.js';
import { MANIFEST } from '../src/assets/manifest.js';

export const ART_DIR = new URL('../src/assets/img/', import.meta.url);

/** Every PNG in the art folder, name -> bytes. */
export function readArtFolder(dir = ART_DIR) {
  const files = {};
  for (const name of readdirSync(dir).filter((n) => n.toLowerCase().endsWith('.png'))) {
    files[name] = readFileSync(new URL(name, dir));
  }
  return files;
}

/** The art folder checked against the manifest. */
export const artReport = () => checkArt(MANIFEST, readArtFolder());
