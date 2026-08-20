// ==================== NATURE: vegetación y decoración low-poly estilizada ====================
// Filosofía "Mundo Ilustrado":
//  - La vegetación NO es uniforme: usa ruido de zonas (bosque/pradera/rocoso) y agrupaciones.
//  - Los árboles se agrupan en bosques con claros; cada vistazo "respira".
//  - La decoración se coloca por parches (agrupaciones naturales), nunca bloque a bloque uniforme.
import { BLOCK } from './blocks.js';

export const CHUNK_SIZE = 16;
export const CHUNK_HEIGHT = 64;

export function hash(x, y) {
    let h = x * 374761393 + y * 668265263;
    h = (h ^ (h >> 13)) * 1274126177;
    return h ^ (h >> 16);
}

// PRNG determinista por semilla
function rng(hh) {
    let s = hh >>> 0 || 1;
    return function() {
        s = (s + 0x6D2B79F5) | 0;
        let t = Math.imul(s ^ (s >>> 15), 1 | s);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function hex(h) { return [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255]; }
function lerp(a, b, t) { return a + (b - a) * t; }
function lerpC(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }
function shade(c, f) { return [c[0] * f, c[1] * f, c[2] * f]; }

// ==================== RUIDO DE ZONA (determinista) ====================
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

// "Boscosidad" 0..1. Se evalúa en coordenadas de bloque del mundo.
export function forestness(wx, wz) {
    return octaveNoise(wx * 0.02, wz * 0.02, 3);
}
// "Rocosidad" 0..1 (bases pedregosas / laderas).
function rockiness(wx, wz) {
    return octaveNoise(wx * 0.024 + 40.5, wz * 0.024 - 17.3, 3);
}

// ==================== PALETAS ====================
const WOOD = {
    normal: [hex(0x7a5638), hex(0x52371f)],
    light:  [hex(0xd8d3c6), hex(0x9c9a8f)],   // abedul
    dark:   [hex(0x4a301a), hex(0x2b1a0c)],
    dead:   [hex(0x72665a), hex(0x403a34)],   // seco/gris
};
const LEAF = {
    normal: [hex(0x3e8f3e), hex(0x2c7032), hex(0x1f4d1f)],
    dark:   [hex(0x25543a), hex(0x19422c), hex(0x0f2f1e)],  // pino
    light:  [hex(0x73a94a), hex(0x568a3a), hex(0x3f7230)],
    pink:   [hex(0xe88db0), hex(0xdd6f9e), hex(0xcf5f92)],  // cerezo
    weep:   [hex(0x6aa85a), hex(0x4f8a48), hex(0x3c6f3a)],  // sauce
    dead:   [hex(0x8a7a5a), hex(0x6f634a), hex(0x5a503c)],  // seco
};

// ==================== ESPECIES ====================
// form: round (boscoso), crown (abedul), cone (pino), weeping (sauce), bare (seco)
const SPECIES = [
    { name: 'oak',    wood: 'normal', leaf: 'normal', form: 'round',   trunk: [5, 11], rFactor: 0.5,  clump: [7, 10], spread: 0.9,  canopy: [0.5, 0.7],  foliage: [200, 400] },
    { name: 'pine',   wood: 'normal', leaf: 'dark',   form: 'cone',    trunk: [7, 15], rFactor: 0.4,  clump: [9, 13], spread: 0.7,  canopy: [0.55, 0.8], foliage: [220, 420] },
    { name: 'birch',  wood: 'light',  leaf: 'light',  form: 'crown',   trunk: [5, 9],  rFactor: 0.28, clump: [5, 8],  spread: 0.75, canopy: [0.55, 0.75], foliage: [120, 200] },
    { name: 'cherry', wood: 'normal', leaf: 'pink',   form: 'round',   trunk: [4, 8],  rFactor: 0.45, clump: [7, 10], spread: 0.95, canopy: [0.44, 0.6],  foliage: [150, 280] },
    { name: 'willow', wood: 'normal', leaf: 'weep',   form: 'weeping', trunk: [5, 9],  rFactor: 0.42, clump: [10, 14], spread: 1.0, canopy: [0.6, 0.8],   foliage: [140, 250] },
    { name: 'dead',   wood: 'dead',   leaf: 'dead',   form: 'bare',    trunk: [5, 9],  rFactor: 0.36, clump: [1, 3],  spread: 0.7,  canopy: [0.62, 0.88], foliage: [0, 0] },
];

export function pickSpecies(hh) {
    const r = Math.abs(hh) % 100;
    if (r < 31) return 0;   // roble 31%
    if (r < 53) return 1;   // pino 22%
    if (r < 66) return 2;   // abedul 13%
    if (r < 78) return 3;   // cerezo 12%
    if (r < 90) return 4;   // sauce 12%
    return 5;               // seco 10%
}

// Meta-datos por árbol. El PRIMER rnd() (la altura del tronco) coincide con buildTreeGeometry
// para que el tronco voxel (colisión) y la malla tengan la misma altura.
export function treeMeta(hh) {
    const sp = SPECIES[pickSpecies(hh)];
    const rnd = rng(hh);
    const juv = (Math.abs(hh) % 9) < 2;                     // ~22% jóvenes
    let trunkH = sp.trunk[0] + Math.floor(rnd() * (sp.trunk[1] - sp.trunk[0] + 1));
    if (juv) trunkH = Math.max(3, Math.round(trunkH * 0.62));
    return {
        species: sp.name,
        form: sp.form,
        juv: juv,
        trunkH: trunkH,
        wood: sp.wood,
        leaf: sp.leaf,
        woodBlock: (sp.wood === 'dark' || sp.wood === 'dead') ? BLOCK.OAK_LOG_DARK : BLOCK.OAK_LOG
    };
}

// ==================== MATERIAL COMPARTIDO ====================
let _mat = null;
export function getNatureMaterial() {
    if (!_mat) {
        _mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide });
    }
    return _mat;
}

// ==================== FUSIÓN DE GEOMETRÍAS (con color por vértice) ====================
function mergeGeoms(parts) {
    const pos = [], nrm = [], clr = [], idx = [];
    let off = 0;
    const tmp = new THREE.Vector3();
    for (const p of parts) {
        const g = p.geo;
        const P = g.getAttribute('position').array;
        const N = g.getAttribute('normal').array;
        const nv = P.length / 3;
        const m = p.matrix;
        for (let i = 0; i < nv; i++) {
            tmp.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]).applyMatrix4(m);
            const c = p.colorFn ? p.colorFn(tmp.x, tmp.y, tmp.z) : p.color;
            pos.push(tmp.x, tmp.y, tmp.z);
            nrm.push(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]);
            clr.push(c[0], c[1], c[2]);
        }
        const I = g.getIndex();
        if (I) {
            for (let i = 0; i < I.count; i++) idx.push(I.getX(i) + off);
        } else {
            for (let i = 0; i < nv; i++) idx.push(off + i);
        }
        off += nv;
    }
    if (!pos.length) return null;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(clr, 3));
    geo.setIndex(idx);
    return geo;
}

function rquat(rnd) {
    return new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd() * Math.PI * 2, rnd() * Math.PI * 2, rnd() * Math.PI * 2));
}

function leafTone(leafName, rnd) {
    const arr = LEAF[leafName];
    return arr[Math.floor(rnd() * arr.length)];
}
function leafColorFn(tone) {
    return function(x, y) {
        const f = 0.88 + y * 0.1 + Math.abs(x % 3) * 0.02;
        return shade(tone, f);
    };
}

// ==================== CONSTRUCTOR DE ÁRBOL ORGÁNICO ====================
// Geometría local: tronco sobre y=0, eje en XZ=(0,0). El primer rnd() (altura de tronco)
// debe coincidir con treeMeta para mantener el tronco voxel y la malla a la misma altura.
export function buildTreeGeometry(hh, scale) {
    scale = scale || 1;
    const rnd = rng(hh);
    const sp = SPECIES[pickSpecies(hh)];
    const juv = (Math.abs(hh) % 9) < 2;
    let trunkH = sp.trunk[0] + Math.floor(rnd() * (sp.trunk[1] - sp.trunk[0] + 1));
    if (juv) trunkH = Math.max(3, Math.round(trunkH * 0.62));

    const tR = sp.rFactor * (0.8 + rnd() * 0.4) * scale;       // grosor ±20%
    const leanX = (rnd() * 2 - 1) * 0.045;                     // inclinación ≤ ~5°
    const leanZ = (rnd() * 2 - 1) * 0.045;
    const canopyR = trunkH * sp.rFactor * (0.85 + rnd() * 0.3) * scale;  // diámetro copa ±30%
    const canopyH = lerp(sp.canopy[0], sp.canopy[1], rnd());
    const rootM = new THREE.Matrix4().makeRotationX(leanX).multiply(new THREE.Matrix4().makeRotationZ(leanZ));
    const wood = WOOD[sp.wood], w0 = wood[0], w1 = wood[1];
    const H = trunkH * scale;
    const parts = [];

    // --- TRONCO segmentado con curvas, ensanchamiento y raíces ---
    const nSeg = 5 + Math.floor(rnd() * 2);   // 5-6 segmentos
    const baseR = tR * 1.15;                    // ensanchamiento en base
    const topR = tR * 0.88;                     // adelgazamiento arriba
    let prevX = 0, prevZ = 0, curY = 0;
    const segH = H / nSeg;
    // factores de curvatura (acumulativo)
    const curveX = (rnd() - 0.5) * 0.08;
    const curveZ = (rnd() - 0.5) * 0.08;
    for (let i = 0; i < nSeg; i++) {
        const t = i / nSeg;
        const r = lerp(baseR, topR, t);
        const rTop = lerp(baseR, topR, t + 1 / nSeg);
        // curvatura suave (seno)
        const dx = Math.sin(t * Math.PI) * curveX * H;
        const dz = Math.sin(t * Math.PI) * curveZ * H;
        const nextX = prevX + dx * (segH / H);
        const nextZ = prevZ + dz * (segH / H);
        const midX = (prevX + nextX) / 2;
        const midZ = (prevZ + nextZ) / 2;
        const midY = curY + segH / 2;
        const trGeo = new THREE.CylinderGeometry(rTop, r, segH, 7, 1);
        const trM = new THREE.Matrix4().makeTranslation(midX, midY, midZ);
        parts.push({
            geo: trGeo, matrix: rootM.clone().multiply(trM),
            colorFn: function(x, y) { return shade(lerpC(w0, w1, Math.min(1, Math.max(0, y / H))), 0.93 + (y / H) * 0.12); }
        });
        prevX = nextX; prevZ = nextZ; curY += segH;
    }

    // --- RAÍCES visibles en la base (3-5 raíces) ---
    const nRoots = 3 + Math.floor(rnd() * 3);
    for (let i = 0; i < nRoots; i++) {
        const ang = (i / nRoots) * Math.PI * 2 + rnd() * 0.6;
        const rootLen = baseR * (1.5 + rnd() * 0.8);
        const rootR = baseR * (0.3 + rnd() * 0.15);
        const dir = new THREE.Vector3(Math.cos(ang), -0.35, Math.sin(ang)).normalize();
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
        const rootGeo = new THREE.CylinderGeometry(rootR * 0.4, rootR, rootLen, 5, 1);
        const offset = new THREE.Vector3(Math.cos(ang) * baseR * 0.5, 0.15, Math.sin(ang) * baseR * 0.5);
        const rootM2 = new THREE.Matrix4().compose(offset, q, new THREE.Vector3(1, 1, 1));
        parts.push({ geo: rootGeo, matrix: rootM.clone().multiply(rootM2), color: w1 });
    }

    if (sp.form === 'bare') buildBare(parts, rnd, rootM, H, canopyR, tR, leafTone(sp.leaf, rnd));
    else buildCanopy(parts, rnd, rootM, sp, H, canopyR, canopyH, tR, w1, leafTone(sp.leaf, rnd));

    return mergeGeoms(parts);
}

// ==================== SOLO COPA (sin tronco orgánico) ====================
// Genera únicamente las ramas y el follaje. El tronco se mantiene como bloques voxel.
export function buildCanopyGeometry(hh, scale) {
    scale = scale || 1;
    const rnd = rng(hh);
    const sp = SPECIES[pickSpecies(hh)];
    const juv = (Math.abs(hh) % 9) < 2;
    let trunkH = sp.trunk[0] + Math.floor(rnd() * (sp.trunk[1] - sp.trunk[0] + 1));
    if (juv) trunkH = Math.max(3, Math.round(trunkH * 0.62));

    const tR = sp.rFactor * (0.8 + rnd() * 0.4) * scale;
    const leanX = (rnd() * 2 - 1) * 0.045;
    const leanZ = (rnd() * 2 - 1) * 0.045;
    const canopyR = trunkH * sp.rFactor * (0.85 + rnd() * 0.3) * scale;
    const canopyH = lerp(sp.canopy[0], sp.canopy[1], rnd());
    const rootM = new THREE.Matrix4().makeRotationX(leanX).multiply(new THREE.Matrix4().makeRotationZ(leanZ));
    const w1 = WOOD[sp.wood][1];
    const H = trunkH * scale;
    const parts = [];

    if (sp.form === 'bare') buildBare(parts, rnd, rootM, H, canopyR, tR, leafTone(sp.leaf, rnd));
    else buildCanopy(parts, rnd, rootM, sp, H, canopyR, canopyH, tR, w1, leafTone(sp.leaf, rnd));

    return mergeGeoms(parts);
}

// ==================== FOLLAJE POR MASAS (volumen continuo) ====================
// La copa NO es un conjunto de poliedros grandes: es un volumen vegetal formado por
// cientos de racimos pequeños (120-300) de 8-20 caras, superpuestos y ligeramente
// irregulares. Método:
//   1) tronco + ramas principales (algunas sobresalen del follaje)
//   2) silueta general por especie (oval, cónica o irregular)
//   3) división en varias "masas" de follaje
//   4) relleno con muchos racimos pequeños (denso al centro, borde más ligero)
//   5) racimos exteriores para romper la simetría + huecos internos para la luz
function buildCanopy(parts, rnd, rootM, sp, H, canopyR, canopyH, tR, w1, tone) {
    // --- 1) ramas principales + subdivisiones secundarias ---
    const nBr = sp.form === 'crown' ? 1 + Math.floor(rnd() * 2) : 2 + Math.floor(rnd() * 3);
    for (let i = 0; i < nBr; i++) {
        const ang = rnd() * Math.PI * 2;
        const h0 = H * (canopyH - 0.08 + rnd() * 0.14);
        const len = canopyR * (0.55 + rnd() * 0.5);
        const up = (sp.form === 'cone' ? 0.22 : 0.1) + rnd() * 0.3;
        const dir = new THREE.Vector3(Math.cos(ang), up, Math.sin(ang)).normalize();
        const rA = tR * 0.85 * (0.85 + rnd() * 0.3), rB = rA * (0.3 + rnd() * 0.25);
        const bg = new THREE.CylinderGeometry(rB, rA, len, 6, 1);
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
        const start = new THREE.Vector3(0, h0, 0);
        const end = new THREE.Vector3().copy(start).addScaledVector(dir, len);
        const mid = new THREE.Vector3().copy(start).add(end).multiplyScalar(0.5);
        parts.push({ geo: bg, matrix: rootM.clone().multiply(new THREE.Matrix4().compose(mid, q, new THREE.Vector3(1, 1, 1))), colorFn: function(x, y) { return shade(w1, 0.9 + (y / len + 0.5) * 0.2); } });
        // subdivisiones secundarias (2-3 por rama principal)
        const nSub = 2 + Math.floor(rnd() * 2);
        for (let j = 0; j < nSub; j++) {
            const subT = 0.4 + rnd() * 0.5;   // posición a lo largo de la rama
            const subStart = new THREE.Vector3().copy(start).addScaledVector(dir, len * subT);
            const subAng = ang + (rnd() - 0.5) * 1.2;
            const subUp = (rnd() - 0.3) * 0.5;
            const subDir = new THREE.Vector3(Math.cos(subAng), subUp, Math.sin(subAng)).normalize();
            const subLen = len * (0.25 + rnd() * 0.2);
            const subR = rB * (0.5 + rnd() * 0.3);
            const subGeo = new THREE.CylinderGeometry(subR * 0.4, subR, subLen, 5, 1);
            const subQ = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), subDir);
            const subMid = new THREE.Vector3().copy(subStart).addScaledVector(subDir, subLen * 0.5);
            parts.push({ geo: subGeo, matrix: rootM.clone().multiply(new THREE.Matrix4().compose(subMid, subQ, new THREE.Vector3(1, 1, 1))), color: w1 });
        }
    }
    // ramas bajas del pino que caen
    if (sp.form === 'cone') {
        for (let i = 0; i < 3 + Math.floor(rnd() * 2); i++) {
            const ang = rnd() * Math.PI * 2;
            const d = new THREE.Vector3(Math.cos(ang), -0.5 - rnd() * 0.4, Math.sin(ang)).normalize();
            const len = canopyR * (0.25 + rnd() * 0.2);
            const start = new THREE.Vector3(0, H * 0.28, 0);
            const mid = new THREE.Vector3().copy(start).addScaledVector(d, len * 0.5);
            const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
            parts.push({ geo: new THREE.CylinderGeometry(0.05, 0.12, len, 6, 1), matrix: rootM.clone().multiply(new THREE.Matrix4().compose(mid, q, new THREE.Vector3(1, 1, 1))), color: w1 });
        }
    }

    // --- 2+3) silueta dividida en masas de follaje ---
    const masses = buildFoliageMasses(sp, rnd, H, canopyR);
    const yc = H * canopyH;
    const sizeFactor = Math.max(0.6, Math.min(1.3, canopyR / 3.4));
    let count = Math.round((sp.foliage[0] + rnd() * (sp.foliage[1] - sp.foliage[0])) * sizeFactor);
    count = Math.max(120, Math.min(500, count));   // 120-500 módulos por copa (spec: 120-180 pequeño, 180-280 medio, 300-500 grande)
    const clR = clamp(0.16, 0.3, canopyR * 0.07);   // módulo ~0.16-0.30 (3-6% del radio de copa)

    // --- 4) relleno con módulos de follaje que se solapan 15-30% ---
    // Colocación en malla 3D con jitter para garantizar conectividad
    const pts = [];
    const spacing = clR * 1.6;   // 20% solapamiento (distancia = 1.6× radio)
    // dimensiones de la malla según elipsaide de copa
    const ex = canopyR * 0.75, ey = H * 0.28;
    const nx = Math.ceil(ex * 2 / spacing), ny = Math.ceil(ey * 2 / spacing), nz = Math.ceil(ex * 2 / spacing);
    for (let ix = -nx; ix <= nx; ix++) for (let iy = -ny; iy <= ny; iy++) for (let iz = -nz; iz <= nz; iz++) {
        // punto de malla con jitter
        const jx = (ix + (rnd() - 0.5) * 0.4) * spacing;
        const jy = (iy + (rnd() - 0.5) * 0.4) * spacing;
        const jz = (iz + (rnd() - 0.5) * 0.4) * spacing;
        const px = jx, py = yc + jy, pz = jz;
        // verificar que está dentro del elipsoide de copa
        const r = Math.sqrt((px / ex) ** 2 + ((py - yc) / ey) ** 2 + (pz / ex) ** 2);
        if (r > 1.05) continue;   // margen fino para bordes
        // densidad decreciente hacia el borde
        if (r > 0.6 && rnd() < (r - 0.6) * 0.6) continue;
        // huecos internos para la luz
        if (r < 0.35 && rnd() < 0.1) continue;
        pts.push({ x: px, y: py, z: pz, r });
    }
    // limitar al conteo objetivo
    while (pts.length > count) pts.splice(Math.floor(rnd() * pts.length), 1);
    for (const p of pts) addCluster(parts, rnd, rootM, p, clR, tone, H, yc);

    // --- 5) racimos exteriores para romper la silueta (conectados a la masa) ---
    const nOut = Math.round(pts.length * 0.06);
    for (let i = 0; i < nOut; i++) {
        const a = rnd() * Math.PI * 2;
        const r = canopyR * (1.0 + rnd() * 0.14);
        const y = yc + (rnd() - 0.3) * H * 0.25;
        addCluster(parts, rnd, rootM, { x: Math.cos(a) * r, y, z: Math.sin(a) * r, r: 1.05 }, clR * (1 + rnd() * 0.15), tone, H, yc);
    }
}

function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

// Masas de follaje que dividen la silueta (rompen la forma esférica perfecta).
function buildFoliageMasses(sp, rnd, H, canopyR) {
    const masses = [];
    const n = sp.form === 'crown' ? 3 : 4 + Math.floor(rnd() * 3);
    for (let k = 0; k < n; k++) {
        const ang = (k / n) * Math.PI * 2 + rnd() * 0.9;
        const radM = (k === 0 ? 0 : 0.18 + rnd() * 0.35) * canopyR;
        masses.push({ x: Math.cos(ang) * radM, z: Math.sin(ang) * radM, dy: (rnd() - 0.5) * H * 0.16 });
    }
    return masses;
}

// Punto dentro de la silueta de la copa. Devuelve {x,y,z,r} con r normalizado 0..1+ (borde).
function sampleCanopyPoint(sp, rnd, H, R, yc, masses) {
    if (sp.form === 'cone') {
        const y = H * (0.32 + rnd() * 0.66);
        const t = (y - H * 0.32) / (H * 0.66);
        const mr = R * (1 - t * 0.78);
        const rad = Math.sqrt(rnd()) * mr * 0.96;
        const ang = rnd() * Math.PI * 2;
        return { x: Math.cos(ang) * rad, y, z: Math.sin(ang) * rad, r: rad / mr };
    }
    if (sp.form === 'weeping') {
        if (rnd() < 0.55) {
            const m = masses[Math.floor(rnd() * masses.length)];
            const a = rnd() * Math.PI * 2, b = Math.acos(2 * rnd() - 1), s = Math.cbrt(rnd());
            const x = m.x + s * R * 0.85 * Math.sin(b) * Math.cos(a);
            const z = m.z + s * R * 0.85 * Math.sin(b) * Math.sin(a);
            const y = yc + s * H * 0.22 * Math.cos(b);
            return { x, y, z, r: Math.sqrt((x / R) * (x / R) + (z / R) * (z / R) + ((y - yc) / (H * 0.26)) * ((y - yc) / (H * 0.26))) };
        }
        const y = H * (0.26 + rnd() * 0.34);
        const rad = Math.sqrt(rnd()) * R * 0.5;
        const ang = rnd() * Math.PI * 2;
        return { x: Math.cos(ang) * rad, y, z: Math.sin(ang) * rad, r: rad / (R * 0.5) };
    }
    // round / crown: elipsoide (más ancho que alto) dividido en masas
    const m = masses[Math.floor(rnd() * masses.length)];
    const ex = R * 0.78, ey = H * (sp.form === 'crown' ? 0.22 : 0.28);
    const a = rnd() * Math.PI * 2, b = Math.acos(2 * rnd() - 1), s = Math.cbrt(rnd());
    const x = m.x + s * ex * Math.sin(b) * Math.cos(a);
    const z = m.z + s * ex * Math.sin(b) * Math.sin(a);
    const y = yc + m.dy + s * ey * Math.cos(b);
    return { x, y, z, r: Math.sqrt((x / ex) * (x / ex) + (z / ex) * (z / ex) + ((y - yc) / ey) * ((y - yc) / ey)) };
}

// Un racimo pequeño de hojas (8-20 caras, irregular, compacto, color con iluminación).
function addCluster(parts, rnd, rootM, p, clR, tone, H, yc) {
    const g = rnd() < 0.5
        ? new THREE.IcosahedronGeometry(clR * (0.8 + rnd() * 0.35), 0)      // 20 caras
        : new THREE.DodecahedronGeometry(clR * (0.82 + rnd() * 0.3), 0);    // 12 caras
    const sx = 0.85 + rnd() * 0.4, sy = 0.75 + rnd() * 0.45, sz = 0.85 + rnd() * 0.4;
    // iluminación: borde más claro, centro más oscuro + variación por racimo
    const edge = clamp01((p.r - 0.3) / 0.7);
    const toneC = shade(tone, 0.76 + edge * 0.32 + rnd() * 0.08);
    const m = new THREE.Matrix4().compose(new THREE.Vector3(p.x, p.y, p.z), rquat(rnd), new THREE.Vector3(sx, sy, sz));
    parts.push({
        geo: g, matrix: rootM.clone().multiply(m),
        colorFn: function(x, y2) { return shade(toneC, 0.92 + (y2 / H) * 0.14); }
    });
}

// Árbol seco: ramas desnudas, pocas hojas secas.
function buildBare(parts, rnd, rootM, H, canopyR, tR, tone) {
    const w1 = WOOD.dead[1];
    const nBr = 2 + Math.floor(rnd() * 3);
    for (let i = 0; i < nBr; i++) {
        const ang = rnd() * Math.PI * 2;
        const h0 = H * (0.4 + rnd() * 0.4);
        const len = canopyR * (0.3 + rnd() * 0.4);
        const up = rnd() * 0.3;
        const dir = new THREE.Vector3(Math.cos(ang), up, Math.sin(ang)).normalize();
        const rA = tR * 0.5 * (0.8 + rnd() * 0.3), rB = rA * 0.35;
        const bg = new THREE.CylinderGeometry(rB, rA, len, 5, 1);
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
        const start = new THREE.Vector3(0, h0, 0);
        const end = new THREE.Vector3().copy(start).addScaledVector(dir, len);
        const mid = new THREE.Vector3().copy(start).add(end).multiplyScalar(0.5);
        parts.push({ geo: bg, matrix: rootM.clone().multiply(new THREE.Matrix4().compose(mid, q, new THREE.Vector3(1, 1, 1))), color: w1 });
        if (rnd() < 0.4) {
            parts.push({ geo: new THREE.IcosahedronGeometry(canopyR * 0.1, 0), matrix: rootM.clone().multiply(new THREE.Matrix4().compose(end, rquat(rnd), new THREE.Vector3(1, 1, 1))), colorFn: leafColorFn(tone) });
        }
    }
    if (rnd() < 0.6) {
        parts.push({ geo: new THREE.IcosahedronGeometry(canopyR * 0.12, 0), matrix: rootM.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(0, H * 0.8, 0), rquat(rnd), new THREE.Vector3(1, 1, 1))), colorFn: leafColorFn(tone) });
    }
}

// ====================
// AGRUPACIÓN DE BOSQUES: cada "parche" 8x8 puede ser un bosquete (2-6 árboles) con claros.
// En praderas, quedar limpio salvo algún solitario esporádico.
// Devuelve array de {x, z} en coords locales del parche [0,7].
// ====================
export function patchGrove(px, pz) {
    const rnd = rng(hash(px * 7919 + 7, pz * 104729 + 3));
    const f = forestness(px * 8 + 4, pz * 8 + 4);
    const roll = rnd();
    let n;
    if (f > 0.62) n = 2 + Math.floor(rnd() * 3);        // bosque: 2-4
    else if (f > 0.42) n = 1;                             // transición: 1
    else if (roll < 0.08) n = 1;                          // solitario esporádico en pradera
    else return [];
    const out = [];
    let tries = 0;
    while (out.length < n && tries < 60) {
        tries++;
        const lx = 1 + Math.floor(rnd() * 6);
        const lz = 1 + Math.floor(rnd() * 6);
        let ok = true;
        for (const s of out) {
            const dx = s.x - lx, dz = s.z - lz;
            if (dx * dx + dz * dz < 6.25) { ok = false; break; }   // separación mínima ~2.5
        }
        if (ok) out.push({ x: lx, z: lz });
    }
    return out;
}

// ====================
// DECORACIÓN POR CHUNK (parches de 4x4, agrupaciones naturales)
// Distribuciones objetivo en pradera: 35% limpio / 25% césped corto / 15% flores /
// 10% arbustos / 10% rocas / 5% especiales. El bosque y lo rocoso cambian la mezcla.
// ====================
const FLOWER_SPECS = [
    { color: 0xffe14d, h: [0.5, 0.7], petals: 5, s: 0.17 },  // amarilla
    { color: 0xe0556a, h: [0.35, 0.55], petals: 5, s: 0.14 },// rosa
    { color: 0xa55ae0, h: [0.55, 0.8], petals: 6, s: 0.16 }, // morada
    { color: 0xffffff, h: [0.3, 0.5], petals: 4, s: 0.12 },  // margarita blanca
    { color: 0xd94a3a, h: [0.4, 0.6], petals: 5, s: 0.15 },  // roja (aislada)
];
const FLOWER_CLUSTERS = [
    { n: 3, c: 3 }, { n: 2, c: 0 }, { n: 5, c: 3 }, { n: 1, c: 4 },
    { n: 4, c: 0 }, { n: 3, c: 2 }, { n: 2, c: 3 }, { n: 4, c: 1 },
];

function surfaceY(world, wx, wz) {
    for (let y = CHUNK_HEIGHT - 1; y > 0; y--) {
        if (world.getBlock(wx, y, wz) !== BLOCK.AIR) return y;
    }
    return -1;
}

export function buildChunkDecor(world, cx, cz) {
    return null; // Sin decoración flotante - todo es bloques voxel
}

// Celdas de hierba de un parche, en coords LOCALES de chunk (lx,lz) e y de superficie (gy).
function patchCells(world, cx, cz, px, pz) {
    const x0 = cx * 16, z0 = cz * 16;
    const cells = [];
    for (let gx = 0; gx < 4; gx++) for (let gz = 0; gz < 4; gz++) {
        const wx = px * 4 + gx, wz = pz * 4 + gz;
        if (wx < x0 || wx > x0 + 15 || wz < z0 || wz > z0 + 15) continue;
        const gy = surfaceY(world, wx, wz);
        if (gy < 0 || (world.getBlock(wx, gy, wz) !== BLOCK.GRASS && world.getBlock(wx, gy, wz) !== BLOCK.GRASS_WITH_PASTO)) continue;
        cells.push({ lx: wx - x0, lz: wz - z0, gy: gy });
    }
    return cells;
}

function placePatch(parts, world, cx, cz, px, pz, rnd, f, rk) {
    const cells = patchCells(world, cx, cz, px, pz);
    if (!cells.length) return;

    if (f > 0.58) {
        for (const c of cells) {
            const p = rnd();
            if (p < 0.12) addFern(parts, c, rnd);
            else if (p < 0.18) addMushroom(parts, c, rnd);
            else if (p < 0.24) addFallenLeaves(parts, c, rnd);
            else if (p < 0.27) addRock(parts, c.lx, c.gy + 1, c.lz, rnd, 0.3 + rnd() * 0.15);
        }
        return;
    }

    const r = rnd() * 100;
    let kind;
    if (r < 35) kind = 'clean';
    else if (r < 60) kind = 'grass';
    else if (r < 75) kind = 'flowers';
    else if (r < 84) kind = 'shrubs';
    else if (r < 95) kind = 'rocks';
    else kind = 'special';

    if (rk > 0.62 && kind !== 'special') kind = 'rocks';   // laderas pedregosas

    switch (kind) {
        case 'flowers': placeFlowers(parts, cells, rnd); break;
        case 'shrubs': placeShrubs(parts, cells, rnd); break;
        case 'rocks': placeRocks(parts, cells, rnd); break;
        case 'special': placeSpecial(parts, cells, rnd); break;
        case 'grass': placeGrassBlock(parts, cells, rnd); break;
        // clean: nada -> césped limpio que deja respirar
    }
}

function addGrass(parts, x, y, z, rnd, n, h) {
    const base = hex(0x3e8f3e);
    for (let i = 0; i < n; i++) {
        const hh = h[0] + rnd() * (h[1] - h[0]);
        const ang = rnd() * Math.PI * 2;
        const lean = (rnd() * 2 - 1) * 0.5;
        const g = new THREE.PlaneGeometry(0.06, hh);
        const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y + hh / 2, z),
            new THREE.Quaternion().setFromEuler(new THREE.Euler(lean, ang, 0)), new THREE.Vector3(1, 1, 1));
        parts.push({ geo: g, matrix: m, color: shade(base, 0.9 + rnd() * 0.25) });
    }
}

// Césped alto (hojas más anchas y altas)
function addTallGrass(parts, x, y, z, rnd) {
    const base = hex(0x4a9a4a);
    const n = 3 + Math.floor(rnd() * 3);
    for (let i = 0; i < n; i++) {
        const hh = 0.5 + rnd() * 0.4;
        const ang = rnd() * Math.PI * 2;
        const lean = (rnd() * 2 - 1) * 0.4;
        const w = 0.08 + rnd() * 0.04;
        const g = new THREE.PlaneGeometry(w, hh);
        const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y + hh / 2, z),
            new THREE.Quaternion().setFromEuler(new THREE.Euler(lean, ang, 0)), new THREE.Vector3(1, 1, 1));
        parts.push({ geo: g, matrix: m, color: shade(base, 0.85 + rnd() * 0.3) });
    }
}

// Pequeñas flores (tallo + pétalos)
function addSmallFlower(parts, x, y, z, rnd) {
    const colors = [0xe88db0, 0xdd6f9e, 0xf5d033, 0xffffff, 0x9a59b6, 0xe74c3c];
    const color = colors[Math.floor(rnd() * colors.length)];
    const h = 0.25 + rnd() * 0.2;
    const stem = new THREE.CylinderGeometry(0.015, 0.02, h, 4, 1);
    parts.push({ geo: stem, matrix: new THREE.Matrix4().makeTranslation(x, y + h / 2, z), color: hex(0x2a7a2a) });
    // pétalos
    const pc = hex(color);
    const top = y + h;
    for (let i = 0; i < 5; i++) {
        const ang = i / 5 * Math.PI * 2 + rnd() * 0.3;
        const px = x + Math.cos(ang) * 0.06;
        const pz = z + Math.sin(ang) * 0.06;
        const petal = new THREE.PlaneGeometry(0.05, 0.08);
        const m = new THREE.Matrix4().compose(new THREE.Vector3(px, top + 0.02, pz),
            new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.4, ang, 0)), new THREE.Vector3(1, 1, 1));
        parts.push({ geo: petal, matrix: m, color: pc });
    }
    // centro
    parts.push({ geo: new THREE.IcosahedronGeometry(0.025, 0), matrix: new THREE.Matrix4().makeTranslation(x, top + 0.01, z), color: hex(0xf5d033) });
}

// Hojas caídas (planos en el suelo)
function addFallenLeaf(parts, x, y, z, rnd) {
    const colors = [0x8a7a5a, 0x6f634a, 0xa08060, 0x7a6a4a];
    const color = colors[Math.floor(rnd() * colors.length)];
    const ang = rnd() * Math.PI * 2;
    const sz = 0.08 + rnd() * 0.06;
    const g = new THREE.PlaneGeometry(sz, sz * 0.7);
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y + 0.005, z),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, ang, 0)), new THREE.Vector3(1, 1, 1));
    parts.push({ geo: g, matrix: m, color: hex(color) });
}

// Brotes (cilindros pequeños)
function addSprout(parts, x, y, z, rnd) {
    const h = 0.12 + rnd() * 0.1;
    const r = 0.012 + rnd() * 0.008;
    const geo = new THREE.CylinderGeometry(r * 0.5, r, h, 4, 1);
    parts.push({ geo, matrix: new THREE.Matrix4().makeTranslation(x, y + h / 2, z), color: hex(0x5a9a3a) });
    // hoja tiny
    if (rnd() < 0.6) {
        const leaf = new THREE.PlaneGeometry(0.04, 0.03);
        const m = new THREE.Matrix4().compose(new THREE.Vector3(x + 0.02, y + h, z),
            new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.3, rnd() * Math.PI, 0)), new THREE.Vector3(1, 1, 1));
        parts.push({ geo: leaf, matrix: m, color: hex(0x4a8a2a) });
    }
}

// Pequeñas piedras
function addSmallStone(parts, x, y, z, rnd) {
    const sz = 0.04 + rnd() * 0.04;
    const colors = [0x808080, 0x7a7a7a, 0x8a8a8a, 0x6a6a6a];
    const color = colors[Math.floor(rnd() * colors.length)];
    const geo = new THREE.IcosahedronGeometry(sz, 0);
    const sx = 0.8 + rnd() * 0.4, sy = 0.5 + rnd() * 0.3, sz2 = 0.8 + rnd() * 0.4;
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y + sz * 0.3, z),
        rquat(rnd), new THREE.Vector3(sx, sy, sz2));
    parts.push({ geo, matrix: m, color: hex(color) });
}

// Musgo (planos verdes oscuros en el suelo)
function addMoss(parts, x, y, z, rnd) {
    const n = 2 + Math.floor(rnd() * 2);
    for (let i = 0; i < n; i++) {
        const ox = (rnd() - 0.5) * 0.15;
        const oz = (rnd() - 0.5) * 0.15;
        const sz = 0.06 + rnd() * 0.04;
        const g = new THREE.PlaneGeometry(sz, sz);
        const m = new THREE.Matrix4().compose(new THREE.Vector3(x + ox, y + 0.003, z + oz),
            new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, rnd() * Math.PI, 0)), new THREE.Vector3(1, 1, 1));
        parts.push({ geo: g, matrix: m, color: shade(hex(0x2a5a2a), 0.9 + rnd() * 0.2) });
    }
}

// Tierra expuesta (planos marrones)
function addExposedDirt(parts, x, y, z, rnd) {
    const sz = 0.08 + rnd() * 0.06;
    const g = new THREE.PlaneGeometry(sz, sz);
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y + 0.004, z),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, rnd() * Math.PI, 0)), new THREE.Vector3(1, 1, 1));
    parts.push({ geo: g, matrix: m, color: hex(0x8c6b3f) });
}

function placeGrass(parts, cells, rnd) {
    for (const c of cells) {
        const t = rnd();
        if (t < 0.4) addGrass(parts, c.lx, c.gy + 1, c.lz, rnd, 1 + Math.floor(rnd() * 2), [0.25, 0.42]);
        else if (t < 0.75) addGrass(parts, c.lx, c.gy + 1, c.lz, rnd, 2 + Math.floor(rnd() * 2), [0.35, 0.55]);
        else addGrass(parts, c.lx, c.gy + 1, c.lz, rnd, 3 + Math.floor(rnd() * 2), [0.55, 0.8]);
    }
}

// Sistema de césped mejorado: combinación de elementos por bloque con continuidad
function placeGrassBlock(parts, cells, rnd) {
    for (const c of cells) {
        const x = c.lx, y = c.gy + 1, z = c.lz;
        // hash del bloque para determinación local
        const blockHash = hash(Math.round(x * 100), Math.round(z * 100));
        const blockRnd = rng(blockHash);
        // densidad suave basada en posición (crea manchas)
        const wx = c.lx + (rnd() - 0.5) * 0.3;
        const wz = c.lz + (rnd() - 0.5) * 0.3;
        const density = smoothNoise(wx * 0.3, wz * 0.3);
        // seleccionar combinación de elementos según densidad
        const combo = blockRnd();
        if (density < 0.3) {
            // zona baja: césped corto o nada
            if (combo < 0.4) addGrass(parts, x, y, z, blockRnd, 1, [0.15, 0.25]);
        } else if (density < 0.5) {
            // zona media: césped medio
            if (combo < 0.6) addGrass(parts, x, y, z, blockRnd, 2 + Math.floor(blockRnd() * 2), [0.25, 0.45]);
        } else if (density < 0.7) {
            // zona alta: césped alto + flores
            if (combo < 0.5) addTallGrass(parts, x, y, z, blockRnd);
            else if (combo < 0.7) addSmallFlower(parts, x, y, z, blockRnd);
            else addGrass(parts, x, y, z, blockRnd, 2, [0.3, 0.5]);
        } else {
            // zona muy alta: vegetación densa
            if (combo < 0.3) addTallGrass(parts, x, y, z, blockRnd);
            else if (combo < 0.5) addSmallFlower(parts, x, y, z, blockRnd);
            else if (combo < 0.65) addFallenLeaf(parts, x, y, z, blockRnd);
            else if (combo < 0.8) addSprout(parts, x, y, z, blockRnd);
            else addGrass(parts, x, y, z, blockRnd, 3, [0.35, 0.55]);
        }
    }
}

function addFlower(parts, x, y, z, rnd, spec, h) {
    const stem = new THREE.CylinderGeometry(0.02, 0.028, h, 4, 1);
    parts.push({ geo: stem, matrix: new THREE.Matrix4().makeTranslation(x, y + h / 2, z), color: hex(0x2a7a2a) });
    const pc = hex(spec.color);
    const top = y + h;
    for (let i = 0; i < spec.petals; i++) {
        const ang = i / spec.petals * Math.PI * 2 + rnd() * 0.3;
        const px = x + Math.cos(ang) * spec.s * 0.35;
        const pz = z + Math.sin(ang) * spec.s * 0.35;
        const petal = new THREE.PlaneGeometry(spec.s * 0.9, spec.s * 1.2);
        const m = new THREE.Matrix4().compose(new THREE.Vector3(px, top + spec.s * 0.3, pz),
            new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.5, ang, 0)), new THREE.Vector3(1, 1, 1));
        parts.push({ geo: petal, matrix: m, color: pc });
    }
    parts.push({ geo: new THREE.IcosahedronGeometry(spec.s * 0.4, 0), matrix: new THREE.Matrix4().makeTranslation(x, top + spec.s * 0.25, z), color: hex(0xd9a62a) });
}

function placeFlowers(parts, cells, rnd) {
    const pat = FLOWER_CLUSTERS[Math.floor(rnd() * FLOWER_CLUSTERS.length)];
    const spec = FLOWER_SPECS[pat.c];
    const used = [];
    const n = Math.min(pat.n, cells.length);
    for (let i = 0; i < n; i++) {
        const c = cells[i];
        used.push(c);
        const h = spec.h[0] + rnd() * (spec.h[1] - spec.h[0]);
        addFlower(parts, c.lx, c.gy + 1, c.lz, rnd, spec, h);
    }
    for (const c of cells) if (!used.includes(c) && rnd() < 0.4) addGrass(parts, c.lx, c.gy + 1, c.lz, rnd, 1, [0.2, 0.35]);
}

function placeShrubs(parts, cells, rnd) {
    const n = 1 + (cells.length > 6 && rnd() < 0.6 ? 1 : 0);
    for (let i = 0; i < n && i < cells.length; i++) {
        const c = cells[i];
        const base = hex(0x2a5a26);
        for (let b = 0; b < 3; b++) {
            const br = 0.2 + rnd() * 0.15;
            const ox = Math.max(0, Math.min(15, c.lx + (rnd() - 0.5) * 0.4));
            const oz = Math.max(0, Math.min(15, c.lz + (rnd() - 0.5) * 0.4));
            const g = new THREE.IcosahedronGeometry(br, 0);
            const m = new THREE.Matrix4().compose(new THREE.Vector3(ox, c.gy - 0.1 + br * 0.9, oz),
                rquat(rnd), new THREE.Vector3(1, 0.8 + rnd() * 0.3, 1));
            parts.push({ geo: g, matrix: m, colorFn: function(x, y) { return shade(base, 0.85 + y * 0.3); } });
        }
    }
}

function placeRocks(parts, cells, rnd) {
    const center = cells[Math.floor(rnd() * cells.length)];
    const n = 2 + Math.floor(rnd() * 3);
    const base = center.gy;
    for (let i = 0; i < n; i++) {
        const rr = 0.35 + rnd() * 0.3;
        const lx = Math.max(0.8, Math.min(14.2, center.lx + (rnd() - 0.5) * 2.0));
        const lz = Math.max(0.8, Math.min(14.2, center.lz + (rnd() - 0.5) * 2.0));
        addRock(parts, lx, base + 1, lz, rnd, rr);
    }
}

function addRock(parts, x, y, z, rnd, r) {
    const tone = hex([0x9a9a9a, 0x7d7d7d, 0x8a8a8a, 0x6f6f6f][Math.floor(rnd() * 4)]);
    const g = new THREE.IcosahedronGeometry(r, 0);
    const sx = 0.8 + rnd() * 0.5, sy = 0.5 + rnd() * 0.4, sz = 0.8 + rnd() * 0.5;
    const cy = r * 0.3 * sy;
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y + cy, z), rquat(rnd), new THREE.Vector3(sx, sy, sz));
    parts.push({ geo: g, matrix: m, colorFn: function(x2, y2) { return shade(tone, 0.88 + (y2 - cy) * 0.35); } });
}

function addFern(parts, c, rnd) {
    const n = 3 + Math.floor(rnd() * 2);
    const col = hex(0x2a6b2a);
    for (let i = 0; i < n; i++) {
        const ang = i / n * Math.PI * 2 + rnd() * 0.6;
        const h = 0.45 + rnd() * 0.35;
        const g = new THREE.PlaneGeometry(0.16, h);
        const lean = -0.5 - rnd() * 0.5;
        const m = new THREE.Matrix4().compose(new THREE.Vector3(c.lx, c.gy + h / 2, c.lz),
            new THREE.Quaternion().setFromEuler(new THREE.Euler(lean, ang, 0)), new THREE.Vector3(1, 1, 1));
        parts.push({ geo: g, matrix: m, color: col });
    }
}

function addMushroom(parts, c, rnd) {
    if (!c) return;
    const sh = 0.22 + rnd() * 0.18;
    const stem = new THREE.CylinderGeometry(0.045, 0.06, sh, 5, 1);
    parts.push({ geo: stem, matrix: new THREE.Matrix4().makeTranslation(c.lx, c.gy + sh / 2, c.lz), color: hex(0xe8dcc0) });
    const cr = 0.14 + rnd() * 0.1;
    const capColor = [0xd93a3a, 0xe06a2a, 0xb34a2a, 0x8a5ae0][Math.floor(rnd() * 4)];
    const capY = c.gy + sh + cr * 0.25;
    const m2 = new THREE.Matrix4().compose(new THREE.Vector3(c.lx, capY, c.lz),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd() * 0.4, rnd() * 6.28, rnd() * 0.4)),
        new THREE.Vector3(1, 0.55 + rnd() * 0.2, 1));
    parts.push({ geo: new THREE.IcosahedronGeometry(cr, 0), matrix: m2, colorFn: function(x, y) { return shade(hex(capColor), 0.85 + (y - capY) * 0.5); } });
}

function addFallenLeaves(parts, c, rnd) {
    if (!c) return;
    if (c.lx < 0 || c.lx > 15 || c.lz < 0 || c.lz > 15) return;
    const tones = [0xd9a62a, 0xc4603a, 0xa63a2a, 0x8a6a3a];
    for (let i = 0; i < 2 + Math.floor(rnd() * 2); i++) {
        const g = new THREE.PlaneGeometry(0.16, 0.1);
        const dx = Math.max(0.02, Math.min(14.98, c.lx + (rnd() - 0.5) * 0.5));
        const dz = Math.max(0.02, Math.min(14.98, c.lz + (rnd() - 0.5) * 0.5));
        const m = new THREE.Matrix4().compose(new THREE.Vector3(dx, c.gy + 0.02, dz),
            new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2 + (rnd() - 0.5) * 0.4, rnd() * 6.28, 0)),
            new THREE.Vector3(1, 1, 1));
        parts.push({ geo: g, matrix: m, color: hex(tones[Math.floor(rnd() * tones.length)]) });
    }
}

function addLog(parts, cells, rnd) {
    if (!cells.length) return;
    const c = cells[Math.floor(rnd() * cells.length)];
    const wood = hex(0x6b4a2a);
    const len = 1.6 + rnd() * 1.4;
    const r = 0.24 + rnd() * 0.08;
    const g = new THREE.CylinderGeometry(r, r, len, 7, 1);
    const ang = rnd() * Math.PI * 2;
    const tilt = (rnd() - 0.5) * 0.4;
    const mrg = len * 0.55;
    const lx = Math.max(mrg, Math.min(15 - mrg, c.lx));
    const lz = Math.max(mrg, Math.min(15 - mrg, c.lz));
    const m = new THREE.Matrix4().compose(new THREE.Vector3(lx, c.gy + r * 0.4, lz),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ang, Math.PI / 2 + tilt)),
        new THREE.Vector3(1, 1, 1));
    parts.push({ geo: g, matrix: m, color: wood });
    for (let i = 0; i < 2; i++) {
        const rg = new THREE.CylinderGeometry(0.05, 0.07, 0.3 + rnd() * 0.25, 5, 1);
        const dx = Math.max(0, Math.min(15, c.lx + (rnd() - 0.5) * len * 0.5));
        const rm = new THREE.Matrix4().compose(new THREE.Vector3(dx, c.gy + r * 0.5, c.lz + (rnd() - 0.5) * 0.4),
            new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd() * 0.6, rnd() * 6.28, rnd() * 0.5)),
            new THREE.Vector3(1, 1, 1));
        parts.push({ geo: rg, matrix: rm, color: wood });
    }
}

function placeSpecial(parts, cells, rnd) {
    const t = rnd();
    if (t < 0.25 && cells.length) {
        const c = cells[Math.floor(rnd() * cells.length)];
        for (let i = 0; i < 5; i++) {
            const a = i / 5 * Math.PI * 2 + rnd() * 0.5;
            const r = 0.6 + rnd() * 0.3;
            const lx = Math.max(0, Math.min(15, c.lx + Math.cos(a) * r));
            const lz = Math.max(0, Math.min(15, c.lz + Math.sin(a) * r));
            addMushroom(parts, { lx, lz, gy: c.gy }, rnd);
        }
    } else if (t < 0.55) {
        addLog(parts, cells, rnd);
    } else if (t < 0.8 && cells.length) {
        const c = cells[Math.floor(rnd() * cells.length)];
        const pr = 0.6 + rnd() * 0.35, mrg = pr * 1.4;
        addRock(parts, Math.max(mrg, Math.min(15 - mrg, c.lx)), c.gy + 1, Math.max(mrg, Math.min(15 - mrg, c.lz)), rnd, pr);
    } else if (cells.length) {
        const c = cells[Math.floor(rnd() * cells.length)];
        const base = hex(0x8a3a2a);
        for (let b = 0; b < 4; b++) {
            const br = 0.2 + rnd() * 0.12;
            const bx = Math.max(0, Math.min(15, c.lx + (rnd() - 0.5) * 0.6));
            const bz = Math.max(0, Math.min(15, c.lz + (rnd() - 0.5) * 0.6));
            parts.push({ geo: new THREE.IcosahedronGeometry(br, 0), matrix: new THREE.Matrix4().compose(new THREE.Vector3(bx, c.gy + br * 0.9, bz), rquat(rnd), new THREE.Vector3(1, 1, 1)), colorFn: function(x, y) { return shade(base, 0.8 + y * 0.3); } });
        }
    }
}