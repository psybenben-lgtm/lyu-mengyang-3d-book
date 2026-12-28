import * as THREE from 'three';
import { exhibitGlow } from './exhibitGlow.js';
import { box, piece } from './exhibitProps.js';
import { batchFittings } from './italyAwards.js';
import { blobShadowTexture } from '../textures.js';
import { enableClayShadows } from './chibiFigures.js';

const clay = color => new THREE.MeshStandardMaterial({ color, roughness: .88, metalness: 0 });

export function buildAlbum(parent, pages) {
  if (!pages?.length) throw new Error('纪念册至少需要一页图文');
  const navy = clay(0x455c82), blue = clay(0x58739c), gold = clay(0xe5b766);
  const cream = clay(0xf5eddb), white = clay(0xfaf5e8), red = clay(0xc95b4c);
  const stand = new THREE.Group();
  parent.add(stand);
  stand.rotation.y = -.28;
  box(stand,navy,0,.1,0,1.36,.2,.8,.085);
  box(stand,gold,0,.19,0,1.22,.07,.70,.033);
  box(stand,blue,0,.56,0,.46,.8,.36,.065);
  box(stand,navy,0,.85,.02,1.17,.19,.45,.065);
  batchFittings(stand);
  const book = new THREE.Group();
  parent.add(book);
  book.rotation.set(-.64,-.29,0,'YXZ');
  box(book,navy,0,0,-.025,.21,1.27,.19,.08);
  const loader = new THREE.TextureLoader();
  const leaves = [];
  for (const side of [-1,1]) {
    const leaf = new THREE.Group();
    book.add(leaf);
    leaves.push(leaf);
    box(leaf,navy,.459*side,0,0,.95,1.25,.108,.05);
    box(leaf,blue,.46*side,0,.048,.932,1.23,.055,.025);
    box(leaf,cream,.45*side,0,.105,.858,1.145,.116,.052);
    box(leaf,white,.445*side,0,.174,.83,1.1,.048,.021);
    box(leaf,gold,.809*side,-.584,.08,.18,.05,.067,.017);
    const frame = new THREE.Group();
    leaf.add(frame);
    frame.position.set(.442*side,.109,.205);
    frame.rotation.z = -.095 * side;
    box(frame,cream,0,0,0,.72,.615,.021,.012);
    const leftPrint = pages[1]?.img ?? pages[0].standArt;
    const windowSpec = side < 0 ? pages[1]?.frame : pages[0].frame;
    const photo = loader.load(side < 0 && leftPrint ? leftPrint : pages[0].img, fitPrint);
    photo.colorSpace = THREE.SRGBColorSpace;
    // A yearbook can specify a panoramic frame. Other prints use the whole photo.
    const print = new THREE.PlaneGeometry(.656,.46);
    const picture = piece(frame,print,new THREE.MeshBasicMaterial({map:photo,toneMapped:false,alphaTest:.1}),0,.027,.014);
    if (photo.image) fitPrint(photo);
    function fitPrint(tex) {
      let aspect = tex.image.width / tex.image.height;
      if (windowSpec?.ratio > aspect) {
        tex.repeat.y = aspect / windowSpec.ratio;
        tex.offset.y = windowSpec.align === 'top' ? 1 - tex.repeat.y : 0;
        aspect = windowSpec.ratio;
      }
      picture.scale.set(Math.min(1, aspect * .46 / .656), Math.min(1, .656 / .46 / aspect), 1);
    }
    box(frame,gold,0,.279,.023,.26,.075,.017,.009).rotation.z = .14 * side;
    box(leaf,blue,.41*side,-.31,.201,.52,.037,.014,.006);
    box(leaf,blue,.34*side,-.415,.201,.38,.028,.014,.006);
    if (side > 0) {
      box(leaf,red,.678,-.5,.208,.122,.48,.025,.011);
      box(leaf,gold,.678,-.645,.226,.12,.042,.012,.004);
    }
    // Fit callbacks run after the static meshes have been merged. Keep the
    // print live so portrait photos retain their aspect ratio when they load.
    frame.remove(picture);
    batchFittings(leaf);
    frame.clear();
    frame.add(picture);
    leaf.add(frame);
  }
  const shadow = piece(parent,new THREE.PlaneGeometry(2.1,1.45),
    new THREE.MeshBasicMaterial({map:blobShadowTexture(),transparent:true,depthWrite:false,opacity:.22}),0,.014,0);
  shadow.rotation.x = -Math.PI/2;
  enableClayShadows(parent,{cast:true,receive:true});
  const hit = piece(parent,new THREE.BoxGeometry(1.93,1.8,1.06),
    new THREE.MeshBasicMaterial({visible:false}),0,.89,.13);
  hit.rotation.y = -.29;
  hit.userData.action = 'mail';
  const glow = exhibitGlow([cream, gold, red], { intensity:.46 });
  return { hit, radius:.79, update(time, available = true) {
    glow(time, available);
    book.position.y = 1.29 + .023 * Math.sin(time*2.6);
    leaves[0].rotation.y = .22 + .035 * Math.sin(time*2);
    leaves[1].rotation.y = -.22 - .082 * Math.sin(time*2+.55);
  } };
}