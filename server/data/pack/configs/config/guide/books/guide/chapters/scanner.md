§6Chapter 24: Guide Scanner

§7In this chapter you'll learn how to use the Guide Scanner — an item that opens the right chapter when you click on a block, mob, dropped item, or fluid in the world. The scanner is the fastest way to look up information without scrolling through the book.
§6---
§bWhat It Is

§7The Guide Scanner is the §6guide_scanner§7 item. Right-click a target → the mod resolves its §6ID§7 → looks it up in the book's bindings (§6@bind:§7) → opens the chapter.

§7A single match opens the chapter instantly. Multiple matches open a selection screen.

§7§eImportant:§7 the scanner only works on targets that have a §6@bind:§7 or §6@bind_tag:§7 directive in some chapter. Without a binding, the scanner shows "No chapter found".
§6---
§bWhat Can Be Scanned

§7• §6Blocks§7 — right-click a block in the world. The ID comes from the block's item form.
§7• §6Mobs and entities§7 — right-click a mob. The ID comes from the entity registry.
§7• §6Dropped items§7 — right-click an item lying on the ground.
§7• §6Fluids§7 — right-click water or lava. The scanner tries the fluid ID first, then the bucket ID (§6water_bucket§7 / §6lava_bucket§7).

§cTip:§7 if an item sits on top of a block, the scanner checks entities before blocks. You can target the item without picking it up.
§6---
§bChoice Screen

§7If a target matches multiple books, or multiple chapters in one book, a selection screen appears. Books are collapsed; only one is expanded at a time.

§7• Click a book name to expand or collapse its chapters.
§7• Click a chapter to open it.
§7• Click another book — the first closes, the second opens.
§7• Esc — close the screen without navigating.

§7The screen follows the active theme: colors, borders, hover states, and scrollbar are all pulled from the current theme file.
§6---
§bBinding Chapters to Targets

§7The §6@bind:§7 directive registers a target by ID. Place it in the chapter the scanner should open.

@spoiler: example
§6@bind:minecraft:diamond
§6@bind:minecraft:diamond_ore
§6@bind:minecraft:diamond_block
@endspoiler

§7These bindings already power JEI navigation and the §6G§7-key shortcut — the scanner uses the same map. If a chapter is already bound to an item through §6@bind:§7, the scanner finds it automatically.

§7See the §6JEI Integration§7 chapter for §6@bind:§7 and §6@bind_tag:§7 details.
§6---
§bCommands

§7Grant the scanner to yourself or another player:

§7• §6/guide give scanner§7 — give to yourself.
§7• §6/guide give scanner <player>§7 — give to another player §8(OP level 2).

§7The §6/guide give§7 command also supports the §6book§7 and §6diary§7 aliases.

§cImportant:§7 the command has a 1-second per-player cooldown to prevent spam.
§6---
§bWhat the Scanner Does Not Do

§7• §6Does not open a book if the target has no binding§7 — add §6@bind:§7 to the chapter first.
§7• §6Does not work with locked books§7 — if the book is gated via §6unlock_tag§7, the scanner skips it.
§7• §6Does not replace search§7 — for text search, use the sidebar or §6Ctrl+F§7.
§6---
§bTechnical Information

§7• §6Map storage§7: §6GuideNavigator§7 keeps a cumulative index §6itemToChapterRefMap§7 — book, chapter, title, icon.
§7• §6Sync§7: the map is built on the client across all visible books on first use.
§7• §6Persistence§7: the map survives book reloads but is not written to disk.
§7• §6Dependencies§7: no JEI required. Works with vanilla books and any mod that adds items or blocks.
§6---
§7§lSee also:
[JEI Integration](g_key_integration) §7| [Commands and Reloading](hot_reload) §7| [Images & Animations](images_and_gifs)