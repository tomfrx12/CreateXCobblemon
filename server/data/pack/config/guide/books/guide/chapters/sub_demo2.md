# §eSubchapter 2: Media and Attachments

§7This subchapter demonstrates how media attachments work inside subchapters. Everything is the same as in main chapters — subchapters inherit the full rendering engine.

§6---
§bImages

§7Images are added via the §6@image:§7 directive with path, width, height, and alignment.

§eExample syntax:

`§6@image:textures/example.png,300,200,center`

§7• §6path§7 — file path relative to the book's §6textures/§7 folder.
§7• §6width§7 and §6height§7 — size in pixels.
§7• §6alignment§7 — §6left§7, §6center§7, or §6right§7.

§6---
§bSound Buttons

§7The §6@sound:§7 directive creates a clickable button that plays an audio file from the book's §6sounds/§7 folder.

§eExample:

`§6@sound:click.ogg,Click me`

§7When clicked, the button turns into §c⏸§7 and the sound plays. Clicking again stops playback.

@spoiler: What happens during playback
§7Background music is automatically paused so it doesn't interfere. After the track ends or is stopped manually, music resumes.
@endspoiler

§6---
§bVideo

§7Video is embedded via the §6@video:§7 directive — you can point to a local file or a direct URL. Works in subchapters just like in main chapters.

§cTip: keep media files in the book's §6sounds/§7 and §6videos/§7 folders instead of scattering them around.