# 2 Euro Collection for Obsidian

[![Dependency Security](https://github.com/wkasjanowicz/Obsidian-Two-Euro-Collection/actions/workflows/security.yml/badge.svg?branch=main)](https://github.com/wkasjanowicz/Obsidian-Two-Euro-Collection/actions/workflows/security.yml)

A mobile-friendly Obsidian plugin for maintaining a structured catalogue of 2 euro coins. The plugin stores every coin as a Markdown note with YAML frontmatter, keeps covers in the vault, can synchronize official issues from Numista, and provides a searchable dashboard with ownership tracking.

<!-- VERSION-START -->
> Current plugin version: **0.7.13**
<!-- VERSION-END -->

> Minimum Obsidian version: **1.13.0**  
> Desktop-only: **No**. The plugin also works in Obsidian Mobile.

![2 Euro Collection dashboard](Assets/desktop-main.png)

## Features

- Generates and maintains a Markdown-based 2 euro coin catalogue: one note per coin issue and mint variant.
- Synchronizes official 2 euro issues from Numista. By default only coins missing from the collection are added, so existing coins cost no API requests.
- Recognizes coins you added manually and links them to Numista instead of creating duplicates.
- Updates Numista prices on demand, reminds you when they are out of date, and keeps a history of the collection value and of each coin's prices.
- Shows statistics: progress by country and year, collection value (UNC), cost to complete, money spent and coins for swap, and a map of Europe shaded by the progress of each country.
- Tracks the joint issues of all euro countries (2007, 2009, 2012, 2015, 2022) country by country.
- Your own sets of coins (for example Castles or For sale), each with its progress, filter, exports and web page.
- Checks the collection data for problems (duplicates, wrong dates, suspicious prices, missing cover files…) and fixes some of them with one click.
- Groups the grid by country or year; filters by text, country, year, set, ownership, type, coins for swap and cover dot colour.
- Sorts by year, country, or by history: recently added, recently acquired or recently changed coins.
- Exports lists of missing, owned or swap coins to a Markdown checklist, and a printable coin list (a table per year with mintage, price paid and ownership); each also as a CSV file. A shopping list of missing coins from the cheapest, with the cost to complete.
- Saves the collection as a one-file web page to share: progress, map, and every coin with a small picture.
- Own coin names (for example in your language) shown instead of the English Numista titles.
- Checks Numista weekly for new 2 euro coins that are not in the collection yet and offers to synchronize them.
- Creates an Obsidian Bases view of the collection: cover gallery and tables of all, missing, owned and swap coins.
- Downloads coin covers into the vault; supports custom covers, cover locking, reference covers and photo attribution.
- Removes image backgrounds (white, black or any uniform colour) and saves covers as compact WebP images.
- Tracks ownership, quantity, acquisition date, price per piece, currency, condition and notes, with a change history of each coin.
- Supports batch selection, duplication, deletion and image processing.
- Interface in English, Polish, German and French.
- Works on desktop and mobile.

## Installation

### Manual installation

1. Close Obsidian or disable the previous version of the plugin.
2. In the target vault, create this folder:

   ```text
   .obsidian/plugins/two-euro-collection/
   ```

3. Copy the following files into that folder:

   ```text
   main.js
   manifest.json
   styles.css
   ```

4. Start Obsidian.
5. Open **Settings → Community plugins**.
6. Turn off **Restricted mode** if required.
7. Enable **2 Euro Collection**.

The final plugin directory should look like this:

```text
.obsidian/plugins/two-euro-collection/
├── main.js
├── manifest.json
└── styles.css
```

> When replacing an existing version, reload Obsidian after copying the files. On mobile, make sure the complete `.obsidian/plugins/two-euro-collection` folder is synchronized to the device.

### First run and initial configuration

After installing the plugin, open **Settings → 2 Euro Collection**.
Before starting, review the collection location settings:

- **Root folder** – the parent folder where the collection will be stored;
- **Collection name** – the name of the 2 euro collection folder;
- **Coins folder** – the folder containing individual coin notes;
- **Covers folder** – the folder used for local coin images.

The **Initial configuration** section contains two setup steps.

#### Step 1: Create collection structure

Select **Create structure**.
The plugin creates the folders required by 2 Euro Collection and the main collection dashboard. Run this step first when configuring a new vault.

Example structure:

`````text
2 Euro/
 ├── 🪙 Kolekcja 2 Euro.md
 ├── Coins/
 └── Covers/

The 🪙 Kolekcja 2 Euro.md note contains the code block used by the plugin to render the collection dashboard::

````markdown
```two-euro-collection

`````

````

Do not remove that code block if the dashboard is to remain visible.

#### Step 2: Install starter collection

This step is optional.

Select **Install starter collection** to add a prepared set of example coins together with their local cover images.

The starter collection is designed to make the initial setup easier. It does not represent the author's collection, and all imported coins initially remain marked as not owned.

During installation:

 -only missing coins are created;
- existing coins are not replaced;
- existing user data is not modified;
- prepared cover images are stored locally;
- starter collection covers are protected from automatic replacement.

Running the starter collection installation again should not create duplicates of existing coins.

After completing the initial configuration, open the collection using the ribbon icon or the **2 Euro Collection: Open collection** command.

#### Adding more coins

After the initial configuration, the catalogue can be expanded in two ways:

**Synchronize with Numista**
- Configure your Numista API key.
- Open the collection dashboard.
- Open the **2 Euro Collection** sidebar if it is not already visible.
- Select **Synchronize**.
- Wait for the synchronization to finish.
- If required, select **Download covers** to download missing local images.

Synchronization creates or updates notes for official 2 euro issues while preserving local ownership data and protected or custom covers.

**Add coins manually**
- Select + Add in the sidebar or run 2 Euro Collection: Add coin.
- Enter at least Country, Year, and Title / design.
- Select National or Commemorative.
- Add a mint mark when the issue has a mint variant.
- Select Save.

Manual entries use `source: manual` and are not removed by the command that cleans unofficial Numista imports.

## Numista API configuration

Numista provides API access to its numismatic catalogue. Sign in to Numista, activate API access, and generate an API key from the Numista API page. See the [official Numista API page](https://en.numista.com/api/index.php) and [API documentation](https://en.numista.com/api/doc/index.php).

To configure the plugin:

1. Open **Obsidian Settings → 2 Euro Collection**.
2. Paste the key into **Numista API key**.
3. Leave the settings page. Obsidian saves the plugin settings automatically.
4. Run **Synchronize**.

> The API key is kept in Obsidian's secure secret storage (choose or create a secret in the **Numista API key** field); a key saved by older plugin versions in `data.json` is moved there automatically.

### Synchronization, prices and API requests

- **Only new coins (default).** Synchronization skips coins already in the collection without sending any request for them. A coin is recognized by its Numista id or, for coins added manually, by country, year, title and mint (punctuation and case are ignored). Manually added coins are linked to Numista instead of being duplicated. To re-check and update existing coins, enable **Update existing coins during synchronization** in the settings.
- **National coins** are one Numista type spanning many years. Without a year filter the plugin adds only the missing years. Use a year filter for the fastest synchronization.
- **Prices** are not downloaded during synchronization. Use **Update prices** in the side panel: it updates the coins visible on the dashboard (current filters) and asks for confirmation with the number of requests it will use. Each coin in the coin editor also has **Update data from Numista**.
- **Price reminder.** When prices have not been updated for 30 days (configurable in the settings, 0 turns it off), the dashboard shows a reminder with **Update prices** and **Later**, which hides it for a week. It appears only when a Numista API key is set and the collection has coins linked to Numista. Regular updates keep the collection value current and fill the [price history](#price-history).
- **Request counter.** After each operation a notice shows the number of Numista requests used; the plugin settings show the total for the current month.
- **Cache.** Catalogue data downloaded from Numista is reused for 7 days (configurable, 0 disables it), so repeating a synchronization of the same range is almost free.
- **Stop.** While a synchronization, price update, cover download or conversion is running, the side panel shows a **Stop** button (also available as a command).
- If Numista rejects the API key (HTTP 401/403), synchronization stops at once with a clear message.
- **New coins.** After start-up the plugin checks Numista (every 7 days by default, configurable, 0 turns it off) for 2 euro coins of the current year — from October also of the next year — that are not in the collection. It uses 3–6 requests and, when something is found, shows a notice with a **Synchronize** button for that year. **Check Numista for new 2 euro coins** runs the check at any time.
- **Show the last synchronization report** (command) lists the Numista types skipped during the last synchronization with the reason (other country, not an official 2 euro coin, matched an existing coin…), which helps when a coin is missing.

### What synchronization reads from Numista

For supported official issues, the plugin can read and store:

- issuer/country;
- year and mint letter;
- title/design;
- standard or commemorative type;
- Numista type and issue identifiers;
- Numista URL;
- mintage;
- obverse image URL;
- photo author/copyright and photo license metadata when supplied;
- numismatic values by grade in EUR when supplied by the API.

The synchronizer filters the results to official 2 euro issuers and standard-circulation or circulating commemorative object types. Entries identified as medals, tokens, patterns, trials, fantasy issues, souvenirs, replicas, or copies are excluded. The command **Remove unofficial Numista imports** can clean older imported entries while preserving owned coins, locked covers, custom covers, and manual entries.

## Reading local coin data

Each catalogue entry is a normal Markdown file in the `Coins` folder. The plugin reads the YAML frontmatter and renders it as a dashboard card.

Example:

```yaml
---
coin_id: coin-12345-67890
denomination: 2
currency: EUR
country: Finland
year: '1999'
coin_type: national
title: 2 Euro (1st type, 1st map)
title_custom: ''
mint_mark: M
owned: true
quantity: 1
acquisition_date: 2026-01-15
acquisition_price: 4.50
acquisition_currency: EUR
condition: UNC
source: numista
numista_id: '12345'
numista_issue_id: '67890'
cover: '[[11 - Collections/2 Euro/Covers/Finland-1999-National-M.png]]'
reference_year: '1999'
cover_locked: true
own_cover: false
added: 2026-01-15T10:30
change_log:
  - date: 2026-01-15T10:32
    field: owned
    from: false
    to: true
---
````

`title_custom` is your own name for the coin (see [Own coin names](#own-coin-names)); it is empty when you have not set one. `added` records when the note was created and is used by the **Recently added** sorting; notes created before version 0.7.5 have no `added` and use the file's creation date instead. `change_log` lists the changes you made in the editors (see [Change history](#change-history)). `price_history` keeps Numista prices over time (see [Price history](#price-history)).

You may inspect or edit these notes directly, but using the plugin editor is safer because it normalizes fields and refreshes the dashboard.

## Covers and images

Covers are stored in the configured `Covers` folder and linked from coin frontmatter.

### Download missing covers

Use **Download covers** in the sidebar or run **2 Euro Collection: Download missing covers**. The operation:

- processes Numista entries without a local cover;
- skips locked covers;
- downloads the Numista obverse picture;
- saves the image locally;
- updates the Markdown note.

### Manage one coin cover

Click the coin image to open **Coin cover and data**.

![Coin cover and data editor](Assets/desktop-coin-editor.png)

Available cover actions:

- **Remove background**: removes a light background and saves a protected PNG.
- **Catalog coin**: removes the background, crops and centers the coin, applies a light contrast/highlight adjustment, saves a PNG, and locks the cover.
- **Load cover from disk**: imports a local image, marks it as a custom cover, sets the reference year to the coin year, and locks it.
- **Download cover from Numista**: downloads the Numista image for that coin.
- **Update data from Numista**: refreshes catalogue data, photo attribution, mintage, and available valuation fields.
- **Undo change**: restores the last saved note and cover snapshot for that coin.

### Cover protection and reference covers

- **Lock cover** (`cover_locked: true`) prevents synchronization and bulk downloading from replacing the image.
- **Custom cover** (`own_cover: true`) also activates cover protection.
- **Cover reference year** lets another issue reuse an already available cover from the same country and coin type.
- Reference-year suggestions are taken from locked coins with the same country, title, and type.

### Image indicator dots

The dot in the upper-right corner of a coin image describes the cover state:

- **Green**: the image matches the coin year.
- **Orange**: the card uses a reference image from another year.
- **Red**: the reference year is missing or the requested reference image could not be resolved.
- **Blue**: a custom cover is in use and protected.

These dots indicate image/reference status. They do not indicate whether the coin is owned. To show only coins with a dot of one colour, use the **Cover dot** filter in the side panel.

## Filtering and sorting

Open the right sidebar with **2 Euro Collection: Open collection panel**. The dashboard can be filtered by:

- **Search**: country, title, year, or mint mark;
- **Country**;
- **Year**;
- **All**;
- **Owned**;
- **Missing**;
- **Commemorative**;
- **National**;
- **For swap (2+)**: owned coins you have at least two pieces of;
- **Cover dot**: coins whose [image indicator dot](#image-indicator-dots) is green, orange, red or blue.

Available sorting modes:

- Year: ascending;
- Year: descending;
- Country: ascending;
- Country: descending;
- **Recently added**: newest coin notes first (the `added` property, otherwise the file's creation date). Coins added by one synchronization have the same date and keep the year order;
- **Recently acquired**: by acquisition date, newest first; coins without a date come last;
- **Recently changed**: by the last change of the note, newest first. Price and cover updates from Numista also count as changes.

**Group by** country or year adds headings with the progress of each group (for example `France 34 / 41`). The group order follows the sort direction.

The counter above the grid is calculated from the currently filtered list, for example `Owned: 6 / 48` after applying filters. Filters, sorting and grouping are remembered after restarting Obsidian.

Keyboard: use the arrow keys to move between cards, **Enter** to open a coin and **Space** to select it.

![Five-column filtered view](Assets/desktop-five-columns.png)

## Statistics and value history

Expand **Statistics** above the grid. All figures are calculated for the coins matching the current filters:

![Statistics with the progress map](Assets/desktop-statistics.png)

From the top, the screenshot shows the summary cards (owned coins, collection value, money spent, cost to complete, coins for swap), the progress map of Europe with its legend, progress bars by country and by year, and the value history of the whole collection with the change since the previous snapshot. On the map the brighter the green, the more of the country's coins you own; non-euro countries are dark grey, and the small circles mark the microstates and Malta. The numbers in the screenshot are sample data.

The section contains:

- owned coins and progress, for example `34 / 41 (83%)`;
- **collection value (UNC)**: Numista UNC price × quantity of owned coins;
- **spent on purchases**: acquisition price per piece × quantity, per currency;
- **cost to complete (UNC)**: the sum of Numista UNC prices of the missing coins, with the number of missing coins without a price; ✓ when the range is complete;
- **coins for swap** and the number of spare pieces;
- progress **by country** and **by year** with progress bars;
- a **progress map** of Europe: each euro country is shaded from a light tint (nothing owned) to full green (complete), countries without coins in the filters are grey. Andorra, Monaco, San Marino, the Vatican, Malta and Luxembourg are also shown as dots, which are easier to click. Hover a country to see `owned / total (percent)`; click it to show only its coins, click it again to show all countries. The map uses all filters except the country, so the other countries stay visible after clicking one.

### Joint issues

Below the statistics, the folded **Joint issues** section lists the commemorative coins issued by all euro countries with the same design: 2007 Treaty of Rome, 2009 Economic and Monetary Union, 2012 ten years of euro cash, 2015 EU flag and 2022 Erasmus programme. A coin belongs to a joint issue when its year and its Numista title match; the participants are the countries that have a coin of that issue in your collection.

![Joint issues section](Assets/desktop-joint-issues.png)

The screenshot shows the section unfolded: one block per joint issue, the year and name on the left, the number of countries you have on the right, a green progress bar and, below it, every participating country. Germany has five mints (A, D, F, G, J), so its chip counts them (`4/5`); in 2015 the Netherlands also issued coloured variants (`3/4`). Countries are listed alphabetically by their English names. The ownership in the screenshot is sample data.

For each issue you see `owned / total countries`, a progress bar and a chip per country:

- green ✓: you own all of the country's coins of the issue;
- orange ✓ with a count, e.g. `Germany 4/5`: you own some mints or variants;
- grey ○: missing.

Click a chip to open the editor of that country's first missing coin and tick **I own this coin**. The section always covers the whole collection, whatever the filters, and remembers whether it is open.

The **value history** stores one snapshot of the whole collection per day. A snapshot is saved automatically after **Update prices**, or manually with the command **Save collection value snapshot**.

### Sets

Sets are your own groups of coins inside the collection, for example *Castles*, *Gift for Tom* or *For sale*. A coin can be in several sets. They are kept in the note as the `sets` property (a list), so you can also use them in Bases and searches.

- **Add coins to a set:** select coins on the dashboard, type a set name under **Set of the selected coins** in the side panel (existing names are suggested) and click **Add to set**; **Remove from set** takes them out. Or type the sets, separated by commas, in the **Sets** field of the coin editor.
- **Show a set:** choose it in the **Set** filter in the side panel (**In no set** shows coins without a set), or click it in the **Sets** section of the dashboard.
- **Sets** section: below the statistics, a folded section lists every set with `owned / total (%)` and a progress bar. It always covers the whole collection; the active set is highlighted and a second click clears the filter.

While a set is chosen, the statistics, the map, exports (lists, shopping list) and the web page to share cover only its coins, so every set has its own progress and its own page. Synchronization never changes sets, and adding or removing a coin is recorded in its change history.

## Exporting lists

In the side panel choose **Missing coins**, **Owned coins** or **Coins for swap** (the other choices are described below) and click **Export list** (also available as commands). The export uses the current country, year, type and search filters and creates two files in the collection folder:

- a Markdown note with a checklist grouped by country and links to Numista, which opens automatically;
- a CSV file for spreadsheets (UTF-8, opens correctly in Excel).

The swap list includes the number of spare pieces, the owned list the quantity.

### Coin list (table)

Choose **Coin list (table)** and click **Export list**, or use the command **Export coin list (filtered range) as a table to Markdown and CSV**. It lists all coins in the filtered range (owned and missing), like a printed collector's checklist: one table per year, with the year's progress in the heading, for example `2004 (2 / 6)`. Columns:

| No. | Country | Type | Motif | Mintage | Price paid (PLN) | Owned |
| --: | --- | --- | --- | --: | --: | :-: |
| 1. | Finland | Commemorative | Enlargement of the European Union | 1 000 000 | 12.50 | ✓ |
| 2. | Greece | Commemorative | Olympic Games | 35 000 000 | 9.00 | ✓ ×3 |
| 3. | Vatican | Commemorative | State anniversary | 85 000 | | |

- numbering runs through all years;
- the motif is the own coin name when the interface is not in English (see [Own coin names](#own-coin-names)), otherwise the Numista title without the "2 Euro (...)" wrapper; a mint mark is added after it, for example `Holstentor · A`;
- the price paid is shown only for coins you own. The currency of most prices is in the column header; a price in another currency keeps its symbol, for example `4.00 €`;
- **Owned** shows ✓, and ×N when you have more than one piece.

To print the list or save it as PDF, open the note and use Obsidian's **Export to PDF**. The CSV file has the same coins with separate year, mint and currency columns.

### Shopping list

Choose **Shopping list (cheapest first)** and click **Export list**. It covers the missing coins in the filtered range and helps plan purchases, for example before a coin fair:

- the **cost to complete** the range from Numista UNC prices, and a table of the missing coins and their cost for each country;
- a checklist of the missing coins from the cheapest, with the price, country, year, motif, mint and a Numista link, for example `- [ ] €3.00 · Malta · 2021 · Hagar Qim`;
- coins without a Numista price at the end.

The prices come from **Update prices**, so update them first. The CSV file has the same order with separate price and currency columns.

### Web page to share

Choose **Web page to share (HTML)** and click **Export list**. After confirmation the plugin saves `2 euro collection <date>.html` in the collection folder: a single file that opens in any browser on a computer or phone, and that you can send to someone or put on a website. It contains:

- overall progress and the map of Europe shaded by progress, with a tooltip for each country;
- progress by country;
- every coin in the filtered range with a small picture of its cover (or reference cover), year, mint and motif; owned coins are marked ✓, missing ones are grey. Buttons switch between all, owned and missing coins.

The page follows the current filters and the interface language, and adapts to light and dark mode. It does not contain prices, purchases, quantities or notes. Pictures are reduced to small thumbnails stored inside the file, so a whole collection makes a file of a few MB and preparing it may take a moment.

## Bases view

**Open collection in Bases** (command, or **Settings → Bases view → Open**) creates a `.base` file next to the dashboard and opens it. [Bases](https://help.obsidian.md/bases) is Obsidian's built-in database view of notes; the file contains:

- **Gallery** – cards with the cover of every coin;
- **All coins**, **Missing**, **Owned** and **For swap** – tables of the coin properties.

You can sort, filter, group and edit coins there natively, add your own views or columns. The plugin never changes an existing file; **Recreate** restores the default views (after confirmation).

## Editing coins and using editing fields

### Edit complete coin data

Click the text area below a coin image to open the standard editor. Click the image to open the combined cover-and-data editor.

Editable fields include:

- Country;
- Year;
- Title / design;
- Own title (`title_custom`, see [Own coin names](#own-coin-names));
- Type;
- Mint;
- I own this coin;
- Quantity;
- Acquisition date;
- Acquisition price **per piece** and currency;
- Condition;
- Cover URL;
- Cover reference year;
- Lock cover;
- Custom cover;
- Notes;
- Photo author/copyright;
- Photo license.

The numismatic value field is read-only because it is populated from Numista.

### Price history

Both editors show a folded **Price history** section once a coin has Numista prices: a line chart of one grade over time (UNC by default; choose another grade from the list) and a table of every recorded price, newest first, with a column per grade. Hover a point to see its date and price.

The history is kept in the note as the `price_history` property, oldest first, with no limit on the number of entries. It is updated from Numista:

- **Update prices** and **Update data from Numista** (in the cover-and-data editor) add an entry when the prices differ from the last one; unchanged prices add nothing;
- on the same day the last entry is replaced, so there is at most one entry per day;
- coins that already had prices before this version start their history at the next price update.

The chart appears from the second entry, so run **Update prices** from time to time.

### Change history

Both editors show a folded **Change history** section with what you changed and when, newest first, for example `I own this coin: no → yes` or `Acquisition price (per piece): — → 12.5`. It is kept in the note as the `change_log` property (the 30 newest entries) and records:

- changes saved in the coin editors (ownership, quantity, acquisition data, condition, names, type, mint, cover settings; for notes only the fact that they changed);
- adding a coin in the editor;
- cover changes: background removed, catalog style, own image loaded.

Synchronization with Numista and price updates are not recorded. **Undo change** restores the note together with its earlier history.

### Reference-year editing filter

When editing **Cover reference year**, the plugin proposes years only from coins that satisfy all of these conditions:

1. the country is the same;
2. the normalized title is the same;
3. the coin type is the same;
4. the candidate cover is locked;
5. the candidate has a local cover.

This prevents unrelated covers from being offered as references.

### Batch editing and image processing

1. Select cards using the checkbox in the upper-left corner of each card.
2. The sidebar displays the number of selected coins.
3. Choose **Catalog coin** or **Remove background** under **Processing preset**.
4. Select **Process image**.
5. Use **Clear selection** when finished.

Selected coins can also be duplicated or deleted. Deletion requires confirmation and cannot be undone through the batch action.

## Ownership tracking

A coin is owned when **I own this coin** is enabled, which stores `owned: true` in frontmatter.

- Owned cards display `✓ Owned`.
- Missing cards display `○ Missing`.
- Owned cards use a red-tinted card background in version 0.5.46.
- The top counter shows owned entries versus all entries remaining after active filters.
- Use **Quantity** when more than one copy is held.

> The ownership color is applied to the card background. The green, orange, red, and blue dots on the image describe cover/reference status instead.

## Mobile use

The plugin is not desktop-only. Install or synchronize the complete plugin folder to the mobile vault, enable the plugin in **Community plugins**, and open the collection note.

On a phone:

- the dashboard automatically uses a three-column grid;
- the collection sidebar can be opened from the plugin panel icon;
- filters, synchronization, cover downloads, and batch actions remain available;
- the coin editor changes to a single-column layout;
- tapping a coin image opens the cover-and-data editor;
- tapping the text below the image opens the standard coin editor.

### Mobile dashboard

![Mobile dashboard](Assets/mobile-main.jpg)

### Mobile actions, filters, and sorting

![Mobile sidebar](Assets/mobile-sidebar.jpg)

### Mobile cover and coin data editor

![Mobile coin editor](Assets/mobile-coin-editor.jpg)

## Interface language and layout

In the right sidebar or plugin settings you can choose:

- **Automatic** (follows the Obsidian language);
- **English**;
- **Polski**;
- **Deutsch**;
- **Français**.

### Own coin names

Numista titles are in English. Every coin note has a `title_custom` property for your own name of the coin, for example in your language; it is empty until you fill it in. Set it in the coin editor (**Own title**) or directly in the note.

When the interface language is not English, the cards, the coin list and the other exported lists show the own name; switching the interface to English shows the Numista titles again. Coins without an own name always show the Numista title. The search finds coins by both names. Synchronization with Numista never changes or removes `title_custom`.

### Folders and default currency

The folder names, the dashboard note name and the default purchase currency are set in the plugin settings. Folder changes are applied with **Apply folder settings**: existing coins, covers and the dashboard are moved to the new location and cover links in coin notes are updated.

The **Coins per row** slider supports values from 4 to 10 on desktop. Mobile uses a responsive three-column layout.

## Checking the collection data

**Check collection data** (button in the **Configuration** part of the side panel, or the command of the same name) opens a report of problems in the coin notes, grouped by kind. Each kind has a short explanation, and each coin an **Open** button that opens its editor.

| Kind | What it means | One-click fix |
| --- | --- | --- |
| Notes that are not coins | notes in the coins folder without a country or year, invisible in the collection | – |
| Duplicates | the same country, year, title and mint | **Remove duplicates** (keeps the owned copy, see *Maintenance: remove duplicates*) |
| Unknown country | not a euro country or an issuer added in the settings | – |
| Wrong year | not a year between 1999 and next year | – |
| Owned without quantity | owned with quantity 0, so not counted in money spent and swaps | **Set quantity 1** |
| Purchase data of a coin you do not own | an acquisition price (above 0) or date on a coin that is not owned | – |
| Wrong acquisition date | not YYYY-MM-DD, or in the future | – |
| Suspicious purchase price | more than 5 × the Numista UNC price in the same currency | – |
| Cover file missing | the cover link points to a file that is not in the vault | – |
| Without a cover | grey dot | **Show on the dashboard** sets the cover filter |
| Not linked to Numista | no Numista id, so no prices or updates | – |
| Without a Numista price | linked, but no UNC price | **Update prices** |
| Spaces at the start or end | in country, year, title, own name or mint | **Remove the spaces** |
| Without an added date | the date added comes from the file and changes when the vault is copied | **Save the date from the file** |

The check only reads the notes; nothing changes until you click a fix. Notes that were created before the plugin started saving the date added are all listed under *Without an added date*; one click saves it for all of them.

## Useful commands

Open the Command Palette and search for **2 Euro Collection**. Important commands include:

- Open collection;
- Open collection panel;
- Add coin;
- Synchronize catalogue with Numista;
- Update Numista prices of filtered coins;
- Download missing covers;
- Export missing / owned / swap coins to Markdown and CSV;
- Export coin list (filtered range) as a table to Markdown and CSV;
- Save collection value snapshot;
- Stop the running synchronization or batch operation;
- Remove background from current coin cover;
- Apply Catalog coin preset to current coin;
- Check collection data;
- Copy diagnostics for a bug report.

Repair commands start with **Maintenance:**, for example *Maintenance: remove duplicates*, *Maintenance: convert PNG covers to WebP*, *Maintenance: remove unofficial Numista imports* and *Maintenance: normalize 2 Euro coin titles*.

### Covers in WebP

Background removal and the Catalog coin preset save covers as WebP images (up to 1200 px), which are many times smaller than PNG and keep transparency. **Maintenance: convert PNG covers to WebP** converts existing PNG covers and moves the PNG files to the trash.

## Backup and safety recommendations

Before a large synchronization, cleanup, title normalization, cover migration, or batch deletion:

1. close active coin editors;
2. make a backup or Git commit of the vault;
3. verify that custom covers have **Custom cover** or **Lock cover** enabled;
4. test the operation on a small copy of the vault when upgrading from an older version.

## Troubleshooting

### Reporting a problem

Run **Copy diagnostics for a bug report** and paste the result into the issue. It contains the plugin and Obsidian versions, platform, collection counts and settings, but never the Numista API key.

### The plugin is not visible in Community plugins

- Confirm that the folder name is exactly `.obsidian/plugins/two-euro-collection`.
- Confirm that `manifest.json`, `main.js`, and `styles.css` are directly inside that folder.
- Reload Obsidian.
- Check `.obsidian/community-plugins.json` and confirm that `two-euro-collection` is listed after the plugin is enabled.

### Polish language is not available

Polish is built into the plugin since version 0.6.4. Select it in the plugin settings
(**Interface language**) or use **Automatic** with Obsidian set to Polish.

Translations placed in `.obsidian/plugins/two-euro-collection/Languages/` still override
the built-in strings. The folder name uses a capital `L`.

### Synchronization asks for an API key

Open **Settings → 2 Euro Collection**, enter a valid Numista API key, and run synchronization again.

### Covers do not appear

- Run **Migrate cover references** for old links containing only a filename.
- Confirm that cover files are inside the configured `Covers` folder.
- Use **Download missing covers** for unlocked Numista entries.
- Verify `cover_locked`, `own_cover`, and `reference_year` in the affected note.

### Synchronization is slow or reports HTTP 429

The plugin spaces API calls and retries rate-limited requests with increasing delays. Leave Obsidian open until the progress notice completes. Avoid starting multiple synchronization or cover-download operations at the same time.

## Data ownership and third-party content

Coin notes and downloaded covers are stored in the user's Obsidian vault. Numista catalogue data and images remain subject to Numista's terms and the license/attribution information supplied with each image. Keep the `photo_author`, `photo_license`, and related source information when redistributing images or generated catalogue content.

## Screenshots

The screenshots in `Assets/` are documentation examples. Desktop screenshots were cropped to show the plugin workspace without the author's personal Obsidian navigation menu.

## License

No software license is declared in the current plugin package. Add a `LICENSE` file before public distribution if the plugin is intended for reuse by others.
