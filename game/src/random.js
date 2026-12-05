// Letter Grove v2 — seeded randomness.
// One small deterministic generator (mulberry32) so a `?seed=N` board is the
// same board every time it is opened, and the Daily Seed is one board a day.

/** A deterministic random function from an integer seed. */
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** An integer in [0, n). */
export function rngInt(rng, n) {
  return Math.floor(rng() * n);
}

/** One element of an array, uniformly. */
export function rngPick(rng, items) {
  return items[rngInt(rng, items.length)];
}

/** A shuffled copy of an array (Fisher-Yates, seeded). */
export function rngShuffle(rng, items) {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = rngInt(rng, i + 1);
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

/** A letter from the English frequency bag (common letters sprout more). */
export function randomLetter(rng, bag) {
  return bag[rngInt(rng, bag.length)];
}

/** The Daily Seed number for a date: YYYYMMDD as an integer. */
export function dateSeed(year, month, day) {
  return year * 10000 + month * 100 + day;
}

/** Today's Daily Seed number, in local time. */
export function todaySeed() {
  const now = new Date();
  return dateSeed(now.getFullYear(), now.getMonth() + 1, now.getDate());
}
