import { Notice, TFile } from 'obsidian';
import { computeStats, sortRows } from '../collection.js';
import { EUROPE_MAP } from '../map/europe.js';
import { countryName, tx } from '../utils.js';
import { coinMotif } from './export.js';

/** @typedef {import('../types').CoinRow} CoinRow */

/** Longest side of the coin thumbnails in the page, in pixels. */
const THUMB_SIZE = 120;

/** @param {unknown} value */
const esc = (value) =>
  tx(value).replace(
    /[&<>"']/g,
    (ch) =>
      /** @type {Record<string, string>} */ ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      })[ch]
  );

const PAGE_CSS = `
:root{--bg:#fff;--panel:#f6f6f4;--line:#e2e2dd;--text:#1f1f1c;--muted:#6b6b66;--green:#1f9d55;--empty:#dcdcd6;color-scheme:light dark}
@media (prefers-color-scheme:dark){:root{--bg:#1c1c1b;--panel:#252524;--line:#3a3a38;--text:#e9e9e4;--muted:#a3a39c;--green:#3fcf7a;--empty:#3a3a38}}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--text);font:15px/1.45 system-ui,-apple-system,"Segoe UI",sans-serif}
main{max-width:1100px;margin:0 auto;padding:28px 18px 40px}
h1{font-size:1.7rem;margin:0 0 4px}
h2{font-size:1.15rem;margin:28px 0 10px}
.meta,.muted{color:var(--muted);font-size:.85rem}
.summary{display:flex;align-items:baseline;gap:12px;margin:18px 0 6px;font-size:1.25rem;font-weight:650;font-variant-numeric:tabular-nums}
.bar{height:8px;border-radius:4px;background:var(--empty);overflow:hidden}
.bar i{display:block;height:100%;background:var(--green)}
.top{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:24px;align-items:start}
@media (max-width:760px){.top{grid-template-columns:1fr}}
svg{display:block;width:100%;height:auto}
.land{fill:var(--empty);stroke:var(--bg);stroke-width:.6}
.c{fill:color-mix(in srgb,var(--green) var(--l),var(--bg));stroke:var(--bg);stroke-width:.8}
.c.none{fill:var(--empty)}
.dot{stroke:var(--muted);stroke-width:1.2}
.legend{display:flex;gap:6px;align-items:center;justify-content:center;font-size:.72rem;color:var(--muted)}
.ramp{width:110px;height:8px;border-radius:4px;background:linear-gradient(to right,color-mix(in srgb,var(--green) 15%,var(--bg)),var(--green))}
table{width:100%;border-collapse:collapse;font-size:.85rem;font-variant-numeric:tabular-nums}
td{padding:3px 0;border-bottom:1px solid var(--line)}
td.n{text-align:right;white-space:nowrap;padding-left:10px;color:var(--muted)}
td.b{width:45%;padding-left:10px}
.filters{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0 0}
.filters button{font:inherit;font-size:.85rem;padding:4px 12px;border-radius:14px;border:1px solid var(--line);background:var(--panel);color:var(--text);cursor:pointer}
.filters button[aria-pressed=true]{border-color:var(--green);background:color-mix(in srgb,var(--green) 18%,var(--panel))}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:10px}
figure{margin:0;padding:8px;border-radius:8px;background:var(--panel);border:1px solid var(--line);text-align:center}
figure .pic,figure .ph{display:block;width:84px;height:84px;margin:0 auto 6px;background:center/contain no-repeat}
figure .ph{border-radius:50%;background:var(--empty)}
figure.missing .pic,figure.missing .ph{opacity:.35;filter:grayscale(1)}
figure.owned{border-color:color-mix(in srgb,var(--green) 55%,var(--line))}
figcaption{font-size:.74rem;line-height:1.3}
figcaption b{display:block;font-size:.8rem}
.mark{color:var(--green);font-weight:700}
body[data-show=owned] figure.missing,body[data-show=missing] figure.owned{display:none}
body[data-show=owned] section.country.no-owned,body[data-show=missing] section.country.no-missing{display:none}
footer{margin-top:36px;color:var(--muted);font-size:.75rem;text-align:center}
`;

const PAGE_SCRIPT = `
document.querySelectorAll('.filters button').forEach(function (b) {
  b.addEventListener('click', function () {
    document.body.dataset.show = b.dataset.show;
    document.querySelectorAll('.filters button').forEach(function (o) {
      o.setAttribute('aria-pressed', String(o === b));
    });
  });
});
`;

/*
 * A one-file web page of the collection to share: progress, the map of
 * Europe, progress by country and every coin with a small picture, owned
 * coins highlighted. It leaves out prices, purchases and notes.
 */
/** @satisfies {ThisType<import('../types').TwoEuroPlugin>} */
export const shareMethods = {
  async exportHtmlPage() {
    const { rows, scope } = this.exportScope();
    if (!rows.length) {
      new Notice(this.t('notice.exportNone'));
      return null;
    }
    if (!(await this.confirm(this.t('confirm.exportHtml', { count: rows.length })))) return null;
    const progress = this.progressNotice(
      this.t('notice.htmlProgress', { current: 0, total: rows.length })
    );
    try {
      const html = await this.buildHtmlPage(rows, scope, (current) =>
        progress.setMessage(this.t('notice.htmlProgress', { current, total: rows.length }))
      );
      await this.ensureStructure();
      const date = new Date().toISOString().slice(0, 10);
      const path = `${this.join(this.root(), this.t('export.fileHtml', { date }))}.html`;
      const existing = this.app.vault.getAbstractFileByPath(path);
      if (existing instanceof TFile) await this.app.vault.modify(existing, html);
      else await this.app.vault.create(path, html);
      progress.setMessage(this.t('notice.htmlDone', { name: path.split('/').pop() || path }));
      window.setTimeout(() => progress.hide(), 10000);
      return { path, count: rows.length };
    } catch (error) {
      progress.hide();
      throw error;
    }
  },

  /**
   * @param {CoinRow[]} rows
   * @param {string} scope
   * @param {(current: number) => void} [onProgress]
   */
  async buildHtmlPage(rows, scope, onProgress = () => {}) {
    const locale = this.getLanguage() === 'pl' ? 'pl' : 'en',
      lang = this.getLanguage(),
      stats = computeStats(rows, locale),
      percent = (/** @type {number} */ owned, /** @type {number} */ total) =>
        total ? Math.round((owned / total) * 100) : 0,
      date = new Date().toLocaleDateString(lang),
      title = this.t('share.title');

    /** @type {Map<string, { owned: number, total: number }>} */
    const byCountry = new Map();
    for (const row of rows) {
      const name = countryName(row.country),
        entry = byCountry.get(name) || { owned: 0, total: 0 };
      entry.total++;
      if (row.owned) entry.owned++;
      byCountry.set(name, entry);
    }
    /** @param {string | undefined} country */
    const countryShape = (country) => {
      const entry = country ? byCountry.get(country) : null;
      if (!country) return { cls: 'land', style: '', tip: '' };
      if (!entry) return { cls: 'c none', style: '', tip: esc(country) };
      const share = entry.owned / entry.total;
      return {
        cls: 'c',
        style: ` style="--l:${Math.round(15 + share * 85)}%"`,
        tip: `${esc(country)}: ${entry.owned} / ${entry.total} (${percent(entry.owned, entry.total)}%)`,
      };
    };
    const map = [
      `<svg viewBox="0 0 ${EUROPE_MAP.width} ${EUROPE_MAP.height}" role="img" aria-label="${esc(this.t('stats.map'))}">`,
      ...EUROPE_MAP.shapes.map((shape) => {
        const s = countryShape(shape.country);
        return `<path d="${shape.d}" class="${s.cls}"${s.style}>${s.tip ? `<title>${s.tip}</title>` : ''}</path>`;
      }),
      ...EUROPE_MAP.dots.map((dot) => {
        const s = countryShape(dot.country);
        return `<circle cx="${dot.x}" cy="${dot.y}" r="6" class="${s.cls} dot"${s.style}><title>${s.tip}</title></circle>`;
      }),
      '</svg>',
    ].join('');

    const countryRows = stats.byCountry
      .map(
        (item) =>
          `<tr><td>${esc(item.key)}</td><td class="b"><div class="bar"><i style="width:${percent(item.owned, item.total)}%"></i></div></td><td class="n">${item.owned} / ${item.total}</td></tr>`
      )
      .join('');

    // Coins by country, then year; pictures are shared between coins with the same cover.
    const coins = sortRows(rows, 'countryAsc', locale),
      referenceIndex = this.buildReferenceCoverIndex(this.getRows());
    /** @type {Map<string, Promise<string>>} */
    const thumbs = new Map();
    // Each picture is written once, as a CSS class, even when coins share a cover.
    /** @type {Map<string, string>} */
    const pictureClasses = new Map();
    /** @type {Map<string, string[]>} */
    const sections = new Map();
    /** @type {Map<string, { owned: number, total: number }>} */
    const sectionCounts = new Map();
    for (let i = 0; i < coins.length; i++) {
      const row = coins[i];
      if (i % 25 === 0) onProgress(i);
      const country = countryName(row.country);
      const image = await this.coverThumbnail(row, referenceIndex, thumbs);
      const caption = [
        `<b>${esc(row.year)}${row.mint_mark ? ` · ${esc(row.mint_mark)}` : ''}</b>`,
        esc(coinMotif(this.coinTitle(row))),
        row.owned ? `<span class="mark">✓</span>` : '',
      ].join(' ');
      if (image && !pictureClasses.has(image)) pictureClasses.set(image, `p${pictureClasses.size}`);
      const figure = `<figure class="${row.owned ? 'owned' : 'missing'}">${
        image ? `<div class="pic ${pictureClasses.get(image)}"></div>` : '<div class="ph"></div>'
      }<figcaption>${caption}</figcaption></figure>`;
      if (!sections.has(country)) sections.set(country, []);
      sections.get(country)?.push(figure);
      const count = sectionCounts.get(country) || { owned: 0, total: 0 };
      count.total++;
      if (row.owned) count.owned++;
      sectionCounts.set(country, count);
    }
    onProgress(coins.length);
    const coinSections = [...sections.entries()]
      .map(([country, figures]) => {
        const count = sectionCounts.get(country) || { owned: 0, total: 0 };
        const cls = [
          'country',
          count.owned ? '' : 'no-owned',
          count.owned === count.total ? 'no-missing' : '',
        ]
          .filter(Boolean)
          .join(' ');
        return `<section class="${cls}"><h2>${esc(country)} <span class="muted">${count.owned} / ${count.total}</span></h2><div class="grid">${figures.join('')}</div></section>`;
      })
      .join('');

    const all = percent(stats.owned, stats.total);
    return `<!DOCTYPE html>
<html lang="${esc(lang)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<style>${PAGE_CSS}${[...pictureClasses.entries()]
      .map(([image, cls]) => `figure .pic.${cls}{background-image:url("${image}")}`)
      .join('\n')}</style>
</head>
<body data-show="all">
<main>
<h1>${esc(title)}</h1>
<div class="meta">${esc(this.t('export.scope', { scope }))} · ${esc(this.t('share.generated', { date }))}</div>
<div class="summary"><span>${stats.owned} / ${stats.total}</span><span class="muted">${all}%</span></div>
<div class="bar"><i style="width:${all}%"></i></div>
<div class="top">
<section><h2>${esc(this.t('stats.map'))}</h2>${map}
<div class="legend"><span>0%</span><span class="ramp"></span><span>100%</span></div></section>
<section><h2>${esc(this.t('stats.byCountry'))}</h2><table>${countryRows}</table></section>
</div>
<h2>${esc(this.t('share.coins'))}</h2>
<div class="filters">
<button type="button" data-show="all" aria-pressed="true">${esc(this.t('share.showAll'))}</button>
<button type="button" data-show="owned" aria-pressed="false">${esc(this.t('share.showOwned'))}</button>
<button type="button" data-show="missing" aria-pressed="false">${esc(this.t('share.showMissing'))}</button>
</div>
${coinSections}
<footer>${esc(this.t('share.footer'))}</footer>
</main>
<script>${PAGE_SCRIPT}</script>
</body>
</html>
`;
  },

  /**
   * A small picture of the coin's cover (or its reference cover) as a data
   * URL, or '' when there is none or it cannot be drawn.
   * @param {CoinRow} row
   * @param {Map<string, CoinRow[]>} referenceIndex
   * @param {Map<string, Promise<string>>} cache
   * @returns {Promise<string>}
   */
  async coverThumbnail(row, referenceIndex, cache) {
    const resolution = this.resolveDisplayCover(row, referenceIndex),
      source = this.localPath(row) && this.coverSrc(row) ? row : resolution.source,
      path = source ? this.localPath(source) : '';
    if (!path) return '';
    if (!cache.has(path)) {
      cache.set(
        path,
        (async () => {
          try {
            const file = this.app.vault.getAbstractFileByPath(path);
            if (!(file instanceof TFile)) return '';
            const image = await this.loadImageFromArrayBuffer(
              await this.app.vault.readBinary(file)
            );
            const scale = Math.min(
              1,
              THUMB_SIZE / Math.max(image.naturalWidth, image.naturalHeight)
            );
            const canvas = activeDocument.createElement('canvas');
            canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
            canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
            canvas.getContext('2d')?.drawImage(image, 0, 0, canvas.width, canvas.height);
            const webp = canvas.toDataURL('image/webp', 0.8);
            return webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/png');
          } catch {
            return '';
          }
        })()
      );
    }
    return (await cache.get(path)) || '';
  },
};
