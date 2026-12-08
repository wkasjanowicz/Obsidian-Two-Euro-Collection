/*
 * Sets: the user's own groups of coins inside the collection, e.g. "Castles"
 * or "For sale". A coin lists its sets in the sets property; a coin can be
 * in several sets. Filtering by a set gives it its own progress, statistics,
 * exports and web page.
 */

import { tx } from './utils.js';

/** Filter value for coins that are in no set. */
export const NO_SET = '__none__';

/**
 * Set names of a coin: a list or comma-separated text, trimmed, without
 * empty names and repeats (letter case ignored).
 * @param {unknown} value
 * @returns {string[]}
 */
export function readSets(value) {
  const items = Array.isArray(value) ? value : tx(value).split(',');
  /** @type {string[]} */
  const sets = [];
  for (const item of /** @type {unknown[]} */ (items)) {
    const name = tx(item).replace(/\s+/g, ' ');
    if (name && !sets.some((s) => s.toLowerCase() === name.toLowerCase())) sets.push(name);
  }
  return sets;
}

/**
 * Every set used in the collection with its progress, alphabetically.
 * @param {import('./types').CoinRow[]} rows
 * @param {string} [locale]
 * @returns {{ name: string, owned: number, total: number }[]}
 */
export function collectSets(rows, locale) {
  /** @type {Map<string, { name: string, owned: number, total: number }>} */
  const sets = new Map();
  for (const row of rows)
    for (const name of row.sets || []) {
      const key = name.toLowerCase();
      const entry = sets.get(key) || { name, owned: 0, total: 0 };
      entry.total++;
      if (row.owned) entry.owned++;
      sets.set(key, entry);
    }
  return [...sets.values()].sort((a, b) => a.name.localeCompare(b.name, locale));
}

/**
 * @param {import('./types').CoinRow} row
 * @param {string} set a set name or NO_SET
 */
export function inSet(row, set) {
  const sets = row.sets || [];
  if (set === NO_SET) return !sets.length;
  return sets.some((name) => name.toLowerCase() === set.toLowerCase());
}
