import { Notice, TFile } from 'obsidian';
import { DEFAULT_REFERENCE_ISSUERS } from '../constants.js';
import { FIXABLE_KINDS, TRIMMED_FIELDS, findQualityIssues } from '../quality.js';
import { CoinModal } from '../ui/CoinModal.js';
import { localDateTime, tx } from '../utils.js';

/** @typedef {import('../types').CoinRow} CoinRow */
/** @typedef {import('../quality.js').QualityIssue} QualityIssue */

/** Coins listed per kind in the report; the rest is counted. */
const LIST_LIMIT = 40;

/*
 * Data quality report: problems in the coin notes grouped by kind, each coin
 * with a button that opens it, and a fix for the kinds the plugin can repair.
 */
/** @satisfies {ThisType<import('../types').TwoEuroPlugin>} */
export const qualityMethods = {
  /** @returns {QualityIssue[]} */
  findDataIssues() {
    this.invalidateRows();
    const rows = this.getRows(),
      coinPaths = new Set(rows.map((row) => row.file.path)),
      notCoins = this.filesInFolder(this.coins(), 'md').filter((file) => !coinPaths.has(file.path)),
      index = this.buildReferenceCoverIndex(rows);
    return findQualityIssues({
      rows,
      notCoins,
      frontmatter: (row) => this.app.metadataCache.getFileCache(row.file)?.frontmatter || {},
      coverStatus: (row) => this.coverStatus(row, this.resolveDisplayCover(row, index)),
      coverBroken: (row) => {
        if (!row.cover || /^https?:/i.test(row.cover)) return false;
        const path = this.localPath(row);
        return Boolean(path) && !(this.app.vault.getAbstractFileByPath(path) instanceof TFile);
      },
      countries: [
        ...DEFAULT_REFERENCE_ISSUERS,
        ...(Array.isArray(this.settings.additionalIssuers) ? this.settings.additionalIssuers : []),
      ],
    });
  },

  /**
   * Repairs every coin of a fixable kind. Returns the number of coins changed.
   * @param {QualityIssue} issue
   */
  async fixDataIssue(issue) {
    if (!FIXABLE_KINDS.includes(issue.kind)) return 0;
    if (issue.kind === 'duplicate') {
      if (!(await this.confirm(this.t('confirm.dedupe')))) return 0;
      const removed = await this.dedupe();
      new Notice(this.t('notice.dedupe', { count: removed }));
      return removed;
    }
    let fixed = 0;
    for (const row of issue.rows) {
      if (!(row.file instanceof TFile)) continue;
      await this.app.fileManager.processFrontMatter(
        row.file,
        (/** @type {Record<string, unknown>} */ fm) => {
          if (issue.kind === 'ownedNoQuantity') fm.quantity = 1;
          if (issue.kind === 'spaces')
            for (const field of TRIMMED_FIELDS)
              if (typeof fm[field] === 'string') fm[field] = fm[field].trim();
          if (issue.kind === 'noAdded') fm.added = localDateTime(new Date(row.added || Date.now()));
        }
      );
      fixed++;
    }
    this.invalidateRows();
    new Notice(this.t('notice.qualityFixed', { count: fixed }));
    await this.refreshDashboards();
    this.refreshFilterViews();
    return fixed;
  },

  /**
   * @param {HTMLElement} container
   * @param {() => void} [close] closes the window around the report
   */
  renderDataQuality(container, close = () => {}) {
    container.empty();
    container.addClass('twoeuro-quality');
    const issues = this.findDataIssues();
    const total = issues.reduce((sum, issue) => sum + (issue.files || issue.rows).length, 0);
    container.createEl('p', {
      cls: 'twoeuro-quality-summary',
      text: issues.length
        ? this.t('quality.summary', { count: total, kinds: issues.length })
        : this.t('quality.none'),
    });
    const rerender = () => this.renderDataQuality(container, close);
    for (const issue of issues) {
      const items = issue.files || issue.rows;
      const box = container.createEl('details', { cls: 'twoeuro-quality-kind' });
      box.createEl('summary', {
        text: `${this.t(`quality.kind.${issue.kind}`)} (${items.length})`,
      });
      box.createDiv({ cls: 'twoeuro-stats-scope', text: this.t(`quality.desc.${issue.kind}`) });
      const actions = box.createDiv({ cls: 'twoeuro-quality-actions' });
      if (FIXABLE_KINDS.includes(issue.kind)) {
        actions.createEl('button', {
          cls: 'mod-cta',
          text: this.t(`quality.fix.${issue.kind}`, { count: items.length }),
        }).onclick = async () => {
          await this.fixDataIssue(issue);
          rerender();
        };
      }
      if (issue.kind === 'noCover')
        actions.createEl('button', { text: this.t('quality.showOnDashboard') }).onclick =
          async () => {
            this.setDashboardState({ cover: 'missing' });
            close();
            await this.refreshDashboards();
            this.refreshFilterViews();
          };
      if (issue.kind === 'noPrice')
        actions.createEl('button', { text: this.t('action.updatePrices') }).onclick = () => {
          close();
          void this.updateNumistaPrices();
        };
      const list = box.createEl('ul');
      for (const item of items.slice(0, LIST_LIMIT)) {
        const li = list.createEl('li');
        if (item instanceof TFile) {
          li.createSpan({ text: item.path });
          li.createEl('button', { text: this.t('quality.open') }).onclick = async () => {
            close();
            await this.app.workspace.getLeaf(true).openFile(item);
          };
          continue;
        }
        const row = /** @type {CoinRow} */ (item);
        li.createSpan({
          text: [
            row.country,
            row.year,
            this.coinTitle(row),
            tx(row.mint_mark),
            issue.kind === 'suspiciousPrice'
              ? `${tx(row.acquisition_price)} ${tx(row.acquisition_currency)} / UNC ${tx(row.numismatic_value_unc)} ${tx(row.numismatic_value_currency) || 'EUR'}`
              : '',
            issue.kind === 'badDate' ? row.acquisition_date : '',
          ]
            .filter(Boolean)
            .join(' · '),
        });
        li.createEl('button', { text: this.t('quality.open') }).onclick = () => {
          close();
          this.currentCoinFile = row.file;
          new CoinModal(this.app, this, row).open();
        };
      }
      if (items.length > LIST_LIMIT)
        box.createDiv({
          cls: 'twoeuro-stats-scope',
          text: this.t('quality.more', { count: items.length - LIST_LIMIT }),
        });
    }
    return issues;
  },
};
