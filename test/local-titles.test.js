'use strict';
/* Titles in the interface language (title_pl, title_de, …). */
const test = require('node:test');
const assert = require('node:assert/strict');
const { createPlugin, coinNote } = require('./helpers/load-plugin');

const path = '2 Euro/Coins/Andorra/a.md';
const files = () => ({
  [path]: coinNote({
    country: 'Andorra',
    year: '2014',
    title: '2 Euro (Council of Europe)',
    title_pl: '20. rocznica członkostwa Andory w Radzie Europy',
    mintage: 85000,
  }),
});

test('titles in the interface language', async (t) => {
  await t.test('the Polish title is shown in Polish, the Numista title otherwise', async () => {
    const pl = await createPlugin({ files: files(), language: 'pl' });
    const row = pl.plugin.getRows()[0];
    assert.deepEqual(row.local_titles, { pl: '20. rocznica członkostwa Andory w Radzie Europy' });
    assert.equal(pl.plugin.coinTitle(row), '20. rocznica członkostwa Andory w Radzie Europy');
    const en = await createPlugin({ files: files(), language: 'en' });
    assert.equal(en.plugin.coinTitle(en.plugin.getRows()[0]), '2 Euro (Council of Europe)');
    const de = await createPlugin({ files: files(), language: 'de' });
    assert.equal(de.plugin.coinTitle(de.plugin.getRows()[0]), '2 Euro (Council of Europe)');
  });

  await t.test('synchronization keeps the Polish title', async () => {
    const { plugin, vault } = await createPlugin({ files: files() });
    const row = plugin.getRows()[0];
    // Synchronization sends Numista data without title_<language> fields.
    await plugin.upsert(
      { country: 'Andorra', year: '2014', title: '2 Euro (Council of Europe)', mintage: 90000 },
      row.file
    );
    assert.match(vault.files.get(path), /title_pl: 20\. rocznica członkostwa Andory/);
    assert.match(vault.files.get(path), /mintage: 90000/);
  });

  await t.test('the editor changes or removes the Polish title', async () => {
    const { plugin, vault } = await createPlugin({ files: files(), language: 'pl' });
    const row = plugin.getRows()[0];
    await plugin.upsert({ ...row, title_pl: 'Rada Europy' }, row.file);
    assert.match(vault.files.get(path), /title_pl: Rada Europy/);
    plugin.invalidateRows();
    await plugin.upsert({ ...plugin.getRows()[0], title_pl: '' }, row.file);
    assert.doesNotMatch(vault.files.get(path), /title_pl/);
  });

  await t.test('a new coin can be saved with a Polish title', async () => {
    const { plugin, vault } = await createPlugin({ language: 'pl' });
    const file = await plugin.upsert(
      { country: 'Malta', year: '2025', title: 'Mdina', title_pl: 'Mdina – Miasto Ciszy' },
      null
    );
    assert.match(vault.files.get(file.path), /title_pl: Mdina – Miasto Ciszy/);
  });

  await t.test('the coin list and the search use the Polish title', async () => {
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
