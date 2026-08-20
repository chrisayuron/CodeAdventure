import { BLOCK, BLOCK_SIZE } from './blocks.js';

function mkMap(wall, frame, roof, chimney) {
    return {
        '.': BLOCK.AIR,
        F: BLOCK.OAK_PLANKS,
        W: wall,
        L: frame,
        R: roof,
        G: BLOCK.GLASS,
        D: BLOCK.AIR,
        C: chimney
    };
}

export const HOUSE_TEMPLATES = [
    // ==== Plantilla 1: Cabaña de Madera (1 piso, muros 5, techo a dos aguas) ====
    // El caballete corre a lo largo del fondo (z) y el triangulo del techo mira
    // a la fachada (x = ancho 9), lo que da un techo simetrico visto de frente.
    {
        id: 1,
        name: 'Cabana de Madera',
        map: mkMap(BLOCK.OAK_PLANKS, BLOCK.OAK_LOG, BLOCK.BRICK, BLOCK.COBBLESTONE),
        layers: [
            ["LLLLLLLLL","LFFFFFFFL","LFFFFFFFL","LFFFFFFFL","LFFFFFFFL","LFFFFFFFL","LLLLLLLLL"],
            ["LLLWDWLLL","L.......L","L.......L","L.......L","L.......L","L.......L","LWWWWWWWL"],
            ["LGLWDWLGL","L.......L","L.......L","L.......L","L.......L","L.......L","LGLWWWLGL"],
            ["LGLWWWLGL","L.......L","L.......L","L.......L","L.......L","L.......L","LGLWWWLGL"],
            ["LWWWWWWWL","L.......L","L.......L","L.......L","L.......L","L.......L","LWWWWWWWL"],
            ["LWWWWWWWL","L.......L","L.......L","L.......L","L.......L","L.......L","LWWWWWWWL"],
            ["LWWWWWWWL","RRRRRRRRR","RRRRRRRRR","RRRRRRRRR","RRRRRRRRR","RRRRRRRRR","LWWWWWWWL"],
            [".LWWWWWL.",".RRRRRRR.",".RRRRRRR.",".RRRRRRR.",".RRRRRRR.",".RRRRRRR.",".LWWWWWL."],
            ["..LWWWL..","..RRRRR..","..RRRRR..","..RRRRR..","..RRRRR..","..RRRRR..","..LWWWL.."],
            ["...LWL...","...RRR...","...RRR...","...RCR...","...RRR...","...RRR...","...LWL..."],
            ["....W....","....R....","....R....","....C....","....R....","....R....","....W...."],
            [".........",".........",".........","....C....",".........",".........","........."]
        ]
    },
    // ==== Plantilla 2: Casa de Piedra (1 piso, ventanas anchas) ====
    {
        id: 2,
        name: 'Casa de Piedra',
        map: mkMap(BLOCK.COBBLESTONE, BLOCK.OAK_LOG_DARK, BLOCK.OAK_PLANKS, BLOCK.BRICK),
        layers: [
            ["LLLLLLLLL","LFFFFFFFL","LFFFFFFFL","LFFFFFFFL","LFFFFFFFL","LFFFFFFFL","LLLLLLLLL"],
            ["LLLWDWLLL","L.......L","L.......L","L.......L","L.......L","L.......L","LWWWWWWWL"],
            ["LGGWDWGGL","L.......L","L.......L","L.......L","L.......L","L.......L","LGGWWWGGL"],
            ["LGGWWWGGL","L.......L","L.......L","L.......L","L.......L","L.......L","LGGWWWGGL"],
            ["LWWWWWWWL","L.......L","L.......L","L.......L","L.......L","L.......L","LWWWWWWWL"],
            ["LWWWWWWWL","L.......L","L.......L","L.......L","L.......L","L.......L","LWWWWWWWL"],
            ["LWWWWWWWL","RRRRRRRRR","RRRRRRRRR","RRRRRRRRR","RRRRRRRRR","RRRRRRRRR","LWWWWWWWL"],
            [".LWWWWWL.",".RRRRRRR.",".RRRRRRR.",".RRRRRRR.",".RRRRRRR.",".RRRRRRR.",".LWWWWWL."],
            ["..LWWWL..","..RRRRR..","..RRRRR..","..RRRRR..","..RRRRR..","..RRRRR..","..LWWWL.."],
            ["...LWL...","...RRR...","...RRR...","...RCR...","...RRR...","...RRR...","...LWL..."],
            ["....W....","....R....","....R....","....C....","....R....","....R....","....W...."],
            [".........",".........",".........","....C....",".........",".........","........."]
        ]
    },
    // ==== Plantilla 3: Casa de Ladrillo de 2 pisos (losa intermedia + ventanas en ambos pisos) ====
    {
        id: 3,
        name: 'Casa de Ladrillo',
        map: mkMap(BLOCK.BRICK, BLOCK.OAK_LOG_DARK, BLOCK.OAK_LOG_DARK, BLOCK.STONE),
        layers: [
            ["LLLLLLLLL","LFFFFFFFL","LFFFFFFFL","LFFFFFFFL","LFFFFFFFL","LFFFFFFFL","LLLLLLLLL"],
            ["LLLWDWLLL","L.......L","L.......L","L.......L","L.......L","L.......L","LWWWWWWWL"],
            ["LGLWDWLGL","L.......L","L.......L","L.......L","L.......L","L.......L","LGLWWWLGL"],
            ["LGLWWWLGL","L.......L","L.......L","L.......L","L.......L","L.......L","LGLWWWLGL"],
            ["LLLLLLLLL","LFFFFFFFL","LFFFFFFFL","LFFFFFFFL","LFFFFFFFL","LFFFFFFFL","LLLLLLLLL"],
            ["LGLWWWLGL","L.......L","L.......L","L.......L","L.......L","L.......L","LGLWWWLGL"],
            ["LGLWWWLGL","L.......L","L.......L","L.......L","L.......L","L.......L","LGLWWWLGL"],
            ["LWWWWWWWL","L.......L","L.......L","L.......L","L.......L","L.......L","LWWWWWWWL"],
            ["LWWWWWWWL","L.......L","L.......L","L.......L","L.......L","L.......L","LWWWWWWWL"],
            ["LWWWWWWWL","RRRRRRRRR","RRRRRRRRR","RRRRRRRRR","RRRRRRRRR","RRRRRRRRR","LWWWWWWWL"],
            [".LWWWWWL.",".RRRRRRR.",".RRRRRRR.",".RRRRRRR.",".RRRRRRR.",".RRRRRRR.",".LWWWWWL."],
            ["..LWWWL..","..RRRRR..","..RRRRR..","..RRRRR..","..RRRRR..","..RRRRR..","..LWWWL.."],
            ["...LWL...","...RRR...","...RRR...","...RCR...","...RRR...","...RRR...","...LWL..."],
            ["....W....","....R....","....R....","....C....","....R....","....R....","....W...."],
            [".........",".........",".........","....C....",".........",".........","........."]
        ]
    }
];

export function stampHouse(world, tpl, ox, oy, oz) {
    const w = tpl.layers[0][0].length;
    const d = tpl.layers[0].length;
    for (let y = 0; y < tpl.layers.length; y++) {
        const layer = tpl.layers[y];
        for (let z = 0; z < d; z++) {
            const row = layer[z];
            for (let x = 0; x < w; x++) {
                const id = tpl.map[row[x]];
                if (id !== undefined && id !== BLOCK.AIR) world.setBlock(ox + x, oy + y, oz + z, id);
            }
        }
    }
}

export function clearHouseArea(world, tpl, ox, oy, oz) {
    const w = tpl.layers[0][0].length;
    const d = tpl.layers[0].length;
    const h = tpl.layers.length;
    for (let x = 0; x < w; x++) {
        for (let z = 0; z < d; z++) {
            for (let y = oy; y < oy + h; y++) {
                if (world.getBlock(ox + x, y, oz + z) !== BLOCK.AIR) world.setBlock(ox + x, y, oz + z, BLOCK.AIR);
            }
        }
    }
}

export function clearHouseBorder(world, tpl, ox, oy, oz) {
    const w = tpl.layers[0][0].length;
    const d = tpl.layers[0].length;
    const h = tpl.layers.length;
    for (let x = -1; x <= w; x++) {
        for (let z = -1; z <= d; z++) {
            if (x >= 0 && x < w && z >= 0 && z < d) continue;
            for (let y = oy; y < oy + h; y++) {
                if (world.getBlock(ox + x, y, oz + z) !== BLOCK.AIR) world.setBlock(ox + x, y, oz + z, BLOCK.AIR);
            }
        }
    }
}