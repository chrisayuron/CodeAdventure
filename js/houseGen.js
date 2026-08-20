// ============================================================
// houseGen.js — Generación procedural de casas voxel
// Estilo Mini World / pixel-art 3D.
// Misma semilla => exactamente la misma casa (PRNG mulberry32).
//
// API:
//   generateHouse(world, {x, z}, seed)  -> resultado o null
//   generateHouseConfig(seed)           -> config
//   createHouseModel(cfg)               -> modelo 3D + metadatos
//   validateHouseModel(cfg, result)     -> true/false
// ============================================================
import { BLOCK, WATER_LEVEL } from './blocks.js';
import { getSurfaceHeight, getBiome, CHUNK_SIZE } from './world.js';

// ---------- PRNG determinista ----------
export function mulberry32(a) {
    return function() {
        a |= 0; a = (a + 0x6D2B79F5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function pick(rnd, arr) {
    return arr[Math.floor(rnd() * arr.length)];
}

// ---------- Paletas de materiales (independientes de la geometría) ----------
const PALETTES = [
    { wall: BLOCK.OAK_PLANKS,  wall2: BLOCK.OAK_LOG,     roof: BLOCK.BRICK,        roof2: BLOCK.OAK_LOG_DARK, frame: BLOCK.OAK_LOG_DARK, floor: BLOCK.OAK_PLANKS,  chimney: BLOCK.COBBLESTONE },
    { wall: BLOCK.COBBLESTONE, wall2: BLOCK.OAK_PLANKS,  roof: BLOCK.OAK_LOG_DARK, roof2: BLOCK.COBBLESTONE,  frame: BLOCK.OAK_LOG_DARK, floor: BLOCK.OAK_PLANKS,  chimney: BLOCK.STONE },
    { wall: BLOCK.BRICK,       wall2: BLOCK.COBBLESTONE, roof: BLOCK.STONE,        roof2: BLOCK.COBBLESTONE,  frame: BLOCK.OAK_LOG,     floor: BLOCK.OAK_PLANKS,  chimney: BLOCK.COBBLESTONE },
    { wall: BLOCK.OAK_LOG,     wall2: BLOCK.OAK_PLANKS,  roof: BLOCK.BRICK,        roof2: BLOCK.OAK_PLANKS,   frame: BLOCK.OAK_LOG_DARK, floor: BLOCK.OAK_PLANKS, chimney: BLOCK.COBBLESTONE },
    { wall: BLOCK.STONE,       wall2: BLOCK.COBBLESTONE, roof: BLOCK.OAK_PLANKS,   roof2: BLOCK.BRICK,        frame: BLOCK.OAK_LOG,     floor: BLOCK.OAK_PLANKS,  chimney: BLOCK.COBBLESTONE },
    { wall: BLOCK.OAK_PLANKS,  wall2: BLOCK.SNOW,        roof: BLOCK.OAK_LOG_DARK, roof2: BLOCK.BRICK,        frame: BLOCK.COBBLESTONE, floor: BLOCK.OAK_PLANKS,  chimney: BLOCK.STONE }
];

const FOOTPRINT_TYPES = ['A', 'A', 'B', 'B', 'C', 'D', 'D', 'E'];
const ROOF_TYPES = ['gable', 'gable', 'gable', 'inverted', 'high', 'low', 'low', 'shed'];
const DOOR_OFFSETS = [0, 0, -1, 1];
const DOOR_WALLS = [0, 0, 1, 2, 3]; // 0 frente, 1 atrás, 2 derecha, 3 izquierda

function computeWindowCount(rnd, area) {
    let min, max;
    if (area <= 64) { min = 2; max = 3; }
    else if (area <= 120) { min = 3; max = 5; }
    else { min = 5; max = 8; }
    return min + Math.floor(rnd() * (max - min + 1));
}

// ---------- Generación de configuración ----------
export function generateHouseConfig(seed) {
    for (let attempt = 0; attempt < 20; attempt++) {
        const s = (seed + attempt * 0x9E3779B9) >>> 0;
        const rnd = mulberry32(s);
        const cfg = {
            seed: s,
            footprintType: pick(rnd, FOOTPRINT_TYPES),
            wallHeight: 3 + Math.floor(rnd() * 3),
            roofType: pick(rnd, ROOF_TYPES),
            roofOrientation: rnd() < 0.5 ? 0 : 1,
            doorWall: pick(rnd, DOOR_WALLS),
            doorOffset: pick(rnd, DOOR_OFFSETS),
            windowCount: 0,
            chimney: rnd() < 0.35,
            chimneyHeight: 1 + Math.floor(rnd() * 3),
            shedRise: 2 + Math.floor(rnd() * 3),
            palette: Math.floor(rnd() * PALETTES.length)
        };

        switch (cfg.footprintType) {
            case 'A':
                cfg.width = cfg.depth = 7 + Math.floor(rnd() * 4);
                break;
            case 'B': {
                const p = pick(rnd, [[8, 10], [8, 12], [9, 12], [10, 14]]);
                cfg.width = p[0]; cfg.depth = p[1];
                if (rnd() < 0.75) cfg.roofOrientation = 0; // techo adaptado al lado largo
                break;
            }
            case 'C': {
                const p = pick(rnd, [[6, 12], [6, 14], [7, 14], [7, 16]]);
                cfg.width = p[0]; cfg.depth = p[1];
                if (rnd() < 0.8) cfg.roofOrientation = 0;
                break;
            }
            case 'D': {
                const p = pick(rnd, [[8, 8], [9, 8], [9, 10], [10, 10]]);
                cfg.width = p[0]; cfg.depth = p[1];
                cfg.extPos = rnd() < 0.5 ? 0 : 1;      // 0 extensión frontal, 1 trasera
                cfg.extW = 2 + Math.floor(rnd() * 3);  // 2..4
                cfg.extD = 3 + Math.floor(rnd() * 3);  // 3..5
                break;
            }
            case 'E': {
                const p = pick(rnd, [[8, 8], [8, 10], [9, 9], [10, 8]]);
                cfg.width = p[0]; cfg.depth = p[1];
                cfg.porchW = 2 + Math.floor(rnd() * 2); // 2..3
                cfg.porchD = 2 + Math.floor(rnd() * 2); // 2..3
                break;
            }
        }

        // 'inverted' = dos aguas con orientación opuesta a la natural
        if (cfg.roofType === 'inverted') {
            cfg.roofType = 'gable';
            const natural = (cfg.footprintType === 'B' || cfg.footprintType === 'C') ? 0 : cfg.roofOrientation;
            cfg.roofOrientation = 1 - natural;
        }

        cfg.windowCount = computeWindowCount(rnd, cfg.width * cfg.depth);

        if (validateConfig(cfg)) return cfg;
    }
    return fallbackConfig(seed);
}

function fallbackConfig(seed) {
    return {
        seed: seed >>> 0,
        footprintType: 'A', width: 8, depth: 8,
        wallHeight: 4, roofType: 'gable', roofOrientation: 0,
        doorWall: 0, doorOffset: 0, windowCount: 3,
        chimney: false, chimneyHeight: 2, shedRise: 3,
        palette: (seed >>> 0) % PALETTES.length
    };
}

function validateConfig(cfg) {
    if (cfg.width < 6 || cfg.depth < 6) return false;
    if (cfg.wallHeight < 3 || cfg.wallHeight > 5) return false;
    if (cfg.windowCount < 2 || cfg.windowCount > 8) return false;
    if (cfg.footprintType === 'D') {
        if (cfg.extD >= cfg.depth) return false;
        if (cfg.extW > 4) return false;
    }
    if (cfg.footprintType === 'E') {
        if (cfg.porchW > cfg.width - 4) return false;
        if (cfg.porchW < 2) return false;
    }
    if (cfg.roofType === 'shed' && cfg.footprintType === 'D') return false;
    return true;
}

// ---------- Huella (planta) ----------
function buildFootprint(cfg) {
    const info = { W: 0, D: 0, isStructure: null, isWall: null, ext: null, notch: null };

    if (cfg.footprintType === 'D') {
        const W = cfg.width, D = cfg.depth;
        const zE = cfg.extPos === 0 ? 0 : D - cfg.extD;
        const totalW = W + cfg.extW;
        info.W = totalW; info.D = D;
        info.isStructure = (x, z) =>
            (x >= 0 && x < W && z >= 0 && z < D) ||
            (x >= W && x < totalW && z >= zE && z < zE + cfg.extD);
        info.isWall = (x, z) => {
            if (!info.isStructure(x, z)) return false;
            return neighborOutside(info, x, z);
        };
        info.ext = { x0: W, z0: zE, w: cfg.extW, d: cfg.extD };
        return info;
    }

    if (cfg.footprintType === 'E') {
        const W = cfg.width, D = cfg.depth;
        const pw = cfg.porchW, pd = cfg.porchD;
        const nx = Math.floor((W - pw) / 2);
        const totalD = pd + D; // porche z[0,pd), cuerpo z[pd, pd+D)
        info.W = W; info.D = totalD;
        const isMain = (x, z) => x >= 0 && x < W && z >= pd && z < pd + D;
        const isNotch = (x, z) => x >= nx && x < nx + pw && z >= 0 && z < pd;
        info.isStructure = (x, z) => isMain(x, z) || isNotch(x, z);
        const isNotchInterior = (x, z) => isNotch(x, z) && !(x === nx || x === nx + pw - 1);
        info.isWall = (x, z) => {
            if (!info.isStructure(x, z)) return false;
            if (isNotchInterior(x, z)) return false;
            if (isNotch(x, z) && z === 0) return false; // frente abierto del porche
            const n = neighbors(x, z);
            for (let i = 0; i < n.length; i++) {
                const nx2 = n[i][0], nz2 = n[i][1];
                if (!info.isStructure(nx2, nz2)) return true;
                if (isNotch(nx2, nz2) && !isNotch(x, z)) return true;
            }
            return false;
        };
        info.notch = { x: nx, z0: 0, w: pw, d: pd };
        return info;
    }

    // A, B, C: rectángulo completo
    const W = cfg.width, D = cfg.depth;
    info.W = W; info.D = D;
    info.isStructure = (x, z) => x >= 0 && x < W && z >= 0 && z < D;
    info.isWall = (x, z) => info.isStructure(x, z) &&
        (x === 0 || x === W - 1 || z === 0 || z === D - 1);
    return info;
}

function neighbors(x, z) {
    return [[x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1]];
}

function neighborOutside(info, x, z) {
    const n = neighbors(x, z);
    for (let i = 0; i < n.length; i++) {
        if (!info.isStructure(n[i][0], n[i][1])) return true;
    }
    return false;
}

// ---------- Altura del techo ----------
function roofHeightAt(cfg, fp, x, z) {
    const base = cfg.wallHeight + 1;
    const t = cfg.roofType;

    if (t === 'shed') {
        if (cfg.roofOrientation === 0) {
            const f = fp.D > 1 ? z / (fp.D - 1) : 0;
            return base + Math.round(f * cfg.shedRise);
        }
        const f = fp.W > 1 ? x / (fp.W - 1) : 0;
        return base + Math.round(f * cfg.shedRise);
    }

    const dim = cfg.roofOrientation === 0 ? fp.D : fp.W;
    let rise;
    if (t === 'high') rise = Math.ceil(dim / 2) + 2;
    else if (t === 'low') rise = Math.max(2, Math.ceil(dim / 2) - 1);
    else rise = Math.ceil(dim / 2);

    const c = (dim - 1) / 2;
    const d = cfg.roofOrientation === 0 ? Math.abs(z - c) : Math.abs(x - c);
    return base + Math.max(0, rise - Math.ceil(d));
}

function isGableCol(cfg, fp, x, z) {
    const W = fp.W, D = fp.D;
    const t = cfg.roofType;
    if (t === 'shed') {
        if (cfg.roofOrientation === 0) return x === 0 || x === W - 1 || z === D - 1;
        return z === 0 || z === D - 1 || x === W - 1;
    }
    if (cfg.roofOrientation === 0) {
        if (x === 0 || x === W - 1) return true;
        if (fp.ext && x >= fp.ext.x0) return z === fp.ext.z0 || z === fp.ext.z0 + fp.ext.d - 1;
        return false;
    }
    if (z === 0 || z === D - 1) return true;
    if (fp.ext && x >= fp.ext.x0) return z === fp.ext.z0 || z === fp.ext.z0 + fp.ext.d - 1;
    return false;
}

// ---------- Puerta ----------
function placeDoor(cfg, fp) {
    if (cfg.footprintType === 'E') {
        return { x: fp.notch.x + Math.floor(fp.notch.w / 2), z: fp.notch.d, face: 'front' };
    }
    const faces = { front: [], back: [], right: [], left: [] };
    for (let x = 0; x < fp.W; x++) {
        if (fp.isWall(x, 0)) faces.front.push([x, 0]);
        if (fp.isWall(x, fp.D - 1)) faces.back.push([x, fp.D - 1]);
    }
    for (let z = 0; z < fp.D; z++) {
        if (fp.isWall(0, z)) faces.left.push([0, z]);
        if (fp.isWall(fp.W - 1, z)) faces.right.push([fp.W - 1, z]);
    }
    const keys = ['front', 'back', 'right', 'left'];
    const list = faces[keys[cfg.doorWall]];
    if (!list || list.length < 3) return null;
    const n = list.length;
    let idx;
    if (cfg.doorOffset === 0) idx = Math.floor(n / 2);
    else if (cfg.doorOffset < 0) idx = Math.max(1, Math.floor(n / 4));
    else idx = Math.min(n - 2, Math.floor(3 * n / 4));
    idx = Math.max(1, Math.min(n - 2, idx));
    return { x: list[idx][0], z: list[idx][1], face: keys[cfg.doorWall] };
}

function carveDoor(set, cfg, fp, door, p) {
    const wallH = cfg.wallHeight;
    const x = door.x, z = door.z;
    set(x, 0, z, p.frame);        // umbral
    set(x, 1, z, BLOCK.AIR);      // hueco de la puerta
    set(x, 2, z, BLOCK.AIR);
    if (wallH >= 3) set(x, 3, z, p.frame); // dintel
    const along = (door.face === 'front' || door.face === 'back') ? [1, 0] : [0, 1];
    for (let yy = 1; yy <= 2; yy++) {
        set(x + along[0], yy, z + along[1], p.frame);
        set(x - along[0], yy, z - along[1], p.frame);
    }
}

// ---------- Ventanas ----------
function placeWindows(set, cfg, fp, door, p) {
    const windowY = Math.floor(cfg.wallHeight / 2) + 1;
    const byFace = { front: [], back: [], left: [], right: [] };
    for (let x = 0; x < fp.W; x++) {
        if (fp.isWall(x, 0)) byFace.front.push([x, 0]);
        if (fp.isWall(x, fp.D - 1)) byFace.back.push([x, fp.D - 1]);
    }
    for (let z = 0; z < fp.D; z++) {
        if (fp.isWall(0, z)) byFace.left.push([0, z]);
        if (fp.isWall(fp.W - 1, z)) byFace.right.push([fp.W - 1, z]);
    }

    const candidates = [];
    for (const face of Object.keys(byFace)) {
        const list = byFace[face];
        for (let i = 0; i < list.length; i++) {
            if (i === 0 || i === list.length - 1) continue; // esquinas
            const x = list[i][0], z = list[i][1];
            if (x === door.x && z === door.z) continue;
            if (Math.abs(x - door.x) <= 1 && Math.abs(z - door.z) <= 1) continue;
            if (fp.notch && z === 0 && x >= fp.notch.x && x < fp.notch.x + fp.notch.w) continue;
            candidates.push({ x, z, face });
        }
    }

    const rnd = mulberry32((cfg.seed ^ 0xC0FFEE) >>> 0);
    for (let i = candidates.length - 1; i > 0; i--) {
        const j = Math.floor(rnd() * (i + 1));
        const tmp = candidates[i]; candidates[i] = candidates[j]; candidates[j] = tmp;
    }

    const placed = [];
    const used = { front: [], back: [], left: [], right: [] };
    const faceOrder = ['front', 'back', 'left', 'right'];
    const target = cfg.windowCount;
    let fi = 0;
    let attempts = 0;
    while (placed.length < target && attempts < candidates.length * 10 + 20) {
        attempts++;
        const face = faceOrder[fi % 4]; fi++;
        let chosen = -1;
        for (let i = 0; i < candidates.length; i++) {
            const c = candidates[i];
            if (c.face !== face) continue;
            let ok = true;
            for (let k = 0; k < used[face].length; k++) {
                const u = used[face][k];
                if (Math.abs(c.x - u.x) + Math.abs(c.z - u.z) < 2) { ok = false; break; }
            }
            if (ok) { chosen = i; break; }
        }
        if (chosen < 0) continue;
        const c = candidates[chosen];
        candidates.splice(chosen, 1);
        placed.push(c);
        used[face].push(c);

        set(c.x, windowY, c.z, BLOCK.GLASS);
        const along = (face === 'front' || face === 'back') ? [1, 0] : [0, 1];
        set(c.x + along[0], windowY, c.z + along[1], p.frame);
        set(c.x - along[0], windowY, c.z - along[1], p.frame);
        set(c.x, windowY - 1, c.z, p.frame);
        set(c.x, windowY + 1, c.z, p.frame);
    }
    return placed;
}

// ---------- Chimenea ----------
function placeChimney(set, cfg, fp, door, chimneyTop, p) {
    const W = fp.W, D = fp.D;
    const rnd = mulberry32((cfg.seed ^ 0x51AB) >>> 0);
    let cx = 1 + Math.floor(rnd() * Math.max(1, W - 2));
    let cz = 1 + Math.floor(rnd() * Math.max(1, D - 2));
    if (rnd() < 0.5) cx = 1 + Math.floor(rnd() * Math.max(1, Math.floor(W * 0.3)));
    else cx = W - 2 - Math.floor(rnd() * Math.max(1, Math.floor(W * 0.3)));

    const ok = (x, z) => fp.isStructure(x, z) && !fp.isWall(x, z) &&
        !(x === door.x && z === door.z) &&
        !(Math.abs(x - door.x) <= 1 && Math.abs(z - door.z) <= 1);

    let pos = null;
    if (ok(cx, cz)) {
        pos = { x: cx, z: cz };
    } else {
        outer:
        for (let r = 1; r < Math.max(W, D); r++) {
            for (let dx = -r; dx <= r; dx++) {
                for (let dz = -r; dz <= r; dz++) {
                    if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
                    const nx = cx + dx, nz = cz + dz;
                    if (nx < 1 || nz < 1 || nx >= W - 1 || nz >= D - 1) continue;
                    if (ok(nx, nz)) { pos = { x: nx, z: nz }; break outer; }
                }
            }
        }
    }
    if (!pos) return null;
    for (let y = 1; y <= chimneyTop; y++) set(pos.x, y, pos.z, p.chimney);
    return pos;
}

// ---------- Construcción del modelo 3D ----------
export function createHouseModel(cfg) {
    const fp = buildFootprint(cfg);
    const W = fp.W, D = fp.D;
    const wallH = cfg.wallHeight;
    const p = PALETTES[cfg.palette % PALETTES.length];

    const hRoof = (x, z) => roofHeightAt(cfg, fp, x, z);

    let peak = wallH + 1;
    for (let x = 0; x < W; x++) {
        for (let z = 0; z < D; z++) {
            if (fp.isStructure(x, z)) {
                const h = hRoof(x, z);
                if (h > peak) peak = h;
            }
        }
    }

    let chimneyTop = 0;
    if (cfg.chimney) chimneyTop = peak + cfg.chimneyHeight;
    const H = (cfg.chimney ? chimneyTop : peak) + 1;

    const model = new Uint8Array(W * D * H);
    const set = (x, y, z, b) => {
        if (x >= 0 && x < W && y >= 0 && y < H && z >= 0 && z < D) model[(y * D + z) * W + x] = b;
    };

    // piso
    for (let x = 0; x < W; x++) {
        for (let z = 0; z < D; z++) {
            if (!fp.isStructure(x, z)) continue;
            set(x, 0, z, fp.isWall(x, z) ? p.frame : p.floor);
        }
    }

    // muros
    for (let x = 0; x < W; x++) {
        for (let z = 0; z < D; z++) {
            if (!fp.isWall(x, z)) continue;
            for (let y = 1; y <= wallH; y++) set(x, y, z, y === wallH ? p.wall2 : p.wall);
        }
    }

    // puerta (exactamente una)
    const door = placeDoor(cfg, fp);
    if (door) carveDoor(set, cfg, fp, door, p);

    // ventanas
    const windows = door ? placeWindows(set, cfg, fp, door, p) : [];

    // techo
    for (let x = 0; x < W; x++) {
        for (let z = 0; z < D; z++) {
            if (!fp.isStructure(x, z)) continue;
            const h = hRoof(x, z);
            const mat = isGableCol(cfg, fp, x, z) ? p.wall : p.roof;
            for (let y = wallH + 1; y <= h; y++) set(x, y, z, mat);
        }
    }
    // cumbrera (remate superior del pico)
    for (let x = 0; x < W; x++) {
        for (let z = 0; z < D; z++) {
            if (fp.isStructure(x, z) && hRoof(x, z) === peak) set(x, peak, z, p.roof2);
        }
    }

    // chimenea (opcional)
    let chimney = null;
    if (cfg.chimney) chimney = placeChimney(set, cfg, fp, door, chimneyTop, p);

    return { model, W, D, H, door, windows, chimney, cfg, fp };
}

// ---------- Validación ----------
export function validateHouseModel(cfg, result) {
    if (!result.door) return false;
    if (!result.fp.isWall(result.door.x, result.door.z)) return false;
    if (result.windows.length < 2) return false;
    if (cfg.chimney) {
        if (!result.chimney) return false;
        if (!result.fp.isStructure(result.chimney.x, result.chimney.z)) return false;
    }
    // ningún bloque completamente aislado (evita bloques flotantes accidentales)
    const { model, W, D, H } = result;
    const at = (x, y, z) =>
        (x >= 0 && x < W && y >= 0 && y < H && z >= 0 && z < D)
            ? model[(y * D + z) * W + x] : BLOCK.AIR;
    const nbs = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
    for (let x = 0; x < W; x++) {
        for (let y = 0; y < H; y++) {
            for (let z = 0; z < D; z++) {
                if (at(x, y, z) === BLOCK.AIR) continue;
                let has = false;
                for (let i = 0; i < nbs.length; i++) {
                    if (at(x + nbs[i][0], y + nbs[i][1], z + nbs[i][2]) !== BLOCK.AIR) { has = true; break; }
                }
                if (!has) return false;
            }
        }
    }
    return true;
}

// ---------- Estampado en el mundo ----------
function ensureChunks(world, x0, z0, x1, z1) {
    for (let cx = Math.floor(x0 / CHUNK_SIZE); cx <= Math.floor(x1 / CHUNK_SIZE); cx++) {
        for (let cz = Math.floor(z0 / CHUNK_SIZE); cz <= Math.floor(z1 / CHUNK_SIZE); cz++) {
            world.genChunk(cx, cz);
        }
    }
}

function buildHouse(world, position, result) {
    const cfg = result.cfg;
    const { model, W, D, H, door, fp } = result;
    const px = Math.floor(position.x);
    const pz = Math.floor(position.z);
    const ox = px - Math.floor(W / 2);
    const oz = pz - Math.floor(D / 2);

    for (let dx = -2; dx < W + 2; dx += 3) {
        for (let dz = -2; dz < D + 2; dz += 3) {
            if (getBiome(ox + dx, oz + dz) === 2) return null;
        }
    }

    const baseY = Math.max(WATER_LEVEL + 1, getSurfaceHeight(px, pz));

    // plataforma aplanada alrededor de la casa (nivel baseY) para que ningun
    // elemento del mapa (colinas, arboles, agua) toque la casa
    const flatR = Math.ceil(Math.max(W, D) / 2) + 3;
    ensureChunks(world, px - flatR, pz - flatR, px + flatR, pz + flatR);
    world.flattenTerrain(px, pz, flatR, baseY);
    world.clearTreesAround(px, pz, flatR + 2);

    // limpiar el volumen de la casa
    for (let x = 0; x < W; x++) {
        for (let z = 0; z < D; z++) {
            if (!fp.isStructure(x, z)) continue;
            for (let y = baseY; y < baseY + H; y++) {
                if (world.getBlock(ox + x, y, oz + z) !== BLOCK.AIR) {
                    world.setBlock(ox + x, y, oz + z, BLOCK.AIR);
                }
            }
        }
    }

    // limpiar borde de 1 bloque alrededor de la casa (evita que terreno
    // bloquee el renderizado de caras exteriores de muros)
    for (let x = -1; x <= W; x++) {
        for (let z = -1; z <= D; z++) {
            if (x >= 0 && x < W && z >= 0 && z < D) continue;
            for (let y = baseY; y < baseY + H; y++) {
                if (world.getBlock(ox + x, y, oz + z) !== BLOCK.AIR) world.setBlock(ox + x, y, oz + z, BLOCK.AIR);
            }
        }
    }

    // rellenar huecos bajo el piso (evita casas flotando en pendientes)
    for (let x = 0; x < W; x++) {
        for (let z = 0; z < D; z++) {
            if (!fp.isStructure(x, z)) continue;
            let gy = baseY;
            while (gy > 1 && (world.getBlock(ox + x, gy, oz + z) === BLOCK.AIR ||
                              world.getBlock(ox + x, gy, oz + z) === BLOCK.WATER)) gy--;
            for (let y = gy + 1; y < baseY; y++) world.setBlock(ox + x, y, oz + z, BLOCK.COBBLESTONE);
        }
    }

    // estampar el modelo
    for (let y = 0; y < H; y++) {
        for (let z = 0; z < D; z++) {
            for (let x = 0; x < W; x++) {
                const b = model[(y * D + z) * W + x];
                if (b !== BLOCK.AIR) world.setBlock(ox + x, baseY + y, oz + z, b);
            }
        }
    }

    return {
        cfg, W, D, H, ox, oz, baseY,
        door,
        doorWorld: door ? { x: ox + door.x, z: oz + door.z } : { x: px, z: pz },
        centerBlock: { x: px, z: pz }
    };
}

// ---------- API pública ----------
let _lastSignature = null;

function signatureOf(result) {
    const c = result.cfg;
    return [c.footprintType, c.width, c.depth, c.wallHeight, c.roofType, c.roofOrientation,
            c.doorWall, c.doorOffset, c.windowCount, c.chimney ? 1 : 0, c.palette].join('|');
}

export function generateHouse(world, position, seed) {
    let base = (seed >>> 0);
    for (let attempt = 0; attempt < 10; attempt++) {
        const cfg = generateHouseConfig(base);
        const result = createHouseModel(cfg);
        if (!validateHouseModel(cfg, result)) { base = (base + 1) >>> 0; continue; }
        const sig = signatureOf(result);
        if (_lastSignature && sig === _lastSignature) { base = (base + 1) >>> 0; continue; }
        _lastSignature = sig;
        return buildHouse(world, position, result);
    }
    return null;
}
