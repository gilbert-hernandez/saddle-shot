// Which sound files exist in src/assets/sfx/, mapped file name -> URL (SS-19). Like the art's
// src/assets/available.js, Vite resolves this at build time (hashed URLs in production).
const found = import.meta.glob('../assets/sfx/*.wav', { eager: true, query: '?url', import: 'default' });

export const AVAILABLE_SOUNDS = Object.fromEntries(
  Object.entries(found).map(([path, url]) => [path.replace('../assets/sfx/', ''), url]),
);
