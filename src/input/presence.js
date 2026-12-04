// Whether the player is at the game (SS-15): the window has focus and the page is visible, as far as
// the game's own events tell. Starts present and changes only on events the game sees, so a ride
// that starts while the player is away (the course intro moved on by itself) can open paused. Set
// up once, at boot, on the game's event emitter.

let away = false;

/**
 * Follow the game's focus and visibility events from now on. Returns a function that stops.
 * @param {{on: (name: string, fn: () => void) => unknown, off: (name: string, fn: () => void) => unknown}} events
 * @param {{BLUR: string, HIDDEN: string, FOCUS: string, VISIBLE: string}} names the event names
 */
export function trackPresence(events, { BLUR, HIDDEN, FOCUS, VISIBLE }) {
  away = false;
  const leave = () => {
    away = true;
  };
  const back = () => {
    away = false;
  };
  events.on(BLUR, leave);
  events.on(HIDDEN, leave);
  events.on(FOCUS, back);
  events.on(VISIBLE, back);
  return () => {
    events.off(BLUR, leave);
    events.off(HIDDEN, leave);
    events.off(FOCUS, back);
    events.off(VISIBLE, back);
  };
}

/** True when the window lost focus or the page was hidden, and neither has come back since. */
export function isAway() {
  return away;
}
