import { BLOCK, BLOCK_DATA, TOOL, TOOL_DATA, HOTBAR_BLOCKS, MAX_STACK, MAX_SLOTS, BLOCK_SIZE } from './blocks.js';
import { PL_EYE, PL_W, PL_H } from './player.js';
import { buildTextureAtlas, getUV, getAtlasTexture } from './textures.js';
import { triggerSwing, notifySelectionChanged, getToolIcon3D } from './tools3d.js';

export const Input = {
    keys: {},
    selSlot: 0,
    isLocked: false,
    canInteract: true,
    targetBlock: null,
    lastTime: performance.now(),
    mouseLeft: false
};

let doRaycastFn = null;
let _inventory = [];
let _selSlotRef = null;
let _breakFn = null;
let breakCooldown = 0;
const BREAK_REPEAT_RATE = 0.4;

let miningTarget = null;
let miningHits = 0;
let miningRequired = 0;

export function updateBreak(dt) {
    if (Input.mouseLeft && Input.isLocked && _breakFn) {
        breakCooldown -= dt;
        if (breakCooldown <= 0) {
            _breakFn();
            breakCooldown = BREAK_REPEAT_RATE;
        }
    } else {
        breakCooldown = 0;
    }
}

export function getInventory() { return _inventory; }
export function getSelSlot() { return _selSlotRef ? _selSlotRef.selSlot : 0; }

export function doRaycast() {
    if (doRaycastFn) doRaycastFn();
}

export function initUI(world, player, camera, scene, renderer) {
    const inp = Input;
    const hotbarEl = document.getElementById('hotbar');
    const blocker = document.getElementById('blocker');
    const startBtn = document.getElementById('start-btn');
    const blockInfo = document.getElementById('block-info');
    const invPanel = document.getElementById('inventory-panel');
    const invGrid = document.getElementById('inventory-grid');
    const invClose = document.getElementById('inventory-close');
    let invOpen = false;

    const blockIconCache = {};
    function getBlockIcon(blockType) {
        if (blockIconCache[blockType]) return blockIconCache[blockType];
        const d = BLOCK_DATA[blockType];
        if (!d) return null;
        buildTextureAtlas();
        const atlasTex = getAtlasTexture();
        const size = 64;
        const sc = document.createElement('canvas');
        sc.width = size; sc.height = size;
        const r = new THREE.WebGLRenderer({ canvas: sc, antialias: true, alpha: true });
        r.setSize(size, size);
        r.setClearColor(0x000000, 0);
        const s = new THREE.Scene();
        const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
        cam.position.set(2.2, 1.8, 2.2);
        cam.lookAt(0, 0, 0);
        s.add(new THREE.AmbientLight(0xffffff, 0.65));
        const dl = new THREE.DirectionalLight(0xffffff, 0.55);
        dl.position.set(3, 5, 4);
        s.add(dl);
        const geo = new THREE.BoxGeometry(1, 1, 1);
        function faceMat(face) {
            const fk = face === 'top' ? 'top' : face === 'bottom' ? 'bottom' : 'side';
            const uvData = getUV(blockType, fk);
            if (uvData) {
                const rep = atlasTex.clone();
                rep.offset.set(uvData.u0, uvData.v0);
                rep.repeat.set(uvData.u1 - uvData.u0, uvData.v1 - uvData.v0);
                rep.needsUpdate = true;
                return new THREE.MeshLambertMaterial({ map: rep });
            }
            return new THREE.MeshLambertMaterial({ color: new THREE.Color(d.side) });
        }
        const mats = [
            faceMat('right'), faceMat('left'),
            faceMat('top'), faceMat('bottom'),
            faceMat('front'), faceMat('back')
        ];
        const mesh = new THREE.Mesh(geo, mats);
        s.add(mesh);
        r.render(s, cam);
        const url = sc.toDataURL();
        r.dispose();
        blockIconCache[blockType] = url;
        return url;
    }

    const toolIconCache = {};
    function getToolIcon(toolType) {
        if (toolIconCache[toolType]) return toolIconCache[toolType];
        const url = getToolIcon3D(toolType);
        if (url) toolIconCache[toolType] = url;
        return url;
    }

    const outlineGroup = new THREE.Group();
    outlineGroup.visible = false;
    scene.add(outlineGroup);
    const _fillGeo = new THREE.BoxGeometry(BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
    const _fillMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.25, depthWrite: false, blending: THREE.NormalBlending });
    outlineGroup.add(new THREE.Mesh(_fillGeo, _fillMat));
    const _edgeMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1.0 });
    outlineGroup.add(new THREE.LineSegments(new THREE.EdgesGeometry(_fillGeo), _edgeMat));

    let inventory = [];
    _inventory = inventory;
    _selSlotRef = inp;
    inventory.push({ kind:'tool', type: TOOL.HAND, durability: Infinity });
    inventory.push({ kind:'tool', type: TOOL.SHOVEL, durability: TOOL_DATA[TOOL.SHOVEL].durability });
    inventory.push({ kind:'tool', type: TOOL.PICKAXE, durability: TOOL_DATA[TOOL.PICKAXE].durability });
    inventory.push({ kind:'tool', type: TOOL.AXE, durability: TOOL_DATA[TOOL.AXE].durability });
    inventory.push({ kind:'tool', type: TOOL.RAKE, durability: TOOL_DATA[TOOL.RAKE].durability });
    inventory.push({ kind:'tool', type: TOOL.BUCKET, durability: Infinity });
    inventory.push({ kind:'block', type: BLOCK.DIRT, count: 16 });
    inventory.push({ kind:'block', type: BLOCK.COBBLESTONE, count: 8 });
    inventory.push({ kind:'block', type: BLOCK.OAK_LOG, count: 5 });
    rebuildHotbar();
    rebuildInvGrid();

    function rebuildHotbar() {
        hotbarEl.innerHTML = '';
        const n = Math.min(inventory.length, 9);
        for (let i = 0; i < n; i++) {
            const slot = inventory[i];
            const el = document.createElement('div');
            el.className = 'hotbar-slot' + (i === inp.selSlot ? ' active' : '');
            const idx = document.createElement('span');
            idx.className = 'slot-index';
            idx.textContent = i + 1;
            el.appendChild(idx);
            const c = document.createElement('div');
            c.className = 'slot-color';
            if (slot.kind === 'tool') {
                const icon = getToolIcon(slot.type);
                if (icon) c.style.background = 'url(' + icon + ') center/contain no-repeat';
            } else {
                const icon = getBlockIcon(slot.type);
                if (icon) c.style.background = 'url(' + icon + ') center/contain no-repeat';
            }
            el.appendChild(c);
            const cnt = document.createElement('span');
            cnt.className = 'slot-count';
            if (slot.kind === 'tool') {
                const td = TOOL_DATA[slot.type];
                if (td && td.durability !== Infinity) {
                    cnt.textContent = slot.durability;
                    const pct = slot.durability / td.durability;
                    if (pct < 0.3) cnt.style.color = '#f44';
                    else if (pct < 0.6) cnt.style.color = '#fa0';
                } else {
                    cnt.textContent = '∞';
                }
            } else {
                cnt.textContent = slot.count;
            }
            el.appendChild(cnt);
            hotbarEl.appendChild(el);
        }
    }

    function rebuildInvGrid() {
        invGrid.innerHTML = '';
        for (let i = 0; i < MAX_SLOTS; i++) {
            const el = document.createElement('div');
            el.className = 'inv-slot';
            if (i < inventory.length) {
                const slot = inventory[i];
                const c = document.createElement('div');
                c.className = 'slot-color';
                if (slot.kind === 'tool') {
                    const icon = getToolIcon(slot.type);
                    if (icon) c.style.background = 'url(' + icon + ') center/contain no-repeat';
                } else {
                    const icon = getBlockIcon(slot.type);
                    if (icon) c.style.background = 'url(' + icon + ') center/contain no-repeat';
                }
                el.appendChild(c);
                const cnt = document.createElement('span');
                cnt.className = 'slot-count';
                if (slot.kind === 'tool') {
                    const td = TOOL_DATA[slot.type];
                    if (td && td.durability !== Infinity) {
                        cnt.textContent = slot.durability;
                        const pct = slot.durability / td.durability;
                        if (pct < 0.3) cnt.style.color = '#f44';
                        else if (pct < 0.6) cnt.style.color = '#fa0';
                    } else {
                        cnt.textContent = '∞';
                    }
                } else {
                    cnt.textContent = slot.count;
                }
                el.appendChild(cnt);
                const nm = document.createElement('span');
                nm.className = 'slot-name';
                nm.textContent = slot.kind === 'tool' ? TOOL_DATA[slot.type].name : BLOCK_DATA[slot.type].name;
                el.appendChild(nm);
            }
            invGrid.appendChild(el);
        }
    }

    function toggleInventory() {
        invOpen = !invOpen;
        invPanel.classList.toggle('open', invOpen);
        if (invOpen) {
            rebuildInvGrid();
            if (document.pointerLockElement) document.exitPointerLock();
        }
    }

    function updateHotbar() {
        notifySelectionChanged();
        const s = hotbarEl.children;
        for (let i = 0; i < s.length; i++) {
            s[i].classList.toggle('active', i === inp.selSlot);
            const cnt = s[i].querySelector('.slot-count');
            if (cnt && inventory[i]) {
                if (inventory[i].kind === 'tool') {
                    const td = TOOL_DATA[inventory[i].type];
                    if (td && td.durability !== Infinity) {
                        cnt.textContent = inventory[i].durability;
                        const pct = inventory[i].durability / td.durability;
                        cnt.style.color = pct < 0.3 ? '#f44' : pct < 0.6 ? '#fa0' : '';
                    } else {
                        cnt.textContent = '∞';
                    }
                } else {
                    cnt.textContent = inventory[i].count;
                }
            }
        }
    }

    function addToInventory(blockType, count) {
        for (let i = 0; i < inventory.length; i++) {
            if (inventory[i].kind === 'block' && inventory[i].type === blockType && inventory[i].count < MAX_STACK) {
                inventory[i].count = Math.min(inventory[i].count + count, MAX_STACK);
                rebuildHotbar();
                if (invOpen) rebuildInvGrid();
                return true;
            }
        }
        if (inventory.length < MAX_SLOTS) {
            inventory.push({ kind:'block', type: blockType, count: count });
            rebuildHotbar();
            if (invOpen) rebuildInvGrid();
            return true;
        }
        return false;
    }

    function decrementSelected() {
        if (inventory.length === 0) return;
        const slot = inventory[inp.selSlot];
        if (slot.kind === 'tool') {
            const td = TOOL_DATA[slot.type];
            if (td && td.durability !== Infinity) {
                slot.durability--;
                if (slot.durability <= 0) {
                    inventory.splice(inp.selSlot, 1);
                    if (inp.selSlot >= inventory.length && inventory.length > 0) {
                        inp.selSlot = inventory.length - 1;
                    }
                }
            }
        } else {
            slot.count--;
            if (slot.count <= 0) {
                inventory.splice(inp.selSlot, 1);
                if (inp.selSlot >= inventory.length && inventory.length > 0) {
                    inp.selSlot = inventory.length - 1;
                }
            }
        }
        rebuildHotbar();
        if (invOpen) rebuildInvGrid();
    }

    const _rayDir = new THREE.Vector3();
    doRaycastFn = function() {
        const cp = Math.cos(player.pitch), sp = Math.sin(player.pitch);
        const cy = Math.cos(player.yaw), sy = Math.sin(player.yaw);
        _rayDir.set(-cp * sy, sp, -cp * cy);
        const hit = world.raycast(camera.position, _rayDir, 5);
        if (hit) {
            inp.targetBlock = hit;
            outlineGroup.position.set(hit.x * BLOCK_SIZE, hit.y * BLOCK_SIZE, hit.z * BLOCK_SIZE);
            outlineGroup.visible = true;
            const d = BLOCK_DATA[hit.block];
            let info = d ? d.name : 'Unknown';
            if (d && d.requiredTool) {
                const toolNames = { shovel: 'Pala', pickaxe: 'Pico', axe: 'Hacha', rake: 'Rastrillo', bucket: 'Balde' };
                info += ' [' + (toolNames[d.requiredTool] || d.requiredTool) + ']';
            }
            if (hit.block === BLOCK.BEDROCK) info += ' (Indestructible)';
            if (miningTarget && miningTarget.x === hit.x && miningTarget.y === hit.y && miningTarget.z === hit.z && miningHits > 0) {
                info += ' (' + miningHits + '/' + miningRequired + ')';
            }
            blockInfo.textContent = info + ' (' + hit.x + ',' + hit.y + ',' + hit.z + ')';
            blockInfo.style.opacity = '1';
            if (miningTarget && !(miningTarget.x === hit.x && miningTarget.y === hit.y && miningTarget.z === hit.z)) {
                miningTarget = null;
                miningHits = 0;
                crackMesh.visible = false;
            }
        } else {
            inp.targetBlock = null;
            outlineGroup.visible = false;
            blockInfo.style.opacity = '0';
            if (miningTarget) {
                miningTarget = null;
                miningHits = 0;
                crackMesh.visible = false;
            }
        }
    };

    function computeHitsNeeded(blockType) {
        const d = BLOCK_DATA[blockType];
        if (!d) return 1;
        if (blockType === BLOCK.BEDROCK) return Infinity;
        const baseHits = d.hits || 1;
        const reqTool = d.requiredTool;
        if (!reqTool) return baseHits;
        const slot = inventory[inp.selSlot];
        if (slot && slot.kind === 'tool') {
            const td = TOOL_DATA[slot.type];
            if (td && td.toolType === reqTool) return baseHits;
            if (td && td.toolType === 'hand') return baseHits * 3;
        }
        return baseHits * 2;
    }

    const crackGeo = new THREE.BoxGeometry(BLOCK_SIZE * 1.025, BLOCK_SIZE * 1.025, BLOCK_SIZE * 1.025);
    const crackMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0, depthTest: true });
    const crackMesh = new THREE.Mesh(crackGeo, crackMat);
    crackMesh.visible = false;
    scene.add(crackMesh);

    function breakBlock() {
        if (!inp.targetBlock) return;
        const bx = inp.targetBlock.x, by = inp.targetBlock.y, bz = inp.targetBlock.z;
        const brokenType = inp.targetBlock.block;
        const slot = inventory[inp.selSlot];

        if (brokenType === BLOCK.WATER) {
            if (slot.kind === 'tool' && TOOL_DATA[slot.type].toolType === 'bucket' && slot.type === TOOL.BUCKET) {
                slot.type = TOOL.BUCKET_WATER;
                rebuildHotbar();
                if (invOpen) rebuildInvGrid();
            }
            return;
        }
        if (brokenType === BLOCK.BEDROCK) return;

        if (!miningTarget || miningTarget.x !== bx || miningTarget.y !== by || miningTarget.z !== bz) {
            miningTarget = { x: bx, y: by, z: bz };
            miningHits = 0;
            miningRequired = computeHitsNeeded(brokenType);
        }

        miningHits++;
        triggerSwing();

        if (miningHits >= miningRequired) {
            const newType = brokenType === BLOCK.GRASS_WITH_PASTO ? BLOCK.GRASS : BLOCK.AIR;
            world.setBlock(bx, by, bz, newType);
            if (brokenType !== BLOCK.AIR && brokenType !== BLOCK.WATER) {
                addToInventory(brokenType, 1);
            }
            const d = BLOCK_DATA[brokenType];
            if (d && d.requiredTool && slot.kind === 'tool') {
                decrementSelected();
            }
            miningTarget = null;
            miningHits = 0;
            miningRequired = 0;
            crackMesh.visible = false;
        } else {
            const progress = miningHits / miningRequired;
            crackMat.opacity = 0.1 + progress * 0.45;
            crackMesh.position.set(bx * BLOCK_SIZE, by * BLOCK_SIZE, bz * BLOCK_SIZE);
            crackMesh.visible = true;
        }
    }
    _breakFn = breakBlock;

    function placeBlock() {
        if (!inp.targetBlock) return;
        if (inventory.length === 0) return;
        const slot = inventory[inp.selSlot];

        if (slot.kind === 'tool' && slot.type === TOOL.BUCKET_WATER) {
            const hb = inp.targetBlock;
            const nx = hb.x + hb.normal[0];
            const ny = hb.y + hb.normal[1];
            const nz = hb.z + hb.normal[2];
            if (world.getBlock(nx, ny, nz) === BLOCK.AIR) {
                world.setBlock(nx, ny, nz, BLOCK.WATER);
                slot.type = TOOL.BUCKET;
                rebuildHotbar();
                if (invOpen) rebuildInvGrid();
                triggerSwing();
            }
            return;
        }

        if (slot.kind !== 'block' || slot.count <= 0) return;
        const t = slot.type;
        const hb = inp.targetBlock;
        const nx = hb.x + hb.normal[0];
        const ny = hb.y + hb.normal[1];
        const nz = hb.z + hb.normal[2];

        if (world.getBlock(nx, ny, nz) !== BLOCK.AIR && world.getBlock(nx, ny, nz) !== BLOCK.WATER) return;

        const px = player.position.x, py = player.position.y, pz = player.position.z;
        const hw = PL_W / 2;
        const bx = nx * BLOCK_SIZE, by = ny * BLOCK_SIZE, bz = nz * BLOCK_SIZE;

        const overlaps =
            bx + BLOCK_SIZE > px - hw && bx < px + hw &&
            by + BLOCK_SIZE > py && by < py + PL_H &&
            bz + BLOCK_SIZE > pz - hw && bz < pz + hw;

        if (overlaps && hb.normal[1] !== 1) return;

        world.setBlock(nx, ny, nz, t);
        decrementSelected();
        triggerSwing();

        if (overlaps && hb.normal[1] === 1) {
            const newPy = by + BLOCK_SIZE;
            if (!player.isColliding(world, px, newPy, pz)) {
                player.position.y = newPy;
                player.velocity.y = 0;
                player.onGround = true;
            }
        }
    }

    document.addEventListener('keydown', function(e) {
        inp.keys[e.code] = true;
        if (e.code === 'KeyE') { toggleInventory(); return; }
        if (invOpen) return;
        if (e.code >= 'Digit1' && e.code <= 'Digit9') {
            const i = parseInt(e.code[5]) - 1;
            if (i < inventory.length) { inp.selSlot = i; updateHotbar(); }
        }
    });
    document.addEventListener('keyup', function(e) { inp.keys[e.code] = false; });

    let lastPointerTime = 0;
    let lastClientX = null;
    let lastClientY = null;
    function onMouseMove(e) {
        if (!player.locked) return;
        if (window.__bigMapOpen) return;
        if (window.__dialogueActive) return;
        const now = performance.now();
        if (e.type === 'mousemove' && now - lastPointerTime < 4) return;
        if (e.type === 'pointermove') lastPointerTime = now;
        let dx = e.movementX || e.mozMovementX || e.webkitMovementX;
        let dy = e.movementY || e.mozMovementY || e.webkitMovementY;
        dx = dx || 0; dy = dy || 0;
        if (dx === 0 && dy === 0 && Number.isFinite(e.clientX) && Number.isFinite(e.clientY)) {
            if (lastClientX !== null && lastClientY !== null) {
                dx = e.clientX - lastClientX;
                dy = e.clientY - lastClientY;
            }
            lastClientX = e.clientX;
            lastClientY = e.clientY;
        } else {
            lastClientX = null;
            lastClientY = null;
        }
        if (dx === 0 && dy === 0) return;
        player.handleMouse(dx, dy);
    }
    renderer.domElement.addEventListener('pointermove', onMouseMove);
    document.addEventListener('mousemove', onMouseMove);

    renderer.domElement.addEventListener('wheel', function(e) {
        if (!inp.isLocked || inventory.length === 0 || invOpen) return;
        inp.selSlot = (inp.selSlot + (e.deltaY > 0 ? 1 : -1) + inventory.length) % inventory.length;
        updateHotbar();
    });

    renderer.domElement.addEventListener('pointerdown', function(e) {
        if (!inp.isLocked || !inp.canInteract || invOpen) return;
        if (window.__dialogueActive) return;
        if (document.pointerLockElement !== renderer.domElement) {
            requestGamePointerLock();
            if (e.button === 0) return;
        }
        if (e.button === 0) {
            inp.mouseLeft = true;
            breakBlock();
            breakCooldown = BREAK_REPEAT_RATE;
        }
        if (e.button === 2) placeBlock();
    });

    renderer.domElement.addEventListener('pointerup', function(e) {
        if (e.button === 0) inp.mouseLeft = false;
    });

    renderer.domElement.addEventListener('contextmenu', function(e) { e.preventDefault(); });

    function setLocked(locked) {
        inp.isLocked = locked;
        player.locked = locked;
        if (!locked) {
            lastClientX = null;
            lastClientY = null;
        }
        blocker.classList.toggle('hidden', locked);
        document.getElementById('crosshair').style.display = locked ? 'block' : 'none';
    }

    function requestGamePointerLock() {
        const el = renderer.domElement;
        if (!el.requestPointerLock || document.pointerLockElement === el) return;
        try {
            const result = el.requestPointerLock();
            if (result && typeof result.catch === 'function') result.catch(function() {});
        } catch (e) {}
    }

    window.__relockPointer = function() {
        if (player.locked && !window.__bigMapOpen && !window.__pauseOpen) {
            requestGamePointerLock();
        }
    };

    function startGame() {
        if (inp.isLocked || window.__pauseOpen) return;
        setLocked(true);
        requestGamePointerLock();
    }

    document.addEventListener('pointerlockchange', function() {
        if (invOpen || window.__pauseOpen) return;
        const locked = document.pointerLockElement === renderer.domElement;
        if (locked) {
            setLocked(true);
        }
    });
    document.addEventListener('pointerlockerror', function() {
        console.warn('Pointer lock request failed (mouse look uses fallback mode)');
    });

    startBtn.addEventListener('click', function(e) { e.stopPropagation(); startGame(); });
    blocker.addEventListener('click', startGame);
    invClose.addEventListener('click', function() { if (invOpen) toggleInventory(); });
}
