import "./style.css";
import * as THREE from "three";
// Import necessary modules for math and geometry
import { MathUtils, DataTexture, RGBFormat, FloatType } from "three";

// --- TOON SHADING SETUP ---
// Define a gradient map for toon shading: hard, cartoon shadows
const dark = new THREE.Color(0.4, 0.4, 0.4);
const light = new THREE.Color(1.0, 1.0, 1.0);
const colors = [dark, light];
const gradientMap = new THREE.DataTexture(
    Float32Array.from(colors.flatMap(c => c.toArray())),
    2, 1, RGBFormat, FloatType
);
gradientMap.needsUpdate = true;
// --- END TOON SETUP ---

// =====================================================
// BASIC SETUP
// =====================================================

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x4a5568, 60, 260);

const camera = new THREE.PerspectiveCamera(
    60,
    window.innerWidth / window.innerHeight,
    0.1,
    500
);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio || 1);
renderer.shadowMap.enabled = true;
renderer.outputEncoding = THREE.sRGBEncoding;
document.body.appendChild(renderer.domElement);

window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

// =====================================================
// LIGHT + SKY + WEATHER 
// =====================================================

const sunLight = new THREE.DirectionalLight(0xffffff, 2.5);
sunLight.position.set(25, 50, 5);
sunLight.castShadow = true;
sunLight.shadow.mapSize.width = 2048;
sunLight.shadow.mapSize.height = 2048;
sunLight.shadow.camera.near = 10;
sunLight.shadow.camera.far = 150;
sunLight.shadow.camera.left = -50;
sunLight.shadow.camera.right = 50;
sunLight.shadow.camera.top = 50;
sunLight.shadow.camera.bottom = -50;
scene.add(sunLight);

const hemiLight = new THREE.HemisphereLight(0xeeeeff, 0x4a4a4a, 1.4);
scene.add(hemiLight);

const ambient = new THREE.AmbientLight(0xffffff, 0.6);
scene.add(ambient);

const sky = new THREE.Mesh(
    new THREE.SphereGeometry(250, 64, 64),
    new THREE.MeshBasicMaterial({ color: 0x87ceeb, side: THREE.BackSide })
);
scene.add(sky);

const sunMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 12),
    // emissive fields are ignored by MeshBasicMaterial but kept for appearance
    new THREE.MeshBasicMaterial({ color: 0xfff3b0, side: THREE.DoubleSide })
);
sunMesh.position.set(0, 45, -200);
scene.add(sunMesh);

const weatherPhases = [{
        // DAY
        sky: 0x7dd3fc,
        fog: 0x6fb4ff,
        ambientIntensity: 0.8,
        sunColor: 0xffffff,
        treeColor: 0x16a34a,
    },
    {
        // SUNSET
        sky: 0xfd944e,
        fog: 0xfa7252,
        ambientIntensity: 1.0,
        sunColor: 0xffe0b2,
        treeColor: 0x92400e,
    },
    {
        // NIGHT
        sky: 0x020617,
        fog: 0x020617,
        ambientIntensity: 0.25,
        sunColor: 0xbad4ff,
        treeColor: 0x0f766e,
    },
];

// =====================================================
// ENVIRONMENT: ROAD, MOUNTAINS, TREES (TOON MATERIALS)
// =====================================================

const roadWidth = 14;

const road = new THREE.Mesh(
    new THREE.BoxGeometry(roadWidth, 0.2, 130),
    new THREE.MeshToonMaterial({ color: 0x3f3f46, gradientMap: gradientMap })
);
road.position.set(0, 0, -25);
road.receiveShadow = true;
scene.add(road);

function laneLine(offsetX) {
    const m = new THREE.Mesh(
        new THREE.BoxGeometry(0.25, 0.05, 130),
        new THREE.MeshToonMaterial({ color: 0xfacc15, gradientMap: gradientMap })
    );
    m.position.set(offsetX, 0.12, -25);
    scene.add(m);
}
laneLine(-roadWidth / 6);
laneLine(roadWidth / 6);

function createMountain(x, z, scale = 1) {
    const g = new THREE.Group();

    const baseGeo = new THREE.ConeGeometry(18 * scale, 30 * scale, 32);
    const baseMat = new THREE.MeshToonMaterial({ color: 0x1d4ed8, gradientMap: gradientMap });

    const base = new THREE.Mesh(baseGeo, baseMat);
    base.position.y = -5;
    g.add(base);

    const snowGeo = new THREE.ConeGeometry(10 * scale, 10 * scale, 16);
    const snowMat = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: gradientMap });
    const snow = new THREE.Mesh(snowGeo, snowMat);
    snow.position.set(0, base.position.y + 10 * scale, 0);
    g.add(snow);

    const sideGeo = new THREE.ConeGeometry(8 * scale, 18 * scale, 12);
    const side = new THREE.Mesh(
        sideGeo,
        new THREE.MeshToonMaterial({ color: 0x2563eb, gradientMap: gradientMap })
    );
    side.position.set(12 * scale, -7, 5);
    g.add(side);

    g.position.set(x, 0, z);
    return g;
}
scene.add(createMountain(-55, -95, 1.7));
scene.add(createMountain(0, -130, 1.4));
scene.add(createMountain(55, -100, 1.9));

// ----- TREES & BUSHES (TOON MATERIALS) -----
const treeObjects = [];
const treeMatPine = new THREE.MeshToonMaterial({ color: 0x166534, gradientMap: gradientMap });
const treeMatRound1 = new THREE.MeshToonMaterial({ color: 0x15803d, gradientMap: gradientMap });
const treeMatRound2 = new THREE.MeshToonMaterial({ color: 0x22c55e, gradientMap: gradientMap });
const treeMatRound3 = new THREE.MeshToonMaterial({ color: 0x16a34a, gradientMap: gradientMap });
const treeMatBush = new THREE.MeshToonMaterial({ color: 0x15803d, gradientMap: gradientMap });

function createTreeVariant(type, x, z) {
    const g = new THREE.Group();
    const trunkMat = new THREE.MeshLambertMaterial({ color: 0x8b4513 });
    const foliageMeshes = [];

    if (type === "pine") {
        const trunk = new THREE.Mesh(
            new THREE.CylinderGeometry(0.3, 0.4, 2.6, 16),
            trunkMat
        );
        trunk.position.y = 1.3;
        g.add(trunk);

        const levels = 3;
        for (let i = 0; i < levels; i++) {
            const cone = new THREE.Mesh(
                new THREE.ConeGeometry(1.6 - i * 0.3, 2.1, 32),
                treeMatPine.clone()
            );
            cone.position.y = 2.2 + i * 1.3;
            g.add(cone);
            foliageMeshes.push(cone);
        }
    } else if (type === "round") {
        const trunk = new THREE.Mesh(
            new THREE.CylinderGeometry(0.35, 0.5, 2.4, 16),
            trunkMat
        );
        trunk.position.y = 1.2;
        g.add(trunk);

        const crown1 = new THREE.Mesh(
            new THREE.SphereGeometry(1.4, 32, 32),
            treeMatRound1.clone()
        );
        crown1.position.y = 2.7;
        const crown2 = new THREE.Mesh(
            new THREE.SphereGeometry(1.1, 32, 32),
            treeMatRound2.clone()
        );
        crown2.position.set(0.6, 3.6, 0.3);
        const crown3 = new THREE.Mesh(
            new THREE.SphereGeometry(0.9, 32, 32),
            treeMatRound3.clone()
        );
        crown3.position.set(-0.5, 3.4, -0.4);
        [crown1, crown2, crown3].forEach((c) => {
            g.add(c);
            foliageMeshes.push(c);
        });
    } else if (type === "tall") {
        const trunk = new THREE.Mesh(
            new THREE.CylinderGeometry(0.25, 0.35, 3, 16),
            trunkMat
        );
        trunk.position.y = 1.5;
        g.add(trunk);

        const oval = new THREE.Mesh(
            new THREE.SphereGeometry(1.1, 32, 32),
            treeMatRound3.clone()
        );
        oval.scale.y = 1.6;
        oval.position.y = 3.1;
        g.add(oval);
        foliageMeshes.push(oval);
    }

    const bush1 = new THREE.Mesh(
        new THREE.SphereGeometry(0.6, 16, 16),
        treeMatBush.clone()
    );
    bush1.position.set(0.7, 0.35, 0.6);
    const bush2 = bush1.clone();
    bush2.position.set(-0.5, 0.35, -0.4);
    g.add(bush1, bush2);
    foliageMeshes.push(bush1, bush2);

    g.position.set(x, 0, z);
    g.castShadow = true;
    g.receiveShadow = true;

    treeObjects.push({ foliage: foliageMeshes.map(m => m.material) });

    return g;
}

const treeOffset = roadWidth / 2 - 0.6;
for (let i = 0; i < 12; i++) {
    const z = -15 - i * 14;
    const types = ["pine", "round", "tall"];
    const t1 = types[i % types.length];
    const t2 = types[(i + 1) % types.length];

    scene.add(createTreeVariant(t1, -treeOffset, z));
    scene.add(createTreeVariant(t2, treeOffset, z - 7));
}

// Clouds and Birds
function makeCloud() {
    const g = new THREE.Group();
    const white = new THREE.MeshLambertMaterial({ color: 0xffffff });
    const grey = new THREE.MeshLambertMaterial({ color: 0xe5e7eb });
    const c1 = new THREE.Mesh(new THREE.SphereGeometry(2.4, 16, 16), white);
    const c2 = new THREE.Mesh(new THREE.SphereGeometry(1.9, 16, 16), white);
    const c3 = new THREE.Mesh(new THREE.SphereGeometry(1.6, 16, 16), white);
    c2.position.x = -2;
    c3.position.x = 2;
    const bottom = new THREE.Mesh(new THREE.SphereGeometry(1.5, 16, 16), grey);
    bottom.position.y = -1.2;
    g.add(c1, c2, c3, bottom);
    g.position.set(
        Math.random() * 50 - 25,
        11 + Math.random() * 5, -40 - Math.random() * 90
    );
    g.userData.speed = 0.02 + Math.random() * 0.03;
    return g;
}
const clouds = [];
for (let i = 0; i < 12; i++) {
    const c = makeCloud();
    clouds.push(c);
    scene.add(c);
}

function createBird() {
    const g = new THREE.Group();
    const wingGeo = new THREE.BoxGeometry(0.8, 0.05, 0.2);
    const wingMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
    const leftWing = new THREE.Mesh(wingGeo, wingMat);
    leftWing.position.set(-0.4, 0, 0);
    leftWing.rotation.z = 0.4;
    const rightWing = leftWing.clone();
    rightWing.position.x = 0.4;
    rightWing.rotation.z = -0.4;
    g.add(leftWing, rightWing);
    g.position.set(
        Math.random() * 60 - 30,
        13 + Math.random() * 4, -70 - Math.random() * 40
    );
    g.userData = {
        baseY: g.position.y,
        speed: 0.4 + Math.random() * 0.3,
        phase: Math.random() * Math.PI * 2,
    };
    return g;
}
const birds = [];
for (let i = 0; i < 6; i++) {
    const b = createBird();
    birds.push(b);
    scene.add(b);
}

// =====================================================
// DEVIL & JESUS (CLEAN TOON STYLE - NO OUTLINES)
// =====================================================

function createDevil() {
    const devil = new THREE.Group();

    // TOON MATERIALS: Flat color, hard shadow
    const bodyMat = new THREE.MeshToonMaterial({
        color: 0xff3434, // Vibrant Red
        gradientMap: gradientMap
    });
    const darkMat = new THREE.MeshToonMaterial({
        color: 0x7f1d1d, // Dark Red Clothing/Limb Base
        gradientMap: gradientMap
    });
    const hornMat = new THREE.MeshToonMaterial({
        color: 0x991b1b, // Horn Color
        gradientMap: gradientMap
    });

    // Body (Stocky/Cartoon Proportions)
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.8, 1), bodyMat);
    body.position.y = 0.9;
    devil.add(body);

    // Head (Large/Expressive)
    const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.8, 32, 32),
        new THREE.MeshToonMaterial({
            color: 0xff5050,
            gradientMap: gradientMap
        })
    );
    head.position.y = 2.4;
    devil.add(head);

    // Eyes (Clean, expressive yellow eyes)
    const eyeGeo = new THREE.SphereGeometry(0.12, 8, 8);
    const whiteMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 }); // Yellow eyes
    const pupilMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
    const eyeL = new THREE.Mesh(eyeGeo, whiteMat);
    eyeL.position.set(-0.2, 2.4, 0.75);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.2;
    const pupilL = new THREE.Mesh(
        new THREE.SphereGeometry(0.06, 8, 8),
        pupilMat
    );
    pupilL.position.set(-0.2, 2.4, 0.8);
    const pupilR = pupilL.clone();
    pupilR.position.x = 0.2;
    devil.add(eyeL, eyeR, pupilL, pupilR);

    // Horns (Clean, stylized cones)
    const hornGeo = new THREE.ConeGeometry(0.35, 0.6, 16);
    const hornL = new THREE.Mesh(hornGeo, hornMat);
    hornL.position.set(-0.4, 3.0, 0.1);
    hornL.rotation.x = Math.PI;
    const hornR = hornL.clone();
    hornR.position.x = 0.4;
    devil.add(hornL, hornR);

    // Limbs and Feet
    const limbGeo = new THREE.CylinderGeometry(0.12, 0.12, 1, 16);
    const armL = new THREE.Mesh(limbGeo, darkMat);
    armL.position.set(-0.75, 1.3, 0.2);
    armL.rotation.z = Math.PI / 4;
    const armR = armL.clone();
    armR.position.set(0.75, 1.3, 0.2);
    armR.rotation.z = -Math.PI / 4;
    devil.add(armL, armR);

    const handGeo = new THREE.SphereGeometry(0.15, 16, 16);
    const handL = new THREE.Mesh(handGeo, bodyMat);
    handL.position.set(-0.75, 0.8, 0.5);
    const handR = handL.clone();
    handR.position.x = 0.75;
    devil.add(handL, handR);

    const legL = new THREE.Mesh(limbGeo, darkMat);
    legL.position.set(-0.3, 0.2, 0.1);
    const legR = legL.clone();
    legR.position.x = 0.3;
    const footGeo = new THREE.BoxGeometry(0.35, 0.2, 0.5);
    const footL = new THREE.Mesh(footGeo, darkMat);
    footL.position.set(-0.3, -0.2, 0.2);
    const footR = footL.clone();
    footR.position.x = 0.3;
    devil.add(legL, legR, footL, footR);

    const tail = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, 1.3, 16),
        bodyMat
    );
    tail.position.set(0, 0.8, -0.6);
    tail.rotation.x = Math.PI / 2.8;
    devil.add(tail);

    // SHIELD RING MESH ATTACHED
    const shieldMesh = new THREE.Mesh(
        new THREE.TorusGeometry(1.1, 0.08, 16, 32),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.8 })
    );
    shieldMesh.rotation.x = Math.PI / 2;
    shieldMesh.position.y = 1.1;
    shieldMesh.visible = false;
    devil.add(shieldMesh);

    devil.position.set(0, 1, 0);
    devil.castShadow = true;
    devil.userData = { armL, armR, legL, legR, shieldMesh };
    return devil;
}
const devil = createDevil();
scene.add(devil);


function createJesus() {
    const jesus = new THREE.Group();

    const robeMat = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: gradientMap });
    const skinMat = new THREE.MeshToonMaterial({ color: 0xffe0bd, gradientMap: gradientMap });
    const hairMat = new THREE.MeshToonMaterial({ color: 0x78350f, gradientMap: gradientMap });

    const robe = new THREE.Mesh(
        new THREE.BoxGeometry(1.1, 2.4, 1),
        robeMat
    );
    robe.position.y = 1.2;
    jesus.add(robe);

    const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.7, 32, 32),
        skinMat
    );
    head.position.y = 2.6;
    jesus.add(head);

    const hair = new THREE.Mesh(
        new THREE.SphereGeometry(0.75, 16, 16, 0, Math.PI * 2, 0, Math.PI / 1.1),
        hairMat
    );
    hair.position.y = 2.7;
    jesus.add(hair);

    const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.6, 0.09, 16, 32),
        new THREE.MeshBasicMaterial({ color: 0xfff176 })
    );
    halo.position.y = 3.2;
    halo.rotation.x = Math.PI / 2;
    jesus.add(halo);

    jesus.position.set(0, 1, 8.5);
    jesus.castShadow = true;
    return jesus;
}
const jesus = createJesus();
scene.add(jesus);

// =====================================================
// GAME STATE & CORE LOGIC
// =====================================================

const LANES = [-3, 0, 3];
let currentLane = 1;
let targetX = LANES[currentLane];

let velY = 0;
const GRAVITY = -0.65;

let speed = 1.0;
const MAX_SPEED = 2.6;
let scoreMultiplier = 1;
let scoreMultiplierTimer = 0;
const SCORE_MULTIPLIER_DURATION = 10;

let score = 0;
let coins = 0;
let shieldActive = false;
let magnetActive = false;
let magnetTimer = 0;
const MAGNET_DURATION = 8;
let initialMagnetTimer = 0;
let initialMultiplierTimer = 0;

let gameOver = false;
let sliding = false;
let paused = false;
let hasStarted = false; // NEW: Start screen control

let bestScore = Number(localStorage.getItem("devils_run_best") || "0");
let totalCoins = Number(localStorage.getItem("devils_run_total_coins") || "0");

const obstacles = [];
const coinsArr = [];
const shieldsArr = [];
const magnetsArr = [];
const multipliersArr = [];

const SPAWN_Z = -75;
let spawnInterval = 1.1;
let spawnTimer = 0;

// --- OBSTACLE/PICKUP MAKERS (Using Toon Material) ---

function makeCrate(high = true) {
    const h = high ? 2.0 : 0.9;
    const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(1.8, h, 1.8),
        new THREE.MeshToonMaterial({ color: 0xf97316, gradientMap: gradientMap })
    );
    mesh.position.y = high ? 1 : 0.6;
    mesh.castShadow = true;
    return { mesh, heightClass: high ? "high" : "low" };
}

function makeLog(high = true) {
    const r = high ? 0.8 : 0.5;
    const mesh = new THREE.Mesh(
        new THREE.CylinderGeometry(r, r, 2.1, 32),
        new THREE.MeshToonMaterial({ color: 0x8b4513, gradientMap: gradientMap })
    );
    mesh.rotation.z = Math.PI / 2;
    mesh.position.y = high ? 1 : 0.6;
    mesh.castShadow = true;
    return { mesh, heightClass: high ? "high" : "low" };
}

function makeFence() {
    const g = new THREE.Group();
    const postMat = new THREE.MeshToonMaterial({ color: 0x9ca3af, gradientMap: gradientMap });
    const railMat = new THREE.MeshToonMaterial({ color: 0xd4d8e0, gradientMap: gradientMap });

    const post1 = new THREE.Mesh(
        new THREE.BoxGeometry(0.2, 2.1, 0.2),
        postMat
    );
    post1.position.set(-0.8, 1.05, 0);
    const post2 = post1.clone();
    post2.position.x = 0.8;

    const rail = new THREE.Mesh(
        new THREE.BoxGeometry(1.9, 0.2, 0.2),
        railMat
    );
    rail.position.set(0, 1.2, 0);

    g.add(post1, post2, rail);
    g.castShadow = true;
    return { mesh: g, heightClass: "high" };
}

function makeRock() {
    const mesh = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.9, 1),
        new THREE.MeshToonMaterial({ color: 0x4b5563, gradientMap: gradientMap })
    );
    mesh.position.y = 0.7;
    mesh.castShadow = true;
    return { mesh, heightClass: "low" };
}

function makeArch() {
    const g = new THREE.Group();
    const mat = new THREE.MeshToonMaterial({ color: 0x64748b, gradientMap: gradientMap });

    const pillarGeo = new THREE.BoxGeometry(0.4, 2.1, 0.4);
    const left = new THREE.Mesh(pillarGeo, mat);
    left.position.set(-0.9, 1.05, 0);
    const right = left.clone();
    right.position.x = 0.9;

    const top = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, 0.35, 0.4),
        mat
    );
    top.position.set(0, 2.0, 0);

    g.add(left, right, top);
    g.castShadow = true;
    return { mesh: g, heightClass: "low" };
}

function makeMovingWall() {
    const g = new THREE.Group();
    const mat = new THREE.MeshToonMaterial({ color: 0x7f1d1d, gradientMap: gradientMap });

    const wall = new THREE.Mesh(
        new THREE.BoxGeometry(roadWidth * 0.6, 2.5, 0.8),
        mat
    );
    wall.position.y = 1.25;
    g.add(wall);

    g.castShadow = true;
    const startOffset = Math.random() > 0.5 ? -3.5 : 3.5;
    g.position.set(startOffset, 0, SPAWN_Z);

    g.userData.moveDir = startOffset > 0 ? -1 : 1;
    g.userData.moveSpeed = 0.8 + Math.random() * 0.4;
    g.userData.isMovingWall = true;

    return { mesh: g, heightClass: "high" };
}

function makeCoin() {
    const mesh = new THREE.Mesh(
        new THREE.TorusGeometry(0.4, 0.12, 16, 32),
        new THREE.MeshPhongMaterial({ color: 0xfacc15, emissive: 0xf59e0b, shininess: 100 })
    );
    mesh.rotation.x = Math.PI / 2;
    mesh.position.y = 1.2;
    mesh.castShadow = true;
    return mesh;
}

// Shield pickup
function makeShieldPickup() {
    const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.6, 32, 32),
        new THREE.MeshPhongMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, shininess: 100 })
    );
    mesh.position.y = 1.4;
    mesh.castShadow = true;
    return mesh;
}

function makeMagnetPickup() {
    const geo = new THREE.TorusGeometry(0.7, 0.18, 16, 32);
    const mat = new THREE.MeshPhongMaterial({
        color: 0xa855f7,
        emissive: 0x7c3aed,
        shininess: 100,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = Math.PI / 2;
    mesh.position.y = 1.5;
    mesh.castShadow = true;
    return mesh;
}

function makeScoreMultiplierPickup() {
    const g = new THREE.Group();

    const starGeo = new THREE.DodecahedronGeometry(0.8, 1);
    const starMat = new THREE.MeshBasicMaterial({
        color: 0xef4444,
    });
    const star = new THREE.Mesh(starGeo, starMat);

    const ring = new THREE.Mesh(
        new THREE.TorusGeometry(1.1, 0.1, 16, 32),
        new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    ring.rotation.x = Math.PI / 2;

    g.add(star, ring);
    g.position.y = 1.6;
    g.castShadow = true;
    return g;
}

const obstacleMakersHigh = [makeCrate, makeLog, makeFence];
const obstacleMakersLow = [
    makeCrate.bind(null, false),
    makeLog.bind(null, false),
    makeRock,
    makeArch,
];

function spawnObstaclePattern() {
    const patternRand = Math.random();
    let pattern;
    if (score < 1500) {
        pattern = patternRand < 0.4 ? 0 : patternRand < 0.8 ? 1 : 2;
    } else if (score < 4000) {
        pattern = patternRand < 0.3 ? 0 : patternRand < 0.6 ? 1 : 2;
    } else {
        pattern = patternRand < 0.2 ? 0 : patternRand < 0.4 ? 1 : 2;
    }

    const highMakers = obstacleMakersHigh;
    const lowMakers = obstacleMakersLow;

    if (score > 2000 && Math.random() < 0.2) {
        const { mesh, heightClass } = makeMovingWall();
        mesh.position.z = SPAWN_Z;
        scene.add(mesh);
        obstacles.push({ mesh, heightClass, isMovingWall: true });
    } else {
        if (pattern === 0) {
            const lane = Math.floor(Math.random() * 3);
            const maker = highMakers[Math.floor(Math.random() * highMakers.length)];
            const { mesh, heightClass } = maker();
            mesh.position.set(LANES[lane], mesh.position.y, SPAWN_Z);
            scene.add(mesh);
            obstacles.push({ mesh, heightClass });
        } else if (pattern === 1) {
            const lane = Math.floor(Math.random() * 3);
            const maker = lowMakers[Math.floor(Math.random() * lowMakers.length)];
            const { mesh, heightClass } = maker();
            mesh.position.set(LANES[lane], mesh.position.y, SPAWN_Z);
            scene.add(mesh);
            obstacles.push({ mesh, heightClass });
        } else {
            const gapLane = Math.floor(Math.random() * 3);
            for (let i = 0; i < 3; i++) {
                if (i === gapLane) continue;
                const high = i !== 0;
                const maker = high ? highMakers[Math.floor(Math.random() * highMakers.length)] : lowMakers[Math.floor(Math.random() * lowMakers.length)];
                const { mesh, heightClass } = maker();
                mesh.position.set(LANES[i], mesh.position.y, SPAWN_Z);
                scene.add(mesh);
                obstacles.push({ mesh, heightClass });
            }
        }
    }

    let coinChance = 0.5;
    if (score > 6000) coinChance = 0.3;

    if (Math.random() < coinChance) {
        const startLane = Math.floor(Math.random() * 3);
        for (let i = 0; i < 3; i++) {
            const coin = makeCoin();
            coin.position.x = LANES[(startLane + i) % 3];
            coin.position.z = SPAWN_Z - 10 - i * 3;
            scene.add(coin);
            coinsArr.push({ mesh: coin });
        }
    }

    let shieldChance = 0.2;
    if (score > 6000) shieldChance = 0.07;
    if (!shieldActive && Math.random() < shieldChance) {
        const lane = Math.floor(Math.random() * 3);
        const shield = makeShieldPickup();
        shield.position.x = LANES[lane];
        shield.position.z = SPAWN_Z - 15;
        scene.add(shield);
        shieldsArr.push({ mesh: shield });
    }

    let magnetChance = 0.12;
    if (score > 8000) magnetChance = 0.05;

    if (!magnetActive && Math.random() < magnetChance) {
        const lane = Math.floor(Math.random() * 3);
        const magnet = makeMagnetPickup();
        magnet.position.x = LANES[lane];
        magnet.position.z = SPAWN_Z - 18;
        scene.add(magnet);
        magnetsArr.push({ mesh: magnet });
    }

    let multiplierChance = 0.08;
    if (score > 5000) multiplierChance = 0.05;

    if (!scoreMultiplierTimer && Math.random() < multiplierChance) {
        const lane = Math.floor(Math.random() * 3);
        const multiplier = makeScoreMultiplierPickup();
        multiplier.position.x = LANES[lane];
        multiplier.position.z = SPAWN_Z - 20;
        scene.add(multiplier);
        multipliersArr.push({ mesh: multiplier });
    }
}

// =====================================================
// UI + PAUSE / HUD
// =====================================================

const scoreDiv = document.createElement("div");
scoreDiv.id = "score-container";
scoreDiv.style.position = "absolute";
scoreDiv.style.top = "12px";
scoreDiv.style.left = "16px";
scoreDiv.style.fontFamily = "system-ui, sans-serif";
scoreDiv.style.fontSize = "18px";
scoreDiv.style.color = "#f9fafb";
scoreDiv.style.textShadow = "1px 1px 3px rgba(0,0,0,0.8)";
scoreDiv.style.display = "flex";
scoreDiv.style.flexDirection = "column";
document.body.appendChild(scoreDiv);

const coinsDiv = document.createElement("div");
coinsDiv.id = "coins-container";
coinsDiv.style.position = "absolute";
coinsDiv.style.top = "12px";
coinsDiv.style.right = "16px";
coinsDiv.style.fontFamily = "system-ui, sans-serif";
coinsDiv.style.fontSize = "18px";
coinsDiv.style.color = "#facc15";
coinsDiv.style.textShadow = "1px 1px 3px rgba(0,0,0,0.8)";
document.body.appendChild(coinsDiv);

const powerUpBarContainer = document.createElement("div");
powerUpBarContainer.id = "power-up-bars";
powerUpBarContainer.style.position = "absolute";
powerUpBarContainer.style.top = "56px";
powerUpBarContainer.style.left = "50%";
powerUpBarContainer.style.transform = "translateX(-50%)";
powerUpBarContainer.style.display = "flex";
powerUpBarContainer.style.flexDirection = "column";
powerUpBarContainer.style.gap = "6px";
powerUpBarContainer.style.minWidth = "240px";
document.body.appendChild(powerUpBarContainer);

const magnetBar = document.createElement("div");
magnetBar.id = "magnet-bar";
magnetBar.className = "power-up-bar magnet-bar";
magnetBar.innerHTML = '<span class="label">🧲 MAGNET</span><div class="bar-fill"></div>';
powerUpBarContainer.appendChild(magnetBar);

const multiplierBar = document.createElement("div");
multiplierBar.id = "multiplier-bar";
multiplierBar.className = "power-up-bar multiplier-bar";
multiplierBar.innerHTML = '<span class="label">✨ 2X SCORE</span><div class="bar-fill"></div>';
powerUpBarContainer.appendChild(multiplierBar);

// Simple active status icons (shield, magnet, multiplier)
const statusDiv = document.createElement("div");
statusDiv.id = "status-container";
statusDiv.style.position = "absolute";
statusDiv.style.bottom = "70px";
statusDiv.style.right = "16px";
statusDiv.style.fontFamily = "system-ui, sans-serif";
statusDiv.style.fontSize = "16px";
statusDiv.style.color = "#e5e7eb";
statusDiv.style.textAlign = "right";
statusDiv.style.textShadow = "1px 1px 3px rgba(0,0,0,0.8)";
document.body.appendChild(statusDiv);

const hintDiv = document.createElement("div");
hintDiv.style.position = "absolute";
hintDiv.style.bottom = "12px";
hintDiv.style.left = "50%";
hintDiv.style.transform = "translateX(-50%)";
hintDiv.style.fontSize = "14px";
hintDiv.style.fontFamily = "system-ui, sans-serif";
hintDiv.style.color = "#e5e7eb";
hintDiv.style.textShadow = "1px 1px 3px rgba(0,0,0,0.8)";
hintDiv.innerText =
    "Controls: ← → lanes    ↑/Space jump    ↓ slide    P pause/resume";
document.body.appendChild(hintDiv);

const pauseDiv = document.createElement("div");
pauseDiv.style.position = "absolute";
pauseDiv.style.top = "50%";
pauseDiv.style.left = "50%";
pauseDiv.style.transform = "translate(-50%, -50%)";
pauseDiv.style.background = "rgba(0, 0, 0, 0.6)";
pauseDiv.style.padding = "40px 80px";
pauseDiv.style.borderRadius = "15px";
pauseDiv.style.border = "3px solid #facc15";
pauseDiv.style.fontSize = "32px";
pauseDiv.style.fontWeight = "900";
pauseDiv.style.fontFamily = "system-ui, sans-serif";
pauseDiv.style.color = "#ffffff";
pauseDiv.style.textAlign = "center";
pauseDiv.style.whiteSpace = "pre-line";
pauseDiv.style.textShadow = "4px 4px 10px rgba(0,0,0,0.9)";
pauseDiv.style.display = "none";
pauseDiv.innerText = "GAME PAUSED\n\nPress P to Resume";
document.body.appendChild(pauseDiv);

// Start screen
const startDiv = document.createElement("div");
startDiv.style.position = "absolute";
startDiv.style.top = "50%";
startDiv.style.left = "50%";
startDiv.style.transform = "translate(-50%, -50%)";
startDiv.style.background = "rgba(0, 0, 0, 0.65)";
startDiv.style.padding = "32px 48px";
startDiv.style.borderRadius = "20px";
startDiv.style.border = "2px solid #f97316";
startDiv.style.fontSize = "26px";
startDiv.style.fontWeight = "800";
startDiv.style.fontFamily = "system-ui, sans-serif";
startDiv.style.color = "#f9fafb";
startDiv.style.textAlign = "center";
startDiv.style.whiteSpace = "pre-line";
startDiv.style.textShadow = "4px 4px 10px rgba(0,0,0,0.9)";
startDiv.innerText = "DEVIL'S RUN\n\nPress SPACE or ↑ to Start";
document.body.appendChild(startDiv);

const gameOverDiv = document.createElement("div");
gameOverDiv.id = "gameOver";
gameOverDiv.style.position = "absolute";
gameOverDiv.style.top = "0";
gameOverDiv.style.left = "0";
gameOverDiv.style.width = "100%";
gameOverDiv.style.height = "100%";
gameOverDiv.style.display = "none";
gameOverDiv.style.alignItems = "center";
gameOverDiv.style.justifyContent = "center";
gameOverDiv.style.fontFamily = "system-ui, sans-serif";
document.body.appendChild(gameOverDiv);

function updateScoreUI() {
    // Top Left: Current Score, Best Score
    scoreDiv.innerHTML = `
        <span class="score-label" style="opacity:0.7;">BEST: ${bestScore}</span>
        <span class="score-value" style="font-size:28px;font-weight:800;">${score}</span>
    `;

    // Top Right: Coin Count
    coinsDiv.innerHTML = `
        <span class="coin-icon" style="margin-right:4px;">🟡</span>
        <span class="coin-count" style="font-weight:700;">${coins}</span>
    `;

    // Power-up Bar Updates
    const magnetFill = magnetActive && initialMagnetTimer > 0 ?
        (magnetTimer / initialMagnetTimer) * 100 :
        0;
    const multiplierFill = scoreMultiplierTimer > 0 && initialMultiplierTimer > 0 ?
        (scoreMultiplierTimer / initialMultiplierTimer) * 100 :
        0;

    magnetBar.style.display = magnetActive ? "flex" : "none";
    const magnetFillDiv = magnetBar.querySelector(".bar-fill");
    if (magnetFillDiv) magnetFillDiv.style.width = `${Math.max(0, magnetFill)}%`;

    multiplierBar.style.display = scoreMultiplierTimer > 0 ? "flex" : "none";
    const multFillDiv = multiplierBar.querySelector(".bar-fill");
    if (multFillDiv) multFillDiv.style.width = `${Math.max(0, multiplierFill)}%`;

    // Status icons
    const statusParts = [];
    if (shieldActive) statusParts.push("🛡 Shield");
    if (magnetActive) statusParts.push("🧲 Magnet");
    if (scoreMultiplierTimer > 0) statusParts.push("✨ 2x Score");
    statusDiv.innerHTML = statusParts.length ?
        statusParts.join("<br>") :
        "";
}

function showGameOver() {
    if (score > bestScore) {
        bestScore = score;
        localStorage.setItem("devils_run_best", String(bestScore));
    }

    gameOverDiv.innerHTML = `
    <div class="card" style="
        background: rgba(15, 23, 42, 0.92);
        padding: 32px 40px;
        border-radius: 20px;
        border: 2px solid #facc15;
        color:#f9fafb;
        text-align:center;
        box-shadow:0 20px 40px rgba(0,0,0,0.8);
    ">
      <div class="title" style="font-size:28px;font-weight:900;margin-bottom:10px;">RUN ENDED!</div>
      <div class="score" style="font-size:22px;margin-bottom:6px;">FINAL SCORE: <b>${score}</b></div>
      <div class="best" style="margin-bottom:4px;">BEST SCORE: <b>${bestScore}</b></div>
      <div class="best" style="margin-bottom:4px;">COINS THIS RUN: <b>${coins}</b></div>
      <div class="best" style="margin-bottom:16px;opacity:0.85;">TOTAL COINS: ${totalCoins}</div>
      <button class="restart-btn" style="
        padding:10px 24px;
        border-radius:999px;
        border:none;
        font-weight:700;
        font-size:16px;
        cursor:pointer;
        background:#f97316;
        color:#111827;
        margin-bottom:10px;
      ">TAP TO CONTINUE</button>
      <div class="hint" style="font-size:13px;opacity:0.8;">(Press R or Space to Restart)</div>
    </div>
  `;

    const btn = gameOverDiv.querySelector("button.restart-btn");
    if (btn) btn.addEventListener("click", restartGame);

    gameOverDiv.style.display = "flex";
}

// =====================================================
// INPUT
// =====================================================

document.addEventListener("keydown", (e) => {
    const key = e.key;

    // Start game from title screen
    if (!hasStarted && (key === " " || key === "ArrowUp")) {
        hasStarted = true;
        startDiv.style.display = "none";
        return;
    }

    if (key === "p" || key === "P") {
        if (!gameOver && hasStarted) {
            paused = !paused;
            pauseDiv.style.display = paused ? "block" : "none";
        }
        return;
    }

    if (gameOver && (key.toLowerCase() === "r" || key.toLowerCase() === " ")) {
        restartGame();
        return;
    }
    if (gameOver || paused || !hasStarted) return;

    if (key === "ArrowLeft" && currentLane > 0) {
        currentLane--;
        targetX = LANES[currentLane];
    } else if (key === "ArrowRight" && currentLane < 2) {
        currentLane++;
        targetX = LANES[currentLane];
    } else if ((key === "ArrowUp" || key === " ") && devil.position.y <= 1.02 && !sliding) {
        velY = 0.4;
    } else if (key === "ArrowDown" && !sliding && devil.position.y <= 1.05) {
        sliding = true;
        devil.scale.y = 0.45;
        setTimeout(() => {
            devil.scale.y = 1;
            sliding = false;
        }, 450);
    }
});

// =====================================================
// GAME LOOP (Magnet Fix + HUD + start screen)
// =====================================================

const clock = new THREE.Clock();
const tempVec3 = new THREE.Vector3(); // reused for magnet pull

function animate() {
    requestAnimationFrame(animate);
    const dt = clock.getDelta();
    const t = clock.elapsedTime;

    // Smooth Weather Cycling
    const phaseDuration = 45;
    const phase = Math.floor(t / phaseDuration) % weatherPhases.length;
    const nextPhase = (phase + 1) % weatherPhases.length;
    const lerpFactor = (t % phaseDuration) / phaseDuration;

    const c1 = new THREE.Color(weatherPhases[phase].sky);
    const c2 = new THREE.Color(weatherPhases[nextPhase].sky);
    sky.material.color.lerpColors(c1, c2, lerpFactor);

    const f1 = new THREE.Color(weatherPhases[phase].fog);
    const f2 = new THREE.Color(weatherPhases[nextPhase].fog);
    scene.fog.color.lerpColors(f1, f2, lerpFactor);

    ambient.intensity = MathUtils.lerp(
        weatherPhases[phase].ambientIntensity,
        weatherPhases[nextPhase].ambientIntensity,
        lerpFactor
    );
    hemiLight.intensity = 1.4 * ambient.intensity / 0.6;

    const s1 = new THREE.Color(weatherPhases[phase].sunColor);
    const s2 = new THREE.Color(weatherPhases[nextPhase].sunColor);
    sunLight.color.lerpColors(s1, s2, lerpFactor);

    sunMesh.position.y = 45 + Math.sin(t / 10) * 8;

    // tree color change with weather
    const treeCol1 = new THREE.Color(weatherPhases[phase].treeColor);
    const treeCol2 = new THREE.Color(weatherPhases[nextPhase].treeColor);
    const treeColor = new THREE.Color().lerpColors(treeCol1, treeCol2, lerpFactor);
    treeObjects.forEach((obj) => {
        obj.foliage.forEach((m) => m.color.copy(treeColor));
    });

    // tiny cloud & bird motion (visual polish)
    clouds.forEach((c) => {
        c.position.x += c.userData.speed * dt * 8;
        if (c.position.x > 40) c.position.x = -40;
    });
    birds.forEach((b) => {
        b.position.y = b.userData.baseY + Math.sin(t * b.userData.speed + b.userData.phase) * 0.6;
        b.position.x += Math.sin(t * 0.2 + b.userData.phase) * 0.02;
    });

    if (!gameOver && !paused && hasStarted) {
        // difficulty scaling
        speed += 0.05 * dt;
        if (score > 3000) speed += 0.02 * dt;
        if (score > 7000) speed += 0.03 * dt;
        if (speed > MAX_SPEED) speed = MAX_SPEED;

        spawnTimer += dt;
        const minInterval = score > 6000 ? 0.5 : score > 3000 ? 0.6 : 0.7;
        if (spawnTimer >= spawnInterval) {
            spawnTimer = 0;
            spawnObstaclePattern();
            spawnInterval = Math.max(
                minInterval,
                spawnInterval - 0.01
            );
        }

        // move entities
        const moveZ = speed * 20 * dt;
        obstacles.forEach((o) => {
            o.mesh.position.z += moveZ;
            if (o.isMovingWall) {
                const wall = o.mesh;
                const dir = wall.userData.moveDir;
                const moveSpeed = wall.userData.moveSpeed;

                wall.position.x += dir * moveSpeed * dt * 5;

                if (wall.position.x > 3.5 || wall.position.x < -3.5) {
                    wall.userData.moveDir *= -1;
                }
            }
        });
        coinsArr.forEach((c) => {
            c.mesh.position.z += moveZ;
            c.mesh.rotation.y += dt * 5;
        });
        shieldsArr.forEach((s) => {
            s.mesh.position.z += moveZ;
            s.mesh.rotation.y += dt * 3;
        });
        magnetsArr.forEach((m) => {
            m.mesh.position.z += moveZ;
            m.mesh.rotation.y += dt * 4;
        });
        multipliersArr.forEach((m) => {
            m.mesh.position.z += moveZ;
            m.mesh.rotation.y += dt * 6;
            m.mesh.children[0].rotation.x += dt * 8;
        });

        // --- MAGNET COIN PULL FIX ---
        if (magnetActive) {
            const magnetRadius = 12;
            const magnetStrength = 30; // higher = faster pull
            for (let i = 0; i < coinsArr.length; i++) {
                const coin = coinsArr[i].mesh;
                tempVec3.subVectors(devil.position, coin.position);
                const dist = tempVec3.length();
                if (dist < magnetRadius && dist > 0.01) {
                    tempVec3.normalize();
                    const pull = (1 - dist / magnetRadius) * magnetStrength * dt;
                    coin.position.addScaledVector(tempVec3, pull);
                }
            }
        }

        // cleanup
        const cleanList = (arr) => {
            for (let i = arr.length - 1; i >= 0; i--) {
                if (arr[i].mesh.position.z > 8) {
                    scene.remove(arr[i].mesh);
                    arr.splice(i, 1);
                }
            }
        };
        cleanList(obstacles);
        cleanList(coinsArr);
        cleanList(shieldsArr);
        cleanList(magnetsArr);
        cleanList(multipliersArr);

        // scoring
        score += Math.floor(40 * speed * dt * scoreMultiplier);
        updateScoreUI();

        // powerup timers
        if (magnetActive) {
            magnetTimer -= dt;
            if (magnetTimer <= 0) {
                magnetActive = false;
            }
        }
        if (scoreMultiplierTimer > 0) {
            scoreMultiplierTimer -= dt;
            if (scoreMultiplierTimer <= 0) {
                scoreMultiplier = 1;
            }
        }

        // Shield Ring Animation/Visibility
        if (shieldActive) {
            devil.userData.shieldMesh.visible = true;
            devil.userData.shieldMesh.rotation.y += dt * 8;
        } else {
            devil.userData.shieldMesh.visible = false;
        }

        // lane movement + devil tilt
        const beforeX = devil.position.x;
        devil.position.x = MathUtils.lerp(devil.position.x, targetX, 0.28);
        const dxMove = devil.position.x - beforeX;
        devil.rotation.z = -dxMove * 0.6;

        // jump
        devil.position.y += velY;
        velY += GRAVITY * dt * 2;
        if (devil.position.y < 1) {
            devil.position.y = 1;
            velY = 0;
        }

        // running anim 
        const { armL, armR, legL, legR } = devil.userData;
        if (!sliding && Math.abs(velY) < 0.001) {
            const angle = Math.sin(t * 10 * speed) * 0.6;
            legL.rotation.x = angle;
            legR.rotation.x = -angle;
            armL.rotation.x = -angle * 0.8;
            armR.rotation.x = angle * 0.8;
        } else {
            legL.rotation.x = 0;
            legR.rotation.x = 0;
            armL.rotation.x = 0;
            armR.rotation.x = 0;
        }

        // Jesus chase
        jesus.position.x += (devil.position.x - jesus.position.x) * 0.1;
        jesus.position.y += (devil.position.y - jesus.position.y) * 0.03;

        // camera
        camera.position.x = MathUtils.lerp(camera.position.x, devil.position.x * 0.15, 0.12);
        camera.position.y = 7;
        camera.position.z = 14;
        camera.lookAt(devil.position.x, devil.position.y + 1, 0);

        // pickup and collision logic 
        for (let i = coinsArr.length - 1; i >= 0; i--) {
            const c = coinsArr[i].mesh;
            const dz = c.position.z - devil.position.z;
            if (dz > -1.4 && dz < 0.8) {
                const dx = Math.abs(c.position.x - devil.position.x);
                if (dx < 1.1 && Math.abs(devil.position.y - c.position.y) < 1.2) {
                    coins += 1;
                    totalCoins += 1;
                    localStorage.setItem(
                        "devils_run_total_coins",
                        String(totalCoins)
                    );
                    score += 20 * scoreMultiplier;
                    scene.remove(c);
                    coinsArr.splice(i, 1);
                }
            }
        }

        // SHIELD PICKUP LOGIC (Blue Ball)
        for (let i = shieldsArr.length - 1; i >= 0; i--) {
            const s = shieldsArr[i].mesh;
            const dz = s.position.z - devil.position.z;
            if (dz > -1.4 && dz < 0.8) {
                const dx = Math.abs(s.position.x - devil.position.x);
                if (dx < 1.2 && Math.abs(devil.position.y - s.position.y) < 1.4) {
                    shieldActive = true;
                    scene.remove(s);
                    shieldsArr.splice(i, 1);
                }
            }
        }

        for (let i = magnetsArr.length - 1; i >= 0; i--) {
            const m = magnetsArr[i].mesh;
            const dz = m.position.z - devil.position.z;
            if (dz > -1.4 && dz < 0.8) {
                const dx = Math.abs(m.position.x - devil.position.x);
                if (dx < 1.3 && Math.abs(devil.position.y - m.position.y) < 1.4) {
                    magnetActive = true;
                    magnetTimer = MAGNET_DURATION;
                    initialMagnetTimer = MAGNET_DURATION;
                    scene.remove(m);
                    magnetsArr.splice(i, 1);
                }
            }
        }

        for (let i = multipliersArr.length - 1; i >= 0; i--) {
            const m = multipliersArr[i].mesh;
            const dz = m.position.z - devil.position.z;
            if (dz > -1.4 && dz < 0.8) {
                const dx = Math.abs(m.position.x - devil.position.x);
                if (dx < 1.3 && Math.abs(devil.position.y - m.position.y) < 1.4) {
                    scoreMultiplier = 2;
                    scoreMultiplierTimer = SCORE_MULTIPLIER_DURATION;
                    initialMultiplierTimer = SCORE_MULTIPLIER_DURATION;
                    scene.remove(m);
                    multipliersArr.splice(i, 1);
                }
            }
        }

        // OBSTACLE COLLISION LOGIC (Shield Protection)
        for (let i = obstacles.length - 1; i >= 0; i--) {
            const obj = obstacles[i];
            const ob = obj.mesh;
            const dz = ob.position.z - devil.position.z;

            if (dz > -1.7 && dz < 0.8) {
                const collisionRadius = obj.isMovingWall ? roadWidth * 0.35 : 1.2;
                const dx = Math.abs(ob.position.x - devil.position.x);

                if (dx < collisionRadius) {
                    const jumpingHigh = devil.position.y > 1.8;
                    const midJump = devil.position.y > 1.5;
                    const slideNow = sliding;

                    if (obj.heightClass === "high") {
                        if (shieldActive) {
                            shieldActive = false; // Shield broken
                            scene.remove(ob);
                            obstacles.splice(i, 1);
                            continue; // Skip game over
                        }
                        if (!jumpingHigh) {
                            triggerGameOver();
                            break;
                        }
                    } else { // Low Obstacle
                        if (shieldActive) {
                            shieldActive = false; // Shield broken
                            scene.remove(ob);
                            obstacles.splice(i, 1);
                            continue; // Skip game over
                        }
                        if (!slideNow && !midJump) {
                            triggerGameOver();
                            break;
                        }
                    }
                }
            }
        }
    }

    renderer.render(scene, camera);
}

animate();

// =====================================================
// GAME OVER + RESTART 
// =====================================================

function triggerGameOver() {
    if (gameOver) return;
    gameOver = true;
    paused = false;
    pauseDiv.style.display = "none";

    // Stop shield visual immediately
    if (devil.userData.shieldMesh) devil.userData.shieldMesh.visible = false;

    devil.scale.y = 0.3;
    devil.scale.x = 1.3;
    devil.position.y = 0.6;
    velY = 0;
    setTimeout(() => devil.scale.set(1, 1, 1), 250);
    showGameOver();
}

function restartGame() {
    devil.position.set(0, 1, 0);
    jesus.position.set(0, 1, 8.5);
    devil.scale.set(1, 1, 1);
    devil.rotation.z = 0;

    currentLane = 1;
    targetX = LANES[currentLane];
    velY = 0;
    sliding = false;
    score = 0;
    coins = 0;
    shieldActive = false;
    magnetActive = false;
    magnetTimer = 0;
    initialMagnetTimer = 0;
    initialMultiplierTimer = 0;
    scoreMultiplier = 1;
    scoreMultiplierTimer = 0;

    speed = 1.0;
    spawnInterval = 1.1;
    spawnTimer = 0;
    gameOver = false;
    paused = false;
    hasStarted = false;
    startDiv.style.display = "block";
    pauseDiv.style.display = "none";

    obstacles.forEach((o) => scene.remove(o.mesh));
    obstacles.length = 0;
    coinsArr.forEach((c) => scene.remove(c.mesh));
    coinsArr.length = 0;
    shieldsArr.forEach((s) => scene.remove(s.mesh));
    shieldsArr.length = 0;
    magnetsArr.forEach((m) => scene.remove(m.mesh));
    magnetsArr.length = 0;
    multipliersArr.forEach((m) => scene.remove(m.mesh));
    multipliersArr.length = 0;

    gameOverDiv.style.display = "none";
    updateScoreUI();
}

// initialize HUD once
updateScoreUI();