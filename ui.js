/**
 * 太阳系 3D 模拟器 - UI模块
 * Copyright © 2026 All Rights Reserved.
 * 未经授权禁止商用、转载或衍生发布。仅供个人学习参考。
 */
import * as THREE from 'three';

// ============ 加载管理器 ============
export function setupLoadingManager(onLoad) {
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
        if (onLoad) onLoad();
    };

    return manager;
}

// ============ 信息面板 ============
export function createInfoPanel() {
    const infoDiv = document.createElement('div');
    infoDiv.style.cssText = 'position:fixed;top:50%;right:30px;transform:translateY(-50%);background:rgba(0,0,0,0.85);border:1px solid rgba(255,200,0,0.3);border-radius:12px;padding:20px 24px;color:#fff;font:14px Microsoft YaHei;z-index:100;display:none;min-width:220px;backdrop-filter:blur(10px);';
    document.body.appendChild(infoDiv);
    return infoDiv;
}

// ============ 行星选择菜单 ============
export function createPlanetMenu(planets, onFlyTo) {
    const planetMenu = document.createElement('div');
    planetMenu.style.cssText = 'position:fixed;top:50%;left:16px;transform:translateY(-50%);display:flex;flex-direction:column;gap:6px;z-index:100;';
    const planetColors = ['#aaa', '#e8c080', '#4da6ff', '#c1440e', '#c88b3a', '#ead6b8', '#7ec8e3', '#3f54ba'];
    planets.forEach((p, i) => {
        const btn = document.createElement('button');
        btn.textContent = p.name;
        btn.style.cssText = `padding:6px 14px;border:1px solid rgba(255,255,255,0.2);border-radius:8px;background:rgba(0,0,0,0.6);color:#fff;font:13px Microsoft YaHei;cursor:pointer;backdrop-filter:blur(6px);transition:all 0.2s;`;
        btn.onmouseenter = () => { btn.style.borderColor = planetColors[i]; btn.style.color = planetColors[i]; };
        btn.onmouseleave = () => { btn.style.borderColor = 'rgba(255,255,255,0.2)'; btn.style.color = '#fff'; };
        btn.onclick = () => onFlyTo(p);
        planetMenu.appendChild(btn);
    });
    document.body.appendChild(planetMenu);
    return planetMenu;
}

// ============ 提示文字 ============
export function createTips() {
    const tipDiv = document.createElement('div');
    tipDiv.textContent = '左键旋转 | 滚轮缩放 | 右键平移 | 点击行星查看信息 | 双击飞向行星 | 空格暂停 | R重置 | F取消跟随 | 1-8跳转';
    tipDiv.style.cssText = 'position:fixed;bottom:20px;left:50%;transform:translateX(-50%);color:rgba(255,255,255,0.4);font:14px Microsoft YaHei;pointer-events:none;';
    document.body.appendChild(tipDiv);
    return tipDiv;
}

// ============ 模拟时间显示 ============
export function createTimeDisplay() {
    const timeDiv = document.createElement('div');
    timeDiv.style.cssText = 'position:fixed;top:20px;left:50%;transform:translateX(-50%);color:rgba(255,255,255,0.6);font:14px Microsoft YaHei;pointer-events:none;text-shadow:0 0 6px rgba(0,0,0,0.8);';
    document.body.appendChild(timeDiv);
    return timeDiv;
}

// ============ 小地图 ============
export function createMinimap(planets, camera) {
    const miniCanvas = document.createElement('canvas');
    miniCanvas.width = 180; miniCanvas.height = 180;
    miniCanvas.style.cssText = 'position:fixed;bottom:20px;right:20px;border:1px solid rgba(255,255,255,0.2);border-radius:8px;background:rgba(0,0,0,0.6);z-index:100;';
    document.body.appendChild(miniCanvas);
    const miniCtx = miniCanvas.getContext('2d');
    const miniColors = ['#aaa', '#e8c080', '#4da6ff', '#c1440e', '#c88b3a', '#ead6b8', '#7ec8e3', '#3f54ba'];

    function draw() {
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

    return { draw };
}
