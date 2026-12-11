// ============================================================================
// externalModelProtocol.js — Studio 外部 GLB 状态驱动动态交互协议装配器
// 支持：
//   1. 状态动画：idle（循环）、active（触发后回退 idle）、toggle_on / toggle_off（双态切换）
//   2. 灯效：FX_LIGHT_*（切换网格 emissiveIntensity）
//   3. 聚光锥：ANCHOR_SPOTLIGHT_*（在锚点生成/开关半透明聚光锥，读取 extras.color/height/radius/opacity）
//   4. 礼花与音效：ANCHOR_CONFETTI_*（点击在世界坐标爆发彩纸粒子与欢呼音效）
//   5. 局部旋转：SPIN_X_* / SPIN_Y_* / SPIN_Z_*（读取 extras.speed 与 trigger: 'click' | 'always'）
//   6. 落座打卡：SEAT_*（点击或靠近按 E 落座，平滑吸附至锚点位置与 +Z 朝向）
//   7. 相机视角联动：CAM_FOCUS_* / CAM_LOOKAT_* / extras.camera（临时聚焦并支持自动/手动释放）
// ============================================================================
import * as THREE from 'three';

const _tmpVec = new THREE.Vector3();
const _tmpVec2 = new THREE.Vector3();
const _tmpQuat = new THREE.Quaternion();
const _tmpBox = new THREE.Box3();

function parseColor(val, fallback = 0xffe699) {
  if (val == null) return fallback;
  try {
    return new THREE.Color(val).getHex();
  } catch (_) {
    return fallback;
  }
}

function findClipByNames(clips, names) {
  if (!Array.isArray(clips) || clips.length === 0) return null;
  const lowerSet = new Set(names.map((n) => n.toLowerCase()));
  for (const clip of clips) {
    const cname = (clip.name || '').trim().toLowerCase();
    if (lowerSet.has(cname)) return clip;
  }
  for (const clip of clips) {
    const cname = (clip.name || '').trim().toLowerCase();
    for (const target of lowerSet) {
      if (cname.endsWith(`_${target}`) || cname.endsWith(`.${target}`) || cname.startsWith(`${target}_`)) {
        return clip;
      }
    }
  }
  return null;
}

function normalizeCameraSpec(rawCam, fallbackTargetNode, lookAtNode, wrapper) {
  const cfg = rawCam && typeof rawCam === 'object' ? rawCam : {};
  const offset = Array.isArray(cfg.offset) && cfg.offset.length >= 3
    ? [Number(cfg.offset[0]) || 0, Number(cfg.offset[1]) || 0, Number(cfg.offset[2]) || 0]
    : [0, 0.5, 0];

  return {
    pitchDeg: Number.isFinite(Number(cfg.pitchDeg)) ? Number(cfg.pitchDeg) : 40,
    yawDeg: Number.isFinite(Number(cfg.yawDeg)) ? Number(cfg.yawDeg) : null,
    zoom: Number.isFinite(Number(cfg.zoom)) ? THREE.MathUtils.clamp(Number(cfg.zoom), 0.45, 2.2) : 1.28,
    duration: Number.isFinite(Number(cfg.duration)) ? THREE.MathUtils.clamp(Number(cfg.duration), 0.8, 12.0) : 3.2,
    damp: Number.isFinite(Number(cfg.damp)) ? Number(cfg.damp) : 5.2,
    offset,
    focusNode: fallbackTargetNode || null,
    lookAtNode: lookAtNode || null,
    wrapper,
  };
}

function computeCameraTargetWorld(camSpec) {
  const out = new THREE.Vector3();
  if (camSpec.lookAtNode) {
    camSpec.lookAtNode.getWorldPosition(out);
  } else if (camSpec.focusNode) {
    camSpec.focusNode.getWorldPosition(out);
  } else if (camSpec.wrapper) {
    _tmpBox.setFromObject(camSpec.wrapper);
    if (!_tmpBox.isEmpty()) {
      _tmpBox.getCenter(out);
    } else {
      camSpec.wrapper.getWorldPosition(out);
    }
  }
  out.x += camSpec.offset[0];
  out.y += camSpec.offset[1];
  out.z += camSpec.offset[2];
  return out;
}

function collectMeshSubtree(node, outList) {
  node.traverse((child) => {
    if (child.isMesh && !child.userData?.ignoreProtocolRaycast) {
      outList.push(child);
    }
  });
}

export function assembleExternalModelProtocol(wrapper, raw, gltf, { id = '' } = {}) {
  const clips = Array.isArray(gltf?.animations) ? gltf.animations : [];
  let mixer = null;
  let idleAction = null;
  let activeAction = null;
  let toggleOnAction = null;
  let toggleOffAction = null;

  if (clips.length > 0) {
    mixer = new THREE.AnimationMixer(raw);
    const idleClip = findClipByNames(clips, ['idle']);
    const activeClip = findClipByNames(clips, ['active']);
    const toggleOnClip = findClipByNames(clips, ['toggle_on', 'on', 'open']);
    const toggleOffClip = findClipByNames(clips, ['toggle_off', 'off', 'close']);

    if (idleClip) {
      idleAction = mixer.clipAction(idleClip);
      idleAction.setLoop(THREE.LoopRepeat, Infinity);
      idleAction.play();
    } else if (!activeClip && !toggleOnClip && !toggleOffClip && clips[0]) {
      // 通用带单一动画的外部 GLB 默认按 idle 循环播放
      idleAction = mixer.clipAction(clips[0]);
      idleAction.setLoop(THREE.LoopRepeat, Infinity);
      idleAction.play();
    }

    if (activeClip) {
      activeAction = mixer.clipAction(activeClip);
      activeAction.setLoop(THREE.LoopOnce, 1);
      activeAction.clampWhenFinished = false;
    }
    if (toggleOnClip) {
      toggleOnAction = mixer.clipAction(toggleOnClip);
      toggleOnAction.setLoop(THREE.LoopOnce, 1);
      toggleOnAction.clampWhenFinished = true;
    }
    if (toggleOffClip) {
      toggleOffAction = mixer.clipAction(toggleOffClip);
      toggleOffAction.setLoop(THREE.LoopOnce, 1);
      toggleOffAction.clampWhenFinished = true;
    }
  }

  const fxLights = [];
  const spotlightAnchors = [];
  const spotlights = [];
  const confettiAnchors = [];
  const spinners = [];
  const seats = [];
  const camFocusNodes = [];
  let camLookAtNode = null;
  const clickMeshes = [];
  const ownedGeometries = [];
  const ownedMaterials = [];
  const seenFxMeshes = new Set();

  raw.traverse((node) => {
    const name = node.name || '';
    const ud = node.userData || {};

    // 1. FX_LIGHT_*
    if (/^FX_LIGHT_/i.test(name)) {
      const meshes = [];
      collectMeshSubtree(node, meshes);
      for (const m of meshes) {
        if (seenFxMeshes.has(m)) continue;
        seenFxMeshes.add(m);
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        const cloned = mats.map((mat) => {
          if (!mat) return mat;
          const c = mat.clone();
          ownedMaterials.push(c);
          return c;
        });
        m.material = Array.isArray(m.material) ? cloned : cloned[0];
        for (const mat of cloned) {
          if (!mat || !('emissive' in mat)) continue;
          const colorHex = parseColor(ud.color, null);
          if (colorHex !== null) {
            mat.emissive.setHex(colorHex);
          } else if (mat.emissive.getHex() === 0x000000) {
            mat.emissive.setHex(0xffe49e);
          }
          const baseOff = Number.isFinite(Number(ud.offIntensity)) ? Number(ud.offIntensity) : 0.08;
          const onVal = Number.isFinite(Number(ud.emissiveIntensity))
            ? Number(ud.emissiveIntensity)
            : (Number.isFinite(Number(ud.intensity)) ? Number(ud.intensity) : 1.75);
          mat.emissiveIntensity = ud.alwaysOn ? onVal : baseOff;
          fxLights.push({
            node,
            mesh: m,
            material: mat,
            offIntensity: baseOff,
            onIntensity: onVal,
            alwaysOn: Boolean(ud.alwaysOn),
          });
        }
      }
    }

    // 2. ANCHOR_SPOTLIGHT_*（先收集锚点，遍历结束后再挂载光锥避免修改遍历树）
    if (/^ANCHOR_SPOTLIGHT_/i.test(name)) {
      spotlightAnchors.push({ node, ud });
    }

    // 3. ANCHOR_CONFETTI_*
    if (/^ANCHOR_CONFETTI_/i.test(name)) {
      confettiAnchors.push({
        node,
        count: THREE.MathUtils.clamp(Number(ud.count) || 22, 6, 48),
      });
    }

    // 4. SPIN_X_* / SPIN_Y_* / SPIN_Z_*
    const spinMatch = /^SPIN_([XYZ])_/i.exec(name);
    if (spinMatch) {
      const axis = spinMatch[1].toLowerCase();
      const speed = Number.isFinite(Number(ud.speed)) ? Number(ud.speed) : 1.6;
      const trigger = String(ud.trigger || 'always').toLowerCase() === 'click' ? 'click' : 'always';
      spinners.push({
        node,
        axis,
        speed,
        trigger,
        active: trigger === 'always',
      });
    }

    // 5. SEAT_*
    if (/^SEAT_/i.test(name)) {
      seats.push({
        node,
        label: typeof ud.label === 'string' && ud.label.trim() ? ud.label.trim() : '打卡落座',
        seatOffsetY: Number.isFinite(Number(ud.seatOffsetY)) ? Number(ud.seatOffsetY) : 0.24,
      });
    }

    // 6. CAM_FOCUS_* / CAM_LOOKAT_* / extras.camera
    if (/^CAM_FOCUS_/i.test(name)) {
      camFocusNodes.push({ node, rawCam: ud.camera || ud });
    } else if (/^CAM_LOOKAT_/i.test(name)) {
      camLookAtNode = node;
    } else if (ud.camera && typeof ud.camera === 'object') {
      camFocusNodes.push({ node, rawCam: ud.camera });
    }
  });

  // 遍历结束后再在 ANCHOR_SPOTLIGHT_* 锚点挂载半透明聚光锥
  for (const { node, ud } of spotlightAnchors) {
    const colorHex = parseColor(ud.color, 0xffe699);
    const height = THREE.MathUtils.clamp(Number(ud.height) || 3.2, 0.5, 16);
    const radius = THREE.MathUtils.clamp(Number(ud.radius) || 1.25, 0.2, 8);
    const opacity = THREE.MathUtils.clamp(Number(ud.opacity) || 0.28, 0.05, 0.85);
    const alwaysOn = Boolean(ud.alwaysOn);

    const coneGeo = new THREE.ConeGeometry(radius, height, 20, 1, true);
    const coneMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    ownedGeometries.push(coneGeo);
    ownedMaterials.push(coneMat);

    const cone = new THREE.Mesh(coneGeo, coneMat);
    cone.name = 'ProtocolSpotlightCone';
    cone.position.set(0, -height * 0.5, 0);
    cone.castShadow = false;
    cone.receiveShadow = false;
    cone.visible = alwaysOn;
    cone.userData.ignoreProtocolRaycast = true;
    node.add(cone);

    spotlights.push({
      node,
      cone,
      material: coneMat,
      baseOpacity: opacity,
      alwaysOn,
    });
  }

  // 汇总相机聚焦配置
  let cameraSpec = null;
  if (camFocusNodes.length > 0) {
    const primary = camFocusNodes[0];
    cameraSpec = normalizeCameraSpec(primary.rawCam, primary.node, camLookAtNode, wrapper);
  } else if (raw.userData?.camera && typeof raw.userData.camera === 'object') {
    cameraSpec = normalizeCameraSpec(raw.userData.camera, null, camLookAtNode, wrapper);
  } else if (camLookAtNode) {
    cameraSpec = normalizeCameraSpec({}, null, camLookAtNode, wrapper);
  }

  const hasClickSpinners = spinners.some((s) => s.trigger === 'click');
  const isToggleMode = Boolean(toggleOnAction || toggleOffAction);
  const isActiveMode = Boolean(activeAction);
  const isPureToggleFx = !isToggleMode && !isActiveMode && (fxLights.length > 0 || spotlights.length > 0 || hasClickSpinners);

  const hasInteractions = Boolean(
    isActiveMode ||
    isToggleMode ||
    fxLights.length > 0 ||
    spotlights.length > 0 ||
    confettiAnchors.length > 0 ||
    hasClickSpinners ||
    seats.length > 0 ||
    cameraSpec
  );

  // 仅当模型具备交互协议时收集可点击网格
  if (hasInteractions) {
    raw.traverse((o) => {
      if (o.isMesh && !o.userData?.ignoreProtocolRaycast) {
        clickMeshes.push(o);
      }
    });
  }

  let state = 'idle'; // 'idle' | 'active' | 'on' | 'off'
  let toggled = false;
  let activeRevertT = 0;
  let elapsed = 0;
  let disposed = false;

  function applyVisualState() {
    const lit = state === 'active' || state === 'on' || toggled;
    for (const fl of fxLights) {
      if (fl.alwaysOn) {
        fl.material.emissiveIntensity = fl.onIntensity;
      } else {
        fl.material.emissiveIntensity = lit ? fl.onIntensity : fl.offIntensity;
      }
    }
    for (const sp of spotlights) {
      sp.cone.visible = sp.alwaysOn || lit;
    }
    for (const sn of spinners) {
      if (sn.trigger === 'click') {
        sn.active = lit;
      }
    }
  }

  function revertToIdle() {
    if (state !== 'active') return;
    state = 'idle';
    activeRevertT = 0;
    if (idleAction && activeAction) {
      idleAction.reset().play();
      activeAction.crossFadeTo(idleAction, 0.26, false);
    } else if (activeAction) {
      activeAction.fadeOut(0.24);
    }
    applyVisualState();
  }

  function triggerConfetti(ctx) {
    if (!confettiAnchors.length) return false;
    wrapper.updateMatrixWorld(true);
    for (const ca of confettiAnchors) {
      ca.node.getWorldPosition(_tmpVec);
      ctx?.burstConfetti?.(_tmpVec.x, _tmpVec.y, _tmpVec.z, ca.count);
    }
    ctx?.playSfx?.('confetti');
    return true;
  }

  function triggerCameraFocus(ctx, hitNode) {
    let spec = cameraSpec;
    // 如果命中的子节点或其祖先携带了专属 extras.camera，优先使用它
    let cur = hitNode;
    while (cur && cur !== wrapper) {
      if (cur.userData?.camera && typeof cur.userData.camera === 'object') {
        spec = normalizeCameraSpec(cur.userData.camera, cur, camLookAtNode, wrapper);
        break;
      }
      cur = cur.parent;
    }
    if (!spec) return false;
    wrapper.updateMatrixWorld(true);
    const target = computeCameraTargetWorld(spec);
    ctx?.requestCameraFocus?.({
      propId: controller.id,
      target,
      pitchDeg: spec.pitchDeg,
      yawDeg: spec.yawDeg,
      zoom: spec.zoom,
      duration: spec.duration,
      damp: spec.damp,
    });
    return true;
  }

  function findSeatForHit(hitObject) {
    if (!seats.length) return null;
    // 优先检查点击对象是否位于某个 SEAT_* 子树中
    let cur = hitObject;
    while (cur && cur !== wrapper) {
      const matched = seats.find((s) => s.node === cur);
      if (matched) return matched;
      cur = cur.parent;
    }
    // 若模型仅提供落座功能（无动画/灯光/礼花），点击任意部位均可触发最近座位
    const onlySeat = !isActiveMode && !isToggleMode && !fxLights.length && !spotlights.length && !confettiAnchors.length && !hasClickSpinners;
    return onlySeat ? seats[0] : null;
  }

  function getSeatPose(seatEntry) {
    wrapper.updateMatrixWorld(true);
    const pos = new THREE.Vector3();
    seatEntry.node.getWorldPosition(pos);
    seatEntry.node.getWorldQuaternion(_tmpQuat);
    const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(_tmpQuat);
    fwd.y = 0;
    if (fwd.lengthSq() < 1e-5) fwd.set(0, 0, 1);
    else fwd.normalize();
    return {
      propId: controller.id,
      seatNode: seatEntry.node,
      label: seatEntry.label,
      seatOffsetY: seatEntry.seatOffsetY,
      position: pos,
      forward: fwd,
      heading: Math.atan2(fwd.x, fwd.z),
    };
  }

  const controller = {
    id,
    wrapper,
    raw,
    hasInteractions,
    clickMeshes,
    get state() { return state; },
    get toggled() { return toggled; },
    get summary() {
      return {
        animations: clips.map((c) => c.name || 'unnamed'),
        hasIdle: Boolean(idleAction),
        hasActive: Boolean(activeAction),
        hasToggle: isToggleMode,
        fxLights: fxLights.length,
        spotlights: spotlights.length,
        confetti: confettiAnchors.length,
        spinners: spinners.length,
        seats: seats.length,
        hasCameraFocus: Boolean(cameraSpec),
      };
    },

    setId(nextId) {
      controller.id = nextId;
    },

    getNearestSeat(worldPos, maxDist = 2.6) {
      if (disposed || !wrapper.visible || !seats.length || !worldPos) return null;
      wrapper.updateMatrixWorld(true);
      let best = null;
      let bestDist = maxDist;
      for (const s of seats) {
        s.node.getWorldPosition(_tmpVec2);
        const d = Math.hypot(worldPos.x - _tmpVec2.x, worldPos.z - _tmpVec2.z);
        if (d < bestDist) {
          bestDist = d;
          best = s;
        }
      }
      if (!best) return null;
      return { ...getSeatPose(best), dist: bestDist };
    },

    handleClick(hitObject, ctx = {}) {
      if (disposed || !hasInteractions || !wrapper.visible) return false;

      // 若点击的是 SEAT_* 节点（或纯座位道具），执行落座
      const seatHit = findSeatForHit(hitObject);
      if (seatHit && ctx.sitOnSeat) {
        const pose = getSeatPose(seatHit);
        ctx.sitOnSeat(pose);
        triggerCameraFocus(ctx, seatHit.node);
        return true;
      }

      if (isToggleMode) {
        toggled = !toggled;
        state = toggled ? 'on' : 'off';
        if (toggled) {
          if (toggleOnAction) {
            toggleOnAction.reset();
            toggleOnAction.timeScale = 1;
            toggleOnAction.play();
            if (toggleOffAction?.isRunning()) toggleOffAction.crossFadeTo(toggleOnAction, 0.2, false);
            else if (idleAction?.isRunning()) idleAction.crossFadeTo(toggleOnAction, 0.2, false);
          }
          ctx.playSfx?.('toggleOn');
          triggerConfetti(ctx);
          triggerCameraFocus(ctx, hitObject);
        } else {
          if (toggleOffAction) {
            toggleOffAction.reset().play();
            if (toggleOnAction?.isRunning()) toggleOnAction.crossFadeTo(toggleOffAction, 0.2, false);
          } else if (idleAction) {
            idleAction.reset().play();
            if (toggleOnAction?.isRunning()) toggleOnAction.crossFadeTo(idleAction, 0.2, false);
          } else if (toggleOnAction) {
            toggleOnAction.paused = false;
            toggleOnAction.timeScale = -1;
            toggleOnAction.play();
          }
          ctx.playSfx?.('toggleOff');
          ctx.releaseCameraFocus?.(controller.id);
        }
        applyVisualState();
        return true;
      }

      if (isActiveMode) {
        state = 'active';
        const clip = activeAction.getClip();
        const dur = Math.max(0.6, clip?.duration || 1.2);
        activeAction.reset();
        activeAction.setLoop(THREE.LoopOnce, 1);
        activeAction.clampWhenFinished = false;
        activeAction.play();
        if (idleAction) {
          idleAction.crossFadeTo(activeAction, 0.16, false);
        }
        activeRevertT = dur;
        applyVisualState();
        const burst = triggerConfetti(ctx);
        if (!burst) ctx.playSfx?.('active');
        triggerCameraFocus(ctx, hitObject);
        return true;
      }

      if (isPureToggleFx) {
        toggled = !toggled;
        state = toggled ? 'on' : 'off';
        applyVisualState();
        if (toggled) {
          const burst = triggerConfetti(ctx);
          if (!burst) ctx.playSfx?.('toggleOn');
          triggerCameraFocus(ctx, hitObject);
        } else {
          ctx.playSfx?.('toggleOff');
          ctx.releaseCameraFocus?.(controller.id);
        }
        return true;
      }

      // 纯礼花或纯相机聚焦道具
      let handled = false;
      if (confettiAnchors.length) {
        triggerConfetti(ctx);
        handled = true;
      }
      if (cameraSpec) {
        triggerCameraFocus(ctx, hitObject);
        if (!handled) ctx.playSfx?.('active');
        handled = true;
      }
      return handled;
    },

    update(dt) {
      if (disposed || !wrapper.visible) return;
      elapsed += dt;

      if (mixer) {
        mixer.update(dt);
      }

      if (activeRevertT > 0) {
        activeRevertT -= dt;
        if (activeRevertT <= 0) {
          revertToIdle();
        }
      }

      // 局部旋转部件驱动
      for (const sn of spinners) {
        if (!sn.active) continue;
        sn.node.rotation[sn.axis] += sn.speed * dt;
      }

      // 聚光锥轻微呼吸光感
      if (spotlights.length) {
        const pulse = 0.88 + 0.12 * Math.sin(elapsed * 3.2);
        for (const sp of spotlights) {
          if (sp.cone.visible) {
            sp.material.opacity = sp.baseOpacity * pulse;
          }
        }
      }
    },

    dispose() {
      if (disposed) return;
      disposed = true;
      if (mixer) {
        mixer.stopAllAction();
        mixer.uncacheRoot(raw);
        mixer = null;
      }
      for (const g of ownedGeometries) g.dispose?.();
      for (const m of ownedMaterials) m.dispose?.();
      ownedGeometries.length = 0;
      ownedMaterials.length = 0;
      clickMeshes.length = 0;
    },
  };

  applyVisualState();
  wrapper.userData.interactiveController = controller;
  return controller;
}
