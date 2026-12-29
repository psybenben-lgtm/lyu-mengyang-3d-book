import * as THREE from "three";
import { ACTIVE_DISPLAY_FONT } from '../config/fontTheme.js';
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { canvasTexture, rng } from "../textures.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import "../audio.js";
import "../dribbleSystem.js";

// src/scenes/exhibitProps.js
function piece(parent, geometry, material, x, y, z) {
	const m = new THREE.Mesh(geometry, material);
	m.position.set(x, y, z);
	parent.add(m);
	return m;
}
function box(parent, mat, x, y, z, w, h, d, radius = .035) {
	return piece(parent, new RoundedBoxGeometry(w, h, d, 2, Math.min(radius, w / 2, h / 2, d / 2)), mat, x, y, z);
}
function tube(parent, mat, a, b, radius) {
	const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b);
	const delta = end.clone().sub(start);
	const mid = start.lerp(end, .5);
	const part = piece(parent, new THREE.CylinderGeometry(radius, radius, delta.length(), 8), mat, mid.x, mid.y, mid.z);
	part.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize());
	return part;
}

// src/scenes/italyAwards.js
const UP = new THREE.Vector3(0, 1, 0);
function batchFittings(group) {
	group.updateMatrixWorld(true);
	const local = group.matrixWorld.clone().invert();
	const buckets = /* @__PURE__ */ new Map();
	group.traverse((part) => {
		if (!part.isMesh) return;
		const geo = part.geometry.index ? part.geometry.toNonIndexed() : part.geometry.clone();
		geo.applyMatrix4(local.clone().multiply(part.matrixWorld));
		const batch = buckets.get(part.material) || [];
		batch.push(geo);
		buckets.set(part.material, batch);
	});
	group.clear();
	for (const [surface, parts] of buckets) {
		const geo = mergeGeometries(parts);
		group.add(new THREE.Mesh(geo, surface));
		parts.forEach((part) => part.dispose());
	}
}

// src/scenes/italyCelebration.js
const clamp = THREE.MathUtils.clamp;
const random = rng(7119);
const soft = window.matchMedia("(prefers-reduced-motion: reduce)");
function add(parent, geometry, material, x, y, z) {
	const mesh = new THREE.Mesh(geometry, material);
	mesh.position.set(x, y, z);
	parent.add(mesh);
	return mesh;
}
function lightTexture(star) {
	const c = document.createElement("canvas");
	c.width = c.height = 96;
	const ctx = c.getContext("2d");
	const glow = ctx.createRadialGradient(48, 48, 2, 48, 48, 47);
	glow.addColorStop(0, "#fff9dfff");
	glow.addColorStop(.38, star ? "#ffeabb90" : "#f6edd7a0");
	glow.addColorStop(1, "#fff7df00");
	ctx.fillStyle = glow;
	ctx.fillRect(0, 0, 96, 96);
	if (star) {
		ctx.fillStyle = "#fff9e1";
		ctx.beginPath();
		for (let i = 0; i < 16; i++) {
			const a = i * Math.PI / 8;
			const r = i % 2 ? 5 : i % 4 ? 21 : 46;
			ctx.lineTo(48 + r * Math.cos(a), 48 + r * Math.sin(a));
		}
		ctx.fill();
	}
	return canvasTexture(c);
}
function pressCamera(parent, x, z, flashMap, palette, index) {
	const base = new THREE.Group();
	parent.add(base);
	const { dark, steel, glass, cream } = palette;
	const height = .65 + index % 3 * .13;
	const tripod = new THREE.Group();
	base.add(tripod);
	for (let i = 0; i < 3; i++) {
		const a = i * Math.PI * 2 / 3;
		const foot = new THREE.Vector3(.27 * Math.cos(a), .02, .27 * Math.sin(a));
		const delta = new THREE.Vector3(0, height, 0).sub(foot);
		const leg = add(tripod, new THREE.CylinderGeometry(.022, .032, delta.length(), 8), steel, 0, 0, 0);
		leg.position.copy(foot).addScaledVector(delta, .5);
		leg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize());
	}
	const head = new THREE.Group();
	base.add(head);
	head.position.y = height;
	add(head, new THREE.BoxGeometry(.48, .28, .21), dark, 0, .1, 0);
	add(head, new THREE.BoxGeometry(.12, .32, .24), dark, -.2, .1, .01);
	for (const [r, len, depth, mat] of [
		[
			.124,
			.23,
			.18,
			steel
		],
		[
			.138,
			.08,
			.32,
			dark
		],
		[
			.108,
			.015,
			.365,
			glass
		]
	]) add(head, new THREE.CylinderGeometry(r, r, len, 18), mat, 0, .11, depth).rotation.x = Math.PI / 2;
	add(head, new THREE.BoxGeometry(.08, .13, .08), steel, .12, .27, 0);
	add(head, new THREE.BoxGeometry(.21, .115, .12), dark, .12, .36, 0);
	add(head, new THREE.BoxGeometry(.18, .08, .02), cream, .12, .36, .065);
	const flash = new THREE.Sprite(new THREE.SpriteMaterial({
		map: flashMap,
		transparent: true,
		depthWrite: false,
		toneMapped: false
	}));
	head.add(flash);
	flash.position.set(.12, .36, .11);
	return {
		base,
		tripod,
		head,
		flash,
		x,
		z,
		height,
		last: -1
	};
}
function streamerGeometry() {
	const pts = Array.from({ length: 19 }, (_, i) => {
		const a = i * Math.PI / 4;
		return new THREE.Vector3(.07 * Math.cos(a), i * .025, .07 * Math.sin(a));
	});
	return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, .014, 4, false);
}
function balloonCluster(parent, x, z, colors) {
	const pivot = new THREE.Group();
	pivot.position.set(x, 0, z);
	parent.add(pivot);
	const cord = new THREE.MeshStandardMaterial({
		color: 14862224,
		roughness: .9
	});
	add(pivot, new THREE.CylinderGeometry(.1, .15, .12, 10), cord, 0, .06, 0);
	const balloons = [];
	for (const [i, color] of colors.entries()) {
		const dx = (i - 1) * .49, dy = 2.52 + (i === 1 ? .42 : 0), dz = i === 1 ? -.18 : 0;
		const paint = new THREE.MeshStandardMaterial({
			color,
			roughness: .64
		});
		const string = new THREE.CatmullRomCurve3([
			new THREE.Vector3(0, .1, 0),
			new THREE.Vector3(dx * .3, dy * .46, dz + .06),
			new THREE.Vector3(dx, dy - .36, dz)
		]);
		const tether = add(pivot, new THREE.TubeGeometry(string, 10, .012, 5, false), cord, 0, 0, 0);
		const bulb = new THREE.Group();
		pivot.add(bulb);
		add(bulb, new THREE.SphereGeometry(.31, 16, 12), paint, 0, 0, 0).scale.set(.93, 1.23, .93);
		add(bulb, new THREE.ConeGeometry(.052, .09, 8), paint, 0, -.39, 0);
		balloons.push({
			bulb,
			tether,
			dx,
			dy,
			dz
		});
	}
	return {
		pivot,
		balloons
	};
}
function podiumLight(parent, x, z, tint, housing) {
	const base = new THREE.Group();
	parent.add(base);
	base.position.set(x, 0, z);
	add(base, new THREE.CylinderGeometry(.23, .27, .12, 16), housing, 0, .07, 0);
	const pivot = new THREE.Group();
	base.add(pivot);
	pivot.position.y = .19;
	add(pivot, new THREE.CylinderGeometry(.15, .13, .32, 16), housing, 0, .13, 0);
	const lens = new THREE.MeshBasicMaterial({ color: tint });
	add(pivot, new THREE.CylinderGeometry(.126, .126, .018, 16), lens, 0, .3, 0);
	const glow = new THREE.ShaderMaterial({
		uniforms: {
			tint: { value: new THREE.Color(tint) },
			power: { value: 0 }
		},
		vertexShader: "varying float height; void main(){height=uv.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
		fragmentShader: "uniform vec3 tint; uniform float power; varying float height; void main(){gl_FragColor=vec4(tint,power*0.52*(1.0-height)*(1.0-height));\n#include <colorspace_fragment>\n}",
		transparent: true,
		depthWrite: false,
		blending: THREE.AdditiveBlending
	});
	add(pivot, new THREE.CylinderGeometry(.65, .12, 3.2, 24, 1, true), glow, 0, 1.91, 0);
	return {
		base,
		pivot,
		glow
	};
}

// src/scenes/starCupProps.js
const clay$1 = (color, metalness = 0) => new THREE.MeshStandardMaterial({
	color,
	roughness: .69,
	metalness
});
const pine = clay$1(1266511);
const mint = clay$1(6924942);
const navy = clay$1(1325123);
const ivory = clay$1(16511189);
const gold = clay$1(16103486, .29);
const amber = clay$1(12349746, .21);
const rubber = clay$1(3160385);
const windowBlue = clay$1(3235185);
const red = clay$1(12994111);
function print(w, h, draw) {
	const c = document.createElement("canvas");
	c.width = w;
	c.height = h;
	draw(c.getContext("2d"), w, h);
	return new THREE.MeshBasicMaterial({
		map: canvasTexture(c),
		transparent: true,
		depthWrite: false,
		toneMapped: false
	});
}
function lettering(text, ink, paper, size = 56) {
	return print(1024, 128, (ctx, w, h) => {
		ctx.fillStyle = paper;
		ctx.fillRect(0, 0, w, h);
		ctx.textAlign = "center";
		ctx.textBaseline = "middle";
		ctx.fillStyle = ink;
		ctx.font = "bold " + size + "px " + ACTIVE_DISPLAY_FONT;
		ctx.fillText(text, w / 2, h / 2, w - 32);
	});
}
function netGoal(group) {
	const w = 2.11, h = 1.28;
	for (const x of [-2.11 / 2, w / 2]) {
		tube(group, ivory, [
			x,
			0,
			0
		], [
			x,
			h,
			0
		], .041);
		tube(group, ivory, [
			x,
			h,
			0
		], [
			x,
			.05,
			-.55
		], .024);
		tube(group, ivory, [
			x,
			.05,
			-.55
		], [
			x,
			.05,
			0
		], .022);
	}
	tube(group, ivory, [
		-2.11 / 2,
		h,
		0
	], [
		w / 2,
		h,
		0
	], .044);
	batchFittings(group);
	const lines = [];
	for (let i = 0; i <= 14; i++) {
		const x = w * (i / 14 - .5);
		lines.push(x, h, 0, x, h, -.19, x, h, -.19, x, .03, -.55);
	}
	for (let i = 0; i <= 8; i++) {
		const y = .03 + 1.25 * i / 8, z = -.55 + .36 * i / 8;
		lines.push(-2.11 / 2, y, z, w / 2, y, z);
		for (const x of [-2.11 / 2, w / 2]) lines.push(x, y, z, x, y, 0);
	}
	const g = new THREE.BufferGeometry();
	g.setAttribute("position", new THREE.Float32BufferAttribute(lines, 3));
	const net = new THREE.LineSegments(g, new THREE.LineBasicMaterial({
		color: 15135711,
		transparent: true,
		opacity: .87
	}));
	group.add(net);
	return net;
}
function cornerFlag(group) {
	tube(group, ivory, [
		0,
		0,
		0
	], [
		0,
		1.03,
		0
	], .022);
	const g = new THREE.BufferGeometry();
	g.setAttribute("position", new THREE.Float32BufferAttribute([
		0,
		1.01,
		0,
		.42,
		.85,
		.055,
		0,
		.68,
		0
	], 3));
	g.computeVertexNormals();
	const cloth = red.clone();
	cloth.side = THREE.DoubleSide;
	piece(group, g, cloth, 0, 0, 0);
}
function cupSculpture(group, inscription = "STAR MOVEMENT") {
	box(group, pine, 0, .09, 0, .84, .16, .69, .06);
	box(group, amber, 0, .191, 0, .67, .075, .55);
	const surface = gold.clone();
	piece(group, new THREE.LatheGeometry([
		[0, .22],
		[.24, .22],
		[.27, .27],
		[.2, .32],
		[.078, .38],
		[.064, .56],
		[.17, .6],
		[.27, .74],
		[.35, 1.01],
		[.36, 1.08],
		[.31, 1.1],
		[.3, 1.03],
		[.24, .83],
		[.13, .68],
		[0, .66]
	].map(([x, y]) => new THREE.Vector2(x, y)), 48), surface, 0, 0, 0);
	for (const side of [-1, 1]) {
		const path = new THREE.CatmullRomCurve3([
			[.3, 1],
			[.52, 1.01],
			[.54, .87],
			[.43, .73],
			[.24, .71]
		].map(([x, y]) => new THREE.Vector3(x * side, y, 0)));
		piece(group, new THREE.TubeGeometry(path, 18, .035, 8, false), gold, 0, 0, 0);
		box(group, side === 1 ? pine : red, side * .43, .66, .01, .066, .37, .033).rotation.z = side * .16;
	}
	piece(group, new THREE.PlaneGeometry(.54, .1), lettering(inscription, "#fff1bd", "#80542e", 95), 0, .125, .351);
	batchFittings(group);
	return surface;
}

// src/scenes/cup2034Art.js
const clay = (color, metalness = 0) => new THREE.MeshStandardMaterial({
	color,
	metalness,
	roughness: .76
});
const ink = clay(1457731);
const jade = clay(2722678);
clay(10080947);
const cream = clay(16772553);
const coral = clay(13324356);
const brass = clay(14527064, .19);
const bronze = clay(13206339, .28);
const white = clay(16775138);
function group(parent, x = 0, y = 0, z = 0) {
	const g = new THREE.Group();
	parent.add(g);
	g.position.set(x, y, z);
	return g;
}

// src/scenes/cup2034Effects.js
const TAU = Math.PI * 2;
const palettes = [
	[
		16755783,
		16771490,
		14241092,
		16774350
	],
	[
		9234938,
		16767614,
		7384810,
		16773326
	],
	[
		16502883,
		16344660,
		16770720,
		14497610
	],
	[
		16045693,
		7720378,
		16360329,
		16771776
	],
	[
		16759118,
		16742222,
		16770996,
		9685706
	],
	[
		6869425,
		16108893,
		15590573,
		14510153
	],
	[
		16770199,
		15179985,
		10469375,
		16760197
	]
];
function createCupEffects(parent) {
	const root = group(parent);
	const dustMat = new THREE.MeshBasicMaterial({
		color: 16777215,
		side: THREE.DoubleSide,
		toneMapped: false
	});
	const pieces = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), dustMat, 220);
	pieces.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
	pieces.frustumCulled = false;
	root.add(pieces);
	const particles = [], rings = [], geom = new THREE.RingGeometry(.91, 1, 64);
	const dummy = new THREE.Object3D(), color = new THREE.Color();
	for (let i = 0; i < 6; i++) {
		const r = new THREE.Mesh(geom, new THREE.MeshBasicMaterial({
			transparent: true,
			opacity: 0,
			depthWrite: false,
			side: THREE.DoubleSide,
			toneMapped: false
		}));
		r.rotation.x = -Math.PI / 2;
		r.visible = false;
		root.add(r);
		rings.push({
			r,
			age: 2,
			duration: 1,
			size: 1
		});
	}
	const pathMat = new THREE.LineBasicMaterial({
		color: 16773288,
		transparent: true,
		opacity: .88,
		depthWrite: false,
		toneMapped: false
	});
	const pathGeometry = new THREE.BufferGeometry();
	const points = /* @__PURE__ */ new Float32Array(252);
	pathGeometry.setAttribute("position", new THREE.BufferAttribute(points, 3).setUsage(THREE.DynamicDrawUsage));
	pathGeometry.setDrawRange(0, 0);
	const trail = new THREE.Line(pathGeometry, pathMat);
	trail.frustumCulled = false;
	root.add(trail);
	const history = [];
	let page = 0;
	const atmosphere = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 4), new THREE.MeshBasicMaterial({
		color: 12311524,
		transparent: true,
		opacity: .58,
		depthWrite: false
	}), 58);
	atmosphere.frustumCulled = false;
	root.add(atmosphere);
	function emit(x, y, z, type = "paper", intensity = 1) {
		const flare = type === "flare", splash = type === "splash", smoke = type === "dust";
		const count = Math.round((flare ? 32 : splash ? 19 : smoke ? 10 : 47) * intensity);
		for (let i = 0; i < count; i++) {
			const a = 2.39996 * i + Math.random() * .5, rad = (.5 + Math.random() * 1.25) * (flare ? 1.8 : 1);
			const speed = smoke ? .45 : splash ? .86 : 1;
			particles.push({
				x,
				y,
				z,
				dx: Math.cos(a) * rad * speed,
				dy: (smoke ? .48 : splash ? 1 : 1.6) + Math.random() * (flare ? 2 : 1.2),
				dz: Math.sin(a) * rad * speed,
				age: 0,
				life: smoke ? .55 : splash ? .66 : .95 + Math.random() * .48,
				turn: Math.random() * TAU,
				col: splash ? 11790565 : smoke ? 14601629 : palettes[page][i % 4],
				w: flare ? .032 : smoke ? .056 : .068,
				h: flare ? .27 : splash ? .1 : .14,
				gravity: flare ? 2.9 : 3.9
			});
		}
		if (particles.length > 220) particles.splice(0, particles.length - 220);
	}
	function ripple(x, z, size = 1.5) {
		const state = rings.find((n) => !n.r.visible) || rings[0];
		state.age = 0;
		state.duration = .7;
		state.size = size;
		state.r.position.set(x, .415, z);
		state.r.material.color.setHex(palettes[page][0]);
		state.r.visible = true;
	}
	return {
		emit,
		ripple,
		reset(i) {
			page = i;
			particles.length = history.length = 0;
			rings.forEach((n) => n.r.visible = false);
			pathGeometry.setDrawRange(0, 0);
		},
		trace(ball, on) {
			if (!on) {
				history.length = 0;
				pathGeometry.setDrawRange(0, 0);
				return;
			}
			const prev = history.at(-1);
			if (prev && prev.distanceTo(ball) > 2.6) history.length = 0;
			if (!history.length || history.at(-1).distanceToSquared(ball) > .001) history.push(ball.clone());
			if (history.length > 16) history.shift();
			history.forEach((pt, i) => pt.toArray(points, i * 3));
			pathGeometry.attributes.position.needsUpdate = true;
			pathGeometry.setDrawRange(0, history.length);
		},
		drawTrajectory(start, tx, tz, progress, lift) {
			const count = 26;
			for (let i = 0; i < count; i++) {
				const u = i / 25 * progress;
				points[i * 3] = start.x + (tx - start.x) * u;
				points[i * 3 + 1] = start.y + Math.sin(u * Math.PI) * lift;
				points[i * 3 + 2] = start.z + (tz - start.z) * u;
			}
			pathGeometry.attributes.position.needsUpdate = true;
			pathGeometry.setDrawRange(0, count);
		},
		update(t, dt) {
			pieces.count = 0;
			for (let i = particles.length - 1; i >= 0; i--) {
				const p = particles[i];
				p.age += dt;
				if (p.age >= p.life) {
					particles.splice(i, 1);
					continue;
				}
				const a = p.age, u = a / p.life, fade = Math.min(1, (1 - u) * 4);
				dummy.position.set(p.x + p.dx * a, p.y + p.dy * a - .5 * p.gravity * a * a, p.z + p.dz * a);
				dummy.rotation.set(p.turn + a * 4, p.turn + a * 3, p.turn + a * 3.5);
				dummy.scale.set(p.w * fade, p.h * fade, 1);
				dummy.updateMatrix();
				pieces.setMatrixAt(pieces.count, dummy.matrix);
				pieces.setColorAt(pieces.count, color.setHex(p.col));
				pieces.count++;
			}
			pieces.instanceMatrix.needsUpdate = true;
			if (pieces.instanceColor) pieces.instanceColor.needsUpdate = true;
			for (const n of rings) {
				if (!n.r.visible) continue;
				n.age += dt;
				const u = n.age / n.duration;
				n.r.visible = u < 1;
				n.r.scale.setScalar(.12 + u * n.size);
				n.r.material.opacity = .66 * Math.max(0, 1 - u);
			}
			atmosphere.visible = page === 1 || page === 6 || page === 3;
			if (atmosphere.visible) {
				const rain = page === 1, night = page === 6;
				atmosphere.count = rain ? 58 : night ? 39 : 14;
				atmosphere.material.color.setHex(rain ? 12772858 : night ? 16768660 : 16178067);
				for (let i = 0; i < atmosphere.count; i++) {
					const u = (i * .618 + t * (rain ? .85 : .2)) % 1;
					const x = Math.sin(i * 16.7) * 5.95;
					dummy.position.set(x + (rain ? -.27 * u : .17 * Math.sin(t + i)), rain ? 2.78 * (1 - u) : .54 + u * 1.7, Math.sin(i * 7.31) * 2.95);
					dummy.rotation.set(0, 0, rain ? -.14 : 0);
					dummy.scale.set(rain ? .009 : .03, rain ? .105 : .03, rain ? .009 : .03);
					dummy.updateMatrix();
					atmosphere.setMatrixAt(i, dummy.matrix);
				}
				atmosphere.instanceMatrix.needsUpdate = true;
			}
		}
	};
}

export { balloonCluster, batchFittings, box, cornerFlag, createCupEffects, cupSculpture, lightTexture, netGoal, piece, podiumLight, pressCamera, streamerGeometry, tube };