import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { checkArt, expectedSize, pngSize } from '../src/assets/artCheck.js';
import { MANIFEST, asset } from '../src/assets/manifest.js';

/** The first 24 bytes of a PNG of the given size (signature, then the IHDR chunk's start). */
function pngHeader(width, height) {
  const bytes = new Uint8Array(33);
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52]);
  const view = new DataView(bytes.buffer);
  view.setUint32(16, width);
  view.setUint32(20, height);
  return bytes;
}

/** Every PNG in the real art folder, name -> bytes. */
function artFolder() {
  const dir = new URL('../src/assets/img/', import.meta.url);
  const files = {};
  for (const name of readdirSync(dir).filter((n) => n.endsWith('.png'))) files[name] = readFileSync(new URL(name, dir));
  return files;
}

describe('pngSize', () => {
  it('reads width and height from the header', () => {
    expect(pngSize(pngHeader(128, 48))).toEqual({ width: 128, height: 48 });
    expect(pngSize(pngHeader(70000, 1))).toEqual({ width: 70000, height: 1 });
  });

  it('is null for anything that is not a PNG', () => {
    const wrongSignature = pngHeader(32, 32);
    wrongSignature[1] = 0x51;
    expect(pngSize(wrongSignature)).toBeNull();
    expect(pngSize(pngHeader(32, 32).slice(0, 20))).toBeNull();
    expect(pngSize(new TextEncoder().encode('GIF89a not a png at all, really'))).toBeNull();
  });
});

describe('checkArt', () => {
  const gallop = asset('rider_archer_gallop');

  it('expects the strip of every frame side by side', () => {
    expect(expectedSize(gallop)).toEqual({ width: 128, height: 48 });
  });

  it('reports missing files by ticket without calling them problems', () => {
    const report = checkArt(MANIFEST, {});
    expect(report.problems).toEqual([]);
    expect(report.missing).toHaveLength(MANIFEST.length);
    expect(report.byTicket['SS-22'].delivered).toEqual([]);
    expect(report.byTicket['SS-22'].missing).toContain('ss_rider_archer_gallop.png');
  });

  it('counts a right file as delivered', () => {
    const report = checkArt(MANIFEST, { [gallop.file]: pngHeader(128, 48) });
    expect(report.problems).toEqual([]);
    expect(report.byTicket['SS-22'].delivered).toEqual([gallop.file]);
    expect(report.missing).not.toContain(gallop.file);
  });

  it('names a wrong-size strip with the size it should have', () => {
    const { problems } = checkArt(MANIFEST, { [gallop.file]: pngHeader(96, 48) });
    expect(problems).toEqual(['ss_rider_archer_gallop.png: wrong size: 96×48, expected 128×48 (4 frames of 32×48)']);
  });

  it('names a misspelled file as unknown', () => {
    const { problems } = checkArt(MANIFEST, { 'ss_rider_archer_galop.png': pngHeader(128, 48) });
    expect(problems).toEqual(['ss_rider_archer_galop.png: unknown file (not in the manifest; check the spelling)']);
  });

  it('names a file that is not a PNG', () => {
    const { problems } = checkArt(MANIFEST, { [gallop.file]: new TextEncoder().encode('not a png') });
    expect(problems).toEqual(['ss_rider_archer_gallop.png: not a PNG']);
  });

  it('finds no problems in the delivered art', () => {
    expect(checkArt(MANIFEST, artFolder()).problems).toEqual([]);
  });
});
