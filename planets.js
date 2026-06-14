/**
 * 太阳系 3D 模拟器 - 天体创建模块
 * Copyright © 2026 All Rights Reserved.
 * 未经授权禁止商用、转载或衍生发布。仅供个人学习参考。
 */
import * as THREE from 'three';

let texLoader;

// 初始化纹理加载器（支持外部传入 loadingManager）
export function initTextureLoader(manager) {
    texLoader = new THREE.TextureLoader(manager);
}

// 行星数据：[名称, 纹理文件, 大小, 轨道半径, 公转速度, 自转速度, 自转轴倾斜(度), 信息]
const planetData = [
    ['水星', 'mercury.jpg', 5,   70,  0.018, 0.008, 0.034,
        { diameter: '4,879 km', period: '88天', distance: '5790万km', temp: '167°C' }],
    ['金星', 'venus.jpg',   7.5, 105, 0.008, 0.003, 177.4,
        { diameter: '12,104 km', period: '225天', distance: '1.082亿km', temp: '464°C' }],
    ['地球', 'earth.jpg',   8,   145, 0.005, 0.012, 23.4,
        { diameter: '12,756 km', period: '365天', distance: '1.496亿km', temp: '15°C' }],
    ['火星', 'mars.jpg',    6,   195, 0.004, 0.01,  25.2,
        { diameter: '6,792 km', period: '687天', distance: '2.279亿km', temp: '-65°C' }],
    ['木星', 'jupiter.jpg', 22,  290, 0.002, 0.02,  3.1,
        { diameter: '142,984 km', period: '12年', distance: '7.786亿km', temp: '-110°C' }],
    ['土星', 'saturn.jpg',  18,  400, 0.0015, 0.018, 26.7,
        { diameter: '120,536 km', period: '29年', distance: '14.335亿km', temp: '-140°C' }],
    ['天王星', 'uranus.jpg', 12, 510, 0.001, 0.015, 97.8,
        { diameter: '51,118 km', period: '84年', distance: '28.725亿km', temp: '-195°C' }],
    ['海王星', 'neptune.jpg', 11, 620, 0.0008, 0.015, 28.3,
        { diameter: '49,528 km', period: '165年', distance: '45.044亿km', temp: '-200°C' }],
];

// 行星信息HTML模板
function createInfoHTML(name, info) {
    return `
        <div style="font:bold 22px Microsoft YaHei;color:#ffcc00;margin-bottom:10px;">${name}</div>
        <div style="margin:6px 0;"><span style="color:rgba(255,255,255,0.5);">直径：</span>${info.diameter}</div>
        <div style="margin:6px 0;"><span style="color:rgba(255,255,255,0.5);">公转周期：</span>${info.period}</div>
        <div style="margin:6px 0;"><span style="color:rgba(255,255,255,0.5);">距太阳：</span>${info.distance}</div>
        <div style="margin:6px 0;"><span style="color:rgba(255,255,255,0.5);">表面温度：</span>${info.temp}</div>
    `;
}

// 圆形渐变纹理
function createGlowTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 256; canvas.height = 256;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.2, 'rgba(255,200,100,0.8)');
    grad.addColorStop(0.5, 'rgba(255,120,0,0.3)');
    grad.addColorStop(1, 'rgba(255,50,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(canvas);
}

// 创建太阳（动态火焰 shader）
export function createSun() {
    const group = new THREE.Group();
    const texture = texLoader.load('./images/sun.jpg');
    texture.colorSpace = THREE.SRGBColorSpace;

    const sunMat = new THREE.ShaderMaterial({
        uniforms: {
            uTime: { value: 0 },
            uTexture: { value: texture },
        },
        vertexShader: `
            varying vec2 vUv;
            varying vec3 vNormal;
            void main() {
                vUv = uv;
                vNormal = normalize(normalMatrix * normal);
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
        `,
        fragmentShader: `
            uniform float uTime;
            uniform sampler2D uTexture;
            varying vec2 vUv;
            varying vec3 vNormal;

            // 简单噪声
            float hash(vec2 p) {
                return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
            }
            float noise(vec2 p) {
                vec2 i = floor(p);
                vec2 f = fract(p);
                f = f * f * (3.0 - 2.0 * f);
                float a = hash(i);
                float b = hash(i + vec2(1.0, 0.0));
                float c = hash(i + vec2(0.0, 1.0));
                float d = hash(i + vec2(1.0, 1.0));
                return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
            }
            float fbm(vec2 p) {
                float v = 0.0;
                float a = 0.5;
                for (int i = 0; i < 4; i++) {
                    v += a * noise(p);
                    p *= 2.0;
                    a *= 0.5;
                }
                return v;
            }

            void main() {
                vec2 uv = vUv;
                // 动态扭曲 UV
                float distortion = fbm(uv * 6.0 + uTime * 0.3) * 0.08;
                vec2 distUv = uv + distortion;

                vec4 texColor = texture2D(uTexture, distUv);

                // 动态火焰颜色叠加
                float fire = fbm(uv * 4.0 - uTime * 0.5);
                vec3 fireColor = mix(
                    vec3(1.0, 0.6, 0.1),  // 橙色
                    vec3(1.0, 1.0, 0.4),   // 亮黄色
                    fire
                );

                // 边缘暗化（模拟立体感）
                float fresnel = pow(1.0 - abs(dot(vNormal, vec3(0.0, 0.0, 1.0))), 1.5);
                vec3 edgeDark = mix(vec3(1.0, 0.3, 0.0), vec3(0.8, 0.1, 0.0), fresnel);

                vec3 finalColor = mix(texColor.rgb * fireColor * 1.3, edgeDark, fresnel * 0.4);
                gl_FragColor = vec4(finalColor, 1.0);
            }
        `,
    });

    const sun = new THREE.Mesh(
        new THREE.SphereGeometry(35, 64, 64),
        sunMat
    );
    group.add(sun);
    group.userData.sunMesh = sun; // 暴露mesh引用，用于更新shader

    const glowTex = createGlowTexture();
    [{ o: 0.6, s: 85 }, { o: 0.3, s: 130 }, { o: 0.12, s: 190 }].forEach(({ o, s }) => {
        const glow = new THREE.Sprite(new THREE.SpriteMaterial({
            map: glowTex, transparent: true, opacity: o, blending: THREE.AdditiveBlending,
        }));
        glow.scale.set(s, s, 1);
        group.add(glow);
    });
    return group;
}

// 创建星空（带闪烁效果 + 银河带）
export function createStarfield(count = 7000) {
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count); // 闪烁相位

    for (let i = 0; i < count; i++) {
        let r, theta, phi;
        // 前30%的星集中在银河带（赤道面附近）
        if (i < count * 0.3) {
            r = 800 + Math.random() * 600;
            theta = Math.random() * Math.PI * 2;
            // 银河带：phi 集中在 PI/2 附近（赤道面）
            phi = Math.PI / 2 + (Math.random() - 0.5) * 0.6;
        } else {
            r = 900 + Math.random() * 700;
            theta = Math.random() * Math.PI * 2;
            phi = Math.acos(2 * Math.random() - 1);
        }
        positions[i*3]   = r * Math.sin(phi) * Math.cos(theta);
        positions[i*3+1] = r * Math.sin(phi) * Math.sin(theta);
        positions[i*3+2] = r * Math.cos(phi);
        const c = Math.random();
        if (c < 0.6) { colors[i*3]=1; colors[i*3+1]=1; colors[i*3+2]=1; }
        else if (c < 0.8) { colors[i*3]=0.7; colors[i*3+1]=0.85; colors[i*3+2]=1; }
        else { colors[i*3]=1; colors[i*3+1]=0.92; colors[i*3+2]=0.7; }
        sizes[i] = 1.0 + Math.random() * 1.5;
        phases[i] = Math.random() * Math.PI * 2; // 随机相位
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
    geometry.setAttribute('phase', new THREE.BufferAttribute(phases, 1));

    const starMat = new THREE.ShaderMaterial({
        uniforms: {
            uTime: { value: 0 },
            uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
        },
        vertexShader: `
            attribute float size;
            attribute float phase;
            attribute vec3 color;
            varying vec3 vColor;
            varying float vTwinkle;
            uniform float uTime;
            uniform float uPixelRatio;
            void main() {
                vColor = color;
                // 闪烁效果：多个频率叠加
                float twinkle = sin(uTime * 2.0 + phase) * 0.3
                              + sin(uTime * 3.7 + phase * 1.5) * 0.2
                              + sin(uTime * 5.3 + phase * 0.7) * 0.1;
                vTwinkle = 0.7 + twinkle;
                vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
                gl_PointSize = size * uPixelRatio * (200.0 / -mvPosition.z) * vTwinkle;
                gl_Position = projectionMatrix * mvPosition;
            }
        `,
        fragmentShader: `
            varying vec3 vColor;
            varying float vTwinkle;
            void main() {
                float d = length(gl_PointCoord - 0.5);
                if (d > 0.5) discard;
                float alpha = smoothstep(0.5, 0.1, d) * vTwinkle;
                gl_FragColor = vec4(vColor, alpha);
            }
        `,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
    });

    const stars = new THREE.Points(geometry, starMat);
    stars.userData.updateTime = (t) => { starMat.uniforms.uTime.value = t; };
    return stars;
}

// 创建星云背景
export function createNebula() {
    const group = new THREE.Group();
    // 星云：更柔和、更大范围
    const nebulaColors = [
        { color: 0xaa2200, pos: [200, -200, -600], scale: 300 },   // 红色（原有）
        { color: 0x220066, pos: [-400, 100, -450], scale: 200 },   // 深紫色（微弱）
        { color: 0x003366, pos: [500, 150, 400], scale: 180 },     // 深蓝色（微弱）
    ];
    for (const { color, pos, scale } of nebulaColors) {
        const spriteMat = new THREE.SpriteMaterial({
            color, transparent: true, opacity: 0.05, blending: THREE.AdditiveBlending,
        });
        const sprite = new THREE.Sprite(spriteMat);
        sprite.position.set(...pos);
        sprite.scale.set(scale, scale * 0.6, 1);
        group.add(sprite);
    }
    return group;
}

// 创建宇宙尘埃（稀薄的弥漫粒子）
export function createCosmicDust(count = 3000) {
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
        const r = 200 + Math.random() * 1200;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        positions[i*3]   = r * Math.sin(phi) * Math.cos(theta);
        positions[i*3+1] = r * Math.sin(phi) * Math.sin(theta);
        positions[i*3+2] = r * Math.cos(phi);
        // 尘埃颜色：微弱的暖色调
        const c = 0.1 + Math.random() * 0.15;
        colors[i*3] = c * (1 + Math.random() * 0.3);
        colors[i*3+1] = c * (0.8 + Math.random() * 0.2);
        colors[i*3+2] = c * (0.6 + Math.random() * 0.2);
    }
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return new THREE.Points(geometry, new THREE.PointsMaterial({
        size: 0.8, vertexColors: true, transparent: true, opacity: 0.3,
        blending: THREE.AdditiveBlending, depthWrite: false,
    }));
}

// 创建遥远星系（背景中的小螺旋/椭圆）
export function createDistantGalaxies() {
    const group = new THREE.Group();

    // 生成几个遥远星系纹理
    function createGalaxyTexture(hue) {
        const canvas = document.createElement('canvas');
        canvas.width = 128; canvas.height = 128;
        const ctx = canvas.getContext('2d');
        const cx = 64, cy = 64;

        // 椭圆星系形状
        const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, 64);
        grad.addColorStop(0, `hsla(${hue}, 60%, 80%, 0.9)`);
        grad.addColorStop(0.2, `hsla(${hue}, 50%, 60%, 0.6)`);
        grad.addColorStop(0.5, `hsla(${hue}, 40%, 40%, 0.2)`);
        grad.addColorStop(1, `hsla(${hue}, 30%, 20%, 0)`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 128, 128);

        // 旋臂纹理（可选）
        ctx.strokeStyle = `hsla(${hue}, 50%, 70%, 0.15)`;
        ctx.lineWidth = 2;
        for (let arm = 0; arm < 2; arm++) {
            ctx.beginPath();
            for (let t = 0; t < Math.PI * 3; t += 0.1) {
                const r = t * 6;
                const angle = t + arm * Math.PI;
                const x = cx + Math.cos(angle) * r;
                const y = cy + Math.sin(angle) * r * 0.4; // 倾斜
                if (t === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
            }
            ctx.stroke();
        }

        return new THREE.CanvasTexture(canvas);
    }

    // 随机生成50个遥远星系
    for (let i = 0; i < 50; i++) {
        const hue = Math.random() * 360;
        const tex = createGalaxyTexture(hue);
        const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
            map: tex, transparent: true, opacity: 0.2 + Math.random() * 0.3,
            blending: THREE.AdditiveBlending, depthWrite: false,
        }));
        // 球形散布在远处
        const r = 700 + Math.random() * 500;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        sprite.position.set(
            r * Math.sin(phi) * Math.cos(theta),
            r * Math.sin(phi) * Math.sin(theta),
            r * Math.cos(phi)
        );
        const s = 8 + Math.random() * 35;
        sprite.scale.set(s, s * (0.4 + Math.random() * 0.3), 1);
        group.add(sprite);
    }

    return group;
}

// 创建小行星带
export function createAsteroidBelt(count = 2000) {
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
        const r = 225 + Math.random() * 55;
        const theta = Math.random() * Math.PI * 2;
        positions[i*3] = Math.cos(theta) * r;
        positions[i*3+1] = (Math.random()-0.5) * 5;
        positions[i*3+2] = Math.sin(theta) * r;
        const c = 0.3 + Math.random() * 0.4;
        colors[i*3]=c; colors[i*3+1]=c*0.88; colors[i*3+2]=c*0.75;
    }
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return new THREE.Points(geometry, new THREE.PointsMaterial({ size: 0.6, vertexColors: true }));
}

// 创建陨石区域（密集的岩石群）
export function createMeteoriteField(count = 300) {
    const group = new THREE.Group();

    // 共享几何体（不规则多面体模拟陨石）
    const baseGeos = [
        new THREE.IcosahedronGeometry(1, 0),
        new THREE.DodecahedronGeometry(0.8, 0),
        new THREE.OctahedronGeometry(0.9, 0),
        new THREE.TetrahedronGeometry(0.7, 0),
    ];

    const rockMat = new THREE.MeshStandardMaterial({
        color: 0x665544,
        roughness: 0.95,
        metalness: 0.1,
        flatShading: true,
    });
    const darkRockMat = new THREE.MeshStandardMaterial({
        color: 0x443322,
        roughness: 0.9,
        metalness: 0.15,
        flatShading: true,
    });

    // 陨石区域中心位置（在太阳系边缘某处）
    const centerX = 550, centerY = -80, centerZ = -350;
    const spread = 120; // 区域半径

    for (let i = 0; i < count; i++) {
        // 随机选一个基础几何体
        const geo = baseGeos[Math.floor(Math.random() * baseGeos.length)];
        // 随机缩放（大小不一）
        const s = 0.3 + Math.random() * 2.5;
        // 随机拉伸（不规则形状）
        const sx = s * (0.6 + Math.random() * 0.8);
        const sy = s * (0.5 + Math.random() * 0.7);
        const sz = s * (0.6 + Math.random() * 0.9);

        const mat = Math.random() > 0.4 ? rockMat : darkRockMat;
        const rock = new THREE.Mesh(geo, mat);

        // 球形散布
        const r = Math.random() * spread;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        rock.position.set(
            centerX + r * Math.sin(phi) * Math.cos(theta),
            centerY + r * Math.sin(phi) * Math.sin(theta) * 0.4, // 扁平一些
            centerZ + r * Math.cos(phi)
        );

        rock.scale.set(sx, sy, sz);
        rock.rotation.set(
            Math.random() * Math.PI,
            Math.random() * Math.PI,
            Math.random() * Math.PI
        );

        group.add(rock);
    }

    // 添加一些微弱的粒子尘埃
    const dustCount = 500;
    const dustGeo = new THREE.BufferGeometry();
    const dustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
        const r = Math.random() * spread * 1.2;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        dustPos[i*3]   = centerX + r * Math.sin(phi) * Math.cos(theta);
        dustPos[i*3+1] = centerY + r * Math.sin(phi) * Math.sin(theta) * 0.4;
        dustPos[i*3+2] = centerZ + r * Math.cos(phi);
    }
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({
        size: 0.4, color: 0x887766, transparent: true, opacity: 0.3,
    }));
    group.add(dust);

    return group;
}

// 创建轨道线
export function createOrbitLine(radius) {
    const points = [];
    for (let i = 0; i <= 128; i++) {
        const a = (i / 128) * Math.PI * 2;
        points.push(new THREE.Vector3(Math.cos(a)*radius, 0, Math.sin(a)*radius));
    }
    return new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(points),
        new THREE.LineBasicMaterial({ color: 0x223344, transparent: true, opacity: 0.02 })
    );
}

// 创建土星光环
export function createSaturnRing() {
    const group = new THREE.Group();

    // 生成土星环纹理（模拟真实的环缝和密度变化）
    const canvas = document.createElement('canvas');
    canvas.width = 1024; canvas.height = 64;
    const ctx = canvas.getContext('2d');

    // 环的径向映射：从内到外
    for (let x = 0; x < 1024; x++) {
        const t = x / 1024; // 0~1，从内到外
        // 基础颜色（金棕色）
        let r = 180 + Math.sin(t * 20) * 30;
        let g = 140 + Math.sin(t * 15) * 25;
        let b = 80 + Math.sin(t * 10) * 15;

        // 环缝（暗带）- 模拟卡西尼缝等
        let alpha = 0.7;
        // 外环稀疏
        if (t > 0.85) alpha *= 0.4;
        // 卡西尼缝（主要暗缝）
        if (t > 0.35 && t < 0.42) alpha *= 0.1;
        // 次要缝
        if (t > 0.55 && t < 0.58) alpha *= 0.3;
        if (t > 0.7 && t < 0.72) alpha *= 0.5;
        // 密度波纹
        alpha *= 0.8 + Math.sin(t * 80) * 0.2;

        // 内环更亮
        if (t < 0.3) {
            r = Math.min(255, r + 30);
            g = Math.min(255, g + 20);
            alpha *= 0.9;
        }

        ctx.fillStyle = `rgba(${Math.floor(r)},${Math.floor(g)},${Math.floor(b)},${alpha})`;
        ctx.fillRect(x, 0, 1, 64);
    }

    const ringTexture = new THREE.CanvasTexture(canvas);
    ringTexture.wrapS = THREE.RepeatWrapping;

    const ring = new THREE.Mesh(
        new THREE.RingGeometry(20, 34, 128),
        new THREE.MeshBasicMaterial({
            map: ringTexture,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.85,
        })
    );
    ring.rotation.x = -Math.PI / 2;
    group.add(ring);

    return group;
}

// 创建月球
export function createMoon() {
    const moonGroup = new THREE.Group();
    const moonMesh = new THREE.Mesh(
        new THREE.SphereGeometry(2, 32, 32),
        new THREE.MeshStandardMaterial({ color: 0xaaaaaa, roughness: 0.9 })
    );
    moonMesh.position.x = 14;
    moonGroup.add(moonMesh);

    // 月球上的小房子
    const house = new THREE.Group();
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xccccdd, roughness: 0.7 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x884422, roughness: 0.8 });
    const windowMat = new THREE.MeshBasicMaterial({ color: 0xffffaa });

    // 墙壁
    const walls = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.8, 1.0), wallMat);
    house.add(walls);

    // 屋顶（三棱柱）
    const roofGeo = new THREE.ConeGeometry(0.9, 0.6, 4);
    const roof = new THREE.Mesh(roofGeo, roofMat);
    roof.position.y = 0.7;
    roof.rotation.y = Math.PI / 4;
    house.add(roof);

    // 门
    const doorMat = new THREE.MeshStandardMaterial({ color: 0x553311 });
    const door = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 0.45), doorMat);
    door.position.set(0, -0.15, 0.51);
    house.add(door);

    // 窗户（发光）
    for (const side of [-1, 1]) {
        const window1 = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.2), windowMat);
        window1.position.set(side * 0.35, 0.1, 0.51);
        house.add(window1);
    }

    // 旗杆（放在旗子左边界）
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 6, 6), new THREE.MeshStandardMaterial({ color: 0x888888 }));
    pole.position.set(1.5, 3.5, 0);
    house.add(pole);

    // 中国国旗（用 canvas 绘制）
    const flagCanvas = document.createElement('canvas');
    flagCanvas.width = 480; flagCanvas.height = 320;
    const fctx = flagCanvas.getContext('2d');
    // 红色背景
    fctx.fillStyle = '#de2910';
    fctx.fillRect(0, 0, 480, 320);

    // 画五角星函数
    function drawStar(cx, cy, r, rot) {
        fctx.save();
        fctx.translate(cx, cy);
        fctx.rotate(rot);
        fctx.beginPath();
        for (let i = 0; i < 5; i++) {
            const a = (i * 4 * Math.PI / 5) - Math.PI / 2;
            const x = Math.cos(a) * r;
            const y = Math.sin(a) * r;
            if (i === 0) fctx.moveTo(x, y); else fctx.lineTo(x, y);
        }
        fctx.closePath();
        fctx.fillStyle = '#ffde00';
        fctx.fill();
        fctx.restore();
    }

    // 大星
    drawStar(96, 96, 48, -Math.PI / 5);
    // 四颗小星，朝向大星
    drawStar(176, 48, 16, Math.PI / 2 - Math.atan2(48, 80));
    drawStar(208, 96, 16, Math.PI / 2 - Math.atan2(0, 112));
    drawStar(192, 160, 16, Math.PI / 2 - Math.atan2(-64, 96));
    drawStar(144, 192, 16, Math.PI / 2 - Math.atan2(-96, 48));

    const flagTexture = new THREE.CanvasTexture(flagCanvas);
    const flag = new THREE.Mesh(
        new THREE.PlaneGeometry(3, 2),
        new THREE.MeshBasicMaterial({ map: flagTexture, side: THREE.DoubleSide })
    );
    flag.position.set(3, 5.5, 0);
    house.add(flag);

    house.position.set(14, 1.6, 0.3);
    house.scale.set(1.2, 1.2, 1.2);
    moonGroup.add(house);

    return { group: moonGroup, mesh: moonMesh };
}

// 创建彗星
export function createComet() {
    const group = new THREE.Group();
    const head = new THREE.Mesh(
        new THREE.SphereGeometry(1.5, 16, 16),
        new THREE.MeshBasicMaterial({ color: 0xaaddff })
    );
    group.add(head);

    const tailTex = createGlowTexture();
    for (let i = 0; i < 5; i++) {
        const tail = new THREE.Sprite(new THREE.SpriteMaterial({
            map: tailTex, color: 0x88ccff, transparent: true,
            opacity: 0.3 - i * 0.05, blending: THREE.AdditiveBlending,
        }));
        tail.scale.set(15 + i * 10, 3 + i, 1);
        tail.position.x = -(8 + i * 6);
        group.add(tail);
    }
    return group;
}

// 创建黑洞
export function createBlackHole() {
    const group = new THREE.Group();

    // 事件视界（纯黑球体，带边缘微弱光线弯曲暗示）
    const eventHorizon = new THREE.Mesh(
        new THREE.SphereGeometry(12, 64, 64),
        new THREE.ShaderMaterial({
            uniforms: { uTime: { value: 0 } },
            vertexShader: `
                varying vec3 vNormal;
                varying vec3 vWorldPos;
                void main() {
                    vNormal = normalize(normalMatrix * normal);
                    vWorldPos = (modelMatrix * vec4(position, 1.0)).xyz;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                }
            `,
            fragmentShader: `
                varying vec3 vNormal;
                varying vec3 vWorldPos;
                uniform float uTime;
                void main() {
                    // 边缘微弱橙红色光（光线被弯曲到视界边缘）
                    float rim = pow(1.0 - abs(dot(vNormal, vec3(0.0, 0.0, 1.0))), 3.0);
                    vec3 rimColor = vec3(1.0, 0.3, 0.05) * rim * 0.4;
                    // 内部完全黑
                    gl_FragColor = vec4(rimColor, 1.0);
                }
            `,
        })
    );
    group.add(eventHorizon);

    // 光子球（Einstein ring - 极亮的细环）
    const photonSphere = new THREE.Mesh(
        new THREE.TorusGeometry(14, 0.3, 16, 128),
        new THREE.ShaderMaterial({
            uniforms: { uTime: { value: 0 } },
            vertexShader: `
                varying vec2 vUv;
                void main() {
                    vUv = uv;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                }
            `,
            fragmentShader: `
                varying vec2 vUv;
                uniform float uTime;
                void main() {
                    float brightness = 0.8 + sin(vUv.x * 60.0 + uTime * 2.0) * 0.2;
                    vec3 color = mix(vec3(1.0, 0.6, 0.2), vec3(1.0, 1.0, 0.8), brightness);
                    gl_FragColor = vec4(color * brightness, 0.9);
                }
            `,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            side: THREE.DoubleSide,
        })
    );
    photonSphere.rotation.x = -Math.PI / 2;
    group.add(photonSphere);

    // 吸积盘（动态 shader，带多普勒效应和湍流）- 薄盘
    const diskGroup = new THREE.Group();
    const accretionDisk = new THREE.Mesh(
        new THREE.RingGeometry(14, 32, 128, 8),
        new THREE.ShaderMaterial({
            uniforms: { uTime: { value: 0 } },
            vertexShader: `
                varying vec2 vUv;
                varying vec3 vPos;
                void main() {
                    vUv = uv;
                    vPos = position;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                }
            `,
            fragmentShader: `
                varying vec2 vUv;
                varying vec3 vPos;
                uniform float uTime;

                // 噪声函数
                float hash(vec2 p) {
                    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
                }
                float noise(vec2 p) {
                    vec2 i = floor(p);
                    vec2 f = fract(p);
                    f = f * f * (3.0 - 2.0 * f);
                    float a = hash(i);
                    float b = hash(i + vec2(1.0, 0.0));
                    float c = hash(i + vec2(0.0, 1.0));
                    float d = hash(i + vec2(1.0, 1.0));
                    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
                }

                void main() {
                    float r = length(vPos.xz);
                    float angle = atan(vPos.z, vPos.x);
                    float t = (r - 14.0) / 18.0; // 0~1 从内到外

                    // 多普勒效应：靠近黑洞的一侧更亮（蓝色偏移），远离的一侧更暗（红色偏移）
                    float doppler = 0.5 + 0.5 * cos(angle + uTime * 0.5);

                    // 湍流
                    float turb = noise(vec2(angle * 8.0 + uTime * 0.3, r * 0.5 - uTime * 0.8));
                    turb += noise(vec2(angle * 16.0 - uTime * 0.2, r * 1.0 + uTime * 0.5)) * 0.5;
                    turb = turb / 1.5;

                    // 温度梯度（内热外冷）
                    float temp = 1.0 - t;
                    vec3 hotColor = vec3(0.9, 0.95, 1.0);  // 内部：蓝白色
                    vec3 warmColor = vec3(1.0, 0.7, 0.2);  // 中间：橙色
                    vec3 coolColor = vec3(0.8, 0.2, 0.05); // 外部：暗红色
                    vec3 baseColor;
                    if (temp > 0.6) {
                        baseColor = mix(warmColor, hotColor, (temp - 0.6) / 0.4);
                    } else {
                        baseColor = mix(coolColor, warmColor, temp / 0.6);
                    }

                    // 亮度
                    float brightness = (0.5 + turb * 0.5) * (0.6 + doppler * 0.4);
                    // 内边缘更亮
                    brightness *= 0.3 + temp * 0.7;
                    // 外边缘渐隐
                    if (t > 0.85) brightness *= (1.0 - t) / 0.15;

                    // 卡西尼缝类似的暗缝
                    if (t > 0.3 && t < 0.35) brightness *= 0.3;
                    if (t > 0.6 && t < 0.63) brightness *= 0.5;

                    gl_FragColor = vec4(baseColor * brightness, brightness * 0.9);
                }
            `,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            side: THREE.DoubleSide,
        })
    );
    accretionDisk.rotation.x = -Math.PI / 2;
    diskGroup.add(accretionDisk);
    group.add(diskGroup);

    // 相对论性喷流（上下两束）
    function createJet(direction) {
        const jetGeo = new THREE.CylinderGeometry(0.3, 2, 50, 16, 1, true);
        const jetMat = new THREE.ShaderMaterial({
            uniforms: { uTime: { value: 0 } },
            vertexShader: `
                varying vec2 vUv;
                varying float vY;
                void main() {
                    vUv = uv;
                    vY = position.y;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                }
            `,
            fragmentShader: `
                varying vec2 vUv;
                varying float vY;
                uniform float uTime;
                void main() {
                    float t = abs(vY) / 30.0; // 0~1 从中心到顶端
                    // 喷流亮度：中心最亮，边缘渐弱
                    float core = exp(-t * 3.0);
                    // 湍流条纹
                    float stripes = sin(vUv.x * 20.0 + t * 30.0 - uTime * 3.0) * 0.3 + 0.7;
                    float brightness = core * stripes;
                    // 颜色：中心蓝白色，边缘偏蓝
                    vec3 color = mix(vec3(0.5, 0.7, 1.0), vec3(0.8, 0.9, 1.0), core);
                    gl_FragColor = vec4(color * brightness, brightness * 0.6);
                }
            `,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            side: THREE.DoubleSide,
        });
        const jet = new THREE.Mesh(jetGeo, jetMat);
        jet.position.y = direction * 30;
        return { mesh: jet, mat: jetMat };
    }

    const jetTop = createJet(1);
    const jetBottom = createJet(-1);
    group.add(jetTop.mesh);
    group.add(jetBottom.mesh);

    // 外层光晕（多层）
    const glowTex = createGlowTexture();
    [
        { size: 70, opacity: 0.06, color: 0xff4400 },
        { size: 50, opacity: 0.1, color: 0xff6600 },
        { size: 35, opacity: 0.12, color: 0xff8800 },
    ].forEach(({ size, opacity, color }) => {
        const glow = new THREE.Sprite(new THREE.SpriteMaterial({
            map: glowTex, color, transparent: true, opacity,
            blending: THREE.AdditiveBlending,
        }));
        glow.scale.set(size, size, 1);
        group.add(glow);
    });

    // 事件视界边缘的引力透镜光晕
    const lensGlow = new THREE.Sprite(new THREE.SpriteMaterial({
        map: glowTex, color: 0xffaa44, transparent: true, opacity: 0.2,
        blending: THREE.AdditiveBlending,
    }));
    lensGlow.scale.set(30, 30, 1);
    group.add(lensGlow);

    // 更新函数
    group.userData.update = (t) => {
        eventHorizon.material.uniforms.uTime.value = t;
        photonSphere.material.uniforms.uTime.value = t;
        accretionDisk.material.uniforms.uTime.value = t;
        jetTop.mat.uniforms.uTime.value = t;
        jetBottom.mat.uniforms.uTime.value = t;
    };

    return { group, diskGroup };
}

// 创建空间站
export function createSpaceStation() {
    const group = new THREE.Group();
    const metalMat = new THREE.MeshStandardMaterial({ color: 0xaaaaaa, metalness: 0.9, roughness: 0.2 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x333333, metalness: 0.5, roughness: 0.5 });

    // 主舱（圆柱）
    const core = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 6, 16), metalMat);
    core.rotation.z = Math.PI / 2;
    group.add(core);

    // 两侧太阳能板
    for (const side of [-1, 1]) {
        const panel = new THREE.Mesh(new THREE.BoxGeometry(0.1, 8, 3), darkMat);
        panel.position.set(0, side * 5.5, 0);
        group.add(panel);
        // 支架
        const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 3, 8), metalMat);
        strut.position.set(0, side * 3, 0);
        group.add(strut);
    }

    // 对接舱
    const dock = new THREE.Mesh(new THREE.SphereGeometry(0.8, 16, 16), metalMat);
    dock.position.x = 3.5;
    group.add(dock);

    // 宇航员
    function createAstronaut() {
        const astronaut = new THREE.Group();
        const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 });
        const visorMat = new THREE.MeshStandardMaterial({ color: 0x3388ff, metalness: 0.8, roughness: 0.1 });

        // 身体（白色宇航服）
        const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.25, 0.5, 8, 16), whiteMat);
        body.position.y = 0.5;
        astronaut.add(body);

        // 头盔
        const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.25, 16, 16), whiteMat);
        helmet.position.y = 1.05;
        astronaut.add(helmet);

        // 面罩（蓝色反光）
        const visor = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 16, 0, Math.PI * 2, 0, Math.PI / 2), visorMat);
        visor.position.set(0, 1.05, 0.12);
        visor.rotation.x = -0.3;
        astronaut.add(visor);

        // 双臂
        for (const side of [-1, 1]) {
            const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.4, 4, 8), whiteMat);
            arm.position.set(side * 0.35, 0.55, 0);
            arm.rotation.z = side * 0.5;
            astronaut.add(arm);
        }

        // 双腿
        for (const side of [-1, 1]) {
            const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.35, 4, 8), whiteMat);
            leg.position.set(side * 0.12, 0.0, 0);
            astronaut.add(leg);
        }

        // 背包（生命维持系统）
        const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.3, 0.15), darkMat);
        backpack.position.set(0, 0.6, -0.25);
        astronaut.add(backpack);

        return astronaut;
    }

    // 两个宇航员在空间站两侧
    const astro1 = createAstronaut();
    astro1.position.set(-1, -2.5, 1.5);
    astro1.rotation.x = 0.3;
    group.add(astro1);

    const astro2 = createAstronaut();
    astro2.position.set(1.5, -2.5, -1);
    astro2.rotation.x = -0.2;
    astro2.rotation.y = Math.PI;
    group.add(astro2);

    group.scale.set(1.5, 1.5, 1.5);
    return group;
}

// 创建赛尔号飞船（圆润大眼造型）
export function createSpaceship() {
    const group = new THREE.Group();

    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xe8e8f0, metalness: 0.5, roughness: 0.25 });
    const blueMat = new THREE.MeshStandardMaterial({ color: 0x3355aa, metalness: 0.6, roughness: 0.2 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x2a2a3a, metalness: 0.7, roughness: 0.3 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffcc00 });

    // === 前端大球（标志性的大眼睛） ===
    const headSphere = new THREE.Mesh(new THREE.SphereGeometry(4, 64, 64), whiteMat);
    headSphere.position.x = 3;
    group.add(headSphere);

    // 大眼球（黄色发光）
    const eye = new THREE.Mesh(new THREE.SphereGeometry(2.2, 32, 32), eyeMat);
    eye.position.x = 6.2;
    group.add(eye);

    // 眼眶环
    const eyeRim = new THREE.Mesh(
        new THREE.TorusGeometry(2.5, 0.35, 16, 32),
        darkMat
    );
    eyeRim.rotation.y = Math.PI / 2;
    eyeRim.position.x = 6;
    group.add(eyeRim);

    // 眼眶外圈（蓝色装饰环）
    const eyeRing = new THREE.Mesh(
        new THREE.TorusGeometry(2.8, 0.2, 16, 32),
        blueMat
    );
    eyeRing.rotation.y = Math.PI / 2;
    eyeRing.position.x = 5.8;
    group.add(eyeRing);

    // === 后部身体（扁圆柱连接） ===
    const body = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 2.5, 6, 32), whiteMat);
    body.rotation.z = Math.PI / 2;
    body.position.x = -2;
    group.add(body);

    // 身体蓝色条纹
    for (let i = 0; i < 2; i++) {
        const stripe = new THREE.Mesh(
            new THREE.TorusGeometry(3.2 - i * 0.6, 0.12, 8, 32),
            blueMat
        );
        stripe.rotation.y = Math.PI / 2;
        stripe.position.x = -1 - i * 2;
        group.add(stripe);
    }

    // === 两侧机翼（从身体两侧伸出） ===
    for (const side of [-1, 1]) {
        // 翼根
        const root = new THREE.Mesh(new THREE.BoxGeometry(4, 0.4, 1.5), whiteMat);
        root.position.set(-2, 0, side * 4.5);
        group.add(root);

        // 翼面
        const wing = new THREE.Mesh(new THREE.BoxGeometry(3, 0.25, 3), blueMat);
        wing.position.set(-3, 0, side * 6);
        wing.rotation.x = side * 0.1;
        group.add(wing);

        // 翼尖蓝色发光
        const wingTip = new THREE.Mesh(
            new THREE.SphereGeometry(0.4, 16, 16),
            new THREE.MeshBasicMaterial({ color: 0x44aaff })
        );
        wingTip.position.set(-4.5, 0, side * 7);
        group.add(wingTip);
    }

    // === 后部引擎（两个蓝色喷口） ===
    for (const side of [-1, 1]) {
        // 引擎外壳
        const engineOuter = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.2, 2, 16), darkMat);
        engineOuter.rotation.z = Math.PI / 2;
        engineOuter.position.set(-5.5, 0, side * 2);
        group.add(engineOuter);

        // 引擎内环
        const engineRing = new THREE.Mesh(
            new THREE.TorusGeometry(1, 0.15, 8, 16),
            new THREE.MeshBasicMaterial({ color: 0x4488ff })
        );
        engineRing.rotation.y = Math.PI / 2;
        engineRing.position.x = -6.5;
        engineRing.position.z = side * 2;
        group.add(engineRing);

        // 尾焰
        const flameTex = createGlowTexture();
        const flame = new THREE.Sprite(new THREE.SpriteMaterial({
            map: flameTex, color: 0x44aaff, transparent: true, opacity: 0.7,
            blending: THREE.AdditiveBlending,
        }));
        flame.scale.set(6, 3, 1);
        flame.position.set(-7.5, 0, side * 2);
        group.add(flame);
    }

    // === 顶部小天线 ===
    const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.5, 8), darkMat);
    antenna.position.set(-1, 4, 0);
    group.add(antenna);
    const antBall = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), blueMat);
    antBall.position.set(-1, 4.8, 0);
    group.add(antBall);

    group.scale.set(2, 2, 2);
    return group;
}

// 创建行星标签
export function createPlanetLabel(text) {
    const canvas = document.createElement('canvas');
    canvas.width = 256; canvas.height = 64;
    const ctx = canvas.getContext('2d');
    ctx.font = 'bold 38px Microsoft YaHei, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = '#000';
    ctx.shadowBlur = 8;
    ctx.fillStyle = '#fff';
    ctx.fillText(text, 128, 32);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
        map: new THREE.CanvasTexture(canvas), transparent: true, opacity: 0.9,
    }));
    sprite.scale.set(25, 6, 1);
    return sprite;
}

// 创建所有行星
export function createPlanets() {
    const planets = [];
    for (const [name, textureFile, size, orbitRadius, orbitSpeed, rotSpeed, tiltDeg, info] of planetData) {
        const orbitGroup = new THREE.Group();
        const texture = texLoader.load(`./images/${textureFile}`);
        texture.colorSpace = THREE.SRGBColorSpace;
        const mesh = new THREE.Mesh(
            new THREE.SphereGeometry(size, 64, 64),
            new THREE.MeshStandardMaterial({ map: texture, roughness: 0.75, metalness: 0.05 })
        );
        mesh.position.x = orbitRadius;
        mesh.rotation.z = THREE.MathUtils.degToRad(tiltDeg);

        const label = createPlanetLabel(name);
        label.position.y = size + 6;
        mesh.add(label);
        orbitGroup.add(mesh);

        if (name === '土星') mesh.add(createSaturnRing());

        // 金星大气层（浓硫酸云，黄白色）
        if (name === '金星') {
            const venusAtmos = new THREE.Mesh(
                new THREE.SphereGeometry(size * 1.12, 64, 64),
                new THREE.ShaderMaterial({
                    vertexShader: `
                        varying vec3 vNormal;
                        void main() {
                            vNormal = normalize(normalMatrix * normal);
                            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                        }
                    `,
                    fragmentShader: `
                        varying vec3 vNormal;
                        void main() {
                            float intensity = pow(0.6 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 2.0);
                            gl_FragColor = vec4(0.95, 0.85, 0.5, 1.0) * intensity * 0.8;
                        }
                    `,
                    blending: THREE.AdditiveBlending,
                    side: THREE.BackSide,
                    transparent: true,
                })
            );
            mesh.add(venusAtmos);
        }

        // 火星大气层（稀薄，淡红色尘埃）
        if (name === '火星') {
            const marsAtmos = new THREE.Mesh(
                new THREE.SphereGeometry(size * 1.08, 64, 64),
                new THREE.ShaderMaterial({
                    vertexShader: `
                        varying vec3 vNormal;
                        void main() {
                            vNormal = normalize(normalMatrix * normal);
                            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                        }
                    `,
                    fragmentShader: `
                        varying vec3 vNormal;
                        void main() {
                            float intensity = pow(0.65 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 2.0);
                            gl_FragColor = vec4(0.9, 0.4, 0.2, 1.0) * intensity * 0.5;
                        }
                    `,
                    blending: THREE.AdditiveBlending,
                    side: THREE.BackSide,
                    transparent: true,
                })
            );
            mesh.add(marsAtmos);
        }

        // 地球添加月球 + 大气层光晕
        let moon = null;
        if (name === '地球') {
            moon = createMoon();
            mesh.add(moon.group);

            // 大气层光晕
            const atmosGeo = new THREE.SphereGeometry(size * 1.15, 64, 64);
            const atmosMat = new THREE.ShaderMaterial({
                vertexShader: `
                    varying vec3 vNormal;
                    void main() {
                        vNormal = normalize(normalMatrix * normal);
                        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                    }
                `,
                fragmentShader: `
                    varying vec3 vNormal;
                    void main() {
                        float intensity = pow(0.65 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 2.0);
                        gl_FragColor = vec4(0.3, 0.6, 1.0, 1.0) * intensity;
                    }
                `,
                blending: THREE.AdditiveBlending,
                side: THREE.BackSide,
                transparent: true,
            });
            const atmosphere = new THREE.Mesh(atmosGeo, atmosMat);
            mesh.add(atmosphere);
        }

        planets.push({
            mesh, orbitGroup, orbitLine: createOrbitLine(orbitRadius),
            label, name, orbitSpeed, rotSpeed, info, moon,
        });
    }
    return planets;
}
