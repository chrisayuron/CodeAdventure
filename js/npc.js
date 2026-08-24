/* global THREE */
import { BLOCK, BLOCK_SIZE } from './blocks.js';
import { getCabinDialogues } from './cabin.js';
import { getSurfaceHeight, CHUNK_HEIGHT } from './world.js';

const allNPCs = [];
let dialogueActive = false;
let currentDialogueIndex = -1;
let currentDialogue = 0;
let dialogueUI = null;

export function createNPC(scene, cabinPos, cabinData, world, houseResult) {
    const npc = new THREE.Group();

    const styles = [
        { skin: 0xd8a06d, hair: 0x5a3218, pants: 0x1f4f85, shoes: 0x2b2118, accent: 0xffd166, trim: 0xffffff, hairStyle: 'bun', female: true },
        { skin: 0xb97855, hair: 0x1f1a18, pants: 0x244f8f, shoes: 0x171717, accent: 0x7bd88f, trim: 0xe8f7ff, hairStyle: 'cap' },
        { skin: 0xe0b083, hair: 0xd9d2c5, pants: 0x4a4a52, shoes: 0x8a6d1d, accent: 0x35d4d8, trim: 0xff4fc3, hairStyle: 'long' },
    ];
    const idNum = typeof cabinData.id === 'number'
        ? cabinData.id
        : (String(cabinData.id).toUpperCase().charCodeAt(0) - 64);
    const style = styles[(((idNum - 1) % styles.length) + styles.length) % styles.length];
    const skinMat = new THREE.MeshLambertMaterial({ color: style.skin });
    const shirtMat = new THREE.MeshLambertMaterial({ color: cabinData.color || 0x3a7ab5 });
    const sleeveMat = new THREE.MeshLambertMaterial({ color: style.trim });
    const pantsMat = new THREE.MeshLambertMaterial({ color: style.pants });
    const shoeMat = new THREE.MeshLambertMaterial({ color: style.shoes });
    const hairMat = new THREE.MeshLambertMaterial({ color: style.hair });
    const accentMat = new THREE.MeshLambertMaterial({ color: style.accent });
    const darkMat = new THREE.MeshBasicMaterial({ color: 0x151820 });
    const whiteMat = new THREE.MeshBasicMaterial({ color: 0xf4f7ff });
    const mouthMat = new THREE.MeshBasicMaterial({ color: style.female ? 0xe87080 : style.trim });
    const blushMat = new THREE.MeshBasicMaterial({ color: 0xf0a0a0 });
    const dressAccentMat = new THREE.MeshLambertMaterial({ color: 0xffc0cb });

    function box(w, h, d, mat, x, y, z) {
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
        mesh.position.set(x, y, z);
        npc.add(mesh);
        return mesh;
    }

    if (style.female) {
        // FEMALE: torso estrecho + falda con vuelo
        box(0.46, 0.44, 0.24, shirtMat, 0, 0.6, 0);
        box(0.48, 0.06, 0.25, accentMat, 0, 0.82, 0.01);
        box(0.42, 0.06, 0.26, dressAccentMat, 0, 0.4, 0.01);

        // falda: 3 capas con vuelo creciente
        box(0.44, 0.14, 0.3, shirtMat, 0, 0.3, 0.01);
        box(0.54, 0.1, 0.38, shirtMat, 0, 0.16, 0.01);
        box(0.62, 0.1, 0.46, dressAccentMat, 0, 0.06, 0.01);

        // piernas visibles (piel)
        box(0.12, 0.16, 0.14, skinMat, -0.1, -0.06, 0.02);
        box(0.12, 0.16, 0.14, skinMat, 0.1, -0.06, 0.02);

        // botas
        box(0.16, 0.1, 0.2, shoeMat, -0.1, -0.18, 0.03);
        box(0.16, 0.1, 0.2, shoeMat, 0.1, -0.18, 0.03);

        // brazos con pulseras
        box(0.12, 0.4, 0.12, skinMat, -0.32, 0.56, 0);
        box(0.12, 0.4, 0.12, skinMat, 0.32, 0.56, 0);
        box(0.14, 0.06, 0.14, accentMat, -0.32, 0.38, 0);
        box(0.14, 0.06, 0.14, accentMat, 0.32, 0.38, 0);
        box(0.11, 0.1, 0.11, skinMat, -0.32, 0.3, 0);
        box(0.11, 0.1, 0.11, skinMat, 0.32, 0.3, 0);

        // cabeza
        box(0.42, 0.4, 0.38, skinMat, 0, 1.08, 0);
        box(0.08, 0.08, 0.06, skinMat, 0, 1.04, 0.22);
        box(0.08, 0.12, 0.05, skinMat, -0.24, 1.08, 0);
        box(0.08, 0.12, 0.05, skinMat, 0.24, 1.08, 0);

        // ojos grandes + cejas
        box(0.1, 0.07, 0.025, whiteMat, -0.1, 1.11, 0.2);
        box(0.1, 0.07, 0.025, whiteMat, 0.1, 1.11, 0.2);
        box(0.04, 0.04, 0.03, darkMat, -0.09, 1.11, 0.22);
        box(0.04, 0.04, 0.03, darkMat, 0.09, 1.11, 0.22);
        box(0.11, 0.025, 0.02, darkMat, -0.1, 1.17, 0.215);
        box(0.11, 0.025, 0.02, darkMat, 0.1, 1.17, 0.215);

        // mejillas sonrojadas + boca rosa
        box(0.06, 0.04, 0.02, blushMat, -0.14, 1.05, 0.21);
        box(0.06, 0.04, 0.02, blushMat, 0.14, 1.05, 0.21);
        box(0.08, 0.03, 0.025, mouthMat, 0, 0.98, 0.215);

        // pelo: copete + mechones laterales + moño + colita
        box(0.46, 0.12, 0.42, hairMat, 0, 1.32, 0);
        box(0.46, 0.3, 0.08, hairMat, 0, 1.13, -0.22);
        box(0.08, 0.28, 0.4, hairMat, -0.24, 1.14, 0);
        box(0.18, 0.18, 0.18, hairMat, 0, 1.26, -0.18);
        box(0.08, 0.22, 0.06, hairMat, -0.22, 0.96, 0.16);
        box(0.08, 0.22, 0.06, hairMat, 0.22, 0.96, 0.16);
        box(0.44, 0.48, 0.1, hairMat, 0, 1.04, -0.24);

        // moño alto
        box(0.22, 0.12, 0.22, hairMat, 0, 1.42, -0.02);
        box(0.14, 0.1, 0.14, accentMat, 0, 1.46, -0.02);

    } else {
        // MALE: cuerpo ancho, piernas con pantalon
        box(0.52, 0.5, 0.26, shirtMat, 0, 0.58, 0);
        box(0.54, 0.08, 0.28, accentMat, 0, 0.82, 0.01);
        box(0.11, 0.5, 0.03, sleeveMat, -0.12, 0.58, 0.15);
        box(0.11, 0.5, 0.03, sleeveMat, 0.12, 0.58, 0.15);
        box(0.46, 0.06, 0.29, darkMat, 0, 0.34, 0.01);
        box(0.08, 0.08, 0.31, accentMat, 0, 0.35, 0.02);

        box(0.44, 0.42, 0.4, skinMat, 0, 1.08, 0);
        box(0.08, 0.08, 0.06, skinMat, 0, 1.04, 0.23);
        box(0.08, 0.12, 0.05, skinMat, -0.25, 1.08, 0);
        box(0.08, 0.12, 0.05, skinMat, 0.25, 1.08, 0);
        box(0.1, 0.06, 0.025, whiteMat, -0.1, 1.11, 0.215);
        box(0.1, 0.06, 0.025, whiteMat, 0.1, 1.11, 0.215);
        box(0.035, 0.04, 0.03, darkMat, -0.08, 1.105, 0.235);
        box(0.035, 0.04, 0.03, darkMat, 0.12, 1.105, 0.235);
        box(0.11, 0.025, 0.025, darkMat, -0.1, 1.18, 0.225);
        box(0.11, 0.025, 0.025, darkMat, 0.1, 1.18, 0.225);
        box(0.1, 0.035, 0.025, mouthMat, 0, 0.98, 0.225);

        box(0.48, 0.12, 0.44, hairMat, 0, 1.32, 0);
        box(0.48, 0.32, 0.08, hairMat, 0, 1.13, -0.23);
        box(0.08, 0.25, 0.42, hairMat, -0.25, 1.15, 0);
        if (style.hairStyle === 'bun') {
            box(0.18, 0.18, 0.18, hairMat, 0.23, 1.25, -0.2);
        } else if (style.hairStyle === 'cap') {
            box(0.5, 0.08, 0.48, accentMat, 0, 1.37, 0);
            box(0.26, 0.04, 0.16, accentMat, 0, 1.32, 0.28);
        } else {
            box(0.08, 0.35, 0.42, hairMat, 0.25, 1.08, 0);
            box(0.1, 0.08, 0.08, accentMat, 0.12, 1.39, 0.08);
        }

        box(0.16, 0.42, 0.16, sleeveMat, -0.36, 0.58, 0);
        box(0.16, 0.42, 0.16, sleeveMat, 0.36, 0.58, 0);
        box(0.13, 0.14, 0.13, skinMat, -0.36, 0.28, 0);
        box(0.13, 0.14, 0.13, skinMat, 0.36, 0.28, 0);

        box(0.19, 0.38, 0.18, pantsMat, -0.12, 0.12, 0);
        box(0.19, 0.38, 0.18, pantsMat, 0.12, 0.12, 0);
        box(0.2, 0.08, 0.24, shoeMat, -0.12, -0.1, 0.03);
        box(0.2, 0.08, 0.24, shoeMat, 0.12, -0.1, 0.03);
    }

    const nameCanvas = document.createElement('canvas');
    nameCanvas.width = 256;
    nameCanvas.height = 64;
    const nameCtx = nameCanvas.getContext('2d');
    nameCtx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    nameCtx.fillRect(0, 0, 256, 64);
    nameCtx.fillStyle = '#4a9eff';
    nameCtx.font = 'bold 28px Arial';
    nameCtx.textAlign = 'center';
    nameCtx.textBaseline = 'middle';
    nameCtx.fillText(`${cabinData.id}. ${cabinData.npcName}`, 128, 32);
    const nameTexture = new THREE.CanvasTexture(nameCanvas);
    const nameMat = new THREE.SpriteMaterial({ map: nameTexture, depthTest: true, depthWrite: false });
    const nameTag = new THREE.Sprite(nameMat);
    nameTag.scale.set(2.0, 0.5, 1);
    nameTag.position.y = 1.55;
    npc.add(nameTag);

    // posicion junto a la casa: frente a la puerta (casas procedurales) o
    // a 5 bloques del centro (cabañas), siempre sobre la plataforma aplanada
    let npcBlockX, npcBlockZ, rotY = 0;
    if (houseResult && houseResult.door) {
        const res = houseResult;
        const door = res.door;
        if (door.face === 'front') { npcBlockX = res.ox + door.x; npcBlockZ = res.oz + door.z - 3; }
        else if (door.face === 'back') { npcBlockX = res.ox + door.x; npcBlockZ = res.oz + door.z + 3; rotY = Math.PI; }
        else if (door.face === 'right') { npcBlockX = res.ox + door.x + 3; npcBlockZ = res.oz + door.z; rotY = -Math.PI / 2; }
        else { npcBlockX = res.ox + door.x - 3; npcBlockZ = res.oz + door.z; rotY = Math.PI / 2; }
    } else {
        npcBlockX = Math.round(cabinPos.x / BLOCK_SIZE);
        npcBlockZ = Math.round(cabinPos.z / BLOCK_SIZE) - 5;
    }
    // pararse sobre el bloque solido real (la plataforma aplanada), no sobre
    // la altura de ruido original (getSurfaceHeight quedaria desactualizada)
    let npcSurfaceY;
    if (world) {
        let sy = 0;
        for (let y = CHUNK_HEIGHT - 1; y >= 1; y--) {
            const b = world.getBlock(npcBlockX, y, npcBlockZ);
            if (b !== BLOCK.AIR && b !== BLOCK.WATER) { sy = y; break; }
        }
        npcSurfaceY = sy;
    } else {
        npcSurfaceY = Math.round(cabinPos.y / BLOCK_SIZE);
    }
    npc.position.set(npcBlockX * BLOCK_SIZE, (npcSurfaceY + 0.5) * BLOCK_SIZE, npcBlockZ * BLOCK_SIZE);
    npc.scale.set(0.5, 0.5, 0.5);
    npc.rotation.y = rotY;
    scene.add(npc);

    const npcEntry = {
        mesh: npc,
        position: npc.position.clone(),
        cabinData: cabinData
    };
    allNPCs.push(npcEntry);

    return npcEntry;
}

export function getNPCPosition() {
    return allNPCs.length > 0 ? allNPCs[0].position : null;
}

function findNearestNPC(playerPos, distance = 2.5) {
    let nearest = null;
    let nearestDist = Infinity;
    for (const entry of allNPCs) {
        const dx = playerPos.x - entry.position.x;
        const dz = playerPos.z - entry.position.z;
        const dist = Math.sqrt(dx * dx + dz * dz);
        if (dist < distance && dist < nearestDist) {
            nearest = entry;
            nearestDist = dist;
        }
    }
    return nearest;
}

export function isPlayerNearNPC(playerPos, distance = 2.5) {
    return findNearestNPC(playerPos, distance) !== null;
}

export function initDialogueUI() {
    dialogueUI = document.createElement('div');
    dialogueUI.id = 'dialogue-ui';
    dialogueUI.style.cssText = `
        position: fixed;
        bottom: 100px;
        left: 50%;
        transform: translateX(-50%);
        background: rgba(0, 0, 0, 0.85);
        color: white;
        padding: 20px;
        border-radius: 10px;
        font-family: Arial, sans-serif;
        font-size: 16px;
        max-width: 500px;
        display: none;
        z-index: 1000;
        border: 2px solid #4a9eff;
    `;
    document.body.appendChild(dialogueUI);
}

function showDialogueFor(entry) {
    if (!dialogueUI || dialogueActive) return;
    dialogueActive = true;
    window.__dialogueActive = true;
    currentDialogueIndex = allNPCs.indexOf(entry);
    currentDialogue = 0;
    updateDialogueContent();
    dialogueUI.style.display = 'block';
    if (document.pointerLockElement) document.exitPointerLock();
}

export function showDialogue() {
    if (allNPCs.length > 0) {
        showDialogueFor(allNPCs[0]);
    }
}

export function hideDialogue() {
    if (!dialogueUI) return;
    dialogueActive = false;
    window.__dialogueActive = false;
    currentDialogueIndex = -1;
    dialogueUI.style.display = 'none';
    if (!window.__bigMapOpen) {
        if (typeof window.__relockPointer === 'function') {
            window.__relockPointer();
        }
    }
}

export function isDialogueActive() {
    return dialogueActive;
}

function updateDialogueContent() {
    if (!dialogueUI || currentDialogueIndex < 0) return;
    const entry = allNPCs[currentDialogueIndex];
    if (!entry) { hideDialogue(); return; }
    const worldId = window.__activeWorld || 1;
    const dialogues = getCabinDialogues(entry.cabinData.npcName, worldId);
    const dialogue = dialogues[currentDialogue];
    if (!dialogue) {
        hideDialogue();
        return;
    }

    const label = typeof entry.cabinData.id === 'number' ? 'Cabaña' : 'Casa';
    let html = `<div style="margin-bottom: 5px; color: #4a9eff; font-size: 12px;">${label} ${entry.cabinData.id} — ${entry.cabinData.name}</div>`;
    html += `<div style="margin-bottom: 15px;"><strong>${entry.cabinData.npcName}:</strong> ${dialogue.text}</div>`;
    html += '<div style="display: flex; flex-direction: column; gap: 8px;">';
    dialogue.responses.forEach((response) => {
        let action;
        if (response.url && response.url.length > 0) {
            action = `window.openDialogueLink('${response.url}')`;
        } else if (response.next !== undefined) {
            action = `window.handleDialogueResponse(${response.next})`;
        } else {
            action = `window.dialogueMaterialPending()`;
        }
        html += `<button onclick="${action}" style="
            background: #2a5a8a;
            border: 1px solid #4a9eff;
            color: white;
            padding: 10px 15px;
            border-radius: 5px;
            cursor: pointer;
            font-size: 14px;
            text-align: left;
        ">${response.text}</button>`;
    });
    html += '</div>';
    dialogueUI.innerHTML = html;
}

window.handleDialogueResponse = function(next) {
    if (next === -1) {
        hideDialogue();
    } else {
        currentDialogue = next;
        updateDialogueContent();
    }
};

window.openDialogueLink = function(url) {
    window.open(url, '_blank', 'noopener,noreferrer');
};

window.dialogueMaterialPending = function() {
    alert('El material de la sesion aun no esta disponible. Pronto se agregara el enlace aqui.');
};

export function onInteract(playerPos) {
    const near = findNearestNPC(playerPos);
    if (near) {
        if (dialogueActive) {
            hideDialogue();
        } else {
            showDialogueFor(near);
        }
        return true;
    }
    return false;
}
