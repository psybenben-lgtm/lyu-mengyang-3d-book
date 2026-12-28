// ============================================================================
// seaBayScene.js — 东南军工探索外海（无长方形底垫 + 强浪强拍岸水花 + 海鸥 + 码头 + 第一视角开船）
// 严格遵循 AGENTS.md Scene Cartridge 契约，并预留未来轮船标准挂载槽 mountCustomShip()
// ============================================================================
import * as THREE from 'three';
import {
  clayMat, roundedBoxGeo, makeSignBoard, makeSignTex,
  CartridgeAnimator, easeOutBack,
} from './clayHelpers.js';
import {
  createStylizedWater,
  createWakeTrailSystem,
  createHullStencilMask,
  sampleGerstnerHeight,
  bayWobbleOffset,
} from '../water/stylizedWaterCore.js';
import { FONT } from '../textures.js';
import { sfx } from '../audio.js';

export class SeaBayScene {
  constructor(scene, world = null, seaCfg = {}) {
    this.scene = scene;
    this.world = world;
    this.cx = seaCfg.cx ?? 45.2;
    this.cz = seaCfg.cz ?? 35.8;
    // 保持 rotY = 0 以便水体海岸 SDF 与 paper.js 镂空 100% 严丝合缝重合
    this.rotY = 0;
    this.scale = 1.0;
    this.buildSpeed = 1.0;
    this.state = 'ready'; // 海湾地貌随进入游乐园直接就绪，避免突兀空洞

    this.bayRadius = seaCfg.bayRadius ?? 20.0;
    this.initBayRadius = this.bayRadius;
    this.waveScale = 0.165;
    this.time = 0;
    this.buildTime = 5.0;

    this.pierStartW = seaCfg.pierStart || [16.2, 16.8];
    this.pierCrossW = seaCfg.pierCross || [20.8, 23.7];
    this.pierEndW = seaCfg.pierEnd || [27.8, 34.0];
    this.dockPosW = new THREE.Vector3(seaCfg.dockPos?.[0] ?? 28.4, 0, seaCfg.dockPos?.[1] ?? 34.9);
    this.dockYaw = seaCfg.dockYaw ?? -0.58;

    // 局部坐标下的海湾内部岛屿与码头桩柱区（按 seaBay.bayRadius=15.2 等比适配）
    const rRatio = Math.max(0.65, this.bayRadius / 20.0);
    this.islands = [
      { x: 5.8 * rRatio,  z: -4.2 * rRatio,  r: 2.85 * rRatio, isMain: true,  kind: 'lighthouse' },
      { x: -5.6 * rRatio, z: 8.2 * rRatio,   r: 1.75 * rRatio, isMain: false, kind: 'islet' },
      { x: 10.2 * rRatio, z: 6.8 * rRatio,   r: 1.65 * rRatio, isMain: false, kind: 'islet' },
      { x: 0.8 * rRatio,  z: -11.4 * rRatio, r: 1.55 * rRatio, isMain: false, kind: 'islet' },
      { x: this.pierEndW[0] - this.cx, z: this.pierEndW[1] - this.cz, r: 1.05, isMain: false, kind: 'pier_foam', visualHidden: true },
    ];

    this.root = new THREE.Group();
    this.root.position.set(this.cx, 0, this.cz);
    scene.add(this.root);

    this.standSpot = this.dockPosW.clone();
    this.focusTarget = new THREE.Vector3(this.cx - 4.0, 0.8, this.cz - 2.0);

    // 船只物理状态（局部坐标，错开 pier_foam 碰撞半径 2.20u，船艏面向灯塔岛）
    this.dockBoatLocal = {
      x: (this.pierEndW[0] - this.cx) + 2.35,
      z: (this.pierEndW[1] - this.cz) + 1.45,
      yaw: 1.25,
    };
    this.boat = {
      x: this.dockBoatLocal.x,
      z: this.dockBoatLocal.z,
      yaw: this.dockBoatLocal.yaw,
      speed: 0,
      vx: 0,
      vz: 0,
      pitch: 0,
      roll: 0,
      input: { throttle: 0, steer: 0 },
    };

    this.sailing = false;
    this.sailCamMode = 'fp'; // 'fp' (第一视角) | 'chase' (海湾追拍)
    this.sailorChar = null;
    this.onExitBoat = null;

    this.clickables = [];
    this.floaters = [];
    this.gulls = [];
    this.beaconBeam = null;
    this.beaconBeamUniforms = [];
    this.shipMountSlot = null;
    this.defaultShipMesh = null;
    this.sailHudBar = null;
  }

  async init() {
    // 1. 凹陷暖沙海床（位于 y = -1.38，边缘宽出岸线 3.4u 稳稳藏于 paper.js 土地下，0 露缝、0 闪模）
    const seabedGeo = new THREE.CircleGeometry(this.bayRadius + 3.4, 72);
    seabedGeo.rotateX(-Math.PI / 2);
    this.seabed = new THREE.Mesh(seabedGeo, clayMat(0xDECBA6, 0.94));
    this.seabed.position.y = -1.38;
    this.seabed.receiveShadow = true;
    this.root.add(this.seabed);

    // 2. 256×256 动态尾迹 + 高浪拍岸水花风格化水体（位于 y = -0.14，无缝接入岸线）
    this.wakeSystem = createWakeTrailSystem(this.bayRadius, 256);
    const waterObj = createStylizedWater({
      bayRadius: this.bayRadius,
      segments: 112,
      waveScale: this.waveScale,
      foamStrength: 1.28,
      causticStrength: 0.44,
      wakeSystem: this.wakeSystem,
      islands: this.islands,
      renderOrder: 2,
    });
    this.waterMesh = waterObj.mesh;
    this.waterMesh.userData.noShadow = true;
    this.waterUniforms = waterObj.uniforms;
    this.waterUniforms.uGrow.value = 1.0;
    this.waterMesh.position.y = -0.14;
    this.root.add(this.waterMesh);

    // 3. 岛屿礁石、十周年红白灯塔 + 旋转金光光柱
    this._buildIslandsAndLighthouse();

    // 4. 岸线装饰礁石点缀（加强海岸过渡立体感）
    this._buildCoastRocks();

    // 5. 军工跨轨木栈桥与小码头（含登船热区）
    this._buildPierAndDock();

    // 6. 可撞击航道浮标 & 漂浮彩色足球
    this._buildFloaters();

    // 7. 岸边与海湾上空盘旋海鸥（7 只）
    this._buildSeagulls();

    // 8. 默认巡航小船 + 标准轮船挂载槽（含 Stencil 船舱防穿模）
    this._buildBoatWithShipSlot();

    return this;
  }

  _buildIslandsAndLighthouse() {
    this.islands.forEach((isl) => {
      if (isl.visualHidden) return;
      const g = new THREE.Group();
      g.position.set(isl.x, -0.58, isl.z);

      const sand = new THREE.Mesh(
        new THREE.CylinderGeometry(isl.r * 0.84, isl.r * 1.18, isl.isMain ? 0.92 : 0.76, 28),
        clayMat(0xEFE1C1, 0.90)
      );
      sand.position.y = isl.isMain ? 0.46 : 0.36;
      sand.castShadow = true;
      sand.receiveShadow = true;
      g.add(sand);

      // 岛边圆润暖灰礁石
      for (let k = 0; k < 4; k++) {
        const a = k * 1.65 + isl.x * 0.3;
        const rk = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.32 + (k % 2) * 0.14, 1),
          clayMat(k % 2 ? 0x9C948A : 0xB2AA9F, 0.90)
        );
        rk.scale.set(1.2, 0.72, 1.0);
        rk.position.set(Math.cos(a) * isl.r * 0.94, 0.42, Math.sin(a) * isl.r * 0.94);
        g.add(rk);
      }

      if (isl.isMain) {
        const grass = new THREE.Mesh(
          new THREE.CylinderGeometry(isl.r * 0.68, isl.r * 0.78, 0.22, 24),
          clayMat(0xA6C78D, 0.88)
        );
        grass.position.y = 0.98;
        g.add(grass);

        // 红白黏土十周年引航灯塔
        const tower = new THREE.Group();
        tower.position.set(-0.15, 1.06, -0.10);
        const bands = [
          { r1: 0.78, r2: 0.69, h: 0.64, col: 0xFFF9EC },
          { r1: 0.69, r2: 0.60, h: 0.64, col: 0xE0675A },
          { r1: 0.60, r2: 0.52, h: 0.64, col: 0xFFF9EC },
          { r1: 0.52, r2: 0.45, h: 0.56, col: 0xE0675A },
        ];
        let y = 0;
        bands.forEach((b) => {
          const m = new THREE.Mesh(new THREE.CylinderGeometry(b.r2, b.r1, b.h, 20), clayMat(b.col, 0.83));
          m.position.y = y + b.h * 0.5;
          m.castShadow = true;
          tower.add(m);
          y += b.h;
        });

        const balcony = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.52, 0.12, 20), clayMat(0xFAF3E6, 0.84));
        balcony.position.y = y + 0.06;
        const lamp = new THREE.Mesh(
          new THREE.CylinderGeometry(0.36, 0.36, 0.48, 16),
          new THREE.MeshStandardMaterial({
            color: 0xFFF3B8, emissive: 0xFFD266, emissiveIntensity: 0.95, roughness: 0.35,
          })
        );
        lamp.position.y = y + 0.34;
        const roof = new THREE.Mesh(new THREE.ConeGeometry(0.52, 0.52, 20), clayMat(0xE0675A, 0.82));
        roof.position.y = y + 0.84;

        // 借用意大利夺冠庆祝聚光灯的透明镭射体积光 Shader（Additive 柔光二次方渐变消隐）
        const createVolumetricBeamMesh = ({ rTop, rBottom, len, tint, power }) => {
          const geo = new THREE.CylinderGeometry(rTop, rBottom, len, 28, 1, true);
          geo.translate(0, len * 0.5, 0);
          geo.rotateX(Math.PI / 2);
          const uniforms = {
            tint: { value: new THREE.Color(tint) },
            power: { value: power },
          };
          const mat = new THREE.ShaderMaterial({
            uniforms,
            vertexShader: 'varying float height; void main(){ height = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
            fragmentShader: 'uniform vec3 tint; uniform float power; varying float height; void main(){ float fade = (1.0 - height) * (1.0 - height); gl_FragColor = vec4(tint, power * 0.54 * fade);\n#include <colorspace_fragment>\n}',
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            side: THREE.DoubleSide,
          });
          const mesh = new THREE.Mesh(geo, mat);
          mesh.userData.noShadow = true;
          mesh.renderOrder = 6;
          this.beaconBeamUniforms.push({ u: uniforms.power, base: power });
          return mesh;
        };

        this.beaconBeam = new THREE.Group();
        this.beaconBeam.position.y = y + 0.34;

        const primaryBeam = createVolumetricBeamMesh({ rTop: 2.8, rBottom: 0.28, len: 15.5, tint: 0xFFE39A, power: 0.88 });
        primaryBeam.rotation.x = 0.16;
        const innerCoreBeam = createVolumetricBeamMesh({ rTop: 1.15, rBottom: 0.16, len: 13.0, tint: 0xFFF8DC, power: 0.95 });
        innerCoreBeam.rotation.x = 0.16;
        const counterBeam = createVolumetricBeamMesh({ rTop: 2.1, rBottom: 0.24, len: 12.5, tint: 0x9CDCFF, power: 0.55 });
        counterBeam.rotation.y = Math.PI;
        counterBeam.rotation.x = 0.14;

        this.beaconBeam.add(primaryBeam, innerCoreBeam, counterBeam);

        tower.add(balcony, lamp, roof, this.beaconBeam);
        g.add(tower);
      } else {
        // 小沙岛绿地与圆润小树灌木，避免近景孤立沙饼感
        const patch = new THREE.Mesh(
          new THREE.CylinderGeometry(isl.r * 0.62, isl.r * 0.72, 0.16, 18),
          clayMat(0xA6C78D, 0.88)
        );
        patch.position.y = 0.80;
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.085, 0.56, 8), clayMat(0xA47B56, 0.88));
        trunk.position.set(0.10, 1.12, -0.05);
        trunk.rotation.z = 0.12;
        const crownA = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), clayMat(0x88AC75, 0.85));
        crownA.position.set(0.06, 1.44, -0.05);
        const crownB = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), clayMat(0xA4C28E, 0.85));
        crownB.position.set(-0.22, 0.96, 0.14);
        g.add(patch, trunk, crownA, crownB);
      }

      this.root.add(g);
    });
  }

  _buildCoastRocks() {
    const rockMatA = clayMat(0xACA396, 0.90);
    const rockMatB = clayMat(0x958D81, 0.90);
    const rockAngles = [-2.80, -2.20, -1.60, -1.00, -0.35, 0.25, 0.90, 1.55, 2.20, 2.75];
    rockAngles.forEach((a, i) => {
      const wob = bayWobbleOffset(Math.cos(a), Math.sin(a));
      const rr = this.bayRadius + wob - 0.15;
      const rx = Math.cos(a) * rr;
      const rz = Math.sin(a) * rr;
      const cluster = new THREE.Group();
      cluster.position.set(rx, -0.22, rz);
      for (let k = 0; k < 2; k++) {
        const s = 0.32 + ((i + k) % 3) * 0.14;
        const m = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 1), k % 2 ? rockMatA : rockMatB);
        m.scale.set(1.25, 0.68, 1.05);
        m.position.set(k * 0.42 - 0.2, k * 0.04, k * 0.25 - 0.1);
        m.rotation.y = a + k;
        cluster.add(m);
      }
      this.root.add(cluster);
    });
  }

  _buildPierAndDock() {
    // 将世界坐标转换为海湾局部坐标
    const lx0 = this.pierStartW[0] - this.cx;
    const lz0 = this.pierStartW[1] - this.cz;
    const lxCross = this.pierCrossW[0] - this.cx;
    const lzCross = this.pierCrossW[1] - this.cz;
    const lxEnd = this.pierEndW[0] - this.cx;
    const lzEnd = this.pierEndW[1] - this.cz;

    const dirX = lxEnd - lx0;
    const dirZ = lzEnd - lz0;
    const totalLen = Math.hypot(dirX, dirZ) || 1;
    const ux = dirX / totalLen;
    const uz = dirZ / totalLen;
    const crossDist = Math.hypot(lxCross - lx0, lzCross - lz0);
    const yaw = Math.atan2(ux, uz);

    const pierGrp = new THREE.Group();
    const woodA = clayMat(0xCFA06C, 0.87);
    const woodB = clayMat(0xBF8F5B, 0.87);
    const postMat = clayMat(0x8E6947, 0.88);
    const ropeMat = clayMat(0xEFE5D0, 0.88);

    // 铺设连续木栈桥（V11.0 已移除小火车，取消旧铁路交叉口断空）
    const step = 0.46;
    const nPlanks = Math.floor(totalLen / step);
    for (let i = 0; i <= nPlanks; i++) {
      const s = i * step;
      const px = lx0 + ux * s;
      const pz = lz0 + uz * s;
      const tWater = THREE.MathUtils.clamp((s - crossDist * 0.85) / Math.max(1, totalLen - crossDist * 0.85), 0, 1);
      const deckY = s < crossDist * 0.85 ? 0.05 : THREE.MathUtils.lerp(0.06, 0.24, tWater);

      const plank = new THREE.Mesh(
        roundedBoxGeo(2.05, 0.075, 0.38, 0.02),
        i % 2 ? woodA : woodB
      );
      plank.position.set(px, deckY, pz);
      plank.rotation.y = yaw;
      plank.castShadow = true;
      plank.receiveShadow = true;
      pierGrp.add(plank);

      // 外段水面木桩与矮绳桩
      if (s > crossDist + 1.8 && i % 4 === 0) {
        const nx = -uz;
        const nz = ux;
        [-0.95, 0.95].forEach((side) => {
          const pile = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.12, 1.95, 10), postMat);
          pile.position.set(px + nx * side, deckY - 0.55, pz + nz * side);
          const cap = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), clayMat(0xF2C866, 0.82));
          cap.position.set(px + nx * side, deckY + 0.44, pz + nz * side);
          pierGrp.add(pile, cap);
        });
      }
    }

    // 码头端头宽木平台 + 暖光码头灯 + 救生圈 + 登船提示木牌
    const dockPlat = new THREE.Group();
    dockPlat.position.set(lxEnd, 0, lzEnd);
    dockPlat.rotation.y = yaw;

    const platTop = new THREE.Mesh(roundedBoxGeo(3.2, 0.16, 2.4, 0.06), woodA);
    platTop.position.set(0, 0.24, 0.65);
    [-1.25, 1.25].forEach((px) => {
      [-0.2, 1.4].forEach((pz) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.85, 10), postMat);
        leg.position.set(px, -0.58, pz);
        dockPlat.add(leg);
      });
    });

    const lampPost = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.065, 1.65, 10), postMat);
    lampPost.position.set(-1.32, 1.12, 1.38);
    const lampBulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.17, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0xFFF3C8, emissive: 0xFFD06A, emissiveIntensity: 0.78, roughness: 0.45 })
    );
    lampBulb.position.set(-1.32, 2.02, 1.38);

    const lifebuoy = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.075, 10, 18), clayMat(0xE0675A, 0.82));
    lifebuoy.position.set(1.28, 0.56, 1.45);
    lifebuoy.rotation.x = 0.25;

    const dockSign = makeSignBoard(['⚓ 军工外海码头', '点击 / 按 E 登船'], {
      w: 1.85, h: 0.72, postH: 0.55, bg: '#FFF8E2', border: '#3B7BA8', fg: '#2C5A7A', fs: 28, fs2: 19,
    });
    dockSign.position.set(-1.12, 0.30, -0.15);
    dockSign.rotation.y = -0.35;

    const dockHit = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 2.6, 3.6),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    dockHit.position.set(0, 1.1, 0.8);
    dockHit.userData.seaBayAction = 'board_boat';
    this.clickables.push(dockHit);

    dockPlat.add(platTop, lampPost, lampBulb, lifebuoy, dockSign, dockHit);
    this.dockDetails = [lampPost, lampBulb, lifebuoy, dockSign];
    pierGrp.add(dockPlat);
    this.root.add(pierGrp);
    void ropeMat;
  }

  _buildFloaters() {
    const specs = [
      { kind: 'buoy', x: 1.2,  z: 3.4,  col: 0xF4B844 },
      { kind: 'buoy', x: -2.4, z: -8.2, col: 0x58AEE6 },
      { kind: 'buoy', x: 10.6, z: -1.0, col: 0xE0675A },
      { kind: 'buoy', x: -9.8, z: 1.8,  col: 0x6BBF9B },
      { kind: 'ball', x: -2.6, z: 1.4,  col: 0x3B82F6 },
      { kind: 'ball', x: 4.5,  z: 5.2,  col: 0xEC5D52 },
      { kind: 'ball', x: 2.2,  z: -6.4, col: 0x459A6E },
      { kind: 'ball', x: 8.6,  z: -9.4, col: 0xE89C3C },
      { kind: 'ball', x: -4.2, z: -3.2, col: 0x9C75D9 },
    ];
    specs.forEach((s) => {
      const g = new THREE.Group();
      if (s.kind === 'buoy') {
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.36, 14), clayMat(s.col, 0.83));
        const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.08, 14), clayMat(0xFFFDF6, 0.84));
        const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.42, 8), clayMat(0xFFFDF6, 0.84));
        mast.position.y = 0.34;
        g.add(body, stripe, mast);
      } else {
        const ball = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 12), clayMat(0xFFFDF7, 0.82));
        const band = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.032, 6, 16), clayMat(s.col, 0.82));
        band.rotation.x = 0.7;
        g.add(ball, band);
      }
      g.position.set(s.x, -0.06, s.z);
      this.root.add(g);
      this.floaters.push({ ...s, mesh: g, homeX: s.x, homeZ: s.z, vx: 0, vz: 0, r: 0.36 });
    });
  }

  _buildSeagulls() {
    const bodyMat = clayMat(0xFFFDF8, 0.84);
    const wingTipMat = clayMat(0x9FB4C7, 0.84);
    const beakMat = clayMat(0xF2A649, 0.82);

    for (let i = 0; i < 9; i++) {
      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.24, 6, 10), bodyMat);
      body.rotation.x = Math.PI / 2;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), bodyMat);
      head.position.set(0, 0.04, 0.16);
      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.09, 6), beakMat);
      beak.rotation.x = Math.PI / 2;
      beak.position.set(0, 0.03, 0.24);

      const wingL = new THREE.Group();
      const wingR = new THREE.Group();
      const bladeL = new THREE.Mesh(roundedBoxGeo(0.32, 0.025, 0.12, 0.01), bodyMat);
      bladeL.position.x = -0.16;
      const tipL = new THREE.Mesh(roundedBoxGeo(0.12, 0.022, 0.09, 0.01), wingTipMat);
      tipL.position.x = -0.34;
      wingL.add(bladeL, tipL);

      const bladeR = new THREE.Mesh(roundedBoxGeo(0.32, 0.025, 0.12, 0.01), bodyMat);
      bladeR.position.x = 0.16;
      const tipR = new THREE.Mesh(roundedBoxGeo(0.12, 0.022, 0.09, 0.01), wingTipMat);
      tipR.position.x = 0.34;
      wingR.add(bladeR, tipR);

      g.add(body, head, beak, wingL, wingR);
      g.scale.setScalar(0.95 + (i % 3) * 0.15);
      this.root.add(g);

      this.gulls.push({
        group: g,
        wingL,
        wingR,
        cx: (i % 2 === 0 ? 1.2 : -3.2) + (i - 4) * 1.1,
        cz: (i % 2 === 0 ? 0.5 : -2.2),
        rx: 6.2 + (i % 4) * 2.8,
        rz: 5.4 + ((i + 1) % 3) * 3.0,
        baseY: 4.8 + (i % 3) * 1.25,
        speed: 0.25 + (i % 3) * 0.07,
        phase: i * 1.05,
      });
    }
  }

  _buildBoatWithShipSlot() {
    this.boatRoot = new THREE.Group();
    this.boatHull = new THREE.Group();
    this.boatRoot.add(this.boatHull);

    // 标准轮船挂载槽：未来换任何轮船模型只需调用 mountCustomShip(model) 挂入此槽，局部原点吃水线 (0,0,0) 船艏朝 +Z
    this.shipMountSlot = new THREE.Group();
    this.shipMountSlot.name = 'ShipMountSlot';
    this.boatHull.add(this.shipMountSlot);

    const defShip = new THREE.Group();
    const hull = new THREE.Mesh(roundedBoxGeo(1.12, 0.22, 2.05, 0.08), clayMat(0xFFF6E6, 0.85));
    hull.position.y = 0.02;
    const rimL = new THREE.Mesh(roundedBoxGeo(0.12, 0.28, 2.05, 0.05), clayMat(0xE0675A, 0.83));
    rimL.position.set(-0.50, 0.20, 0);
    const rimR = rimL.clone();
    rimR.position.x = 0.50;
    const bowCap = new THREE.Mesh(new THREE.ConeGeometry(0.56, 0.72, 12), clayMat(0xE0675A, 0.83));
    bowCap.rotation.x = Math.PI / 2;
    bowCap.scale.set(1.0, 1.0, 0.45);
    bowCap.position.set(0, 0.14, 1.24);
    const deck = new THREE.Mesh(roundedBoxGeo(0.92, 0.06, 1.76, 0.03), clayMat(0xD8B07E, 0.87));
    deck.position.y = 0.14;
    const bench = new THREE.Mesh(roundedBoxGeo(0.84, 0.16, 0.36, 0.04), clayMat(0xC29463, 0.86));
    bench.position.set(0, 0.24, -0.35);
    const helmPost = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.065, 0.44, 10), clayMat(0x5D6F96, 0.84));
    helmPost.position.set(0, 0.38, 0.42);
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.026, 8, 16), clayMat(0x8C6B52, 0.84));
    wheel.position.set(0, 0.58, 0.38);
    wheel.rotation.x = 0.35;
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.036, 1.15, 8), clayMat(0xF4E5CA, 0.84));
    mast.position.set(0, 0.72, -0.76);
    this.flagNode = new THREE.Mesh(roundedBoxGeo(0.035, 0.24, 0.42, 0.015), clayMat(0xE0675A, 0.82));
    this.flagNode.position.set(0, 1.18, -0.96);
    [hull, rimL, rimR, bowCap, deck, bench, helmPost, wheel, mast, this.flagNode].forEach((m) => {
      m.castShadow = true;
      defShip.add(m);
    });

    this.defaultShipMesh = defShip;
    this.shipMountSlot.add(defShip);

    // Stencil 船舱防穿模遮罩（renderOrder = 1 < 水体 renderOrder = 2）
    this.hullMask = createHullStencilMask(0.96, 1.92, 1);
    this.hullMask.userData.noShadow = true;
    this.hullMask.position.set(0, 0.24, 0.04);
    this.boatHull.add(this.hullMask);

    const boatHit = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 1.6, 2.4),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    boatHit.position.set(0, 0.65, 0);
    boatHit.userData.seaBayAction = 'board_boat';
    this.boatRoot.add(boatHit);
    this.clickables.push(boatHit);

    this.root.add(this.boatRoot);
  }

  /**
   * 未来替换轮船模型标准挂载接口：传入任意 Three.js Group/GLB（原点在船底吃水线、朝 +Z）
   */
  mountCustomShip(shipObject, { maskWidth = 1.2, maskLength = 2.4 } = {}) {
    if (!this.shipMountSlot || !shipObject) return;
    if (this.defaultShipMesh) this.defaultShipMesh.visible = false;
    while (this.shipMountSlot.children.length > 0) {
      const ch = this.shipMountSlot.children[0];
      if (ch !== this.defaultShipMesh) this.shipMountSlot.remove(ch);
      else break;
    }
    this.shipMountSlot.add(shipObject);
    if (this.hullMask) {
      this.hullMask.geometry.dispose();
      this.hullMask.geometry = new THREE.PlaneGeometry(maskWidth, maskLength);
    }
  }

  isNearDock(pos, maxDist = 4.6) {
    if (!pos) return false;
    const dDock = Math.hypot(pos.x - this.dockPosW.x, pos.z - this.dockPosW.z);
    const boatW = this.getBoatWorldPos();
    const dBoat = Math.hypot(pos.x - boatW.x, pos.z - boatW.z);
    return Math.min(dDock, dBoat) < maxDist;
  }

  isSailing() {
    return this.sailing;
  }

  getSailCamMode() {
    return this.sailCamMode;
  }

  setSailCamMode(mode) {
    this.sailCamMode = mode === 'chase' ? 'chase' : 'fp';
    this._updateSailHud();
  }

  getBoatWorldPos() {
    return new THREE.Vector3(this.cx + this.boat.x, -0.06, this.cz + this.boat.z);
  }

  getFirstPersonPose() {
    const b = this.boat;
    const fwdX = Math.sin(b.yaw);
    const fwdZ = Math.cos(b.yaw);
    const avgH = sampleGerstnerHeight(b.x, b.z, this.time, this.waveScale, this.bayRadius);
    // 站在驾驶台稍后上方，让木质舵盘与船艏自然构图在视野下方，前望海浪与灯塔
    const pos = new THREE.Vector3(
      this.cx + b.x - fwdX * 0.22,
      1.12 + avgH,
      this.cz + b.z - fwdZ * 0.22
    );
    return {
      pos,
      yaw: b.yaw,
      pitch: -0.15 + b.pitch * 0.55,
      roll: b.roll * 0.35,
    };
  }

  enterBoat(char, { camMode = 'fp' } = {}) {
    if (this.sailing) return;
    this.sailing = true;
    this.state = 'sailing';
    this.sailorChar = char || null;
    this.sailCamMode = camMode;
    this.boat.input.throttle = 0;
    this.boat.input.steer = 0;
    sfx.pop?.(2);
    this._updateSailHud();
  }

  exitBoat() {
    if (!this.sailing) return null;
    this.sailing = false;
    this.state = 'ready';
    this.boat.input.throttle = 0;
    this.boat.input.steer = 0;
    this._resetTouchInput();
    this.boat.vx = 0;
    this.boat.vz = 0;
    this.boat.speed = 0;
    if (this.sailHudBar) this.sailHudBar.style.display = 'none';
    if (this.sailControlsWrap) this.sailControlsWrap.style.display = 'none';
    const rider = this.sailorChar;
    this.sailorChar = null;
    sfx.pop?.(1);
    return { rider, x: this.dockPosW.x, z: this.dockPosW.z };
  }

  _resetTouchInput() {
    if (!this.touchInput) {
      this.touchInput = { throttle: 0, steer: 0, up: false, down: false, left: false, right: false };
    } else {
      this.touchInput.throttle = 0;
      this.touchInput.steer = 0;
      this.touchInput.up = false;
      this.touchInput.down = false;
      this.touchInput.left = false;
      this.touchInput.right = false;
    }
    if (this.sailWheelKnob) {
      this.sailWheelKnob.classList.remove('dragging');
      this.sailWheelKnob.style.transform = 'translate(-50%, -50%)';
    }
    if (this.sailWheelBase) this.sailWheelBase.classList.remove('active');
    if (this.sailWheelSector) this.sailWheelSector.style.opacity = '0';
    this.sailWheelArrows?.forEach((el) => el.classList.remove('active'));
  }

  getTouchInput() {
    return this.touchInput || { throttle: 0, steer: 0, up: false, down: false, left: false, right: false };
  }

  setBoatInput({ throttle = 0, steer = 0 }) {
    this.boat.input.throttle = throttle;
    this.boat.input.steer = steer;
  }

  _updateSailHud() {
    if (!this.sailing) {
      if (this.sailControlsWrap) this.sailControlsWrap.style.display = 'none';
      return;
    }
    if (!this.sailControlsWrap) {
      const oldSt = document.getElementById('sea-sail-pad-style');
      if (oldSt) oldSt.remove();
      const st = document.createElement('style');
      st.id = 'sea-sail-pad-style';
      st.textContent = `
        #sea-sail-controls {
          position: fixed; inset: 0; pointer-events: none; z-index: 42;
          font-family: ${FONT};
        }
        /* 半透明磨砂圆形轮盘摇杆 */
        .sea-wheel {
          position: fixed;
          left: max(26px, env(safe-area-inset-left, 26px));
          bottom: max(106px, calc(env(safe-area-inset-bottom, 16px) + 92px));
          width: 136px; height: 136px;
          border-radius: 50%;
          pointer-events: auto;
          touch-action: none;
          user-select: none;
          -webkit-user-select: none;
          cursor: grab;
          background: radial-gradient(circle at 50% 50%,
            rgba(255, 251, 242, 0.08) 0%,
            rgba(255, 251, 242, 0.22) 64%,
            rgba(255, 251, 242, 0.36) 100%);
          backdrop-filter: blur(10px);
          -webkit-backdrop-filter: blur(10px);
          border: 1.5px solid rgba(255, 255, 255, 0.56);
          box-shadow:
            inset 0 1px 2px rgba(255, 255, 255, 0.72),
            inset 0 -8px 20px rgba(28, 62, 82, 0.12),
            0 10px 28px rgba(18, 42, 58, 0.18);
          transition: border-color 0.16s ease, box-shadow 0.16s ease;
        }
        .sea-wheel.active {
          cursor: grabbing;
          border-color: rgba(255, 228, 132, 0.85);
          box-shadow:
            inset 0 1px 2px rgba(255, 255, 255, 0.85),
            0 0 22px rgba(255, 220, 118, 0.28),
            0 10px 28px rgba(18, 42, 58, 0.20);
        }
        /* 内环刻度参考圆 */
        .sea-wheel-ring {
          position: absolute; inset: 22%;
          border-radius: 50%;
          border: 1px dashed rgba(255, 255, 255, 0.42);
          pointer-events: none;
        }
        /* 随手势旋转的扇形高亮指引区（只保留外圈弧带，清晰演示推动方向） */
        .sea-wheel-sector {
          position: absolute; inset: -1px;
          border-radius: 50%;
          pointer-events: none;
          opacity: 0;
          transition: opacity 0.12s ease;
          -webkit-mask-image: radial-gradient(circle, transparent 42%, #000 44%, #000 100%);
          mask-image: radial-gradient(circle, transparent 42%, #000 44%, #000 100%);
        }
        /* 四个半透明方向小角 */
        .sea-wheel-arr {
          position: absolute;
          width: 0; height: 0;
          pointer-events: none;
          opacity: 0.72;
          filter: drop-shadow(0 1px 3px rgba(24, 42, 58, 0.28));
          transition: opacity 0.12s ease, transform 0.12s ease, filter 0.12s ease;
        }
        .sea-wheel-arr.active {
          opacity: 1;
          filter: drop-shadow(0 0 8px rgba(255, 228, 128, 0.95));
        }
        .sea-arr-n {
          top: 10px; left: 50%; transform: translateX(-50%);
          border-left: 7px solid transparent; border-right: 7px solid transparent;
          border-bottom: 9px solid rgba(255, 255, 255, 0.92);
        }
        .sea-arr-n.active { border-bottom-color: #FFE07D; transform: translateX(-50%) scale(1.18); }
        .sea-arr-s {
          bottom: 10px; left: 50%; transform: translateX(-50%);
          border-left: 7px solid transparent; border-right: 7px solid transparent;
          border-top: 9px solid rgba(255, 255, 255, 0.92);
        }
        .sea-arr-s.active { border-top-color: #FFE07D; transform: translateX(-50%) scale(1.18); }
        .sea-arr-w {
          left: 10px; top: 50%; transform: translateY(-50%);
          border-top: 7px solid transparent; border-bottom: 7px solid transparent;
          border-right: 9px solid rgba(255, 255, 255, 0.92);
        }
        .sea-arr-w.active { border-right-color: #FFE07D; transform: translateY(-50%) scale(1.18); }
        .sea-arr-e {
          right: 10px; top: 50%; transform: translateY(-50%);
          border-top: 7px solid transparent; border-bottom: 7px solid transparent;
          border-left: 9px solid rgba(255, 255, 255, 0.92);
        }
        .sea-arr-e.active { border-left-color: #FFE07D; transform: translateY(-50%) scale(1.18); }
        /* 中央半透明悬浮圆钮 */
        .sea-wheel-knob {
          position: absolute;
          left: 50%; top: 50%;
          width: 52px; height: 52px;
          border-radius: 50%;
          transform: translate(-50%, -50%);
          pointer-events: none;
          background: radial-gradient(circle at 36% 30%,
            rgba(255, 255, 255, 0.90) 0%,
            rgba(255, 249, 236, 0.60) 62%,
            rgba(242, 232, 214, 0.42) 100%);
          border: 1.5px solid rgba(255, 255, 255, 0.86);
          box-shadow:
            0 5px 14px rgba(18, 42, 58, 0.22),
            inset 0 2px 4px rgba(255, 255, 255, 0.90);
          transition: transform 0.16s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .sea-wheel-knob.dragging { transition: none; }
        /* 右下角统一磨砂轻盈风格操作胶囊 */
        .sea-sail-actions {
          position: fixed;
          right: max(22px, env(safe-area-inset-right, 22px));
          bottom: max(108px, calc(env(safe-area-inset-bottom, 16px) + 94px));
          display: flex; flex-direction: column; align-items: flex-end; gap: 10px;
          pointer-events: auto;
        }
        .sea-act-pill {
          border-radius: 999px;
          padding: 9px 16px;
          font-family: inherit;
          font-size: 13px;
          font-weight: 700;
          letter-spacing: 0.2px;
          cursor: pointer;
          white-space: nowrap;
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          transition: transform 0.12s ease, background 0.14s ease, filter 0.14s ease;
        }
        .sea-act-pill:hover { filter: brightness(1.04); }
        .sea-act-pill:active { transform: scale(0.96); }
        .sea-act-cam {
          background: rgba(255, 251, 242, 0.68);
          border: 1.5px solid rgba(255, 255, 255, 0.78);
          color: #2D251E;
          box-shadow: 0 6px 18px rgba(18, 42, 58, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.85);
        }
        .sea-act-exit {
          background: rgba(182, 62, 38, 0.82);
          border: 1.5px solid rgba(255, 234, 220, 0.62);
          color: #FFFDF9;
          box-shadow: 0 6px 18px rgba(112, 30, 14, 0.24), inset 0 1px 0 rgba(255, 255, 255, 0.32);
        }
        @media (max-width: 720px), (max-height: 500px) {
          .sea-wheel {
            width: 104px; height: 104px;
            left: max(16px, env(safe-area-inset-left, 16px));
            bottom: max(66px, calc(env(safe-area-inset-bottom, 8px) + 58px));
          }
          .sea-wheel-knob { width: 42px; height: 42px; }
          .sea-arr-n { top: 8px; border-left-width: 6px; border-right-width: 6px; border-bottom-width: 8px; }
          .sea-arr-s { bottom: 8px; border-left-width: 6px; border-right-width: 6px; border-top-width: 8px; }
          .sea-arr-w { left: 8px; border-top-width: 6px; border-bottom-width: 6px; border-right-width: 8px; }
          .sea-arr-e { right: 8px; border-top-width: 6px; border-bottom-width: 6px; border-left-width: 8px; }
          .sea-sail-actions {
            right: max(16px, env(safe-area-inset-right, 16px));
            bottom: max(68px, calc(env(safe-area-inset-bottom, 8px) + 60px));
            gap: 8px;
          }
          .sea-act-pill { padding: 7px 14px; font-size: 12px; }
        }
      `;
      document.head.appendChild(st);

      this._resetTouchInput();
      const wrap = document.createElement('div');
      wrap.id = 'sea-sail-controls';

      const wheel = document.createElement('div');
      wheel.className = 'sea-wheel';
      wheel.setAttribute('role', 'group');
      wheel.setAttribute('aria-label', '帆船虚拟轮盘');

      const innerRing = document.createElement('div');
      innerRing.className = 'sea-wheel-ring';

      const sector = document.createElement('div');
      sector.className = 'sea-wheel-sector';

      const arrN = document.createElement('span'); arrN.className = 'sea-wheel-arr sea-arr-n';
      const arrS = document.createElement('span'); arrS.className = 'sea-wheel-arr sea-arr-s';
      const arrW = document.createElement('span'); arrW.className = 'sea-wheel-arr sea-arr-w';
      const arrE = document.createElement('span'); arrE.className = 'sea-wheel-arr sea-arr-e';

      const knob = document.createElement('div');
      knob.className = 'sea-wheel-knob';

      wheel.append(sector, innerRing, arrN, arrS, arrW, arrE, knob);

      let activePid = null;
      const updateFromPointer = (clientX, clientY) => {
        const rect = wheel.getBoundingClientRect();
        const cx = rect.left + rect.width * 0.5;
        const cy = rect.top + rect.height * 0.5;
        const knobW = knob.offsetWidth || 52;
        const maxR = Math.max(20, (rect.width - knobW) * 0.5);
        let dx = clientX - cx;
        let dy = clientY - cy;
        const dist = Math.hypot(dx, dy);
        if (dist > maxR) {
          dx = (dx / dist) * maxR;
          dy = (dy / dist) * maxR;
        }
        knob.style.transform = `translate(calc(-50% + ${dx.toFixed(1)}px), calc(-50% + ${dy.toFixed(1)}px))`;

        const mag = Math.min(1, dist / maxR);
        const nx = dx / maxR;
        const ny = dy / maxR;
        if (mag > 0.12) {
          // atan2 顺时针从顶部(0deg=北)起算，匹配 CSS conic-gradient 角度
          const deg = (Math.atan2(dx, -dy) * 180) / Math.PI;
          const fromDeg = deg - 45;
          const alpha = 0.35 + mag * 0.45;
          sector.style.background = `conic-gradient(from ${fromDeg.toFixed(1)}deg, transparent 0deg, rgba(255, 224, 118, ${(alpha * 0.55).toFixed(2)}) 26deg, rgba(255, 248, 210, ${alpha.toFixed(2)}) 45deg, rgba(255, 224, 118, ${(alpha * 0.55).toFixed(2)}) 64deg, transparent 90deg)`;
          sector.style.opacity = '1';
          this.touchInput.throttle = THREE.MathUtils.clamp(-ny, -1, 1);
          this.touchInput.steer = THREE.MathUtils.clamp(-nx, -1, 1);
          this.touchInput.up = -ny > 0.25;
          this.touchInput.down = ny > 0.25;
          this.touchInput.left = -nx > 0.25;
          this.touchInput.right = nx > 0.25;
        } else {
          sector.style.opacity = '0';
          this.touchInput.throttle = 0;
          this.touchInput.steer = 0;
          this.touchInput.up = false;
          this.touchInput.down = false;
          this.touchInput.left = false;
          this.touchInput.right = false;
        }
        arrN.classList.toggle('active', this.touchInput.up);
        arrS.classList.toggle('active', this.touchInput.down);
        arrW.classList.toggle('active', this.touchInput.left);
        arrE.classList.toggle('active', this.touchInput.right);
      };

      wheel.addEventListener('pointerdown', (e) => {
        if (activePid !== null) return;
        e.preventDefault();
        e.stopPropagation();
        activePid = e.pointerId;
        wheel.setPointerCapture?.(e.pointerId);
        wheel.classList.add('active');
        knob.classList.add('dragging');
        updateFromPointer(e.clientX, e.clientY);
      });
      wheel.addEventListener('pointermove', (e) => {
        if (e.pointerId !== activePid) return;
        e.preventDefault();
        e.stopPropagation();
        updateFromPointer(e.clientX, e.clientY);
      });
      const endDrag = (e) => {
        if (activePid === null || (e && e.pointerId !== activePid)) return;
        e?.stopPropagation?.();
        activePid = null;
        this._resetTouchInput();
      };
      wheel.addEventListener('pointerup', endDrag);
      wheel.addEventListener('pointercancel', endDrag);
      wheel.addEventListener('lostpointercapture', () => {
        activePid = null;
        this._resetTouchInput();
      });
      wheel.addEventListener('contextmenu', (e) => e.preventDefault());

      const actions = document.createElement('div');
      actions.className = 'sea-sail-actions';
      const camBtn = document.createElement('button');
      camBtn.type = 'button';
      camBtn.className = 'sea-act-pill sea-act-cam';
      camBtn.onclick = (e) => {
        e.stopPropagation();
        this.setSailCamMode(this.sailCamMode === 'fp' ? 'chase' : 'fp');
        sfx.pop?.(1);
      };
      const dockBtn = document.createElement('button');
      dockBtn.type = 'button';
      dockBtn.className = 'sea-act-pill sea-act-exit';
      dockBtn.textContent = '⚓ 靠岸下船';
      dockBtn.onclick = (e) => {
        e.stopPropagation();
        this.onExitBoat?.();
      };
      actions.addEventListener('pointerdown', (e) => e.stopPropagation());
      actions.append(camBtn, dockBtn);

      wrap.append(wheel, actions);
      document.body.appendChild(wrap);
      this.sailControlsWrap = wrap;
      this.sailWheelBase = wheel;
      this.sailWheelKnob = knob;
      this.sailWheelSector = sector;
      this.sailWheelArrows = [arrN, arrS, arrW, arrE];
      this.sailHudCamBtn = camBtn;
    }
    this.sailHudCamBtn.textContent = this.sailCamMode === 'fp' ? '切换海湾追拍' : '切换第一视角';
    this.sailControlsWrap.style.display = 'block';
  }

  // ---- AGENTS.md 标准卡带生命周期兼容 ----
  triggerBuild() { this.state = this.sailing ? 'sailing' : 'ready'; }
  triggerCollapse() {}
  replayBuild() { this.state = this.sailing ? 'sailing' : 'ready'; }
  forceBuilt() {
    this.state = this.sailing ? 'sailing' : 'ready';
    if (this.waterUniforms) this.waterUniforms.uGrow.value = 1.0;
  }

  reposition({ cx, cz, bayRadius } = {}) {
    if (typeof cx === 'number') this.cx = cx;
    if (typeof cz === 'number') this.cz = cz;
    if (typeof bayRadius === 'number') this.bayRadius = bayRadius;
    this.root.position.set(this.cx, 0, this.cz);
    if (this.seabed && this.initBayRadius > 0) {
      this.seabed.scale.setScalar(this.bayRadius / this.initBayRadius);
    }
    if (this.waterUniforms?.uBayRadius) {
      this.waterUniforms.uBayRadius.value = this.bayRadius;
    }
    const pierFoam = this.islands.find((isl) => isl.kind === 'pier_foam');
    if (pierFoam) {
      pierFoam.x = this.pierEndW[0] - this.cx;
      pierFoam.z = this.pierEndW[1] - this.cz;
      const idx = this.islands.indexOf(pierFoam);
      if (idx >= 0 && this.waterUniforms?.uIslands?.value?.[idx]) {
        this.waterUniforms.uIslands.value[idx].set(pierFoam.x, pierFoam.z, pierFoam.r, 0);
      }
    }
    this.focusTarget.set(this.cx - 4.0, 0.8, this.cz - 2.0);
  }

  handleClick(obj, activeChar = null) {
    if (obj?.userData?.seaBayAction === 'board_boat') {
      if (!this.sailing) {
        this.enterBoat(activeChar, { camMode: 'fp' });
      }
      return true;
    }
    return false;
  }

  update(dt) {
    this.time += dt;
    if (this.waterUniforms) this.waterUniforms.uTime.value = this.time;
    if (this.beaconBeam) {
      this.beaconBeam.rotation.y += dt * 0.52;
      const breath = 0.90 + 0.10 * Math.sin(this.time * 2.2);
      for (const b of this.beaconBeamUniforms) b.u.value = b.base * breath;
    }

    // 海鸥优雅盘旋与振翅
    for (const gl of this.gulls) {
      const ang = this.time * gl.speed + gl.phase;
      const gx = gl.cx + Math.cos(ang) * gl.rx;
      const gz = gl.cz + Math.sin(ang) * gl.rz;
      const gy = gl.baseY + Math.sin(this.time * 1.4 + gl.phase) * 0.42;
      const nx = gl.cx + Math.cos(ang + 0.05) * gl.rx;
      const nz = gl.cz + Math.sin(ang + 0.05) * gl.rz;
      gl.group.position.set(gx, gy, gz);
      gl.group.lookAt(this.cx + nx, gy, this.cz + nz);
      const flap = Math.sin(this.time * 5.6 + gl.phase * 2.1) * 0.36;
      gl.wingL.rotation.z = -flap;
      gl.wingR.rotation.z = flap;
    }

    this._stepBoatAndFloaters(dt);
    this.wakeSystem?.update(dt, this.boat, this.floaters, 0.968);

    if (this.sailing && this.sailCamMode === 'chase') {
      const wp = this.getBoatWorldPos();
      return {
        target: wp,
        pitchDeg: 40,
        yawDeg: -28,
        zoom: 1.08,
        damp: 5.5,
      };
    }
    return null;
  }

  _stepBoatAndFloaters(dt) {
    const b = this.boat;
    const throttle = this.sailing ? b.input.throttle : 0;
    const steer = this.sailing ? b.input.steer : 0;

    const turnRate = 1.95 * (0.50 + 0.50 * Math.min(1, Math.abs(b.speed) / 2.6));
    b.yaw += steer * turnRate * (b.speed < -0.2 ? -1 : 1) * dt;

    const fwdX = Math.sin(b.yaw);
    const fwdZ = Math.cos(b.yaw);
    const rightX = Math.cos(b.yaw);
    const rightZ = -Math.sin(b.yaw);

    b.vx += fwdX * throttle * 10.5 * dt;
    b.vz += fwdZ * throttle * 10.5 * dt;

    const vFwd = Math.max(-3.0, Math.min(6.2, (b.vx * fwdX + b.vz * fwdZ) * Math.exp(-1.7 * dt)));
    const vSide = (b.vx * rightX + b.vz * rightZ) * Math.exp(-5.0 * dt);
    b.vx = fwdX * vFwd + rightX * vSide;
    b.vz = fwdZ * vFwd + rightZ * vSide;
    b.speed = vFwd;

    let nx = b.x + b.vx * dt;
    let nz = b.z + b.vz * dt;

    // 岛屿与码头防穿模反弹
    for (const isl of this.islands) {
      const dx = nx - isl.x;
      const dz = nz - isl.z;
      const dist = Math.hypot(dx, dz);
      const minR = isl.r + 1.05;
      if (dist < minR && dist > 1e-4) {
        nx = isl.x + (dx / dist) * minR;
        nz = isl.z + (dz / dist) * minR;
        b.vx *= 0.6;
        b.vz *= 0.6;
      }
    }

    // 贴合海湾有机海岸线有界航行（距海岸留 1.35u 安全水域）
    const radial = Math.hypot(nx, nz);
    const maxR = this.bayRadius + bayWobbleOffset(nx, nz) - 1.35;
    if (radial > maxR && radial > 1e-4) {
      nx = (nx / radial) * maxR;
      nz = (nz / radial) * maxR;
      b.vx *= 0.55;
      b.vz *= 0.55;
    }

    b.x = nx;
    b.z = nz;

    // 4 点 Gerstner 采样（与水体顶点 100% 同源）
    const hB = sampleGerstnerHeight(nx + fwdX * 0.85, nz + fwdZ * 0.85, this.time, this.waveScale, this.bayRadius);
    const hS = sampleGerstnerHeight(nx - fwdX * 0.85, nz - fwdZ * 0.85, this.time, this.waveScale, this.bayRadius);
    const hL = sampleGerstnerHeight(nx - rightX * 0.48, nz - rightZ * 0.48, this.time, this.waveScale, this.bayRadius);
    const hR = sampleGerstnerHeight(nx + rightX * 0.48, nz + rightZ * 0.48, this.time, this.waveScale, this.bayRadius);

    const avgY = (hB + hS + hL + hR) * 0.25;
    b.pitch += (Math.atan2(hS - hB, 1.70) - (b.speed / 6.2) * 0.08 - b.pitch) * Math.min(1, dt * 7.5);
    b.roll += (Math.atan2(hL - hR, 0.96) + steer * Math.min(1, Math.abs(b.speed) / 2.6) * 0.14 - b.roll) * Math.min(1, dt * 7.5);

    this.boatRoot.position.set(b.x, -0.14 + avgY, b.z);
    this.boatRoot.rotation.y = b.yaw;
    this.boatHull.rotation.x = b.pitch;
    this.boatHull.rotation.z = b.roll;
    if (this.flagNode) this.flagNode.rotation.y = Math.sin(this.time * 5.8) * 0.24;

    // 如果在船上，把主角放到船甲板上站立（追拍视角可见小将站在船上！）
    if (this.sailing && this.sailorChar) {
      this.sailorChar.setPosition(this.cx + b.x, this.cz + b.z);
      this.sailorChar.faceTowards(fwdX, fwdZ);
    }

    // 漂浮浮标与海面足球
    for (const fl of this.floaters) {
      const dx = fl.x - b.x;
      const dz = fl.z - b.z;
      const d = Math.hypot(dx, dz);
      if (d < fl.r + 0.82 && d > 1e-4) {
        fl.vx += (dx / d) * (2.6 + Math.abs(b.speed) * 0.65);
        fl.vz += (dz / d) * (2.6 + Math.abs(b.speed) * 0.65);
        this.wakeSystem?.spawnRipple(fl.x, fl.z, 1.8, 0.95, 2.2);
      }
      if (fl.kind === 'buoy') {
        fl.vx += (fl.homeX - fl.x) * 1.4 * dt;
        fl.vz += (fl.homeZ - fl.z) * 1.4 * dt;
      }
      fl.vx *= Math.exp(-2.2 * dt);
      fl.vz *= Math.exp(-2.2 * dt);
      fl.x += fl.vx * dt;
      fl.z += fl.vz * dt;
      const wy = sampleGerstnerHeight(fl.x, fl.z, this.time, this.waveScale, this.bayRadius);
      fl.mesh.position.set(fl.x, -0.10 + wy, fl.z);
    }
  }

  setDetailLevel(factor = 1) {
    const f = THREE.MathUtils.clamp(factor, 0, 1);
    const show = f > 0.20;
    if (this.beaconBeam) this.beaconBeam.visible = true;
    if (this.dockDetails) this.dockDetails.forEach((d, i) => { d.visible = i < 3 ? true : show; });
    this.floaters.forEach((fl) => { fl.mesh.visible = true; });
    this.gulls.forEach((g) => { g.group.visible = true; });
  }
}
