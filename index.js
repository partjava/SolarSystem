/**
 * 太阳系 3D 模拟器 - 完整版（所有代码合在一起）
 * Copyright © 2026 All Rights Reserved.
 * 未经授权禁止商用、转载或衍生发布。仅供个人学习参考。
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Lensflare, LensflareElement } from 'three/addons/objects/Lensflare.js';
import { GUI } from 'three/addons/libs/lil-gui.module.min.js';
import {
    initTextureLoader, createSun, createStarfield, createNebula, createCosmicDust, createDistantGalaxies,
    createAsteroidBelt, createMeteoriteField, createPlanets, createSpaceship, createComet, createSpaceStation, createBlackHole
} from './planets.js';

// ============ 加载管理器 ============
const loadingDiv = document.createElement('div');
loadingDiv.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:#000;display:flex;flex-direction:column;align-items:center;justify-content:center;z-index:9999;';
loadingDiv.innerHTML = `
    <div style="color:#ffcc00;font:bold 32px Microsoft YaHei;margin-bottom:30px;">太阳系 3D</div>
    <div style="width:300px;height:4px;background:rgba(255,255,255,0.1);border-radius:2px;overflow:hidden;">
        <div id="loadBar" style="width:0%;height:100%;background:linear-gradient(90deg,#ffcc00,#ff8800);transition:width 0.3s;border-radius:2px;"></div>
    </div>
    <div id="loadText" style="color:rgba(255,255,255,0.5);font:14px Microsoft YaHei;margin-top:12px;">加载中 0%</div>
`;
document.body.appendChild(loadingDiv);

const loadBar = document.getElementById('loadBar');
const loadText = document.getElementById('loadText');

const manager = new THREE.LoadingManager();
manager.onProgress = (url, loaded, total) => {
    const pct = Math.round(loaded / total * 100);
    loadBar.style.width = pct + '%';
    loadText.textContent = `加载中 ${pct}%`;
};
manager.onLoad = () => {
    setTimeout(() => {
        loadingDiv.style.transition = 'opacity 0.8s';
        loadingDiv.style.opacity = '0';
        setTimeout(() => loadingDiv.remove(), 800);
    }, 300);
};

initTextureLoader(manager);

// ============ 场景 ============
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x000000);

// 相机
const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 1, 4000);
camera.position.set(350, 220, 450);
camera.lookAt(0, 0, 0);

// 渲染器
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
document.body.appendChild(renderer.domElement);

// 后处理 Bloom
const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight), 0.8, 0.4, 0.85
);
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

// 灯光
const pointLight = new THREE.PointLight(0xffeedd, 4, 2500, 0.5);
scene.add(pointLight);
const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
scene.add(ambientLight);
scene.add(new THREE.HemisphereLight(0xffffff, 0x444444, 0.4));

// 太阳镜头光晕
function createFlareTexture(size, r, g, b) {
    const canvas = document.createElement('canvas');
    canvas.width = size; canvas.height = size;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(size/2, size/2, 0, size/2, size/2, size/2);
    grad.addColorStop(0, `rgba(${r},${g},${b},1)`);
    grad.addColorStop(0.2, `rgba(${r},${g},${b},0.6)`);
    grad.addColorStop(0.5, `rgba(${r},${g},${b},0.15)`);
    grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    return new THREE.CanvasTexture(canvas);
}

const flareTex = createFlareTexture(256, 255, 220, 150);
const flareRing = createFlareTexture(256, 200, 180, 100);

const lensflare = new Lensflare();
lensflare.addElement(new LensflareElement(flareTex, 700, 0, new THREE.Color(0xffddaa)));
lensflare.addElement(new LensflareElement(flareRing, 120, 0.3, new THREE.Color(0xffcc88)));
lensflare.addElement(new LensflareElement(flareTex, 80, 0.6, new THREE.Color(0xffeedd)));
lensflare.addElement(new LensflareElement(flareRing, 50, 1.0, new THREE.Color(0xffddbb)));
pointLight.add(lensflare);

// 控制器
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.minDistance = 40;
controls.maxDistance = 1500;

// ============ lil-gui 控制面板 ============
const gui = new GUI({ title: '控制面板' });
gui.domElement.style.position = 'fixed';
gui.domElement.style.top = '20px';
gui.domElement.style.right = '0px';
gui.domElement.style.width = '280px';

// 速度控制
const speedParams = { speed: 1, paused: false };
const speedFolder = gui.addFolder('公转速度');
speedFolder.add(speedParams, 'speed', 0, 5, 0.1).name('速度倍率');
speedFolder.add(speedParams, 'paused').name('暂停公转');

// 时间旅行
const timeParams = { time: 0, timeTravelMode: false };
const timeFolder = gui.addFolder('⏳ 时间旅行');
timeFolder.add(timeParams, 'timeTravelMode').name('手动控制时间');
timeFolder.add(timeParams, 'time', -1000, 1000, 1).name('时间偏移（天）');
timeFolder.close();

// 灯光控制
const lightFolder = gui.addFolder('灯光');
lightFolder.add(pointLight, 'intensity', 0, 10, 0.1).name('太阳光强度');
lightFolder.add(ambientLight, 'intensity', 0, 2, 0.05).name('环境光强度');
lightFolder.close();

// Bloom 控制
const bloomFolder = gui.addFolder('泛光效果');
bloomFolder.add(bloomPass, 'strength', 0, 3, 0.05).name('泛光强度');
bloomFolder.add(bloomPass, 'radius', 0, 1, 0.01).name('泛光半径');
bloomFolder.add(bloomPass, 'threshold', 0, 1, 0.01).name('泛光阈值');
bloomFolder.close();

// 显示控制
const displayParams = { showOrbit: true, showTrails: true, showLabels: true };
const displayFolder = gui.addFolder('显示选项');
displayFolder.add(displayParams, 'showOrbit').name('轨道线');
displayFolder.add(displayParams, 'showTrails').name('运动拖尾');
displayFolder.add(displayParams, 'showLabels').name('行星标签');
displayFolder.close();

// 相机预设
const cameraFolder = gui.addFolder('相机预设');
const viewPresets = {
    topView: () => {
        flyStartPos.copy(camera.position);
        flyStartLook.copy(controls.target);
        flyTarget = new THREE.Vector3(0, 800, 0);
        flyLookTarget.set(0, 0, 0);
        flyProgress = 0;
        controls.enabled = false;
    },
    sideView: () => {
        flyStartPos.copy(camera.position);
        flyStartLook.copy(controls.target);
        flyTarget = new THREE.Vector3(700, 50, 0);
        flyLookTarget.set(0, 0, 0);
        flyProgress = 0;
        controls.enabled = false;
    },
    frontView: () => {
        flyStartPos.copy(camera.position);
        flyStartLook.copy(controls.target);
        flyTarget = new THREE.Vector3(0, 100, 700);
        flyLookTarget.set(0, 0, 0);
        flyProgress = 0;
        controls.enabled = false;
    },
    defaultView: () => {
        flyStartPos.copy(camera.position);
        flyStartLook.copy(controls.target);
        flyTarget = new THREE.Vector3(350, 220, 450);
        flyLookTarget.set(0, 0, 0);
        flyProgress = 0;
        controls.enabled = false;
    },
};
cameraFolder.add(viewPresets, 'topView').name('🔝 俯视图');
cameraFolder.add(viewPresets, 'sideView').name('➡️ 侧视图');
cameraFolder.add(viewPresets, 'frontView').name('🔵 正视图');
cameraFolder.add(viewPresets, 'defaultView').name('🏠 默认视角');
cameraFolder.close();

// 实用功能
const utilFolder = gui.addFolder('实用功能');
const utilFuncs = {
    screenshot: () => {
        renderer.render(scene, camera);
        const link = document.createElement('a');
        link.download = 'solar-system.png';
        link.href = renderer.domElement.toDataURL('image/png');
        link.click();
    },
    resetFollow: () => { followPlanet = null; },
};
utilFuncs.screenshot = utilFuncs.screenshot.bind(utilFuncs);
utilFolder.add(utilFuncs, 'screenshot').name('📸 截图保存');
utilFolder.add(utilFuncs, 'resetFollow').name('🚫 取消跟随');
utilFolder.close();

// 模拟时间显示
let simTime = 0;
const timeDiv = document.createElement('div');
timeDiv.style.cssText = 'position:fixed;top:20px;left:50%;transform:translateX(-50%);color:rgba(255,255,255,0.6);font:14px Microsoft YaHei;pointer-events:none;text-shadow:0 0 6px rgba(0,0,0,0.8);';
document.body.appendChild(timeDiv);

// 背景音乐
const musicFolder = gui.addFolder('背景音乐');
const musicParams = { playing: false, volume: 0.3 };
const audio = new Audio('https://cdn.jsdelivr.net/gh/mrdoob/three.js@dev/examples/sounds/376737_Skullbeatz___Bad_Cat_Maste.mp3');
audio.loop = true;
audio.volume = musicParams.volume;
musicFolder.add(musicParams, 'playing').name('播放/暂停').onChange(v => {
    if (v) audio.play().catch(() => {}); else audio.pause();
});
musicFolder.add(musicParams, 'volume', 0, 1, 0.05).name('音量').onChange(v => { audio.volume = v; });
musicFolder.close();

// ============ 天体对象 ============
const sun = createSun();
scene.add(sun);

const starfield = createStarfield(9000);
scene.add(starfield);
scene.add(createNebula());
scene.add(createCosmicDust(3000));
scene.add(createDistantGalaxies());
scene.add(createAsteroidBelt(2000));
scene.add(createMeteoriteField(300));

const planets = createPlanets();
const allLabels = [];
const allOrbitLines = [];
for (const p of planets) {
    scene.add(p.orbitGroup);
    scene.add(p.orbitLine);
    allOrbitLines.push(p.orbitLine);
    if (p.label) allLabels.push(p.label);
}

const spaceship = createSpaceship();
spaceship.position.set(0, 30, 80);
scene.add(spaceship);

const comet = createComet();
scene.add(comet);

const station = createSpaceStation();
scene.add(station);

const { group: blackHole, diskGroup: blackHoleDisk } = createBlackHole();
blackHole.position.set(-700, 50, -400);
scene.add(blackHole);

// ============ 相机预设 - 飞向行星 ============
const flyToFunctions = {};
planets.forEach(p => {
    flyToFunctions[p.name] = () => flyToPlanet(p);
    cameraFolder.add(flyToFunctions, p.name).name(`飞向${p.name}`);
});

// ============ 运动拖尾（环形缓冲区优化） ============
const TRAIL_LEN = 60;
const trailData = planets.map(p => {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(TRAIL_LEN * 3);
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.LineBasicMaterial({
        color: p.name === '地球' ? 0x4488ff : 0x555555,
        transparent: true, opacity: 0.3,
    });
    const line = new THREE.Line(geo, mat);
    scene.add(line);
    // 预分配 Vector3 池，避免每帧 clone
    const pool = [];
    for (let i = 0; i < TRAIL_LEN; i++) pool.push(new THREE.Vector3());
    return { line, pool, head: 0, count: 0 };
});

// ============ 点击交互 ============
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();
const infoDiv = document.createElement('div');
infoDiv.style.cssText = 'position:fixed;top:50%;right:30px;transform:translateY(-50%);background:rgba(0,0,0,0.85);border:1px solid rgba(255,200,0,0.3);border-radius:12px;padding:20px 24px;color:#fff;font:14px Microsoft YaHei;z-index:100;display:none;min-width:220px;backdrop-filter:blur(10px);';
document.body.appendChild(infoDiv);

// 飞行动画状态
let flyTarget = null;
let flyLookTarget = new THREE.Vector3(); // 飞行结束时看向的目标
let flyProgress = 0;
let flyStartPos = new THREE.Vector3();
let flyStartLook = new THREE.Vector3();

// 跟随模式
let followPlanet = null;
let followOffset = new THREE.Vector3();

function flyToPlanet(planet) {
    const planetPos = new THREE.Vector3();
    planet.mesh.getWorldPosition(planetPos);

    // 用世界坐标计算方向（从原点到行星的方向）
    const dir = planetPos.clone().normalize();
    const radius = planet.mesh.geometry?.parameters?.radius || 10;
    // 相机停在行星表面 + 一定距离处
    flyTarget = planetPos.clone().add(dir.multiplyScalar(radius * 4 + 30));
    flyLookTarget.copy(planetPos); // 看向行星

    flyStartPos.copy(camera.position);
    flyStartLook.copy(controls.target);
    flyProgress = 0;
    controls.enabled = false;
    followPlanet = null; // 取消跟随
    infoDiv.style.display = 'none';
}

renderer.domElement.addEventListener('click', (e) => {
    mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(mouse, camera);

    const meshes = planets.map(p => p.mesh);
    const intersects = raycaster.intersectObjects(meshes, false);

    if (intersects.length > 0) {
        const hit = intersects[0].object;
        const planet = planets.find(p => p.mesh === hit);
        if (planet && planet.info) {
            const isFollowing = followPlanet === planet;
            infoDiv.innerHTML = `
                <div style="font:bold 22px Microsoft YaHei;color:#ffcc00;margin-bottom:10px;">${planet.name}</div>
                <div style="margin:6px 0;"><span style="color:rgba(255,255,255,0.5);">直径：</span>${planet.info.diameter}</div>
                <div style="margin:6px 0;"><span style="color:rgba(255,255,255,0.5);">公转周期：</span>${planet.info.period}</div>
                <div style="margin:6px 0;"><span style="color:rgba(255,255,255,0.5);">距太阳：</span>${planet.info.distance}</div>
                <div style="margin:6px 0;"><span style="color:rgba(255,255,255,0.5);">表面温度：</span>${planet.info.temp}</div>
                <div style="display:flex;gap:8px;margin-top:14px;">
                    <button id="flyBtn" style="flex:1;padding:10px;border:1px solid rgba(255,200,0,0.4);border-radius:6px;background:rgba(255,200,0,0.15);color:#ffcc00;font:bold 14px Microsoft YaHei;cursor:pointer;">飞向${planet.name}</button>
                    <button id="followBtn" style="flex:1;padding:10px;border:1px solid rgba(100,200,255,0.4);border-radius:6px;background:${isFollowing ? 'rgba(100,200,255,0.3)' : 'rgba(100,200,255,0.15)'};color:#64c8ff;font:bold 14px Microsoft YaHei;cursor:pointer;">${isFollowing ? '取消跟随' : '跟随'}</button>
                </div>
                <div style="margin-top:8px;font-size:12px;color:rgba(255,255,255,0.3);">点击空白处关闭</div>
            `;
            infoDiv.style.display = 'block';
            document.getElementById('flyBtn').addEventListener('click', () => flyToPlanet(planet));
            document.getElementById('followBtn').addEventListener('click', () => {
                if (followPlanet === planet) {
                    followPlanet = null; // 取消跟随
                } else {
                    followPlanet = planet;
                    // 计算跟随偏移量
                    const planetPos = new THREE.Vector3();
                    planet.mesh.getWorldPosition(planetPos);
                    followOffset.copy(camera.position).sub(planetPos);
                }
                // 刷新面板
                renderer.domElement.dispatchEvent(new MouseEvent('click', { clientX: 0, clientY: 0 }));
            });
        }
    } else {
        infoDiv.style.display = 'none';
    }
});

// 双击飞向行星
renderer.domElement.addEventListener('dblclick', (e) => {
    mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(mouse, camera);
    const intersects = raycaster.intersectObjects(planets.map(p => p.mesh), false);
    if (intersects.length > 0) {
        const planet = planets.find(p => p.mesh === intersects[0].object);
        if (planet) flyToPlanet(planet);
    }
});

// ============ 行星悬停高亮 + 描边效果 ============
// 创建高亮环纹理
function createHighlightTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 256; canvas.height = 256;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(128, 128, 100, 128, 128, 128);
    grad.addColorStop(0, 'rgba(255,255,255,0)');
    grad.addColorStop(0.8, 'rgba(255,255,255,0.3)');
    grad.addColorStop(0.9, 'rgba(255,200,0,0.6)');
    grad.addColorStop(1, 'rgba(255,200,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(canvas);
}

const highlightTexture = createHighlightTexture();
let hoveredPlanet = null;
let highlightRing = null;

// 创建高亮环
function createHighlightRing() {
    const ring = new THREE.Sprite(new THREE.SpriteMaterial({
        map: highlightTexture,
        transparent: true,
        opacity: 0.8,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
    }));
    ring.visible = false;
    scene.add(ring);
    return ring;
}
highlightRing = createHighlightRing();

// 鼠标悬停检测
renderer.domElement.addEventListener('mousemove', (e) => {
    mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(mouse, camera);

    const meshes = planets.map(p => p.mesh);
    const intersects = raycaster.intersectObjects(meshes, false);

    if (intersects.length > 0) {
        const hit = intersects[0].object;
        const planet = planets.find(p => p.mesh === hit);
        if (planet) {
            hoveredPlanet = planet;
            const worldPos = new THREE.Vector3();
            planet.mesh.getWorldPosition(worldPos);
            highlightRing.position.copy(worldPos);
            const radius = planet.mesh.geometry?.parameters?.radius || 10;
            highlightRing.scale.set(radius * 4, radius * 4, 1);
            highlightRing.visible = true;
            renderer.domElement.style.cursor = 'pointer';
        }
    } else {
        hoveredPlanet = null;
        highlightRing.visible = false;
        renderer.domElement.style.cursor = 'default';
    }
});

// ============ 键盘快捷键 ============
window.addEventListener('keydown', (e) => {
    switch (e.key) {
        case ' ':
            e.preventDefault();
            speedParams.paused = !speedParams.paused;
            gui.controllersRecursive().forEach(c => c.updateDisplay());
            break;
        case 'f':
        case 'F':
            followPlanet = null;
            break;
        case 'r':
        case 'R':
            flyTarget = null;
            controls.enabled = true;
            flyStartPos.copy(camera.position);
            flyStartLook.copy(controls.target);
            flyTarget = new THREE.Vector3(350, 220, 450);
            flyProgress = 0;
            break;
        case '1': case '2': case '3': case '4':
        case '5': case '6': case '7': case '8':
            const idx = parseInt(e.key) - 1;
            if (planets[idx]) flyToPlanet(planets[idx]);
            break;
    }
});

// ============ 行星选择菜单 ============
const planetMenu = document.createElement('div');
planetMenu.style.cssText = 'position:fixed;top:50%;left:16px;transform:translateY(-50%);display:flex;flex-direction:column;gap:6px;z-index:100;';
const planetColors = ['#aaa', '#e8c080', '#4da6ff', '#c1440e', '#c88b3a', '#ead6b8', '#7ec8e3', '#3f54ba'];
planets.forEach((p, i) => {
    const btn = document.createElement('button');
    btn.textContent = p.name;
    btn.style.cssText = `padding:6px 14px;border:1px solid rgba(255,255,255,0.2);border-radius:8px;background:rgba(0,0,0,0.6);color:#fff;font:13px Microsoft YaHei;cursor:pointer;backdrop-filter:blur(6px);transition:all 0.2s;`;
    btn.onmouseenter = () => { btn.style.borderColor = planetColors[i]; btn.style.color = planetColors[i]; };
    btn.onmouseleave = () => { btn.style.borderColor = 'rgba(255,255,255,0.2)'; btn.style.color = '#fff'; };
    btn.onclick = () => flyToPlanet(p);
    planetMenu.appendChild(btn);
});
document.body.appendChild(planetMenu);

// ============ 提示文字 ============
const tipDiv = document.createElement('div');
tipDiv.textContent = '左键旋转 | 滚轮缩放 | 右键平移 | 点击行星查看信息 | 双击飞向行星 | 空格暂停 | R重置 | F取消跟随 | 1-8跳转';
tipDiv.style.cssText = 'position:fixed;bottom:20px;left:50%;transform:translateX(-50%);color:rgba(255,255,255,0.4);font:14px Microsoft YaHei;pointer-events:none;';
document.body.appendChild(tipDiv);

// ============ 小地图 ============
const miniCanvas = document.createElement('canvas');
miniCanvas.width = 180; miniCanvas.height = 180;
miniCanvas.style.cssText = 'position:fixed;bottom:20px;right:20px;border:1px solid rgba(255,255,255,0.2);border-radius:8px;background:rgba(0,0,0,0.6);z-index:100;';
document.body.appendChild(miniCanvas);
const miniCtx = miniCanvas.getContext('2d');
const miniColors = ['#aaa', '#e8c080', '#4da6ff', '#c1440e', '#c88b3a', '#ead6b8', '#7ec8e3', '#3f54ba'];
let minimapFrame = 0;

function drawMinimap() {
    miniCtx.clearRect(0, 0, 180, 180);
    miniCtx.fillStyle = 'rgba(0,0,0,0.3)';
    miniCtx.fillRect(0, 0, 180, 180);
    const cx = 90, cy = 90, scale = 0.13;
    miniCtx.fillStyle = '#ffcc00';
    miniCtx.beginPath();
    miniCtx.arc(cx, cy, 4, 0, Math.PI * 2);
    miniCtx.fill();
    planets.forEach((p, i) => {
        const pos = new THREE.Vector3();
        p.mesh.getWorldPosition(pos);
        miniCtx.fillStyle = miniColors[i];
        miniCtx.beginPath();
        miniCtx.arc(cx + pos.x * scale, cy + pos.z * scale, 2.5, 0, Math.PI * 2);
        miniCtx.fill();
    });
    miniCtx.fillStyle = '#ff4444';
    miniCtx.beginPath();
    miniCtx.arc(cx + camera.position.x * scale, cy + camera.position.z * scale, 3, 0, Math.PI * 2);
    miniCtx.fill();
}

// ============ 渲染循环 ============
const clock = new THREE.Clock();
const _worldPos = new THREE.Vector3();
let frameCount = 0;

function animate() {
    requestAnimationFrame(animate);
    frameCount++;
    const t = clock.getElapsedTime();
    const speed = speedParams.speed;

    // 行星跟随模式
    if (followPlanet && !flyTarget) {
        const planetPos = new THREE.Vector3();
        followPlanet.mesh.getWorldPosition(planetPos);
        const targetCamPos = planetPos.clone().add(followOffset);
        camera.position.lerp(targetCamPos, 0.05);
        controls.target.lerp(planetPos, 0.05);
    }

    // 飞行动画
    if (flyTarget) {
        flyProgress += 0.02;
        if (flyProgress >= 1) {
            flyProgress = 1;
            flyTarget = null;
            controls.enabled = true;
        }
        const ease = 1 - Math.pow(1 - flyProgress, 3);
        camera.position.lerpVectors(flyStartPos, flyTarget, ease);
        controls.target.lerpVectors(flyStartLook, flyLookTarget, ease);
    }

    // 太阳
    sun.rotation.y += 0.002 * speed;
    const pulse = 1 + Math.sin(t * 2) * 0.02;
    sun.scale.set(pulse, pulse, pulse);
    // 更新太阳火焰shader时间
    if (sun.userData.sunMesh) {
        sun.userData.sunMesh.material.uniforms.uTime.value = t;
    }
    // 更新星空闪烁时间
    if (starfield.userData.updateTime) {
        starfield.userData.updateTime(t);
    }

    // 行星
    if (!speedParams.paused || timeParams.timeTravelMode) {
        for (let i = 0; i < planets.length; i++) {
            const p = planets[i];

            if (timeParams.timeTravelMode) {
                // 时间旅行模式：直接设置旋转角度
                const timeOffset = timeParams.time * 0.01; // 转换为弧度
                p.orbitGroup.rotation.y = p.orbitSpeed * 1000 + timeOffset * p.orbitSpeed * 50;
                p.mesh.rotation.y = p.rotSpeed * 1000 + timeOffset * p.rotSpeed * 50;
                if (p.moon) p.moon.group.rotation.y = timeOffset * 0.03 * 50;
            } else {
                // 正常模式
                p.orbitGroup.rotation.y += p.orbitSpeed * speed;
                p.mesh.rotation.y += p.rotSpeed * speed;
                if (p.moon) p.moon.group.rotation.y += 0.03 * speed;
            }

            // 拖尾（每2帧更新，使用环形缓冲区）
            if (displayParams.showTrails && frameCount % 2 === 0) {
                p.mesh.getWorldPosition(_worldPos);
                const td = trailData[i];
                td.pool[td.head].copy(_worldPos);
                td.head = (td.head + 1) % TRAIL_LEN;
                if (td.count < TRAIL_LEN) td.count++;

                const posAttr = td.line.geometry.attributes.position;
                for (let j = 0; j < td.count; j++) {
                    const idx = (td.head - td.count + j + TRAIL_LEN) % TRAIL_LEN;
                    posAttr.setXYZ(j, td.pool[idx].x, td.pool[idx].y, td.pool[idx].z);
                }
                posAttr.needsUpdate = true;
                td.line.geometry.setDrawRange(0, td.count);
            }
            trailData[i].line.visible = displayParams.showTrails;
        }
    }

    // 轨道线显隐
    allOrbitLines.forEach(l => l.visible = displayParams.showOrbit);
    allLabels.forEach(l => l.visible = displayParams.showLabels);

    // 飞船绕太阳
    const shipAngle = t * 0.15;
    spaceship.position.set(Math.cos(shipAngle) * 180, Math.sin(t * 0.5) * 20 + 15, Math.sin(shipAngle) * 180);
    spaceship.rotation.y = -shipAngle + Math.PI / 2;
    spaceship.rotation.z = Math.sin(t * 0.8) * 0.1;

    // 彗星椭圆轨道
    const cometAngle = t * 0.2;
    const cometR = 300 + Math.cos(cometAngle) * 200;
    comet.position.set(Math.cos(cometAngle) * cometR, Math.sin(cometAngle * 0.3) * 40, Math.sin(cometAngle) * cometR);
    comet.rotation.y = -cometAngle;

    // 黑洞吸积盘旋转
    blackHoleDisk.rotation.y += 0.005;
    blackHole.rotation.y += 0.002;
    // 更新黑洞shader
    if (blackHole.userData.update) {
        blackHole.userData.update(t);
    }

    // 空间站绕地球
    const earth = planets.find(p => p.name === '地球');
    if (earth) {
        const earthPos = new THREE.Vector3();
        earth.mesh.getWorldPosition(earthPos);
        const stAngle = t * 0.8;
        station.position.set(
            earthPos.x + Math.cos(stAngle) * 18,
            earthPos.y + Math.sin(stAngle * 0.5) * 3,
            earthPos.z + Math.sin(stAngle) * 18
        );
        station.rotation.y = -stAngle;
    }

    // 高亮环跟随悬停行星
    if (hoveredPlanet && highlightRing.visible) {
        const worldPos = new THREE.Vector3();
        hoveredPlanet.mesh.getWorldPosition(worldPos);
        highlightRing.position.copy(worldPos);
    }

    // 小地图（每3帧刷新）
    if (frameCount % 3 === 0) drawMinimap();

    // 模拟时间
    if (!timeParams.timeTravelMode) {
        simTime += speed * 0.016;
    }
    const baseDays = Math.floor(simTime * 10);
    const travelDays = timeParams.timeTravelMode ? Math.floor(timeParams.time) : 0;
    const totalDays = baseDays + travelDays;
    const years = (totalDays / 365).toFixed(1);
    const modeText = timeParams.timeTravelMode ? '⏳ 时间旅行模式' : `速度：${speed.toFixed(1)}x`;
    timeDiv.textContent = `模拟时间：第 ${totalDays} 天（约 ${years} 年）| ${modeText}`;

    controls.update();
    composer.render();
}
animate();

// 窗口自适应
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    composer.setSize(window.innerWidth, window.innerHeight);
});
