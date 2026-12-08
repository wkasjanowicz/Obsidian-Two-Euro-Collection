import { tx } from '../utils.js';

/** Translation keys of the field labels shown in the change history. */
const FIELD_LABELS = /** @type {Record<string, string>} */ ({
  owned: 'coin.owned',
  quantity: 'coin.quantity',
  acquisition_date: 'coin.date',
  acquisition_price: 'coin.price',
  acquisition_currency: 'coin.currency',
  condition: 'coin.condition',
  notes: 'coin.notes',
  title: 'coin.title',
  title_custom: 'coin.customTitle',
  coin_type: 'coin.type',
  mint_mark: 'coin.mint',
  country: 'coin.country',
  year: 'coin.year',
  reference_year: 'coin.referenceYear',
  cover_locked: 'coin.coverLocked',
  own_cover: 'coin.ownCover',
  sets: 'coin.sets',
});

/**
 * 2026-12-07T23:20 shown in the language of the plugin.
 * @param {string} stamp
 * @param {string} locale
 */
export function formatChangeDate(stamp, locale) {
  const m = stamp.match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/);
  if (!m) return stamp;
  const date = new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0));
  try {
    return date.toLocaleString(locale, {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      ...(m[4] ? { hour: '2-digit', minute: '2-digit' } : {}),
    });
  } catch {
    return stamp;
  }
}

/**
 * One entry as a sentence, e.g. "I own this coin: no → yes".
 * @param {import('../types').ChangeEntry} entry
 * @param {(key: string) => string} t
 */
export function describeChange(entry, t) {
  if (entry.field === 'created') return t('changeLog.created');
  if (entry.field === 'cover') return t(`changeLog.cover.${tx(entry.to) || 'own'}`);
  const label = FIELD_LABELS[entry.field] ? t(FIELD_LABELS[entry.field]) : entry.field;
  if (!('to' in entry) && !('from' in entry)) return `${label}: ${t('changeLog.changed')}`;
  /** @param {unknown} value */
  const show = (value) => {
    if (typeof value === 'boolean') return t(value ? 'changeLog.yes' : 'changeLog.no');
    const text = tx(value);
    if (!text) return '—';
    if (entry.field === 'coin_type')
      return t(text === 'national' ? 'coin.national' : 'coin.commemorative');
    return text;
  };
  return `${label}: ${show(entry.from)} → ${show(entry.to)}`;
}
