// ============================================================================
// 全民共创 · 造梦空间 × 军工文创露营地（dreamSpaceScene.js）
// 拆件融合自 12.7 军工联名参考：
//   - 彻底去除 11.8×11.8 方形大底板与面向主路的封闭硬围栏！自然落于 districtGrounds 暖沙软垫
//   - 左后：迷彩掀起式露营大帐篷；左前：原木衣架与军工展示箱（4 件可点击 360° 预览文创单品）
//   - 右后：全民共创积木沙盘桌（点击随机拼搭 4 套球迷微缩展位）
//   - 右前：队史线索投稿复古小邮箱（红旗立起 + 封蜡信件飞入）+ 纸飞机飞往北环 2020–2022 空白站台
// ============================================================================
import * as THREE from 'three';
import {
  clayMat, makeCrayonPadSprite, makePortalArrow,
  CartridgeAnimator, registerGrowSteps,
} from './clayHelpers.js';
import {
  buildGlampingTentProp, buildMerchDisplaySetProp,
  buildBlockSandboxTableProp, buildHistoryMailboxProp,
} from './dream/dreamProps.js';
import { sfx } from '../audio.js';
import { getStoryDialogueUI } from '../ui/dialogueBox.js';

export class DreamSpaceScene {
  constructor(scene, world, cx = 3.4, cz = 21.4, { rotDeg = 0, scale = 1.0, buildSpeed = 1.0 } = {}) {
    this.scene = scene;
    this.world = world;
    this.cx = cx;
    this.cz = cz;
    this.rotY = THREE.MathUtils.degToRad(-rotDeg);
    this.scale = scale;
    this.buildSpeed = buildSpeed;
    this.state = 'dormant';
    this.time = 0;
    this.buildTime = 0;

    this.root = new THREE.Group();
    this.root.position.set(cx, 0, cz);
    this.root.rotation.y = this.rotY;
    this.house = new THREE.Group();
    this.house.scale.setScalar(scale);
    this.root.add(this.house);
    this.scene.add(this.root);

    this.anim = new CartridgeAnimator(this);
    this.clickables = [];
    this.portalArrow = null;
    this.portalHit = null;
    this.tent = null;
    this.merchSet = null;
    this.sandbox = null;
    this.mailbox = null;
    this.planes = [];
    this.planeCurve = null;

    this.colliders = [
      { x: cx, z: cz, r: 1.75 * scale, enabled: false, lx: -1.85, lz: -1.55 },
      { x: cx, z: cz, r: 1.35 * scale, enabled: false, lx: 2.15, lz: -0.95 },
    ];
    this.colliders.forEach((c) => world?.circles?.push(c));
  }

  get standSpot() {
    const local = new THREE.Vector3(0, 0, -4.4).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rotY);
    return new THREE.Vector3(this.cx + local.x, 0, this.cz + local.z);
  }

  get focusTarget() {
    return new THREE.Vector3(this.cx, 1.3 * this.scale, this.cz);
  }

  syncColliders(enabled) {
    this.colliders.forEach((c, idx) => {
      const wp = new THREE.Vector3(c.lx * this.scale, 0, c.lz * this.scale)
        .applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rotY);
      c.x = this.cx + wp.x;
      c.z = this.cz + wp.z;
      c.r = (idx === 0 ? 1.75 : 1.35) * this.scale;
      c.enabled = enabled;
    });
  }

  async init() {
    // 柔边暖沙蜡笔垫（自然融入 districtGrounds，彻底废除方形硬底板）
    this.root.add(makeCrayonPadSprite(5.1, '#EFE6D2', 606));
    this.portalArrow = makePortalArrow(1.25);
    this.root.add(this.portalArrow);

    this.portalHit = new THREE.Mesh(
      new THREE.CylinderGeometry(2.8, 2.8, 2.2, 16),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.portalHit.position.y = 1.0;
    this.root.add(this.portalHit);

    // 1. 左后：军工文创迷彩露营大帐篷
    this.tent = buildGlampingTentProp();
    this.tent.position.set(-1.85, 0, -1.55);
    this.tent.rotation.y = 0.28;
    this.tent.userData.growStep = 0;
    this.house.add(this.tent);
    this.clickables.push(this.tent.userData.hitMesh);

    // 2. 右后：全民共创积木沙盘拼搭桌
    this.sandbox = buildBlockSandboxTableProp();
    this.sandbox.position.set(2.10, 0, -0.95);
    this.sandbox.rotation.y = -0.22;
    this.sandbox.userData.growStep = 1;
    this.house.add(this.sandbox);
    this.clickables.push(this.sandbox.userData.hitMesh);

    // 3. 左前：原木挂衣架 + 军工展示木箱（球衣 / T恤 / 棒球帽 / 10TH 托特包）
    this.merchSet = buildMerchDisplaySetProp();
    this.merchSet.position.set(-2.05, 0, 1.85);
    this.merchSet.rotation.y = 0.22;
    this.merchSet.userData.growStep = 2;
    this.house.add(this.merchSet);
    this.clickables.push(...this.merchSet.userData.hitMeshes);

    // 4. 右前：队史线索投稿小邮箱
    this.mailbox = buildHistoryMailboxProp();
    this.mailbox.position.set(2.30, 0, 2.20);
    this.mailbox.rotation.y = -0.32;
    this.mailbox.userData.growStep = 3;
    this.house.add(this.mailbox);
    this.clickables.push(this.mailbox.userData.hitMesh);

    // 5. 中央木桩营地灯小茶几
    const stumpGroup = new THREE.Group();
    stumpGroup.position.set(0.22, 0, 1.42);
    stumpGroup.userData.growStep = 4;
    const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.34, 14), clayMat(0xB68B60, 0.86));
    stump.position.y = 0.17;
    const lantern = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.10, 0.12, 6, 10),
      new THREE.MeshStandardMaterial({ color: 0xFFF3C8, emissive: 0xFFB84D, emissiveIntensity: 0.58, roughness: 0.5 })
    );
    lantern.position.y = 0.45;
    stumpGroup.add(stump, lantern);
    this.house.add(stumpGroup);

    // 6. 纸飞机从线索邮箱飞往北环 2020–2022 空白站台
    this.planeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(this.cx + 2.3, 1.9, this.cz + 2.0),
      new THREE.Vector3(2.0, 7.2, 6.0),
      new THREE.Vector3(-1.5, 9.8, -10.5),
      new THREE.Vector3(0, 4.0, -31.0),
    ]);
    const pg = new THREE.ConeGeometry(0.24, 0.72, 3);
    pg.rotateX(Math.PI / 2);
    pg.scale(1, 0.28, 1);
    const pMat = clayMat(0xFFFFFF, 0.82);
    for (let k = 0; k < 3; k++) {
      const pm = new THREE.Mesh(pg, pMat);
      pm.visible = false;
      this.scene.add(pm);
      this.planes.push({ mesh: pm, u: k / 3 });
    }

    registerGrowSteps(this.anim, this.house, { stepInterval: 0.085, landmarkMaxStep: 1 });
  }

  triggerBuild() {
    this.anim.triggerBuild(() => sfx.rise?.());
  }

  triggerCollapse() {}

  replayBuild(speed = this.buildSpeed) {
    this.buildSpeed = speed;
    this.state = 'dormant';
    this.triggerBuild();
  }

  forceBuilt() {
    this.anim.forceBuilt();
  }

  handleClick(hitObj) {
    if (this.state === 'dormant') {
      this.triggerBuild();
      return true;
    }
    const act = hitObj?.userData?.dreamAction;
    if (act === 'sandbox') {
      const bpName = this.sandbox?.userData?.buildNext?.() || '球迷微缩展位';
      sfx.clack?.(2);
      getStoryDialogueUI().showDialogue({
        speaker: '全民共创 · 积木沙盘拼搭桌',
        speakerColor: '#4E82B4',
        html: `拼搭完成！<b>${bpName}</b> 已落座沙盘！继续点击沙盘桌可随机切换 4 套球迷共创蓝图。`,
        hint: '点击继续漫步 ▼',
      });
      return true;
    }
    if (act === 'mailbox') {
      const cnt = this.mailbox?.userData?.sendClue?.() || 13;
      sfx.treasure?.();
      getStoryDialogueUI().showDialogue({
        speaker: '队史线索投稿小邮箱',
        speakerColor: '#C9543D',
        html: `已投递第 <b>${cnt}</b> 封队史线索明信片！纸飞机正载着球迷记忆飞往北环 <b>2020–2022 空白站台</b>补全十年故事。`,
        hint: '点击继续漫步 ▼',
      });
      return true;
    }
    if (act === 'merch_item' && hitObj.userData.merchItem) {
      const res = this.merchSet?.userData?.selectItem?.(hitObj.userData.merchItem);
      sfx.pop?.(2);
      if (res?.active) {
        getStoryDialogueUI().showDialogue({
          speaker: `军工文创快闪 · ${res.title}`,
          speakerColor: '#5D7053',
          html: `正在 360° 悬浮展示 <b>${res.title}</b>！点击其他挂架或展示箱单品即可切换预览。`,
          hint: '点击继续漫步 ▼',
        });
      }
      return true;
    }
    if (act === 'tent') {
      this.tent?.userData?.bounce?.();
      sfx.boing?.(1);
      getStoryDialogueUI().showDialogue({
        speaker: '军工文创快闪大帐篷',
        speakerColor: '#5D7053',
        html: '暖沙迷彩绿 × 卡其帆布露营大帐篷！营地内汇集十周年文创联名展示架、全民共创积木沙盘桌与 2020–2022 队史线索邮箱。',
        hint: '点击继续漫步 ▼',
      });
      return true;
    }
    sfx.pop?.(2);
    this.tent?.userData?.bounce?.();
    getStoryDialogueUI().showDialogue({
      speaker: '全民共创 · 造梦空间',
      speakerColor: '#4E82B4',
      html: '点击<b>积木沙盘桌</b>随机拼搭球迷作品、点击<b>衣架/木箱</b> 360° 欣赏军工文创单品，或点击<b>队史线索邮箱</b>放飞纸飞机补全 2020–2022 记忆！',
      hint: '点击继续漫步 ▼',
    });
    return true;
  }

  update(dt) {
    this.time += dt;
    this.root.position.set(this.cx, 0, this.cz);
    this.root.rotation.y = this.rotY;
    this.house.scale.setScalar(this.scale);
    this.syncColliders(this.state === 'building' || this.state === 'ready');
    this.anim.step(dt, (i) => sfx.clack?.(i));

    this.tent?.userData?.update?.(dt, this.time);
    this.merchSet?.userData?.update?.(dt);
    this.sandbox?.userData?.update?.(dt);
    this.mailbox?.userData?.update?.(dt);

    const showPlanes = this.state === 'ready';
    this.planes.forEach((pl) => {
      pl.mesh.visible = showPlanes;
      if (!showPlanes || !this.planeCurve) return;
      pl.u = (pl.u + dt * 0.085) % 1;
      const p = this.planeCurve.getPointAt(pl.u);
      const nx = this.planeCurve.getPointAt((pl.u + 0.02) % 1);
      pl.mesh.position.copy(p);
      pl.mesh.lookAt(nx);
    });
    return null;
  }
}
