// ==================== CONSTANTS ====================
import { BLOCK, BLOCK_DATA, WATER_LEVEL, BLOCK_SIZE } from './blocks.js';
import { treeMeta, buildChunkDecor, patchGrove } from './nature.js';
import { buildTextureAtlas, getUV, getAtlasTexture } from './textures.js';
import { generatePlantMesh } from './plants.js';

export const CHUNK_SIZE = 16;
export const CHUNK_HEIGHT = 48;

// ==================== NOISE ====================
export function hash(x, y) {
    let h = x * 374761393 + y * 668265263;
    h = (h ^ (h >> 13)) * 1274126177;
    return h ^ (h >> 16);
}

function smoothNoise(x, z) {
    const xi = Math.floor(x), zi = Math.floor(z), fx = x - xi, fz = z - zi;
    const sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz);
    const v00 = (hash(xi, zi) & 0xff) / 255, v10 = (hash(xi + 1, zi) & 0xff) / 255;
    const v01 = (hash(xi, zi + 1) & 0xff) / 255, v11 = (hash(xi + 1, zi + 1) & 0xff) / 255;
    const v0 = v00 + (v10 - v00) * sx, v1 = v01 + (v11 - v01) * sx;
    return v0 + (v1 - v0) * sz;
}

function octaveNoise(x, z, oct, pers) {
    oct = oct || 3; pers = pers || 0.5;
    let t = 0, f = 1, a = 1, m = 0;
    for (let i = 0; i < oct; i++) {
        t += smoothNoise(x * f, z * f) * a;
        m += a; a *= pers; f *= 2;
    }
    return t / m;
}

// ==================== BIOMAS ====================
// 0=llanura, 1=desierto, 2=oceano, 3=montaña_rocosa, 4=nieve, 5=bosque, 6=lago/rio

const OCEAN_DIST = 420;
const COAST_DIST = 360;

function dist2d(x, z) { return Math.sqrt(x * x + z * z); }

function moistureMap(wx, wz) {
    let m = octaveNoise(wx * 0.004 + 500, wz * 0.004 + 500, 4, 0.5);
    m += (smoothNoise(wx * 0.015 + 300, wz * 0.015 + 300) - 0.5) * 0.3;
    return Math.max(0, Math.min(1, m));
}

function tempMap(wx, wz) {
    let t = octaveNoise(wx * 0.003 + 1000, wz * 0.003 + 1000, 3, 0.5);
    const elevFactor = octaveNoise(wx * 0.007, wz * 0.007, 3, 0.5);
    t -= elevFactor * 0.15;
    return Math.max(0, Math.min(1, t));
}

function mountainMask(wx, wz) {
    const m1 = octaveNoise(wx * 0.006 + 200, wz * 0.006 + 200, 4, 0.55);
    const ridge = Math.abs(smoothNoise(wx * 0.012 + 400, wz * 0.012 + 400) - 0.5) * 2;
    return Math.max(0, Math.min(1, m1 * 0.7 + ridge * 0.3));
}

function isWaterBiome(wx, wz, dist) {
    const lake1 = smoothNoise(wx * 0.012 + 700, wz * 0.012 + 700);
    const lake2 = smoothNoise(wx * 0.025 + 900, wz * 0.025 + 900);
    const lakeMask = (lake1 * 0.6 + lake2 * 0.4);
    if (lakeMask > 0.72 && dist < COAST_DIST - 30) return true;

    const r1 = smoothNoise(wx * 0.004 + 111, wz * 0.004 + 111);
    const r2 = smoothNoise(wx * 0.008 + 222, wz * 0.008 + 222);
    const r3 = smoothNoise(wx * 0.016 + 333, wz * 0.016 + 333);
    const riverPath = Math.sin(wx * 0.004 + r1 * 5 + r2 * 3) * 70 + r3 * 50;
    const distToRiver = Math.abs(wz - riverPath);
    const riverW = 2 + smoothNoise(wx * 0.02 + wz * 0.01, wz * 0.02 - wx * 0.01) * 3;
    if (distToRiver < riverW && dist > 30 && dist < COAST_DIST - 15) return true;

    const r4 = smoothNoise(wx * 0.005 + 555, wz * 0.005 + 555);
    const r5 = smoothNoise(wx * 0.01 + 666, wz * 0.01 + 666);
    const river2Path = Math.cos(wz * 0.005 + r4 * 4) * 80 + r5 * 40 + 60;
    const distToRiver2 = Math.abs(wx - river2Path);
    const river2W = 1.5 + smoothNoise(wx * 0.03 + wz * 0.03, wz * 0.03) * 2.5;
    if (distToRiver2 < river2W && dist > 30 && dist < COAST_DIST - 15) return true;

    return false;
}

export function getBiome(wx, wz) {
    const dist = dist2d(wx, wz);

    if (dist > OCEAN_DIST) {
        const island1 = smoothNoise(wx * 0.012 + 500, wz * 0.012 + 500);
        const island2 = octaveNoise(wx * 0.006 + 1200, wz * 0.006 + 1200, 2);
        if (island1 > 0.6 || island2 > 0.68) return 0;
        return 2;
    }

    if (dist > COAST_DIST) {
        const beachW = smoothNoise(wx * 0.025 + 600, wz * 0.025 + 600);
        const fade = (dist - COAST_DIST) / (OCEAN_DIST - COAST_DIST);
        if (fade > 0.4 + beachW * 0.25) {
            const island1 = smoothNoise(wx * 0.012 + 500, wz * 0.012 + 500);
            if (island1 > 0.6) return 0;
            return 2;
        }
    }

    if (isWaterBiome(wx, wz, dist)) return 6;

    const moisture = moistureMap(wx, wz);
    const temp = tempMap(wx, wz);
    const mtns = mountainMask(wx, wz);

    if (mtns > 0.6) {
        return temp < 0.38 ? 4 : 3;
    }

    if (temp < 0.3 && moisture > 0.45) return 4;

    if (moisture > 0.55 && temp > 0.4) return 5;
    if (moisture > 0.48 && temp > 0.45) return 5;

    if (moisture < 0.38 && temp > 0.55) return 1;
    if (moisture < 0.32 && temp > 0.5) return 1;

    if (temp < 0.35) return 0;
    return 0;
}

function riverCarve(wx, wz, dist, baseH) {
    if (dist < 30 || dist > COAST_DIST - 15) return baseH;

    const r1 = smoothNoise(wx * 0.004 + 111, wz * 0.004 + 111);
    const r2 = smoothNoise(wx * 0.008 + 222, wz * 0.008 + 222);
    const r3 = smoothNoise(wx * 0.016 + 333, wz * 0.016 + 333);
    const riverPath = Math.sin(wx * 0.004 + r1 * 5 + r2 * 3) * 70 + r3 * 50;
    const distToRiver = Math.abs(wz - riverPath);
    const riverW = 3 + smoothNoise(wx * 0.02 + wz * 0.01, wz * 0.02 - wx * 0.01) * 4;
    if (distToRiver < riverW) {
        const t = distToRiver / riverW;
        const smoothT = t * t * (3 - 2 * t);
        const depthNoise = smoothNoise(wx * 0.03 + 800, wz * 0.03 + 800) * 2;
        const carved = WATER_LEVEL - 4 - depthNoise + smoothT * 5;
        if (carved < baseH) baseH = carved;
    }

    const r4 = smoothNoise(wx * 0.005 + 555, wz * 0.005 + 555);
    const r5 = smoothNoise(wx * 0.01 + 666, wz * 0.01 + 666);
    const river2Path = Math.cos(wz * 0.005 + r4 * 4) * 80 + r5 * 40 + 60;
    const distToRiver2 = Math.abs(wx - river2Path);
    const river2W = 2 + smoothNoise(wx * 0.03 + wz * 0.03, wz * 0.03) * 3;
    if (distToRiver2 < river2W) {
        const t = distToRiver2 / river2W;
        const smoothT = t * t * (3 - 2 * t);
        const depthNoise = smoothNoise(wx * 0.03 + 900, wz * 0.03 + 900) * 1.5;
        const carved = WATER_LEVEL - 3 - depthNoise + smoothT * 4;
        if (carved < baseH) baseH = carved;
    }

    return baseH;
}

export function getSurfaceHeight(wx, wz) {
    const biome = getBiome(wx, wz);
    const dist = dist2d(wx, wz);

    const continent = octaveNoise(wx * 0.004 + 2000, wz * 0.004 + 2000, 4, 0.5);
    let baseH = 15 + continent * 7;

    const detail1 = smoothNoise(wx * 0.04, wz * 0.04);
    const detail2 = octaveNoise(wx * 0.08, wz * 0.08, 2);
    const detail3 = smoothNoise(wx * 0.15, wz * 0.15);

    switch (biome) {
        case 0: {
            const hills = octaveNoise(wx * 0.01, wz * 0.01, 3, 0.5) * 8;
            const micro = (detail1 - 0.5) * 2;
            baseH += hills + micro;
            break;
        }
        case 1: {
            const dune = octaveNoise(wx * 0.018, wz * 0.014, 3, 0.55) * 12;
            const ridge = Math.abs(Math.sin(wx * 0.05 + smoothNoise(wx * 0.025, wz * 0.025) * 4)) * 5;
            baseH += dune + ridge - 1;
            break;
        }
        case 3: {
            const peak = octaveNoise(wx * 0.007, wz * 0.007, 5, 0.55);
            const ridge = Math.abs(Math.sin(wx * 0.025 + smoothNoise(wx * 0.005, wz * 0.005) * 5)) * 18;
            const crag = (detail2 - 0.5) * 10;
            const vert = Math.abs(smoothNoise(wx * 0.04, wz * 0.04) - 0.5) * 14;
            baseH += peak * 35 + ridge + crag + vert + 8;
            break;
        }
        case 4: {
            const snowHill = octaveNoise(wx * 0.011, wz * 0.011, 4, 0.5) * 20;
            const snowDetail = (detail1 - 0.5) * 4;
            const glacier = smoothNoise(wx * 0.005 + 1500, wz * 0.005 + 1500) * 12;
            baseH += snowHill + snowDetail + glacier;
            break;
        }
        case 5: {
            const forestHill = octaveNoise(wx * 0.012, wz * 0.012, 3, 0.45) * 14;
            const ravine = Math.abs(smoothNoise(wx * 0.035 + 700, wz * 0.035 + 700) - 0.5) * 8;
            const micro = (detail1 - 0.5) * 3;
            baseH += forestHill + ravine + micro;
            break;
        }
        case 6: {
            const lake1 = smoothNoise(wx * 0.012 + 700, wz * 0.012 + 700);
            const lake2 = smoothNoise(wx * 0.025 + 900, wz * 0.025 + 900);
            const lm = lake1 * 0.6 + lake2 * 0.4;
            if (lm > 0.72) {
                const depth = (lm - 0.72) / 0.28;
                baseH = WATER_LEVEL - 3 - depth * 8;
            } else {
                baseH = WATER_LEVEL - 2 + detail1 * 2;
            }
            break;
        }
        case 2: {
            const oceanFloor = octaveNoise(wx * 0.008 + 3000, wz * 0.008 + 3000, 4, 0.5);
            const trench = Math.abs(Math.sin(wx * 0.004 + smoothNoise(wx * 0.002, wz * 0.002) * 4)) * 10;
            const reef = smoothNoise(wx * 0.05 + 888, wz * 0.05 + 888);
            baseH = WATER_LEVEL - 6 - oceanFloor * 10 - trench;
            if (reef > 0.75) baseH = WATER_LEVEL + 1;
            const shelf = Math.max(0, (dist - OCEAN_DIST) / 200);
            baseH += shelf * 4;
            break;
        }
    }

    if (biome !== 2 && biome !== 6) {
        const terr = smoothNoise(wx * 0.016, wz * 0.016);
        if (terr > 0.7) baseH = Math.round(baseH / 3) * 3;
    }

    if (biome !== 2 && biome !== 6) {
        baseH = riverCarve(wx, wz, dist, baseH);
    }

    if (biome !== 2 && biome !== 6) {
        const coastalDist = OCEAN_DIST - dist;
        if (coastalDist < 25 && coastalDist > 0) {
            const beachBlend = smoothNoise(wx * 0.08, wz * 0.08);
            const beachH = WATER_LEVEL - 1 + beachBlend * 3;
            if (beachH > baseH) baseH = beachH;
        }
    }

    return Math.max(2, Math.floor(baseH));
}

export function getBiomeBlock(biome, y, h, wx, wz) {
    if (y === 0) return BLOCK.BEDROCK;

    const stoneLayer = h - 6;
    const dirtLayer = h - 3;

    if (h < WATER_LEVEL && y >= h - 2) return BLOCK.SAND;

    function grassBlock() {
        const PASTO_DENSITY = [0.015, 0, 0, 0.01, 0, 0.025];
        const d = PASTO_DENSITY[biome] || 0.02;
        const v = (hash(wx, wz) & 0xff) / 255;
        return v < d ? BLOCK.GRASS_WITH_PASTO : BLOCK.GRASS;
    }

    switch (biome) {
        case 0:
            if (y <= stoneLayer) return BLOCK.STONE;
            if (y <= dirtLayer) return BLOCK.DIRT;
            if (y < h) return BLOCK.DIRT;
            return grassBlock();
        case 1:
            if (y <= stoneLayer) return BLOCK.STONE;
            if (y <= dirtLayer) return BLOCK.STONE;
            if (y < h) return BLOCK.SAND;
            return BLOCK.SAND;
        case 2:
            if (y <= stoneLayer) return BLOCK.STONE;
            if (y <= dirtLayer) return BLOCK.STONE;
            if (y < h) return BLOCK.SAND;
            return BLOCK.SAND;
        case 3:
            if (y <= stoneLayer) return BLOCK.STONE;
            if (y <= dirtLayer) return BLOCK.STONE;
            if (y < h - 1) return BLOCK.STONE;
            if (y < h) return BLOCK.DIRT;
            if (h > 30) return BLOCK.STONE;
            return grassBlock();
        case 4: {
            if (y <= stoneLayer) return BLOCK.STONE;
            if (y <= dirtLayer) return BLOCK.DIRT;
            if (y < h) return BLOCK.DIRT;
            const snowChance = smoothNoise(wx * 0.06 + 1500, wz * 0.06 + 1500);
            if (y === h && snowChance > 0.25) return BLOCK.SNOW;
            return grassBlock();
        }
        case 5:
            if (y <= stoneLayer) return BLOCK.STONE;
            if (y <= dirtLayer) return BLOCK.DIRT;
            if (y < h) return BLOCK.DIRT;
            return grassBlock();
        case 6: {
            if (y <= stoneLayer) return BLOCK.STONE;
            const depth = WATER_LEVEL - h;
            if (depth > 3) return BLOCK.GRAVEL;
            if (depth > 0) return BLOCK.SAND;
            if (y <= dirtLayer) return BLOCK.DIRT;
            if (y < h) return BLOCK.DIRT;
            return BLOCK.GRAVEL;
        }
        default:
            if (y <= stoneLayer) return BLOCK.STONE;
            if (y < h) return BLOCK.DIRT;
            return grassBlock();
    }
}

// ==================== FACE GEOMETRY ====================
export const FV = {
    top:    [[-.5, .5, .5],  [.5, .5, .5],  [.5, .5, -.5], [-.5, .5, -.5]],
    bottom: [[-.5, -.5, -.5],[.5, -.5, -.5],[.5, -.5, .5],  [-.5, -.5, .5]],
    right:  [[.5, -.5, -.5], [.5, .5, -.5], [.5, .5, .5],  [.5, -.5, .5]],
    left:   [[-.5, -.5, .5], [-.5, .5, .5], [-.5, .5, -.5], [-.5, -.5, -.5]],
    front:  [[.5, -.5, .5],  [.5, .5, .5],  [-.5, .5, .5],  [-.5, -.5, .5]],
    back:   [[-.5, -.5, -.5],[-.5, .5, -.5],[.5, .5, -.5],  [.5, -.5, -.5]]
};
const S = BLOCK_SIZE;
const FVS = {};
for (const k in FV) FVS[k] = FV[k].map(function(p) { return [p[0]*S, p[1]*S, p[2]*S]; });

export const FN = {
    top: [0, 1, 0], bottom: [0, -1, 0],
    right: [1, 0, 0], left: [-1, 0, 0],
    front: [0, 0, 1], back: [0, 0, -1]
};

export const FACE_KEYS = {
    top: 'top', bottom: 'bottom',
    right: 'side', left: 'side',
    front: 'side', back: 'side'
};

// ==================== CHUNK ====================
export class Chunk {
    constructor(cx, cz, world) {
        this.cx = cx;
        this.cz = cz;
        this.world = world;
        this.blocks = new Uint8Array(CHUNK_SIZE * CHUNK_HEIGHT * CHUNK_SIZE);
        this.mesh = null;
        this.waterMesh = null;
        this.needUpdate = true;
    }

    idx(x, y, z) { return (y * CHUNK_SIZE + z) * CHUNK_SIZE + x; }

    getBlock(x, y, z) {
        if (x >= 0 && x < CHUNK_SIZE && y >= 0 && y < CHUNK_HEIGHT && z >= 0 && z < CHUNK_SIZE)
            return this.blocks[this.idx(x, y, z)];
        return this.world.getBlock(this.cx * CHUNK_SIZE + x, y, this.cz * CHUNK_SIZE + z);
    }

    setBlock(x, y, z, t) {
        if (x >= 0 && x < CHUNK_SIZE && y >= 0 && y < CHUNK_HEIGHT && z >= 0 && z < CHUNK_SIZE) {
            this.blocks[this.idx(x, y, z)] = t;
            this.needUpdate = true;
        }
    }

    generate() {
        for (let x = 0; x < CHUNK_SIZE; x++) for (let z = 0; z < CHUNK_SIZE; z++) {
            const wx = this.cx * CHUNK_SIZE + x, wz = this.cz * CHUNK_SIZE + z;
            const h = getSurfaceHeight(wx, wz);
            const biome = getBiome(wx, wz);
            const override = this.world.flattenOverrides.get(`${wx},${wz}`);
            const effectiveH = override !== undefined ? Math.max(h, override) : h;

            for (let y = 0; y < CHUNK_HEIGHT; y++) {
                let t = BLOCK.AIR;
                if (y <= h) {
                    t = getBiomeBlock(biome, y, h, wx, wz);
                } else if (y <= effectiveH) {
                    t = BLOCK.DIRT;
                } else if (y <= WATER_LEVEL && effectiveH < WATER_LEVEL) {
                    t = BLOCK.WATER;
                }
                this.blocks[this.idx(x, y, z)] = t;
            }
        }

        for (let pi = 0; pi < 2; pi++) for (let pj = 0; pj < 2; pj++) {
            const px = this.cx * 2 + pi, pz = this.cz * 2 + pj;
            const spots = patchGrove(px, pz);
            for (const s of spots) {
                const wx = px * 8 + s.x, wz = pz * 8 + s.z;
                const h = getSurfaceHeight(wx, wz);
                const biome = getBiome(wx, wz);
                if (h < 20 || h > 50) continue;
                if (biome === 1 || biome === 2 || biome === 6) continue;
                this.world.pendingTrees.push({ cx: this.cx, cz: this.cz, wx, wz });
            }
        }
    }

    build() {
        if (!this.needUpdate) return;
        this.needUpdate = false;
        if (this.mesh) {
            this.mesh.geometry.dispose();
            this.mesh.material.dispose();
            this.world.scene.remove(this.mesh);
            this.mesh = null;
        }
        if (this.waterMesh) {
            this.waterMesh.geometry.dispose();
            this.waterMesh.material.dispose();
            this.world.scene.remove(this.waterMesh);
            this.waterMesh = null;
        }

        const CS = CHUNK_SIZE, CH = CHUNK_HEIGHT;
        const wcx = this.cx * CS, wcz = this.cz * CS;
        const blocks = this.blocks;
        const self = this;
        const pos = [], nrm = [], clr = [], uv = [], idx = [];
        const wpos = [], wnrm = [], wclr = [], wuv = [], widx = [];
        let soff = 0, woff = 0;

        const nbXp = this.world.getChunk(this.cx + 1, this.cz);
        const nbXm = this.world.getChunk(this.cx - 1, this.cz);
        const nbZp = this.world.getChunk(this.cx, this.cz + 1);
        const nbZm = this.world.getChunk(this.cx, this.cz - 1);
        const hasNbXp = !!nbXp, hasNbXm = !!nbXm, hasNbZp = !!nbZp, hasNbZm = !!nbZm;

        for (let x = 0; x < CS; x++)
            for (let y = 0; y < CH; y++)
                for (let z = 0; z < CS; z++) {
                    const t = blocks[this.idx(x, y, z)];
                    if (t === BLOCK.AIR) continue;
                    const d = BLOCK_DATA[t];
                    if (!d) continue;
                    // los bloques transparentes (agua y vidrio) van a la malla
                    // transparente para poder ver a traves de ellos (ventanas)
                    const isWater = d.transparent === true;
                    const tp = isWater ? wpos : pos;
                    const tn = isWater ? wnrm : nrm;
                    const tc = isWater ? wclr : clr;
                    const ti = isWater ? widx : idx;
                    const wxp = wcx + x, wzp = wcz + z;
                    const bh = (hash(wxp, wzp + y * 137) & 0xff) / 255;
                    const bh2 = (hash(wxp + 31, wzp * 7 + y * 3) & 0xff) / 255;
                    const bv = 0.88 + bh * 0.24;
                    const warm = 0.95 + bh2 * 0.10;
                    const cool = 1.07 - bh2 * 0.14;

                    const checks = [
                        { n: 'top', nx: x, ny: y + 1, nz: z, edge: false },
                        { n: 'bottom', nx: x, ny: y - 1, nz: z, edge: false },
                        { n: 'right', nx: x + 1, ny: y, nz: z, edge: x === CS - 1, nbOk: hasNbXp },
                        { n: 'left', nx: x - 1, ny: y, nz: z, edge: x === 0, nbOk: hasNbXm },
                        { n: 'front', nx: x, ny: y, nz: z + 1, edge: z === CS - 1, nbOk: hasNbZp },
                        { n: 'back', nx: x, ny: y, nz: z - 1, edge: z === 0, nbOk: hasNbZm }
                    ];
                    for (const c of checks) {
                        if (c.edge && !c.nbOk) continue;
                        let nb;
                        if (c.edge) {
                            const nc = c.n === 'right' ? nbXp : c.n === 'left' ? nbXm : c.n === 'front' ? nbZp : nbZm;
                            nb = nc.getBlock(c.nx < 0 ? CS - 1 : c.nx >= CS ? 0 : c.nx, c.ny, c.nz < 0 ? CS - 1 : c.nz >= CS ? 0 : c.nz);
                        } else {
                            nb = this.getBlock(c.nx, c.ny, c.nz);
                        }
                        if (isWater) {
                            if (nb === BLOCK.WATER) continue;
                            if (nb !== BLOCK.AIR) continue;
                        } else {
                            if (nb !== BLOCK.AIR && nb !== BLOCK.WATER) continue;
                        }
                        const fk = FACE_KEYS[c.n];
                        let ch = d[fk] || d.side;
                        if (d.bark && fk === 'side' && ((y >> 1) & 1)) ch = d.bark;
                        let r = ((ch >> 16) & 0xff) / 255, g = ((ch >> 8) & 0xff) / 255, b = (ch & 0xff) / 255;
                        r *= bv * warm; g *= bv; b *= bv * cool;
                        const isGrassSide = (t === BLOCK.GRASS || t === BLOCK.GRASS_WITH_PASTO) && fk === 'side';
                        const grassTopR = ((d.grassTop >> 16) & 0xff) / 255;
                        const grassTopG = ((d.grassTop >> 8) & 0xff) / 255;
                        const grassTopB = (d.grassTop & 0xff) / 255;
                        const v = FVS[c.n], nm = FN[c.n];
                        const o = isWater ? woff : soff;
                        const tp = isWater ? wpos : pos;
                        const tn = isWater ? wnrm : nrm;
                        const tc = isWater ? wclr : clr;
                        const ti = isWater ? widx : idx;
                        const tu = isWater ? wuv : uv;
                        const faceUV = getUV(t, fk);
                        const uvs = faceUV ? [
                            [faceUV.u0, faceUV.v0],
                            [faceUV.u0, faceUV.v1],
                            [faceUV.u1, faceUV.v1],
                            [faceUV.u1, faceUV.v0]
                        ] : [[0,0],[0,1],[1,1],[1,0]];
                        for (let pi = 0; pi < 4; pi++) {
                            const p = v[pi];
                            tp.push(x * S + p[0], y * S + p[1], z * S + p[2]);
                            tn.push(nm[0], nm[1], nm[2]);
                            tu.push(uvs[pi][0], uvs[pi][1]);
                            if (isGrassSide) {
                                const vy = p[1] / S;
                                const t2 = Math.max(0, Math.min(1, (vy + 0.5)));
                                const mix = t2 * t2;
                                tc.push(
                                    r + (grassTopR - r) * mix * bv * warm,
                                    g + (grassTopG - g) * mix * bv,
                                    b + (grassTopB - b) * mix * bv * cool
                                );
                            } else {
                                tc.push(r, g, b);
                            }
                        }
                        ti.push(o, o + 1, o + 2, o, o + 2, o + 3);
                        if (isWater) woff += 4; else soff += 4;
                    }
                }

        buildTextureAtlas();
        const atlasTex = getAtlasTexture();
        if (pos.length) {
            const geo = new THREE.BufferGeometry();
            geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
            geo.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
            geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
            geo.setIndex(idx);
            geo.computeBoundingSphere();
            this.mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: atlasTex }));
            this.mesh.position.set(this.cx * CS * S, 0, this.cz * CS * S);
            this.world.scene.add(this.mesh);
        }

        if (wpos.length) {
            const geo = new THREE.BufferGeometry();
            geo.setAttribute('position', new THREE.Float32BufferAttribute(wpos, 3));
            geo.setAttribute('normal', new THREE.Float32BufferAttribute(wnrm, 3));
            geo.setAttribute('uv', new THREE.Float32BufferAttribute(wuv, 2));
            geo.setIndex(widx);
            geo.computeBoundingSphere();
            this.waterMesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({
                map: atlasTex, transparent: true, opacity: 0.6, side: THREE.DoubleSide
            }));
            this.waterMesh.position.set(this.cx * CS * S, 0, this.cz * CS * S);
            this.world.scene.add(this.waterMesh);
        }

        // ——— plants ———
        if (this.plantMesh) {
            this.plantMesh.geometry.dispose();
            this.plantMesh.material.dispose();
            this.world.scene.remove(this.plantMesh);
            this.plantMesh = null;
        }
        this.plantMesh = generatePlantMesh(this, this.cx, this.cz);
        if (this.plantMesh) {
            this.plantMesh.position.set(this.cx * CS * S, 0, this.cz * CS * S);
            this.plantMesh.userData.isPlantMesh = true;
            this.world.scene.add(this.plantMesh);
        }
    }

    remove() {
        if (this.mesh) {
            this.mesh.geometry.dispose();
            this.mesh.material.dispose();
            this.world.scene.remove(this.mesh);
            this.mesh = null;
        }
        if (this.waterMesh) {
            this.waterMesh.geometry.dispose();
            this.waterMesh.material.dispose();
            this.world.scene.remove(this.waterMesh);
            this.waterMesh = null;
        }
        if (this.plantMesh) {
            this.plantMesh.geometry.dispose();
            this.plantMesh.material.dispose();
            this.world.scene.remove(this.plantMesh);
            this.plantMesh = null;
        }
    }
}

// ==================== WORLD ====================
export class World {
    constructor(scene) {
        this.scene = scene;
        this.chunks = new Map();
        this.loadDistance = 5;
        this.pendingTrees = [];
        this.decors = new Map();
        this.pinned = new Set();
        this.flattenOverrides = new Map();
    }

    ck(cx, cz) { return cx + ',' + cz; }
    getChunk(cx, cz) { return this.chunks.get(this.ck(cx, cz)); }

    pinChunk(cx, cz) { this.pinned.add(this.ck(cx, cz)); }

    ensureChunks(x0, z0, x1, z1) {
        for (let cx = Math.floor(x0 / CHUNK_SIZE); cx <= Math.floor(x1 / CHUNK_SIZE); cx++) {
            for (let cz = Math.floor(z0 / CHUNK_SIZE); cz <= Math.floor(z1 / CHUNK_SIZE); cz++) {
                this.genChunk(cx, cz);
            }
        }
    }

    flattenTerrain(cx, cz, r, baseY) {
        if (r < 1) r = 1;
        if (baseY < 1) baseY = 1;
        for (let bx = cx - r; bx <= cx + r; bx++) {
            for (let bz = cz - r; bz <= cz + r; bz++) {
                for (let y = CHUNK_HEIGHT - 1; y > baseY; y--) {
                    const b = this.getBlock(bx, y, bz);
                    if (b !== BLOCK.AIR && b !== BLOCK.WATER) this.setBlock(bx, y, bz, BLOCK.AIR);
                }
                const top = this.getBlock(bx, baseY, bz);
                if (top === BLOCK.AIR || top === BLOCK.WATER) {
                    for (let y = baseY; y >= 1; y--) {
                        const bb = this.getBlock(bx, y, bz);
                        if (bb === BLOCK.AIR || bb === BLOCK.WATER) this.setBlock(bx, y, bz, BLOCK.DIRT);
                        else break;
                    }
                }
                const cur = this.getBlock(bx, baseY, bz);
                if (cur !== BLOCK.BEDROCK && cur !== BLOCK.GRASS && cur !== BLOCK.GRASS_WITH_PASTO) this.setBlock(bx, baseY, bz, BLOCK.GRASS);
                this.flattenOverrides.set(`${bx},${bz}`, baseY);
            }
        }
    }

    getBlock(x, y, z) {
        if (y < 0 || y >= CHUNK_HEIGHT) return BLOCK.AIR;
        const cx = Math.floor(x / CHUNK_SIZE), cz = Math.floor(z / CHUNK_SIZE);
        const bx = ((x % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
        const bz = ((z % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
        const c = this.getChunk(cx, cz);
        return c ? c.getBlock(bx, y, bz) : BLOCK.AIR;
    }

    setBlock(x, y, z, t) {
        if (y < 0 || y >= CHUNK_HEIGHT) return;
        const cx = Math.floor(x / CHUNK_SIZE), cz = Math.floor(z / CHUNK_SIZE);
        const bx = ((x % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
        const bz = ((z % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
        const c = this.getChunk(cx, cz);
        if (!c) return;
        c.setBlock(bx, y, bz, t);
        if (bx === 0) this.markUpdate(cx - 1, cz);
        if (bx === CHUNK_SIZE - 1) this.markUpdate(cx + 1, cz);
        if (bz === 0) this.markUpdate(cx, cz - 1);
        if (bz === CHUNK_SIZE - 1) this.markUpdate(cx, cz + 1);
    }

    markUpdate(cx, cz) {
        const c = this.getChunk(cx, cz);
        if (c) c.needUpdate = true;
    }

    chunksReady(wx, wz) {
        const R = 3;
        const cx0 = Math.floor((wx - R) / CHUNK_SIZE), cx1 = Math.floor((wx + R + 1) / CHUNK_SIZE);
        const cz0 = Math.floor((wz - R) / CHUNK_SIZE), cz1 = Math.floor((wz + R + 1) / CHUNK_SIZE);
        for (let cx = cx0; cx <= cx1; cx++)
            for (let cz = cz0; cz <= cz1; cz++)
                if (!this.getChunk(cx, cz)) return false;
        return true;
    }

    placeTrunkBlocks(wx, wz, base, meta) {
        for (let dy = 1; dy <= meta.trunkH; dy++)
            this.setBlock(wx, base + dy, wz, meta.woodBlock);
    }

    placeLeafBlocks(wx, wz, base, meta, hh) {
        const leafBlock = this.pickLeafBlock(meta, hh);
        const cr = Math.max(2, Math.round(meta.trunkH * 0.5));
        const canopyBase = base + Math.round(meta.trunkH * 0.6);
        const canopyTop = base + meta.trunkH + Math.round(cr * 0.5);
        const rnd = this.treeRnd(hh);

        for (let dy = 0; dy <= canopyTop - canopyBase; dy++) {
            const y = canopyBase + dy;
            const layerR = cr * (1 - Math.abs(dy - (canopyTop - canopyBase) * 0.4) / ((canopyTop - canopyBase) * 0.8));
            const r = Math.max(1, Math.round(layerR));
            for (let dx = -r; dx <= r; dx++) {
                for (let dz = -r; dz <= r; dz++) {
                    const dist = Math.sqrt(dx * dx + dz * dz);
                    if (dist > r + 0.3) continue;
                    if (rnd() < 0.15) continue;
                    const bx = wx + dx, bz = wz + dz;
                    if (this.getBlock(bx, y, bz) === BLOCK.AIR) {
                        this.setBlock(bx, y, bz, leafBlock);
                    }
                }
            }
        }

        const nBr = 2 + Math.floor(rnd() * 3);
        for (let i = 0; i < nBr; i++) {
            const ang = rnd() * Math.PI * 2;
            const brH = base + meta.trunkH * (0.4 + rnd() * 0.4);
            const brLen = 1 + Math.floor(rnd() * 2);
            for (let j = 1; j <= brLen; j++) {
                const bx = wx + Math.round(Math.cos(ang) * j);
                const bz = wz + Math.round(Math.sin(ang) * j);
                if (this.getBlock(bx, Math.round(brH), bz) === BLOCK.AIR) {
                    this.setBlock(bx, Math.round(brH), bz, meta.woodBlock);
                }
            }
            const leafR = 1;
            const leafY = Math.round(brH);
            for (let dx = -leafR; dx <= leafR; dx++) {
                for (let dz = -leafR; dz <= leafR; dz++) {
                    const bx = wx + Math.round(Math.cos(ang) * brLen) + dx;
                    const bz = wz + Math.round(Math.sin(ang) * brLen) + dz;
                    if (Math.abs(dx) + Math.abs(dz) > leafR + 1) continue;
                    if (this.getBlock(bx, leafY, bz) === BLOCK.AIR) {
                        this.setBlock(bx, leafY, bz, leafBlock);
                    }
                }
            }
        }
    }

    pickLeafBlock(meta, hh) {
        const r = Math.abs(hh >> 8) % 7;
        if (meta.form === 'cone') return BLOCK.SPRUCE_LEAVES;
        if (meta.wood === 'light') return BLOCK.BIRCH_LEAVES;
        if (r === 0) return BLOCK.LEAVES_LIGHT;
        if (r === 1) return BLOCK.LEAVES_DARK;
        if (r === 2) return BLOCK.SPRUCE_LEAVES;
        if (r === 3) return BLOCK.BIRCH_LEAVES;
        if (r === 4) return BLOCK.LEAVES_YELLOW;
        if (r === 5) return BLOCK.LEAVES_RED;
        return BLOCK.OAK_LEAVES;
    }

    treeRnd(hh) {
        let s = hh >>> 0 || 1;
        return function() {
            s = (s + 0x6D2B79F5) | 0;
            let t = Math.imul(s ^ (s >>> 15), 1 | s);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    spawnTree(wx, wz, cx, cz) {
        const hh = hash(wx, wz);
        const base = getSurfaceHeight(wx, wz);
        const meta = treeMeta(hh);
        this.placeTrunkBlocks(wx, wz, base, meta);
        this.placeLeafBlocks(wx, wz, base, meta, hh);
    }

    placeTrees(pos) {
        const still = [];
        for (const t of this.pendingTrees) {
            if (!this.chunksReady(t.wx, t.wz)) { still.push(t); continue; }
            if (pos && Math.abs(t.wx + 0.5 - pos.x / BLOCK_SIZE) < 6.5 && Math.abs(t.wz + 0.5 - pos.z / BLOCK_SIZE) < 6.5) { still.push(t); continue; }
            this.spawnTree(t.wx, t.wz, t.cx, t.cz);
        }
        this.pendingTrees = still;
    }

    clearTreesAround(wx, wz, r) {
        this.pendingTrees = this.pendingTrees.filter(function(t) { return !(Math.abs(t.wx - wx) <= r && Math.abs(t.wz - wz) <= r); });
        const leafTypes = [BLOCK.OAK_LEAVES, BLOCK.LEAVES_LIGHT, BLOCK.LEAVES_DARK, BLOCK.SPRUCE_LEAVES, BLOCK.BIRCH_LEAVES, BLOCK.LEAVES_YELLOW, BLOCK.LEAVES_RED, BLOCK.LEAVES_PINK, BLOCK.LEAVES_ORANGE];
        for (let bx = Math.floor(wx) - r; bx <= Math.floor(wx) + r; bx++)
            for (let bz = Math.floor(wz) - r; bz <= Math.floor(wz) + r; bz++)
                for (let by = 1; by < CHUNK_HEIGHT - 2; by++) {
                    const b = this.getBlock(bx, by, bz);
                    if (b === BLOCK.OAK_LOG || b === BLOCK.OAK_LOG_DARK || leafTypes.includes(b))
                        this.setBlock(bx, by, bz, BLOCK.AIR);
                }
    }

    buildDecor(c) {
        // Sin decoración flotante - todo es bloques voxel
    }

    genChunk(cx, cz) {
        const k = this.ck(cx, cz);
        if (this.chunks.has(k)) return null;
        const c = new Chunk(cx, cz, this);
        c.generate();
        this.chunks.set(k, c);
        return c;
    }

    update(pos) {
        const pcx = Math.floor(pos.x / (BLOCK_SIZE * CHUNK_SIZE)), pcz = Math.floor(pos.z / (BLOCK_SIZE * CHUNK_SIZE));
        const dirty = new Set();
        const MAX_BUILDS_PER_FRAME = 4;
        let buildCount = 0;
        const toBuild = [];
        const fogChunks = Math.ceil(120 * BLOCK_SIZE / CHUNK_SIZE);

        for (let dx = -this.loadDistance; dx <= this.loadDistance; dx++)
            for (let dz = -this.loadDistance; dz <= this.loadDistance; dz++) {
                const cx = pcx + dx, cz = pcz + dz, k = this.ck(cx, cz);
                if (!this.chunks.has(k)) {
                    const c = this.genChunk(cx, cz);
                    if (c) {
                        if (dx * dx + dz * dz > fogChunks * fogChunks) continue;
                        toBuild.push({ chunk: c, dist: dx * dx + dz * dz });
                        const nb = [this.getChunk(cx - 1, cz), this.getChunk(cx + 1, cz),
                                    this.getChunk(cx, cz - 1), this.getChunk(cx, cz + 1)];
                        for (const n of nb) if (n) n.needUpdate = true;
                    }
                }
            }

        toBuild.sort(function(a, b) { return a.dist - b.dist; });
        for (const item of toBuild) {
            if (buildCount < MAX_BUILDS_PER_FRAME) {
                item.chunk.build();
                dirty.add(item.chunk);
                buildCount++;
            } else {
                item.chunk.needUpdate = true;
            }
        }

        const rem = [];
        for (const [k, c] of this.chunks) {
            const dx = c.cx - pcx, dz = c.cz - pcz;
            if (this.pinned.has(k)) continue;
            if (Math.abs(dx) > this.loadDistance + 1 || Math.abs(dz) > this.loadDistance + 1) {
                c.remove(); rem.push(k);
            }
        }
        for (const k of rem) {
            const c = this.chunks.get(k);
            this.pendingTrees = this.pendingTrees.filter(function(t) { return !(t.cx === c.cx && t.cz === c.cz); });
            this.chunks.delete(k);
            const dec = this.decors.get(k);
            if (dec) { this.scene.remove(dec); dec.geometry.dispose(); this.decors.delete(k); }
        }
        this.placeTrees(pos);

        let rebuildCount = 0;
        for (const c of this.chunks.values()) {
            if (c.needUpdate && rebuildCount < MAX_BUILDS_PER_FRAME) {
                c.build();
                dirty.add(c);
                rebuildCount++;
            }
        }
        for (const c of dirty) this.buildDecor(c);
    }

    raycast(origin, direction, maxDist) {
        const bx0 = origin.x / BLOCK_SIZE + 0.5, by0 = origin.y / BLOCK_SIZE + 0.5, bz0 = origin.z / BLOCK_SIZE + 0.5;
        let x = Math.floor(bx0), y = Math.floor(by0), z = Math.floor(bz0);
        const sx = direction.x > 0 ? 1 : -1, sy = direction.y > 0 ? 1 : -1, sz = direction.z > 0 ? 1 : -1;
        const tdx = direction.x !== 0 ? Math.abs(BLOCK_SIZE / direction.x) : Infinity;
        const tdy = direction.y !== 0 ? Math.abs(BLOCK_SIZE / direction.y) : Infinity;
        const tdz = direction.z !== 0 ? Math.abs(BLOCK_SIZE / direction.z) : Infinity;
        let tmx = direction.x > 0 ? (x + 1 - bx0) / direction.x * BLOCK_SIZE : direction.x < 0 ? (bx0 - x) / -direction.x * BLOCK_SIZE : Infinity;
        let tmy = direction.y > 0 ? (y + 1 - by0) / direction.y * BLOCK_SIZE : direction.y < 0 ? (by0 - y) / -direction.y * BLOCK_SIZE : Infinity;
        let tmz = direction.z > 0 ? (z + 1 - bz0) / direction.z * BLOCK_SIZE : direction.z < 0 ? (bz0 - z) / -direction.z * BLOCK_SIZE : Infinity;
        if (tmx <= 0) tmx = 1e-10;
        if (tmy <= 0) tmy = 1e-10;
        if (tmz <= 0) tmz = 1e-10;
        let ln = [0, 0, 0];
        for (let i = 0; i < maxDist * 3 / BLOCK_SIZE; i++) {
            const b = this.getBlock(x, y, z);
            if (b !== BLOCK.AIR && b !== BLOCK.WATER) return { x, y, z, block: b, normal: [-ln[0], -ln[1], -ln[2]] };
            if (tmx < tmy && tmx < tmz) {
                if (tmx > maxDist) return null;
                x += sx; tmx += tdx; ln = [sx, 0, 0];
            } else if (tmy < tmz) {
                if (tmy > maxDist) return null;
                y += sy; tmy += tdy; ln = [0, sy, 0];
            } else {
                if (tmz > maxDist) return null;
                z += sz; tmz += tdz; ln = [0, 0, sz];
            }
        }
        return null;
    }
}
