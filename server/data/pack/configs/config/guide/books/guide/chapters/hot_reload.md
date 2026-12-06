§6Chapter 9: Commands and Reloading

§7In this chapter, you will learn how to use the built-in guidebook commands for quick navigation and dynamic content updates on the fly.
§6---
§bAvailable Commands

§7The system supports several commands that run completely locally on the client side and are available to all players:

• **§a/guide§7** — instantly opens the main book selection menu (§6BookSelectorScreen§7). Players no longer need to have the physical guidebook item in their inventory or use hotkeys to open the interface.
• **§a/guide reload§7** — triggers the hot reload process for disk-based content.
• **§a/guide list§7** — prints a list of all books visible to the client. Each line shows the sort index, namespace, dev-only marker, and display name. Click a line to insert §6/guide open <namespace>§7 into chat. Hover the line for details (book ID, default chapter).
• **§a/guide list server§7** — prints the list of books the server is currently distributing to players. Useful for server admins to verify what content is actually being sent. Shows index, namespace, dev marker, display name, and hover info (ID, dev flag, disk path).
• **§a/guide open <namespace>§7** — opens a book by its namespace directly from chat. Supports tab-completion over all visible books.
§6---
§bBook Lists and Quick Navigation

§7The §6/guide list§7 command family is useful both for regular players (to see what's available) and for modpack authors / server admins (to verify what's loaded).

§eClient-side list (§6/guide list§e):

§7Shows everything the current client can see: books bundled with the mod, local books in §6config/guide/books/§7, and books synced from the server. Sorted by the §6"index"§7 field in each §6book.json§7 (books without §6index§7 go last, sorted alphabetically by namespace).

§7• §6Click§7 a line — inserts §6/guide open <namespace>§7 into the chat input, so you can open the book with a single Enter.
§7• §6Hover§7 a line — shows the book ID and its default chapter.

§eServer-side list (§6/guide list server§e):

§7Shows only the books the server will distribute to players. Uses the same visual format but includes the disk path and dev-only flag in the hover tooltip. Useful when you're editing content on a dedicated server and want to confirm the file layout is correct.

§7• §6Hover§7 a line — shows book ID, dev-only state, and the server-side path §6config/guide/books/<namespace>/§7.

§eBook sort order (§6index§e field):

§7Every §6book.json§7 can include an optional §6"index"§7 integer:

@spoiler: book.json with index
§6{
§6  "name": "My Guide",
§6  "namespace": "myguide",
§6  "index": 10
§6}
@endspoiler

§7Lower values appear first. Books without §6index§7 go to the end. This lets modpack authors control the order in the book selector without renaming folders.

§eOpening books from chat:

§7The §6/guide open <namespace>§7 command opens any visible book by ID. Tab-completion suggests all currently loaded namespaces, so you can type §6/guide open §7and press §6Tab§7 to cycle through options.
§6---
§bFast Debugging for Guide Authors

§7You no longer need to close Minecraft and restart the game for every single modified line of text, color, custom image, or GIF animation. The reload command supports instant data importing directly from your disk:

§71. Open the desired chapter `.md` file or `book.json` in your book's folder at `config/guide/books/[book_id]/` using any text editor.
§72. Make changes to the text, modify color codes, update quests, or insert new media tags.
§73. Save your changes to the file.
§74. Return to the game, open the chat, and type the command: **§a/guide reload§7**.
§75. The guidebook will instantly re-read the files from the config directory, flush the old cache, and update the entire interface right in front of your eyes!
§6---
§bTechnical Details

§7The guidebook commands are an ultimate utility for modpack developers and feature the following underlying architecture:
* §7**Access Level:** Available to **all players on the client side** by default. Operator status (permission level 2) or enabled cheats on a server are no longer required, as the guidebook handles files completely locally via the config folder.
* §7**Cache Architecture:** Upon execution of the reload, the command completely clears the static item binding registry (`@bind:`), re-reads the main `book.json` settings, flushes the internal image/GIF texture caches, and forces an immediate reload of the active `GuideScreen` if the book is currently open.
  §6---
  §7§lSee Also:
  [Key Integration](g_key_integration) | [Images and Animations](images_and_gifs) | [Creating a Book](books)