# §dSubchapter 3: Tables and Spoilers

§7The final demo subchapter. Here we show how tables and spoilers work — the two most useful tools for structuring information.

§6---
§bTables

§7Markdown tables render with borders, alternating row backgrounds, and text wrapping inside cells.

| §6Item§7 | §6Price§7 | §6Rarity§7 |
|---|---|---|
| Diamond | 100 coins | Rare |
| Emerald | 150 coins | Rare |
| Netherite Ingot | 500 coins | Legendary |
| Iron Ingot | 10 coins | Common |

§7Tables auto-adjust column widths to content. If a table doesn't fit — you can scroll horizontally by holding the left mouse button.

§6---
§bSpoilers

§7Spoilers hide part of the text until clicked. Useful for large code blocks, detailed instructions, or FAQ answers.

§eExample:

@spoiler: Detailed mechanic explanation
§7When the player clicks a spoiler title, the content expands. Clicking again collapses it.

§7Spoilers can contain any content: text, images, tables, nested spoilers. Chapter height is automatically recalculated on expand/collapse so the scrollbar stays accurate.

§6• §7Tip: don't nest too many spoiler levels — it becomes hard to read.
@endspoiler

§6---
§bSummary

§7Subchapters are a powerful tool for organizing content. Use them when a main chapter grows too large and needs to be split into logical blocks without cluttering the main sidebar.

§cImportant: color and formatting of the subchapter title are set in the first line of the file — same system as main chapters.