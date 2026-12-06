# §6Subchapter 1: Intro to Subchapters

§7This is the first demo subchapter. It exists to test the nested subchapter system in the sidebar and the formatting of subchapter titles.

§7Subchapters are ordinary Markdown files stored in the §6chapters/§7 folder alongside main chapters. They have the same structure and support every directive a main chapter does: §6@image:§7, §6@sound:§7, §6@spoiler:§7, tables, links, and so on.

§6---
§bWhy Subchapters Exist

§7Subchapters let you split a large topic into logical blocks without cluttering the main sidebar. For example, if you have a "Crafts" chapter, you can move recipes for different item types into subchapters: tools, armor, food.

§7Each subchapter opens separately when clicked in the sidebar — the main chapter content is replaced by the subchapter's content.

§eExample list of subchapters:

§7• §6sub_demo1§7 — the one you're reading now.
§7• §6sub_demo2§7 — an example with media.
§7• §6sub_demo3§7 — an example with a table and a spoiler.

§6---
§bHow It Works

§7In the main chapter file you add a §6@submenu:§7 line with a comma-separated list of file names. The names must exactly match the file names on disk.

§7The subchapter title is taken from the §6first line§7 of its Markdown file. That's why you can set the color right there — using §6`§6`§7, §6`§e`§7, §6`§l`§7 and other formatting codes.

§cImportant: you don't need to register subchapters in §6index.md§7 — the system discovers them automatically via the §6@submenu:§7 tag.