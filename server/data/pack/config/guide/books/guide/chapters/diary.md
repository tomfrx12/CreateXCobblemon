§6Chapter 25: Explorer's Journal

§7The journal is a personal notebook right inside the game. Write notes with a title, body, coordinates and checklists. Everything is stored in the player's NBT and survives relogs, world changes and client reinstalls.
§6---
§bWhat it is

§7The journal is the §6guide_diary§7 item. Right-click it to open the note list. Each note holds a §6title§7, §6body§7, §6coordinates + dimension§7 captured at creation time, and §6checklists§7.

§7Every player has their own journal. Other players cannot see your notes, even on a server.
§6---
§bNote list

§7Opened with right-click on the journal. Top bar: search field and §6+ New§7 button.

§7• §6Left-click a note§7 — open the editor.
§7• §6Right-click a note§7 — delete it.
§7• §6Search§7 — filters by title and body.
§7• §6Mouse wheel§7 — scroll the list.
§6---
§bEditor and preview

§7Inside a note there are two tabs: §6Editor§7 and §6Preview§7.

§7§lEditor§7 — title field and a multiline body field. Enter inserts a new line. Arrow keys, Home/End, Backspace/Delete, Ctrl+A, Ctrl+C, Ctrl+V, Ctrl+X and Shift+arrows for selection all work.

§7§lPreview§7 — renders the note the same way the book does: colors, styles, links, checklists, tables, dividers, spoilers. Refreshes automatically with a 200ms debounce.

§7The §6Save§7 button writes the note to the server (into the player's NBT) and returns to the list.
§6---
§bColors and styles

§7The journal uses §6&§7 codes. You cannot type §6§7 directly — write §6&§7, the editor converts it.

§7• §6&0–&f§7 — colors (§6&6§7 gold, §6&c§7 red, §6&a§7 green, §6&b§7 cyan, §6&e§7 yellow).
§7• §6&l§7 — bold.
§7• §6&o§7 — italic.
§7• §6&n§7 — underline.
§7• §6&m§7 — strikethrough.
§7• §6&r§7 — reset all styles.

§7§eNote:§7 a code works only at the start of a line or after a space. Not in the middle of a word. This keeps URLs with §6&§7 (§6?a=1&b=2§7) intact.
§6---
§bLinks

§7External links open in your browser on click:

§6`[text](https://example.com)`

§7Example: [Modrinth](https://modrinth.com/mod/guide-mod)

§7§cLinks to book chapters do not work in the journal§7 — the journal is not bound to a book.
§6---
§bChecklists

§7Create tasks with Markdown:

§6`- [ ] Unfinished task`
§6`- [x] Finished task`

§7Example:
- [ ] Find 10 diamonds
- [x] Build a house

§7Click a checkbox §6in preview§7 to toggle it. Progress is stored in the note's NBT and survives relogs. Finished tasks are shown with a green checkmark and a strikethrough.

§7§lTask color§7 is set with a prefix before §6- [ ]§7:
§6`&e- [ ] Yellow task`
§6`&c- [ ] Red task`

§7The box stays gray — it reflects state only (§7[ ]§7 / §7[§2✔§7]§7).
§6---
§bTables

§7Tables use standard Markdown:

§6`| Header 1 | Header 2 |`
§6`| --- | --- |`
§6`| Cell 1 | Cell 2 |`

§7Example:

| Item | Damage | Speed |
| --- | --- | --- |
| §6Sword | §c14 | §b1.6 |
| §5Drill | §a2 | §e8.5 |

§7The table sizes columns to the available space. If it doesn't fit, hold left-click and drag sideways to scroll horizontally.
§6---
§bDividers

§7A horizontal line of three or more characters:

§7• §6---§7 — gray.
§7• §6&6---§7 — gold.
§7• §6&c---§7 — red.
§7• §6&l&9---§7 — bold blue (2 pixels).

§7Example:

---

&6---

&c---

§l&9---

§6---
§bSpoilers

§7Collapsible blocks to hide text:

§6`@spoiler:Spoiler title`
§6`...inner text...`
§6`@endspoiler`

§7Example:

@spoiler:Hidden info
This text appears only after you click the header.
Colors, checkboxes and links all work inside.
@endspoiler

§7Click the §6▶§7 header to expand or collapse. State is remembered while the screen is open.
§6---
§bCommands

§7Give it to yourself or another player:

§7• §6/guide give diary§7 — give to yourself.
§7• §6/guide give diary <player>§7 — give to another §8(OP level 2).

§7Aliases: §6book§7, §6scanner§7, §6diary§7.
§6---
§bTechnical information

§7• §6Storage§7: notes live in the player's NBT under the §6GuideDiary§7 tag.
§7• §6Sync§7: the server sends notes on login, the client sends changes on save.
§7• §6Conflicts§7: last-write-wins. Two clients saving the same note — the last one wins.
§7• §6Local quests§7: checkbox states are stored inside the note itself, not in the book's quest system.
§7• §6Client-side§7: optional on a server, but without one notes stay in local NBT.
§6---
§7§lSee also:
[Interactive quests](quests) §7| [Syntax and links](syntax) §7| [Tables](tables)