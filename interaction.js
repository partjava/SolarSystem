/**
 * 太阳系 3D 模拟器 - 交互模块
 * Copyright © 2026 All Rights Reserved.
 * 未经授权禁止商用、转载或衍生发布。仅供个人学习参考。
 */
import * as THREE from 'three';

// ============ 交互系统：点击/悬停/飞行/跟随 ============
export function setupInteraction({ scene, camera, renderer, controls, planets, infoPanel }) {
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    // 飞行动画状态
    const flyState = {
        target: null,
        lookTarget: new THREE.Vector3(),
        progress: 0,
        startPos: new THREE.Vector3(),
        startLook: new THREE.Vector3(),
    };

    // 跟随模式
    let followPlanet = null;
    const followOffset = new THREE.Vector3();

    // 高亮环
    let hoveredPlanet = null;
    const highlightRing = createHighlightRing(scene);

    // 飞向行星
    function flyToPlanet(planet) {
        const planetPos = new THREE.Vector3();
        planet.mesh.getWorldPosition(planetPos);
        const dir = planetPos.clone().normalize();
        const radius = planet.mesh.geometry?.parameters?.radius || 10;
        flyState.target = planetPos.clone().add(dir.multiplyScalar(radius * 4 + 30));
        flyState.lookTarget.copy(planetPos);
        flyState.startPos.copy(camera.position);
        flyState.startLook.copy(controls.target);
        flyState.progress = 0;
        controls.enabled = false;
        followPlanet = null;
        infoPanel.style.display = 'none';
    }

    // 设置视角预设
    function flyToView(pos, lookAt) {
        flyState.startPos.copy(camera.position);
        flyState.startLook.copy(controls.target);
        flyState.target = pos.clone();
        flyState.lookTarget.copy(lookAt);
        flyState.progress = 0;
        controls.enabled = false;
    }

    // 点击行星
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
                infoPanel.innerHTML = `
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
                infoPanel.style.display = 'block';
                document.getElementById('flyBtn').addEventListener('click', () => flyToPlanet(planet));
                document.getElementById('followBtn').addEventListener('click', () => {
                    if (followPlanet === planet) {
                        followPlanet = null;
                    } else {
                        followPlanet = planet;
                        const pp = new THREE.Vector3();
                        planet.mesh.getWorldPosition(pp);
                        followOffset.copy(camera.position).sub(pp);
                    }
                    renderer.domElement.dispatchEvent(new MouseEvent('click', { clientX: 0, clientY: 0 }));
                });
            }
        } else {
            infoPanel.style.display = 'none';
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

    // 悬停高亮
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

    // 每帧更新（飞行动画、跟随、高亮环）
    function update() {
        // 跟随模式
        if (followPlanet && !flyState.target) {
            const planetPos = new THREE.Vector3();
            followPlanet.mesh.getWorldPosition(planetPos);
            const targetCamPos = planetPos.clone().add(followOffset);
            camera.position.lerp(targetCamPos, 0.05);
            controls.target.lerp(planetPos, 0.05);
        }

        // 飞行动画
        if (flyState.target) {
            flyState.progress += 0.02;
            if (flyState.progress >= 1) {
                flyState.progress = 1;
                flyState.target = null;
                controls.enabled = true;
            }
            const ease = 1 - Math.pow(1 - flyState.progress, 3);
            camera.position.lerpVectors(flyState.startPos, flyState.target, ease);
            controls.target.lerpVectors(flyState.startLook, flyState.lookTarget, ease);
        }

        // 高亮环跟随
        if (hoveredPlanet && highlightRing.visible) {
            const worldPos = new THREE.Vector3();
            hoveredPlanet.mesh.getWorldPosition(worldPos);
            highlightRing.position.copy(worldPos);
        }
    }

    function cancelFollow() { followPlanet = null; }

    return { flyToPlanet, flyToView, update, cancelFollow, flyState };
}

// 创建高亮环
function createHighlightRing(scene) {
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

    const ring = new THREE.Sprite(new THREE.SpriteMaterial({
        map: new THREE.CanvasTexture(canvas),
        transparent: true,
        opacity: 0.8,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
    }));
    ring.visible = false;
    scene.add(ring);
    return ring;
}
