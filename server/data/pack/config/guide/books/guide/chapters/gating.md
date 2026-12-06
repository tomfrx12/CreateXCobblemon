§6Chapter 23: Gating

§7In this chapter, you'll learn how to hide entire books from players until a condition is met. The condition is a tag — a string granted by a command. What grants it (KubeJS, FTB Quests, an advancement, or an admin manually) doesn't matter.
§6---
§bHow It Works

§7Every book has an optional §6unlock_tag§7 field in its §6book.json§7. If the field is empty, the book is visible to everyone, exactly as before — full backwards compatibility.

§7If the field is set, the book stays hidden in the selector until the player has that tag. Tags are stored per-player and survive relog.

§eFlow:

§7• Book declares §6unlock_tag§7 in §6book.json§7.
§7• Player has no tag by default — the book is §chidden§7 in the selector.
§7• Something grants the tag — the book appears.
§7• Something revokes the tag — the book disappears again.

§cImportant: tags are strings without spaces. §6secret§c, §6chapter_2§c, §6endgame§c are all valid; §6chapter 2§c is not.
§6---
§bBook Setup

§7Open the book's §6book.json§7 and add a single field:

@spoiler: book.json
§6{
§6  "name": "Secret Book",
§6  "namespace": "secret_book",
§6  "default_chapter": "index",
§6  "icon": "minecraft:diamond",
§6  "unlock_tag": "secret"
§6}
@endspoiler

§eField reference:

§7• §6unlock_tag§7 — arbitrary string without spaces. The book is visible only to players whose tag list contains this exact value.
§7• Omit the field (or leave it empty) to keep the book public.

§cTip: §6namespace§7 must match the folder name — the same rule as for any other book.
§6---
§bCommands

§7Three commands handle gating. They work in single-player and on servers.

§7• §6/guide unlock <tag>§7 — grant the tag to yourself.
§7• §6/guide unlock <tag> <player>§7 — grant the tag to someone else §8(OP level 2).
§7• §6/guide lock <tag>§7 — revoke your own tag.
§7• §6/guide lock <tag> <player>§7 — revoke someone else's tag §8(OP level 2).
§7• §6/guide unlocks§7 — list your active tags.

§eExamples:

§7• §6/guide unlock secret§7 — you now see the book tagged §6secret§7.
§7• §6/guide unlock secret Steve§7 — Steve sees it, you don't.
§7• §6/guide unlocks§7 — prints every tag you currently hold.

§cImportant: you cannot grant a tag to an offline player via command. Wait for them to log in, or use a server-side event handler.
§6---
§bKubeJS Integration

§7The most flexible way to grant a tag is a KubeJS event. Call the command from the player context — the mod handles the rest.

§eGrant on login:

@spoiler: server_scripts/main.js
§6PlayerEvents.loggedIn(event ⇒ {
§6  event.player.runCommandSilent('guide unlock welcome')
§6})
@endspoiler

§eGrant after crafting an item:

@spoiler: server_scripts/craft.js
§6ItemEvents.crafted('minecraft:diamond_block', event ⇒ {
§6  event.player.runCommandSilent('guide unlock diamond_tier')
§6})
@endspoiler

§7§6runCommandSilent§7 executes the command as the player without spamming chat — this is what you want for automation.
§6---
§bFTB Quests and Advancements

§eFTB Quests:

§7Add a command reward to the quest and use the player placeholder:

@spoiler: quest reward
§6/guide unlock secret <player>
@endspoiler

§7FTB substitutes the player name automatically. The exact placeholder depends on your FTB Quests version.

§eAdvancements:

§7In the advancement JSON, use a function reward:

@spoiler: data/mypack/advancements/secret.json
§6"rewards": {
§6  "function": "mypack:unlock_secret_book"
§6}
@endspoiler

§7And in the function file:

@spoiler: data/mypack/functions/unlock_secret_book.mcfunction
§6guide unlock secret @s
@endspoiler
§6---
§bServer and Single-Player

§7The mechanism works identically everywhere:

§7• §6Single-player§7 — the command hits the local server, state lives in the player's NBT.
§7• §6Multiplayer§7 — the server stores tags and syncs them to the client on login and after every command.
§7• §6KubeJS and server scripts§7 — call §6runCommandSilent§7 and the mod takes care of the rest.

§7The client always has the book files (downloaded from the server or bundled in the jar), but locked books are §cnot shown§7 in the UI. This is spoiler protection, not encryption.
§6---
§bdev_only vs unlock_tag

§7These are separate fields with separate purposes:

§7• §6dev_only§7 — hides the book from everyone when §6SHOW_DEV_MANUAL§7 is off in the client config. Used for WIP books.
§7• §6unlock_tag§7 — hides the book from everyone who doesn't hold the tag. Used for player-facing gating.

§7If both are set, the book is visible only when both conditions are met. Usually you want one or the other.
§6---
§bWhat Gating Does Not Do

§7• §6It does not encrypt files§7. The client still receives the book content; it just doesn't show it.
§7• §6It does not persist across player data resets§7. If NBT is wiped, tags are wiped too.
§7• §6It does not sync instantly if the book selector is closed§7. Open the selector again to see the change.
§7• §6It does not affect §6/guide list server§7. That admin command shows all books regardless of tags.
§6---
§bTechnical Information

§7• §6Storage§7: per-player NBT, compound §6GuideUnlocks§7.
§7• §6Sync§7: on player login and after every §6unlock§7 / §6lock§7 command.
§7• §6Visibility check§7: §6BookRegistry.getVisibleBooks()§7 filters by tag; §6getAllBooks()§7 returns everything.
§7• §6Persistence§7: tags survive relog and dimension changes; they are not touched by §6/guide reload§7.
§7• §6Dependencies§7: none. Works with vanilla commands, KubeJS, FTB Quests, or any mod that can dispatch a command.

§6---
§7§lSee also:
[Creating a Book](books) §7| [Commands and Reloading](hot_reload) §7| [Interactive Quests](quests)