'use strict';
/* The user's own coin name (title_custom), shown when the interface is not in English. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { createPlugin, coinNote } = require('./helpers/load-plugin');

const path = '2 Euro/Coins/Andorra/a.md';
const files = () => ({
  [path]: coinNote({
    country: 'Andorra',
    year: '2014',
    title: '2 Euro (Council of Europe)',
    title_custom: '20. rocznica członkostwa Andory w Radzie Europy',
    mintage: 85000,
  }),
});

test('own coin title', async (t) => {
  await t.test('the own title is shown when the interface is not in English', async () => {
    const pl = await createPlugin({ files: files(), language: 'pl' });
    const row = pl.plugin.getRows()[0];
    assert.equal(row.title_custom, '20. rocznica członkostwa Andory w Radzie Europy');
    assert.equal(pl.plugin.coinTitle(row), '20. rocznica członkostwa Andory w Radzie Europy');
    // Any other language shows it too: it is the user's own name, not a Polish one.
    const de = await createPlugin({ files: files(), language: 'de' });
    assert.equal(
      de.plugin.coinTitle(de.plugin.getRows()[0]),
      '20. rocznica członkostwa Andory w Radzie Europy'
    );
    const en = await createPlugin({ files: files(), language: 'en' });
    assert.equal(en.plugin.coinTitle(en.plugin.getRows()[0]), '2 Euro (Council of Europe)');
  });

  await t.test('a coin without an own title shows the Numista title', async () => {
    const { plugin } = await createPlugin({
      files: { [path]: coinNote({ country: 'Andorra', year: '2014', title: '2 Euro (X)' }) },
      language: 'pl',
    });
    assert.equal(plugin.coinTitle(plugin.getRows()[0]), '2 Euro (X)');
  });

  await t.test('synchronization keeps the own title', async () => {
    const { plugin, vault } = await createPlugin({ files: files() });
    const row = plugin.getRows()[0];
    // Synchronization sends Numista data without title_custom.
    await plugin.upsert(
      { country: 'Andorra', year: '2014', title: '2 Euro (Council of Europe)', mintage: 90000 },
      row.file
    );
    assert.match(vault.files.get(path), /title_custom: 20\. rocznica członkostwa Andory/);
    assert.match(vault.files.get(path), /mintage: 90000/);
  });

  await t.test('the editor changes the own title, clearing it leaves it empty', async () => {
    const { plugin, vault } = await createPlugin({ files: files(), language: 'pl' });
    const row = plugin.getRows()[0];
    await plugin.upsert({ ...row, title_custom: 'Rada Europy' }, row.file);
    assert.match(vault.files.get(path), /title_custom: Rada Europy/);
    plugin.invalidateRows();
    await plugin.upsert({ ...plugin.getRows()[0], title_custom: '' }, row.file);
    assert.match(vault.files.get(path), /title_custom: ""/);
  });

  await t.test('synchronization adds an empty own title to an older note', async () => {
    const older = '2 Euro/Coins/Malta/old.md';
    const { plugin, vault } = await createPlugin({
      files: { [older]: coinNote({ country: 'Malta', year: '2020', title: 'Old' }) },
    });
    const row = plugin.getRows()[0];
    await plugin.upsert({ country: 'Malta', year: '2020', title: 'Old', mintage: 5 }, row.file);
    assert.match(vault.files.get(older), /title_custom: ""/);
  });

  await t.test('a new coin note has an own title right after the title', async () => {
    const { plugin, vault } = await createPlugin();
    const file = await plugin.upsert({ country: 'Malta', year: '2025', title: 'Mdina' }, null);
    assert.match(vault.files.get(file.path), /\ntitle: Mdina\ntitle_custom: ""\n/);
  });

  await t.test('a new coin can be saved with an own title', async () => {
    const { plugin, vault } = await createPlugin({ language: 'pl' });
    const file = await plugin.upsert(
      { country: 'Malta', year: '2025', title: 'Mdina', title_custom: 'Mdina – Miasto Ciszy' },
      null
    );
    assert.match(vault.files.get(file.path), /title_custom: Mdina – Miasto Ciszy/);
  });

  await t.test('the coin list and the search use the own title', async () => {
    const { plugin, vault } = await createPlugin({ files: files(), language: 'pl' });
    const result = await plugin.exportCoinList('list');
    assert.match(
      vault.files.get(result.markdownPath),
      /\| Andorra \| Okolicznościowa \| 20\. rocznica członkostwa Andory w Radzie Europy \|/
    );
    const found = plugin.filterRowsByState(plugin.getRows(), {
      mode: 'all',
      country: '',
      year: '',
      searchText: 'radzie europy',
    });
    assert.equal(found.length, 1);
  });
});
