import { BLOCK, BLOCK_SIZE } from './blocks.js';
import { getBiome } from './world.js';

const PLANT_DATA = {
    height: 0.7,
    width: 0.02,
    colorVariants: [0x2d6a12, 0x3d7a22, 0x4a8c2a, 0x5a9c34, 0x6aac44, 0x3a9020, 0x52b830, 0x288018, 0x68b848, 0x44a028],
};

const BIOME_GRASS_DENSITY = {
    0: 0.35,
    1: 0.0,
    2: 0.0,
    3: 0.10,
    4: 0.20,
    5: 0.45,
    6: 0.0,
};

const SHARED_NORMAL = new Float32Array([0, 0, 1]);
const FACE_UVS = new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]);

export function generatePlantMesh(chunk, cx, cz) {
    const positions = [];
    const normals = [];
    const indices = [];
    const colors = [];
    let vc = 0;

    const CHUNK_SIZE = 16;
    const baseX = cx * CHUNK_SIZE;
    const baseZ = cz * CHUNK_SIZE;
    const pd = PLANT_DATA;

    for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        for (let lz = 0; lz < CHUNK_SIZE; lz++) {
            const wx = baseX + lx;
            const wz = baseZ + lz;

            let surfaceY = -1;
            let topBlock = BLOCK.AIR;
            for (let y = 127; y >= 0; y--) {
                const b = chunk.getBlock(lx, y, lz);
                if (b !== BLOCK.AIR && b !== BLOCK.WATER) {
                    topBlock = b;
                    surfaceY = y;
                    break;
                }
            }

            if (topBlock !== BLOCK.GRASS_WITH_PASTO) continue;

            const biome = getBiome(wx, wz);
            const density = BIOME_GRASS_DENSITY[biome] || 0.1;
            const actualTufts = Math.floor(1500 * density);
            if (actualTufts === 0) continue;

            const worldY = (surfaceY + 0.5) * BLOCK_SIZE;
            const worldX = lx * BLOCK_SIZE;
            const worldZ = lz * BLOCK_SIZE;

            const hw = pd.width / 2;
            const baseH = pd.height;
            const variants = pd.colorVariants;
            const vLen = variants.length;

            for (let t = 0; t < actualTufts; t++) {
                const tSeed = (wx * 73856093) ^ (wz * 19349663) ^ (t * 9973);
                const tRand = (tSeed & 0xffff) / 65535;

                const hex = variants[Math.abs(tSeed >> 8) % vLen];
                const cr = ((hex >> 16) & 0xff) / 255;
                const cg = ((hex >> 8) & 0xff) / 255;
                const cb = (hex & 0xff) / 255;

                const offX = (((tSeed >> 4) & 0xf) / 16 - 0.5) * 0.38;
                const offZ = (((tSeed >> 8) & 0xf) / 16 - 0.5) * 0.38;
                const px = worldX + offX;
                const pz = worldZ + offZ;
                const distFromCenter = Math.sqrt(offX * offX + offZ * offZ) / 0.27;
                const centerBoost = 0.6 + 0.4 * Math.max(0, 1 - distFromCenter);
                const randHeight = 0.4 + tRand * 0.6;
                const h = baseH * centerBoost * randHeight;

                for (let bi = 0; bi < 2; bi++) {
                    const angle = bi * Math.PI / 2 + (((tSeed >> (bi * 3)) & 0x7) / 8 - 0.5) * 0.3;
                    const cosA = Math.cos(angle);
                    const sinA = Math.sin(angle);
                    const bladeH = h * (0.7 + ((tSeed >> (bi * 5)) & 0x3) / 4 * 0.6);

                    positions.push(
                        px - cosA * hw, worldY, pz - sinA * hw,
                        px + cosA * hw, worldY, pz + sinA * hw,
                        px + cosA * hw, worldY + bladeH, pz + sinA * hw,
                        px - cosA * hw, worldY + bladeH, pz - sinA * hw
                    );
                    colors.push(cr, cg, cb, cr, cg, cb, cr, cg, cb, cr, cg, cb);
                    normals.push(0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0);

                    indices.push(vc, vc + 1, vc + 2, vc, vc + 2, vc + 3);
                    vc += 4;
                }
            }
        }
    }

    if (vc === 0) return null;

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);

    const mat = new THREE.MeshLambertMaterial({
        vertexColors: true,
        side: THREE.DoubleSide,
        alphaTest: 0.3,
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    return mesh;
}

export function animatePlants() {}

export { BIOME_GRASS_DENSITY };
