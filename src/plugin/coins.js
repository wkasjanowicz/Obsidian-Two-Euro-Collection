import { TFile, parseYaml, stringifyYaml } from 'obsidian';
import {
  tx,
  clean,
  isTrue,
  toNum,
  normalizeCoinTitle,
  countryName,
  localDateTime,
} from '../utils.js';
import { addChangeLog, diffCoinFields, readChangeLog } from '../changelog.js';
import { addPriceHistory, readPriceHistory } from '../pricehistory.js';
import { readSets, inSet } from '../sets.js';

/**
 * Obsidian's parseYaml without the implicit `any`.
 * @param {string} text
 * @returns {unknown}
 */
const parseYamlText = (text) => parseYaml(text);

/** @typedef {import('../types').CoinData} CoinData */
/** @typedef {import('../types').CoinRow} CoinRow */
/** @typedef {import('../types').DashboardState} DashboardState */

/** @satisfies {ThisType<import('../types').TwoEuroPlugin>} */
export const coinsMethods = {
  /**
   * @param {CoinData} d
   */
  notePath(d) {
    return this.join(
      this.coins(),
      clean(countryName(d.country)),
      `${clean(d.year)} - ${clean(d.title)}${d.mint_mark ? ` - ${clean(d.mint_mark)}` : ''}.md`
    );
  },

  /**
   * @param {CoinData} d
   * @param {import('obsidian').TFile | null} [file]
   * @param {{ rename?: boolean, log?: boolean, prices?: { currency: string, values: import('../types').NumistaValue[] } | null }} [options]
   *   log: record the changes in change_log (edits made by the user);
   *   prices: prices just downloaded from Numista, added to price_history
   */
  async upsert(d, file, options = {}) {
    await this.ensureStructure();
    const country = countryName(d.country);
    await this.ensureFolder(this.join(this.coins(), clean(country)));
    /** @type {Record<string, unknown>} */
    const fm = {
      coin_id: d.coin_id || `coin-${d.numista_id || Date.now()}-${d.numista_issue_id || ''}`,
      denomination: 2,
      currency: 'EUR',
      country,
      year: tx(d.year),
      coin_type: d.coin_type || 'commemorative',
      title: normalizeCoinTitle(d.title),
      mint_mark: tx(d.mint_mark) || undefined,
      owned: isTrue(d.owned),
      quantity: Number(d.quantity) || 1,
      acquisition_date: tx(d.acquisition_date) || undefined,
      acquisition_price: toNum(d.acquisition_price),
      acquisition_currency:
        tx(d.acquisition_currency) || tx(this.settings.defaultCurrency) || 'PLN',
      condition: tx(d.condition) || undefined,
      notes: tx(d.notes) || undefined,
      source: d.source || 'manual',
      numista_id: d.numista_id || undefined,
      numista_issue_id: d.numista_issue_id || undefined,
      numista_url: tx(d.numista_url) || undefined,
      mintage: d.mintage ?? undefined,
      cover: d.cover_path ? `[[${tx(d.cover_path)}]]` : tx(d.cover) || undefined,
      cover_url: tx(d.cover_url) || undefined,
      reference_year: tx(d.reference_year) || undefined,
      cover_locked: isTrue(d.cover_locked) || isTrue(d.own_cover),
      own_cover: isTrue(d.own_cover),
      official_issue: isTrue(d.official_issue),
      object_type_id: tx(d.object_type_id) || undefined,
      object_type_name: tx(d.object_type_name) || undefined,
      photo_author: tx(d.photo_author) || undefined,
      photo_author_url: tx(d.photo_author_url) || undefined,
      photo_license: tx(d.photo_license) || undefined,
      photo_license_url: tx(d.photo_license_url) || undefined,
      numismatic_value_currency: tx(d.numismatic_value_currency) || undefined,
      numismatic_values: Array.isArray(d.numismatic_values) ? d.numismatic_values : undefined,
      numismatic_value_unc: d.numismatic_value_unc ?? undefined,
    };
    const managedKeys = Object.keys(fm);
    /*
     * title_custom (the user's own name for the coin) is in every coin note,
     * empty when there is none. It is changed only when the form sends it;
     * synchronization never sends it, it only adds an empty one if missing.
     */
    const customTitle = d.title_custom === undefined ? null : tx(d.title_custom);
    // Sets are changed only when the form sends them; synchronization never does.
    const sets = d.sets === undefined ? null : readSets(d.sets);
    Object.keys(fm).forEach(
      (k) => (fm[k] === undefined || fm[k] === null || fm[k] === '') && delete fm[k]
    );
    if (file instanceof TFile) {
      /*
       * Update only the fields managed by the plugin. Other frontmatter keys
       * (tags, custom fields) and the note body written by the user are kept.
       */
      let previousCover = '';
      await this.app.fileManager.processFrontMatter(
        file,
        (/** @type {Record<string, unknown>} */ current) => {
          previousCover = tx(current.cover);
          const before = { ...current };
          for (const key of managedKeys) {
            if (Object.prototype.hasOwnProperty.call(fm, key)) current[key] = fm[key];
            else delete current[key];
          }
          if (customTitle !== null) current.title_custom = customTitle;
          else if (!Object.prototype.hasOwnProperty.call(current, 'title_custom'))
            current.title_custom = '';
          if (sets !== null) {
            if (sets.length) current.sets = sets;
            else delete current.sets;
          }
          if (options.log) addChangeLog(current, diffCoinFields(before, current));
          if (options.prices) addPriceHistory(current, options.prices);
        }
      );
      await this.app.vault.process(file, (content) =>
        this.updateCoinBody(content, tx(fm.title), previousCover, tx(fm.cover))
      );
      if (options.rename) await this.renameCoinFile(file, fm);
      return file;
    }
    // title_custom goes right after the title, so the two names are side by side.
    /** @type {Record<string, unknown>} */
    const ordered = {};
    for (const [key, value] of Object.entries(fm)) {
      ordered[key] = value;
      if (key === 'title') ordered.title_custom = customTitle || '';
    }
    if (sets?.length) ordered.sets = sets;
    Object.keys(fm).forEach((key) => delete fm[key]);
    Object.assign(fm, ordered);
    if (options.log) addChangeLog(fm, [{ field: 'created' }]);
    if (options.prices) addPriceHistory(fm, options.prices);
    // A new note records when the coin was added (local time, as Obsidian shows it).
    fm.added = localDateTime(new Date());
    const body = `---\n${stringifyYaml(fm).trimEnd()}\n---\n\n# ${tx(fm.title)}\n\n${fm.cover ? `!${tx(fm.cover)}\n` : ''}`;
    return this.app.vault.create(await this.uniquePath(this.notePath(fm)), body);
  },

  /**
   * @param {string} content
   * @param {string} title
   * @param {string} oldCover
   * @param {string} newCover
   */
  updateCoinBody(content, title, oldCover, newCover) {
    const head = content.match(/^---\r?\n[\s\S]*?\r?\n---[^\S\r\n]*(\r?\n|$)/)?.[0] || '';
    let body = content.slice(head.length);
    const heading = /^#[^\S\r\n]+.*$/m,
      embed = newCover ? `!${newCover}` : '';
    if (heading.test(body)) body = body.replace(heading, () => `# ${title}`);
    else body = `\n# ${title}\n${body ? `\n${body}` : ''}`;
    if (oldCover && body.includes(`!${oldCover}`)) {
      body = body.replace(`!${oldCover}`, () => embed);
    } else if (embed && !body.includes(embed)) {
      body = body.replace(heading, (line) => `${line}\n\n${embed}`);
    }
    return head + body;
  },

  /**
   * @param {import('obsidian').TFile} file
   * @param {CoinData} fm
   */
  async renameCoinFile(file, fm) {
    const desired = this.notePath(fm),
      oldPath = file.path,
      withoutCounter = oldPath.replace(/ \d+\.md$/, '.md');
    if (oldPath === desired || withoutCounter === desired) return file;
    await this.ensureFolder(desired.slice(0, desired.lastIndexOf('/')));
    await this.app.fileManager.renameFile(file, await this.uniquePath(desired));
    if (this.selectedCoinPaths?.delete(oldPath)) this.selectedCoinPaths.add(file.path);
    return file;
  },

  /**
   * @param {CoinData | null | undefined} form
   * @param {import('obsidian').TFile | null} [currentFile]
   */
  getReferenceYearSuggestions(form, currentFile = null) {
    const country = countryName(form?.country).toLowerCase();
    const title = tx(form?.title).toLowerCase().replace(/\s+/g, ' ');
    const type = tx(form?.coin_type).toLowerCase();
    if (!country || !title || !type) return [];
    /** @type {Set<string>} */
    const years = new Set();
    for (const row of this.getRows()) {
      if (currentFile instanceof TFile && row.file.path === currentFile.path) continue;
      if (!row.cover_locked) continue;
      if (!this.coverSrc(row)) continue;
      if (countryName(row.country).toLowerCase() !== country) continue;
      if (tx(row.title).toLowerCase().replace(/\s+/g, ' ') !== title) continue;
      if (tx(row.coin_type).toLowerCase() !== type) continue;
      if (tx(row.year)) years.add(String(row.year));
    }
    return [...years].sort((a, b) => (Number(a) || 0) - (Number(b) || 0));
  },

  /*
   * getRows() is called many times while rendering (dashboard, filters,
   * suggestions). The result is reused until the current task finishes or
   * the collection changes, so the folder is read only once per refresh.
   */
  getRows() {
    if (!this._rowsCache) {
      this._rowsCache = this.readRows();
      queueMicrotask(() => this.invalidateRows());
    }
    return [...this._rowsCache];
  },
  invalidateRows() {
    this._rowsCache = null;
  },
  /*
   * When a coin was added and last changed. "added" is written to new notes,
   * so it survives copying or syncing the vault; older notes fall back to the
   * file's creation time.
   */
  /**
   * @param {import('obsidian').TFile} file
   * @param {unknown} added
   */
  coinTimes(file, added) {
    const stat = file.stat || { ctime: 0, mtime: 0 };
    const parsed = Date.parse(tx(added));
    return {
      added: Number.isFinite(parsed) ? parsed : Number(stat.ctime) || 0,
      changed: Number(stat.mtime) || 0,
    };
  },

  /*
   * The title to show. title_custom is the user's own name for the coin,
   * usually in their language (Numista titles are in English): it is shown
   * whenever the interface is not in English. In English, and for coins
   * without one, the Numista title is shown.
   */
  /**
   * @param {{ title?: unknown, title_custom?: unknown }} row
   */
  coinTitle(row) {
    const custom = tx(row.title_custom);
    return custom && this.getLanguage() !== 'en' ? custom : tx(row.title);
  },

  readRows() {
    return this.filesInFolder(this.coins(), 'md')
      .map((file) => {
        /** @type {Record<string, unknown>} */
        const m = this.app.metadataCache.getFileCache(file)?.frontmatter || {};
        return {
          file,
          country: countryName(m.country),
          year: tx(m.year),
          title: normalizeCoinTitle(tx(m.title) || file.basename),
          coin_type: tx(m.coin_type) || 'commemorative',
          mint_mark: tx(m.mint_mark),
          owned: isTrue(m.owned),
          quantity: Number(m.quantity) || 0,
          acquisition_date: tx(m.acquisition_date),
          acquisition_price: m.acquisition_price,
          acquisition_currency: tx(m.acquisition_currency),
          condition: tx(m.condition),
          notes: tx(m.notes),
          source: tx(m.source),
          numista_id: tx(m.numista_id),
          numista_issue_id: tx(m.numista_issue_id),
          numista_url: tx(m.numista_url),
          mintage: m.mintage,
          ...this.coinTimes(file, m.added),
          title_custom: tx(m.title_custom),
          change_log: readChangeLog(m.change_log),
          price_history: readPriceHistory(m.price_history),
          sets: readSets(m.sets),
          cover: tx(m.cover),
          cover_url: tx(m.cover_url),
          reference_year: tx(m.reference_year),
          cover_locked: isTrue(m.cover_locked),
          own_cover: isTrue(m.own_cover),
          official_issue: isTrue(m.official_issue),
          object_type_id: tx(m.object_type_id),
          object_type_name: tx(m.object_type_name),
          photo_author: tx(m.photo_author),
          photo_author_url: tx(m.photo_author_url),
          photo_license: tx(m.photo_license),
          photo_license_url: tx(m.photo_license_url),
          numismatic_value_currency: tx(m.numismatic_value_currency),
          numismatic_values: Array.isArray(m.numismatic_values)
            ? /** @type {import('../types').NumistaValue[]} */ (m.numismatic_values)
            : [],
          numismatic_value_unc: m.numismatic_value_unc,
        };
      })
      .filter((r) => r.country && r.year);
  },

  /**
   * @param {CoinData | null | undefined} r
   */
  localPath(r) {
    const p = tx(r?.cover).replace(/^\[\[/, '').replace(/\]\]$/, '').split('|')[0].trim();
    if (!p) return '';
    // full vault path
    if (p.includes('/')) {
      if (this.app.vault.getAbstractFileByPath(p)) return p;
      // Legacy links may use a different letter case of the covers folder.
      const covers = this.covers();
      if (p.toLowerCase().startsWith(`${covers.toLowerCase()}/`))
        return `${covers}${p.slice(covers.length)}`;
      return p;
    }
    // sam plik
    return this.join(this.covers(), p);
  },

  /**
   * @param {CoinData | null | undefined} r
   */
  coverSrc(r) {
    const p = this.localPath(r);
    if (!p || !this.isSupportedImage(p)) {
      return '';
    }
    const file = this.app.vault.getAbstractFileByPath(p);
    return file instanceof TFile ? this.app.vault.getResourcePath(file) : '';
  },

  /**
   * @param {CoinRow[]} rows
   * @param {Partial<DashboardState>} state
   */
  filterRowsByState(rows, state) {
    let list = rows.filter(
      (r) =>
        !state.mode ||
        state.mode === 'all' ||
        state.mode === r.coin_type ||
        (state.mode === 'owned' && r.owned) ||
        (state.mode === 'missing' && !r.owned) ||
        (state.mode === 'swap' && r.owned && (Number(r.quantity) || 1) > 1)
    );
    if (state.country) list = list.filter((r) => r.country === state.country);
    if (state.year) list = list.filter((r) => r.year === state.year);
    const set = state.set;
    if (set) list = list.filter((r) => inSet(r, set));
    if (state.cover) {
      // The dot depends on reference covers anywhere in the collection, not only the filtered coins.
      const index = this.buildReferenceCoverIndex(rows);
      list = list.filter(
        (r) => this.coverStatus(r, this.resolveDisplayCover(r, index)) === state.cover
      );
    }
    const q = (state.searchText || '').toLowerCase();
    if (q)
      list = list.filter((r) =>
        [r.country, r.title, r.title_custom, r.year, r.mint_mark]
          .join(' ')
          .toLowerCase()
          .includes(q)
      );
    return list;
  },

  /**
   * @param {CoinData | null | undefined} row
   */
  formatNumismaticValue(row) {
    const values = Array.isArray(row?.numismatic_values) ? row.numismatic_values : [],
      currency = tx(row?.numismatic_value_currency) || 'EUR';
    if (!values.length) return '';
    return values
      .map((item) => `${String(item.grade || '').toUpperCase()}: ${item.price} ${currency}`)
      .join(' · ');
  },

  getCurrentCoinFile() {
    if (this.currentCoinFile instanceof TFile) return this.currentCoinFile;
    const active = this.app.workspace.getActiveFile();
    const prefix = `${this.coins().replace(/\/$/, '')}/`;
    return active instanceof TFile && active.path.startsWith(prefix) ? active : null;
  },

  /**
   * @param {import('obsidian').TFile} file
   * @param {number} [attempts]
   */
  async waitForFreshRow(file, attempts = 8) {
    for (let i = 0; i < attempts; i++) {
      const row = this.getRows().find((r) => r.file.path === file.path);
      if (row) {
        await new Promise((resolve) => window.setTimeout(resolve, 40));
        const again = this.getRows().find((r) => r.file.path === file.path);
        if (again) return again;
      }
      await new Promise((resolve) => window.setTimeout(resolve, 50));
    }
    return this.getRows().find((r) => r.file.path === file.path) || null;
  },

  /**
   * @param {import('obsidian').TFile} file
   */
  async readCoinRowFresh(file) {
    const content = await this.app.vault.read(file),
      match = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    /** @type {Record<string, unknown>} */
    let fm = {};
    if (match) {
      try {
        fm = /** @type {Record<string, unknown> | null} */ (parseYamlText(match[1])) || {};
      } catch {
        fm = {};
      }
    }
    /** @type {Partial<CoinRow>} */
    const cached = this.getRows().find((row) => row.file.path === file.path) || { file };
    return /** @type {CoinRow} */ ({
      ...cached,
      file,
      country: countryName(fm.country ?? cached.country),
      year: tx(fm.year ?? cached.year),
      title: normalizeCoinTitle(tx(fm.title ?? cached.title) || file.basename),
      coin_type: tx(fm.coin_type ?? cached.coin_type) || 'commemorative',
      mint_mark: tx(fm.mint_mark ?? cached.mint_mark),
      owned: isTrue(fm.owned ?? cached.owned),
      quantity: Number(fm.quantity ?? cached.quantity) || 0,
      acquisition_date: tx(fm.acquisition_date ?? cached.acquisition_date),
      acquisition_price: fm.acquisition_price ?? cached.acquisition_price,
      acquisition_currency: tx(fm.acquisition_currency ?? cached.acquisition_currency),
      condition: tx(fm.condition ?? cached.condition),
      notes: tx(fm.notes ?? cached.notes),
      cover: tx(fm.cover ?? cached.cover),
      cover_url: tx(fm.cover_url ?? cached.cover_url),
      reference_year: tx(fm.reference_year ?? cached.reference_year),
      cover_locked: isTrue(fm.cover_locked ?? cached.cover_locked),
      own_cover: isTrue(fm.own_cover ?? cached.own_cover),
      photo_author: tx(fm.photo_author ?? cached.photo_author),
      photo_license: tx(fm.photo_license ?? cached.photo_license),
      numismatic_value_currency: tx(
        fm.numismatic_value_currency ?? cached.numismatic_value_currency
      ),
      numismatic_values: Array.isArray(fm.numismatic_values)
        ? /** @type {import('../types').NumistaValue[]} */ (fm.numismatic_values)
        : cached.numismatic_values || [],
      numismatic_value_unc: fm.numismatic_value_unc ?? cached.numismatic_value_unc,
      ...this.coinTimes(file, fm.added ?? cached.added),
      title_custom: tx(match ? fm.title_custom : cached.title_custom),
      change_log: match ? readChangeLog(fm.change_log) : cached.change_log || [],
      price_history: match ? readPriceHistory(fm.price_history) : cached.price_history || [],
      sets: match ? readSets(fm.sets) : cached.sets || [],
    });
  },
};
