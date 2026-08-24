export const BLOCK = {
    AIR: 0, GRASS: 1, DIRT: 2, STONE: 3, OAK_LOG: 4,
    OAK_PLANKS: 5, OAK_LEAVES: 6, SAND: 7, COBBLESTONE: 8,
    BRICK: 9, BEDROCK: 10, SPRUCE_LEAVES: 11, BIRCH_LEAVES: 12,
    OAK_LOG_DARK: 13, LEAVES_LIGHT: 14, LEAVES_MEDIUM: 15, LEAVES_DARK: 16,
    LEAVES_YELLOW: 17, LEAVES_RED: 18, LEAVES_PINK: 19, LEAVES_ORANGE: 20,
    WATER: 21, GRAVEL: 22, SNOW: 23, GLASS: 24, GRASS_WITH_PASTO: 25
};

export const TOOL = {
    HAND: 99,
    SHOVEL: 100, PICKAXE: 101, AXE: 102, RAKE: 103,
    BUCKET: 130, BUCKET_WATER: 131
};

export const WATER_LEVEL = 18;
export const MAX_STACK = 64;
export const MAX_SLOTS = 25;
export const BLOCK_SIZE = 0.5;

export const BLOCK_DATA = {
    [BLOCK.GRASS]:       { name:'Grass',       top:0x4aaa3a, side:0x7a8c4a, bottom:0x8c6b3f, grassTop:0x4aaa3a, grassSide:0x6b9a3f, requiredTool:'shovel', hits:3 },
    [BLOCK.DIRT]:        { name:'Dirt',        top:0x8c6b3f, side:0x8c6b3f, bottom:0x8c6b3f, requiredTool:'shovel', hits:3 },
    [BLOCK.STONE]:       { name:'Stone',       top:0x808080, side:0x808080, bottom:0x808080, requiredTool:'pickaxe', hits:5 },
    [BLOCK.OAK_LOG]:     { name:'Oak Log',     top:0x9c8c6b, side:0x6b4a2a, bottom:0x9c8c6b, bark:0x7a5638, requiredTool:'axe', hits:2 },
    [BLOCK.OAK_LOG_DARK]:{ name:'Dark Oak Log',top:0x6b5a42, side:0x3a2512, bottom:0x6b5a42, bark:0x4a301a, requiredTool:'axe', hits:2 },
    [BLOCK.OAK_PLANKS]:  { name:'Oak Planks',  top:0xbd9c6b, side:0xbd9c6b, bottom:0xbd9c6b, requiredTool:'axe', hits:2 },
    [BLOCK.OAK_LEAVES]:  { name:'Leaves',      top:0x2a6b2a, side:0x2a6b2a, bottom:0x2a6b2a, hits:1 },
    [BLOCK.LEAVES_LIGHT]:{ name:'Light Leaves',top:0x3e8f3e, side:0x3e8f3e, bottom:0x3e8f3e, hits:1 },
    [BLOCK.LEAVES_MEDIUM]:{ name:'Leaves',     top:0x2a6b2a, side:0x2a6b2a, bottom:0x2a6b2a, hits:1 },
    [BLOCK.LEAVES_DARK]: { name:'Dark Leaves', top:0x1f4d1f, side:0x1f4d1f, bottom:0x1f4d1f, hits:1 },
    [BLOCK.SPRUCE_LEAVES]: { name:'Spruce Leaves', top:0x1f4d1f, side:0x1f4d1f, bottom:0x1f4d1f, hits:1 },
    [BLOCK.BIRCH_LEAVES]: { name:'Birch Leaves', top:0x90b84a, side:0x90b84a, bottom:0x90b84a, hits:1 },
    [BLOCK.LEAVES_YELLOW]: { name:'Yellow Leaves', top:0xd4a017, side:0xd4a017, bottom:0xd4a017, hits:1 },
    [BLOCK.LEAVES_RED]:    { name:'Red Leaves',    top:0xc0392b, side:0xc0392b, bottom:0xc0392b, hits:1 },
    [BLOCK.LEAVES_PINK]:   { name:'Pink Leaves',   top:0xe88db0, side:0xe88db0, bottom:0xe88db0, hits:1 },
    [BLOCK.LEAVES_ORANGE]: { name:'Orange Leaves',  top:0xe67e22, side:0xe67e22, bottom:0xe67e22, hits:1 },
    [BLOCK.SAND]:        { name:'Sand',        top:0xdbcba0, side:0xdbcba0, bottom:0xdbcba0, requiredTool:'shovel', hits:3 },
    [BLOCK.COBBLESTONE]: { name:'Cobblestone', top:0x6a6a6a, side:0x6a6a6a, bottom:0x6a6a6a, requiredTool:'pickaxe', hits:5 },
    [BLOCK.BRICK]:       { name:'Brick',       top:0x9c4a3a, side:0x9c4a3a, bottom:0x9c4a3a, requiredTool:'pickaxe', hits:5 },
    [BLOCK.BEDROCK]:     { name:'Bedrock',     top:0x3a3a3a, side:0x3a3a3a, bottom:0x3a3a3a, requiredTool:'pickaxe', hits:Infinity },
    [BLOCK.WATER]:       { name:'Water',       top:0x3a7cc8, side:0x2a6cb8, bottom:0x1a5ca8, transparent: true, requiredTool:'bucket', hits:1 },
    [BLOCK.GRAVEL]:      { name:'Gravel',      top:0x7a7a72, side:0x6e6e66, bottom:0x62625a, requiredTool:'shovel', hits:3 },
    [BLOCK.SNOW]:        { name:'Snow',        top:0xf0f0f0, side:0xe8e8e8, bottom:0xd8d8d8, requiredTool:'shovel', hits:3 },
    [BLOCK.GLASS]:       { name:'Ventana',     top:0xcfe8f8, side:0xcfe8f8, bottom:0xcfe8f8, transparent: true, hits:1 },
    [BLOCK.GRASS_WITH_PASTO]: { name:'Grass', top:0x4aaa3a, side:0x7a8c4a, bottom:0x8c6b3f, grassTop:0x4aaa3a, grassSide:0x6b9a3f, requiredTool:'shovel', hits:1 },
};

export const TOOL_DATA = {
    [TOOL.HAND]:      { name:'Mano',   toolType:'hand',   durability:Infinity, color:0xD8A06D },
    [TOOL.SHOVEL]:  { name:'Pala',  toolType:'shovel',  durability:250, color:0xA8B0B8 },
    [TOOL.PICKAXE]: { name:'Pico',  toolType:'pickaxe', durability:250, color:0xA8B0B8 },
    [TOOL.AXE]:     { name:'Hacha', toolType:'axe',     durability:250, color:0xA8B0B8 },
    [TOOL.RAKE]:    { name:'Rastrillo', toolType:'rake', durability:250, color:0xA8B0B8 },
    [TOOL.BUCKET]:        { name:'Balde',          toolType:'bucket',  durability:Infinity, color:0x808080 },
    [TOOL.BUCKET_WATER]:  { name:'Balde con Agua', toolType:'bucket_water', durability:Infinity, color:0x4080C0 }
};

export const HOTBAR_BLOCKS = [
    BLOCK.GRASS, BLOCK.DIRT, BLOCK.STONE, BLOCK.OAK_LOG,
    BLOCK.OAK_LEAVES, BLOCK.LEAVES_YELLOW, BLOCK.LEAVES_RED,
    BLOCK.SAND, BLOCK.COBBLESTONE
];
