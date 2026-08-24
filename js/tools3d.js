import { TOOL, TOOL_DATA } from './blocks.js';

let Input = { keys: {} };
export function setInputRef(ref) { Input = ref; }

let handGroup;
let camRef = null;
const toolMeshes = {};
let currentType = null;
let swingTime = 0;
let idleTime = 0;
let swapTime = 0;
let swapDir = 1;
const SWING_SPEED = 10;
const SWAP_SPEED = 8;

const M = {};

function initMaterials() {
    M.woodHandle = new THREE.MeshLambertMaterial({ color: 0x6B4226, fog: false });
    M.woodGrip = new THREE.MeshLambertMaterial({ color: 0x4A2E16, fog: false });
    M.woodBand = new THREE.MeshLambertMaterial({ color: 0x8B6914, fog: false });
    M.ironBody = new THREE.MeshLambertMaterial({ color: 0xA8B0B8, fog: false });
    M.ironEdge = new THREE.MeshLambertMaterial({ color: 0xD0D8E0, fog: false });
    M.ironDark = new THREE.MeshLambertMaterial({ color: 0x687078, fog: false });
    M.ironTip = new THREE.MeshLambertMaterial({ color: 0xE0E8F0, fog: false });
    M.stoneBody = new THREE.MeshLambertMaterial({ color: 0x808890, fog: false });
    M.stoneEdge = new THREE.MeshLambertMaterial({ color: 0xA0A8B0, fog: false });
    M.stoneDark = new THREE.MeshLambertMaterial({ color: 0x505860, fog: false });
    M.bucketBody = new THREE.MeshLambertMaterial({ color: 0x909090, fog: false });
    M.bucketRim = new THREE.MeshLambertMaterial({ color: 0xBBBBBB, fog: false });
    M.bucketBottom = new THREE.MeshLambertMaterial({ color: 0x606060, fog: false });
    M.bucketHandle = new THREE.MeshLambertMaterial({ color: 0x505050, fog: false });
    M.waterFill = new THREE.MeshLambertMaterial({ color: 0x3388CC, fog: false, transparent: true, opacity: 0.75 });
    M.wrapBand = new THREE.MeshLambertMaterial({ color: 0x9A7A3A, fog: false });
    M.goldBody = new THREE.MeshLambertMaterial({ color: 0xD4A020, fog: false });
    M.goldDark = new THREE.MeshLambertMaterial({ color: 0xA07810, fog: false });
    M.goldLight = new THREE.MeshLambertMaterial({ color: 0xF0C848, fog: false });
    M.goldTip = new THREE.MeshLambertMaterial({ color: 0xF8D868, fog: false });
    M.goldHighlight = new THREE.MeshLambertMaterial({ color: 0xFFF0A0, fog: false });
    M.skinMain = new THREE.MeshLambertMaterial({ color: 0xD8A06D, fog: false });
    M.skinDark = new THREE.MeshLambertMaterial({ color: 0xC08850, fog: false });
    M.skinKnuckle = new THREE.MeshLambertMaterial({ color: 0xBF7A45, fog: false });
}

function createHandle(length, topR, botR) {
    const g = new THREE.Group();
    const seg = 16;

    const shaft = new THREE.Mesh(
        new THREE.CylinderGeometry(topR, botR, length, seg),
        M.woodHandle
    );
    g.add(shaft);

    const shaftInner = new THREE.Mesh(
        new THREE.CylinderGeometry(topR * 0.7, botR * 0.7, length * 0.96, seg),
        M.woodLight
    );
    shaftInner.position.y = 0.002;
    g.add(shaftInner);

    const grip = new THREE.Mesh(
        new THREE.CylinderGeometry(botR * 1.5, botR * 1.5, length * 0.22, seg),
        M.woodGrip
    );
    grip.position.y = -length * 0.36;
    g.add(grip);

    const gripRings = 4;
    const ringSpacing = length * 0.18 / gripRings;
    for (let i = 0; i < gripRings; i++) {
        const ring = new THREE.Mesh(
            new THREE.CylinderGeometry(botR * 1.55, botR * 1.55, length * 0.012, seg),
            M.wrapBand
        );
        ring.position.y = -length * 0.28 + i * ringSpacing;
        g.add(ring);
    }

    const band1 = new THREE.Mesh(
        new THREE.CylinderGeometry(topR * 1.35, topR * 1.35, length * 0.04, seg),
        M.wrapBand
    );
    band1.position.y = length * 0.44;
    g.add(band1);

    const band2 = new THREE.Mesh(
        new THREE.CylinderGeometry(topR * 1.25, topR * 1.25, length * 0.025, seg),
        M.wrapBand
    );
    band2.position.y = length * 0.38;
    g.add(band2);

    const pommel = new THREE.Mesh(
        new THREE.CylinderGeometry(botR * 1.8, botR * 1.6, length * 0.06, seg),
        M.woodGrip
    );
    pommel.position.y = -length * 0.47;
    g.add(pommel);

    const pommelCap = new THREE.Mesh(
        new THREE.CylinderGeometry(botR * 1.9, botR * 1.9, length * 0.015, seg),
        M.wrapBand
    );
    pommelCap.position.y = -length * 0.5;
    g.add(pommelCap);

    return g;
}

function createShovel() {
    const g = new THREE.Group();
    const seg = 24;

    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(-0.075, 0.08);
    bladeShape.quadraticCurveTo(-0.085, 0.02, -0.08, -0.04);
    bladeShape.lineTo(-0.06, -0.12);
    bladeShape.quadraticCurveTo(-0.03, -0.18, 0, -0.20);
    bladeShape.quadraticCurveTo(0.03, -0.18, 0.06, -0.12);
    bladeShape.lineTo(0.08, -0.04);
    bladeShape.quadraticCurveTo(0.085, 0.02, 0.075, 0.08);
    bladeShape.closePath();

    const extrudeSettings = {
        depth: 0.006,
        bevelEnabled: true,
        bevelThickness: 0.003,
        bevelSize: 0.003,
        bevelSegments: 3
    };

    const bladeMain = new THREE.Mesh(
        new THREE.ExtrudeGeometry(bladeShape, extrudeSettings),
        M.ironEdge
    );
    bladeMain.position.z = -0.003;
    g.add(bladeMain);

    const bladeFront = new THREE.Mesh(
        new THREE.ExtrudeGeometry(bladeShape, { depth: 0.001, bevelEnabled: false }),
        M.ironBody
    );
    bladeFront.position.z = 0.006;
    bladeFront.scale.set(0.92, 0.95, 1);
    g.add(bladeFront);

    const bladeHL = new THREE.Mesh(
        new THREE.PlaneGeometry(0.06, 0.10),
        M.ironTip
    );
    bladeHL.position.set(-0.015, -0.01, 0.010);
    g.add(bladeHL);

    const socketShape = new THREE.Shape();
    socketShape.moveTo(-0.025, 0.12);
    socketShape.lineTo(-0.018, 0.08);
    socketShape.lineTo(0.018, 0.08);
    socketShape.lineTo(0.025, 0.12);
    socketShape.closePath();

    const socket = new THREE.Mesh(
        new THREE.ExtrudeGeometry(socketShape, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 2 }),
        M.ironDark
    );
    socket.position.z = -0.015;
    g.add(socket);

    const shaft = new THREE.Mesh(
        new THREE.CylinderGeometry(0.014, 0.018, 0.35, seg),
        M.ironBody
    );
    shaft.position.y = 0.28;
    g.add(shaft);

    const shaftHL = new THREE.Mesh(
        new THREE.CylinderGeometry(0.008, 0.010, 0.33, seg),
        M.ironTip
    );
    shaftHL.position.set(0.005, 0.28, 0.005);
    g.add(shaftHL);

    return g;
}

function createPickaxe() {
    const g = new THREE.Group();
    const seg = 24;

    const headGroup = new THREE.Group();
    headGroup.rotation.y = -1.2;

    const headMain = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.06, 0.04),
        M.ironBody
    );
    headMain.position.set(0, 0, 0);
    headGroup.add(headMain);

    const headTop = new THREE.Mesh(
        new THREE.BoxGeometry(0.064, 0.012, 0.044),
        M.ironEdge
    );
    headTop.position.set(0, 0.036, 0);
    headGroup.add(headTop);

    const headBot = new THREE.Mesh(
        new THREE.BoxGeometry(0.056, 0.008, 0.036),
        M.ironDark
    );
    headBot.position.set(0, -0.034, 0);
    headGroup.add(headBot);

    const headSide = new THREE.Mesh(
        new THREE.BoxGeometry(0.010, 0.052, 0.036),
        M.ironEdge
    );
    headSide.position.set(0.035, 0, 0);
    headGroup.add(headSide);

    const headSide2 = headSide.clone();
    headSide2.position.set(-0.035, 0, 0);
    headGroup.add(headSide2);

    function addHorn(side) {
        const horn = new THREE.Group();
        const steps = 14;
        const hornLen = 0.12;
        const hornCurve = 0.04;
        const thickBase = 0.030;
        const thickTip = 0.012;

        for (let i = 0; i < steps; i++) {
            const t0 = i / steps;
            const t1 = (i + 1) / steps;

            const x0 = side * (0.030 + t0 * hornLen);
            const y0 = t0 * t0 * hornCurve;
            const x1 = side * (0.030 + t1 * hornLen);
            const y1 = t1 * t1 * hornCurve;

            const dx = x1 - x0;
            const dy = y1 - y0;
            const len = Math.sqrt(dx * dx + dy * dy);
            const ang = Math.atan2(dy, dx);
            const th = thickBase + (thickTip - thickBase) * t0;

            const body = new THREE.Mesh(
                new THREE.BoxGeometry(len + 0.002, th, 0.026),
                M.ironBody
            );
            body.position.set(x0 + dx / 2, y0 + dy / 2, 0);
            body.rotation.z = ang;
            horn.add(body);

            const hl = new THREE.Mesh(
                new THREE.BoxGeometry(len + 0.001, th * 0.28, 0.030),
                M.ironEdge
            );
            hl.position.set(x0 + dx / 2, y0 + dy / 2 + th * 0.36, 0);
            hl.rotation.z = ang;
            horn.add(hl);

            const sh = new THREE.Mesh(
                new THREE.BoxGeometry(len + 0.001, th * 0.20, 0.022),
                M.ironDark
            );
            sh.position.set(x0 + dx / 2, y0 + dy / 2 - th * 0.38, 0);
            sh.rotation.z = ang;
            horn.add(sh);
        }

        const tipAng = Math.atan2(hornCurve, hornLen);
        const tip = new THREE.Mesh(
            new THREE.ConeGeometry(0.008, 0.035, 4),
            M.ironTip
        );
        tip.position.set(side * (0.030 + hornLen + 0.018), hornCurve + 0.005, 0);
        tip.rotation.z = side > 0 ? -Math.PI / 2 + tipAng : Math.PI / 2 - tipAng;
        horn.add(tip);

        const tipBase = new THREE.Mesh(
            new THREE.CylinderGeometry(0.006, 0.010, 0.012, 8),
            M.ironDark
        );
        tipBase.position.set(side * (0.030 + hornLen - 0.005), hornCurve - 0.005, 0);
        tipBase.rotation.z = side > 0 ? -Math.PI / 2 + tipAng * 0.6 : Math.PI / 2 - tipAng * 0.6;
        horn.add(tipBase);

        return horn;
    }

    headGroup.add(addHorn(-1));
    headGroup.add(addHorn(1));

    g.add(headGroup);

    const socket = new THREE.Mesh(
        new THREE.CylinderGeometry(0.014, 0.024, 0.035, seg),
        M.ironDark
    );
    socket.position.y = 0.010;
    g.add(socket);

    const shaft = new THREE.Mesh(
        new THREE.CylinderGeometry(0.012, 0.016, 0.44, seg),
        M.woodHandle
    );
    shaft.position.y = 0.24;
    g.add(shaft);

    const shaftHL = new THREE.Mesh(
        new THREE.CylinderGeometry(0.007, 0.009, 0.42, seg),
        M.woodLight
    );
    shaftHL.position.set(0.004, 0.24, 0.004);
    g.add(shaftHL);

    return g;
}

function createAxe() {
    const g = new THREE.Group();
    const seg = 24;

    const headGroup = new THREE.Group();
    headGroup.rotation.y = -1.2;

    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(-0.02, 0.09);
    bladeShape.lineTo(-0.08, 0.09);
    bladeShape.quadraticCurveTo(-0.12, 0.09, -0.14, 0.12);
    bladeShape.quadraticCurveTo(-0.16, 0.10, -0.16, 0.06);
    bladeShape.quadraticCurveTo(-0.16, 0.0, -0.14, -0.06);
    bladeShape.quadraticCurveTo(-0.16, -0.10, -0.14, -0.12);
    bladeShape.quadraticCurveTo(-0.12, -0.09, -0.08, -0.09);
    bladeShape.lineTo(-0.02, -0.09);
    bladeShape.closePath();

    const bladeMain = new THREE.Mesh(
        new THREE.ExtrudeGeometry(bladeShape, {
            depth: 0.025,
            bevelEnabled: true,
            bevelThickness: 0.003,
            bevelSize: 0.003,
            bevelSegments: 2
        }),
        M.ironEdge
    );
    bladeMain.position.z = -0.0125;
    headGroup.add(bladeMain);

    const bladeFront = new THREE.Mesh(
        new THREE.ExtrudeGeometry(bladeShape, { depth: 0.001, bevelEnabled: false }),
        M.ironBody
    );
    bladeFront.position.z = 0.015;
    bladeFront.scale.set(0.92, 0.94, 1);
    headGroup.add(bladeFront);

    const bladeHL = new THREE.Mesh(
        new THREE.PlaneGeometry(0.06, 0.08),
        M.ironTip
    );
    bladeHL.position.set(-0.09, 0.02, 0.018);
    headGroup.add(bladeHL);

    const barShape = new THREE.Shape();
    barShape.moveTo(-0.02, 0.09);
    barShape.lineTo(0.04, 0.09);
    barShape.lineTo(0.04, -0.09);
    barShape.lineTo(-0.02, -0.09);
    barShape.closePath();

    const bar = new THREE.Mesh(
        new THREE.ExtrudeGeometry(barShape, {
            depth: 0.025,
            bevelEnabled: true,
            bevelThickness: 0.002,
            bevelSize: 0.002,
            bevelSegments: 2
        }),
        M.woodHandle
    );
    bar.position.z = -0.0125;
    headGroup.add(bar);

    const barFront = new THREE.Mesh(
        new THREE.ExtrudeGeometry(barShape, { depth: 0.001, bevelEnabled: false }),
        M.woodLight
    );
    barFront.position.z = 0.015;
    barFront.scale.set(0.92, 0.94, 1);
    headGroup.add(barFront);

    g.add(headGroup);

    const transition = new THREE.Mesh(
        new THREE.CylinderGeometry(0.020, 0.026, 0.03, seg),
        M.woodHandle
    );
    transition.position.y = 0.10;
    g.add(transition);

    const transition2 = new THREE.Mesh(
        new THREE.CylinderGeometry(0.016, 0.020, 0.03, seg),
        M.woodDark
    );
    transition2.position.y = 0.13;
    g.add(transition2);

    const socket = new THREE.Mesh(
        new THREE.CylinderGeometry(0.014, 0.018, 0.05, seg),
        M.woodHandle
    );
    socket.position.y = 0.17;
    g.add(socket);

    const shaft = new THREE.Mesh(
        new THREE.CylinderGeometry(0.012, 0.016, 0.35, seg),
        M.woodHandle
    );
    shaft.position.y = 0.37;
    g.add(shaft);

    const shaftHL = new THREE.Mesh(
        new THREE.CylinderGeometry(0.007, 0.009, 0.33, seg),
        M.woodLight
    );
    shaftHL.position.set(0.003, 0.37, 0.003);
    g.add(shaftHL);

    return g;
}

function createRake() {
    const g = new THREE.Group();
    const seg = 24;

    const headGroup = new THREE.Group();
    headGroup.rotation.y = -1.2;

    const headMain = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.06, 0.04),
        M.ironBody
    );
    headMain.position.set(0, 0, 0);
    headGroup.add(headMain);

    const headTop = new THREE.Mesh(
        new THREE.BoxGeometry(0.064, 0.012, 0.044),
        M.ironEdge
    );
    headTop.position.set(0, 0.036, 0);
    headGroup.add(headTop);

    const headBot = new THREE.Mesh(
        new THREE.BoxGeometry(0.056, 0.008, 0.036),
        M.ironDark
    );
    headBot.position.set(0, -0.034, 0);
    headGroup.add(headBot);

    const headSide = new THREE.Mesh(
        new THREE.BoxGeometry(0.010, 0.052, 0.036),
        M.ironEdge
    );
    headSide.position.set(0.035, 0, 0);
    headGroup.add(headSide);

    const horn = new THREE.Group();
    const steps = 14;
    const hornLen = 0.12;
    const hornCurve = 0.04;
    const thickBase = 0.030;
    const thickTip = 0.012;

    for (let i = 0; i < steps; i++) {
        const t0 = i / steps;
        const t1 = (i + 1) / steps;

        const x0 = -(0.030 + t0 * hornLen);
        const y0 = t0 * t0 * hornCurve;
        const x1 = -(0.030 + t1 * hornLen);
        const y1 = t1 * t1 * hornCurve;

        const dx = x1 - x0;
        const dy = y1 - y0;
        const len = Math.sqrt(dx * dx + dy * dy);
        const ang = Math.atan2(dy, dx);
        const th = thickBase + (thickTip - thickBase) * t0;

        const body = new THREE.Mesh(
            new THREE.BoxGeometry(len + 0.002, th, 0.026),
            M.ironBody
        );
        body.position.set(x0 + dx / 2, y0 + dy / 2, 0);
        body.rotation.z = ang;
        horn.add(body);

        const hl = new THREE.Mesh(
            new THREE.BoxGeometry(len + 0.001, th * 0.28, 0.030),
            M.ironEdge
        );
        hl.position.set(x0 + dx / 2, y0 + dy / 2 + th * 0.36, 0);
        hl.rotation.z = ang;
        horn.add(hl);

        const sh = new THREE.Mesh(
            new THREE.BoxGeometry(len + 0.001, th * 0.20, 0.022),
            M.ironDark
        );
        sh.position.set(x0 + dx / 2, y0 + dy / 2 - th * 0.38, 0);
        sh.rotation.z = ang;
        horn.add(sh);
    }

    const tipAng = Math.atan2(hornCurve, hornLen);
    const tip = new THREE.Mesh(
        new THREE.ConeGeometry(0.008, 0.035, 4),
        M.ironTip
    );
    tip.position.set(-(0.030 + hornLen + 0.018), hornCurve + 0.005, 0);
    tip.rotation.z = Math.PI / 2 - tipAng;
    horn.add(tip);

    const tipBase = new THREE.Mesh(
        new THREE.CylinderGeometry(0.006, 0.010, 0.012, 8),
        M.ironDark
    );
    tipBase.position.set(-(0.030 + hornLen - 0.005), hornCurve - 0.005, 0);
    tipBase.rotation.z = Math.PI / 2 - tipAng * 0.6;
    horn.add(tipBase);

    headGroup.add(horn);

    g.add(headGroup);

    const socket = new THREE.Mesh(
        new THREE.CylinderGeometry(0.014, 0.024, 0.035, seg),
        M.ironDark
    );
    socket.position.y = 0.010;
    g.add(socket);

    const shaft = new THREE.Mesh(
        new THREE.CylinderGeometry(0.011, 0.015, 0.44, seg),
        M.woodHandle
    );
    shaft.position.y = 0.24;
    g.add(shaft);

    const shaftHL = new THREE.Mesh(
        new THREE.CylinderGeometry(0.006, 0.008, 0.42, seg),
        M.woodLight
    );
    shaftHL.position.set(0.004, 0.24, 0.004);
    g.add(shaftHL);

    return g;
}

function createBucket(water) {
    const g = new THREE.Group();

    const bodyGeo = new THREE.CylinderGeometry(0.055, 0.04, 0.1, 16, 1, true);
    const body = new THREE.Mesh(bodyGeo, M.bucketBody);
    g.add(body);

    const bottomGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.008, 16);
    const bottom = new THREE.Mesh(bottomGeo, M.bucketBottom);
    bottom.position.y = -0.05;
    g.add(bottom);

    const rimGeo = new THREE.TorusGeometry(0.055, 0.005, 8, 16);
    const rim = new THREE.Mesh(rimGeo, M.bucketRim);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.05;
    g.add(rim);

    const rimBot = new THREE.Mesh(
        new THREE.TorusGeometry(0.04, 0.004, 8, 16),
        M.bucketRim
    );
    rimBot.rotation.x = Math.PI / 2;
    rimBot.position.y = -0.05;
    g.add(rimBot);

    const handlePts = [];
    for (let i = 0; i <= 20; i++) {
        const a = (i / 20) * Math.PI;
        handlePts.push(new THREE.Vector3(Math.cos(a) * 0.04, Math.sin(a) * 0.06 + 0.05, 0));
    }
    const handleCurve = new THREE.CatmullRomCurve3(handlePts);
    const handleGeo = new THREE.TubeGeometry(handleCurve, 16, 0.004, 6, false);
    const handle = new THREE.Mesh(handleGeo, M.bucketHandle);
    g.add(handle);

    if (water) {
        const waterGeo = new THREE.CylinderGeometry(0.048, 0.035, 0.06, 16);
        const waterMesh = new THREE.Mesh(waterGeo, M.waterFill);
        waterMesh.position.y = -0.01;
        g.add(waterMesh);
    }

    return g;
}

function createFist() {
    const g = new THREE.Group();
    const seg = 8;

    const wrist = new THREE.Mesh(
        new THREE.BoxGeometry(0.055, 0.06, 0.055),
        M.skinMain
    );
    wrist.position.y = -0.055;
    g.add(wrist);

    const palm = new THREE.Mesh(
        new THREE.BoxGeometry(0.065, 0.05, 0.06),
        M.skinMain
    );
    palm.position.y = -0.02;
    g.add(palm);

    const fingers = new THREE.Group();
    for (let i = 0; i < 4; i++) {
        const finger = new THREE.Mesh(
            new THREE.BoxGeometry(0.014, 0.035, 0.045),
            M.skinMain
        );
        finger.position.set(-0.021 + i * 0.014, 0, 0);
        fingers.add(finger);

        const knuckle = new THREE.Mesh(
            new THREE.BoxGeometry(0.016, 0.012, 0.048),
            M.skinKnuckle
        );
        knuckle.position.set(-0.021 + i * 0.014, 0.012, 0);
        fingers.add(knuckle);
    }
    fingers.position.set(0.003, 0.008, -0.005);
    g.add(fingers);

    const thumb = new THREE.Mesh(
        new THREE.BoxGeometry(0.018, 0.03, 0.025),
        M.skinMain
    );
    thumb.position.set(-0.04, -0.005, -0.015);
    thumb.rotation.z = 0.5;
    g.add(thumb);

    return g;
}

export function initTools3D(scene, camera) {
    initMaterials();
    for (const k in iconCache) delete iconCache[k];
    camRef = camera;
    handGroup = new THREE.Group();
    handGroup.renderOrder = 999;
    handGroup.visible = false;

    toolMeshes[TOOL.HAND] = createFist();
    toolMeshes[TOOL.SHOVEL] = createShovel();
    toolMeshes[TOOL.PICKAXE] = createPickaxe();
    toolMeshes[TOOL.AXE] = createAxe();
    toolMeshes[TOOL.RAKE] = createRake();
    toolMeshes[TOOL.BUCKET] = createBucket(false);
    toolMeshes[TOOL.BUCKET_WATER] = createBucket(true);

    for (const key in toolMeshes) {
        toolMeshes[key].visible = false;
        handGroup.add(toolMeshes[key]);
    }

    handGroup.traverse(child => {
        if (child.isMesh) {
            child.material = child.material.clone();
            child.material.fog = false;
            child.castShadow = false;
            child.receiveShadow = false;
        }
    });

    scene.add(handGroup);
}

function getToolMesh(type) {
    return toolMeshes[type] || null;
}

export function updateTools3D(dt, inventory, selSlot) {
    if (!handGroup) return;
    const locked = document.pointerLockElement != null;
    handGroup.visible = locked;
    if (!locked) return;

    const slot = inventory[selSlot];
    const newType = slot ? slot.type : -1;

    if (newType !== currentType) {
        if (currentType !== null) {
            const oldMesh = getToolMesh(currentType);
            if (oldMesh) oldMesh.visible = false;
        }
        currentType = newType;
        const mesh = getToolMesh(currentType);
        if (mesh) {
            mesh.visible = true;
            swapTime = 0;
            swapDir = 1;
        }
    }

    if (currentType === null || !getToolMesh(currentType)) {
        handGroup.visible = false;
        return;
    }

    idleTime += dt;

    const isHand = currentType === TOOL.HAND;
    let offsetX = isHand ? 0.08 : 0.10;
    let offsetY = isHand ? -0.06 : -0.04;
    let offsetZ = isHand ? -0.10 : -0.12;
    let rotX = isHand ? -0.2 : -0.3;
    let rotZ = isHand ? 0.0 : 0.15;
    let toolScale = isHand ? 0.40 : 0.35;

    const isMoving = (Input.keys.KeyW || Input.keys.KeyS || Input.keys.KeyA || Input.keys.KeyD);

    if (isMoving) {
        const bobSpeed = 10;
        const bobAmount = 0.006;
        offsetY += Math.sin(idleTime * bobSpeed) * bobAmount;
        offsetX += Math.cos(idleTime * bobSpeed * 0.5) * bobAmount * 0.5;
    } else {
        const breathe = Math.sin(idleTime * 1.5) * 0.002;
        offsetY += breathe;
    }

    if (swingTime > 0) {
        swingTime -= dt * (isHand ? 14 : SWING_SPEED);
        if (swingTime < 0) swingTime = 0;
        const t = 1 - swingTime;
        if (isHand) {
            const punch = Math.sin(t * Math.PI) * 0.12;
            offsetZ -= punch;
            offsetY -= Math.sin(t * Math.PI) * 0.02;
        } else {
            const swing = Math.sin(t * Math.PI) * 0.35;
            rotZ -= swing;
            offsetY -= Math.sin(t * Math.PI) * 0.03;
            offsetZ += Math.sin(t * Math.PI) * 0.015;
        }
    }

    swapTime += dt * SWAP_SPEED * swapDir;
    if (swapTime > 1) { swapTime = 1; swapDir = 0; }
    if (swapTime < 0) swapTime = 0;
    const easeT = swapTime < 0.5 ? 2 * swapTime * swapTime : -1 + (4 - 2 * swapTime) * swapTime;
    offsetY += (1 - easeT) * 0.12;

    if (camRef) {
        handGroup.position.copy(camRef.position);
        const offset = new THREE.Vector3(offsetX, offsetY, offsetZ);
        offset.applyEuler(camRef.rotation);
        handGroup.position.add(offset);
        handGroup.rotation.copy(camRef.rotation);
        handGroup.rotateZ(rotZ);
        handGroup.rotateX(rotX);
        handGroup.scale.set(toolScale, -toolScale, toolScale);
    }
}

export function triggerSwing() { swingTime = 1; }

export function notifySelectionChanged() {
    if (currentType !== null) {
        const oldMesh = getToolMesh(currentType);
        if (oldMesh) oldMesh.visible = false;
    }
    currentType = null;
    swapTime = 0;
    swapDir = 1;
}

const iconCache = {};

const PALETTE = {
    wood: '#8B5A2B',
    woodLight: '#A8784A',
    woodDark: '#5C3218',
    woodStroke: '#3D1E0A',
    metal: '#A0AAB4',
    metalLight: '#C8D0D8',
    metalDark: '#6A7480',
    metalTip: '#D8E0E8',
    metalStroke: '#4A5058',
    guard: '#9A7030',
    guardLight: '#C09848',
    guardDark: '#6A4820',
    gold: '#D4A020',
    goldLight: '#F0C848',
    goldDark: '#A07810',
    goldTip: '#F8D868',
    goldHighlight: '#FFF0A0',
    goldStroke: '#705010',
    bucketBody: '#888888',
    bucketRim: '#AAAAAA',
    bucketDark: '#666666',
    water: '#3388CC',
    waterLight: '#55AAEE',
};

function createIconCanvas() {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    return { canvas: c, ctx: c.getContext('2d') };
}

function drawHandle(ctx, cx, cy, angle, handleLen, pommelSize) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    const hw = 4;

    ctx.fillStyle = PALETTE.woodStroke;
    ctx.fillRect(-hw - 1, -handleLen, hw * 2 + 3, handleLen + pommelSize * 0.5);

    ctx.fillStyle = PALETTE.woodDark;
    ctx.fillRect(-hw, -handleLen, hw * 2, handleLen + pommelSize * 0.5);

    ctx.fillStyle = PALETTE.wood;
    ctx.fillRect(-hw + 1, -handleLen, hw * 2 - 2, handleLen);

    ctx.fillStyle = PALETTE.woodLight;
    ctx.fillRect(-hw + 2, -handleLen + 2, 2, handleLen - 4);

    ctx.fillStyle = PALETTE.guardDark;
    ctx.beginPath();
    ctx.moveTo(-8, -2);
    ctx.lineTo(0, -8);
    ctx.lineTo(8, -2);
    ctx.lineTo(6, 2);
    ctx.lineTo(-6, 2);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = PALETTE.guard;
    ctx.beginPath();
    ctx.moveTo(-6, -1);
    ctx.lineTo(0, -6);
    ctx.lineTo(6, -1);
    ctx.lineTo(4, 2);
    ctx.lineTo(-4, 2);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = PALETTE.guardLight;
    ctx.beginPath();
    ctx.moveTo(-4, 0);
    ctx.lineTo(0, -4);
    ctx.lineTo(2, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = PALETTE.woodDark;
    ctx.beginPath();
    ctx.moveTo(-pommelSize * 0.5, 0);
    ctx.lineTo(0, pommelSize * 0.7);
    ctx.lineTo(pommelSize * 0.5, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = PALETTE.wood;
    ctx.beginPath();
    ctx.moveTo(-pommelSize * 0.35, 0.5);
    ctx.lineTo(0, pommelSize * 0.5);
    ctx.lineTo(pommelSize * 0.35, 0.5);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
}

function drawShovelIcon(ctx) {
    ctx.save();
    ctx.translate(64, 68);

    ctx.fillStyle = PALETTE.metalStroke;
    ctx.fillRect(-3.5, -8, 7, 48);
    ctx.fillStyle = PALETTE.metalDark;
    ctx.fillRect(-3, -7, 6, 46);
    ctx.fillStyle = PALETTE.metal;
    ctx.fillRect(-1.5, -6, 3, 44);
    ctx.fillStyle = PALETTE.metalLight;
    ctx.fillRect(0, -5, 1.5, 40);

    const bx = 0, by = -36;
    ctx.fillStyle = PALETTE.metalStroke;
    ctx.beginPath();
    ctx.moveTo(bx - 22, by + 12);
    ctx.lineTo(bx + 22, by + 12);
    ctx.lineTo(bx + 16, by - 18);
    ctx.lineTo(bx, by - 36);
    ctx.lineTo(bx - 16, by - 18);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = PALETTE.metalDark;
    ctx.beginPath();
    ctx.moveTo(bx - 19, by + 10);
    ctx.lineTo(bx + 19, by + 10);
    ctx.lineTo(bx + 14, by - 15);
    ctx.lineTo(bx, by - 32);
    ctx.lineTo(bx - 14, by - 15);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = PALETTE.metal;
    ctx.beginPath();
    ctx.moveTo(bx - 15, by + 8);
    ctx.lineTo(bx + 15, by + 8);
    ctx.lineTo(bx + 11, by - 12);
    ctx.lineTo(bx, by - 27);
    ctx.lineTo(bx - 11, by - 12);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = PALETTE.metalLight;
    ctx.beginPath();
    ctx.moveTo(bx - 8, by + 6);
    ctx.lineTo(bx + 3, by + 6);
    ctx.lineTo(bx + 2, by - 8);
    ctx.lineTo(bx - 7, by - 8);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
}

function drawPickaxeIcon(ctx) {
    ctx.save();
    ctx.translate(64, 66);
    ctx.rotate(-0.3);

    drawHandle(ctx, 0, 0, 0, 38, 10);

    const headY = -44;
    ctx.fillStyle = PALETTE.metalStroke;
    ctx.fillRect(-8, headY - 6, 16, 14);

    ctx.fillStyle = PALETTE.metalDark;
    ctx.fillRect(-7, headY - 5, 14, 12);

    ctx.fillStyle = PALETTE.metal;
    ctx.fillRect(-6, headY - 4, 12, 10);

    ctx.fillStyle = PALETTE.metalLight;
    ctx.fillRect(-5, headY - 3, 10, 3);

    ctx.strokeStyle = PALETTE.metalStroke;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-8, headY);
    ctx.quadraticCurveTo(-14, headY - 4, -20, headY - 4);
    ctx.lineTo(-22, headY);
    ctx.quadraticCurveTo(-20, headY + 4, -14, headY + 2);
    ctx.lineTo(-8, headY + 2);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = PALETTE.metal;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-8, headY - 1);
    ctx.quadraticCurveTo(-13, headY - 3, -18, headY - 3);
    ctx.lineTo(-19, headY);
    ctx.quadraticCurveTo(-18, headY + 2, -13, headY + 1);
    ctx.lineTo(-8, headY + 1);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = PALETTE.metalStroke;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(8, headY);
    ctx.quadraticCurveTo(14, headY - 4, 20, headY - 4);
    ctx.lineTo(22, headY);
    ctx.quadraticCurveTo(20, headY + 4, 14, headY + 2);
    ctx.lineTo(8, headY + 2);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = PALETTE.metal;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(8, headY - 1);
    ctx.quadraticCurveTo(13, headY - 3, 18, headY - 3);
    ctx.lineTo(19, headY);
    ctx.quadraticCurveTo(18, headY + 2, 13, headY + 1);
    ctx.lineTo(8, headY + 1);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
}

function drawAxeIcon(ctx) {
    ctx.save();
    ctx.translate(64, 66);
    ctx.rotate(-0.3);

    drawHandle(ctx, 0, 0, 0, 42, 10);

    const headY = -44;
    ctx.fillStyle = PALETTE.metalStroke;
    ctx.beginPath();
    ctx.moveTo(-2, headY + 8);
    ctx.lineTo(26, headY + 8);
    ctx.lineTo(32, headY + 2);
    ctx.lineTo(34, headY - 4);
    ctx.lineTo(32, headY - 10);
    ctx.lineTo(26, headY - 14);
    ctx.lineTo(-2, headY - 14);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = PALETTE.metalDark;
    ctx.beginPath();
    ctx.moveTo(0, headY + 6);
    ctx.lineTo(22, headY + 6);
    ctx.lineTo(28, headY + 0);
    ctx.lineTo(30, headY - 6);
    ctx.lineTo(28, headY - 10);
    ctx.lineTo(22, headY - 12);
    ctx.lineTo(0, headY - 12);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = PALETTE.metal;
    ctx.beginPath();
    ctx.moveTo(1, headY + 4);
    ctx.lineTo(18, headY + 4);
    ctx.lineTo(24, headY - 2);
    ctx.lineTo(24, headY - 8);
    ctx.lineTo(18, headY - 10);
    ctx.lineTo(1, headY - 10);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = PALETTE.metalLight;
    ctx.beginPath();
    ctx.moveTo(2, headY + 2);
    ctx.lineTo(14, headY + 2);
    ctx.lineTo(18, headY - 4);
    ctx.lineTo(14, headY - 8);
    ctx.lineTo(2, headY - 8);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = PALETTE.woodDark;
    ctx.fillRect(-6, headY - 10, 6, 18);
    ctx.fillStyle = PALETTE.wood;
    ctx.fillRect(-5, headY - 9, 4, 16);

    ctx.restore();
}

function drawRakeIcon(ctx) {
    ctx.save();
    ctx.translate(64, 66);
    ctx.rotate(-0.3);

    drawHandle(ctx, 0, 0, 0, 38, 10);

    const headY = -42;

    ctx.fillStyle = PALETTE.metalStroke;
    ctx.beginPath();
    ctx.moveTo(-2, headY + 3);
    ctx.quadraticCurveTo(-10, headY + 3, -18, headY + 1);
    ctx.lineTo(-24, headY - 1);
    ctx.lineTo(-24, headY - 7);
    ctx.lineTo(-18, headY - 9);
    ctx.quadraticCurveTo(-10, headY - 7, -2, headY - 7);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = PALETTE.metal;
    ctx.beginPath();
    ctx.moveTo(-2, headY + 2);
    ctx.quadraticCurveTo(-9, headY + 2, -16, headY + 1);
    ctx.lineTo(-21, headY - 1);
    ctx.lineTo(-21, headY - 6);
    ctx.lineTo(-16, headY - 7);
    ctx.quadraticCurveTo(-9, headY - 6, -2, headY - 6);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = PALETTE.metalLight;
    ctx.beginPath();
    ctx.moveTo(-2, headY);
    ctx.quadraticCurveTo(-7, headY, -12, headY);
    ctx.lineTo(-14, headY - 1);
    ctx.lineTo(-12, headY - 2);
    ctx.quadraticCurveTo(-7, headY - 2, -2, headY - 2);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = PALETTE.metalStroke;
    ctx.beginPath();
    ctx.moveTo(-2, headY - 7);
    ctx.lineTo(0, headY - 7);
    ctx.lineTo(0, headY + 3);
    ctx.lineTo(-2, headY + 3);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = PALETTE.metalDark;
    ctx.beginPath();
    ctx.moveTo(-1.5, headY - 6);
    ctx.lineTo(-0.5, headY - 6);
    ctx.lineTo(-0.5, headY + 2);
    ctx.lineTo(-1.5, headY + 2);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
}

function drawBucketIcon(ctx, water) {
    ctx.save();
    ctx.translate(64, 64);

    ctx.fillStyle = PALETTE.bucketDark;
    ctx.beginPath();
    ctx.moveTo(-24, -8);
    ctx.lineTo(-20, 28);
    ctx.lineTo(20, 28);
    ctx.lineTo(24, -8);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = PALETTE.bucketBody;
    ctx.beginPath();
    ctx.moveTo(-22, -6);
    ctx.lineTo(-18, 26);
    ctx.lineTo(18, 26);
    ctx.lineTo(22, -6);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = PALETTE.bucketRim;
    ctx.fillRect(-26, -10, 52, 6);
    ctx.fillStyle = PALETTE.bucketDark;
    ctx.fillRect(-26, -4, 52, 3);

    ctx.strokeStyle = PALETTE.bucketDark;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -14, 18, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
    ctx.strokeStyle = PALETTE.bucketRim;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -14, 18, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();

    if (water) {
        ctx.fillStyle = PALETTE.water;
        ctx.beginPath();
        ctx.moveTo(-19, 0);
        ctx.lineTo(-17, 24);
        ctx.lineTo(17, 24);
        ctx.lineTo(19, 0);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = PALETTE.waterLight;
        ctx.beginPath();
        ctx.moveTo(-17, 4);
        ctx.lineTo(-15, 20);
        ctx.lineTo(15, 20);
        ctx.lineTo(17, 4);
        ctx.closePath();
        ctx.fill();
    }

    ctx.restore();
}

function drawHandIcon(ctx) {
    const skin = '#D8A06D';
    const skinDark = '#C08850';
    const knuckle = '#BF7A45';

    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.roundRect(44, 55, 40, 50, 6);
    ctx.fill();

    ctx.fillStyle = skinDark;
    ctx.beginPath();
    ctx.roundRect(42, 95, 44, 18, 4);
    ctx.fill();

    for (let i = 0; i < 4; i++) {
        const x = 48 + i * 8;
        ctx.fillStyle = skin;
        ctx.beginPath();
        ctx.roundRect(x, 35, 7, 25, 3);
        ctx.fill();

        ctx.fillStyle = knuckle;
        ctx.beginPath();
        ctx.roundRect(x - 1, 33, 9, 7, 2);
        ctx.fill();
    }

    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.roundRect(36, 60, 10, 18, 4);
    ctx.fill();

    ctx.strokeStyle = knuckle;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(48, 42);
    ctx.lineTo(76, 42);
    ctx.stroke();
}

function renderToolIcon(toolType) {
    const td = TOOL_DATA[toolType];
    if (!td) return null;
    const { canvas, ctx } = createIconCanvas();
    ctx.clearRect(0, 0, 128, 128);
    switch (td.toolType) {
        case 'hand': drawHandIcon(ctx); break;
        case 'shovel': drawShovelIcon(ctx); break;
        case 'pickaxe': drawPickaxeIcon(ctx); break;
        case 'axe': drawAxeIcon(ctx); break;
        case 'rake': drawRakeIcon(ctx); break;
        case 'bucket': drawBucketIcon(ctx, false); break;
        case 'bucket_water': drawBucketIcon(ctx, true); break;
        default: return null;
    }
    return canvas.toDataURL();
}

export function getToolIcon3D(toolType) {
    if (iconCache[toolType]) return iconCache[toolType];
    const url = renderToolIcon(toolType);
    if (url) iconCache[toolType] = url;
    return url;
}

export function clearIconCache() { for (const k in iconCache) delete iconCache[k]; }
