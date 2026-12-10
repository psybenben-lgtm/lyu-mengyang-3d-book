// ============================================================================
// 晴空 / 日落 / 星光夜场 · 天空穹顶 + 黏土流云 + 星空粒子 + 柔和暗角（skyAtmosphere.js）
// ============================================================================
import * as THREE from 'three';

const MOOD_THEMES = {
  bright: {
    topColor: '#4B9CE8',
    midColor: '#A8DAFF',
    bottomColor: '#FFF5E1',
    sunDir: [0.55, 0.58, 0.52],
    sunColor: '#FFF4CC',
    bgColor: '#D6E8D8',
    fogColor: '#DCEEFF',
    fogDensity: 0.0014,
    cloudColor: '#FFFDF8',
    starOpacity: 0.0,
    vignetteBg: 'radial-gradient(circle, rgba(0,0,0,0) 64%, rgba(30,45,60,0) 100%)',
    vignetteOpacity: 0,
  },
  soft: {
    topColor: '#6BAEE8',
    midColor: '#BCE2FA',
    bottomColor: '#FFF9ED',
    sunDir: [0.42, 0.65, 0.45],
    sunColor: '#FFF9E8',
    bgColor: '#D1D9C3',
    fogColor: '#E8EFE4',
    fogDensity: 0.0012,
    cloudColor: '#FFFDF9',
    starOpacity: 0.0,
    vignetteBg: 'radial-gradient(circle, rgba(0,0,0,0) 64%, rgba(30,45,60,0) 100%)',
    vignetteOpacity: 0,
  },
  sunset: {
    topColor: '#3A4C8C',
    midColor: '#E2856E',
    bottomColor: '#FFD28A',
    sunDir: [-0.65, 0.24, -0.72],
    sunColor: '#FFB65C',
    bgColor: '#E6BC94',
    fogColor: '#F5C496',
    fogDensity: 0.0024,
    cloudColor: '#FFE3C4',
    starOpacity: 0.28,
    vignetteBg: 'radial-gradient(ellipse at center, rgba(255,190,120,0) 56%, rgba(88,38,44,0.26) 100%)',
    vignetteOpacity: 1,
  },
  night: {
    topColor: '#0B132B',
    midColor: '#1C2B54',
    bottomColor: '#2B3A67',
    sunDir: [-0.4, 0.45, -0.8],
    sunColor: '#8CB4FF',
    bgColor: '#162244',
    fogColor: '#182447',
    fogDensity: 0.0032,
    cloudColor: '#3B4E80',
    starOpacity: 0.90,
    vignetteBg: 'radial-gradient(ellipse at center, rgba(16,24,48,0) 52%, rgba(6,10,24,0.44) 100%)',
    vignetteOpacity: 1,
  },
};

export function createSkyAtmosphere(scene) {
  const skyUniforms = {
    topColor: { value: new THREE.Color('#4B9CE8') },
    midColor: { value: new THREE.Color('#A8DAFF') },
    bottomColor: { value: new THREE.Color('#FFF5E1') },
    sunDir: { value: new THREE.Vector3(0.55, 0.58, 0.52).normalize() },
    sunColor: { value: new THREE.Color('#FFF4CC') },
  };

  const skyGeo = new THREE.SphereGeometry(220, 32, 24);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: skyUniforms,
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 bottomColor;
      uniform vec3 sunDir;
      uniform vec3 sunColor;
      varying vec3 vWorldPos;
      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = clamp(dir.y, 0.0, 1.0);
        vec3 col = mix(bottomColor, midColor, smoothstep(0.0, 0.26, h));
        col = mix(col, topColor, smoothstep(0.22, 0.85, h));
        float sunDot = max(dot(dir, sunDir), 0.0);
        col += sunColor * pow(sunDot, 24.0) * 0.42;
        col += sunColor * pow(sunDot, 200.0) * 0.78;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  skyDome.renderOrder = -100;
  skyDome.frustumCulled = false;
  scene.add(skyDome);

  // 软胶黏土云朵（绕外环上空缓慢飘浮）
  const cloudGroup = new THREE.Group();
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xFFFDF8,
    roughness: 0.90,
    metalness: 0.0,
    fog: false,
  });
  const puffGeo = new THREE.SphereGeometry(1, 14, 10);
  const puffs = [
    [0, 0, 0, 2.4], [-2.0, -0.35, 0.2, 1.7], [2.1, -0.3, -0.1, 1.85],
    [-0.9, 0.6, -0.2, 1.5], [1.0, 0.5, 0.2, 1.6],
  ];
  [
    [-42, 16, -48, 1.85, 0.18],
    [32, 18, -54, 2.0, 0.22],
    [54, 15, -18, 1.65, 0.16],
    [-54, 14, 16, 1.75, 0.20],
    [6, 20, -60, 2.15, 0.15],
    [44, 17, 40, 1.8, 0.17],
    [-38, 18, 44, 1.85, 0.19],
  ].forEach(([x, y, z, s, speed]) => {
    const g = new THREE.Group();
    for (const [px, py, pz, r] of puffs) {
      const m = new THREE.Mesh(puffGeo, cloudMat);
      m.position.set(px, py, pz);
      m.scale.set(r, r * 0.72, r * 0.85);
      g.add(m);
    }
    g.position.set(x, y, z);
    g.scale.setScalar(s);
    g.userData.baseX = x;
    g.userData.speed = speed;
    cloudGroup.add(g);
  });
  scene.add(cloudGroup);

  // 夜晚星空点粒子（日落微显，夜场璀璨）
  const starCount = 240;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const u = Math.sin(i * 12.9898) * 43758.5453;
    const r1 = u - Math.floor(u);
    const v = Math.sin((i + 17) * 78.233) * 19341.123;
    const r2 = v - Math.floor(v);
    const theta = r1 * Math.PI * 2;
    const phi = 0.15 + r2 * 1.15;
    const rad = 185;
    starPos[i * 3] = Math.cos(theta) * Math.cos(phi) * rad;
    starPos[i * 3 + 1] = Math.sin(phi) * rad;
    starPos[i * 3 + 2] = Math.sin(theta) * Math.cos(phi) * rad;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xFFE8A6,
    size: 1.55,
    sizeAttenuation: false,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    fog: false,
  });
  const stars = new THREE.Points(starGeo, starMat);
  stars.renderOrder = -99;
  stars.frustumCulled = false;
  scene.add(stars);

  // 柔和屏幕边缘暗角（仅在日落/夜场激活，不影响点击与封面）
  let vignetteEl = document.getElementById('sky-vignette');
  if (!vignetteEl) {
    vignetteEl = document.createElement('div');
    vignetteEl.id = 'sky-vignette';
    vignetteEl.style.cssText = [
      'position:fixed', 'inset:0', 'pointer-events:none', 'z-index:3',
      'opacity:0', 'transition:opacity 0.20s ease, background 0.20s ease',
    ].join(';');
    document.body.appendChild(vignetteEl);
  }

  let visible = false;
  let currentMood = 'bright';
  let elapsed = 0;

  function applyTheme() {
    if (!visible) {
      skyDome.visible = false;
      cloudGroup.visible = false;
      stars.visible = false;
      scene.fog = null;
      vignetteEl.style.opacity = '0';
      return;
    }
    const theme = MOOD_THEMES[currentMood] || MOOD_THEMES.bright;
    skyDome.visible = true;
    cloudGroup.visible = true;
    stars.visible = theme.starOpacity > 0.01;
    skyUniforms.topColor.value.set(theme.topColor);
    skyUniforms.midColor.value.set(theme.midColor);
    skyUniforms.bottomColor.value.set(theme.bottomColor);
    skyUniforms.sunDir.value.set(...theme.sunDir).normalize();
    skyUniforms.sunColor.value.set(theme.sunColor);
    cloudMat.color.set(theme.cloudColor);
    starMat.opacity = theme.starOpacity;
    scene.background?.set?.(theme.bgColor);
    if (!scene.fog || !(scene.fog instanceof THREE.FogExp2)) {
      scene.fog = new THREE.FogExp2(theme.fogColor, theme.fogDensity);
    } else {
      scene.fog.color.set(theme.fogColor);
      scene.fog.density = theme.fogDensity;
    }
    vignetteEl.style.background = theme.vignetteBg;
    vignetteEl.style.opacity = String(theme.vignetteOpacity);
  }

  return {
    setVisible(flag) {
      visible = !!flag;
      applyTheme();
    },
    setMood(moodId, warmth = 0.12, sunAngle = 126) {
      currentMood = MOOD_THEMES[moodId] ? moodId : 'bright';
      applyTheme();
      if (visible && currentMood === 'bright') {
        const w = THREE.MathUtils.clamp(warmth || 0, -1, 1);
        const rad = THREE.MathUtils.degToRad(sunAngle ?? 126);
        skyUniforms.sunDir.value.set(Math.cos(rad) * 0.72, 0.56, Math.sin(rad) * 0.72).normalize();
        if (w > 0.35) {
          skyUniforms.bottomColor.value.set('#FFE6BD');
        }
      }
    },
    update(dt) {
      if (!visible) return;
      elapsed += dt;
      for (const cl of cloudGroup.children) {
        cl.position.x = cl.userData.baseX + Math.sin(elapsed * 0.18 * cl.userData.speed) * 6.5;
      }
      if (stars.visible) {
        stars.rotation.y += dt * 0.008;
      }
    },
    getMood: () => currentMood,
  };
}
