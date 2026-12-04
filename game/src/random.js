// A small seeded random source, so ?seed=N replays the same garden every time.
export function createRandom(seed) {
  let state = (seed >>> 0) || 1;
  return {
    /** A float in [0, 1). */
    next() {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state / 4294967296;
    },
    /** An integer in [0, count). */
    int(count) {
      return Math.floor(this.next() * count);
    },
    /** One element of `items`, uniformly. */
    pick(items) {
      return items[this.int(items.length)];
    },
  };
}
