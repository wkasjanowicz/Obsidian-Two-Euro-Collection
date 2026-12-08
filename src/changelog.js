/*
 * Change history of a coin, kept in its note as the change_log property:
 * a list of { date, field, from, to }, newest first. It records the changes
 * made in the coin editors and to the cover, not the data that
 * synchronization with Numista refreshes (prices, mintage).
 */

import { tx, isTrue, toNum, localDateTime } from './utils.js';
import { readSets } from './sets.js';

/** @typedef {import('./types').ChangeEntry} ChangeEntry */

/** Most entries kept in a note; older ones are dropped. */
export const CHANGE_LOG_LIMIT = 30;

/*
 * Fields whose changes are recorded and how their values are compared.
 * Notes are long, so only the fact that they changed is recorded.
 */
/** @type {Record<string, 'bool' | 'number' | 'text' | 'list' | 'hidden'>} */
export const CHANGE_FIELDS = {
  owned: 'bool',
  quantity: 'number',
  acquisition_date: 'text',
  acquisition_price: 'number',
  acquisition_currency: 'text',
  condition: 'text',
  notes: 'hidden',
  title: 'text',
  title_custom: 'text',
  coin_type: 'text',
  mint_mark: 'text',
  country: 'text',
  year: 'text',
  reference_year: 'text',
  cover_locked: 'bool',
  own_cover: 'bool',
  sets: 'list',
};

/**
 * @param {'bool' | 'number' | 'text' | 'list' | 'hidden'} kind
 * @param {unknown} value
 * @returns {boolean | number | string}
 */
const normalize = (kind, value) => {
  if (kind === 'bool') return isTrue(value);
  if (kind === 'number') return toNum(value) ?? '';
  if (kind === 'list') return readSets(value).join(', ');
  return tx(value);
};

/**
 * The recorded fields that differ between two versions of the frontmatter.
 * @param {Record<string, unknown>} before
 * @param {Record<string, unknown>} after
 * @returns {Omit<ChangeEntry, 'date'>[]}
 */
export function diffCoinFields(before, after) {
  /** @type {Omit<ChangeEntry, 'date'>[]} */
  const changes = [];
  for (const [field, kind] of Object.entries(CHANGE_FIELDS)) {
    const from = normalize(kind, before[field]),
      to = normalize(kind, after[field]);
    if (from === to) continue;
    changes.push(kind === 'hidden' ? { field } : { field, from, to });
  }
  return changes;
}

/**
 * Adds entries at the top of frontmatter.change_log.
 * @param {Record<string, unknown>} frontmatter
 * @param {Omit<ChangeEntry, 'date'>[]} entries
 * @param {Date} [date]
 */
export function addChangeLog(frontmatter, entries, date = new Date()) {
  if (!entries.length) return;
  /** @type {unknown[]} */
  const previous = Array.isArray(frontmatter.change_log) ? frontmatter.change_log : [];
  const stamp = localDateTime(date);
  frontmatter.change_log = [
    ...entries.map((entry) => ({ date: stamp, ...entry })),
    ...previous,
  ].slice(0, CHANGE_LOG_LIMIT);
}

/**
 * Entries of a note's change_log that have the expected shape.
 * @param {unknown} value
 * @returns {ChangeEntry[]}
 */
export function readChangeLog(value) {
  if (!Array.isArray(value)) return [];
  /** @type {ChangeEntry[]} */
  const entries = [];
  for (const item of /** @type {unknown[]} */ (value)) {
    if (!item || typeof item !== 'object') continue;
    const entry = /** @type {Record<string, unknown>} */ (item),
      field = tx(entry.field);
    if (!field) continue;
    /** @type {ChangeEntry} */
    const clean = { date: tx(entry.date), field };
    for (const key of /** @type {const} */ (['from', 'to'])) {
      const v = entry[key];
      if (typeof v === 'boolean' || typeof v === 'number' || typeof v === 'string') clean[key] = v;
    }
    entries.push(clean);
  }
  return entries;
}
