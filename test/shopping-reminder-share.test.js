'use strict';
/* Cost to complete and the shopping list, the price reminder and the shared web page. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { createPlugin, coinNote } = require('./helpers/load-plugin');
const { FakeElement } = require('./helpers/fake-dom');

const coin = (country, year, title, extra = {}) =>
  coinNote({ country, year, title, coin_type: 'commemorative', ...extra });

const files = () => ({
  '2 Euro/Coins/Malta/a.md': coin('Malta', '2020', '2 Euro (Ta Skorba)', {
    numismatic_value_unc: 6.5,
    numismatic_value_currency: 'EUR',
    numista_url: 'https://en.numista.com/1',
  }),
  '2 Euro/Coins/Malta/b.md': coin('Malta', '2021', '2 Euro (Hagar Qim)', {
    numismatic_value_unc: 3,
    numismatic_value_currency: 'EUR',
  }),
  '2 Euro/Coins/Malta/c.md': coin('Malta', '2022', '2 Euro (Owned)', {
    owned: true,
    numismatic_value_unc: 100,
    numismatic_value_currency: 'EUR',
    acquisition_price: 77,
    acquisition_currency: 'PLN',
    notes: 'secret note',
  }),
  '2 Euro/Coins/Italy/d.md': coin('Italy', '2023', '2 Euro (Fire <brigade>)', {
    numismatic_value_unc: 4.25,
    numismatic_value_currency: 'EUR',
  }),
  '2 Euro/Coins/Italy/e.md': coin('Italy', '2024', '2 Euro (No price)'),
});

const tiles = async (plugin) => {
  const el = new FakeElement('div');
  await plugin.renderDashboard(el);
  return el
    .findAll((e) => e.cls === 'twoeuro-stats-tile')
    .map((tile) => tile.children.map((c) => c.text));
};

test('cost to complete', async (t) => {
  await t.test('the statistics show the UNC price of the missing coins', async () => {
    const { plugin } = await createPlugin({ files: files() });
    const tile = (await tiles(plugin)).find((items) => items[0] === 'Cost to complete (UNC)');
    assert.deepEqual(tile, [
      'Cost to complete (UNC)',
      '€13.75',
      'Missing without a Numista price: 1.',
    ]);
  });

  await t.test('a complete range shows a tick', async () => {
    const { plugin } = await createPlugin({ files: files() });
    plugin.setDashboardState({ mode: 'owned' });
    const tile = (await tiles(plugin)).find((items) => items[0] === 'Cost to complete (UNC)');
    assert.equal(tile[1], '✓');
  });

  await t.test('the shopping list starts with the cheapest coin', async () => {
    const { plugin, vault } = await createPlugin({ files: files() });
    const result = await plugin.exportCoinList('shopping');
    assert.equal(result.count, 4);
    const md = vault.files.get(result.markdownPath);
    assert.match(md, /^# Shopping list/);
    assert.match(md, /\*\*Cost to complete \(Numista UNC prices\): €13\.75\*\*/);
    assert.match(md, /\| Italy \| 2 \| €4\.25 \|/);
    assert.match(md, /\| Malta \| 2 \| €9\.50 \|/);
    const items = md.split('\n').filter((line) => line.startsWith('- [ ]'));
    assert.deepEqual(items, [
      '- [ ] **€3.00** · Malta · 2021 · Hagar Qim',
      '- [ ] **€4.25** · Italy · 2023 · Fire <brigade>',
      '- [ ] **€6.50** · Malta · 2020 · Ta Skorba · [Numista](https://en.numista.com/1)',
      '- [ ] Italy · 2024 · No price',
    ]);
    const csv = vault.files
      .get(result.csvPath)
      .replace(/^\uFEFF/, '')
      .trim()
      .split('\r\n');
    assert.equal(csv[0], 'No.,UNC price,Currency,Country,Year,Type,Motif,Mint,Numista URL');
    assert.equal(csv[1], '1,3,EUR,Malta,2021,Commemorative,Hagar Qim,,');
    assert.equal(csv[4], '4,,,Italy,2024,Commemorative,No price,,');
  });
});

const DAY = 864e5;
const priced = () => ({
  '2 Euro/Coins/Malta/a.md': coin('Malta', '2020', 'A', { numista_id: '1', numista_issue_id: '2' }),
});

test('price reminder', async (t) => {
  const setup = (settings = {}, extraFiles = {}) =>
    createPlugin({
      files: { ...priced(), ...extraFiles },
      settings: { numistaApiKey: 'key', ...settings },
    });
  const now = Date.parse('2026-12-08T10:00:00Z');

  await t.test('never updated', async () => {
    const { plugin } = await setup();
    assert.deepEqual(plugin.priceReminder(plugin.getRows(), now), { days: null });
  });

  await t.test('due after the set number of days, not before', async () => {
    const { plugin } = await setup({
      pricesLastUpdate: new Date(now - 31 * DAY).toISOString(),
    });
    assert.deepEqual(plugin.priceReminder(plugin.getRows(), now), { days: 31 });
    plugin.settings.pricesLastUpdate = new Date(now - 29 * DAY).toISOString();
    assert.equal(plugin.priceReminder(plugin.getRows(), now), null);
  });

  await t.test('a newer price history entry counts as an update', async () => {
    const { plugin } = await setup(
      { pricesLastUpdate: new Date(now - 90 * DAY).toISOString() },
      {
        '2 Euro/Coins/Malta/h.md': coin('Malta', '2021', 'H', {
          price_history: [{ date: '2026-12-01', currency: 'EUR', prices: { unc: 3 } }],
        }),
      }
    );
    assert.equal(plugin.priceReminder(plugin.getRows(), now), null);
  });

  await t.test('off with 0 days, without an API key or Numista coins', async () => {
    let { plugin } = await setup({ priceReminderDays: 0 });
    assert.equal(plugin.priceReminder(plugin.getRows(), now), null);
    ({ plugin } = await createPlugin({ files: priced() }));
    assert.equal(plugin.priceReminder(plugin.getRows(), now), null);
    ({ plugin } = await createPlugin({
      files: { '2 Euro/Coins/Malta/x.md': coin('Malta', '2020', 'X') },
      settings: { numistaApiKey: 'key' },
    }));
    assert.equal(plugin.priceReminder(plugin.getRows(), now), null);
  });

  await t.test('"Later" hides the reminder for a week', async () => {
    const { plugin } = await setup();
    const el = new FakeElement('div');
    const box = plugin.renderPriceReminder(el, plugin.getRows());
    assert.match(box.children[0].text, /not been updated yet/);
    await box.findAll((e) => e.text === 'Later')[0].onclick();
    assert.equal(el.children.length, 0);
    assert.equal(plugin.priceReminder(plugin.getRows()), null);
    assert.deepEqual(plugin.priceReminder(plugin.getRows(), Date.now() + 8 * DAY), { days: null });
  });

  await t.test('updating prices records the date and clears "Later"', async () => {
    const { plugin } = await setup({ priceReminderSnoozed: new Date().toISOString() });
    plugin.api = async () => ({ currency: 'EUR', prices: [{ grade: 'unc', price: 3 }] });
    await plugin.updateNumistaPricesRun();
    assert.ok(Date.now() - Date.parse(plugin.settings.pricesLastUpdate) < 60000);
    assert.equal(plugin.settings.priceReminderSnoozed, '');
    assert.equal(plugin.priceReminder(plugin.getRows()), null);
  });

  await t.test('the dashboard shows the reminder at the top', async () => {
    const { plugin } = await setup({
      pricesLastUpdate: new Date(Date.now() - 45 * DAY).toISOString(),
    });
    const el = new FakeElement('div');
    await plugin.renderDashboard(el);
    const box = el.findAll((e) => e.cls === 'twoeuro-reminder')[0];
    assert.equal(box.children[0].text, 'Numista prices were last updated 45 days ago.');
  });
});

test('shared web page', async (t) => {
  await t.test('the page shows progress and coins, without prices or notes', async () => {
    const { plugin } = await createPlugin({ files: files() });
    const html = await plugin.buildHtmlPage(plugin.getRows(), 'whole collection');
    assert.match(html, /^<!DOCTYPE html>/);
    assert.match(html, /<title>My 2 euro coin collection<\/title>/);
    assert.match(html, /<span>1 \/ 5<\/span><span class="muted">20%<\/span>/);
    assert.match(html, /Fire &lt;brigade&gt;/, 'escaped');
    assert.doesNotMatch(html, /<brigade>/);
    const coins = html.slice(html.indexOf('<h2>Coins</h2>'));
    assert.doesNotMatch(coins, /secret note|77|100|€|PLN/);
    assert.match(html, /<h2>Italy <span class="muted">0 \/ 2<\/span><\/h2>/);
    assert.match(html, /<section class="country no-owned">/);
    assert.equal((html.match(/<figure class="owned">/g) || []).length, 1);
    assert.equal((html.match(/<figure class="missing">/g) || []).length, 4);
    assert.match(html, /class="c" style="--l:\d+%"><title>Malta: 1 \/ 3 \(33%\)<\/title>/);
  });

  await t.test('the export writes an HTML file in the collection folder', async () => {
    const { plugin, vault } = await createPlugin({ files: files(), language: 'pl' });
    const result = await plugin.exportCoinList('html');
    assert.match(result.path, /^2 Euro\/Kolekcja 2 euro \d{4}-\d{2}-\d{2}\.html$/);
    assert.equal(result.count, 5);
    assert.match(vault.files.get(result.path), /<html lang="pl">/);
    assert.match(vault.files.get(result.path), /Moja kolekcja monet 2 euro/);
  });

  await t.test('the export follows the filters', async () => {
    const { plugin, vault } = await createPlugin({ files: files() });
    plugin.setDashboardState({ country: 'Italy' });
    const result = await plugin.exportCoinList('html');
    assert.equal(result.count, 2);
    assert.doesNotMatch(vault.files.get(result.path), /Ta Skorba/);
  });
});
