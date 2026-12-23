ServerEvents.recipes(event => {
    const GEM_TYPES = [
        'bug','dark','dragon','electric','fairy','fighting',
        'fire','flying','ghost','grass','ground','ice',
        'normal','poison','psychic','rock','steel','water'
    ];

    // Raidite: supprimer toutes recettes qui produisent du raidite (smelting/blasting)
    event.remove({ output: 'cobblemonraiddens:raidite' });

    // Wishing Piece: supprimer toutes recettes qui produisent un wishing piece
    event.remove({ output: 'cobblemonraiddens:wishing_piece' });

    // Gem Blocks: supprimer les recettes de craft cobblemon (par output)
    GEM_TYPES.forEach(type => event.remove({ output: `cobblemon:${type}_gem_block` }));

    // Gem Blocks → Tera Shard: stonecutter mega_showdown (par input gem_block uniquement)
    GEM_TYPES.forEach(type =>
        event.remove({ input: `cobblemon:${type}_gem_block`, type: 'minecraft:stonecutting' })
    );
});
