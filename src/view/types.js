// Shared shapes for the course view pieces.

/**
 * What every view piece is built with.
 * @typedef {object} ViewContext
 * @property {number} x0 the playfield's left edge on screen
 * @property {import('../core/course.js').Course} course the course being ridden
 */

/**
 * What every view piece gets each frame.
 * @typedef {object} Frame
 * @property {number} now scene time, ms
 * @property {number} scrolled the engine's distance in px
 * @property {{top: number, bottom: number}} view the world y range the camera shows
 */

export {};
