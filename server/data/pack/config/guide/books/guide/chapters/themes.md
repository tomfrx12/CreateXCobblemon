§6Chapter 21: Interface Customization

§7In this chapter, you'll learn how to customize the appearance of the guide's interface. You can choose a built-in theme, create your own color scheme, or completely lock theme switching for all players.
§6---
§bTheme Selection and Locking

§7To change the theme, open the guide selection screen and click the button with the palette icon. A list of available themes will open. The selection is applied instantly, and the interface smoothly updates its colors.

§eLocking a Theme:

§7If you want to prevent players from changing the theme (for example, for a server-side mod), use the configuration file:

`§6config/guide-client.toml`

§7Find the line:

§6# Force a specific theme and disable theme switching. Leave empty to allow switching.
§6locked_theme = ""

§7• If left as §6""§7, players can freely switch between themes.
§7• If you specify a theme ID (for example, §6"blood"§7), all screens will use only that theme, and the theme selection button becomes unavailable.

§eExamples of locking:

§7Lock the standard theme: `§6locked_theme = "standard"` §7§o* All guides will use this theme
§7Lock the blood theme: `§6locked_theme = "blood"`       §7§o* All guides will use this theme
§6---
§bGuide Theme (book.json)

§7Each guide can have its own theme, which will be automatically applied when the book is opened. To do this, specify the theme ID in the §6"theme"§7 field of the book description file §6book.json§7.

§eExample of your book.json:

@spoiler: book.json
§6{
§6  "name": "guide.book.dev_manual",    §7§o*[Translation key for the guide's name]
§6  "namespace": "guide",                  §7§o*[Guide identifier]
§6  "default_chapter": "introduction",   §7§o*[First chapter in the guide]
§6  "icon": "guide_book.png",               §7§o*[Guide icon in the selector]
§6  "bg_music": "otanagor",                 §7§o*[Background music in the guide]
§6  "theme": "blood",                           §7§o*[Guide theme]
§6  "dev_only": true                           §7§o*[Hide the guide from regular players]
§6}
@endspoiler

§7When this book is opened, the interface will automatically switch to the §6blood§7 theme, regardless of which theme is selected globally. If the §6"theme"§7 field is missing or empty, the current global theme will be used.

§cImportant: the book theme takes priority over the global theme. When the book is closed, the global theme is restored. If the global theme is locked via §6locked_theme§c, the book theme is not applied — the lock has the highest priority.
§6---
§bCreating Your Own Theme

§7Custom themes can be placed in two locations:

§7• §6Local (client)§7: `§6config/guide/themes/§7` — only for you. This is the classic way.
§7• §6Server-side§7: `§6config/guide/themes/§7` on the server — automatically syncs to all connected players.

§7Place a theme file in §6config/guide/themes/§7 on either side — the mod figures out the rest.

§7Each theme is a file with the §6.json§7 extension. The file name can be anything; what matters is the §6"id"§7 field inside.

§7Below is the standard template with all color parameters. Copy it, change the colors you need, and save it as a new file (for example, §6my_theme.json§7).

§eStandard theme template:

@spoiler: standard.json
§6{
§6  "id": "standard",
§6  "displayName": "guide.theme.standard",
§6  "colors": {
§6  "panelBackgroundColor": "0xCC1A1A1A",
§6  "panelHeaderBackgroundColor": "0xCC111111",
§6  "borderColor": "0xFF4A4A4A",
§6  "borderFocusedColor": "0xFF00D0FF",
§6  "textColor": "0xFFFFFF",
§6  "textSecondaryColor": "0x888888",
§6  "scrollbarTrackColor": "0x55111111",
§6  "scrollbarThumbColor": "0xFF8B8B8B",
§6  "buttonColor": "0xFF2A2A2A",
§6  "buttonHoverColor": "0xFF3A3A3A",
§6  "buttonDisabledColor": "0xFF1A1A1A",
§6  "editBoxBackgroundColor": "0xFF000000",
§6  "editBoxBorderColor": "0xFFA0A0A0",
§6  "editBoxBorderFocusedColor": "0xFFFFFFFF",
§6  "editBoxTextColor": "0xFFFFFF",
§6  "searchHighlightColor": "0x80FFEB3B",
§6  "searchHighlightCurrentColor": "0xC0FF9800"
§6  "mediaFrameOuterColor": "0xFF2D2D2D",
§6  "mediaFrameInnerColor": "0xFF4A4A4A",
§6  "mediaBackgroundColor": "0xFF000000",
§6  "mediaControlPanelColor": "0xCC000000",
§6  "mediaTextColor": "0xFFAAAAAA",
§6  "mediaErrorTextColor": "0xFFFF5555",
§6  "mediaTimeTextColor": "0xFFCCCCCC",
§6  "progressBarTrackColor": "0xFF555555",
§6  "progressBarFillColor": "0xFF00D0FF",
§6  "progressBarThumbColor": "0xFFFFFFFF",
§6  "progressBarThumbOutlineColor": "0xFF000000",
§6  "spoilerTitleColor": "0xFFAA00",
§6  "inlineItemBackgroundColor": "0x550A0A0A",
§6  "inlineItemBorderColor": "0x25FFFFFF",
§6  "inlineItemTextColor": "0xFFAAAAAA",
§6  "soundButtonBackgroundColor": "0xFF2E2E2E",
§6  "soundButtonBorderColor": "0xFF5A5A5A",
§6  "soundButtonTextColor": "0xFFFFFF",
§6  "questStrikethroughColor": "0x77777777",
§6  "tableHeaderBackgroundColor": "0xFF222222",
§6  "tableHeaderTextColor": "0xFFAA00",
§6  "tableRowBackgroundColor": "0x11000000",
§6  "tableBorderColor": "0xFF3A3A3A",
§6  "tableCellTextColor": "0xFFFFFF",
§6  "dividerColor": "0xFF3A3A3A",
§6  "videoTitleBackgroundColor": "0xCC2D2D2D",
§6  "videoTitleBorderColor": "0xFF5A5A5A",
§6  "videoTitleTextColor": "0xFFFFFF",
§6  "warningTextColor": "0xFF5555",
§6  "warningTextSecondaryColor": "0xFFAAAAAA",
§6  "toastBackgroundColor": "0xD0101215",
§6  "toastTextColor": "0xFFFFFF",
§6  "structureFrameColor": "0x4000FFFF",
§6  "structureTabActiveBackgroundColor": "0xFF555555",
§6  "structureTabInactiveBackgroundColor": "0xFF222222",
§6  "structureTabActiveTextColor": "0x00FFCC",
§6  "structureTabInactiveTextColor": "0x888888",
§6  "structureLayerTextColor": "0x55FF55",
§6  "projectorPanelBackgroundColor": "0xD0101215",
§6  "projectorPanelBorderColor": "0x4000D0FF",
§6  "projectorTitleTextColor": "0x00D0FF",
§6  "projectorButtonBackgroundColor": "0x15FFFFFF",
§6  "projectorButtonHoverBackgroundColor": "0x3000D0FF",
§6  "projectorButtonBorderColor": "0x25FFFFFF",
§6  "projectorButtonHoverBorderColor": "0xFF00D0FF",
§6  "projectorButtonTextColor": "0xBBBBBB",
§6  "projectorButtonHoverTextColor": "0xFFFFFF",
§6  "projectorDoneButtonHoverBackgroundColor": "0x3000FF55",
§6  "projectorDoneButtonHoverBorderColor": "0xFF00FF55",
§6  "projectorCancelButtonHoverBackgroundColor": "0x30FF2244",
§6  "projectorCancelButtonHoverBorderColor": "0xFFFF2244",
§6  "projectorHudTextColor": "0xFFFFFF"
§6  }
§6}
@endspoiler

§eColor format:

§7A color is written in the format §60xAARRGGBB§7, where:
§7• §6AA§7 — alpha channel (transparency). §6FF§7 = fully opaque, §600§7 = fully transparent.
§7• §6RR§7 — red channel (00–FF).
§7• §6GG§7 — green channel (00–FF).
§7• §6BB§7 — blue channel (00–FF).

§eHow to change a color:

§7Open the theme file, find the desired parameter (for example, `§6"panelBackgroundColor"§7`), and replace the value. After saving, run the §6/guide reload §7command or reselect the theme.

§cTip: you can make the panel background semi-transparent by setting alpha below §6FF§c (for example, §680§c).
§6---
§bChapter Background

§7A theme can define its own background for the chapter area. When set, it overrides the default background (blur on NeoForge 1.21+, gradient overlay on Forge 1.20.1) for every chapter in books that use this theme.

§7Add a §6chapterBackground§7 block in the theme file, alongside §6"colors"§7:

@spoiler: Color Background
§6{
§6  "id": "my_theme",
§6  "displayName": "My Theme",
§6  "chapterBackground": {
§6    "type": "color",
§6    "value": "0x1A0F2E",
§6    "alpha": 230
§6  },
§6  "colors": { ... }
§6}
@endspoiler

@spoiler: Image Background (Local or Server-side)
§6{
§6  "chapterBackground": {
§6    "type": "image",
§6    "path": "textures/bg/my_bg.png"
§6  }
§6}
@endspoiler

@spoiler: Image Background (Direct URL)
§6{
§6  "chapterBackground": {
§6    "type": "image",
§6    "path": "https://example.com/background.jpg"
§6  }
§6}
@endspoiler

§eField reference:

§7• §6type§7 — §6"color"§7 or §6"image"§7. Omit or use §6"default"§7 to keep the vanilla background.
§7• §6value§7 — RGB color in §60xRRGGBB§7 format (used when §6type§7 is §6"color"§7).
§7• §6alpha§7 — transparency of the color from §60§7 (fully transparent) to §6255§7 (fully opaque). Default §6255§7.
§7• §6path§7 — image location (used when §6type§7 is §6"image"§7). Three sources supported:

§7  • §6Local file§7 — path is resolved against the current book's folder: §6config/guide/books/<book_id>/textures/bg/<file>.png§7
§7  • §6Server-side file§7 — same path, but stored on the server. Downloaded and cached automatically.
§7  • §6Direct URL§7 — full §6https://§7 link. Downloaded in the background and cached in §6config/guide/cache/media/§7.

§cNote: URL backgrounds appear with a short delay on first use while the image is downloading. Subsequent openings load instantly from cache. If the download fails, the guide falls back to the default background without crashing.

§7Only one background per theme. Multiple backgrounds in a single theme are not supported.
§6---
§bServer Synchronization

§7Themes placed in the server's §6config/guide/themes/§7 folder are automatically distributed to every player who joins the server. No modpack update required.

§eHow it works:

§7• The server watches the themes folder and indexes every §6.json§7 file.
§7• On join, each client compares its cached themes with the server list and downloads only missing or changed files.
§7• When an admin edits a theme file, all connected clients pick up the change within a second — without reconnecting.

§eVisual markers in the theme selector:

§7Each theme has a small colored stripe on the left edge of its button:

§7• §aGreen stripe§7 — theme comes from your §6local folder§7.
§7• §dPurple stripe§7 — theme comes from the §6server§7.
§7• No stripe — built-in fallback theme.

§7Hover the stripe to see a tooltip indicating the source.

§ePriority rules:

§7If the same theme ID exists both locally and on the server, the §6local version wins§7. This lets players override server themes with their own customized versions without losing server-side updates for other themes.
§6---
§bTheme Names and Translations

§7The §6"displayName"§7 field in a theme file can be either a plain string or a translation key. If a key is specified, the game will look it up in the following locations (in order of priority):

§7• §6The current book's lang file§7 — `§6config/guide/books/<book_id>/lang/<language>.json`
§7• §6The shared translation cache§7 — all books loaded in the current session
§7• §6The mod's built-in language files§7 — `§6assets/guide/lang/`

§eExample of a key in a theme:

§7In the file `§6config/guide/themes/blood.json§7`:

@spoiler: blood.json
§6{
§6  "id": "blood",
§6  "displayName": "[book_id].theme.blood"
§6}
@endspoiler

§7In the file `§6config/guide/books/[book_id]/lang/en_us.json§7`:

@spoiler: en_us.json
§6{
§6  "[book_id].theme.blood": "Blood Theme"
§6}
@endspoiler

§7Then, when your book is opened, the theme selector will display §6"Blood Theme"§7 instead of the key §6book_id.theme.blood§7.

§cImportant: if no book is set (you opened the theme selector from the main menu), the translation from its lang file will not be used — the shared cache or the mod's built-in lang file is used instead.
§6---
§bBuilt-in Effects

§7Some themes can include a special visual effect. To activate it, add the corresponding flag with the value §6true§7 to the JSON file.

§cImportant: only §6one§c effect can be activated in a single theme. Multiple effects at the same time are not supported and may cause visual artifacts.

§eExample of a theme with the blood effect:

@spoiler: blood.json
§6{
§6  "id": "blood",
§6  "displayName": "guide.theme.blood",
§6  "bloodEffects": true,
§6  "colors": {
§6  "panelBackgroundColor": "0xCC1A0A0A",
§6  ...
§6  }
§6}
@endspoiler

§eAvailable effects:

§7• §6bloodEffects§7 — Blood Effects: screen shake, border pulsing, red flashes.
§7• §6forestEffects§7 — Forest Effects: light wind, rustling, green highlights.
§7• §6cyberTechEffects§7 — Cyber-Tech Effects: neon lines, flickering.
§7• §6matrixEffects§7 — Matrix Effect: falling characters, green glow.
§7• §6sakuraEffects§7 — Sakura: petals, pink tones, gentle swaying.
§7• §6honeyEffects§7 — Honey effects: warm yellow hues, slight viscosity.
§6---
§bTechnical Information

§7• §6Where themes are stored§7: the `§6config/guide/themes/§7` folder (both client and server).
§7• §6File format§7: JSON with UTF-8 encoding.
§7• §6Theme ID§7: used in §6locked_theme§7, in §6book.json§7, and when selecting a theme.
§7• §6Display name§7: can be a string or a translation key.
§7• §6Priority§7: local themes override server themes override built-in ones.
§7• §6Hot reload (local)§7: after changing a local theme file, simply reopen the theme selection screen.
§7• §6Hot reload (server)§7: when an admin edits a theme on the server, all online clients receive the update within ~1 second.
§7• §6Sync§7: server themes are delivered through the same content channel as chapters, images, GIFs, sounds, and structures.

§6---
§7§lSee also:
[Media System and Video Tags](media) §7| [Syntax and Links](syntax) §7| [Crafts and Recipes](crafts)