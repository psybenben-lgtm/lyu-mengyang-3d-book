// Add to an exhibit's own MeshStandardMaterials. Never modify shared world materials.
const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
export function exhibitGlow(materials, { phase = 0, intensity = .34, color = 0xffc459 } = {}) {
  const surfaces = [...new Set(materials)].map(m => ({
    material:m, initial:m.emissive.clone(), level:m.emissiveIntensity,
  }));
  let lit = false;
  return (time, enabled) => {
    if (enabled !== lit) {
      for (const { material, initial, level } of surfaces) {
        if (enabled) material.emissive.setHex(color);
        else {
          material.emissive.copy(initial);
          material.emissiveIntensity = level;
        }
      }
      lit = enabled;
    }
    if (!lit) return;
    const strength = calm.matches ? .42 : .12 + .88 * (.5 + .5 * Math.cos(2.35*time + phase)) ** 2;
    for (const { material } of surfaces) material.emissiveIntensity = intensity * strength;
  };
}
