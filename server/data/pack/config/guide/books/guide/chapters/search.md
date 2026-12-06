§6Chapter 22: Search

§7In this chapter, you'll learn how to search inside the guide: find chapters by content (not just titles) and navigate between matches inside an open chapter.
§6---
§bFull-Text Search (Sidebar)

§7The search box at the top of the sidebar scans not only chapter and subchapter titles, but the text of every chapter in the book. A chapter stays in the list if the query matches its title, a subchapter name, or any line of its body.

§eHow it works:

§7• Start typing a query into the §6Search...§7 field in the sidebar.
§7• The chapter list filters down to chapters that contain the query in the title, subchapter name, or body text.
§7• About §6~0.2§7 seconds after your last keypress, an overlay with results opens on top of the current chapter.

§cImportant: search is case-insensitive — §6Stone§c, §6stone§c and §6STONE§c all match the same results.
§6---
§bResults Overlay

§7The overlay is a panel on top of the open chapter with the full list of matches. It does not replace your page — it floats above, so the chapter stays visible around the edges.

§eWhat the overlay shows:

§7• §6Header§7 — search icon and the current query.
§7• §6Groups§7 — for every chapter with matches: its title and up to §65§7 snippets per chapter.
§7• §6Snippets§7 — a short slice of the line around the match, with the matched word highlighted.
§7• §6Counter§7 — at the bottom: total matches and how many chapters they appear in.

§eNavigation:

§7• §6Click a snippet§7 — opens the chapter, scrolls to the matched line, and highlights the query directly in the text.
§7• §6Click a chapter title§7 — opens the chapter from the top.
§7• §6Mouse wheel§7 — scrolls the results list inside the overlay.
§7• §6Click outside§7 or §6Esc§7 — closes the overlay.
§7• §6Click §6✕§7 in the corner — same as Esc.

§cTip: if you accidentally close the overlay, just retype the query — it will reopen.
§6---
§bIn-Chapter Search (Ctrl+F)

§7If a chapter is already open, and you want to find a specific word inside it — press §6Ctrl+F§7. A compact find panel appears at the bottom of the chapter, just like in a browser.

§eHow it works:

§7• §6Ctrl+F§7 — opens the find panel for the current chapter.
§7• §6Type text§7 — every match in the chapter is highlighted in yellow; the active match is orange.
§7• §6Enter§7 or §6↓§7 — jump to the next match.
§7• §6Shift+Enter§7 or §6↑§7 — go back to the previous match.
§7• §6Counter N / M§7 — in the panel: "match 3 of 12".
§7• §6Esc§7 — closes the panel.
§7• §6Esc again§7 — exits the book.

§eNotes:

§7• Ctrl+F searches only the currently open chapter — not the whole book.
§7• Matches inside collapsed spoilers auto-expand those spoilers.
§7• Spoilers without a match stay collapsed.
§7• Chapter height is recomputed on every keystroke so the scrollbar stays accurate.

§cTip: Ctrl+F does not work while the full-text overlay is open. Close the overlay (Esc) first, then press Ctrl+F.
§6---
§bHighlight Colors in Themes

§7Highlight colors are configurable in the theme's JSON file. If you are building a custom theme, match them to your palette.

@spoiler: standard.json
§6{
§6  "id": "standard",
§6  "colors": {
§6    "searchHighlightColor":        "0x80FFEB3B",
§6    "searchHighlightCurrentColor": "0xC0FF9800"
§6  }
§6}
@endspoiler

§eField reference:

§7• §6searchHighlightColor§7 — color for all non-active matches. Format §60xAARRGGBB§7, default is semi-transparent yellow.
§7• §6searchHighlightCurrentColor§7 — color for the active match. Default is semi-transparent orange.
§7• §6AA§7 — alpha. §6FF§7 = opaque, §680§7 = 50%, §600§7 = fully transparent.

§cTip: if the chapter background is light (theme §6honey§7), use a light highlight color — otherwise yellow on yellow blends in. Built-in Guide themes ship with tuned defaults.
§6---
§bWhat Is Not Indexed

§7Search only scans the "readable" text of chapters. The following is skipped:

§7• §6Directives§7: §6@image:§7, §6@gif:§7, §6@mob:§7, §6@item:§7, §6@inline_item:§7, §6@matrix_craft:§7, §6@divider:§7, §6@tab:§7, §6@structure:§7, §6@submenu:§7, §6@sound:§7, §6@video:§7, §6@bind:§7, §6@bind_tag:§7, §6@table:§7.
§7• §6Content of collapsed spoilers§7 (inside §6@spoiler:...@endspoiler§7) — not part of the sidebar search; Ctrl+F still catches it once the spoiler is open or contains a match.
§7• §6Empty lines§7 — ignored.
§7• §6Table headers and cell contents§7 — not indexed as text (handled by the table renderer).

§cImportant: subchapters are indexed too. If a match lives in a subchapter, it will appear in the results next to its parent chapter.
§6---
§bTechnical Information

§7• §6Where the index lives§7: in the client's memory, built on the first non-empty query.
§7• §6Cache§7: the index is kept for as long as the book is open. Closing and reopening rebuilds it.
§7• §6Search scope§7: all chapters of the book plus every subchapter declared via §6@submenu:§7.
§7• §6Snippet limit§7: up to §65§7 per chapter in the overlay.
§7• §6Case§7: case-insensitive (Latin + Cyrillic).
§7• §6Server books§7: the index is built from the same data the server distributes — no separate cache is needed.
§7• §6Dependencies§7: none. The index is built lazily and only while a book is open.

§6---
§7§lSee also:
[Syntax and Links](syntax) §7| [Interface Customization](themes) §7| [Creating a Book](books)