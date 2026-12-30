import * as THREE from 'three';
import { blobShadowTexture, canvasTexture, rng } from '../textures.js';
import { sfx } from '../audio.js';
import { OUTFIT_SHOW_TIMING } from '../config/bookManifest.js';
import { OUTFITS, attachOutfits } from '../outfits.js';

const TAU = Math.PI * 2;
const ramp = THREE.MathUtils.smoothstep;
const {takeoff, revealStart, burst, revealEnd, land, duration} = OUTFIT_SHOW_TIMING;

function shirtSign(kit) {
  const canvas = document.createElement('canvas');
  canvas.width = 380;
  canvas.height = 250;
  const ctx = canvas.getContext('2d');
  ctx.save();
  ctx.translate(190, 14);
  const silhouette = new Path2D();
  silhouette.moveTo(-66, 5);
  silhouette.quadraticCurveTo(0, 38, 66, 5);
  for (const [x, y] of [[116, 24], [169, 78], [119, 122], [85, 99], [93, 221], [-93, 221], [-85, 99], [-119, 122], [-169, 78], [-116, 24]]) {
    silhouette.lineTo(x, y);
  }
  silhouette.closePath();
  ctx.save();
  ctx.clip(silhouette);
  ctx.fillStyle = kit.primary;
  ctx.fillRect(-185, 0, 370, 230);
  ctx.fillStyle = kit.secondary;
  if (kit.pattern === 1) {
    for (let i = -5; i < 6; i++) {
      const x = i * 43;
      ctx.beginPath();
      ctx.moveTo(x, 211);
      ctx.lineTo(x + 12, 129);
      ctx.lineTo(x + 67, 93);
      ctx.lineTo(x + 39, 154);
      ctx.lineTo(x + 35, 222);
      ctx.closePath();
      ctx.fill();
    }
  } else if (kit.pattern === 2) {
    ctx.fillRect(-52, 40, 27, 184);
    ctx.fillRect(-58, 50, 2, 164);
  } else {
    for (let x = -124; x < 146; x += 80) {
      if (kit.pattern === 4) {
        const band = ctx.createLinearGradient(x, 0, x + 49, 2);
        band.addColorStop(0, kit.primary);
        band.addColorStop(.32, kit.secondary);
        band.addColorStop(.76, kit.secondary);
        band.addColorStop(1, kit.primary);
        ctx.fillStyle = band;
        ctx.fillRect(x, 0, 49, 225);
      } else {
        ctx.fillStyle = kit.secondary;
        ctx.fillRect(x, 0, 36, 225);
        ctx.fillStyle = kit.trim;
        ctx.fillRect(x + 40, 0, 3, 225);
      }
    }
  }
  ctx.strokeStyle = kit.trim;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(-66, 11);
  ctx.quadraticCurveTo(0, 40, 66, 11);
  ctx.moveTo(-163, 78);
  ctx.lineTo(-124, 115);
  ctx.moveTo(163, 78);
  ctx.lineTo(124, 115);
  ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = '#FAF1D9';
  ctx.lineWidth = 12;
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.stroke(silhouette);
  ctx.restore();
  return canvasTexture(canvas);
}

function createStation(owner, cfg) {
  const kit = OUTFITS[cfg.id];
  const root = new THREE.Group();
  (owner.house || owner.root).add(root);
  root.name = 'outfit-' + cfg.id;
  root.position.set(cfg.x, .016, cfg.z);
  root.visible = false;

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(.61, .66, 56),
    new THREE.MeshBasicMaterial({color: kit.primary, transparent: true, opacity: .68, depthWrite: false, side: THREE.DoubleSide})
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = .022;
  ring.renderOrder = 5;
  root.add(ring);
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.38, 1.38),
    new THREE.MeshBasicMaterial({map: blobShadowTexture(), color: kit.secondary, opacity: .18, transparent: true, depthWrite: false})
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = .018;
  root.add(shadow);

  const sign = new THREE.Sprite(new THREE.SpriteMaterial({map: shirtSign(kit), transparent: true, depthWrite: false, depthTest: false}));
  sign.material.opacity = 0;
  const defaultSignAnchor = new THREE.Vector3(0, 1.06, -.36);
  sign.position.copy(defaultSignAnchor);
  sign.scale.set(.78, .51, 1);
  sign.renderOrder = 20;
  root.add(sign);
  const hit = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.42, 1.30), new THREE.MeshBasicMaterial({visible: false}));
  hit.position.set(0, .66, -.32);
  hit.userData.outfitId = cfg.id;
  root.add(hit);
  return {
    id: cfg.id,
    stage: cfg.stage,
    owner,
    root,
    hit,
    kit,
    sign,
    ring,
    shadow,
    signAnchor: defaultSignAnchor,
    stageY: 0,
    scale: 0,
  };
}

function confettiShape(star) {
  if (!star) return new THREE.PlaneGeometry(1, .64);
  const starPath = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 5 + Math.PI / 2;
    const radius = i % 2 ? .20 : .50;
    const x = Math.cos(a) * radius, y = Math.sin(a) * radius;
    if (i) starPath.lineTo(x, y);
    else starPath.moveTo(x, y);
  }
  starPath.closePath();
  return new THREE.ShapeGeometry(starPath);
}

function glintTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const glow = ctx.createRadialGradient(64, 64, 1, 64, 64, 61);
  glow.addColorStop(0, 'rgba(255,255,244,.93)');
  glow.addColorStop(.27, 'rgba(255,232,164,.57)');
  glow.addColorStop(1, 'rgba(255,217,126,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 128, 128);
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = i * TAU / 16;
    const r = i % 2 ? 8 : i % 4 ? 22 : 55;
    ctx.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fillStyle = '#FFF6CD';
  ctx.fill();
  return canvasTexture(canvas);
}

function makeGlint(root, map) {
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({map, depthWrite: false, toneMapped: false}));
  sprite.renderOrder = 18;
  root.add(sprite);
  return sprite;
}

function makeRibbon(root, glintMap) {
  const segments = 56;
  const pos = new THREE.BufferAttribute(new Float32Array(segments * 6), 3);
  pos.setUsage(THREE.DynamicDrawUsage);
  const uv = new Float32Array(segments * 4);
  const index = [];
  for (let i = 0; i < segments; i++) {
    const j = i * 2;
    const u = i / (segments - 1);
    uv.set([u, 0, u, 1], i * 4);
    if (i < segments - 1) index.push(j, j + 2, j + 1, j + 1, j + 2, j + 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', pos);
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(index);
  const uniforms = {uTint: {value: new THREE.Color()}, uOpacity: {value: 0}};
  const material = new THREE.ShaderMaterial({
    uniforms, side: THREE.DoubleSide, transparent: true, depthWrite: false, toneMapped: false,
    vertexShader: /* glsl */ `
      varying vec2 vRibbon;
      void main() {
        vRibbon = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vRibbon;
      uniform vec3 uTint;
      uniform float uOpacity;
      void main() {
        float edge = abs(vRibbon.y - .5) * 2.0;
        float core = 1.0 - smoothstep(.07, .24, edge);
        float alpha = smoothstep(0.0, .32, vRibbon.x) * (1.0 - smoothstep(.73, 1.0, edge));
        vec3 color = mix(uTint * .76, vec3(1.0, .86, .57), core * .93);
        gl_FragColor = vec4(color, alpha * uOpacity);
        #include <colorspace_fragment>
      }
    `,
  });
  const mesh = new THREE.Mesh(geo, material);
  mesh.frustumCulled = false;
  root.add(mesh);
  return {mesh, pos, segments, head: makeGlint(root, glintMap)};
}

function makePulse(root, start, life, startRadius, endRadius, width) {
  const material = new THREE.MeshBasicMaterial({transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false});
  const mesh = new THREE.Mesh(new THREE.RingGeometry(1 - width, 1, 64), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = .042;
  mesh.renderOrder = 8;
  root.add(mesh);
  return {mesh, start, life, startRadius, endRadius};
}

export class OutfitShow {
  constructor(scene, registrations, actors) {
    this.stations = registrations.map(({cfg, owner}) => createStation(owner, cfg));
    this.wearers = new Map(actors.map(actor => [actor, attachOutfits(actor)]));
    this.active = null;
    this.reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.fx = new THREE.Group();
    scene.add(this.fx);
    this.fx.visible = false;
    const glintMap = glintTexture();
    this.ribbons = Array.from({length: 2}, () => makeRibbon(this.fx, glintMap));
    this.flash = makeGlint(this.fx, glintMap);
    this.flash.position.y = .68;
    this.pulses = [
      makePulse(this.fx, .025, .29, .86, .48, .055),
      makePulse(this.fx, burst, .41, .52, 1.50, .072),
      makePulse(this.fx, land, .40, .70, 1.60, .042),
    ];
    const random = rng(91406);
    this.sparks = [true, false].map(star => {
      const count = star ? 12 : 20;
      const cloud = new THREE.InstancedMesh(confettiShape(star),
        new THREE.MeshBasicMaterial({side: THREE.DoubleSide, transparent: true, depthWrite: false, toneMapped: false}), count);
      cloud.frustumCulled = false;
      cloud.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      this.fx.add(cloud);
      const pieces = Array.from({length: count}, (_, i) => {
        const onLanding = i % 2 === 1;
        return {
          start: (onLanding ? land : burst) + random() * (onLanding ? .08 : .14),
          y: onLanding ? .18 : .78,
          angle: (i / count) * TAU + (random() - .5) * .35,
          speed: .72 + random() * .95,
          rise: 1.05 + random() * .85,
          index: i % 4,
          scale: .045 + random() * (star ? .075 : .052),
          spin: (random() - .5) * 10,
        };
      });
      return {cloud, pieces};
    });
    const streaks = new THREE.InstancedMesh(new THREE.OctahedronGeometry(.5), new THREE.MeshBasicMaterial({
      transparent: true, depthWrite: false, toneMapped: false,
    }), 1);
    streaks.visible = false;
    streaks.frustumCulled = false;
    this.fx.add(streaks);
    this.streaks = streaks;
    this.streakDirections = [];
    this.up = new THREE.Vector3(0, 1, 0);
    this.dummy = new THREE.Object3D();
    this.stationPoint = new THREE.Vector3();
    this.cameraPoint = new THREE.Vector3();
    this.blockedStation = null;
  }

  handles() {
    return this.stations.filter(station => station.root.visible && station.owner.state === 'ready').map(station => station.hit);
  }

  getSpot(station, target = new THREE.Vector3()) {
    const p = station.root.getWorldPosition(target);
    return p.setY(station.stageY || 0);
  }

  allowReplay(station) {
    if (this.blockedStation === station) this.blockedStation = null;
  }

  readyStation(actor) {
    if (this.blockedStation && this.getSpot(this.blockedStation, this.stationPoint).distanceTo(actor.position) > .94) {
      this.blockedStation = null;
    }
    return this.stations.find(station => station !== this.blockedStation && station.owner.state === 'ready' &&
      this.getSpot(station, this.stationPoint).distanceTo(actor.position) < .30);
  }

  start(station, actor, yaw) {
    const wearer = this.wearers.get(actor);
    if (!wearer || this.active || actor.forced || station.owner.state !== 'ready') return false;
    const spot = this.getSpot(station, this.stationPoint);
    const stageY = station.stageY || 0;
    const kit = station.kit;
    actor.root.position.set(spot.x, stageY, spot.z);
    actor.faceTowards(Math.sin(yaw), Math.cos(yaw));
    actor.gesture = null;
    actor.dribbleFlick = null;
    actor.forced = {type: 'outfit', t: 0, reduced: this.reduced.matches};
    this.active = {station, actor, wearer, yaw, stageY, t: 0};
    this.blockedStation = station;
    this.fx.position.set(spot.x, stageY, spot.z);
    this.fx.visible = true;
    const hues = [kit.primary, kit.secondary, kit.trim, '#FFE8A3'];
    const colors = hues.map(hue => new THREE.Color(hue));
    this.ribbons.forEach(({mesh}, i) => mesh.material.uniforms.uTint.value.copy(colors[i]));
    this.pulses.forEach(({mesh}, i) => mesh.material.color.copy(colors[i]));
    for (const {cloud, pieces} of this.sparks) {
      pieces.forEach(({index}, i) => cloud.setColorAt(i, colors[index]));
      cloud.instanceColor.needsUpdate = true;
    }
    wearer.reveal(kit.pattern, 0);
    sfx.rise();
    return true;
  }

  update(dt, time, visible, elapsed = dt) {
    for (const station of this.stations) {
      const ready = visible && station.owner.state === 'ready';
      station.scale = THREE.MathUtils.damp(station.scale, +ready, 10, dt);
      station.root.visible = station.scale > .025;
      station.sign.material.opacity = THREE.MathUtils.damp(station.sign.material.opacity,
        this.active ? 0 : station.scale, 17, dt);
      const phase = station.id === 'espanyol' ? 1.4 : 0.0;
      const anchor = station.signAnchor;
      station.sign.position.set(
        anchor.x,
        anchor.y + Math.sin(time * 2.7 + phase) * .055 + .04 * station.scale,
        anchor.z,
      );
      station.sign.material.rotation = Math.sin(time * 2.2 + phase) * .19;
      station.ring.material.opacity = station.scale * (.50 + .13 * Math.sin(time * 2.5));
    }
    if (!this.active) return null;
    const play = this.active;
    const previous = play.t;
    const t = play.t += Math.min(.12, elapsed);
    if (t >= duration) {
      play.wearer.finish();
      play.actor.forced = null;
      play.actor.body.rotation.y = 0;
      this.fx.visible = false;
      this.active = null;
      return null;
    }
    play.actor.root.position.y = play.stageY;
    play.actor.forced.t = t;
    const reduced = play.actor.forced.reduced;
    play.wearer.reveal(play.station.kit.pattern, ramp(t, revealStart, revealEnd));
    if (previous < burst && t >= burst) {
      sfx.confettiPop();
      sfx.chime(2);
    }
    if (previous < land && t >= land) sfx.sprintStep(false);
    this.drawRibbons(t, reduced);
    this.drawSparks(t, reduced);
    this.drawPulses(t, reduced);

    const punch = reduced ? 0 : ramp(t, burst - .10, burst + .06) * (1 - ramp(t, burst + .10, land + .13));
    const yawDeg = 0;
    this.cameraPoint.set(play.actor.position.x, play.stageY + .76 + .12 * punch, play.actor.position.z);
    return {
      target: this.cameraPoint,
      yawDeg,
      pitchDeg: 34 - 4 * punch,
      zoom: (window.innerWidth < window.innerHeight ? 2.02 : 2.10) + .20 * punch,
      damp: reduced ? 6.5 : 11,
    };
  }

  drawRibbons(t, reduced) {
    for (const [i, {mesh, pos, segments, head}] of this.ribbons.entries()) {
      const lag = i * .08;
      const rise = ramp(t, .02 + lag, burst + .16 + lag);
      const opacity = ramp(t, .04 + lag, takeoff + lag) * (1 - ramp(t, burst + .10 + lag, land + .08 + lag));
      mesh.visible = opacity > .006 && (!reduced || i === 0);
      head.visible = mesh.visible && !reduced;
      if (!mesh.visible) continue;
      mesh.material.uniforms.uOpacity.value = opacity * (reduced ? .42 : .72 - .10 * i);
      for (let j = 0; j < segments; j++) {
        const u = j / (segments - 1);
        const a = TAU * (i / 2 + u * .60 + rise * (reduced ? .32 : 1.05));
        const radius = .88 + .20 * rise + .04 * Math.sin(u * TAU + i);
        const y = Math.max(.09 + i * .02, 1.30 * rise - (1 - u) * (.44 + .09 * i) + .045 * Math.cos(a * 2));
        const width = (.020 + (i ? .030 : .040) * Math.sin(u * Math.PI)) * Math.min(1, rise * 5);
        const x = Math.cos(a), z = Math.sin(a);
        pos.setXYZ(2 * j, x * radius, y - width, z * radius);
        pos.setXYZ(2 * j + 1, x * (radius + .025), y + width, z * (radius + .025));
        if (j === segments - 1) head.position.set(x * radius, y, z * radius);
      }
      pos.needsUpdate = true;
      head.scale.setScalar(.20 + rise * .07);
      head.material.opacity = opacity * .9;
      head.material.rotation = -rise * 2.5 + i;
    }
  }

  drawPulses(t, reduced) {
    for (const [i, {mesh, start, life, startRadius, endRadius}] of this.pulses.entries()) {
      const age = t - start;
      mesh.visible = age > 0 && age < life && (!reduced || i === 1);
      if (!mesh.visible) continue;
      const travel = 1 - Math.pow(1 - age / life, 2);
      mesh.scale.setScalar(THREE.MathUtils.lerp(startRadius, endRadius, travel));
      mesh.material.opacity = (reduced ? .29 : .87) * ramp(age, 0, .052) * (1 - ramp(age, .09, life));
    }
    const flash = ramp(t, burst - .03, burst + .018) * (1 - ramp(t, burst + .018, burst + .17));
    this.flash.visible = !reduced && flash > .01;
    this.flash.material.opacity = flash * .42;
    this.flash.material.rotation = .20 + 1.2 * (t - burst);
    this.flash.scale.setScalar(.24 + .62 * ramp(t, burst - .03, burst + .17));
    this.streaks.visible = false;
  }

  drawSparks(t, reduced) {
    const part = this.dummy;
    for (const {cloud, pieces} of this.sparks) {
      cloud.visible = t > burst;
      if (!cloud.visible) continue;
      cloud.material.opacity = (reduced ? .75 : 1) * (1 - ramp(t, duration - .23, duration - .025));
      cloud.count = reduced ? Math.ceil(pieces.length / 4) : pieces.length;
      for (let i = 0; i < cloud.count; i++) {
        const c = pieces[i];
        const age = t - c.start;
        if (age <= 0 || age >= .82) {
          part.scale.setScalar(0);
        } else {
          const spread = .65 + c.speed * age;
          const height = Math.max(.06, c.y + c.rise * age - 2.45 * age * age);
          part.position.set(spread * Math.cos(c.angle), height, spread * Math.sin(c.angle));
          part.rotation.set(c.angle + age * c.spin, age * 3, c.spin * age);
          part.scale.setScalar(c.scale * ramp(age, 0, .065) * (1 - ramp(age, .54, .82)));
        }
        part.updateMatrix();
        cloud.setMatrixAt(i, part.matrix);
      }
      cloud.instanceMatrix.needsUpdate = true;
    }
  }
}