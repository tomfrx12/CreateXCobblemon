§6Chapter 12: 3D Models of Items and Blocks

§7In this chapter you will learn how to display interactive 3D models of items and blocks directly in the guide text.
§6---
§bSyntax

§6`@item:item_id,size,alignment`

§7Parameters:
• §eitem_id§7 — identifier of an item or block (for example, minecraft:diamond or minecraft:stone)
• §esize§7 — display size in pixels (from §e16§7 to §e128§7)
• §ealignment§7 — left, center, right (default: center)
§6---
§bExamples: Items of Different Sizes

§7§lDiamond (16, left):
§6`@item:minecraft:diamond,16,left`

@item:minecraft:diamond,16,left

§7§lNetherite Sword (32, left):
§6`@item:minecraft:netherite_sword,32,left`

@item:minecraft:netherite_sword,32,left

§7§lTotem of Undying (64, center):
§6`@item:minecraft:totem_of_undying,64,center`

@item:minecraft:totem_of_undying,64,center

§7§lNether Star (128, center):
§6`@item:minecraft:nether_star,128,center`

@item:minecraft:nether_star,128,center
§6---
§bExamples: Blocks of Different Sizes

§7§lStone (16, left):
§6`@item:minecraft:stone,16,left`

@item:minecraft:stone,16,left

§7§lOak Planks (32, left):
§6`@item:minecraft:oak_planks,32,left`

@item:minecraft:oak_planks,32,left

§7§lDiamond Block (64, center):
§6`@item:minecraft:diamond_block,64,center`

@item:minecraft:diamond_block,64,center

§7§lBeacon (128, center):
§6`@item:minecraft:beacon,128,center`

@item:minecraft:beacon,128,center
§6---
§bExamples: Alignment

§7§lLeft:
§6`@item:minecraft:gold_ingot,64,left`

@item:minecraft:gold_ingot,64,left

§7§lCenter:
§6`@item:minecraft:gold_ingot,64,center`

@item:minecraft:gold_ingot,64,center

§7§lRight:
§6`@item:minecraft:gold_ingot,64,right`

@item:minecraft:gold_ingot,64,right
§6---
§bFeatures

§7• Items and blocks **rotate** in the air, just like in the inventory
§7• §6Blocks§7 are rendered as solid cubes, §6items§7 as flat models
§7• Allowed size: §e16 – 128§7 pixels; values outside this range are clamped
§7• Hovering shows a §6tooltip§7 with the full name and stack size
§7• §6Lazy loading§7: models are loaded only when you scroll to them (saves memory)
§7• §6Any item or block§7 from vanilla Minecraft and mods is supported
§7• Syntax is similar to `@mob`, but simpler (only one size parameter)
§6---
§7§lSee also:
[Entities](entities) §7| [Crafts](crafts) §7| [Spoilers](spoilers)