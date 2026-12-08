import { Notice, TFile } from 'obsidian';
import { sortRows, toCsv, formatMoney, computeStats } from '../collection.js';
import { tx, toNum } from '../utils.js';

/** @type {Record<string, { title: string, file: string }>} */
const KINDS = {
  missing: { title: 'export.titleMissing', file: 'export.fileMissing' },
  owned: { title: 'export.titleOwned', file: 'export.fileOwned' },
  swap: { title: 'export.titleSwap', file: 'export.fileSwap' },
};

/** @typedef {import('../types').CoinRow} CoinRow */

/* A table cell: one line, with the Markdown table separator escaped. */
/** @param {unknown} value */
const cell = (value) =>
  tx(value)
    .replace(/\s*\r?\n\s*/g, ' ')
    .replace(/\|/g, '\\|');

/*
 * The motif without the "2 Euro (...)" wrapper that Numista titles carry:
 * "2 Euro (Louvre)" -> "Louvre".
 */
/** @param {string} title */
export const coinMotif = (title) => {
  const inner = tx(title)
    .replace(/^2\s*Euro\b\s*/i, '')
    .replace(/^\((.*)\)$/, '$1')
    .trim();
  return inner || tx(title);
};

/** @satisfies {ThisType<import('../types').TwoEuroPlugin>} */
export const exportMethods = {
  exportMissingCoins() {
    return this.exportCoinList('missing');
  },

  /*
   * Coins within the current country / year / type / search filters (the
   * owned / missing / swap mode is left to the export) and a label for it.
   */
  exportScope() {
    const state = this.getDashboardState();
    const scopeState = {
      ...state,
      mode: ['commemorative', 'national'].includes(state.mode) ? state.mode : 'all',
    };
    const scopeParts = [
      state.set ? this.setLabel(state.set) : '',
      state.country,
      state.year,
      state.searchText ? `"${state.searchText}"` : '',
    ]
      .concat(scopeState.mode !== 'all' ? [this.t(`filter.${scopeState.mode}`)] : [])
      .concat(state.cover ? [this.t(`filter.cover.${state.cover}`)] : [])
      .filter(Boolean);
    return {
      rows: this.filterRowsByState(this.getRows(), scopeState),
      scope: scopeParts.length ? scopeParts.join(' · ') : this.t('export.scopeAll'),
    };
  },

  /*
   * Writes the Markdown note and the CSV file next to each other in the
   * collection folder (replacing an export from the same day) and opens the note.
   */
  /**
   * @param {string} base
   * @param {string} markdown
   * @param {string} csv
   * @param {number} count
   */
  async writeExport(base, markdown, csv, count) {
    await this.ensureStructure();
    /**
     * @param {string} path
     * @param {string} content
     */
    const write = async (path, content) => {
      const existing = this.app.vault.getAbstractFileByPath(path);
      if (existing instanceof TFile) await this.app.vault.modify(existing, content);
      else await this.app.vault.create(path, content);
      return this.app.vault.getAbstractFileByPath(path);
    };
    const mdFile = await write(`${base}.md`, markdown);
    // BOM so that Excel opens the UTF-8 file with correct national characters.
    await write(`${base}.csv`, `\uFEFF${csv}`);
    const name = base.split('/').pop();
    new Notice(this.t('notice.exportDone', { count, md: `${name}.md`, csv: `${name}.csv` }));
    if (mdFile instanceof TFile && this.app.workspace.getLeaf)
      await this.app.workspace.getLeaf(true).openFile(mdFile);
    return { count, markdownPath: `${base}.md`, csvPath: `${base}.csv` };
  },

  /*
   * Writes a coin list (missing, owned or for swap; "list" is the
   * table of all coins, see exportCoinTable) within the current
   * country / year / type / search filters to a Markdown checklist and a CSV
   * file in the collection folder, then opens the Markdown note.
   */
  /**
   * @param {string} [kind]
   */
  async exportCoinList(kind = 'missing') {
    if (kind === 'list') return this.exportCoinTable();
    if (kind === 'shopping') return this.exportShoppingList();
    if (kind === 'html') return this.exportHtmlPage();
    const config = KINDS[kind] || KINDS.missing;
    const { rows, scope } = this.exportScope();
    const locale = this.getLanguage() === 'pl' ? 'pl' : 'en';
    /** @param {CoinRow} row */
    const quantity = (row) => Math.max(1, Number(row.quantity) || 1);
    /** @type {Record<string, (row: CoinRow) => boolean>} */
    const selectors = {
      missing: (row) => !row.owned,
      owned: (row) => row.owned,
      swap: (row) => row.owned && quantity(row) > 1,
    };
    const select = selectors[kind] || selectors.missing;
    const items = sortRows(rows.filter(select), 'countryAsc', locale);
    if (!items.length) {
      new Notice(this.t('notice.exportNone'));
      return null;
    }
    /** @param {CoinRow} row */
    const pieces = (row) =>
      kind === 'swap' ? quantity(row) - 1 : kind === 'owned' ? quantity(row) : null;
    const date = new Date().toISOString().slice(0, 10);
    /** @param {CoinRow} row */
    const typeLabel = (row) =>
      row.coin_type === 'national' ? this.t('coin.national') : this.t('coin.commemorative');

    const lines = [
      `# ${this.t(config.title)}`,
      '',
      this.t('export.scope', { scope }),
      this.t('export.generated', { date, count: items.length }),
      '',
    ];
    let currentCountry = null;
    for (const row of items) {
      if (row.country !== currentCountry) {
        currentCountry = row.country;
        const count = items.filter((item) => item.country === currentCountry).length;
        lines.push(`## ${currentCountry} (${count})`, '');
      }
      const parts = [row.year, this.coinTitle(row), typeLabel(row)];
      if (row.mint_mark) parts.push(row.mint_mark);
      if (pieces(row) !== null) parts.push(`×${pieces(row)}`);
      const link = row.numista_url ? ` · [Numista](${row.numista_url})` : '';
      lines.push(`- [ ] ${parts.join(' · ')}${link}`);
    }
    const markdown = `${lines.join('\n')}\n`;

    const header = this.t('export.columns').split(',');
    if (kind === 'owned') header.push(this.t('export.columnQuantity'));
    if (kind === 'swap') header.push(this.t('export.columnSpare'));
    const csv = toCsv(
      header,
      items.map((row) => {
        /** @type {unknown[]} */
        const record = [
          row.country,
          row.year,
          typeLabel(row),
          row.title,
          row.mint_mark,
          row.numista_id,
          row.numista_url,
        ];
        if (pieces(row) !== null) record.push(pieces(row));
        return record;
      })
    );

    const base = this.join(this.root(), this.t(config.file, { date }));
    return this.writeExport(base, markdown, csv, items.length);
  },

  /*
   * A printable list of all coins in the filtered range, like a collector's
   * checklist: one table per year with number, country, motif, mintage,
   * price paid and whether the coin is owned. Obsidian can print the note
   * or export it to PDF.
   */
  async exportCoinTable() {
    const { rows, scope } = this.exportScope();
    const locale = this.getLanguage() === 'pl' ? 'pl' : 'en';
    const items = sortRows(rows, 'yearAsc', locale);
    if (!items.length) {
      new Notice(this.t('notice.exportNone'));
      return null;
    }
    const date = new Date().toISOString().slice(0, 10);
    const numbers = new Intl.NumberFormat(locale);
    /** @param {CoinRow} row */
    const mintage = (row) => {
      const value = toNum(row.mintage);
      return value === null ? '' : numbers.format(value);
    };
    /*
     * The price paid matters only for coins you have; a price left on a
     * missing coin (often a default 0) is not shown.
     */
    /** @param {CoinRow} row */
    const paid = (row) => (row.owned ? toNum(row.acquisition_price) : null);
    /** @param {CoinRow} row */
    const currencyOf = (row) => tx(row.acquisition_currency).toUpperCase();
    // The currency of most prices goes to the column header, so rows show plain amounts.
    /** @type {Map<string, number>} */
    const currencies = new Map();
    for (const row of items)
      if (paid(row) !== null && currencyOf(row))
        currencies.set(currencyOf(row), (currencies.get(currencyOf(row)) || 0) + 1);
    const listCurrency =
      [...currencies.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ||
      tx(this.settings.defaultCurrency).toUpperCase() ||
      'PLN';
    const amounts = new Intl.NumberFormat(locale, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    /** @param {CoinRow} row */
    const price = (row) => {
      const value = paid(row);
      if (value === null) return '';
      const currency = currencyOf(row);
      // A price in another currency keeps its own symbol.
      return currency && currency !== listCurrency
        ? formatMoney(value, currency, locale)
        : amounts.format(value);
    };
    /** @param {CoinRow} row */
    const typeLabel = (row) =>
      row.coin_type === 'national' ? this.t('coin.national') : this.t('coin.commemorative');
    /** @param {CoinRow} row */
    const quantity = (row) => Math.max(1, Number(row.quantity) || 1);
    /** @param {CoinRow} row */
    const ownedMark = (row) =>
      row.owned ? `✓${quantity(row) > 1 ? ` ×${quantity(row)}` : ''}` : '';
    /** @param {CoinRow} row */
    const motif = (row) =>
      coinMotif(this.coinTitle(row)) + (row.mint_mark ? ` · ${row.mint_mark}` : '');

    const owned = items.filter((row) => row.owned).length;
    const columns = this.t('export.listColumns', { currency: listCurrency }).split(',');
    const lines = [
      `# ${this.t('export.titleList')}`,
      '',
      this.t('export.scope', { scope }),
      this.t('export.generated', { date, count: items.length }),
      this.t('export.listOwned', { owned, total: items.length }),
    ];
    let number = 0;
    let currentYear = null;
    for (const row of items) {
      if (row.year !== currentYear) {
        currentYear = row.year;
        const yearRows = items.filter((item) => item.year === currentYear);
        const yearOwned = yearRows.filter((item) => item.owned).length;
        lines.push(
          '',
          `## ${currentYear} (${yearOwned} / ${yearRows.length})`,
          '',
          `| ${columns.join(' | ')} |`,
          // Number, mintage and price are right-aligned, the owned mark centred.
          '| --: | --- | --- | --- | --: | --: | :-: |'
        );
      }
      number++;
      lines.push(
        `| ${[
          `${number}.`,
          row.country,
          typeLabel(row),
          motif(row),
          mintage(row),
          price(row),
          ownedMark(row),
        ]
          .map(cell)
          .join(' | ')} |`
      );
    }
    const markdown = `${lines.join('\n').replace(/^\n+/, '')}\n`;

    const csv = toCsv(
      this.t('export.listCsvColumns').split(','),
      items.map((row, index) => [
        index + 1,
        row.year,
        row.country,
        typeLabel(row),
        coinMotif(this.coinTitle(row)),
        row.mint_mark,
        toNum(row.mintage) ?? '',
        paid(row) ?? '',
        paid(row) === null ? '' : currencyOf(row),
        row.owned ? this.t('export.yes') : '',
        row.owned ? quantity(row) : '',
      ])
    );
    const base = this.join(this.root(), this.t('export.fileList', { date }));
    return this.writeExport(base, markdown, csv, items.length);
  },

  /*
   * Shopping list: the missing coins in the filtered range from the cheapest,
   * by Numista UNC price, with the cost to complete the range and each country.
   * Coins without a Numista price come last.
   */
  async exportShoppingList() {
    const { rows, scope } = this.exportScope();
    const locale = this.getLanguage() === 'pl' ? 'pl' : 'en';
    const missing = rows.filter((row) => !row.owned);
    if (!missing.length) {
      new Notice(this.t('notice.exportNone'));
      return null;
    }
    /** @param {CoinRow} row */
    const unc = (row) => toNum(row.numismatic_value_unc);
    /** @param {CoinRow} row */
    const currencyOf = (row) => tx(row.numismatic_value_currency) || 'EUR';
    const byCountryYear = sortRows(missing, 'countryAsc', locale);
    const priced = byCountryYear
      .filter((row) => unc(row) !== null)
      .sort((a, b) => /** @type {number} */ (unc(a)) - /** @type {number} */ (unc(b)));
    const unpriced = byCountryYear.filter((row) => unc(row) === null);
    /** @param {import('../types').Amount[]} items */
    const money = (items) =>
      items.length
        ? items.map((item) => formatMoney(item.amount, item.currency, locale)).join(' + ')
        : '–';
    /** @param {CoinRow} row */
    const describe = (row) =>
      [row.country, row.year, coinMotif(this.coinTitle(row)), tx(row.mint_mark)]
        .filter(Boolean)
        .join(' · ');
    /** @param {CoinRow} row */
    const link = (row) => (row.numista_url ? ` · [Numista](${row.numista_url})` : '');
    const date = new Date().toISOString().slice(0, 10);
    const total = computeStats(missing, locale);
    const lines = [
      `# ${this.t('export.titleShopping')}`,
      '',
      this.t('export.scope', { scope }),
      this.t('export.generated', { date, count: missing.length }),
      '',
      `**${this.t('export.shoppingTotal', { amount: money(total.toComplete) })}**${
        unpriced.length ? ` · ${this.t('stats.toCompleteMissing', { count: unpriced.length })}` : ''
      }`,
      '',
      `## ${this.t('export.shoppingByCountry')}`,
      '',
      `| ${this.t('export.shoppingCountryColumns').split(',').join(' | ')} |`,
      '| --- | --: | --: |',
    ];
    for (const country of total.byCountry) {
      const countryRows = missing.filter((row) => tx(row.country) === country.key);
      lines.push(
        `| ${cell(country.key)} | ${countryRows.length} | ${cell(
          money(computeStats(countryRows, locale).toComplete)
        )} |`
      );
    }
    if (priced.length) {
      lines.push('', `## ${this.t('export.shoppingCheapest')}`, '');
      for (const row of priced)
        lines.push(
          `- [ ] **${formatMoney(/** @type {number} */ (unc(row)), currencyOf(row), locale)}** · ${describe(row)}${link(row)}`
        );
    }
    if (unpriced.length) {
      lines.push('', `## ${this.t('export.shoppingNoPrice')}`, '');
      for (const row of unpriced) lines.push(`- [ ] ${describe(row)}${link(row)}`);
    }
    const markdown = `${lines.join('\n')}\n`;
    const csv = toCsv(
      this.t('export.shoppingCsvColumns').split(','),
      [...priced, ...unpriced].map((row, index) => [
        index + 1,
        unc(row) ?? '',
        unc(row) === null ? '' : currencyOf(row),
        row.country,
        row.year,
        row.coin_type === 'national' ? this.t('coin.national') : this.t('coin.commemorative'),
        coinMotif(this.coinTitle(row)),
        row.mint_mark,
        row.numista_url,
      ])
    );
    const base = this.join(this.root(), this.t('export.fileShopping', { date }));
    return this.writeExport(base, markdown, csv, missing.length);
  },
};
