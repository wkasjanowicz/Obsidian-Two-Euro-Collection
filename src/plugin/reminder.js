/** @typedef {import('../types').CoinRow} CoinRow */

const DAY = 864e5;
/** How long "Later" hides the reminder. */
export const SNOOZE_DAYS = 7;

/*
 * Reminder at the top of the dashboard when Numista prices have not been
 * updated for a while (settings: priceReminderDays, 0 turns it off).
 * Regular updates keep the collection value and the price history current.
 */
/** @satisfies {ThisType<import('../types').TwoEuroPlugin>} */
export const reminderMethods = {
  /**
   * When prices were last downloaded: the last "Update prices" run, or the
   * newest price history entry of any coin. Empty when never.
   * @param {CoinRow[]} rows
   */
  lastPriceUpdate(rows) {
    let last = Date.parse(this.settings.pricesLastUpdate || '') || 0;
    for (const row of rows) {
      const entry = row.price_history?.[row.price_history.length - 1];
      const time = entry ? Date.parse(`${entry.date}T12:00:00`) : 0;
      if (time > last) last = time;
    }
    return last;
  },

  /**
   * Days since the last price update, or null when no reminder is due.
   * @param {CoinRow[]} rows
   * @param {number} [now]
   * @returns {{ days: number | null } | null} days null: never updated
   */
  priceReminder(rows, now = Date.now()) {
    const every = Number(this.settings.priceReminderDays);
    if (!Number.isFinite(every) || every <= 0 || !this.getNumistaApiKey()) return null;
    if (!rows.some((row) => row.numista_id && row.numista_issue_id)) return null;
    const snoozed = Date.parse(this.settings.priceReminderSnoozed || '') || 0;
    if (snoozed && now - snoozed < SNOOZE_DAYS * DAY) return null;
    const last = this.lastPriceUpdate(rows);
    if (!last) return { days: null };
    const days = Math.floor((now - last) / DAY);
    return days >= every ? { days } : null;
  },

  /**
   * @param {HTMLElement} container
   * @param {CoinRow[]} rows all coins
   */
  renderPriceReminder(container, rows) {
    const due = this.priceReminder(rows);
    if (!due) return null;
    const box = container.createDiv({ cls: 'twoeuro-reminder', attr: { role: 'status' } });
    box.createSpan({
      cls: 'twoeuro-reminder-text',
      text:
        due.days === null
          ? this.t('reminder.pricesNever')
          : this.t('reminder.pricesOld', { days: due.days }),
    });
    const actions = box.createDiv({ cls: 'twoeuro-reminder-actions' });
    actions.createEl('button', { cls: 'mod-cta', text: this.t('action.updatePrices') }).onclick =
      () => void this.updateNumistaPrices();
    actions.createEl('button', { text: this.t('reminder.later') }).onclick = async () => {
      this.settings.priceReminderSnoozed = new Date().toISOString();
      await this.saveSettings();
      box.remove();
    };
    return box;
  },
};
