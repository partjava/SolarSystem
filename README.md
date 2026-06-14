# 太阳系 3D 模拟器

基于 Three.js 的交互式太阳系3D演示项目。

## 效果预览

![太阳系3D效果图](./images/home.png)

---

## ⚠️ 版权声明

**Copyright © 2026 All Rights Reserved.**

本项目为原创作品，版权所有，保留一切权利。

- 🚫 **禁止商用**：不得将本项目用于任何商业目的
- 🚫 **禁止转载**：不得在任何平台转载、发布或再分发本代码
- 🚫 **禁止衍生发布**：不得基于本项目创建并发布衍生作品
- ✅ **仅限学习**：允许查看和学习代码实现方式

任何未经授权的使用、转载或商用行为均构成侵权，版权所有者保留追究法律责任的权利。

详见 [LICENSE](./LICENSE) 文件。

---

## 文件结构

```
last/
├── index.html          # 入口页面（引入 main.js）
├── main.js             # 主入口：组装所有模块，运行动画循环
├── scene.js            # 场景/相机/渲染器/灯光/Bloom后处理/镜头光晕
├── ui.js               # DOM界面：加载进度条/信息面板/行星菜单/小地图/提示文字
├── interaction.js      # 交互系统：点击/悬停高亮/飞行动画/跟随模式
├── controls.js         # 控制面板：GUI参数调节/键盘快捷键
├── planets.js          # 天体创建：太阳/行星/黑洞/飞船/空间站等
├── index.js            # 【备用】所有代码合在一起的原始版本（不拆分）
└── images/             # 行星纹理贴图
    ├── sun.jpg
    ├── earth.jpg
    ├── mars.jpg
    └── ...
```

## 模块依赖关系

```
index.html
  └── main.js（主入口）
        ├── scene.js      → 场景基础设施
        ├── ui.js         → DOM界面元素
        ├── interaction.js → 用户交互逻辑
        ├── controls.js   → GUI控制面板
        └── planets.js    → 天体对象创建
```

## 两个版本说明

| 文件 | 说明 |
|------|------|
| **main.js + 模块文件** | 按功能拆分后的版本，代码结构清晰，推荐使用 |
| **index.js** | 所代码写在一起的原始版本，方便学习和参考 |

- `index.html` 默认引入 `main.js`（拆分版本）
- 如果想用原始版本，把 `index.html` 中的 `main.js` 改成 `index.js` 即可

## 功能列表

### 天体对象
- 太阳（动态火焰shader + 镜头光晕 + 脉冲动画）
- 8大行星（纹理贴图 + 大气层：地球蓝色、金星黄色、火星红色）
- 土星环（程序生成纹理，带环缝）
- 月球（小房子 + 中国国旗 🇨🇳）
- 小行星带（2000粒子）
- 陨石区（300块不规则岩石 + 尘埃）
- 彗星（带尾巴）
- 黑洞（引力透镜 + 吸积盘多普勒效应 + 相对论性喷流）
- 空间站 + 2个宇航员
- 赛尔号飞船

### 宇宙环境
- 9000星星空（闪烁 + 银河带）
- 3层星云
- 宇宙尘埃
- 50个随机遥远星系

### 交互功能
- 点击行星 → 信息面板（直径/公转周期/距太阳距离/表面温度）
- 双击/按钮飞向行星
- 悬停高亮（金色发光环）
- 跟随模式（相机跟随行星移动）
- 左侧行星选择菜单
- 键盘快捷键：空格暂停、R重置、F取消跟随、1-8跳转行星

### GUI 控制面板（右上角）
- 公转速度（滑块 + 暂停）
- 时间旅行（手动控制时间偏移）
- 灯光（太阳光/环境光强度）
- 泛光效果（Bloom强度/半径/阈值）
- 显示选项（轨道线/拖尾/标签显隐）
- 相机预设（俯视/侧视/正视/默认）
- 飞向行星（8颗行星快捷按钮）
- 实用功能（截图保存/取消跟随）
- 背景音乐（播放/暂停/音量）

### 视觉效果
- 动态太阳火焰（UV扭曲 + fbm噪声）
- 地球/金星/火星大气层（Shader散射）
- 黑洞吸积盘（多普勒效应 + 湍流 + 温度梯度）
- 相对论性喷流（中心蓝白色 + 湍流条纹）
- 光子球（Einstein ring闪烁）
- 星空闪烁（多频率叠加）
- 银河带
- 遥远星系旋臂纹理
- 运动拖尾轨迹（环形缓冲区优化）

## 技术要点

- **Three.js** 核心：Scene/Camera/Renderer/Mesh/Material/Geometry
- **Shader**：太阳火焰、地球大气、黑洞吸积盘、星空闪烁
- **后处理**：UnrealBloomPass泛光效果
- **Lensflare**：太阳镜头光晕
- **Raycaster**：行星点击/悬停检测
- **OrbitControls**：相机轨道控制
- **lil-gui**：可视化参数调试面板
- **环形缓冲区**：拖尾轨迹性能优化
- **CanvasTexture**：程序生成纹理（国旗/星系/星云）

---

## 🙏 致谢与图片来源

本项目使用的行星纹理贴图来源于以下公共资源：

### Three.js
- **官网**：[https://threejs.org](https://threejs.org)
- **GitHub**：[https://github.com/mrdoob/three.js](https://github.com/mrdoob/three.js)
- 本项目基于 Three.js 构建，使用了其核心渲染引擎、后处理系统、控制器等模块

### 行星纹理
以下纹理图片来源于 NASA 公开图像及 Solar System Scope 免费纹理包：

| 文件 | 说明 | 来源 |
|------|------|------|
| sun.jpg | 太阳表面纹理 | NASA / Solar System Scope |
| mercury.jpg | 水星表面纹理 | NASA / Solar System Scope |
| venus.jpg | 金星表面纹理 | NASA / Solar System Scope |
| earth.jpg | 地球表面纹理 | NASA / Solar System Scope |
| mars.jpg | 火星表面纹理 | NASA / Solar System Scope |
| jupiter.jpg | 木星表面纹理 | NASA / Solar System Scope |
| saturn.jpg | 土星表面纹理 | NASA / Solar System Scope |
| saturn_ring.png | 土星环纹理 | Solar System Scope |
| uranus.jpg | 天王星表面纹理 | NASA / Solar System Scope |
| neptune.jpg | 海王星表面纹理 | NASA / Solar System Scope |

### 音乐
- 背景音乐：[Skullbeatz - Bad Cat Master](https://cdn.jsdelivr.net/gh/mrdoob/three.js@dev/examples/sounds/) (Three.js 示例音频)

### 特别感谢
- [Solar System Scope](https://www.solarsystemscope.com/) - 提供高质量的免费行星纹理
- [NASA Image Gallery](https://images.nasa.gov/) - 提供公开的天体图像资源
- [Three.js 社区](https://threejs.org/) - 提供优秀的3D渲染框架和丰富的示例

---

> 本项目仅供学习交流使用，所有纹理图片版权归原作者所有。
