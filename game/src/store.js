// Letter Grove v2 — tiny persistence.
// localStorage when a browser has it, an in-memory map otherwise (Node tests,
// or a browser that blocks storage): the game never crashes for lack of it.

const memory = new Map();

function storageAvailable() {
  try {
    return typeof localStorage !== 'undefined' && localStorage !== null;
  } catch {
    return false;
  }
}

/** Read a JSON value, or `fallback` when nothing is stored or it is corrupt. */
export function loadJson(key, fallback) {
  try {
    if (storageAvailable()) {
      const raw = localStorage.getItem(key);
      if (raw === null) return fallback;
      return JSON.parse(raw);
    }
    return memory.has(key) ? memory.get(key) : fallback;
  } catch {
    return fallback;
  }
}

/** Write a JSON value. Failures (private mode, quota) are swallowed. */
export function saveJson(key, value) {
  try {
    if (storageAvailable()) {
      localStorage.setItem(key, JSON.stringify(value));
    } else {
      memory.set(key, value);
    }
  } catch {
    // Storage is a nicety, never a crash.
  }
}
