import * as T from 'three';

const KIT_PALETTES = [
  // -1: 石雕封印
  [0xffe5c5, 0xffeaca, 0xfff3db, 0xf2d5af, 0xb59479, 0xeecfa8],
  // 0: 01 战盔宝蓝
  [0x1c4ec1, 0xed4335, 0xfff7dc, 0x163f9e, 0x132c6e, 0x2348a3],
  // 1: 02 曜石黑
  [0x282734, 0xd43d31, 0xffc259, 0x1a1b27, 0x18141d, 0x21202c],
  // 2: 03 深森绿
  [0x115137, 0xffcc71, 0xffe3a3, 0x103d2c, 0x082c22, 0x13442e],
  // 3: 04 皇室紫
  [0x612e78, 0xf1bc63, 0xffdf8c, 0x4d215d, 0x310f42, 0x532165],
  // 4: 05 午夜蓝
  [0x131f49, 0xf1c06a, 0xffdf94, 0xe0ac52, 0x0b1125, 0x101931],
];

export function parsePicturesFromGLB(arrayBuffer) {
  const bytes = new Uint8Array(arrayBuffer);
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const jsonLen = dv.getUint32(12, true);
  const gltf = JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + jsonLen)));
  const urls = {};
  const revokers = [];
  for (const img of gltf.images || []) {
    const bv = gltf.bufferViews[img.bufferView];
    const start = 28 + jsonLen + (bv.byteOffset || 0);
    const slice = bytes.subarray(start, start + bv.byteLength);
    const u = URL.createObjectURL(new Blob([slice], { type: img.mimeType || 'image/png' }));
    urls[img.name] = u;
    revokers.push(u);
  }
  return {
    pictures: urls,
    revoke() {
      revokers.forEach((u) => URL.revokeObjectURL(u));
      revokers.length = 0;
    },
  };
}

export function bindPlazaRig(raw) {
  const partnerNames = new Set();
  const brandRoot = raw.getObjectByName('BrandTerrace_HighResolution');
  if (brandRoot) {
    for (const ch of brandRoot.children) {
      if (ch.userData?.label) partnerNames.add(ch.userData.label);
      else if (ch.name?.startsWith('Brand_')) partnerNames.add(ch.name.slice(6));
    }
  }

  raw.traverse((o) => {
    if (!o.isMesh) return;
    const m = o.material;
    if (m.map) {
      m.map.anisotropy = 8;
      m.map.colorSpace = T.SRGBColorSpace;
    }
    o.receiveShadow = true;
    o.castShadow = !m.transparent;
    if (m.transparent) {
      m.depthWrite = false;
      // Keep partner wordmarks (especially light champagne 袋鼠妈妈) high-contrast on cream plaques
      const isPartnerArt = partnerNames.has(m.name);
      if (isPartnerArt) {
        m.emissive.setRGB(0, 0, 0);
        m.roughness = 0.72;
      } else {
        m.emissiveMap = m.map;
        m.emissive.setRGB(0.14, 0.14, 0.14);
      }
    }
  });

  const find = (n) => raw.getObjectByName(n);
  const shirt = find('Jersey_2027');
  const seal = find('Seal_Stone');
  const print = find('Chest_Print');
  const mats = {};
  const art = Array.from({ length: 5 }, (_, i) => find('Vote_Crest_0' + (i + 1))?.material?.map || null);

  shirt?.traverse((o) => {
    if (o.isMesh && o.material?.name?.startsWith('Kit_')) {
      mats[o.material.name] = o.material;
    }
  });

  const basePatch = print ? print.geometry.attributes.position.clone() : null;
  function fitPatch(aspect) {
    if (!print || !basePatch) return;
    const pos = print.geometry.attributes.position;
    const v0 = new T.Vector3(), v1 = new T.Vector3();
    for (let j = 0; j <= 32; j++) {
      for (let k = 0; k <= 32; k++) {
        const x = 16 + (k - 16) * aspect;
        const a = j * 33 + Math.min(31, Math.floor(x));
        v0.fromBufferAttribute(basePatch, a);
        v1.fromBufferAttribute(basePatch, a + 1);
        v0.lerp(v1, x - (a - j * 33));
        pos.setXYZ(j * 33 + k, v0.x, v0.y, v0.z);
      }
    }
    pos.needsUpdate = true;
    print.geometry.computeVertexNormals();
  }

  function dress(i) {
    const idx = Number.isInteger(i) && i >= 0 && i < 5 ? i : -1;
    const colors = KIT_PALETTES[idx + 1];
    ['Main', 'Rib', 'Stripe', 'Hem', 'Inside', 'Seam'].forEach((k, j) => {
      mats['Kit_' + k]?.color.setHex(colors[j]);
    });
    if (seal) seal.visible = idx < 0;
    if (print) {
      print.visible = idx >= 0;
      if (idx >= 0 && art[idx]) {
        const m = print.material;
        m.map = m.emissiveMap = art[idx];
        m.opacity = 1;
        m.needsUpdate = true;
        fitPatch(idx === 1 ? 854 / 1024 : 1);
      }
    }
  }

  const stands = Array.from({ length: 5 }, (_, i) => {
    const id = String(i + 1).padStart(2, '0');
    const stand = find('LogoVoteStand_' + id);
    const key = find('Key_' + id);
    return {
      stand,
      baseY: stand ? stand.position.y : 2.415,
      key,
      keyBaseY: key ? key.position.y : 0,
      keyMat: key?.material ? key.material.clone() : null,
    };
  });
  stands.forEach((s) => {
    if (s.key && s.keyMat) s.key.material = s.keyMat;
  });

  function updateStands({ activeIndex = -1, votedIndex = -1, hoveredIndex = -1 } = {}) {
    stands.forEach((s, i) => {
      if (s.stand) {
        const lift = i === activeIndex ? 0.21 : i === votedIndex ? 0.11 : i === hoveredIndex ? 0.08 : 0;
        s.stand.position.y = s.baseY + lift;
      }
      if (s.keyMat) {
        if (i === votedIndex) {
          s.keyMat.color.setHex(0x3ba37c);
          s.keyMat.emissive.setHex(0x164433);
        } else if (i === activeIndex) {
          s.keyMat.color.setHex(0xff8e47);
          s.keyMat.emissive.setHex(0x381705);
        } else {
          s.keyMat.color.setHex(0xff8138);
          s.keyMat.emissive.setHex(0x000000);
        }
      }
    });
  }

  function pressKey(i) {
    const s = stands[i];
    if (!s?.key) return;
    s.key.position.y = s.keyBaseY - 0.085;
    setTimeout(() => {
      if (s.key) s.key.position.y = s.keyBaseY;
    }, 180);
  }

  function resolveActionFromHit(hitObject) {
    for (let p = hitObject; p; p = p.parent) {
      if (!p.visible) return null;
    }
    for (let p = hitObject; p; p = p.parent) {
      if (p.userData && p.userData.action) {
        return {
          action: p.userData.action,
          index: p.userData.index ?? -1,
          label: p.userData.label || '',
        };
      }
      if (p === raw) break;
    }
    return null;
  }

  dress(-1);

  return {
    find,
    shirt,
    seal,
    print,
    stands,
    brandNodes: brandRoot ? [...brandRoot.children] : [],
    dress,
    updateStands,
    pressKey,
    resolveActionFromHit,
  };
}
