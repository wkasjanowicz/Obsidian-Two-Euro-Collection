/*
 * Data quality of the collection: problems found in the coin notes, grouped
 * by kind. The checks only read; fixing is done by the plugin.
 */

import { coinIdentityKey, toNum, tx } from './utils.js';

/** @typedef {import('./types').CoinRow} CoinRow */

/**
 * @typedef {object} QualityIssue
 * @property {string} kind
 * @property {CoinRow[]} rows coins with this problem (for duplicates: every copy)
 * @property {import('obsidian').TFile[]} [files] notes that are not coins (kind notCoin)
 */

/** Order of the kinds in the report: the most serious first. */
export const QUALITY_KINDS = [
  'notCoin',
  'duplicate',
  'unknownCountry',
  'badYear',
  'ownedNoQuantity',
  'purchaseNotOwned',
  'badDate',
  'suspiciousPrice',
  'brokenCover',
  'noCover',
  'noNumista',
  'noPrice',
  'spaces',
  'noAdded',
];

/** Kinds the plugin can fix by itself. */
export const FIXABLE_KINDS = ['duplicate', 'ownedNoQuantity', 'spaces', 'noAdded'];

/** Text properties checked for spaces at the start or end. */
export const TRIMMED_FIELDS = ['country', 'title', 'title_custom', 'mint_mark', 'year'];

/** A purchase price this many times the Numista UNC price is reported. */
export const SUSPICIOUS_FACTOR = 5;

/**
 * @param {object} input
 * @param {CoinRow[]} input.rows coins of the collection
 * @param {import('obsidian').TFile[]} input.notCoins notes in the coins folder that are not coins
 * @param {(row: CoinRow) => Record<string, unknown>} input.frontmatter raw properties of a coin
 * @param {(row: CoinRow) => 'exact' | 'reference' | 'missing' | 'own'} input.coverStatus
 * @param {(row: CoinRow) => boolean} input.coverBroken the cover link points to no file
 * @param {string[]} input.countries known countries
 * @param {Date} [input.today]
 * @returns {QualityIssue[]} kinds with at least one problem, in QUALITY_KINDS order
 */
export function findQualityIssues({
  rows,
  notCoins,
  frontmatter,
  coverStatus,
  coverBroken,
  countries,
  today = new Date(),
}) {
  /** @type {Map<string, CoinRow[]>} */
  const found = new Map(QUALITY_KINDS.map((kind) => [kind, []]));
  const add = (/** @type {string} */ kind, /** @type {CoinRow} */ row) =>
    found.get(kind)?.push(row);
  const known = new Set(countries.map((name) => name.toLowerCase()));
  const lastYear = today.getFullYear() + 1;
  const todayText = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

  /** @type {Map<string, CoinRow[]>} */
  const identities = new Map();
  for (const row of rows) {
    const key = coinIdentityKey(row);
    identities.set(key, [...(identities.get(key) || []), row]);

    const fm = frontmatter(row);
    if (!known.has(row.country.toLowerCase())) add('unknownCountry', row);
    const year = Number(row.year);
    if (!/^\d{4}$/.test(row.year) || year < 1999 || year > lastYear) add('badYear', row);
    if (row.owned && !(Number(row.quantity) >= 1)) add('ownedNoQuantity', row);
    const price = toNum(row.acquisition_price);
    // A price of 0 is what new notes get by default, so it is not a purchase.
    if (!row.owned && ((price !== null && price > 0) || row.acquisition_date))
      add('purchaseNotOwned', row);
    if (row.acquisition_date) {
      const date = row.acquisition_date.slice(0, 10);
      if (
        !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
        !Number.isFinite(Date.parse(date)) ||
        date > todayText
      )
        add('badDate', row);
    }
    const unc = toNum(row.numismatic_value_unc);
    if (
      row.owned &&
      price !== null &&
      unc !== null &&
      unc > 0 &&
      (tx(row.acquisition_currency) || 'PLN') === (tx(row.numismatic_value_currency) || 'EUR') &&
      price > unc * SUSPICIOUS_FACTOR
    )
      add('suspiciousPrice', row);
    if (coverBroken(row)) add('brokenCover', row);
    else if (coverStatus(row) === 'missing') add('noCover', row);
    if (!row.numista_id) add('noNumista', row);
    else if (toNum(row.numismatic_value_unc) === null) add('noPrice', row);
    if (
      TRIMMED_FIELDS.some((field) => {
        const value = fm[field];
        return typeof value === 'string' && value !== value.trim();
      })
    )
      add('spaces', row);
    if (!Number.isFinite(Date.parse(tx(fm.added)))) add('noAdded', row);
  }
  for (const copies of identities.values())
    if (copies.length > 1) found.get('duplicate')?.push(...copies);

  /** @type {QualityIssue[]} */
  const issues = [];
  for (const kind of QUALITY_KINDS) {
    if (kind === 'notCoin') {
      if (notCoins.length) issues.push({ kind, rows: [], files: notCoins });
      continue;
    }
    const list = found.get(kind) || [];
    if (list.length) issues.push({ kind, rows: list });
  }
  return issues;
}
