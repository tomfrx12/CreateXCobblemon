@bind:guide:guide_book
§6Chapter 8: G-Key Integration

§7In this chapter, you will learn how the revolutionary quick item lookup system works, how the Sci-Fi tooltip scanner is built, and how to bind mechanisms to guidebook pages.
§6---
§bQuick Lookup for Players

§7You no longer need to manually flip through the guidebook to find the right section. The book engine allows you to instantly open articles directly from your inventory:

§71. Open your inventory, a chest, or any crafting interface.
§72. Hover your mouse cursor over the component or block you are interested in.
§73. Press and hold the **§6G§7** key for **§a1.5 seconds§7**.
§74. An animated orange scanning bar will launch right inside the item's tooltip.
§75. As soon as the loading reaches **§a100%§7**, the book will open directly on the corresponding page!

§bScanning Indicator

§7A futuristic progress bar renders in real-time right inside the item description:
§7［§6┃┃┃┃┃┃┃┃┃┃┃┃┃┃┃┃§8┃┃┃┃┃┃┃┃┃┃┃┃┃┃┃┃┃┃┃┃┃┃┃┃§7］［§a40%§7］
§6---
§bBound Items

@inline_item:minecraft:book
@inline_item:minecraft:writable_book

§7You can hover your mouse over the icons above — thanks to the integration, a lookup hint and an animated scanning bar will now automatically appear at the bottom of their tooltips.
§6---
§bGuide for Authors

§7To bind items to your chapter, add one of the special service tags to the very first line of your `.md` file.

§e§l1. Direct binding — one or more specific items:

§6`@bind:minecraft:furnace,minecraft:crafting_table`

§7Any number of item IDs, separated by a regular comma.

§e§l2. Wildcard binding — every item from a mod namespace:

§6`@bind:chipped:*`

§7Matches every item registered under the given namespace. Ideal for "all blocks from this mod" pages. There is a safety limit of §64096§7 items per wildcard, so a stray `@bind:*` cannot freeze the client.

§e§l3. Tag binding — every item carrying a tag:

§6`@bind_tag:minecraft:stairs`
§6`@bind_tag:forge:stone`

§7Matches every item that has the given tag assigned. This is the most powerful option for mod compatibility: mods already tag their items, so you don't need to know specific item IDs. Tag binding also catches items added by other mods that share the same tag — for example, `forge:stone` will include stone from vanilla and from any other installed mod.

§7Multiple tags or wildcards can be mixed in the same chapter, one per line or comma-separated:

§6`@bind_tag:minecraft:stairs,forge:glass`
§6`@bind:minecraft:*`

§e§lHow it works in practice:

§7If an item is bound to multiple chapters, the book's sidebar menu automatically filters and shows the player only those specific articles, hiding everything else. Wildcards and tags simply expand into the full list of matching items at load time, so the player experience stays identical.

§6---
§7§lSee also:
[Crafts](crafts) §7| [Syntax](syntax) §7| [Introduction](introduction)