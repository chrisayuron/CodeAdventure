import { BLOCK, BLOCK_SIZE, WATER_LEVEL } from './blocks.js';
import { World, getSurfaceHeight, getBiome, CHUNK_HEIGHT, hash } from './world.js';
import { Player, PL_EYE } from './player.js';
import { Input, doRaycast, initUI, getInventory, getSelSlot, updateBreak } from './ui.js';
import { initTools3D, updateTools3D, setInputRef } from './tools3d.js';
import { getActiveCabins, getActiveDemoHouses, buildAllCabins, buildDemoHouses } from './cabin.js';
import { createNPC, initDialogueUI, onInteract, isPlayerNearNPC, showDialogue } from './npc.js';
import { spawnMobs, updateMobs, getMobCount } from './mobs.js';
import { initWeather, updateWeather, getWeatherLightModifier, getWeatherFogModifier, getWeatherName } from './weather.js';
import { animatePlants } from './plants.js';

const _afw = new THREE.Vector3();
const _art = new THREE.Vector3();
const _amv = new THREE.Vector3();

// ==================== WORLD SELECTOR ====================
(function initWorldSelector() {
    const selector = document.getElementById('world-selector');
    const blocker = document.getElementById('blocker');
    if (!selector) return;
    document.querySelectorAll('.world-card').forEach(function(card) {
        card.addEventListener('click', function() {
            window.__selectedWorld = parseInt(this.dataset.world) || 1;
            selector.style.display = 'none';
            blocker.classList.remove('hidden');
        });
    });
    function drawPreview(canvasId, worldType) {
        const c = document.getElementById(canvasId);
        if (!c) return;
        const ctx = c.getContext('2d');
        const W = c.width, H = c.height;
        const img = ctx.createImageData(W, H);
        const d = img.data;
        function noise(x, y) {
            let h = (x * 374761393 + y * 668265263) | 0;
            h = ((h ^ (h >> 13)) * 1274126177) | 0;
            return ((h ^ (h >> 16)) >>> 0) / 4294967296;
        }
        function smooth(x, y) {
            const ix = Math.floor(x), iy = Math.floor(y);
            const fx = x - ix, fy = y - iy;
            const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
            const a = noise(ix, iy), b = noise(ix + 1, iy), c2 = noise(ix, iy + 1), dd = noise(ix + 1, iy + 1);
            return a * (1 - sx) * (1 - sy) + b * sx * (1 - sy) + c2 * (1 - sx) * sy + dd * sx * sy;
        }
        for (let py = 0; py < H; py++) {
            for (let px = 0; px < W; px++) {
                const nx = px / W, ny = py / H;
                let h1 = smooth(nx * 4 + 0.5, ny * 4 + 0.5);
                let h2 = smooth(nx * 8 + 3, ny * 8 + 3);
                let h = h1 * 0.65 + h2 * 0.35;
                if (worldType === 2) {
                    const dx2 = nx - 0.5, dy2 = ny - 0.5;
                    const dist = Math.sqrt(dx2 * dx2 + dy2 * dy2);
                    h = h * 0.4 + (1 - dist * 1.2) * 0.6;
                    h = Math.max(0, Math.min(1, h));
                }
                const horizon = 0.38 + ny * 0.2;
                let r, g, b;
                if (h < 0.28) { r = 48; g = 112; b = 192; }
                else if (h < 0.34) { r = 219; g = 198; b = 123; }
                else if (h < 0.55) { r = 74; g = 170; b = 58; }
                else if (h < 0.7) { r = 60; g = 130; b = 40; }
                else if (h < 0.85) { r = 128; g = 128; b = 128; }
                else { r = 232; g = 232; b = 240; }
                const shade = 0.55 + 0.45 * Math.min(1, Math.max(0, (h - 0.28) / 0.6));
                r = Math.round(r * shade); g = Math.round(g * shade); b = Math.round(b * shade);
                const skyT = ny * 0.3;
                if (ny < horizon) {
                    r = Math.round(r * (1 - skyT) + 30 * skyT);
                    g = Math.round(g * (1 - skyT) + 50 * skyT);
                    b = Math.round(b * (1 - skyT) + 80 * skyT);
                }
                const i = (py * W + px) * 4;
                d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255;
            }
        }
        ctx.putImageData(img, 0, 0);
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.fillRect(0, 0, W, H * 0.15);
    }
    drawPreview('preview-python', 1);
    drawPreview('preview-arcade', 2);
})();

// ==================== CABIN MAP MARKERS ====================
let cabinBlockPositions = [];

// ==================== MINIMAP ====================
const MINIMAP_SIZE = 260;
const MINIMAP_RADIUS = MINIMAP_SIZE / 2;
const minimapCanvas = document.getElementById('minimap');
const minimapCtx = minimapCanvas ? minimapCanvas.getContext('2d') : null;
let minimapZoom = 1;
let minimapShowLegend = false;
let minimapLegendEl = document.getElementById('minimap-legend');
const MINIMAP_BASE_RANGE = 64;

const minimapOff = document.createElement('canvas');
minimapOff.width = MINIMAP_SIZE;
minimapOff.height = MINIMAP_SIZE;
const minimapOffCtx = minimapOff.getContext('2d');

if (minimapCanvas) {
    minimapCanvas.width = MINIMAP_SIZE;
    minimapCanvas.height = MINIMAP_SIZE;
}

const BLOCK_COLORS = {
    [BLOCK.AIR]:         null,
    [BLOCK.GRASS]:       [74, 170, 58],
    [BLOCK.GRASS_WITH_PASTO]: [74, 170, 58],
    [BLOCK.DIRT]:        [140, 107, 63],
    [BLOCK.STONE]:       [128, 128, 128],
    [BLOCK.OAK_LOG]:     [92, 58, 30],
    [BLOCK.OAK_PLANKS]:  [160, 112, 64],
    [BLOCK.OAK_LEAVES]:  [45, 122, 26],
    [BLOCK.SAND]:        [219, 198, 123],
    [BLOCK.COBBLESTONE]: [107, 107, 107],
    [BLOCK.BRICK]:       [139, 69, 19],
    [BLOCK.BEDROCK]:     [51, 51, 51],
    [BLOCK.SPRUCE_LEAVES]:[26, 92, 26],
    [BLOCK.BIRCH_LEAVES]: [61, 138, 42],
    [BLOCK.OAK_LOG_DARK]:[58, 34, 16],
    [BLOCK.LEAVES_LIGHT] :[90, 170, 58],
    [BLOCK.LEAVES_MEDIUM]:[58, 122, 42],
    [BLOCK.LEAVES_DARK] :[26, 90, 10],
    [BLOCK.LEAVES_YELLOW]:[200, 184, 32],
    [BLOCK.LEAVES_RED]:   [170, 32, 32],
    [BLOCK.LEAVES_PINK]:  [224, 112, 144],
    [BLOCK.LEAVES_ORANGE]:[208, 128, 32],
    [BLOCK.WATER]:       [48, 112, 192],
    [BLOCK.GRAVEL]:      [122, 112, 104],
    [BLOCK.SNOW]:        [232, 232, 240],
    [BLOCK.GLASS]:       [180, 220, 240],
};

const LEAVES_IDS = new Set([
    BLOCK.OAK_LEAVES, BLOCK.SPRUCE_LEAVES, BLOCK.BIRCH_LEAVES,
    BLOCK.LEAVES_LIGHT, BLOCK.LEAVES_MEDIUM, BLOCK.LEAVES_DARK,
    BLOCK.LEAVES_YELLOW, BLOCK.LEAVES_RED, BLOCK.LEAVES_PINK, BLOCK.LEAVES_ORANGE
]);

const LEGEND_LABELS = {
    [BLOCK.GRASS]:       'Hierba',
    [BLOCK.GRASS_WITH_PASTO]: 'Hierba',
    [BLOCK.DIRT]:        'Tierra',
    [BLOCK.STONE]:       'Piedra',
    [BLOCK.SAND]:        'Arena',
    [BLOCK.WATER]:       'Agua',
    [BLOCK.OAK_LOG]:     'Tronco',
    [BLOCK.OAK_LEAVES]:  'Hojas',
    [BLOCK.COBBLESTONE]: 'Roca',
    [BLOCK.BRICK]:       'Ladrillo',
    [BLOCK.SNOW]:        'Nieve',
    [BLOCK.GRAVEL]:      'Grava',
    [BLOCK.BEDROCK]:     'Bedrock',
};

function hexToRgb(hex) {
    return [(hex >> 16) & 0xff, (hex >> 8) & 0xff, hex & 0xff];
}

function buildLegend() {
    if (!minimapLegendEl) return;
    let html = '<b style="font-size:11px">LEYENDA</b>';
    const placed = new Set();
    for (const [id, label] of Object.entries(LEGEND_LABELS)) {
        const c = BLOCK_COLORS[id];
        if (!c || placed.has(id)) continue;
        placed.add(id);
        html += `<div class="legend-item"><div class="legend-color" style="background:rgb(${c[0]},${c[1]},${c[2]})"></div>${label}</div>`;
    }
    minimapLegendEl.innerHTML = html;
}

const _shadeOut = [0, 0, 0];
function shadeColor(rgb, factor) {
    _shadeOut[0] = Math.min(255, Math.max(0, Math.round(rgb[0] * factor)));
    _shadeOut[1] = Math.min(255, Math.max(0, Math.round(rgb[1] * factor)));
    _shadeOut[2] = Math.min(255, Math.max(0, Math.round(rgb[2] * factor)));
    return _shadeOut;
}

let lastMinimapPx = -9999, lastMinimapPz = -9999, minimapFrameCounter = 0;
let minimapDirty = true;
function drawMinimap(world, player) {
    if (!minimapCtx) return;
    const px = Math.floor(player.position.x / BLOCK_SIZE);
    const pz = Math.floor(player.position.z / BLOCK_SIZE);
    minimapFrameCounter++;
    const moved = px !== lastMinimapPx || pz !== lastMinimapPz;
    if (!moved && !minimapDirty) {
        drawMinimapOverlay(player);
        minimapFrameCounter = 0;
        return;
    }
    if (moved && minimapFrameCounter < 5) {
        drawMinimapOverlay(player);
        return;
    }
    lastMinimapPx = px;
    lastMinimapPz = pz;
    minimapDirty = false;
    minimapFrameCounter = 0;
    const ctx = minimapCtx;
    const C = MINIMAP_RADIUS;
    const R = MINIMAP_RADIUS - 4;

    const range = Math.floor(MINIMAP_BASE_RANGE / minimapZoom);
    const pxPerBlock = MINIMAP_SIZE / (range * 2 + 1);

    const oc = minimapOffCtx;
    oc.clearRect(0, 0, MINIMAP_SIZE, MINIMAP_SIZE);

    const heights = new Int32Array((range * 2 + 1) * (range * 2 + 1));
    let minH = 999, maxH = -999;
    for (let dz = -range; dz <= range; dz++) {
        for (let dx = -range; dx <= range; dx++) {
            const sh = getSurfaceHeight(px + dx, pz + dz);
            const idx = (dz + range) * (range * 2 + 1) + (dx + range);
            heights[idx] = sh;
            if (sh < minH) minH = sh;
            if (sh > maxH) maxH = sh;
        }
    }
    const hRange = Math.max(1, maxH - minH);

    const imgData = oc.createImageData(MINIMAP_SIZE, MINIMAP_SIZE);
    const data = imgData.data;

    for (let dz = -range; dz <= range; dz++) {
        for (let dx = -range; dx <= range; dx++) {
            const wx = px + dx;
            const wz = pz + dz;
            const idx = (dz + range) * (range * 2 + 1) + (dx + range);
            const sh = heights[idx];

            let topBlock = BLOCK.AIR;
            let treeBlock = BLOCK.AIR;
            for (let y = Math.min(sh + 20, CHUNK_HEIGHT - 1); y >= sh; y--) {
                const b = world.getBlock(wx, y, wz);
                if (b === BLOCK.AIR || b === BLOCK.WATER) continue;
                if (LEAVES_IDS.has(b) || b === BLOCK.OAK_LOG || b === BLOCK.OAK_LOG_DARK) {
                    if (treeBlock === BLOCK.AIR) treeBlock = b;
                } else {
                    topBlock = b;
                    break;
                }
            }

            const waterBlock = world.getBlock(wx, sh, wz) === BLOCK.WATER ||
                               world.getBlock(wx, sh + 1, wz) === BLOCK.WATER;

            let rgb;
            if (waterBlock) {
                rgb = BLOCK_COLORS[BLOCK.WATER];
            } else if (treeBlock !== BLOCK.AIR && LEAVES_IDS.has(treeBlock)) {
                rgb = BLOCK_COLORS[treeBlock] || BLOCK_COLORS[BLOCK.OAK_LEAVES];
            } else if (treeBlock !== BLOCK.AIR) {
                rgb = BLOCK_COLORS[treeBlock] || BLOCK_COLORS[BLOCK.OAK_LOG];
            } else {
                rgb = BLOCK_COLORS[topBlock] || BLOCK_COLORS[BLOCK.STONE];
            }
            if (!rgb) rgb = [128, 128, 128];

            const hFactor = 0.55 + 0.9 * ((sh - minH) / hRange);
            const hasTreeAbove = treeBlock !== BLOCK.AIR;
            let factor = hFactor;
            if (hasTreeAbove && !waterBlock) factor *= 0.85;

            const sx = Math.floor((dx + range) * pxPerBlock);
            const sz = Math.floor((dz + range) * pxPerBlock);
            const ex = Math.floor((dx + range + 1) * pxPerBlock);
            const ez = Math.floor((dz + range + 1) * pxPerBlock);
            const finalRgb = shadeColor(rgb, factor);

            for (let py = sz; py < ez && py < MINIMAP_SIZE; py++) {
                for (let ppx = sx; ppx < ex && ppx < MINIMAP_SIZE; ppx++) {
                    const pi = (py * MINIMAP_SIZE + ppx) * 4;
                    data[pi]     = finalRgb[0];
                    data[pi + 1] = finalRgb[1];
                    data[pi + 2] = finalRgb[2];
                    data[pi + 3] = 255;
                }
            }
        }
    }
    oc.putImageData(imgData, 0, 0);
}

function drawMinimapOverlay(player) {
    if (!minimapCtx) return;
    const ctx = minimapCtx;
    const C = MINIMAP_RADIUS;
    const R = MINIMAP_RADIUS - 4;
    const px = lastMinimapPx;
    const pz = lastMinimapPz;

    ctx.clearRect(0, 0, MINIMAP_SIZE, MINIMAP_SIZE);
    ctx.save();
    ctx.beginPath();
    ctx.arc(C, C, R, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = '#0a0a18';
    ctx.fillRect(0, 0, MINIMAP_SIZE, MINIMAP_SIZE);
    ctx.drawImage(minimapOff, 0, 0);

    const coneAngle = 0.55;
    const coneLen = R * 0.92;
    ctx.save();
    ctx.translate(C, C);
    ctx.rotate(-player.yaw);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-Math.sin(coneAngle) * coneLen, -Math.cos(coneAngle) * coneLen);
    ctx.lineTo(Math.sin(coneAngle) * coneLen, -Math.cos(coneAngle) * coneLen);
    ctx.closePath();
    const coneGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, coneLen);
    coneGrad.addColorStop(0, 'rgba(255,255,200,0.12)');
    coneGrad.addColorStop(1, 'rgba(255,255,200,0.03)');
    ctx.fillStyle = coneGrad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,200,0.15)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();

    const triR = 10;
    ctx.save();
    ctx.translate(C, C);
    ctx.rotate(-player.yaw);
    ctx.beginPath();
    ctx.moveTo(0, -triR);
    ctx.lineTo(-triR * 0.6, triR * 0.5);
    ctx.lineTo(triR * 0.6, triR * 0.5);
    ctx.closePath();
    ctx.fillStyle = '#E8533E';
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();

    const hours = (dayTime / DAY_CYCLE_SECONDS) * 24;
    const h = Math.floor(hours);
    const m = Math.floor((hours - h) * 60);
    const timeStr = String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#000';
    ctx.fillText(timeStr, C + 1, 6);
    ctx.fillStyle = '#fff';
    ctx.fillText(timeStr, C, 5);

    const needleLen = R - 6;
    ctx.save();
    ctx.translate(C, C);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, needleLen);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();

    ctx.beginPath();
    ctx.arc(C, C, R, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();

    const dirs = [
        { ch: 'N', angle: Math.PI / 2, color: '#E8533E' },
        { ch: 'S', angle: -Math.PI / 2, color: '#fff' },
        { ch: 'E', angle: 0, color: '#fff' },
        { ch: 'O', angle: Math.PI, color: '#fff' },
    ];
    const nDist = R - 22;
    for (const d of dirs) {
        const dx = C + Math.cos(d.angle) * nDist;
        const dy = C + Math.sin(d.angle) * nDist;
        ctx.save();
        ctx.translate(dx, dy);
        if (d.ch === 'N') {
            ctx.beginPath();
            ctx.arc(0, 0, 9, 0, Math.PI * 2);
            ctx.fillStyle = d.color;
            ctx.fill();
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 1.5;
            ctx.stroke();
        }
        ctx.font = d.ch === 'N' ? 'bold 10px sans-serif' : 'bold 9px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#000';
        ctx.fillText(d.ch, 1, 1);
        ctx.fillStyle = d.color;
        ctx.fillText(d.ch, 0, 0);
        ctx.restore();
    }

    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillText(`${px}, ${Math.floor(player.position.y / BLOCK_SIZE)}, ${pz}`, C + 1, MINIMAP_SIZE - 16);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillText(`${px}, ${Math.floor(player.position.y / BLOCK_SIZE)}, ${pz}`, C, MINIMAP_SIZE - 17);

    const wName = getWeatherName();
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillText(wName, MINIMAP_SIZE - 5, MINIMAP_SIZE - 30);
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fillText(wName, MINIMAP_SIZE - 6, MINIMAP_SIZE - 31);
}

// ==================== BIG MAP (M key) ====================
let bigMapOpen = false;
let bigMapDirty = true;
let bigMapLastPlayerBlockX = null;
let bigMapLastPlayerBlockZ = null;
window.__bigMapOpen = false;
const bigMapEl = document.getElementById('bigmap');
const bigMapCanvas = document.getElementById('bigmap-canvas');
const bigMapCtx = bigMapCanvas ? bigMapCanvas.getContext('2d') : null;
const BIGMAP_SIZE = 700;
const BIGMAP_RANGE = 300;
const BIGMAP_BLOCK_PX = BIGMAP_SIZE / (BIGMAP_RANGE * 2 + 1);

if (bigMapCanvas) {
    bigMapCanvas.width = BIGMAP_SIZE;
    bigMapCanvas.height = BIGMAP_SIZE;
}

const bigMapCloseBtn = document.getElementById('bigmap-close');
if (bigMapCloseBtn) {
    bigMapCloseBtn.addEventListener('click', function(e) {
        e.stopPropagation();
        if (bigMapOpen) toggleBigMap();
    });
}

function toggleBigMap() {
    bigMapOpen = !bigMapOpen;
    window.__bigMapOpen = bigMapOpen;
    if (bigMapEl) bigMapEl.style.display = bigMapOpen ? 'block' : 'none';
    if (bigMapOpen) {
        bigMapDirty = true;
        drawBigMap();
    }
}

function drawBigMap() {
    if (!bigMapCtx || !bigMapOpen) return false;
    const ctx = bigMapCtx;
    const px = Math.floor(player.position.x / BLOCK_SIZE);
    const pz = Math.floor(player.position.z / BLOCK_SIZE);

    ctx.fillStyle = '#0a0a18';
    ctx.fillRect(0, 0, BIGMAP_SIZE, BIGMAP_SIZE);

    const imgData = ctx.createImageData(BIGMAP_SIZE, BIGMAP_SIZE);
    const data = imgData.data;

    for (let dz = -BIGMAP_RANGE; dz <= BIGMAP_RANGE; dz++) {
        for (let dx = -BIGMAP_RANGE; dx <= BIGMAP_RANGE; dx++) {
            const wx = px + dx;
            const wz = pz + dz;
            const sh = getSurfaceHeight(wx, wz);
            const biome = getBiome(wx, wz);

            let topBlock;
            if (sh < 18) {
                topBlock = BLOCK.WATER;
            } else {
                switch (biome) {
                    case 0: topBlock = BLOCK.GRASS; break;
                    case 1: topBlock = BLOCK.SAND; break;
                    case 2: topBlock = BLOCK.SAND; break;
                    case 3: topBlock = sh > 30 ? BLOCK.STONE : BLOCK.GRASS; break;
                    case 4: topBlock = sh > 22 ? BLOCK.SNOW : BLOCK.GRASS; break;
                    case 5: topBlock = BLOCK.GRASS; break;
                    case 6: topBlock = sh <= WATER_LEVEL ? BLOCK.WATER : BLOCK.SAND; break;
                    default: topBlock = BLOCK.GRASS;
                }
            }

            let rgb = BLOCK_COLORS[topBlock] || [128, 128, 128];

            const hFactor = 0.55 + 0.9 * Math.min(1, Math.max(0, (sh - 5) / 35));
            const finalRgb = shadeColor(rgb, hFactor);

            const sx = Math.floor((dx + BIGMAP_RANGE) * BIGMAP_BLOCK_PX);
            const sz = Math.floor((dz + BIGMAP_RANGE) * BIGMAP_BLOCK_PX);
            const ex = Math.floor((dx + BIGMAP_RANGE + 1) * BIGMAP_BLOCK_PX);
            const ez = Math.floor((dz + BIGMAP_RANGE + 1) * BIGMAP_BLOCK_PX);

            for (let py = sz; py < ez && py < BIGMAP_SIZE; py++) {
                for (let ppx = sx; ppx < ex && ppx < BIGMAP_SIZE; ppx++) {
                    const pi = (py * BIGMAP_SIZE + ppx) * 4;
                    data[pi]     = finalRgb[0];
                    data[pi + 1] = finalRgb[1];
                    data[pi + 2] = finalRgb[2];
                    data[pi + 3] = 255;
                }
            }
        }
    }
    ctx.putImageData(imgData, 0, 0);

    for (const cp of cabinBlockPositions) {
        const dx = cp.x - px;
        const dz = cp.z - pz;
        if (Math.abs(dx) <= BIGMAP_RANGE && Math.abs(dz) <= BIGMAP_RANGE) {
            const mx = (dx + BIGMAP_RANGE) * BIGMAP_BLOCK_PX;
            const mz = (dz + BIGMAP_RANGE) * BIGMAP_BLOCK_PX;

            ctx.fillStyle = 'rgba(160, 82, 45, 0.8)';
            ctx.beginPath();
            ctx.arc(mx, mz, 8, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 2;
            ctx.stroke();

            ctx.fillStyle = '#fff';
            ctx.font = 'bold 10px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(String(cp.id), mx, mz);

            ctx.font = '11px Arial';
            ctx.textAlign = 'center';
            ctx.strokeStyle = 'rgba(0,0,0,0.7)';
            ctx.lineWidth = 3;
            ctx.lineJoin = 'round';
            ctx.strokeText(cp.name, mx, mz + 16);
            ctx.fillStyle = '#fff';
            ctx.fillText(cp.name, mx, mz + 16);
        }
    }

    const pmx = (BIGMAP_RANGE) * BIGMAP_BLOCK_PX;
    const pmz = (BIGMAP_RANGE) * BIGMAP_BLOCK_PX;
    ctx.save();
    ctx.translate(pmx, pmz);
    ctx.rotate(-player.yaw); // apunta hacia donde mira el jugador
    ctx.fillStyle = '#FF8800';
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(-4, 4);
    ctx.lineTo(4, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    let legendHtml = '';
    for (const cp of cabinBlockPositions) {
        const dx = cp.x - px;
        const dz = cp.z - pz;
        const dist = Math.round(Math.sqrt(dx * dx + dz * dz));
        legendHtml += `<div style="white-space:nowrap;break-inside:avoid"><span style="color:#a0522d;font-weight:bold">■ ${cp.id}</span> ${cp.name} <span style="opacity:.6">(${dist}m)</span></div>`;
    }
    document.getElementById('bigmap-legend').innerHTML = legendHtml;
    bigMapDirty = false;
    bigMapLastPlayerBlockX = px;
    bigMapLastPlayerBlockZ = pz;
    return true;
}

function updateBigMapIfNeeded() {
    if (!bigMapOpen) return;
    const px = Math.floor(player.position.x / BLOCK_SIZE);
    const pz = Math.floor(player.position.z / BLOCK_SIZE);
    if (px !== bigMapLastPlayerBlockX || pz !== bigMapLastPlayerBlockZ) {
        bigMapDirty = true;
    }
    if (bigMapDirty) drawBigMap();
}

// ==================== SCENE ====================
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x8ecae6);
scene.fog = new THREE.Fog(0x8ecae6, 40 * BLOCK_SIZE, 120 * BLOCK_SIZE);

// ==================== CAMERA ====================
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.05, 300);

// ==================== RENDERER ====================
const renderer = new THREE.WebGLRenderer({ antialias: false });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = false;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.domElement.tabIndex = 0;
document.body.prepend(renderer.domElement);

// ==================== DAY/NIGHT CYCLE ====================
const DAY_CYCLE_SECONDS = 600;
let dayTime = DAY_CYCLE_SECONDS * 0.25;
const sunLight = new THREE.DirectionalLight(0xffeedd, 1.2);
const ambientLight = new THREE.AmbientLight(0x404060, 0.6);
const hemiLight = new THREE.HemisphereLight(0x8ecae6, 0x3e2723, 0.4);

function lerpColor(c1, c2, t) {
    const r1 = (c1 >> 16) & 0xff, g1 = (c1 >> 8) & 0xff, b1 = c1 & 0xff;
    const r2 = (c2 >> 16) & 0xff, g2 = (c2 >> 8) & 0xff, b2 = c2 & 0xff;
    const r = Math.round(r1 + (r2 - r1) * t);
    const g = Math.round(g1 + (g2 - g1) * t);
    const b = Math.round(b1 + (b2 - b1) * t);
    return (r << 16) | (g << 8) | b;
}

function lerpVal(a, b, t) { return a + (b - a) * t; }

function updateDayNight(dt) {
    dayTime = (dayTime + dt) % DAY_CYCLE_SECONDS;
    const angle = (dayTime / DAY_CYCLE_SECONDS) * Math.PI * 2;
    const sunY = Math.sin(angle);
    const sunXZ = Math.cos(angle);

    sunLight.position.set(sunXZ * 80, sunY * 80, 30);
    sunMesh.position.set(sunXZ * 80, sunY * 80, 30);
    sunMesh.visible = sunY > -0.1;
    moonMesh.position.set(-sunXZ * 80, -sunY * 80, -30);
    moonMesh.visible = sunY < 0.1;

    const sunNorm = (sunY + 1) / 2;

    let skyTop, skyBottom, fogColor, sunColor, sunIntensity, ambColor, ambIntensity, hemiSky, hemiGround, hemiIntensity;

    if (sunY > 0.3) {
        skyTop = 0x8ecae6; skyBottom = 0xbde0f0; fogColor = 0x8ecae6;
        sunColor = 0xffeedd; sunIntensity = 1.2;
        ambColor = 0x606080; ambIntensity = 0.6;
        hemiSky = 0x8ecae6; hemiGround = 0x3e2723; hemiIntensity = 0.4;
    } else if (sunY > 0) {
        const t = sunY / 0.3;
        skyTop = lerpColor(0x1a1040, 0x8ecae6, t);
        skyBottom = lerpColor(0x2a1520, 0xbde0f0, t);
        fogColor = lerpColor(0x1a1040, 0x8ecae6, t);
        sunColor = lerpColor(0xff6030, 0xffeedd, t);
        sunIntensity = lerpVal(0.4, 1.2, t);
        ambColor = lerpColor(0x1a1030, 0x606080, t);
        ambIntensity = lerpVal(0.15, 0.6, t);
        hemiSky = lerpColor(0x1a1040, 0x8ecae6, t);
        hemiGround = lerpColor(0x0a0510, 0x3e2723, t);
        hemiIntensity = lerpVal(0.1, 0.4, t);
    } else if (sunY > -0.3) {
        const t = (sunY + 0.3) / 0.3;
        skyTop = lerpColor(0x0a0a1a, 0x1a1040, t);
        skyBottom = lerpColor(0x150a10, 0x2a1520, t);
        fogColor = lerpColor(0x0a0a1a, 0x1a1040, t);
        sunColor = lerpColor(0x442200, 0xff6030, t);
        sunIntensity = lerpVal(0.05, 0.4, t);
        ambColor = lerpColor(0x080810, 0x1a1030, t);
        ambIntensity = lerpVal(0.05, 0.15, t);
        hemiSky = lerpColor(0x0a0a1a, 0x1a1040, t);
        hemiGround = lerpColor(0x050208, 0x0a0510, t);
        hemiIntensity = lerpVal(0.02, 0.1, t);
    } else {
        skyTop = 0x0a0a1a; skyBottom = 0x150a10; fogColor = 0x0a0a1a;
        sunColor = 0x442200; sunIntensity = 0.05;
        ambColor = 0x080810; ambIntensity = 0.05;
        hemiSky = 0x0a0a1a; hemiGround = 0x050208; hemiIntensity = 0.02;
    }

    scene.background.setHex(skyTop);
    scene.fog.color.setHex(fogColor);
    sunLight.color.setHex(sunColor);
    sunLight.intensity = sunIntensity;
    ambientLight.color.setHex(ambColor);
    ambientLight.intensity = ambIntensity;
    hemiLight.color.setHex(hemiSky);
    hemiLight.groundColor.setHex(hemiGround);
    hemiLight.intensity = hemiIntensity;

    // ——— weather modifiers ———
    const wLight = getWeatherLightModifier();
    sunLight.intensity *= wLight;
    ambientLight.intensity *= wLight;
    hemiLight.intensity *= wLight;

    const wFog = getWeatherFogModifier();
    if (wFog.density > 0) {
        scene.fog.density = wFog.density;
        if (wFog.color) scene.fog.color.setHex(wFog.color);
    } else {
        scene.fog.density = 0.008;
    }
}

scene.add(ambientLight);
sunLight.position.set(50, 80, 30);
scene.add(sunLight);
scene.add(hemiLight);

const sunMesh = new THREE.Mesh(
    new THREE.SphereGeometry(5, 16, 16),
    new THREE.MeshBasicMaterial({ color: 0xffe066, fog: false })
);
scene.add(sunMesh);
const moonMesh = new THREE.Mesh(
    new THREE.SphereGeometry(3.5, 16, 16),
    new THREE.MeshBasicMaterial({ color: 0xe8e4d0, fog: false })
);
scene.add(moonMesh);

// ==================== WEATHER ====================
initWeather(scene);

// ==================== WORLD ====================
const world = new World(scene);
world.genChunk(0, 0);
world.getChunk(0, 0).build();

// ==================== CABIN & NPC ====================
const activeWorld = window.__selectedWorld || 1;
window.__activeWorld = activeWorld;
const CABINS = getActiveCabins(activeWorld);
const activeDemoHouses = getActiveDemoHouses(activeWorld);
cabinBlockPositions = [];
const allNPCs = [];
const cabinChunks = new Set();
for (const cabin of CABINS) {
    const key = `${Math.floor(cabin.x / 16)},${Math.floor(cabin.z / 16)}`;
    if (!cabinChunks.has(key)) {
        cabinChunks.add(key);
        world.genChunk(Math.floor(cabin.x / 16), Math.floor(cabin.z / 16));
    }
}
const cabinPositions = buildAllCabins(world, CABINS);
for (let i = 0; i < CABINS.length; i++) {
    const cabin = CABINS[i];
    const cx = Math.floor(cabin.x / 16);
    const cz = Math.floor(cabin.z / 16);
    for (let dx = -1; dx <= 1; dx++) {
        for (let dz = -1; dz <= 1; dz++) {
            const c = world.getChunk(cx + dx, cz + dz);
            if (c) { c.build(); world.pinChunk(cx + dx, cz + dz); }
        }
    }
    if (cabinPositions[i]) {
        cabinBlockPositions.push({ id: cabin.id, x: cabin.x, z: cabin.z, name: cabin.name });
        const npc = createNPC(scene, cabinPositions[i], cabin, world);
        allNPCs.push(npc);
    }
}

// ==================== CASAS PROCEDURALES ====================
const demoHouses = buildDemoHouses(world, activeDemoHouses);
for (const dh of demoHouses) {
    const res = dh.result;
    const cx0 = Math.floor(res.ox / 16), cx1 = Math.floor((res.ox + res.W - 1) / 16);
    const cz0 = Math.floor(res.oz / 16), cz1 = Math.floor((res.oz + res.D - 1) / 16);
    for (let cx = cx0; cx <= cx1; cx++) {
        for (let cz = cz0; cz <= cz1; cz++) {
            const c = world.getChunk(cx, cz);
            if (c) { c.build(); world.pinChunk(cx, cz); }
        }
    }
    cabinBlockPositions.push({ id: dh.sessionId, x: dh.x, z: dh.z, name: dh.name });
    const npcPos = { x: res.centerBlock.x * BLOCK_SIZE, y: res.baseY * BLOCK_SIZE, z: res.centerBlock.z * BLOCK_SIZE };
    const npcData = { id: dh.id, name: dh.name, npcName: dh.npcName, color: dh.color };
    const npc = createNPC(scene, npcPos, npcData, world, res);
    allNPCs.push(npc);
}
initDialogueUI();

// ==================== PUERTAS VISUALES ====================

// ==================== PLAYER ====================
const player = new Player(camera);

function findSpawnPosition() {
    const hw = 0.6 * BLOCK_SIZE / 2;
    const pH = 1.7 * BLOCK_SIZE;
    const ox = Math.floor(Math.random() * 128) - 64;
    const oz = Math.floor(Math.random() * 128) - 64;
    world.ensureChunks(ox - 80, oz - 80, ox + 80, oz + 80);
    function isClear(px, py, pz) {
        const bx0 = Math.floor((px - hw) / BLOCK_SIZE + 0.5);
        const bx1 = Math.floor((px + hw) / BLOCK_SIZE + 0.5);
        const by0 = Math.floor(py / BLOCK_SIZE + 0.5);
        const by1 = Math.floor((py + pH) / BLOCK_SIZE + 0.5);
        const bz0 = Math.floor((pz - hw) / BLOCK_SIZE + 0.5);
        const bz1 = Math.floor((pz + hw) / BLOCK_SIZE + 0.5);
        for (let bx = bx0; bx <= bx1; bx++)
            for (let by = by0; by <= by1; by++)
                for (let bz = bz0; bz <= bz1; bz++) {
                    const b = world.getBlock(bx, by, bz);
                    if (b !== BLOCK.AIR) return false;
                }
        return true;
    }
    function isSolidNonWater(b) {
        return b !== BLOCK.AIR && b !== BLOCK.WATER;
    }
    function hasNearbyLand(bx, bz, radius) {
        let landCount = 0;
        const step = 4;
        for (let dx = -radius; dx <= radius; dx += step) {
            for (let dz = -radius; dz <= radius; dz += step) {
                for (let y = CHUNK_HEIGHT - 2; y >= WATER_LEVEL; y--) {
                    const b = world.getBlock(bx + dx, y, bz + dz);
                    if (b !== BLOCK.AIR && b !== BLOCK.WATER) { landCount++; break; }
                }
            }
        }
        return landCount >= 16;
    }
    for (let r = 0; r <= 64; r++) {
        for (let dx = -r; dx <= r; dx++) {
            for (let dz = -r; dz <= r; dz++) {
                if (Math.abs(dx) !== r && Math.abs(dz) !== r) continue;
                const bx = ox + dx;
                const bz = oz + dz;
                const biome = getBiome(bx, bz);
                if (biome === 2 || biome === 6) continue;
                for (let by = CHUNK_HEIGHT - 2; by >= 1; by--) {
                    const b = world.getBlock(bx, by, bz);
                    if (!isSolidNonWater(b)) continue;
                    const above = world.getBlock(bx, by + 1, bz);
                    if (above !== BLOCK.AIR) continue;
                    const px = (bx + 0.5) * BLOCK_SIZE;
                    const py = (by + 1) * BLOCK_SIZE;
                    const pz = (bz + 0.5) * BLOCK_SIZE;
                    if (isClear(px, py, pz) && hasNearbyLand(bx, bz, 16)) return { x: px, y: py, z: pz };
                }
            }
        }
    }
    for (let by = CHUNK_HEIGHT - 2; by >= 1; by--) {
        const b = world.getBlock(ox, by, oz);
        if (b !== BLOCK.AIR && b !== BLOCK.WATER) {
            const above = world.getBlock(ox, by + 1, oz);
            if (above === BLOCK.AIR) {
                const px = (ox + 0.5) * BLOCK_SIZE;
                const py = (by + 1) * BLOCK_SIZE;
                const pz = (oz + 0.5) * BLOCK_SIZE;
                if (isClear(px, py, pz)) return { x: px, y: py, z: pz };
            }
        }
    }
    return { x: (ox + 0.5) * BLOCK_SIZE, y: 20 * BLOCK_SIZE, z: (oz + 0.5) * BLOCK_SIZE };
}

const spawn = findSpawnPosition();
world.clearTreesAround(Math.floor(spawn.x / BLOCK_SIZE), Math.floor(spawn.z / BLOCK_SIZE), Math.ceil(7 / BLOCK_SIZE));
player.position.set(spawn.x, spawn.y, spawn.z);
player.onGround = true;
let spawnCleared = true;

// ==================== MOBS ====================
spawnMobs(scene, world, spawn.x, spawn.z, 40);

// ==================== UI ====================
initUI(world, player, camera, scene, renderer);
setInputRef(Input);
initTools3D(scene, camera);
buildLegend();

// ==================== GAME LOOP ====================

// ==================== VISTA AÉREA (F5) ====================
let aerial = false;
// ==================== HELP & PAUSE ====================
let helpOpen = false;
let pauseOpen = false;
window.__pauseOpen = false;

function toggleHelp() {
    helpOpen = !helpOpen;
    const el = document.getElementById('help-overlay');
    if (el) el.style.display = helpOpen ? 'block' : 'none';
    if (helpOpen && pauseOpen) togglePause();
}

function togglePause() {
    if (helpOpen) { toggleHelp(); }
    pauseOpen = !pauseOpen;
    window.__pauseOpen = pauseOpen;
    const el = document.getElementById('pause-menu');
    if (el) el.style.display = pauseOpen ? 'block' : 'none';
    if (pauseOpen && document.pointerLockElement) document.exitPointerLock();
}

document.getElementById('help-close')?.addEventListener('click', function() {
    if (helpOpen) toggleHelp();
});
document.getElementById('pause-resume')?.addEventListener('click', function() {
    if (pauseOpen) togglePause();
});
document.getElementById('pause-help')?.addEventListener('click', function() {
    if (pauseOpen) togglePause();
    toggleHelp();
});
document.getElementById('pause-respawn')?.addEventListener('click', function() {
    if (pauseOpen) togglePause();
    const newSpawn = findSpawnPosition();
    world.clearTreesAround(Math.floor(newSpawn.x / BLOCK_SIZE), Math.floor(newSpawn.z / BLOCK_SIZE), Math.ceil(7 / BLOCK_SIZE));
    player.position.set(newSpawn.x, newSpawn.y, newSpawn.z);
    player.velocity.set(0, 0, 0);
    player.onGround = true;
});
document.getElementById('pause-restart')?.addEventListener('click', function() {
    location.reload();
});
document.getElementById('pause-change-world')?.addEventListener('click', function() {
    sessionStorage.removeItem('selectedWorld');
    location.reload();
});

window.addEventListener('keydown', function(e) {
    if (e.code === 'F5' && player.locked) {
        aerial = !aerial;
        const hint = document.getElementById('aerial-hint');
        if (hint) hint.style.display = aerial ? 'block' : 'none';
        if (aerial) camera.position.set(player.position.x, player.position.y + 34 * BLOCK_SIZE, player.position.z);
    }
    if (e.code === 'KeyM' && player.locked) {
        toggleBigMap();
    }
    if ((e.code === 'Equal' || e.code === 'NumpadAdd') && player.locked) {
        minimapZoom = Math.min(4, minimapZoom * 2);
    }
    if ((e.code === 'Minus' || e.code === 'NumpadSubtract') && player.locked) {
        minimapZoom = Math.max(0.5, minimapZoom / 2);
    }
    if (e.code === 'KeyH') {
        if (!pauseOpen) toggleHelp();
    }
    if (e.code === 'KeyF' && player.locked) {
        if (window.__dialogueActive) {
            onInteract(player.position);
        } else if (isPlayerNearNPC(player.position)) {
            onInteract(player.position);
        }
    }
    if (e.code === 'Escape') {
        if (helpOpen) { toggleHelp(); return; }
        if (bigMapOpen) { toggleBigMap(); return; }
        if (window.__dialogueActive) { onInteract(player.position); return; }
        if (player.locked) togglePause();
        else if (pauseOpen) togglePause();
    }
});

function update(dt) {
    if (pauseOpen || helpOpen) { drawMinimap(world, player); drawMinimapOverlay(player); return; }
    updateDayNight(dt);
    const playerBiome = getBiome(Math.floor(player.position.x / BLOCK_SIZE), Math.floor(player.position.z / BLOCK_SIZE));
    updateWeather(dt, camera.position, dayTime, DAY_CYCLE_SECONDS, playerBiome);
    if (bigMapOpen) {
        drawMinimap(world, player);
        drawMinimapOverlay(player);
        updateBigMapIfNeeded();
        return;
    }
    const dx = (Input.keys.KeyD ? 1 : 0) - (Input.keys.KeyA ? 1 : 0);
    const dz = (Input.keys.KeyW ? 1 : 0) - (Input.keys.KeyS ? 1 : 0);

    if (aerial) {
        _afw.set(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
        _art.set(-_afw.z, 0, _afw.x);
        _amv.set(0, 0, 0);
        _amv.addScaledVector(_afw, dz).addScaledVector(_art, dx);
        let speed = 26;
        if (Input.keys.ShiftLeft || Input.keys.ShiftRight) speed = 70;
        if (_amv.length() > 0) _amv.normalize().multiplyScalar(speed);
        const vUp = (Input.keys.Space ? 1 : 0) - (Input.keys.KeyC ? 1 : 0);
        camera.position.addScaledVector(_amv, dt);
        camera.position.y += vUp * speed * 0.8 * dt;
        camera.position.y = Math.max(6, camera.position.y);
        camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ');
        world.update(camera.position);
        doRaycast();
        updateBreak(dt);
        drawMinimap(world, player);
        drawMinimapOverlay(player);
        return;
    }

    player.move(world, dx, dz, !!Input.keys.Space, dt);
    camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ');
    world.update(player.position);
    doRaycast();
    updateBreak(dt);
    updateMobs(dt, world, scene, player.position);
    animatePlants(scene, performance.now() * 0.001);
    updateNPCHint(player.position);
    drawMinimap(world, player);
    drawMinimapOverlay(player);
    updateBigMapIfNeeded();
}

function updateNPCHint(playerPos) {
    let hint = document.getElementById('npc-hint');
    if (!hint) {
        hint = document.createElement('div');
        hint.id = 'npc-hint';
        hint.style.cssText = `
            position: fixed;
            bottom: 150px;
            left: 50%;
            transform: translateX(-50%);
            background: rgba(0, 0, 0, 0.7);
            color: #4a9eff;
            padding: 8px 16px;
            border-radius: 5px;
            font-family: Arial, sans-serif;
            font-size: 14px;
            display: none;
            z-index: 999;
        `;
        hint.textContent = 'Presiona F para hablar';
        document.body.appendChild(hint);
    }
    if (isPlayerNearNPC(playerPos) && !window.__dialogueActive) {
        hint.style.display = 'block';
    } else {
        hint.style.display = 'none';
    }
}

function animate(time) {
    requestAnimationFrame(animate);
    const dt = Math.min((time - Input.lastTime) / 1000, .05);
    Input.lastTime = time;
    update(dt);
    updateTools3D(dt, getInventory(), getSelSlot());
    renderer.render(scene, camera);
}

// ==================== RESIZE ====================
window.addEventListener('resize', function() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

// ==================== START ====================
animate(performance.now());
