import { BLOCK_SIZE } from './blocks.js';

const WEATHER = {
    CLEAR: 0,
    CLOUDY: 1,
    RAINY: 2,
    STORMY: 3,
    SANDSTORM: 4,
};

const WEATHER_NAMES = ['Despejado', 'Nublado', 'Lluvia', 'Tormenta', 'Tormenta de arena'];

const WEATHER_DURATIONS = {
    [WEATHER.CLEAR]:    { min: 60, max: 120 },
    [WEATHER.CLOUDY]:   { min: 40, max: 80 },
    [WEATHER.RAINY]:    { min: 50, max: 100 },
    [WEATHER.STORMY]:   { min: 30, max: 60 },
    [WEATHER.SANDSTORM]:{ min: 40, max: 70 },
};

// biome restrictions: which weather is allowed per biome
// 0=plains, 1=desert, 2=ocean, 3=mountains, 4=cold, 5=forest, 6=lake
const BIOME_WEATHER = {
    [WEATHER.CLEAR]:    [0, 1, 2, 3, 4, 5, 6],
    [WEATHER.CLOUDY]:   [0, 1, 2, 3, 4, 5, 6],
    [WEATHER.RAINY]:    [0, 2, 3, 4, 5, 6],
    [WEATHER.STORMY]:   [0, 2, 5, 6],
    [WEATHER.SANDSTORM]:[1],
};

const WEATHER_TRANSITIONS = {
    [WEATHER.CLEAR]:    [WEATHER.CLEAR, WEATHER.CLOUDY, WEATHER.CLOUDY],
    [WEATHER.CLOUDY]:   [WEATHER.CLEAR, WEATHER.RAINY, WEATHER.RAINY],
    [WEATHER.RAINY]:    [WEATHER.CLOUDY, WEATHER.STORMY, WEATHER.STORMY],
    [WEATHER.STORMY]:   [WEATHER.RAINY, WEATHER.CLOUDY, WEATHER.CLEAR],
    [WEATHER.SANDSTORM]:[WEATHER.CLEAR, WEATHER.CLOUDY, WEATHER.CLEAR],
};

let currentState = WEATHER.CLEAR;
let nextState = WEATHER.CLEAR;
let stateTimer = 0;
let transitionProgress = 0;
let windX = 0, windZ = 0;
let windTargetX = 0, windTargetZ = 0;
let windTimer = 0;

// ——— Rain particles ———
const RAIN_COUNT = 1200;
let rainGeo, rainMat, rainMesh;
const rainPositions = new Float32Array(RAIN_COUNT * 3);
const rainVelocities = new Float32Array(RAIN_COUNT);

// ——— Sand particles ———
const SAND_COUNT = 800;
let sandGeo, sandMat, sandMesh;
const sandPositions = new Float32Array(SAND_COUNT * 3);
const sandVelocities = new Float32Array(SAND_COUNT * 3);

// ——— Clouds ———
const CLOUD_COUNT = 25;
let clouds = [];

// ——— Lightning ———
let lightningTimer = 0;
let lightningFlash = 0;
let lightningBolt = null;

// ——— Stars ———
let starsMesh = null;

export function initWeather(scene) {
    // rain geometry
    rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
    rainMat = new THREE.PointsMaterial({
        color: 0xaaccff,
        size: 0.08,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
    });
    rainMesh = new THREE.Points(rainGeo, rainMat);
    rainMesh.frustumCulled = false;
    scene.add(rainMesh);

    for (let i = 0; i < RAIN_COUNT; i++) {
        rainPositions[i * 3] = (Math.random() - 0.5) * 80;
        rainPositions[i * 3 + 1] = Math.random() * 30;
        rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 80;
        rainVelocities[i] = 15 + Math.random() * 10;
    }
    rainGeo.attributes.position.needsUpdate = true;

    // sand geometry
    sandGeo = new THREE.BufferGeometry();
    sandGeo.setAttribute('position', new THREE.BufferAttribute(sandPositions, 3));
    sandMat = new THREE.PointsMaterial({
        color: 0xd4b896,
        size: 0.12,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
    });
    sandMesh = new THREE.Points(sandGeo, sandMat);
    sandMesh.frustumCulled = false;
    scene.add(sandMesh);

    for (let i = 0; i < SAND_COUNT; i++) {
        sandPositions[i * 3] = (Math.random() - 0.5) * 80;
        sandPositions[i * 3 + 1] = Math.random() * 12 + 1;
        sandPositions[i * 3 + 2] = (Math.random() - 0.5) * 80;
        sandVelocities[i * 3] = 0;
        sandVelocities[i * 3 + 1] = 0;
        sandVelocities[i * 3 + 2] = 0;
    }
    sandGeo.attributes.position.needsUpdate = true;

    // clouds
    for (let i = 0; i < CLOUD_COUNT; i++) {
        const cloud = createCloud(scene);
        clouds.push(cloud);
    }

    // stars
    starsMesh = createStars(scene);

    // initial weather
    stateTimer = 30 + Math.random() * 40;
    windTargetX = (Math.random() - 0.5) * 2;
    windTargetZ = (Math.random() - 0.5) * 2;
}

let _cloudMat = null;
function createCloud(scene) {
    const g = new THREE.Group();
    if (!_cloudMat) _cloudMat = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 });

    const puffs = 4 + Math.floor(Math.random() * 4);
    for (let i = 0; i < puffs; i++) {
        const w = 2 + Math.random() * 3;
        const h = 0.8 + Math.random() * 1.2;
        const d = 1.5 + Math.random() * 2;
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), _cloudMat);
        mesh.position.set(
            (Math.random() - 0.5) * 4,
            (Math.random() - 0.5) * 0.5,
            (Math.random() - 0.5) * 2
        );
        mesh.castShadow = false;
        g.add(mesh);
    }

    g.position.set(
        (Math.random() - 0.5) * 200,
        25 + Math.random() * 15,
        (Math.random() - 0.5) * 200
    );
    g.scale.set(1.5, 1, 1.5);
    scene.add(g);

    return {
        group: g,
        speed: 0.3 + Math.random() * 0.8,
        baseY: g.position.y,
        wobbleOffset: Math.random() * Math.PI * 2,
    };
}

function createStars(scene) {
    const count = 500;
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);

    for (let i = 0; i < count; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const r = 90 + Math.random() * 10;
        positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
        positions[i * 3 + 1] = Math.abs(r * Math.cos(phi));
        positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
        sizes[i] = 0.15 + Math.random() * 0.25;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

    const mat = new THREE.PointsMaterial({
        color: 0xffffff,
        size: 0.3,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
        sizeAttenuation: true,
    });

    const mesh = new THREE.Points(geo, mat);
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
}

function randomDuration(state) {
    const d = WEATHER_DURATIONS[state];
    return d.min + Math.random() * (d.max - d.min);
}

function pickNextWeather(current, biome) {
    const options = WEATHER_TRANSITIONS[current].filter(w => {
        const allowed = BIOME_WEATHER[w];
        return allowed && allowed.includes(biome);
    });
    if (options.length === 0) return WEATHER.CLEAR;
    return options[Math.floor(Math.random() * options.length)];
}

function forceBiomeWeather(biome) {
    const all = [WEATHER.CLEAR, WEATHER.CLOUDY, WEATHER.RAINY, WEATHER.STORMY, WEATHER.SANDSTORM];
    const allowed = all.filter(w => {
        const list = BIOME_WEATHER[w];
        return list && list.includes(biome);
    });
    if (allowed.length === 0) return WEATHER.CLEAR;
    return allowed[Math.floor(Math.random() * allowed.length)];
}

export function updateWeather(dt, cameraPos, dayTime, DAY_CYCLE_SECONDS, biome) {
    stateTimer -= dt;

    if (stateTimer <= 0) {
        currentState = nextState;
        nextState = pickNextWeather(currentState, biome);
        stateTimer = randomDuration(currentState);
        transitionProgress = 0;
    }

    // biome override: if current weather isn't allowed here, force a valid one
    const currentAllowed = BIOME_WEATHER[currentState];
    if (currentAllowed && !currentAllowed.includes(biome)) {
        currentState = forceBiomeWeather(biome);
        nextState = pickNextWeather(currentState, biome);
        stateTimer = randomDuration(currentState);
        transitionProgress = 0;
    }

    transitionProgress = Math.min(1, transitionProgress + dt * 0.5);

    // wind
    windTimer -= dt;
    if (windTimer <= 0) {
        windTargetX = (Math.random() - 0.5) * 3;
        windTargetZ = (Math.random() - 0.5) * 3;
        windTimer = 5 + Math.random() * 10;
    }
    windX += (windTargetX - windX) * dt * 0.3;
    windZ += (windTargetZ - windZ) * dt * 0.3;

    const isRaining = currentState === WEATHER.RAINY || currentState === WEATHER.STORMY ||
                      nextState === WEATHER.RAINY || nextState === WEATHER.STORMY;
    const isSandstorm = currentState === WEATHER.SANDSTORM || nextState === WEATHER.SANDSTORM;
    const isStormy = currentState === WEATHER.STORMY || nextState === WEATHER.STORMY;

    // rain intensity
    let rainIntensity = 0;
    if (isRaining) {
        rainIntensity = currentState === WEATHER.RAINY ? 0.5 : 0.8;
        if (nextState !== currentState) rainIntensity *= transitionProgress;
    }

    // sand intensity
    let sandIntensity = 0;
    if (isSandstorm) {
        sandIntensity = 0.7;
        if (nextState !== currentState) sandIntensity *= transitionProgress;
    }

    // ——— Update rain ———
    if (rainMesh && rainIntensity > 0.01) {
        rainMat.opacity = rainIntensity * 0.6;
        const cp = cameraPos;
        for (let i = 0; i < RAIN_COUNT; i++) {
            rainPositions[i * 3] += windX * dt * 2;
            rainPositions[i * 3 + 1] -= rainVelocities[i] * dt;
            rainPositions[i * 3 + 2] += windZ * dt * 2;

            if (rainPositions[i * 3 + 1] < -1) {
                rainPositions[i * 3] = cp.x + (Math.random() - 0.5) * 60;
                rainPositions[i * 3 + 1] = 25 + Math.random() * 5;
                rainPositions[i * 3 + 2] = cp.z + (Math.random() - 0.5) * 60;
            }
        }
        rainGeo.attributes.position.needsUpdate = true;
    }

    // ——— Update sand ———
    if (sandMesh && sandIntensity > 0.01) {
        sandMat.opacity = sandIntensity * 0.5;
        for (let i = 0; i < SAND_COUNT; i++) {
            sandPositions[i * 3] += (windX * 4 + 2) * dt;
            sandPositions[i * 3 + 1] += Math.sin(dayTime * 3 + i) * 0.5 * dt;
            sandPositions[i * 3 + 2] += windZ * 4 * dt;

            if (sandPositions[i * 3] > 40) {
                sandPositions[i * 3] = -40;
                sandPositions[i * 3 + 1] = Math.random() * 12 + 1;
                sandPositions[i * 3 + 2] = cameraPos.z + (Math.random() - 0.5) * 60;
            }
        }
        sandGeo.attributes.position.needsUpdate = true;
    }

    // ——— Update clouds ———
    const cloudCover = getCloudCover();
    for (const c of clouds) {
        c.group.position.x += (c.speed + windX) * dt;
        c.group.position.z += windZ * dt * 0.5;
        c.group.position.y = c.baseY + Math.sin(dayTime * 0.5 + c.wobbleOffset) * 0.5;

        if (c.group.position.x > 120) c.group.position.x = -120;
        if (c.group.position.x < -120) c.group.position.x = 120;
        if (c.group.position.z > 120) c.group.position.z = -120;
        if (c.group.position.z < -120) c.group.position.z = 120;

    }

    if (_cloudMat) {
        _cloudMat.opacity = cloudCover * 0.7;
    }

    // ——— Stars ———
    if (starsMesh) {
        const angle = (dayTime / DAY_CYCLE_SECONDS) * Math.PI * 2;
        const sunY = Math.sin(angle);
        let starOpacity = 0;
        if (sunY < 0) {
            starOpacity = Math.min(1, -sunY * 3);
        } else if (sunY < 0.15) {
            starOpacity = Math.max(0, (0.15 - sunY) / 0.15);
        }
        if (isRaining || isSandstorm) starOpacity *= 0.3;
        starsMesh.material.opacity = starOpacity;
    }

    // ——— Lightning ———
    if (isStormy) {
        lightningTimer -= dt;
        if (lightningTimer <= 0) {
            lightningFlash = 1.0;
            lightningTimer = 3 + Math.random() * 8;
            if (!lightningBolt) {
                lightningBolt = createLightningBolt();
                scene.add(lightningBolt);
            }
            positionLightningBolt(cameraPos);
            lightningBolt.visible = true;
        }
    }

    if (lightningFlash > 0) {
        lightningFlash -= dt * 4;
        if (lightningFlash <= 0) {
            lightningFlash = 0;
            if (lightningBolt) lightningBolt.visible = false;
        }
    }
}

function createLightningBolt() {
    const points = [];
    const segments = 8;
    for (let i = 0; i <= segments; i++) {
        const t = i / segments;
        points.push(new THREE.Vector3(
            (Math.random() - 0.5) * 2,
            25 * (1 - t),
            (Math.random() - 0.5) * 2
        ));
    }
    const geo = new THREE.BufferGeometry().setFromPoints(points);
    const mat = new THREE.LineBasicMaterial({ color: 0xffffaa, linewidth: 2 });
    const line = new THREE.Line(geo, mat);
    line.visible = false;
    return line;
}

function positionLightningBolt(cameraPos) {
    if (!lightningBolt) return;
    lightningBolt.position.set(
        cameraPos.x + (Math.random() - 0.5) * 60,
        0,
        cameraPos.z + (Math.random() - 0.5) * 60
    );
}

function getCloudCover() {
    switch (currentState) {
        case WEATHER.CLEAR: return 0.2;
        case WEATHER.CLOUDY: return 0.6;
        case WEATHER.RAINY: return 0.85;
        case WEATHER.STORMY: return 0.95;
        case WEATHER.SANDSTORM: return 0.5;
        default: return 0.3;
    }
}

export function getWeatherLightModifier() {
    let mod = 1.0;
    const cloudCover = getCloudCover();
    mod *= (1 - cloudCover * 0.3);

    if (lightningFlash > 0) {
        mod += lightningFlash * 0.8;
    }

    if (currentState === WEATHER.SANDSTORM) {
        mod *= 0.6;
    }

    return mod;
}

export function getWeatherFogModifier() {
    switch (currentState) {
        case WEATHER.CLEAR: return { density: 0, color: null };
        case WEATHER.CLOUDY: return { density: 0.01, color: 0x889999 };
        case WEATHER.RAINY: return { density: 0.02, color: 0x667788 };
        case WEATHER.STORMY: return { density: 0.03, color: 0x445566 };
        case WEATHER.SANDSTORM: return { density: 0.05, color: 0xc8a870 };
        default: return { density: 0, color: null };
    }
}

export function getWeatherName() {
    return WEATHER_NAMES[currentState];
}

export function getWeatherState() {
    return currentState;
}

export function isRaining() {
    return currentState === WEATHER.RAINY || currentState === WEATHER.STORMY;
}

export function isStormy() {
    return currentState === WEATHER.STORMY;
}

export function isSandstorm() {
    return currentState === WEATHER.SANDSTORM;
}

export function getWind() {
    return { x: windX, z: windZ };
}

export { WEATHER };
