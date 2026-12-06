§6Глава 12: 3D Модели предметов и блоков

§7В этой главе вы узнаете, как отображать интерактивные 3D модели предметов и блоков прямо в тексте гайда.
§6---
§bСинтаксис

§6`@item:id,размер,выравнивание`

§7Параметры:
• §eid§7 — идентификатор предмета или блока (например, minecraft:diamond или minecraft:stone)
• §eразмер§7 — размер отображения в пикселях (от §e16§7 до §e128§7)
• §eвыравнивание§7 — left, center, right (по умолчанию center)
§6---
§bПримеры: Предметы разных размеров

§7§lАлмаз (16, слева):
§6`@item:minecraft:diamond,16,left`

@item:minecraft:diamond,16,left

§7§lНезеритовый меч (32, слева):
§6`@item:minecraft:netherite_sword,32,left`

@item:minecraft:netherite_sword,32,left

§7§lТотем бессмертия (64, по центру):
§6`@item:minecraft:totem_of_undying,64,center`

@item:minecraft:totem_of_undying,64,center

§7§lЗвезда Незера (128, по центру):
§6`@item:minecraft:nether_star,128,center`

@item:minecraft:nether_star,128,center
§6---
§bПримеры: Блоки разных размеров

§7§lКамень (16, слева):
§6`@item:minecraft:stone,16,left`

@item:minecraft:stone,16,left

§7§lДубовые доски (32, слева):
§6`@item:minecraft:oak_planks,32,left`

@item:minecraft:oak_planks,32,left

§7§lАлмазный блок (64, по центру):
§6`@item:minecraft:diamond_block,64,center`

@item:minecraft:diamond_block,64,center

§7§lМаяк (128, по центру):
§6`@item:minecraft:beacon,128,center`

@item:minecraft:beacon,128,center
§6---
§bПримеры: Выравнивание

§7§lСлева:
§6`@item:minecraft:gold_ingot,64,left`

@item:minecraft:gold_ingot,64,left

§7§lПо центру:
§6`@item:minecraft:gold_ingot,64,center`

@item:minecraft:gold_ingot,64,center

§7§lСправа:
§6`@item:minecraft:gold_ingot,64,right`

@item:minecraft:gold_ingot,64,right
§6---
§bОсобенности

§7• Предметы и блоки **вращаются** в воздухе, как в инвентаре
§7• §6Блоки§7 отображаются объёмными кубами, §6предметы§7 — плоскими моделями
§7• Допустимый размер: §e16 – 128§7 пикселей; выход за диапазон обрезается
§7• При наведении показывается §6тултип§7 с полным названием и размером стака
§7• §6Ленивая загрузка§7: модели загружаются только при прокрутке к ним (экономия памяти)
§7• Поддерживаются §6любые предметы и блоки§7 из ванильного Minecraft и модов
§7• Синтаксис аналогичен `@mob`, но проще (только один параметр размера)
§6---
§7§lСмотрите также:
[Сущности](entities) §7| [Крафты](crafts) §7| [Спойлеры](spoilers)