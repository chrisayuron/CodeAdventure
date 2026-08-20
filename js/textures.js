import { BLOCK } from './blocks.js';

const TEX_SIZE = 16;
const ATLAS_COLS = 16;
const ATLAS_ROWS = 16;
const ATLAS_W = TEX_SIZE * ATLAS_COLS;
const ATLAS_H = TEX_SIZE * ATLAS_ROWS;

let atlasCanvas = null;
let atlasTexture = null;
const uvMap = {};

function createCtx() {
    const c = document.createElement('canvas');
    c.width = TEX_SIZE;
    c.height = TEX_SIZE;
    return c.getContext('2d');
}

function noise(x, y, seed) {
    let h = x * 374761393 + y * 668265263 + seed * 1274126177;
    h = (h ^ (h >> 13)) * 1274126177;
    return ((h ^ (h >> 16)) >>> 0) / 4294967296;
}

function fillPixels(ctx, baseR, baseG, baseB, variance, seed) {
    const img = ctx.createImageData(TEX_SIZE, TEX_SIZE);
    const d = img.data;
    for (let y = 0; y < TEX_SIZE; y++) {
        for (let x = 0; x < TEX_SIZE; x++) {
            const n = (noise(x, y, seed) - 0.5) * variance;
            const i = (y * TEX_SIZE + x) * 4;
            d[i]     = Math.max(0, Math.min(255, Math.round(baseR + n)));
            d[i + 1] = Math.max(0, Math.min(255, Math.round(baseG + n)));
            d[i + 2] = Math.max(0, Math.min(255, Math.round(baseB + n)));
            d[i + 3] = 255;
        }
    }
    ctx.putImageData(img, 0, 0);
}

function drawGrassTop(ctx) {
    fillPixels(ctx, 90, 160, 50, 40, 1);
    const img = ctx.getImageData(0, 0, TEX_SIZE, TEX_SIZE);
    const d = img.data;
    for (let y = 0; y < TEX_SIZE; y++) {
        for (let x = 0; x < TEX_SIZE; x++) {
            const n1 = noise(x, y, 10);
            const n2 = noise(x * 3, y * 3, 20);
            const i = (y * TEX_SIZE + x) * 4;
            if (n1 > 0.65) {
                d[i] = Math.min(255, d[i] + 25);
                d[i + 1] = Math.min(255, d[i + 1] + 30);
                d[i + 2] = Math.min(255, d[i + 2] + 10);
            }
            if (n2 > 0.75) {
                d[i] = Math.max(0, d[i] - 15);
                d[i + 1] = Math.min(255, d[i + 1] + 15);
                d[i + 2] = Math.max(0, d[i + 2] - 10);
            }
        }
    }
    ctx.putImageData(img, 0, 0);
}

function drawGrassSide(ctx) {
    const img = ctx.createImageData(TEX_SIZE, TEX_SIZE);
    const d = img.data;
    for (let y = 0; y < TEX_SIZE; y++) {
        for (let x = 0; x < TEX_SIZE; x++) {
            const i = (y * TEX_SIZE + x) * 4;
            const n = noise(x, y, 30);
            const edgeNoise = noise(x, 0, 40);
            const edge = Math.floor(3 + edgeNoise * 3);
            if (y < edge) {
                const gn = noise(x, y, 50);
                d[i]     = Math.round(80 + gn * 30);
                d[i + 1] = Math.round(150 + gn * 30);
                d[i + 2] = Math.round(45 + gn * 15);
            } else {
                d[i]     = Math.round(134 + n * 24);
                d[i + 1] = Math.round(96 + n * 20);
                d[i + 2] = Math.round(67 + n * 16);
            }
            d[i + 3] = 255;
        }
    }
    ctx.putImageData(img, 0, 0);
}

function drawDirt(ctx) {
    fillPixels(ctx, 134, 96, 67, 30, 60);
    const img = ctx.getImageData(0, 0, TEX_SIZE, TEX_SIZE);
    const d = img.data;
    for (let y = 0; y < TEX_SIZE; y++) {
        for (let x = 0; x < TEX_SIZE; x++) {
            const n = noise(x * 2, y * 2, 65);
            if (n > 0.78) {
                const i = (y * TEX_SIZE + x) * 4;
                d[i] = Math.min(255, d[i] + 18);
                d[i + 1] = Math.min(255, d[i + 1] + 14);
                d[i + 2] = Math.min(255, d[i + 2] + 8);
            }
        }
    }
    ctx.putImageData(img, 0, 0);
}

function drawStone(ctx) {
    fillPixels(ctx, 128, 128, 128, 35, 70);
    const img = ctx.getImageData(0, 0, TEX_SIZE, TEX_SIZE);
    const d = img.data;
    for (let y = 0; y < TEX_SIZE; y++) {
        for (let x = 0; x < TEX_SIZE; x++) {
            const n1 = noise(x, y, 75);
            const n2 = noise(x * 2, y * 2, 80);
            const i = (y * TEX_SIZE + x) * 4;
            if (n1 > 0.7) {
                d[i] = Math.max(0, d[i] - 20);
                d[i + 1] = Math.max(0, d[i + 1] - 20);
                d[i + 2] = Math.max(0, d[i + 2] - 20);
            }
            if (n2 > 0.8) {
                d[i] = Math.min(255, d[i] + 15);
                d[i + 1] = Math.min(255, d[i + 1] + 15);
                d[i + 2] = Math.min(255, d[i + 2] + 15);
            }
        }
    }
    ctx.putImageData(img, 0, 0);
}

function drawSand(ctx) {
    fillPixels(ctx, 219, 198, 123, 25, 90);
    const img = ctx.getImageData(0, 0, TEX_SIZE, TEX_SIZE);
    const d = img.data;
    for (let y = 0; y < TEX_SIZE; y++) {
        for (let x = 0; x < TEX_SIZE; x++) {
            const n = noise(x * 3, y * 3, 95);
            if (n > 0.7) {
                const i = (y * TEX_SIZE + x) * 4;
                d[i] = Math.min(255, d[i] + 12);
                d[i + 1] = Math.min(255, d[i + 1] + 10);
                d[i + 2] = Math.min(255, d[i + 2] + 5);
            }
        }
    }
    ctx.putImageData(img, 0, 0);
}

function drawOakLogSide(ctx) {
    const img = ctx.createImageData(TEX_SIZE, TEX_SIZE);
    const d = img.data;
    for (let y = 0; y < TEX_SIZE; y++) {
        for (let x = 0; x < TEX_SIZE; x++) {
            const i = (y * TEX_SIZE + x) * 4;
            const bark = noise(x * 0.5, y * 4, 100);
            const stripe = Math.sin(y * 0.8 + noise(x, y, 105) * 2) * 0.5 + 0.5;
            const base = 0.5 + stripe * 0.3 + bark * 0.2;
            d[i]     = Math.round(107 * base + noise(x, y, 110) * 15);
            d[i + 1] = Math.round(74 * base + noise(x, y, 115) * 10);
            d[i + 2] = Math.round(42 * base + noise(x, y, 120) * 8);
            d[i + 3] = 255;
        }
    }
    ctx.putImageData(img, 0, 0);
}

function drawOakLogTop(ctx) {
    fillPixels(ctx, 156, 130, 82, 20, 125);
    const img = ctx.getImageData(0, 0, TEX_SIZE, TEX_SIZE);
    const d = img.data;
    const cx = TEX_SIZE / 2, cy = TEX_SIZE / 2;
    for (let y = 0; y < TEX_SIZE; y++) {
        for (let x = 0; x < TEX_SIZE; x++) {
            const dx = x - cx, dy = y - cy;
            const dist = Math.sqrt(dx * dx + dy * dy);
            const ring = Math.sin(dist * 1.5) * 0.5 + 0.5;
            const i = (y * TEX_SIZE + x) * 4;
            d[i]     = Math.round(d[i] * (0.6 + ring * 0.4));
            d[i + 1] = Math.round(d[i + 1] * (0.55 + ring * 0.35));
            d[i + 2] = Math.round(d[i + 2] * (0.5 + ring * 0.3));
        }
    }
    ctx.putImageData(img, 0, 0);
}

function drawLeaves(ctx, r, g, b, seed) {
    const img = ctx.createImageData(TEX_SIZE, TEX_SIZE);
    const d = img.data;
    for (let y = 0; y < TEX_SIZE; y++) {
        for (let x = 0; x < TEX_SIZE; x++) {
            const i = (y * TEX_SIZE + x) * 4;
            const n1 = noise(x, y, seed);
            const n2 = noise(x * 2, y * 2, seed + 1);
            if (n1 > 0.82 && n2 > 0.5) {
                d[i + 3] = 0;
            } else {
                const v = 0.7 + n1 * 0.3;
                d[i]     = Math.round(r * v);
                d[i + 1] = Math.round(g * v);
                d[i + 2] = Math.round(b * v);
                d[i + 3] = 255;
            }
        }
    }
    ctx.putImageData(img, 0, 0);
}

function drawCobblestone(ctx) {
    const img = ctx.createImageData(TEX_SIZE, TEX_SIZE);
    const d = img.data;
    for (let y = 0; y < TEX_SIZE; y++) {
        for (let x = 0; x < TEX_SIZE; x++) {
            const i = (y * TEX_SIZE + x) * 4;
            const sx = (x % 8), sy = (y % 8);
            const cx = 3.5, cy = 3.5;
            const dist = Math.sqrt((sx - cx) * (sx - cx) + (sy - cy) * (sy - cy));
            const roundness = Math.max(0, 1 - dist / 4.2);
            const isGrout = (x % 8 === 0) || (y % 8 === 0);
            const n = noise(x * 0.7, y * 0.7, 400);
            const highlight = roundness * 0.35;
            const stoneVar = noise(x * 0.3, y * 0.3, 405) * 0.2;
            if (isGrout) {
                d[i]     = Math.round(58 + n * 12);
                d[i + 1] = Math.round(55 + n * 12);
                d[i + 2] = Math.round(48 + n * 10);
            } else {
                d[i]     = Math.round(115 + n * 18 + highlight * 50 + stoneVar * 25);
                d[i + 1] = Math.round(112 + n * 18 + highlight * 45 + stoneVar * 25);
                d[i + 2] = Math.round(105 + n * 15 + highlight * 40 + stoneVar * 20);
            }
            d[i + 3] = 255;
        }
    }
    ctx.putImageData(img, 0, 0);
}

function drawWater(ctx) {
    const img = ctx.createImageData(TEX_SIZE, TEX_SIZE);
    const d = img.data;
    for (let y = 0; y < TEX_SIZE; y++) {
        for (let x = 0; x < TEX_SIZE; x++) {
            const i = (y * TEX_SIZE + x) * 4;
            const n1 = noise(x, y, 160);
            const n2 = noise(x * 2, y, 165);
            d[i]     = Math.round(40 + n1 * 20 + n2 * 10);
            d[i + 1] = Math.round(100 + n1 * 25 + n2 * 15);
            d[i + 2] = Math.round(190 + n1 * 15);
            d[i + 3] = 160;
        }
    }
    ctx.putImageData(img, 0, 0);
}

function drawBedrock(ctx) {
    fillPixels(ctx, 58, 58, 58, 40, 170);
    const img = ctx.getImageData(0, 0, TEX_SIZE, TEX_SIZE);
    const d = img.data;
    for (let y = 0; y < TEX_SIZE; y++) {
        for (let x = 0; x < TEX_SIZE; x++) {
            const n = noise(x * 2, y * 2, 175);
            if (n > 0.7) {
                const i = (y * TEX_SIZE + x) * 4;
                d[i] = Math.max(0, d[i] - 25);
                d[i + 1] = Math.max(0, d[i + 1] - 25);
                d[i + 2] = Math.max(0, d[i + 2] - 25);
            }
        }
    }
    ctx.putImageData(img, 0, 0);
}

function drawSnow(ctx) {
    fillPixels(ctx, 240, 240, 248, 15, 180);
    const img = ctx.getImageData(0, 0, TEX_SIZE, TEX_SIZE);
    const d = img.data;
    for (let y = 0; y < TEX_SIZE; y++) {
        for (let x = 0; x < TEX_SIZE; x++) {
            const n = noise(x * 3, y * 3, 185);
            if (n > 0.75) {
                const i = (y * TEX_SIZE + x) * 4;
                d[i] = Math.min(255, d[i] + 8);
                d[i + 1] = Math.min(255, d[i + 1] + 8);
                d[i + 2] = Math.min(255, d[i + 2] + 5);
            }
        }
    }
    ctx.putImageData(img, 0, 0);
}

function drawGlass(ctx) {
    fillPixels(ctx, 190, 224, 248, 22, 206);
    const img = ctx.getImageData(0, 0, TEX_SIZE, TEX_SIZE);
    const d = img.data;
    for (let y = 0; y < TEX_SIZE; y++) {
        for (let x = 0; x < TEX_SIZE; x++) {
            const i = (y * TEX_SIZE + x) * 4;
            const isEdge = (x === 0 || x === TEX_SIZE - 1 || y === 0 || y === TEX_SIZE - 1);
            const isPane = (x === 8 || y === 8);
            const n = noise(x, y, 207);
            if (isEdge || isPane) {
                d[i]     = Math.min(255, d[i] + 40);
                d[i + 1] = Math.min(255, d[i + 1] + 40);
                d[i + 2] = Math.min(255, d[i + 2] + 25);
            } else if (n > 0.82) {
                d[i] = Math.min(255, d[i] + 20);
                d[i + 1] = Math.min(255, d[i + 1] + 20);
                d[i + 2] = Math.min(255, d[i + 2] + 15);
            }
        }
    }
    ctx.putImageData(img, 0, 0);
}

function drawGravel(ctx) {
    fillPixels(ctx, 122, 112, 104, 30, 190);
    const img = ctx.getImageData(0, 0, TEX_SIZE, TEX_SIZE);
    const d = img.data;
    for (let y = 0; y < TEX_SIZE; y++) {
        for (let x = 0; x < TEX_SIZE; x++) {
            const n = noise(x * 2, y * 2, 195);
            if (n > 0.7) {
                const i = (y * TEX_SIZE + x) * 4;
                const bright = n > 0.85 ? 20 : -15;
                d[i] = Math.max(0, Math.min(255, d[i] + bright));
                d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + bright));
                d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + bright));
            }
        }
    }
    ctx.putImageData(img, 0, 0);
}

function drawBrick(ctx) {
    const img = ctx.createImageData(TEX_SIZE, TEX_SIZE);
    const d = img.data;
    for (let y = 0; y < TEX_SIZE; y++) {
        for (let x = 0; x < TEX_SIZE; x++) {
            const i = (y * TEX_SIZE + x) * 4;
            const row = Math.floor(y / 4);
            const off = (row % 2) * 8;
            const bx = (x + off) % 16;
            const by = y % 4;
            const isMortar = (by === 0) || (bx === 0);
            const n = noise(x, y, 200);
            const brickVar = noise(x * 0.3, y * 0.3, 205) * 0.3;
            if (isMortar) {
                const shadow = (by === 1 || bx === 1) ? -15 : 0;
                d[i]     = Math.round(165 + n * 10 + shadow);
                d[i + 1] = Math.round(160 + n * 10 + shadow);
                d[i + 2] = Math.round(148 + n * 8 + shadow);
            } else {
                d[i]     = Math.round(156 + n * 20 + brickVar * 30);
                d[i + 1] = Math.round(74 + n * 15 + brickVar * 15);
                d[i + 2] = Math.round(58 + n * 12 + brickVar * 10);
            }
            d[i + 3] = 255;
        }
    }
    ctx.putImageData(img, 0, 0);
}

function drawOakPlanks(ctx) {
    const img = ctx.createImageData(TEX_SIZE, TEX_SIZE);
    const d = img.data;
    for (let y = 0; y < TEX_SIZE; y++) {
        for (let x = 0; x < TEX_SIZE; x++) {
            const i = (y * TEX_SIZE + x) * 4;
            const plank = Math.floor(y / 4);
            const edge = (y % 4 === 0);
            const n = noise(x, y, 210 + plank * 5);
            const grain = noise(x * 0.5, y + plank * 100, 220) * 0.15;
            const streak = noise(x * 4 + plank * 200, y, 225) * 0.08;
            const shade = 0.92 + (plank % 2) * 0.08;
            const knotDist = Math.sqrt(Math.pow(x - (5 + plank * 3) % 16, 2) + Math.pow(y - (2 + plank * 2) % 4, 2));
            const knot = knotDist < 2.5 ? (1 - knotDist / 2.5) * 0.25 : 0;
            if (edge) {
                d[i]     = Math.round(130 + n * 8);
                d[i + 1] = Math.round(92 + n * 6);
                d[i + 2] = Math.round(48 + n * 4);
            } else {
                d[i]     = Math.round((189 * shade) * (0.85 + grain + streak) + n * 12 - knot * 30);
                d[i + 1] = Math.round((156 * shade) * (0.85 + grain + streak) + n * 10 - knot * 20);
                d[i + 2] = Math.round((107 * shade) * (0.85 + grain + streak) + n * 8 - knot * 10);
            }
            d[i + 3] = 255;
        }
    }
    ctx.putImageData(img, 0, 0);
}

function drawDarkLogSide(ctx) {
    const img = ctx.createImageData(TEX_SIZE, TEX_SIZE);
    const d = img.data;
    for (let y = 0; y < TEX_SIZE; y++) {
        for (let x = 0; x < TEX_SIZE; x++) {
            const i = (y * TEX_SIZE + x) * 4;
            const bark = noise(x * 0.5, y * 4, 230);
            const stripe = Math.sin(y * 0.8 + noise(x, y, 235) * 2) * 0.5 + 0.5;
            const base = 0.5 + stripe * 0.3 + bark * 0.2;
            d[i]     = Math.round(58 * base + noise(x, y, 240) * 12);
            d[i + 1] = Math.round(34 * base + noise(x, y, 245) * 8);
            d[i + 2] = Math.round(16 * base + noise(x, y, 250) * 5);
            d[i + 3] = 255;
        }
    }
    ctx.putImageData(img, 0, 0);
}

const TEX_TOP = 0, TEX_SIDE = 1, TEX_BOT = 2;
let slotIdx = 0;
const slots = [];

function allocSlot() {
    const col = slotIdx % ATLAS_COLS;
    const row = Math.floor(slotIdx / ATLAS_COLS);
    slotIdx++;
    return { x: col * TEX_SIZE, y: row * TEX_SIZE };
}

function registerUV(blockType) {
    const top = allocSlot();
    const side = allocSlot();
    const bot = allocSlot();
    const u = (s) => ({
        u0: s.x / ATLAS_W,
        v0: 1 - (s.y + TEX_SIZE) / ATLAS_H,
        u1: (s.x + TEX_SIZE) / ATLAS_W,
        v1: 1 - s.y / ATLAS_H
    });
    uvMap[blockType] = { top: u(top), side: u(side), bottom: u(bot) };
    return { top, side, bot };
}

export function getUV(blockType, face) {
    const m = uvMap[blockType];
    if (!m) return null;
    if (face === 'top') return m.top;
    if (face === 'bottom') return m.bottom;
    return m.side;
}

export function buildTextureAtlas() {
    if (atlasCanvas) return { canvas: atlasCanvas, texture: atlasTexture };
    atlasCanvas = document.createElement('canvas');
    atlasCanvas.width = ATLAS_W;
    atlasCanvas.height = ATLAS_H;
    const ctx = atlasCanvas.getContext('2d');
    ctx.clearRect(0, 0, ATLAS_W, ATLAS_H);

    const drawFace = (slot, fn) => {
        const faceCtx = createCtx();
        fn(faceCtx);
        ctx.drawImage(faceCtx.canvas, slot.x, slot.y);
    };

    {
        const s = registerUV(BLOCK.GRASS);
        drawFace(s.top, drawGrassTop);
        drawFace(s.side, drawGrassSide);
        drawFace(s.bot, drawDirt);
    }
    {
        const s = registerUV(BLOCK.GRASS_WITH_PASTO);
        drawFace(s.top, drawGrassTop);
        drawFace(s.side, drawGrassSide);
        drawFace(s.bot, drawDirt);
    }
    {
        const s = registerUV(BLOCK.DIRT);
        drawFace(s.top, drawDirt);
        drawFace(s.side, drawDirt);
        drawFace(s.bot, drawDirt);
    }
    {
        const s = registerUV(BLOCK.STONE);
        drawFace(s.top, drawStone);
        drawFace(s.side, drawStone);
        drawFace(s.bot, drawStone);
    }
    {
        const s = registerUV(BLOCK.OAK_LOG);
        drawFace(s.top, drawOakLogTop);
        drawFace(s.side, drawOakLogSide);
        drawFace(s.bot, drawOakLogTop);
    }
    {
        const s = registerUV(BLOCK.OAK_LEAVES);
        const fn = (c) => drawLeaves(c, 42, 107, 42, 130);
        drawFace(s.top, fn);
        drawFace(s.side, fn);
        drawFace(s.bot, fn);
    }
    {
        const s = registerUV(BLOCK.SAND);
        drawFace(s.top, drawSand);
        drawFace(s.side, drawSand);
        drawFace(s.bot, drawSand);
    }
    {
        const s = registerUV(BLOCK.COBBLESTONE);
        drawFace(s.top, drawCobblestone);
        drawFace(s.side, drawCobblestone);
        drawFace(s.bot, drawCobblestone);
    }
    {
        const s = registerUV(BLOCK.BRICK);
        drawFace(s.top, drawBrick);
        drawFace(s.side, drawBrick);
        drawFace(s.bot, drawBrick);
    }
    {
        const s = registerUV(BLOCK.BEDROCK);
        drawFace(s.top, drawBedrock);
        drawFace(s.side, drawBedrock);
        drawFace(s.bot, drawBedrock);
    }
    {
        const s = registerUV(BLOCK.WATER);
        drawFace(s.top, drawWater);
        drawFace(s.side, drawWater);
        drawFace(s.bot, drawWater);
    }
    {
        const s = registerUV(BLOCK.SPRUCE_LEAVES);
        const fn = (c) => drawLeaves(c, 31, 74, 31, 250);
        drawFace(s.top, fn);
        drawFace(s.side, fn);
        drawFace(s.bot, fn);
    }
    {
        const s = registerUV(BLOCK.BIRCH_LEAVES);
        const fn = (c) => drawLeaves(c, 120, 180, 70, 260);
        drawFace(s.top, fn);
        drawFace(s.side, fn);
        drawFace(s.bot, fn);
    }
    {
        const s = registerUV(BLOCK.OAK_LOG_DARK);
        drawFace(s.top, drawOakLogTop);
        drawFace(s.side, drawDarkLogSide);
        drawFace(s.bot, drawOakLogTop);
    }
    {
        const s = registerUV(BLOCK.LEAVES_LIGHT);
        const fn = (c) => drawLeaves(c, 62, 143, 62, 270);
        drawFace(s.top, fn);
        drawFace(s.side, fn);
        drawFace(s.bot, fn);
    }
    {
        const s = registerUV(BLOCK.LEAVES_MEDIUM);
        const fn = (c) => drawLeaves(c, 42, 107, 42, 280);
        drawFace(s.top, fn);
        drawFace(s.side, fn);
        drawFace(s.bot, fn);
    }
    {
        const s = registerUV(BLOCK.LEAVES_DARK);
        const fn = (c) => drawLeaves(c, 31, 77, 16, 290);
        drawFace(s.top, fn);
        drawFace(s.side, fn);
        drawFace(s.bot, fn);
    }
    {
        const s = registerUV(BLOCK.LEAVES_YELLOW);
        const fn = (c) => drawLeaves(c, 190, 170, 40, 300);
        drawFace(s.top, fn);
        drawFace(s.side, fn);
        drawFace(s.bot, fn);
    }
    {
        const s = registerUV(BLOCK.LEAVES_RED);
        const fn = (c) => drawLeaves(c, 180, 45, 35, 310);
        drawFace(s.top, fn);
        drawFace(s.side, fn);
        drawFace(s.bot, fn);
    }
    {
        const s = registerUV(BLOCK.LEAVES_PINK);
        const fn = (c) => drawLeaves(c, 220, 140, 170, 320);
        drawFace(s.top, fn);
        drawFace(s.side, fn);
        drawFace(s.bot, fn);
    }
    {
        const s = registerUV(BLOCK.LEAVES_ORANGE);
        const fn = (c) => drawLeaves(c, 210, 130, 40, 330);
        drawFace(s.top, fn);
        drawFace(s.side, fn);
        drawFace(s.bot, fn);
    }
    {
        const s = registerUV(BLOCK.GRAVEL);
        drawFace(s.top, drawGravel);
        drawFace(s.side, drawGravel);
        drawFace(s.bot, drawGravel);
    }
    {
        const s = registerUV(BLOCK.SNOW);
        drawFace(s.top, drawSnow);
        drawFace(s.side, drawSnow);
        drawFace(s.bot, drawSnow);
    }
    {
        const s = registerUV(BLOCK.GLASS);
        drawFace(s.top, drawGlass);
        drawFace(s.side, drawGlass);
        drawFace(s.bot, drawGlass);
    }
    {
        const s = registerUV(BLOCK.OAK_PLANKS);
        drawFace(s.top, drawOakPlanks);
        drawFace(s.side, drawOakPlanks);
        drawFace(s.bot, drawOakPlanks);
    }

    atlasTexture = new THREE.CanvasTexture(atlasCanvas);
    atlasTexture.magFilter = THREE.NearestFilter;
    atlasTexture.minFilter = THREE.NearestFilter;
    atlasTexture.generateMipmaps = false;

    return { canvas: atlasCanvas, texture: atlasTexture };
}

export function getAtlasTexture() {
    if (!atlasTexture) buildTextureAtlas();
    return atlasTexture;
}
