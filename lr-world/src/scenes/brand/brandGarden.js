import * as THREE from 'three';

// 尺寸沿用 brand_vi_voting.glb 的本地坐标。+Z 是入口，+Y 向上。
const ivory = 0xfff1d3, brass = 0xd6a554, honey = 0xffcb59;
const leaf = 0x8daf6f, light = 0xaac77a, dark = 0x66895b;
const petal = 0xfff9e9, peach = 0xf49270, blue = 0x7795ad;
const { sin, cos, PI } = Math;
const vec = (x, y, z) => new THREE.Vector3(x, y, z);
const unit = [1, 1, 1];

// 按墙檐实测的前缘曲线排挂绳，留出品牌牌和醒狮头饰的空间。
const cornice = new THREE.SplineCurve([
  [0, -7.525], [2.06, -7.44], [4.11, -7.11], [6.16, -6.47],
  [8.21, -5.49], [10.27, -4.14], [12.34, -2.39], [13.03, -1.71],
].map(p => new THREE.Vector2(...p)));

function badgeGeometry() {
  const path = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = PI * i / 5, r = i % 2 ? .52 : 1;
    path[i ? 'lineTo' : 'moveTo'](sin(a) * r, cos(a) * r);
  }
  path.closePath();
  return new THREE.ExtrudeGeometry(path, {
    depth: .07, bevelThickness: .055, bevelSize: .065, bevelSegments: 3,
  });
}

// 只做一条连续的弯月花池，以中轴镜像，窄尾端顺着廊脚，前端在投票区外收圆。
function makeBeds(root, material) {
  const outline = new THREE.Shape();
  outline.moveTo(4.6, 5.41);
  outline.bezierCurveTo(4.6, 6.86, 12.98, 3.36, 12.98, -.18);
  outline.bezierCurveTo(12.98, -3.45, 9.51, -5.94, 7.27, -5.94);
  outline.bezierCurveTo(6.04, -5.94, 5.96, -4.66, 7.22, -4.04);
  outline.bezierCurveTo(11.87, -1.75, 10.82, 2.49, 5.37, 4.64);
  outline.quadraticCurveTo(4.6, 4.92, 4.6, 5.41);
  const slab = (depth, bevel) => new THREE.ExtrudeGeometry(outline, {
    depth, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 12,
  }).rotateX(-PI / 2);
  const stone = slab(.21, .14), lawn = slab(.045, .055);
  for (const side of [-1, 1]) {
    const base = new THREE.Mesh(stone, material(0xefdab2));
    base.name = side < 0 ? 'Garden_Bed_L' : 'Garden_Bed_R';
    base.scale.x = side;
    base.position.y = .46;
    const grass = new THREE.Mesh(lawn, material(0x8eaf70));
    grass.position.y = .306;
    grass.receiveShadow = base.receiveShadow = base.castShadow = true;
    base.add(grass);
    root.add(base);
  }
}

export function makeBrandGarden(raw) {
  function group(name, parent) {
    const g = new THREE.Group();
    g.name = name;
    parent.add(g);
    return g;
  }
  const root = group('Brand_Garden', raw);
  const trees = group('Garden_Trees', root);
  const close = group('Garden_Close', root);
  const far = group('Garden_Relief', root);
  const materials = new Map();
  function material(color) {
    if (!materials.has(color)) materials.set(color,
      new THREE.MeshStandardMaterial({ color, roughness: .91 }));
    return materials.get(color);
  }
  makeBeds(root, material);
  const flag = new THREE.Shape();
  flag.moveTo(-.5, 0);
  flag.lineTo(.5, 0);
  flag.lineTo(.045, -.96);
  flag.quadraticCurveTo(0, -1.03, -.045, -.96);
  flag.closePath();
  const geometry = {
    crown: new THREE.SphereGeometry(1, 20, 14),
    bud: new THREE.SphereGeometry(1, 10, 7),
    stem: new THREE.CylinderGeometry(1, 1, 1, 12),
    patch: new THREE.CylinderGeometry(.78, 1, .28, 5),
    trunk: new THREE.CylinderGeometry(.62, 1, 1, 14),
    star: badgeGeometry(),
    flag: new THREE.ExtrudeGeometry(flag, {
      depth: .045, bevelSize: .018, bevelThickness: .015, bevelSegments: 2, curveSegments: 3,
    }),
  };

  // 按显示层和几何体批量提交，花瓣、树叶与旗子均用实例色。
  const batches = new Map();
  const helper = new THREE.Object3D();
  function part(layer, shape, color, p, size = unit, angles = []) {
    const key = layer.name + '_' + shape;
    if (!batches.has(key)) batches.set(key, { layer, shape, list: [] });
    helper.position.copy(p);
    helper.scale.fromArray(size);
    const [pitch = 0, yaw = 0, roll = 0] = angles;
    helper.rotation.set(pitch, yaw, roll, 'YXZ');
    helper.updateMatrix();
    batches.get(key).list.push([helper.matrix.clone(), new THREE.Color(color)]);
  }

  // 花朝向前上方。花心和花瓣共用同一个局部坐标系。
  function daisy(layer, p, radius, color, pitch, yaw, roll) {
    const rot = new THREE.Euler(pitch, yaw, roll, 'YXZ');
    const at = (x, y, z) => vec(x, y, z).multiplyScalar(radius).applyEuler(rot).add(p);
    for (let j = 0; j < 5; j++) {
      const a = j * PI * .4;
      part(layer, 'bud', color, at(-.55 * sin(a), .55 * cos(a), 0),
        [radius * .36, radius * .5, radius * .24], [pitch, yaw, roll + a]);
    }
    part(layer, 'bud', 0xf6b645, at(0, 0, .16),
      [radius * .37, radius * .37, radius * .28], [pitch, yaw]);
  }

  // 两侧树冠形成高低错落的轮廓。树干都在墙后，中心上方留白。
  function tree(x, z, y, r, color, depth = 1) {
    part(trees, 'trunk', 0xb3895b, vec(x, y * .5, z), [.19 * r, y, .19 * r]);
    for (const [dx, dy, dz, s, tone] of [
      [0, -.22, 0, .97, dark], [-.58, 0, -.04, .74, leaf], [.55, -.09, .1, .74, color],
      [.06, .44, -.09, .87, color], [-.17, .15, .42, .73, color],
    ]) {
      part(trees, 'crown', tone, vec(x + dx * r, y + dy * r, z + dz * r * depth),
        [s * r, s * r * 1.03, s * r * depth]);
    }
  }
  for (const s of [-1, 1]) {
    // 后排树冠收薄，低机位及远景压低树高时也不会从墙面穿出。
    tree(s * 10.16, -7.05, 7.03 + .21 * s, 1.91, 0x9bb972, .68);
    tree(s * 12.53, -5.48, 6.41 - .34 * s, 1.48, 0x88a869);
    tree(s * 14.23, -3.1, 3.07, 1.25, 0xadc788);
    const x = s * 7.07, z = -8.15;
    part(trees, 'trunk', 0xb3895b, vec(x, 2.3, z), [.24, 4.6, .24]);
    for (let j = 0; j < 3; j++) {
      const w = 1.43 - j * .24;
      part(trees, 'crown', [dark, 0x719963, 0x86a66c][j],
        vec(x, 5.48 + j * 1.12 - s * .21, z), [w, w * 1.05, w]);
    }
  }

  // 廊柱顶的足球饰件。正二十面体的十二个顶点对应十二块五边形补片。
  const phi = (1 + Math.sqrt(5)) / 2;
  for (const s of [-1, 1]) {
    const c = vec(s * 12.91, 7.19, -2.27);
    part(close, 'stem', brass, vec(c.x, 6.55, c.z), [.45, .16, .45]);
    part(close, 'crown', ivory, c, [.61, .61, .61]);
    for (const a of [-1, 1]) for (const b of [-phi, phi]) {
      for (const n of [vec(0, a, b), vec(a, b, 0), vec(b, 0, a)]) {
        n.normalize();
        const q = new THREE.Quaternion().setFromUnitVectors(vec(0, 1, 0), n);
        const angles = new THREE.Euler().setFromQuaternion(q, 'YXZ');
        part(close, 'patch', brass, n.multiplyScalar(.586).add(c), [.204, .29, .204], angles.toArray());
      }
    }
  }

  // 分组种植，花丛由后到前逐步降低，不遮挡品牌牌或按键。
  for (const s of [-1, 1]) {
    const hedge = [
      [5.48, -5.36, .69], [6.49, -5.02, .91], [7.58, -4.45, .86],
      [8.41, -3.82, .99], [9.51, -3.22, .82], [10.46, -2.38, .93],
      [11.25, -1.48, 1.08], [11.71, -.46, 1.14], [11.68, .75, 1.12],
      [11.22, 1.86, .85], [10.66, 2.95, 1.08], [9.71, 3.66, 1.0],
      [8.78, 4.53, .96], [7.82, 4.91, .83], [7.21, 5.09, .65],
    ];
    hedge.forEach(([x, z, r], i) => {
      const y = .85 + r * (.19 + .12 * sin(i * 2.3 + s * .63));
      const tint = [leaf, light, 0x96b570, leaf, 0x79a765][i % 5];
      part(root, 'crown', tint, vec(s * x, y, z), [r, .78 * r, .93 * r]);
      if (i < 13) {
        const dx = i < 4 ? .02 : -.58;
        part(root, 'bud', i % 2 ? leaf : 0xa5bc73,
          vec(s * (x + dx), .91, z + .53), [.61 * r, .47 * r, .56 * r]);
      }
      if ([0, 3, 6, 9, 12].includes(i)) {
        // 叶片从同一点扇开，让每一簇花之间留出绿色的间隔。
        for (let j = -1; j <= 1; j++) {
          const roll = j * .68 + s * .18;
          const p = vec(s * x - .32 * sin(roll), y + .58 * r + .24 * cos(roll), z + r * .53);
          part(close, 'bud', j === 0 ? 0x68965b : 0x81b168, p,
            [.146, .48, .105], [.21, .05, roll]);
        }
        return;
      }
      const angle = i * 2.37 + s;
      const p = vec(s * (x + cos(angle) * .23 * r), y + r * .69, z + r * .46);
      const color = [petal, honey, petal, 0xffa37d, petal][i % 5];
      daisy(i === 1 || i === 7 || i === 13 ? root : close,
        p, .24 + r * .15, color, -.62 + .23 * sin(angle), -.23 * s, angle);
      if (i === 2 || i === 7 || i === 11 || i === 13) {
        daisy(close, p.clone().add(vec(-s * .47, -.23, .12)), .208, petal, -.54, .18 * s, i);
      }
    });
  }

  // 两段下垂的旗绳贴着檐口，端点用雏菊结固定。
  for (const s of [-1, 1]) {
    function frame(t) {
      const u = .173 + t * .805;
      const p = cornice.getPointAt(u);
      const tangent = cornice.getTangentAt(u);
      const a = -s * Math.atan2(tangent.y, tangent.x);
      const y = 6.38 - .61 * Math.abs(sin(2 * PI * t));
      return { p: vec(s * p.x - s * tangent.y * .27, y, p.y + tangent.x * .27), a };
    }
    const curve = new THREE.CatmullRomCurve3(Array.from({ length: 33 }, (_, i) => frame(i / 32).p));
    const cord = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, .042, 6), material(brass));
    root.add(cord);
    for (let k = 0; k < 2; k++) {
      const colors = k ? [peach, honey, blue, ivory, peach] : [blue, ivory, peach, honey, blue];
      for (let i = 0; i < 5; i++) {
        const t = k * .5 + .066 + i * .092;
        const { p, a } = frame(t);
        const roll = s * Math.atan2(frame(t + .01).p.y - frame(t - .01).p.y, .24);
        part(close, 'flag', colors[i], p, [.8, .72, 1], [-.12, a, roll]);
      }
    }
    for (const t of [0, .5, 1]) {
      const { p, a } = frame(t);
      const radius = t === 1 ? .48 : .37;
      daisy(root, p.add(vec(.11 * sin(a), .035, .11 * cos(a))), radius, petal, -.16, a, .16);
    }
    // 远景以浅金月桂浮雕概括每侧五块品牌牌，保持墙面连续。
    const center = frame(.5);
    const plane = (x, y, z) => vec(x, y, z).applyAxisAngle(vec(0, 1, 0), center.a)
      .add(vec(center.p.x, 2.99, center.p.z));
    part(far, 'star', 0xe5b866, plane(0, 0, 0), [1.02, 1.02, 1], [0, center.a]);
    for (const wing of [-1, 1]) {
      for (let j = 0; j < 4; j++) {
        const d = .96 + j * .48;
        const h = -.8 + j * .12 + j * j * .074;
        const slope = Math.atan((.12 + j * .148) / .48);
        for (const side of [-1, 1]) {
          const angle = slope + side * .63;
          const dx = d + .3 * cos(angle);
          part(far, 'bud', 0xdfbb79, plane(wing * dx, h + .3 * sin(angle), .035 * dx * dx),
            [.17, .42, .11], [0, center.a, wing * (angle - PI / 2)]);
        }
      }
    }
  }

  for (const [name, { layer, shape, list }] of batches) {
    const mesh = new THREE.InstancedMesh(geometry[shape], material(0xffffff), list.length);
    mesh.name = name;
    list.forEach(([matrix, color], i) => {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, color);
    });
    mesh.castShadow = shape !== 'bud';
    mesh.receiveShadow = true;
    layer.add(mesh);
  }

  // 复用原来四座徽章的朝向与动画，缩略状态只切换章面。
  const faces = [];
  for (let i = 1; i <= 4; i++) {
    const art = raw.getObjectByName('Vote_Crest_0' + i);
    if (!art) continue;
    const star = new THREE.Mesh(geometry.star, material(0xf0b948));
    star.name = 'Garden_Star_0' + i;
    star.position.copy(art.position);
    star.quaternion.copy(art.quaternion);
    star.scale.set(.68, .68, 1);
    art.parent.add(star);
    faces.push({ art, star });
  }
  const deck = raw.getObjectByName('CrescentConsole_Base');
  const deckPaint = [];
  deck?.traverse(o => {
    if (o.material?.name === 'Deck') deckPaint.push([o.material, o.material.color.clone()]);
  });
  const distantBlue = new THREE.Color(0x557692);
  let expanded;
  function setExpanded(value, factor) {
    trees.scale.y = .79 + .21 * factor;
    for (const [paint, original] of deckPaint) paint.color.lerpColors(distantBlue, original, factor);
    if (expanded === value) return;
    expanded = value;
    far.visible = !value;
    close.visible = value;
    for (const { art, star } of faces) {
      art.visible = value;
      star.visible = !value;
    }
  }
  return { root, setExpanded };
}

