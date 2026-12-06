§6Chapter 15: Custom Cursors

§7In this chapter, you will learn how to configure a unique mouse cursor skin for your guidebook: where to store files, how to set the scale and click point, how to use URL loading, and how to override the cursor from book.json.

§6---
§bWays To Set A Cursor

§7There are three ways to set a cursor, and they work by priority chain:

§71. §6book.json§7 — hard-forced for the book, ignores player choice.
§72. §6In-game UI§7 (Interface Customization → Cursor) — the player's choice for a specific book.
§73. §6_global§7 — the player's global choice, used when a book has no override.

§7If none of these are set — the standard Minecraft cursor is used.

§6---
§bStorage Folder

§7Cursor files live in the folder:
§6`config/guide/user/cursors/`

§7Filename can be anything. Extensions: §6.png§7, §6.jpg§7, §6.jpeg§7, §6.bmp§7.

§7Canvas size can be anything. The cursor is not cropped or resized automatically. If the image is bigger than needed — use the scale (see below).

§6---
§b.png Format (Recommended)

§7For cursors, §6.png§7 with transparency is strongly recommended. JPG does not support alpha, so the background will be square if the image is not square.

§7Standard 32×32 or 16×16 work best. Larger files will not break the interface, but it is better to compress them beforehand to save memory.

§6---
§bCursor Scale (1×–4×)

§7Open §6Interface Customization → Cursor§7. The §6[1×]§7 button cycles the scale: §61× → 2× → 3× → 4× → 1×§7.

§7Scaling uses §6nearest-neighbor§7 — pixels stay crisp, no blurring.

§7The setting is saved per book. For a different book — its own scale.

§6---
§bClick Point (Hotspot)

§7Hotspot is the pixel of the image that matches the mouse position on screen.

§7• §6Arrow§7 — click point in the top-left corner §6(0, 0)§7.
§7• §6Crosshair§7 — click point at the center of the image.
§7• §6Pointer / hand§7 — click point at the tip.

§7The tab has a §6[X] Center§7 checkbox:
§7• On — the click point is placed at the center automatically.
§7• Off — you can enter X and Y in pixels of the original image.

§7Values are saved on the fly — nothing is lost when the screen closes.

§6---
§bLoading A Cursor From URL

§7The Cursor tab has a URL field and a §6Download§7 button.

§71. Paste a direct image link (§6https://...§7). The link must point to a file, not to a viewer page.
§72. Press §6Download§7. The file is downloaded into §6config/guide/user/cursors/§7 and applied immediately.
§73. The filename will be §6url_<hash>.png§7 — the system will not download the same image twice.

§7All formats supported by §6MediaDownloadManager§7 work: PNG, JPG, JPEG, GIF, BMP.

§cImportant: the server must return the raw image bytes. Viewer pages (e.g. §6imgur.com/xxxx§7 without §6i.§7 and without an extension) do not work — those return HTML, and the mod will say "Not an image". For Imgur, use a link like §6https://i.imgur.com/xxxx.png§7.

§6---
§bOverriding From book.json

§7If you want a book to always open with a specific cursor (ignoring the player's choice), add to the book's §6book.json§7:

@spoiler: book.json
§6{
§6  "cursor": "crosshair.png",
§6  "cursor_selector": "arrow.png",
§6  "cursor_diary": "pen.png",
§6  "cursor_scale": 2,
§6  "cursor_hotspot": "center"
§6}
@endspoiler

§eField descriptions:

§7• §6cursor§7 — cursor for the main book screen (§6GuideScreen§7).
§7• §6cursor_selector§7 — cursor for the book selector screen.
§7• §6cursor_diary§7 — cursor for the diary.
§7• §6cursor_scale§7 — §61–4§7 or §60§7 (0 = do not force, use UI).
§7• §6cursor_hotspot§7 — §6"center"§7 or §6"x,y"§7 (e.g. §6"8,8"§7). Empty = use UI.

§7All fields are optional. If a field is unset or empty, the value comes from the player UI, then from §6_global§7, then the standard cursor.

§cImportant: the filename in §6book.json§7 is just the name, no path and no §6user:§7 prefix. The mod looks for the file in §6config/guide/user/cursors/§7.

§6---
§bPriorities

§7When opening book §6X§7, the system walks this chain:

§71. §6book.json(X).cursor§7 — if set, used.
§72. §6customization.json§7 → §6cursor.X§7 — the player's choice for this book.
§73. §6customization.json§7 → §6cursor._global§7 — the global player choice.
§74. Standard Minecraft cursor.

§7Same for §6cursor_selector§7 (selector) and §6cursor_diary§7 (diary).

§7Scale and hotspot use the same chain.

§6---
§bTechnical Information

§7• §6Rendering§7: native GLFW — the cursor is registered when the screen opens and freed when it closes.
§7• §6Isolation§7: if the file is missing — standard cursor, no crash.
§7• §6Hotspot§7: for large scales, coordinates are multiplied automatically so the click point matches the visual position.
§7• §6Leaks§7: cursor is destroyed via §6glfwDestroyCursor§7 in the screen's §6removed()§7.
§7• §6Cache§7: URL-downloaded files are saved to disk and taken from the local folder next time.

§6---
§7§lSee also:
[Creating a Book](books) §7| [Interface Theming](themes) §7| [Images and Animations](images_and_gifs)