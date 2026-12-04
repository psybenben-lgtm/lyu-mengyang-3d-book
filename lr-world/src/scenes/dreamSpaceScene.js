// ============================================================================
// 全民共创 · 造梦空间（dreamSpaceScene.js）
// 5×3 粉彩凸点积木地块 + 线索邮局（纸飞机飞往北环空白站台）+ 黄色小吊车 + 野餐垫
// ============================================================================
import * as THREE from 'three';
import {
  clayMat, roundedBoxGeo, makeSignTex, makeSignBoard,
  makeCrayonPadSprite, makePortalArrow, makeFlagMesh, CartridgeAnimator,
} from './clayHelpers.js';
import { sfx } from '../audio.js';
import { getStoryDialogueUI } from '../ui/dialogueBox.js';

export class DreamSpaceScene {
  constructor(scene, world, cx = 3.5, cz = 25.5, { rotDeg = 0, scale = 1.0, buildSpeed = 1.0 } = {}) {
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
    this.planes = [];
    this.planeCurve = null;
    this.holoPreview = null;
    this.collider = { x: cx - 5.4, z: cz - 1.2, r: 1.5 * scale, enabled: false, lx: -5.4, lz: -1.2 };
    world?.circles?.push(this.collider);
  }

  get standSpot() {
    const local = new THREE.Vector3(0, 0, -4.6).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rotY);
    return new THREE.Vector3(this.cx + local.x, 0, this.cz + local.z);
  }

  get focusTarget() {
    return new THREE.Vector3(this.cx, 1.3 * this.scale, this.cz);
  }

  syncColliders(enabled) {
    const wp = new THREE.Vector3(this.collider.lx * this.scale, 0, this.collider.lz * this.scale)
      .applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rotY);
    this.collider.x = this.cx + wp.x;
    this.collider.z = this.cz + wp.z;
    this.collider.r = 1.5 * this.scale;
    this.collider.enabled = enabled;
  }

  async init() {
    this.root.add(makeCrayonPadSprite(7.2, '#9DC3E0', 606, '全民共创 · 造梦空间'));
    this.portalArrow = makePortalArrow(1.25);
    this.root.add(this.portalArrow);

    this.portalHit = new THREE.Mesh(
      new THREE.CylinderGeometry(3.0, 3.0, 2.2, 16),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.portalHit.position.y = 1.0;
    this.root.add(this.portalHit);

    // 1. 积木拱门
    const arch = new THREE.Group();
    arch.position.set(0, 0, -3.8);
    const blkCols = [0xE0675A, 0xF2C866, 0x9DC3E0, 0x7FB7A8, 0xF2B6C6];
    [-1.4, 1.4].forEach((px, s) => {
      for (let k = 0; k < 5; k++) {
        const b = new THREE.Mesh(roundedBoxGeo(0.54, 0.40, 0.54, 0.06), clayMat(blkCols[(k + s * 2) % blkCols.length], 0.84));
        b.position.set(px, 0.20 + k * 0.40, 0);
        arch.add(b);
      }
    });
    for (let k = 0; k < 6; k++) {
      const b = new THREE.Mesh(roundedBoxGeo(0.56, 0.40, 0.56, 0.06), clayMat(blkCols[k % blkCols.length], 0.84));
      b.position.set(-1.38 + k * 0.55, 2.20, 0);
      arch.add(b);
    }
    const aSign = new THREE.Mesh(
      new THREE.PlaneGeometry(2.2, 0.72),
      new THREE.MeshBasicMaterial({
        map: makeSignTex(['造梦空间', '你搭的，就是小星球的一部分'], {
          w: 512, h: 170, bg: '#FCF8EE', fg: '#3554A8', border: '#9DC3E0', fs: 52, fs2: 24, radius: 16,
        }),
        toneMapped: false,
      })
    );
    aSign.position.set(0, 2.90, 0.22);
    arch.add(aSign);
    this.house.add(this.anim.reg(arch, 0.02, 0.44, 'pop'));

    // 2. 5×3 凸点积木地块
    const gridGrp = new THREE.Group();
    const padCols = [0xCFE3EF, 0xF7E3A8, 0xCDE7D6, 0xF4D3D9, 0xE3DAF0];
    const builds = { 0: 'stand', 2: 'wall', 4: 'flag', 6: 'case', 8: 'goal', 11: 'tree', 13: 'stand2' };
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 5; c++) {
        const idx = r * 5 + c;
        const x = -4.0 + c * 2.0;
        const z = -1.8 + r * 2.0;
        const cc = padCols[(c + r) % padCols.length];
        const tile = new THREE.Mesh(roundedBoxGeo(1.85, 0.18, 1.85, 0.06), clayMat(cc, 0.86));
        tile.position.set(x, 0.09, z);
        gridGrp.add(tile);

        const bt = builds[idx];
        if (!bt) {
          // 空地块「+」提示
          const p1 = new THREE.Mesh(roundedBoxGeo(0.75, 0.07, 0.18, 0.03), clayMat(0xFFFFFF, 0.8));
          const p2 = new THREE.Mesh(roundedBoxGeo(0.18, 0.07, 0.75, 0.03), clayMat(0xFFFFFF, 0.8));
          p1.position.set(x, 0.21, z);
          p2.position.set(x, 0.21, z);
          gridGrp.add(p1, p2);
        } else if (bt === 'stand' || bt === 'stand2') {
          for (let k = 0; k < 3; k++) {
            const st = new THREE.Mesh(roundedBoxGeo(1.4, 0.26, 0.42, 0.04), clayMat(k % 2 ? 0xFFFFFF : (bt === 'stand' ? 0xE0675A : 0x3554A8), 0.85));
            st.position.set(x, 0.30 + k * 0.26, z + 0.35 - k * 0.35);
            gridGrp.add(st);
          }
        } else if (bt === 'wall') {
          for (let k = 0; k < 4; k++) {
            for (let l = 0; l < 3; l++) {
              const bk = new THREE.Mesh(roundedBoxGeo(0.34, 0.26, 0.26, 0.04), clayMat(blkCols[(k + l) % blkCols.length], 0.85));
              bk.position.set(x - 0.54 + k * 0.36, 0.30 + l * 0.26, z);
              gridGrp.add(bk);
            }
          }
        } else if (bt === 'flag') {
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.5, 8), clayMat(0x7A6C60, 0.85));
          pole.position.set(x, 0.90, z);
          const fl = makeFlagMesh('pink', 0.65, 0.42);
          fl.position.set(x + 0.34, 1.42, z);
          gridGrp.add(pole, fl);
        } else if (bt === 'case') {
          const base = new THREE.Mesh(roundedBoxGeo(0.95, 0.48, 0.65, 0.06), clayMat(0xC99A6B, 0.86));
          base.position.set(x, 0.42, z);
          const ball = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), clayMat(0xFFFDF8, 0.78));
          ball.position.set(x, 0.84, z);
          gridGrp.add(base, ball);
        } else if (bt === 'goal') {
          [-0.55, 0.55].forEach((gx) => {
            const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.78, 8), clayMat(0xFFFFFF, 0.8));
            p.position.set(x + gx, 0.56, z);
            gridGrp.add(p);
          });
          const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.18, 8), clayMat(0xFFFFFF, 0.8));
          bar.rotation.z = Math.PI / 2;
          bar.position.set(x, 0.96, z);
          gridGrp.add(bar);
        } else {
          const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.14, 0.6, 8), clayMat(0xA87F5B, 0.86));
          tr.position.set(x, 0.48, z);
          const crown = new THREE.Mesh(new THREE.SphereGeometry(0.46, 12, 10), clayMat(0xF3BCC8, 0.84));
          crown.position.set(x, 1.0, z);
          gridGrp.add(tr, crown);
        }
      }
    }
    this.house.add(this.anim.reg(gridGrp, 0.16, 0.46, 'pop'));

    // 3. 线索邮局（西侧）+ 梦境投影仪与黄色小吊车（东侧）
    const postOffice = new THREE.Group();
    postOffice.position.set(-5.8, 0, -0.8);
    postOffice.rotation.y = 0.55;
    const poBody = new THREE.Mesh(roundedBoxGeo(2.0, 1.45, 1.6, 0.12), clayMat(0xFAF3E6, 0.86));
    poBody.position.y = 0.72;
    const poRoof = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.18, 1.85, 3, 1), clayMat(0xC94D40, 0.84));
    poRoof.rotation.z = Math.PI / 2;
    poRoof.rotation.x = Math.PI / 2;
    poRoof.scale.set(0.55, 1, 1);
    poRoof.position.y = 1.82;
    const poSign = new THREE.Mesh(
      new THREE.PlaneGeometry(1.35, 0.58),
      new THREE.MeshBasicMaterial({
        map: makeSignTex(['线索邮局', '纸飞机飞往空白站台'], { w: 360, h: 160, bg: '#FFF8EA', fs: 42, fs2: 24, radius: 14 }),
        toneMapped: false,
      })
    );
    poSign.position.set(0, 0.98, 0.82);
    const mailbox = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.85, 12), clayMat(0xE0675A, 0.84));
    mailbox.position.set(1.3, 0.42, 0.6);
    postOffice.add(poBody, poRoof, poSign, mailbox);
    this.house.add(this.anim.reg(postOffice, 0.30, 0.44, 'rise'));

    const craneGrp = new THREE.Group();
    craneGrp.position.set(5.8, 0, 1.6);
    craneGrp.rotation.y = -0.45;
    const cBase = new THREE.Mesh(roundedBoxGeo(0.9, 0.35, 0.9, 0.08), clayMat(0x3D3630, 0.86));
    cBase.position.y = 0.18;
    const cMast = new THREE.Mesh(roundedBoxGeo(0.26, 2.7, 0.26, 0.05), clayMat(0xF2C866, 0.82));
    cMast.position.y = 1.65;
    const cArm = new THREE.Mesh(roundedBoxGeo(2.5, 0.22, 0.22, 0.04), clayMat(0xF2C866, 0.82));
    cArm.position.set(-0.75, 2.95, 0);
    const cHook = new THREE.Mesh(roundedBoxGeo(0.34, 0.28, 0.34, 0.06), clayMat(0xE0675A, 0.82));
    cHook.position.set(-1.75, 1.9, 0);
    craneGrp.add(cBase, cMast, cArm, cHook);

    const holoMat = new THREE.MeshStandardMaterial({ color: 0xFFF3D6, transparent: true, opacity: 0.42, depthWrite: false });
    this.holoPreview = new THREE.Mesh(roundedBoxGeo(1.1, 0.45, 0.7, 0.06), holoMat);
    this.holoPreview.position.set(-0.2, 1.5, -2.5);
    craneGrp.add(this.holoPreview);
    this.house.add(this.anim.reg(craneGrp, 0.40, 0.46, 'pop'));

    // 纸飞机飞往北环 2020–2022 空白站台的弧线轨迹
    this.planeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(this.cx - 4.5, 2.2, this.cz - 1.0),
      new THREE.Vector3(-4, 7.5, 8),
      new THREE.Vector3(-2, 10.5, -10),
      new THREE.Vector3(0, 4.2, -31.5),
    ]);
    const pg = new THREE.ConeGeometry(0.28, 0.82, 3);
    pg.rotateX(Math.PI / 2);
    pg.scale(1, 0.28, 1);
    const pMat = clayMat(0xFFFFFF, 0.82);
    for (let k = 0; k < 3; k++) {
      const pm = new THREE.Mesh(pg, pMat);
      pm.visible = false;
      this.scene.add(pm);
      this.planes.push({ mesh: pm, u: k / 3 });
    }

    const hit = new THREE.Mesh(
      new THREE.BoxGeometry(11.5, 3.0, 7.5),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hit.position.y = 1.4;
    this.house.add(hit);
    this.clickables.push(hit);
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

  handleClick() {
    if (this.state === 'dormant') {
      this.triggerBuild();
      return true;
    }
    sfx.pop?.(2);
    getStoryDialogueUI().showDialogue({
      speaker: '全民共创 · 造梦空间',
      speakerColor: '#4E82B4',
      html: '这里是球迷共创后院：左侧<b>线索邮局</b>不断放飞纸飞机，飞往北环远征铁路的 <b>2020–2022 空白站台</b>补全队史；5×3 粉彩凸点积木地块可认领并拼接老看台、纪念墙与小旗帜！',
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

    if (this.holoPreview) {
      this.holoPreview.position.y = 1.45 + Math.sin(this.time * 2.2) * 0.14;
      this.holoPreview.rotation.y = this.time * 0.7;
    }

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
