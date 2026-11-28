// Generated stand-ins for art that isn't delivered yet: the declared size and frame count,
// registered under the real key, so game code behaves the same with or without the PNG.
// Each category has its own color AND shape, so the scaffold reads even in grayscale.

export const CATEGORY_COLORS = {
  rider: '#d97706',
  target: '#f5f5f4',
  obstacle: '#a16207',
  char: '#22d3ee',
  tile: '#4d7c0f',
  arrow: '#e7e5e4',
  fx: '#fde68a',
  ui: '#94a3b8',
};

/** Which shape each category's placeholder uses. */
export const CATEGORY_SHAPES = {
  rider: 'rider',
  target: 'rings',
  obstacle: 'crate',
  char: 'person',
  tile: 'tile',
  arrow: 'arrow',
  fx: 'burst',
  ui: 'panel',
};

/** Darken a #rrggbb color by `amount` (0..1). */
export function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const f = 1 - amount;
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(v * f));
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
}

const inEllipse = (x, y, cx, cy, rx, ry) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;

/**
 * Per-pixel tone of each shape in a w×h frame: null (transparent), 0 (main color) or 1 (dark).
 * Pixel (x, y) is sampled at its center.
 * @type {Record<string, (x: number, y: number, w: number, h: number) => (0 | 1 | null)>}
 */
const SHAPES = {
  // Concentric rings, alternating light and dark, with a dark center.
  rings(x, y, w, h) {
    const r = Math.min(w, h) / 2;
    const d = Math.hypot(x - w / 2, y - h / 2) / r;
    if (d > 1) return null;
    if (d < 0.2) return 1;
    return Math.floor(d * 5) % 2 === 0 ? 1 : 0;
  },
  // A horse seen from above (long body, head at the top) with a dark rider block across it.
  rider(x, y, w, h) {
    const cx = w / 2;
    if (y > h * 0.3 && y < h * 0.52 && Math.abs(x - cx) < w * 0.32) return 1; // rider and arms
    if (inEllipse(x, y, cx, h * 0.12, w * 0.12, h * 0.1)) return 1; // horse head
    if (inEllipse(x, y, cx, h * 0.58, w * 0.2, h * 0.4)) return 0; // horse body
    return null;
  },
  // A box with a dark border and a dark X.
  crate(x, y, w, h) {
    const b = Math.max(1, Math.round(Math.min(w, h) / 10));
    const [px, py] = [x / w, y / h];
    if (x < b || y < b || x > w - b || y > h - b) return 1;
    if (Math.abs(px - py) < 0.08 || Math.abs(px + py - 1) < 0.08) return 1;
    return 0;
  },
  // A dark round head over a light body.
  person(x, y, w, h) {
    if (inEllipse(x, y, w / 2, h * 0.25, w * 0.2, h * 0.2)) return 1;
    const half = w * (0.15 + 0.25 * ((y - h * 0.45) / (h * 0.55)));
    if (y >= h * 0.45 && Math.abs(x - w / 2) <= half) return 0;
    return null;
  },
  // A thin shaft, a triangular head at the top, dark fletching at the bottom.
  arrow(x, y, w, h) {
    const dx = Math.abs(x - w / 2);
    if (y < h * 0.3) return dx <= (w / 2) * (y / (h * 0.3)) ? 0 : null;
    if (y > h * 0.8) return dx <= w * 0.4 ? 1 : null;
    return dx <= Math.max(0.5, w * 0.1) ? 0 : null;
  },
  // A four-pointed star.
  burst(x, y, w, h) {
    const [dx, dy] = [Math.abs(x - w / 2) / (w / 2), Math.abs(y - h / 2) / (h / 2)];
    if (dx * dy * 6 + Math.min(dx, dy) * 0.5 > 0.6 || dx > 1 || dy > 1) return null;
    return dx + dy < 0.4 ? 1 : 0;
  },
  // Solid fill with a faint dark grid line on two edges, so tiled ground shows its tiles.
  tile(x, y) {
    return x < 1 || y < 1 ? 1 : 0;
  },
  // Solid fill with a 1 px dark border.
  panel(x, y, w, h) {
    return x < 1 || y < 1 || x >= w - 1 || y >= h - 1 ? 1 : 0;
  },
};

export const SHAPE_NAMES = Object.keys(SHAPES);

/**
 * Horizontal runs of equal tone filling `shape` in a w×h frame.
 * @param {string} shape one of SHAPE_NAMES
 * @param {number} w
 * @param {number} h
 * @returns {Array<{x: number, y: number, w: number, tone: 0 | 1}>}
 */
export function shapeSpans(shape, w, h) {
  const tone = SHAPES[shape] ?? SHAPES.panel;
  const spans = [];
  for (let y = 0; y < h; y++) {
    let start = 0;
    let current = tone(0.5, y + 0.5, w, h);
    for (let x = 1; x <= w; x++) {
      const t = x < w ? tone(x + 0.5, y + 0.5, w, h) : undefined;
      if (t === current) continue;
      if (current !== null) spans.push({ x: start, y, w: x - start, tone: current });
      start = x;
      current = t ?? null;
    }
  }
  return spans;
}

/** Small marks, one more per frame, so animation (or variants) can be told apart. */
function drawTicks(ctx, x, w, h, color, ticks) {
  const size = Math.max(1, Math.floor(Math.min(w, h) / 12));
  ctx.fillStyle = color;
  for (let t = 0; t < ticks && (t * 2 + 1) * size <= w - 2; t++)
    ctx.fillRect(x + 1 + t * size * 2, h - 1 - size, size, size);
}

/** The placeholder color for an entry. */
export function placeholderColor(entry) {
  return entry.color ?? CATEGORY_COLORS[entry.category] ?? '#ff00ff';
}

/** Draw a manifest entry's placeholder into a new canvas. */
export function drawPlaceholderCanvas(entry, doc = document) {
  const color = placeholderColor(entry);
  const tones = [color, shade(color, 0.55)];
  const shape = CATEGORY_SHAPES[entry.category] ?? 'panel';
  const { frameWidth: w, frameHeight: h } = entry;
  const spans = shapeSpans(shape, w, h);
  const canvas = doc.createElement('canvas');
  canvas.width = w * entry.frames;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  for (let i = 0; i < entry.frames; i++) {
    for (const s of spans) {
      ctx.fillStyle = tones[s.tone];
      ctx.fillRect(i * w + s.x, s.y, s.w, 1);
    }
    if (entry.type === 'spritesheet') drawTicks(ctx, i * w, w, h, shade(color, 0.8), i + 1);
  }
  return canvas;
}

/** Register a placeholder texture for `entry` in a Phaser scene's texture manager. */
export function createPlaceholder(scene, entry) {
  const canvas = drawPlaceholderCanvas(entry);
  if (entry.type === 'spritesheet') {
    const { frameWidth, frameHeight } = entry;
    scene.textures.addSpriteSheet(entry.key, canvas, { frameWidth, frameHeight });
  } else {
    scene.textures.addCanvas(entry.key, canvas);
  }
}
