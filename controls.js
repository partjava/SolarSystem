/**
 * 太阳系 3D 模拟器 - 控制面板模块
 * Copyright © 2026 All Rights Reserved.
 * 未经授权禁止商用、转载或衍生发布。仅供个人学习参考。
 */
import * as THREE from 'three';
import { GUI } from 'three/addons/libs/lil-gui.module.min.js';

// ============ GUI 控制面板 + 键盘快捷键 ============
export function setupControls({ renderer, scene, camera, controls, bloomPass, pointLight, ambientLight, planets, flyToPlanet, flyToView, cancelFollow }) {
    const gui = new GUI({ title: '控制面板' });
    gui.domElement.style.position = 'fixed';
    gui.domElement.style.top = '20px';
    gui.domElement.style.right = '0px';
    gui.domElement.style.width = '280px';

    // 共享状态
    const speedParams = { speed: 1, paused: false };
    const timeParams = { time: 0, timeTravelMode: false };
    const displayParams = { showOrbit: true, showTrails: true, showLabels: true };

    // 速度控制
    const speedFolder = gui.addFolder('公转速度');
    speedFolder.add(speedParams, 'speed', 0, 5, 0.1).name('速度倍率');
    speedFolder.add(speedParams, 'paused').name('暂停公转');

    // 时间旅行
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
    const displayFolder = gui.addFolder('显示选项');
    displayFolder.add(displayParams, 'showOrbit').name('轨道线');
    displayFolder.add(displayParams, 'showTrails').name('运动拖尾');
    displayFolder.add(displayParams, 'showLabels').name('行星标签');
    displayFolder.close();

    // 相机预设
    const cameraFolder = gui.addFolder('相机预设');
    const viewFuncs = {
        topView: () => flyToView(new THREE.Vector3(0, 800, 0), new THREE.Vector3(0, 0, 0)),
        sideView: () => flyToView(new THREE.Vector3(700, 50, 0), new THREE.Vector3(0, 0, 0)),
        frontView: () => flyToView(new THREE.Vector3(0, 100, 700), new THREE.Vector3(0, 0, 0)),
        defaultView: () => flyToView(new THREE.Vector3(350, 220, 450), new THREE.Vector3(0, 0, 0)),
    };
    cameraFolder.add(viewFuncs, 'topView').name('🔝 俯视图');
    cameraFolder.add(viewFuncs, 'sideView').name('➡️ 侧视图');
    cameraFolder.add(viewFuncs, 'frontView').name('🔵 正视图');
    cameraFolder.add(viewFuncs, 'defaultView').name('🏠 默认视角');
    cameraFolder.close();

    // 飞向行星
    planets.forEach(p => {
        cameraFolder.add({ [p.name]: () => flyToPlanet(p) }, p.name).name(`飞向${p.name}`);
    });

    // 实用功能
    const utilFolder = gui.addFolder('实用功能');
    utilFolder.add({ screenshot: () => {
        renderer.render(scene, camera);
        const link = document.createElement('a');
        link.download = 'solar-system.png';
        link.href = renderer.domElement.toDataURL('image/png');
        link.click();
    }}, 'screenshot').name('📸 截图保存');
    utilFolder.add({ resetFollow: cancelFollow }, 'resetFollow').name('🚫 取消跟随');
    utilFolder.close();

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

    // 键盘快捷键
    window.addEventListener('keydown', (e) => {
        switch (e.key) {
            case ' ':
                e.preventDefault();
                speedParams.paused = !speedParams.paused;
                gui.controllersRecursive().forEach(c => c.updateDisplay());
                break;
            case 'f': case 'F': cancelFollow(); break;
            case 'r': case 'R': flyToView(new THREE.Vector3(350, 220, 450), new THREE.Vector3(0, 0, 0)); break;
            case '1': case '2': case '3': case '4':
            case '5': case '6': case '7': case '8':
                const idx = parseInt(e.key) - 1;
                if (planets[idx]) flyToPlanet(planets[idx]);
                break;
        }
    });

    return { speedParams, timeParams, displayParams };
}
