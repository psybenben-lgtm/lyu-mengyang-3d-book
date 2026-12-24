import { group } from './cup2034Art.js';

const limit = value => Math.max(0, Math.min(1, value));
const smooth = t => t * t * (3 - 2 * t);
const schedules = {
  backdrop: [.04, .54],
  wing: [.14, .49],
  feature: [.25, .46],
  prop: [.35, .46],
  player: [.46, .44],
};

// Each hinge sits at the feet of one piece. Its contents keep their pitch coordinates
// so the same player poses and scored shots work after the spread has settled.
export function popPart(parent, kind, x, z, stagger = 0) {
  const hinge = group(parent, x, 0, z);
  const contents = group(hinge, -x, 0, -z);
  return { hinge, contents, kind, x, y: 0, z, stagger };
}

export function setPopAnchor(part, x, y, z) {
  Object.assign(part, { x, y, z });
  part.contents.position.set(-x, -y, -z);
  part.hinge.position.set(x, y, z);
}

export function posePopPart(part, reveal, direction) {
  const { hinge, kind, x, y, z, stagger } = part;
  const [delay, duration] = schedules[kind];
  const t = limit((reveal - delay - stagger) / duration);
  hinge.visible = t > 0;
  if (t <= 0) return t;
  hinge.position.set(x, y, z);
  hinge.rotation.set(0, 0, 0);
  hinge.scale.set(1, 1, 1);
  if (t === 1) return t;

  const rise = smooth(limit(t / .64));
  const settling = limit((t - .64) / .36);
  const rebound = Math.sin(settling * Math.PI * 2) * (1 - settling) ** 2;
  const side = (x < 0 ? -1 : 1) * direction;
  if (kind === 'backdrop' || kind === 'wing') {
    // Buildings unfold on a floor hinge. Side pieces tip in from their own wing.
    const fold = 1 - rise - .14 * rebound;
    hinge.rotation.x = (kind === 'backdrop' ? -1.40 : -.43) * fold;
    hinge.rotation.z = (kind === 'wing' ? .99 : .07) * side * fold;
    hinge.position.y += .16 * Math.sin(Math.PI * rise);
    hinge.scale.y = .08 + .92 * rise + .045 * rebound;
  } else {
    const hop = Math.sin(Math.PI * rise);
    const player = kind === 'player', prize = kind === 'prop';
    const height = player ? .96 : prize ? .70 : .37;
    hinge.position.x += side * (1 - rise) * (player ? .83 : .34);
    hinge.position.z += (1 - rise) * (player ? .49 : -.27);
    hinge.position.y += height * hop + .09 * Math.max(0, rebound);
    hinge.rotation.y = side * (1 - rise) * (prize ? .93 : .29);
    hinge.rotation.z = side * ((player ? .25 : .16) * hop - .08 * rebound);
    const body = .06 + .94 * smooth(limit(t / .38));
    const squash = .15 * rebound;
    hinge.scale.set(body * (1 + squash * .55), body * (1 - squash), body * (1 + squash * .55));
  }
  return t;
}

// Replace the ground from one touchline to the other while the old turf is still
// visible beneath it. The lifted crease uses the same progress as the ink edge.
export function foldPitch(material) {
  const sweep = { value: 1 }, direction = { value: 1 };
  material.customProgramCacheKey = () => 'foldPitch';
  material.onBeforeCompile = shader => {
    shader.uniforms.pitchSweep = sweep;
    shader.uniforms.pitchDirection = direction;
    const uniforms = 'uniform float pitchSweep; uniform float pitchDirection; varying float pitchAcross;';
    shader.vertexShader = uniforms + '\n' + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      pitchAcross = pitchDirection > 0.0 ? uv.x : 1.0 - uv.x;
      float gap = pitchSweep - pitchAcross;
      if (pitchSweep > 0.0 && pitchSweep < 1.0 && gap >= 0.0 && gap < .12)
        transformed.z += .19 * sin(3.14159 * gap / .12);
    `);
    shader.fragmentShader = uniforms + '\n' + shader.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      if (pitchSweep < 1.0) {
        float gap = pitchSweep - pitchAcross;
        if (gap < 0.0) discard;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.98, .85, .58), .33 * (1.0 - smoothstep(0.0, .05, gap)));
      }
    `);
  };
  return (amount, sign) => { sweep.value = amount; direction.value = sign; };
}
