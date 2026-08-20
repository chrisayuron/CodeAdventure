import { BLOCK, BLOCK_SIZE, WATER_LEVEL } from './blocks.js';
import { CHUNK_HEIGHT, getSurfaceHeight } from './world.js';

const allMobs = [];
const MOB_GRAVITY = -20;
const _matCache = {};
function getCachedMat(color) {
    if (!_matCache[color]) _matCache[color] = new THREE.MeshLambertMaterial({ color });
    return _matCache[color];
}
function box(group, w, h, d, color, x, y, z, mat) {
    const m = mat || getCachedMat(color);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
}

function getMobSurfaceY(world, bx, bz) {
    const sh = getSurfaceHeight(bx, bz);
    for (let y = Math.min(sh + 5, CHUNK_HEIGHT - 1); y >= Math.max(1, sh - 5); y--) {
        const b = world.getBlock(bx, y, bz);
        if (b !== BLOCK.AIR && b !== BLOCK.WATER) return y;
    }
    return sh;
}

function spawnPos(world, x, z) {
    const bx = Math.round(x / BLOCK_SIZE);
    const bz = Math.round(z / BLOCK_SIZE);
    return getMobSurfaceY(world, bx, bz);
}

// ==================== COW (estilo Wowomon Mini World) ====================
// Wowomon: color gris con manchas oscuras, cuerno de rinoceronte en la nariz,
// púrpuros redondos en el lomo, orejas desiguales, ojos oscuros cuadrados
function createCow(scene, world, x, z) {
    const g = new THREE.Group();
    const SKIN   = 0x9a9a9a;
    const SPOT   = 0x5a5a5a;
    const DARK   = 0x2a2a2a;
    const PINK   = 0xe8a8a8;
    const WHITE  = 0xffffff;
    const HORN   = 0xc8b878;
    const MOUTH  = 0xd4a090;

    // — cuerno en la nariz (estilo rinoceronte) —
    box(g, 0.1, 0.14, 0.08, HORN, 0, 0.76, 0.52);
    box(g, 0.07, 0.08, 0.06, HORN, 0, 0.85, 0.50);

    // — cabeza grande y redondeada —
    box(g, 0.48, 0.4, 0.42, SKIN, 0, 0.82, 0.38);
    box(g, 0.52, 0.36, 0.16, SKIN, 0, 0.84, 0.18); // parte posterior de la cabeza

    // — boca / hocico —
    box(g, 0.22, 0.12, 0.06, MOUTH, 0, 0.7, 0.56);
    box(g, 0.06, 0.04, 0.03, DARK, -0.05, 0.71, 0.59); // fosa nasal
    box(g, 0.06, 0.04, 0.03, DARK, 0.05, 0.71, 0.59);

    // — ojos grandes estilo Mini World (blanco + pupila) —
    box(g, 0.11, 0.1, 0.03, WHITE, -0.14, 0.88, 0.56);
    box(g, 0.11, 0.1, 0.03, WHITE, 0.14, 0.88, 0.56);
    box(g, 0.06, 0.07, 0.04, DARK, -0.13, 0.87, 0.58);
    box(g, 0.06, 0.07, 0.04, DARK, 0.15, 0.87, 0.58);
    // brillo
    box(g, 0.025, 0.025, 0.01, WHITE, -0.15, 0.89, 0.60);
    box(g, 0.025, 0.025, 0.01, WHITE, 0.13, 0.89, 0.60);

    // — orejas desiguales (estilo Wowomon: una más grande) —
    box(g, 0.1, 0.08, 0.06, SKIN, -0.28, 0.88, 0.3);
    box(g, 0.14, 0.1, 0.08, SKIN, 0.3, 0.86, 0.28); // oreja más grande
    box(g, 0.06, 0.06, 0.04, PINK, -0.28, 0.88, 0.33);
    box(g, 0.08, 0.06, 0.05, PINK, 0.3, 0.86, 0.32);

    // — cuerpo —
    box(g, 0.6, 0.45, 0.85, SKIN, 0, 0.47, -0.05);
    // manchas oscuras en el cuerpo
    box(g, 0.18, 0.2, 0.25, SPOT, -0.18, 0.5, -0.1);
    box(g, 0.15, 0.18, 0.2, SPOT, 0.15, 0.44, 0.15);
    box(g, 0.2, 0.15, 0.18, SPOT, 0.05, 0.52, -0.3);

    // — púrpuros redondos en el lomo (spikes) —
    box(g, 0.1, 0.1, 0.1, SPOT, -0.12, 0.74, -0.15);
    box(g, 0.1, 0.1, 0.1, SPOT, 0.0, 0.75, -0.05);
    box(g, 0.1, 0.1, 0.1, SPOT, 0.12, 0.74, 0.05);
    box(g, 0.1, 0.1, 0.1, SPOT, -0.08, 0.73, 0.15);
    box(g, 0.1, 0.1, 0.1, SPOT, 0.08, 0.73, 0.25);

    // — cola —
    box(g, 0.06, 0.06, 0.15, SKIN, 0, 0.5, -0.5);
    box(g, 0.08, 0.08, 0.06, DARK, 0, 0.5, -0.58);

    // — ubre —
    box(g, 0.14, 0.08, 0.12, PINK, 0, 0.28, -0.05);

    // — patas con pezuñas —
    const HOOF = 0x3a3a3a;
    const legs = [
        box(g, 0.12, 0.28, 0.12, SKIN, -0.2, 0.13, -0.28),
        box(g, 0.12, 0.28, 0.12, SKIN, 0.2, 0.13, -0.28),
        box(g, 0.12, 0.28, 0.12, SKIN, -0.2, 0.13, 0.18),
        box(g, 0.12, 0.28, 0.12, SKIN, 0.2, 0.13, 0.18),
        box(g, 0.14, 0.06, 0.14, HOOF, -0.2, 0.02, -0.28),
        box(g, 0.14, 0.06, 0.14, HOOF, 0.2, 0.02, -0.28),
        box(g, 0.14, 0.06, 0.14, HOOF, -0.2, 0.02, 0.18),
        box(g, 0.14, 0.06, 0.14, HOOF, 0.2, 0.02, 0.18),
    ];

    const sy = spawnPos(world, x, z);
    g.position.set(x, (sy + 0.5) * BLOCK_SIZE, z);
    g.scale.set(0.65, 0.65, 0.65);
    scene.add(g);

    return {
        mesh: g, legs: legs.slice(0, 4),
        type: 'cow', name: 'Vaca',
        speed: 1.0 + Math.random() * 0.4,
        turnTimer: Math.random() * 5 + 3,
        angle: Math.random() * Math.PI * 2,
        animTimer: 0,
        legPhases: [0, Math.PI, Math.PI, 0],
        bodyHeight: 0.47,
        vy: 0,
    };
}

// ==================== CHICKEN (estilo Mini World) ====================
// Cuerpo redondo, cabeza grande, cresta roja prominente, pico amarillo,
// patas finas, colita de plumas, ojos expresivos
function createChicken(scene, world, x, z) {
    const g = new THREE.Group();
    const WHITE  = 0xf8f4ec;
    const RED    = 0xdd3333;
    const YELLOW = 0xf0c830;
    const DARK   = 0x1a1a1a;
    const ORANGE = 0xe88830;
    const CREAM  = 0xf5e8d0;

    // — cuerpo redondo y gordito —
    box(g, 0.4, 0.38, 0.44, WHITE, 0, 0.36, 0);
    box(g, 0.36, 0.34, 0.48, WHITE, 0, 0.37, -0.02); // doble capa redondeo
    box(g, 0.42, 0.3, 0.38, WHITE, 0, 0.38, 0.02);

    // — pecho más ancho —
    box(g, 0.32, 0.28, 0.2, CREAM, 0, 0.32, 0.18);

    // — cabeza grande y redonda (proporción chibi) —
    box(g, 0.32, 0.3, 0.3, WHITE, 0, 0.72, 0.12);
    box(g, 0.28, 0.26, 0.28, WHITE, 0, 0.73, 0.14); // capa suavizada

    // — cresta roja prominente (3 picos) —
    box(g, 0.06, 0.14, 0.06, RED, 0, 0.94, 0.1);
    box(g, 0.05, 0.1, 0.05, RED, -0.05, 0.9, 0.08);
    box(g, 0.05, 0.1, 0.05, RED, 0.05, 0.9, 0.08);

    // — barbilla roja (wattle) —
    box(g, 0.06, 0.08, 0.04, RED, 0, 0.6, 0.27);

    // — ojos grandes expresivos —
    box(g, 0.1, 0.09, 0.03, WHITE, -0.1, 0.76, 0.27);
    box(g, 0.1, 0.09, 0.03, WHITE, 0.1, 0.76, 0.27);
    box(g, 0.06, 0.06, 0.04, DARK, -0.09, 0.75, 0.29);
    box(g, 0.06, 0.06, 0.04, DARK, 0.11, 0.75, 0.29);
    box(g, 0.025, 0.025, 0.01, WHITE, -0.1, 0.77, 0.31);
    box(g, 0.025, 0.025, 0.01, WHITE, 0.1, 0.77, 0.31);

    // — pico amarillo —
    box(g, 0.08, 0.05, 0.1, YELLOW, 0, 0.68, 0.3);
    box(g, 0.06, 0.04, 0.06, YELLOW, 0, 0.67, 0.34); // punta del pico

    // — alas —
    box(g, 0.06, 0.2, 0.24, WHITE, -0.22, 0.38, -0.04);
    box(g, 0.06, 0.2, 0.24, WHITE, 0.22, 0.38, -0.04);
    box(g, 0.04, 0.14, 0.16, WHITE, -0.24, 0.36, -0.08);
    box(g, 0.04, 0.14, 0.16, WHITE, 0.24, 0.36, -0.08);

    // — colita de plumas —
    box(g, 0.1, 0.1, 0.08, WHITE, 0, 0.42, -0.28);
    box(g, 0.08, 0.14, 0.06, WHITE, 0, 0.48, -0.32);
    box(g, 0.06, 0.1, 0.04, CREAM, 0, 0.52, -0.34);

    // — patas finas amarillas —
    const legs = [
        box(g, 0.04, 0.14, 0.04, ORANGE, -0.07, 0.1, 0.02),
        box(g, 0.04, 0.14, 0.04, ORANGE, 0.07, 0.1, 0.02),
    ];
    // garras
    box(g, 0.06, 0.02, 0.08, ORANGE, -0.07, 0.02, 0.04);
    box(g, 0.06, 0.02, 0.08, ORANGE, 0.07, 0.02, 0.04);

    const sy = spawnPos(world, x, z);
    g.position.set(x, (sy + 0.5) * BLOCK_SIZE, z);
    g.scale.set(0.45, 0.45, 0.45);
    scene.add(g);

    return {
        mesh: g, legs,
        type: 'chicken', name: 'Gallina',
        speed: 1.8 + Math.random() * 0.8,
        turnTimer: Math.random() * 3 + 1,
        angle: Math.random() * Math.PI * 2,
        animTimer: 0,
        legPhases: [0, Math.PI],
        bodyHeight: 0.36,
        vy: 0,
    };
}

// ==================== PIG / TONTON (estilo Mini World) ====================
// Tonton: cuerpo muy redondo, cabeza grande, hocico prominente con nariz,
// orejas caídas, colita rizada, patas cortas
function createPig(scene, world, x, z) {
    const g = new THREE.Group();
    const PINK   = 0xf0a8a8;
    const LIGHT  = 0xf8c0b8;
    const DARK   = 0xc07068;
    const NOSE   = 0xd88080;
    const EYE    = 0x1a1a1a;
    const WHITE  = 0xffffff;

    // — cuerpo redondo y gordito —
    box(g, 0.52, 0.44, 0.6, PINK, 0, 0.4, 0);
    box(g, 0.48, 0.48, 0.56, PINK, 0, 0.41, 0);   // segunda capa redondeo
    box(g, 0.5, 0.42, 0.58, LIGHT, 0, 0.42, 0.02); // vientre claro

    // — cabeza grande (chibi) —
    box(g, 0.44, 0.38, 0.38, PINK, 0, 0.68, 0.28);
    box(g, 0.42, 0.36, 0.36, PINK, 0, 0.69, 0.29);

    // — orejas caídas —
    box(g, 0.1, 0.12, 0.06, PINK, -0.18, 0.86, 0.2);
    box(g, 0.1, 0.12, 0.06, PINK, 0.18, 0.86, 0.2);
    box(g, 0.08, 0.1, 0.04, DARK, -0.18, 0.84, 0.22); // interior oreja
    box(g, 0.08, 0.1, 0.04, DARK, 0.18, 0.84, 0.22);

    // — hocico / nariz prominente —
    box(g, 0.2, 0.14, 0.08, NOSE, 0, 0.64, 0.5);
    box(g, 0.18, 0.12, 0.06, NOSE, 0, 0.64, 0.52);
    // fosas nasales
    box(g, 0.05, 0.04, 0.02, DARK, -0.04, 0.65, 0.55);
    box(g, 0.05, 0.04, 0.02, DARK, 0.04, 0.65, 0.55);

    // — ojos grandes expresivos —
    box(g, 0.1, 0.1, 0.03, WHITE, -0.11, 0.74, 0.47);
    box(g, 0.1, 0.1, 0.03, WHITE, 0.11, 0.74, 0.47);
    box(g, 0.06, 0.07, 0.04, EYE, -0.1, 0.73, 0.49);
    box(g, 0.06, 0.07, 0.04, EYE, 0.12, 0.73, 0.49);
    box(g, 0.025, 0.025, 0.01, WHITE, -0.11, 0.75, 0.51);
    box(g, 0.025, 0.025, 0.01, WHITE, 0.11, 0.75, 0.51);

    // — mejillas sonrojadas —
    box(g, 0.06, 0.04, 0.02, 0xf09898, -0.16, 0.66, 0.47);
    box(g, 0.06, 0.04, 0.02, 0xf09898, 0.16, 0.66, 0.47);

    // — colita rizada —
    box(g, 0.05, 0.05, 0.05, PINK, 0, 0.46, -0.35);
    box(g, 0.04, 0.04, 0.04, PINK, 0.02, 0.49, -0.37);
    box(g, 0.04, 0.04, 0.04, PINK, -0.02, 0.5, -0.36);

    // — patas cortas y gordas —
    const legs = [
        box(g, 0.12, 0.18, 0.12, DARK, -0.17, 0.1, -0.18),
        box(g, 0.12, 0.18, 0.12, DARK, 0.17, 0.1, -0.18),
        box(g, 0.12, 0.18, 0.12, DARK, -0.17, 0.1, 0.18),
        box(g, 0.12, 0.18, 0.12, DARK, 0.17, 0.1, 0.18),
    ];
    // pezuñas
    box(g, 0.14, 0.04, 0.14, 0x5a3a30, -0.17, 0.02, -0.18);
    box(g, 0.14, 0.04, 0.14, 0x5a3a30, 0.17, 0.02, -0.18);
    box(g, 0.14, 0.04, 0.14, 0x5a3a30, -0.17, 0.02, 0.18);
    box(g, 0.14, 0.04, 0.14, 0x5a3a30, 0.17, 0.02, 0.18);

    const sy = spawnPos(world, x, z);
    g.position.set(x, (sy + 0.5) * BLOCK_SIZE, z);
    g.scale.set(0.55, 0.55, 0.55);
    scene.add(g);

    return {
        mesh: g, legs,
        type: 'pig', name: 'Cerdo',
        speed: 1.3 + Math.random() * 0.5,
        turnTimer: Math.random() * 4 + 2,
        angle: Math.random() * Math.PI * 2,
        animTimer: 0,
        legPhases: [0, Math.PI, Math.PI, 0],
        bodyHeight: 0.4,
        vy: 0,
    };
}

// ==================== SHEEP (estilo Mini World) ====================
// Lana muy voluminosa (capas superpuestas), cara oscura, orejas que asoman
function createSheep(scene, world, x, z) {
    const g = new THREE.Group();
    const WOOL   = 0xf4f0e8;
    const WOOL2  = 0xe8e4dc;
    const FACE   = 0x6b5040;
    const DARK   = 0x1a1a1a;
    const EYE    = 0xffffff;
    const LEG    = 0x5a4030;
    const EAR    = 0x8a7060;

    // — lana voluminosa (múltiples capas superpuestas) —
    box(g, 0.62, 0.5, 0.72, WOOL, 0, 0.46, 0);
    box(g, 0.66, 0.46, 0.68, WOOL, 0, 0.47, 0.02);
    box(g, 0.58, 0.54, 0.64, WOOL2, 0, 0.48, -0.02);
    // lana extra en el lomo
    box(g, 0.44, 0.16, 0.36, WOOL, -0.1, 0.72, -0.04);
    box(g, 0.44, 0.16, 0.36, WOOL2, 0.1, 0.72, 0.04);
    box(g, 0.36, 0.12, 0.3, WOOL, 0, 0.76, 0);
    // laterales
    box(g, 0.14, 0.3, 0.4, WOOL, -0.3, 0.46, 0);
    box(g, 0.14, 0.3, 0.4, WOOL, 0.3, 0.46, 0);

    // — cabeza oscura —
    box(g, 0.26, 0.24, 0.26, FACE, 0, 0.62, 0.38);
    box(g, 0.24, 0.22, 0.24, FACE, 0, 0.63, 0.39);

    // — orejas que asoman de la lana —
    box(g, 0.08, 0.06, 0.06, EAR, -0.18, 0.64, 0.32);
    box(g, 0.08, 0.06, 0.06, EAR, 0.18, 0.64, 0.32);

    // — ojos expresivos —
    box(g, 0.08, 0.08, 0.03, EYE, -0.08, 0.66, 0.51);
    box(g, 0.08, 0.08, 0.03, EYE, 0.08, 0.66, 0.51);
    box(g, 0.05, 0.05, 0.04, DARK, -0.07, 0.65, 0.53);
    box(g, 0.05, 0.05, 0.04, DARK, 0.09, 0.65, 0.53);
    box(g, 0.02, 0.02, 0.01, EYE, -0.08, 0.67, 0.55);
    box(g, 0.02, 0.02, 0.01, EYE, 0.08, 0.67, 0.55);

    // — nariz / boca —
    box(g, 0.08, 0.04, 0.03, FACE, 0, 0.58, 0.52);

    // — patas oscuras —
    const legs = [
        box(g, 0.1, 0.22, 0.1, LEG, -0.16, 0.12, -0.22),
        box(g, 0.1, 0.22, 0.1, LEG, 0.16, 0.12, -0.22),
        box(g, 0.1, 0.22, 0.1, LEG, -0.16, 0.12, 0.22),
        box(g, 0.1, 0.22, 0.1, LEG, 0.16, 0.12, 0.22),
    ];
    // pezuñas
    box(g, 0.12, 0.04, 0.12, 0x3a2a20, -0.16, 0.02, -0.22);
    box(g, 0.12, 0.04, 0.12, 0x3a2a20, 0.16, 0.02, -0.22);
    box(g, 0.12, 0.04, 0.12, 0x3a2a20, -0.16, 0.02, 0.22);
    box(g, 0.12, 0.04, 0.12, 0x3a2a20, 0.16, 0.02, 0.22);

    // — colita de lana —
    box(g, 0.1, 0.1, 0.1, WOOL, 0, 0.5, -0.4);

    const sy = spawnPos(world, x, z);
    g.position.set(x, (sy + 0.5) * BLOCK_SIZE, z);
    g.scale.set(0.5, 0.5, 0.5);
    scene.add(g);

    return {
        mesh: g, legs,
        type: 'sheep', name: 'Oveja',
        speed: 0.9 + Math.random() * 0.3,
        turnTimer: Math.random() * 5 + 2,
        angle: Math.random() * Math.PI * 2,
        animTimer: 0,
        legPhases: [0, Math.PI, Math.PI, 0],
        bodyHeight: 0.46,
        vy: 0,
    };
}

// ==================== RABBIT (estilo Mini World Snow Rabbit) ====================
// Conejo pequeño con orejas enormes, cuerpo redondo, colita de algodón,
// bigotes, ojos grandes y expresivos
function createRabbit(scene, world, x, z) {
    const g = new THREE.Group();
    const BODY  = 0xe8d8c4;
    const EAR   = 0xd8c4b0;
    const DARK  = 0x2a1a10;
    const WHITE = 0xffffff;
    const PINK  = 0xf0a8a8;
    const TAIL  = 0xf4f0ec;

    // — cuerpo redondo y pequeño —
    box(g, 0.24, 0.22, 0.28, BODY, 0, 0.22, 0);
    box(g, 0.22, 0.2, 0.26, BODY, 0, 0.23, 0.01); // suavizar

    // — cabeza grande (proporción chibi) —
    box(g, 0.24, 0.22, 0.22, BODY, 0, 0.42, 0.1);
    box(g, 0.22, 0.2, 0.2, BODY, 0, 0.43, 0.11);

    // — orejas enormes (lo más característico) —
    box(g, 0.06, 0.22, 0.04, EAR, -0.06, 0.66, 0.08);
    box(g, 0.06, 0.22, 0.04, EAR, 0.06, 0.66, 0.08);
    // interior orejas rosa
    box(g, 0.035, 0.16, 0.02, PINK, -0.06, 0.64, 0.1);
    box(g, 0.035, 0.16, 0.02, PINK, 0.06, 0.64, 0.1);
    // puntas redondeadas
    box(g, 0.05, 0.06, 0.04, EAR, -0.06, 0.78, 0.07);
    box(g, 0.05, 0.06, 0.04, EAR, 0.06, 0.78, 0.07);

    // — ojos grandes y expresivos —
    box(g, 0.07, 0.07, 0.03, WHITE, -0.08, 0.46, 0.22);
    box(g, 0.07, 0.07, 0.03, WHITE, 0.08, 0.46, 0.22);
    box(g, 0.045, 0.05, 0.04, DARK, -0.07, 0.45, 0.24);
    box(g, 0.045, 0.05, 0.04, DARK, 0.09, 0.45, 0.24);
    box(g, 0.02, 0.02, 0.01, WHITE, -0.08, 0.47, 0.26);
    box(g, 0.02, 0.02, 0.01, WHITE, 0.08, 0.47, 0.26);

    // — nariz y boca —
    box(g, 0.03, 0.025, 0.02, PINK, 0, 0.4, 0.22);
    box(g, 0.04, 0.015, 0.015, 0xd09090, 0, 0.38, 0.22);

    // — bigotes —
    box(g, 0.14, 0.008, 0.008, WHITE, 0, 0.4, 0.2);
    box(g, 0.14, 0.008, 0.008, WHITE, 0, 0.38, 0.21);

    // — mejillas rosadas —
    box(g, 0.04, 0.03, 0.02, PINK, -0.1, 0.4, 0.2);
    box(g, 0.04, 0.03, 0.02, PINK, 0.1, 0.4, 0.2);

    // — colita de algodón —
    box(g, 0.08, 0.08, 0.08, TAIL, 0, 0.28, -0.18);
    box(g, 0.06, 0.06, 0.06, TAIL, 0, 0.3, -0.2);

    // — patas traseras grandes (para saltar) —
    box(g, 0.08, 0.12, 0.12, BODY, -0.08, 0.1, -0.06);
    box(g, 0.08, 0.12, 0.12, BODY, 0.08, 0.1, -0.06);
    // patas delanteras pequeñas
    box(g, 0.05, 0.1, 0.06, BODY, -0.07, 0.08, 0.08);
    box(g, 0.05, 0.1, 0.06, BODY, 0.07, 0.08, 0.08);

    const legs = [
        box(g, 0.06, 0.08, 0.06, BODY, -0.08, 0.06, 0.08),
        box(g, 0.06, 0.08, 0.06, BODY, 0.08, 0.06, 0.08),
        box(g, 0.07, 0.1, 0.1, BODY, -0.08, 0.08, -0.06),
        box(g, 0.07, 0.1, 0.1, BODY, 0.08, 0.08, -0.06),
    ];

    const sy = spawnPos(world, x, z);
    g.position.set(x, (sy + 0.5) * BLOCK_SIZE, z);
    g.scale.set(0.4, 0.4, 0.4);
    scene.add(g);

    return {
        mesh: g, legs,
        type: 'rabbit', name: 'Conejo',
        speed: 2.2 + Math.random() * 0.8,
        turnTimer: Math.random() * 2 + 1,
        angle: Math.random() * Math.PI * 2,
        animTimer: 0,
        legPhases: [0, Math.PI, Math.PI, 0],
        bodyHeight: 0.22,
        vy: 0,
    };
}

// ==================== FISH (voxel underwater) ====================
const FISH_COLORS = [
    { body: 0x4488cc, fin: 0x2266aa, belly: 0x88bbee },
    { body: 0xee6633, fin: 0xcc4411, belly: 0xffaa66 },
    { body: 0x44cc66, fin: 0x22aa44, belly: 0x88ee99 },
];

function createFish(scene, world, x, z) {
    const g = new THREE.Group();
    const colors = FISH_COLORS[Math.floor(Math.random() * FISH_COLORS.length)];

    // — body —
    box(g, 0.18, 0.1, 0.3, colors.body, 0, 0, 0);
    box(g, 0.16, 0.08, 0.26, colors.body, 0, 0.005, 0.01);

    // — belly —
    box(g, 0.14, 0.04, 0.22, colors.belly, 0, -0.03, 0.01);

    // — head —
    box(g, 0.14, 0.1, 0.1, colors.body, 0, 0.01, 0.18);

    // — eyes —
    box(g, 0.04, 0.04, 0.02, 0xffffff, -0.08, 0.03, 0.22);
    box(g, 0.04, 0.04, 0.02, 0xffffff, 0.08, 0.03, 0.22);
    box(g, 0.025, 0.025, 0.02, 0x111111, -0.075, 0.03, 0.23);
    box(g, 0.025, 0.025, 0.02, 0x111111, 0.085, 0.03, 0.23);

    // — mouth —
    box(g, 0.06, 0.02, 0.02, 0x333333, 0, -0.01, 0.24);

    // — dorsal fin —
    box(g, 0.02, 0.06, 0.12, colors.fin, 0, 0.08, -0.02);
    box(g, 0.015, 0.04, 0.08, colors.fin, 0, 0.09, -0.01);

    // — tail fin —
    box(g, 0.02, 0.1, 0.08, colors.fin, 0, 0.01, -0.2);
    box(g, 0.015, 0.08, 0.06, colors.fin, 0, 0.01, -0.22);

    // — side fins —
    box(g, 0.08, 0.02, 0.04, colors.fin, -0.12, -0.02, 0.04);
    box(g, 0.08, 0.02, 0.04, colors.fin, 0.12, -0.02, 0.04);

    // find water position - spawn near surface so they're visible
    const bx = Math.round(x / BLOCK_SIZE);
    const bz = Math.round(z / BLOCK_SIZE);
    let waterTopY = -1;
    let waterBotY = -1;
    for (let y = WATER_LEVEL + 2; y >= 1; y--) {
        if (world.getBlock(bx, y, bz) === BLOCK.WATER) {
            if (waterTopY < 0) waterTopY = y;
            waterBotY = y;
        }
    }
    if (waterTopY < 0) waterTopY = WATER_LEVEL - 2;
    if (waterBotY < 0) waterBotY = waterTopY;

    const sy = waterTopY - 0.5 + Math.random() * Math.min(3, waterTopY - waterBotY + 2);
    g.position.set(x, sy * BLOCK_SIZE, z);
    g.scale.set(0.8, 0.8, 0.8);
    scene.add(g);

    return {
        mesh: g, legs: null,
        type: 'fish', name: 'Pez',
        speed: 2.0 + Math.random() * 1.5,
        turnTimer: Math.random() * 4 + 2,
        angle: Math.random() * Math.PI * 2,
        targetAngle: Math.random() * Math.PI * 2,
        animTimer: 0,
        legPhases: null,
        bodyHeight: null,
        vy: 0,
        inWater: true,
        swimY: sy * BLOCK_SIZE,
        targetSwimY: sy * BLOCK_SIZE,
        tailWag: 0,
        wanderTime: 3 + Math.random() * 4,
    };
}

const MOB_FACTORIES = [
    { fn: createCow, weight: 3, minDist: 5, maxDist: 120 },
    { fn: createChicken, weight: 4, minDist: 5, maxDist: 100 },
    { fn: createPig, weight: 3, minDist: 5, maxDist: 110 },
    { fn: createSheep, weight: 2, minDist: 8, maxDist: 100 },
    { fn: createRabbit, weight: 3, minDist: 3, maxDist: 80 },
    { fn: createFish, weight: 6, minDist: 10, maxDist: 100, waterOnly: true },
];

export function spawnMobs(scene, world, spawnX, spawnZ, count) {
    const totalWeight = MOB_FACTORIES.reduce((s, f) => s + f.weight, 0);
    const maxDist = 80;
    const sbx = Math.round(spawnX / BLOCK_SIZE);
    const sbz = Math.round(spawnZ / BLOCK_SIZE);
    world.ensureChunks(sbx - maxDist, sbz - maxDist, sbx + maxDist, sbz + maxDist);

    for (let i = 0; i < count; i++) {
        let r = Math.random() * totalWeight;
        let factory = MOB_FACTORIES[0];
        for (const f of MOB_FACTORIES) {
            r -= f.weight;
            if (r <= 0) { factory = f; break; }
        }
        const dist = factory.minDist + Math.random() * (factory.maxDist - factory.minDist);
        const angle = Math.random() * Math.PI * 2;
        const mx = spawnX + Math.cos(angle) * dist;
        const mz = spawnZ + Math.sin(angle) * dist;

        const bx = Math.round(mx / BLOCK_SIZE);
        const bz = Math.round(mz / BLOCK_SIZE);

        if (factory.waterOnly) {
            let waterTopY = -1;
            let waterBotY = -1;
            for (let y = WATER_LEVEL + 2; y >= 1; y--) {
                if (world.getBlock(bx, y, bz) === BLOCK.WATER) {
                    if (waterTopY < 0) waterTopY = y;
                    waterBotY = y;
                }
            }
            if (waterTopY < 0) continue;
            if ((waterTopY - waterBotY) < 5) continue;
        } else {
            const surfaceY = getMobSurfaceY(world, bx, bz);
            if (surfaceY <= WATER_LEVEL) continue;
            const b = world.getBlock(bx, surfaceY - 1, bz);
            if (b === BLOCK.WATER || b === BLOCK.AIR) continue;
            let nearWater = false;
            for (let wy = 1; wy <= WATER_LEVEL + 1; wy++) {
                if (world.getBlock(bx, wy, bz) === BLOCK.WATER) { nearWater = true; break; }
            }
            if (nearWater) continue;
        }

        const mob = factory.fn(scene, world, mx, mz);
        allMobs.push(mob);
    }
}

function isSolidBlock(b) {
    return b !== BLOCK.AIR && b !== BLOCK.WATER;
}

export function updateMobs(dt, world, scene, playerPos) {
    trySpawnNearbyFish(dt, world, scene, playerPos);
    const pbx = playerPos.x / BLOCK_SIZE;
    const pbz = playerPos.z / BLOCK_SIZE;
    for (const mob of allMobs) {
        mob.turnTimer -= dt;
        mob.animTimer += dt;

        const dx2 = mob.mesh.position.x / BLOCK_SIZE - pbx;
        const dz2 = mob.mesh.position.z / BLOCK_SIZE - pbz;
        if (dx2 * dx2 + dz2 * dz2 > 6400) continue;

        // ——— fish: swim in water (Minecraft/Mini World style) ———
        if (mob.type === 'fish') {
            mob.wanderTime -= dt;
            if (mob.wanderTime <= 0) {
                mob.targetAngle = mob.angle + (Math.random() - 0.5) * Math.PI * 1.8;
                mob.wanderTime = 2 + Math.random() * 5;
                mob.turnTimer = 0.8 + Math.random() * 1.5;
            }

            if (mob.turnTimer <= 0) {
                mob.targetAngle = mob.angle + (Math.random() - 0.5) * Math.PI;
                mob.turnTimer = 0.5 + Math.random() * 1;
            }
            mob.turnTimer -= dt;

            let angleDiff = mob.targetAngle - mob.angle;
            while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
            while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
            mob.angle += angleDiff * Math.min(1, dt * 3);

            const dx = Math.sin(mob.angle) * mob.speed * dt;
            const dz = Math.cos(mob.angle) * mob.speed * dt;
            const nx = mob.mesh.position.x + dx * BLOCK_SIZE;
            const nz = mob.mesh.position.z + dz * BLOCK_SIZE;
            const nbx = Math.round(nx / BLOCK_SIZE);
            const nbz = Math.round(nz / BLOCK_SIZE);

            const curBy = Math.round(mob.mesh.position.y / BLOCK_SIZE);
            const headBx = Math.round((mob.mesh.position.x + Math.sin(mob.angle) * BLOCK_SIZE * 2) / BLOCK_SIZE);
            const headBz = Math.round((mob.mesh.position.z + Math.cos(mob.angle) * BLOCK_SIZE * 2) / BLOCK_SIZE);

            let blocked = false;
            for (let checkY = curBy - 1; checkY <= curBy + 1; checkY++) {
                if (world.getBlock(nbx, checkY, nbz) === BLOCK.WATER) continue;
                if (world.getBlock(nbx, checkY, nbz) !== BLOCK.AIR) { blocked = true; break; }
            }
            if (world.getBlock(headBx, curBy, headBz) !== BLOCK.AIR &&
                world.getBlock(headBx, curBy, headBz) !== BLOCK.WATER) blocked = true;

            if (blocked) {
                mob.targetAngle = mob.angle + Math.PI * 0.5 + Math.random() * Math.PI;
                mob.turnTimer = 0.3;
                mob.wanderTime = 1;
            } else {
                mob.mesh.position.x = nx;
                mob.mesh.position.z = nz;
            }

            if (Math.random() < dt * 0.3) {
                const waterBot = curBy - 2;
                const waterTop = curBy + 2;
                mob.targetSwimY = (waterBot + Math.random() * (waterTop - waterBot)) * BLOCK_SIZE;
            }
            mob.mesh.position.y += (mob.targetSwimY - mob.mesh.position.y) * dt * 2;

            const waterSurface = (WATER_LEVEL + 0.3) * BLOCK_SIZE;
            if (mob.mesh.position.y > waterSurface) mob.mesh.position.y = waterSurface;

            mob.mesh.rotation.y = mob.angle;

            mob.tailWag += dt * 10;
            const tailSwing = Math.sin(mob.tailWag) * 0.4;
            if (mob.mesh.children[5]) mob.mesh.children[5].rotation.y = tailSwing;
            if (mob.mesh.children[6]) mob.mesh.children[6].rotation.y = tailSwing * 0.8;

            const bodyWave = Math.sin(mob.animTimer * 4) * 0.08;
            mob.mesh.children[0].rotation.z = bodyWave;
            mob.mesh.children[1].rotation.z = bodyWave * 0.8;

            const sideFinSwing = Math.sin(mob.animTimer * 5) * 0.3;
            if (mob.mesh.children[7]) mob.mesh.children[7].rotation.z = sideFinSwing;
            if (mob.mesh.children[8]) mob.mesh.children[8].rotation.z = -sideFinSwing;

            continue;
        }

        // ——— land mobs ———
        if (mob.turnTimer <= 0) {
            mob.angle += (Math.random() - 0.5) * Math.PI * 1.2;
            mob.turnTimer = 2 + Math.random() * 4;
        }

        const dx = Math.sin(mob.angle) * mob.speed * dt;
        const dz = Math.cos(mob.angle) * mob.speed * dt;

        const nx = mob.mesh.position.x + dx * BLOCK_SIZE;
        const nz = mob.mesh.position.z + dz * BLOCK_SIZE;
        const nbx = Math.round(nx / BLOCK_SIZE);
        const nbz = Math.round(nz / BLOCK_SIZE);

        // check if there's water at this position at ANY height from ground up to head
        const mobGroundY = Math.round(mob.mesh.position.y / BLOCK_SIZE);
        let hasWater = false;
        for (let wy = mobGroundY - 1; wy <= mobGroundY + 2; wy++) {
            if (world.getBlock(nbx, wy, nbz) === BLOCK.WATER) { hasWater = true; break; }
        }
        if (hasWater) {
            mob.turnTimer = 0;
            mob.angle += Math.PI * 0.5 + Math.random() * Math.PI;
            continue;
        }

        const groundY = getMobSurfaceY(world, nbx, nbz);
        const nextBlock = world.getBlock(nbx, groundY - 1, nbz);

        if (nextBlock === BLOCK.WATER || nextBlock === BLOCK.AIR) {
            mob.turnTimer = 0;
            mob.angle += Math.PI * 0.5 + Math.random() * Math.PI;
            continue;
        }

        const headBlock = world.getBlock(nbx, groundY + 1, nbz);
        if (isSolidBlock(headBlock)) {
            mob.turnTimer = 0;
            mob.angle += Math.PI * 0.5 + Math.random() * Math.PI;
            continue;
        }

        mob.mesh.position.x = nx;
        mob.mesh.position.z = nz;

        // gravity
        const groundSurfaceY = (groundY + 0.5) * BLOCK_SIZE;
        mob.vy += MOB_GRAVITY * dt;
        let newY = mob.mesh.position.y + mob.vy * dt;
        if (newY <= groundSurfaceY) {
            newY = groundSurfaceY;
            mob.vy = 0;
            mob.onGround = true;
        } else {
            mob.onGround = false;
        }
        mob.mesh.position.y = newY;

        mob.mesh.rotation.y = mob.angle;

        // — animation —
        const walkSpeed = mob.speed * 3.5;
        const walkAnim = mob.animTimer * walkSpeed;
        const isMoving = Math.abs(dx) > 0.0001 || Math.abs(dz) > 0.0001;

        // leg swing — diagonal pairs with individual phases
        if (mob.legs && mob.legPhases) {
            for (let i = 0; i < mob.legs.length; i++) {
                const ph = mob.legPhases[i] || 0;
                const swing = Math.sin(walkAnim + ph) * 0.35;
                mob.legs[i].rotation.x = swing;
                // lateral sway for quadrupeds
                if (mob.legs.length >= 4) {
                    mob.legs[i].rotation.z = Math.sin(walkAnim + ph + Math.PI * 0.25) * 0.06;
                }
            }
        }

        // body bob — vertical bounce synced with walk
        if (mob.bodyHeight !== undefined) {
            const bob = isMoving ? Math.abs(Math.sin(walkAnim * 2)) * 0.015 : 0;
            mob.mesh.position.y += bob;
        }

        // idle sway — subtle when standing still
        if (!isMoving) {
            mob.mesh.position.y += Math.sin(mob.animTimer * 1.5) * 0.002;
        }

        // rabbit special: hop with body stretch
        if (mob.type === 'rabbit') {
            if (!mob._hopTimer) mob._hopTimer = 0;
            mob._hopTimer -= dt;
            if (mob._hopTimer <= 0 && isMoving) {
                mob._hopTimer = 0.35 + Math.random() * 0.25;
                mob._hopY = 0.12;
            }
            if (mob._hopY && mob._hopY > 0) {
                mob.mesh.position.y += mob._hopY;
                mob._hopY *= 0.85;
                if (mob._hopY < 0.005) mob._hopY = 0;
            }
            // ear wiggle
            if (mob._earTimer === undefined) mob._earTimer = 0;
            mob._earTimer += dt;
            const earWiggle = Math.sin(mob._earTimer * (isMoving ? 8 : 2)) * (isMoving ? 0.08 : 0.02);
            // ears are indices 6-11 in the rabbit group
            const children = mob.mesh.children;
            if (children[6]) children[6].rotation.x = earWiggle;
            if (children[7]) children[7].rotation.x = -earWiggle;
        }

        // chicken special: peck and head bob
        if (mob.type === 'chicken') {
            if (!mob._peckTimer) mob._peckTimer = 3 + Math.random() * 4;
            mob._peckTimer -= dt;
            if (mob._peckTimer <= 0) {
                mob._peckState = 3;
                mob._peckTimer = 3 + Math.random() * 4;
            }
            if (mob._peckState && mob._peckState > 0) {
                mob._peckState -= dt * 8;
                const peckAngle = Math.sin(mob._peckState * 2) * 0.3;
                // head parts (indices 5-10 approximate)
                const ch = mob.mesh.children;
                for (let i = 5; i <= 12; i++) {
                    if (ch[i]) ch[i].rotation.x = peckAngle;
                }
            }
        }
    }
}

let _fishSpawnTimer = 0;
function trySpawnNearbyFish(dt, world, scene, playerPos) {
    _fishSpawnTimer += dt;
    if (_fishSpawnTimer < 3) return;
    _fishSpawnTimer = 0;

    const fishCount = allMobs.filter(m => m.type === 'fish').length;
    if (fishCount >= 12) return;

    const pbx = Math.round(playerPos.x / BLOCK_SIZE);
    const pbz = Math.round(playerPos.z / BLOCK_SIZE);

    for (let attempt = 0; attempt < 8; attempt++) {
        const dx = Math.floor(Math.random() * 50) - 25;
        const dz = Math.floor(Math.random() * 50) - 25;
        const bx = pbx + dx;
        const bz = pbz + dz;

        let waterTopY = -1;
        let waterBotY = -1;
        for (let y = WATER_LEVEL + 2; y >= 1; y--) {
            if (world.getBlock(bx, y, bz) === BLOCK.WATER) {
                if (waterTopY < 0) waterTopY = y;
                waterBotY = y;
            }
        }
        if (waterTopY < 0) continue;
        const depth = waterTopY - waterBotY;
        if (depth < 5) continue;

        const wx = bx * BLOCK_SIZE;
        const wz = bz * BLOCK_SIZE;
        const mob = createFish(scene, world, wx, wz);
        allMobs.push(mob);
        return;
    }
}

export function getMobCount() {
    return allMobs.length;
}

export function getMobs() {
    return allMobs;
}
