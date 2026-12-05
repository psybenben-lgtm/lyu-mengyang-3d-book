import { MathUtils } from 'three';
import { Cup2034Scene } from '../cup2034Scene.js';
import '../cup2034Presentation.css';

export default {
  id: 'cup2034',
  Stage: Cup2034Scene,
  freeApproach: true,
  bodyClass: 'at-cup2034',
  blendAtDistance: distance => 1 - MathUtils.smoothstep(distance, 5.9, 9.0),
};