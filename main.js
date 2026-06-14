/**
 * 太阳系 3D 模拟器 - 主入口
 * Copyright © 2026 All Rights Reserved.
 * 未经授权禁止商用、转载或衍生发布。仅供个人学习参考。
 */
import * as THREE from 'three';
import { initTextureLoader, createSun, createStarfield, createNebula, createCosmicDust, createDistantGalaxies,
    createAsteroidBelt, createMeteoriteField, createPlanets, createSpaceship, createComet, createSpaceStation, createBlackHole } from './planets.js';
import { setupScene } from './scene.js';
import { setupLoadingManager, createInfoPanel, createPlanetMenu, createTips, createTimeDisplay, createMinimap } from './ui.js';
import { setupInteraction } from './interaction.js';
import { setupControls } from './controls.js';

// ============ 1. 场景初始化 ============
const { scene, camera, renderer, composer, controls, bloomPass, pointLight, ambientLight } = setupScene();

// ============ 2. 加载管理器 ============
const manager = setupLoadingManager();
initTextureLoader(manager);

// ============ 3. 创建天体 ============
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

// ============ 4. UI 元素 ============
const infoPanel = createInfoPanel();
const timeDisplay = createTimeDisplay();
const minimap = createMinimap(planets, camera);
createTips();

// ============ 5. 交互系统 ============
const interaction = setupInteraction({ scene, camera, renderer, controls, planets, infoPanel });

// 行星菜单
createPlanetMenu(planets, interaction.flyToPlanet);

// ============ 6. 控制面板 ============
const { speedParams, timeParams, displayParams } = setupControls({
    renderer, scene, camera, controls, bloomPass, pointLight, ambientLight,
    planets,
    flyToPlanet: interaction.flyToPlanet,
    flyToView: interaction.flyToView,
    cancelFollow: interaction.cancelFollow,
});

// ============ 7. 运动拖尾（环形缓冲区优化） ============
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
    const pool = [];
    for (let i = 0; i < TRAIL_LEN; i++) pool.push(new THREE.Vector3());
    return { line, pool, head: 0, count: 0 };
});

// ============ 8. 渲染循环 ============
const clock = new THREE.Clock();
const _worldPos = new THREE.Vector3();
let frameCount = 0;
let simTime = 0;

function animate() {
    requestAnimationFrame(animate);
    frameCount++;
    const t = clock.getElapsedTime();
    const speed = speedParams.speed;

    // 交互更新（飞行动画、跟随、高亮环）
    interaction.update();

    // 太阳
    sun.rotation.y += 0.002 * speed;
    const pulse = 1 + Math.sin(t * 2) * 0.02;
    sun.scale.set(pulse, pulse, pulse);
    if (sun.userData.sunMesh) {
        sun.userData.sunMesh.material.uniforms.uTime.value = t;
    }

    // 星空闪烁
    if (starfield.userData.updateTime) {
        starfield.userData.updateTime(t);
    }

    // 行星
    if (!speedParams.paused || timeParams.timeTravelMode) {
        for (let i = 0; i < planets.length; i++) {
            const p = planets[i];

            if (timeParams.timeTravelMode) {
                const timeOffset = timeParams.time * 0.01;
                p.orbitGroup.rotation.y = p.orbitSpeed * 1000 + timeOffset * p.orbitSpeed * 50;
                p.mesh.rotation.y = p.rotSpeed * 1000 + timeOffset * p.rotSpeed * 50;
                if (p.moon) p.moon.group.rotation.y = timeOffset * 0.03 * 50;
            } else {
                p.orbitGroup.rotation.y += p.orbitSpeed * speed;
                p.mesh.rotation.y += p.rotSpeed * speed;
                if (p.moon) p.moon.group.rotation.y += 0.03 * speed;
            }

            // 拖尾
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

    // 黑洞
    blackHoleDisk.rotation.y += 0.005;
    blackHole.rotation.y += 0.002;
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

    // 小地图
    if (frameCount % 3 === 0) minimap.draw();

    // 模拟时间
    if (!timeParams.timeTravelMode) {
        simTime += speed * 0.016;
    }
    const baseDays = Math.floor(simTime * 10);
    const travelDays = timeParams.timeTravelMode ? Math.floor(timeParams.time) : 0;
    const totalDays = baseDays + travelDays;
    const years = (totalDays / 365).toFixed(1);
    const modeText = timeParams.timeTravelMode ? '⏳ 时间旅行模式' : `速度：${speed.toFixed(1)}x`;
    timeDisplay.textContent = `模拟时间：第 ${totalDays} 天（约 ${years} 年）| ${modeText}`;

    controls.update();
    composer.render();
}
animate();
