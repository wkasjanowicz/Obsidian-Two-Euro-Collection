import { Modal } from 'obsidian';

/** The data quality report in a window. */
export class DataQualityModal extends Modal {
  /**
   * @param {import('obsidian').App} app
   * @param {import('../types').TwoEuroPlugin} plugin
   */
  constructor(app, plugin) {
    super(app);
    this.plugin = plugin;
  }

  onOpen() {
    this.titleEl.setText(this.plugin.t('quality.title'));
    this.plugin.renderDataQuality(this.contentEl, () => this.close());
  }

  onClose() {
    this.contentEl.empty();
  }
}
