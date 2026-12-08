/** @typedef {import('../types').PriceHistoryEntry} PriceHistoryEntry */

/** Grades from the lowest to the highest, for column order and the default chart. */
const GRADE_ORDER = ['g', 'vg', 'f', 'vf', 'xf', 'au', 'unc', 'bu', 'proof'];

/** @param {string} a @param {string} b */
const byGrade = (a, b) => {
  const ia = GRADE_ORDER.indexOf(a),
    ib = GRADE_ORDER.indexOf(b);
  return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.localeCompare(b);
};

/** @param {string} date 2026-12-08 */
const dayNumber = (date) =>
  Date.UTC(+date.slice(0, 4), +date.slice(5, 7) - 1, +date.slice(8, 10)) / 864e5;

/*
 * "Price history" section of the coin editors: a line chart of one grade
 * (UNC by default) and a table of every recorded price, newest first.
 */
/** @satisfies {ThisType<import('../types').TwoEuroPlugin>} */
export const priceHistoryMethods = {
  /**
   * @param {HTMLElement} container
   * @param {import('../types').CoinRow | null | undefined} row
   */
  renderPriceHistory(container, row) {
    const entries = row?.price_history || [];
    if (!entries.length) return null;
    const locale = this.getLanguage(),
      details = container.createEl('details', { cls: 'twoeuro-price-history' });
    details.createEl('summary', { text: this.t('priceHistory.title', { count: entries.length }) });
    const grades = [...new Set(entries.flatMap((entry) => Object.keys(entry.prices)))].sort(
      byGrade
    );
    /** @param {number} price @param {string} currency */
    const money = (price, currency) => {
      try {
        return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(price);
      } catch {
        return `${price} ${currency}`;
      }
    };
    /** @param {string} date */
    const day = (date) => {
      try {
        return new Date(`${date}T12:00:00`).toLocaleDateString(locale, {
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
        });
      } catch {
        return date;
      }
    };

    const chartBox = details.createDiv({ cls: 'twoeuro-price-chart' });
    if (entries.length < 2) {
      chartBox.createDiv({ cls: 'twoeuro-stats-scope', text: this.t('priceHistory.onePoint') });
    } else {
      let grade = grades.includes('unc') ? 'unc' : grades[grades.length - 1];
      const select =
        grades.length > 1
          ? chartBox.createEl('select', {
              cls: 'dropdown twoeuro-price-grade',
              attr: { 'aria-label': this.t('priceHistory.grade') },
            })
          : null;
      const plot = chartBox.createDiv();
      const draw = () => {
        plot.empty();
        this.drawPriceChart(plot, entries, grade, money, day);
      };
      if (select) {
        for (const g of grades) select.createEl('option', { text: g.toUpperCase(), value: g });
        select.value = grade;
        select.onchange = () => {
          grade = select.value;
          draw();
        };
      }
      draw();
    }

    const table = details.createEl('table', { cls: 'twoeuro-price-table' });
    const head = table.createEl('thead').createEl('tr');
    head.createEl('th', { text: this.t('priceHistory.date') });
    for (const g of grades) head.createEl('th', { text: g.toUpperCase() });
    const body = table.createEl('tbody');
    for (const entry of [...entries].reverse()) {
      const tr = body.createEl('tr');
      tr.createEl('td', { text: day(entry.date) });
      for (const g of grades)
        tr.createEl('td', {
          text: entry.prices[g] == null ? '—' : money(entry.prices[g], entry.currency),
        });
    }
    return details;
  },

  /**
   * Line chart of one grade over time; dates are spaced by real time.
   * @param {HTMLElement} el
   * @param {PriceHistoryEntry[]} entries
   * @param {string} grade
   * @param {(price: number, currency: string) => string} money
   * @param {(date: string) => string} day
   */
  drawPriceChart(el, entries, grade, money, day) {
    const points = entries.filter((entry) => entry.prices[grade] != null);
    if (points.length < 2) {
      el.createDiv({ cls: 'twoeuro-stats-scope', text: this.t('priceHistory.onePoint') });
      return;
    }
    const W = 320,
      H = 132,
      left = 46,
      right = 10,
      top = 10,
      bottom = 22,
      prices = points.map((entry) => entry.prices[grade]),
      days = points.map((entry) => dayNumber(entry.date));
    let min = Math.min(...prices),
      max = Math.max(...prices);
    if (min === max) {
      min = Math.max(0, min - 1);
      max += 1;
    }
    const d0 = days[0],
      d1 = days[days.length - 1] > d0 ? days[days.length - 1] : d0 + 1,
      x = (/** @type {number} */ d) => left + ((d - d0) / (d1 - d0)) * (W - left - right),
      y = (/** @type {number} */ p) => top + (1 - (p - min) / (max - min)) * (H - top - bottom),
      currency = points[points.length - 1].currency;
    const svg = el.createSvg('svg', {
      cls: 'twoeuro-price-svg',
      attr: {
        viewBox: `0 0 ${W} ${H}`,
        role: 'img',
        'aria-label': this.t('priceHistory.chartLabel', { grade: grade.toUpperCase() }),
      },
    });
    for (const value of [min, max]) {
      svg.createSvg('line', {
        cls: 'twoeuro-price-grid',
        attr: { x1: left, x2: W - right, y1: y(value), y2: y(value) },
      });
      svg.createSvg('text', {
        cls: 'twoeuro-price-axis',
        attr: { x: left - 4, y: y(value) + 3, 'text-anchor': 'end' },
      }).textContent = money(value, currency);
    }
    svg.createSvg('text', {
      cls: 'twoeuro-price-axis',
      attr: { x: left, y: H - 6, 'text-anchor': 'start' },
    }).textContent = day(points[0].date);
    svg.createSvg('text', {
      cls: 'twoeuro-price-axis',
      attr: { x: W - right, y: H - 6, 'text-anchor': 'end' },
    }).textContent = day(points[points.length - 1].date);
    svg.createSvg('polyline', {
      cls: 'twoeuro-price-line',
      attr: { points: points.map((_, i) => `${x(days[i])},${y(prices[i])}`).join(' ') },
    });
    points.forEach((entry, i) => {
      const dot = svg.createSvg('circle', {
        cls: 'twoeuro-price-dot',
        attr: { cx: x(days[i]), cy: y(prices[i]), r: 4 },
      });
      dot.createSvg('title').textContent =
        `${day(entry.date)}: ${money(prices[i], entry.currency)}`;
    });
  },
};
