'use strict';
/* Joint issues in the dashboard and the change history of a coin. */
const test = require('node:test');
const assert = require('node:assert/strict');
const YAML = require('yaml');
const { createPlugin, coinNote } = require('./helpers/load-plugin');
const { FakeElement } = require('./helpers/fake-dom');

const note = (country, year, title, extra = {}) =>
  coinNote({ country, year, title, coin_type: 'commemorative', ...extra });

const frontmatter = (content) => YAML.parse(content.match(/^---\n([\s\S]*?)\n---/)[1]);

const jointFiles = () => ({
  '2 Euro/Coins/Finland/rome.md': note('Finland', '2007', '2 Euro (Treaty of Rome)', {
    owned: true,
  }),
  '2 Euro/Coins/Malta/rome.md': note('Malta', '2007', '2 Euro (Treaty of Rome)'),
  '2 Euro/Coins/Germany/rome-a.md': note('Germany', '2007', '2 Euro (Treaty of Rome)', {
    mint_mark: 'A',
    owned: true,
  }),
  '2 Euro/Coins/Germany/rome-d.md': note('Germany', '2007', '2 Euro (Treaty of Rome)', {
    mint_mark: 'D',
  }),
  // Same title, another year: not part of the 2007 joint issue.
  '2 Euro/Coins/Italy/rome-2017.md': note('Italy', '2017', '2 Euro (Treaty of Rome)', {
    owned: true,
  }),
  '2 Euro/Coins/Finland/flag.md': note('Finland', '2015', '2 Euro (European Union Flag)', {
    owned: true,
  }),
  '2 Euro/Coins/Malta/other.md': note('Malta', '2020', '2 Euro (Something else)'),
});

const renderJoint = async (plugin) => {
  const el = new FakeElement('div');
  await plugin.renderDashboard(el);
  const section = el.findAll((e) => e.cls.split(' ').includes('twoeuro-joint'))[0];
  const issues = section
    ? section
        .findAll((e) => e.cls === 'twoeuro-joint-issue')
        .map((issue) => ({
          name: issue.findAll((e) => e.cls === 'twoeuro-joint-name')[0].text,
          count: issue.findAll((e) => e.cls === 'twoeuro-joint-count')[0].text,
          chips: issue
            .findAll((e) => e.cls.startsWith('twoeuro-joint-chip '))
            .map((chip) => `${chip.cls.replace('twoeuro-joint-chip ', '')} ${chip.text}`),
        }))
    : [];
  return { section, issues };
};

test('joint issues', async (t) => {
  await t.test('each joint issue shows its countries and their progress', async () => {
    const { plugin } = await createPlugin({ files: jointFiles() });
    const { section, issues } = await renderJoint(plugin);
    assert.ok(section);
    assert.equal(section.children[0].text, 'Joint issues (1 of 2 complete)');
    assert.deepEqual(issues, [
      {
        name: '2007 · Treaty of Rome',
        count: '2 / 3 countries',
        chips: ['is-owned ✓ Finland', 'is-partial ✓ Germany 1/2', 'is-missing ○ Malta'],
      },
      {
        name: '2015 · EU flag',
        count: '1 / 1 countries',
        chips: ['is-owned ✓ Finland'],
      },
    ]);
  });

  await t.test('the filters do not change the joint issues', async () => {
    const { plugin } = await createPlugin({ files: jointFiles() });
    plugin.setDashboardState({ country: 'Malta', mode: 'missing' });
    const { issues } = await renderJoint(plugin);
    assert.equal(issues.length, 2);
    assert.equal(issues[0].count, '2 / 3 countries');
  });

  await t.test('no section without joint issue coins', async () => {
    const { plugin } = await createPlugin({
      files: { '2 Euro/Coins/Malta/other.md': note('Malta', '2020', '2 Euro (X)') },
    });
    const { section } = await renderJoint(plugin);
    assert.equal(section, undefined);
  });

  await t.test('the section remembers whether it is open', async () => {
    const { plugin } = await createPlugin({ files: jointFiles(), language: 'pl' });
    let { section } = await renderJoint(plugin);
    assert.equal(section.open, false);
    assert.equal(section.children[0].text, 'Wspólne emisje (kompletne: 1 z 2)');
    section.open = true;
    section.listeners.toggle();
    ({ section } = await renderJoint(plugin));
    assert.equal(section.open, true);
  });
});

const path = '2 Euro/Coins/Malta/mdina.md';
const files = () => ({
  [path]: note('Malta', '2025', '2 Euro (Mdina)', { acquisition_currency: 'PLN', quantity: 1 }),
});

test('change history', async (t) => {
  await t.test('the editor records what changed, newest first', async () => {
    const { plugin, vault } = await createPlugin({ files: files() });
    const row = plugin.getRows()[0];
    await plugin.upsert({ ...row, owned: true, acquisition_price: '12.5' }, row.file, {
      log: true,
    });
    plugin.invalidateRows();
    await plugin.upsert({ ...plugin.getRows()[0], notes: 'From a fair' }, row.file, { log: true });
    const log = frontmatter(vault.files.get(path)).change_log;
    assert.deepEqual(
      log.map(({ field, from, to }) => ({ field, from, to })),
      [
        { field: 'notes', from: undefined, to: undefined },
        { field: 'owned', from: false, to: true },
        { field: 'acquisition_price', from: '', to: 12.5 },
      ]
    );
    assert.match(log[0].date, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
  });

  await t.test('saving without changes adds nothing', async () => {
    const { plugin, vault } = await createPlugin({ files: files() });
    const row = plugin.getRows()[0];
    await plugin.upsert({ ...row }, row.file, { log: true });
    assert.equal(frontmatter(vault.files.get(path)).change_log, undefined);
  });

  await t.test('synchronization does not record and keeps the history', async () => {
    const { plugin, vault } = await createPlugin({ files: files() });
    const row = plugin.getRows()[0];
    await plugin.upsert({ ...row, owned: true }, row.file, { log: true });
    await plugin.upsert(
      { country: 'Malta', year: '2025', title: '2 Euro (Mdina)', owned: false, mintage: 9 },
      row.file
    );
    const fm = frontmatter(vault.files.get(path));
    assert.equal(fm.change_log.length, 1);
    assert.equal(fm.mintage, 9);
  });

  await t.test('a coin added in the editor starts its history', async () => {
    const { plugin, vault } = await createPlugin();
    const file = await plugin.upsert({ country: 'Malta', year: '2026', title: 'New' }, null, {
      log: true,
    });
    assert.deepEqual(
      frontmatter(vault.files.get(file.path)).change_log.map((e) => e.field),
      ['created']
    );
  });

  await t.test('the history keeps the newest 30 entries', async () => {
    const { plugin, vault } = await createPlugin({ files: files() });
    for (let i = 1; i <= 35; i++) {
      plugin.invalidateRows();
      const row = plugin.getRows()[0];
      await plugin.upsert({ ...row, quantity: i + 1 }, row.file, { log: true });
    }
    const log = frontmatter(vault.files.get(path)).change_log;
    assert.equal(log.length, 30);
    assert.equal(log[0].to, 36);
  });

  await t.test('the editor shows the history in the interface language', async () => {
    const { plugin } = await createPlugin({ files: files(), language: 'pl' });
    const row = plugin.getRows()[0];
    await plugin.upsert({ ...row, owned: true, coin_type: 'national' }, row.file, { log: true });
    plugin.invalidateRows();
    const el = new FakeElement('div');
    plugin.renderChangeLog(el, plugin.getRows()[0]);
    const details = el.children[0];
    assert.equal(details.children[0].text, 'Historia zmian (2)');
    const texts = details.findAll((e) => e.cls === 'twoeuro-change-log-text').map((e) => e.text);
    assert.deepEqual(texts, ['Mam tę monetę: nie → tak', 'Typ: Okolicznościowa → Narodowa']);
  });

  await t.test('nothing is shown for a coin without history', async () => {
    const { plugin } = await createPlugin({ files: files() });
    const el = new FakeElement('div');
    assert.equal(plugin.renderChangeLog(el, plugin.getRows()[0]), null);
    assert.equal(el.children.length, 0);
  });
});
