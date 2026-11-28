// A 32-bit FNV-1a hash of a value's JSON, pure integer math, to compare results across machines.

/**
 * @param {unknown} value plain JSON data
 * @returns {number} uint32
 */
export function hashJson(value) {
  const text = JSON.stringify(value);
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193) >>> 0;
  }
  return hash;
}
