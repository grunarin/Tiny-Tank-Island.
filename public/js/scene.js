/**
 * 3D Low-Poly Tropical Island Battlefield + Third-Person Camera + Mini-Map Radar
 */

import * as THREE from "three";
import { createCuteTank } from "./tank.js";

function flatMat(color, roughness = 0.82, metalness = 0.02) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    flatShading: true,
  });
}

function makeFloatingTextSprite(text, color = "#ffffff", bg = "rgba(18,28,45,0.75)") {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext("2d");
  ctx.font = "800 38px 'Kanit', 'Fredoka', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const w = Math.min(240, ctx.measureText(text).width + 38);
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect((256 - w) / 2, 18, w, 58, 18);
  ctx.fill();

  ctx.fillStyle = color;
  ctx.fillText(text, 128, 48);

  const tex = new THREE.CanvasTexture(canvas);
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(3.4, 1.3, 1);
  return sprite;
}

function makeCrackedStoneTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");

  // Warm weathered concrete/stone grey matching Hill 350 sculpture
  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, "#b4babf");
  grad.addColorStop(0.5, "#9ea5ab");
  grad.addColorStop(1, "#878f96");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle mottled stone patches
  for (let i = 0; i < 45; i++) {
    ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.06)" : "rgba(30,38,46,0.06)";
    ctx.beginPath();
    ctx.arc(
      (i * 97) % 512,
      (i * 151) % 512,
      20 + (i % 5) * 14,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  // Iconic branching weathered stone cracks like the real Hill 350 sculpture
  ctx.strokeStyle = "rgba(42, 48, 54, 0.58)";
  ctx.lineWidth = 3;
  const cracks = [
    [[40, 20], [110, 95], [175, 130], [240, 210]],
    [[110, 95], [85, 165], [130, 235]],
    [[340, 15], [310, 105], [365, 195], [320, 290], [390, 380]],
    [[365, 195], [445, 240], [485, 310]],
    [[55, 320], [140, 355], [215, 425], [185, 495]],
    [[240, 210], [275, 310], [245, 410]],
  ];
  for (const pts of cracks) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i][0], pts[i][1]);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(0.32, 0.32);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeSmoothPolyShape(points) {
  // Build a smooth chunky rounded contour from control points using quadratic curves
  const shape = new THREE.Shape();
  const n = points.length;
  for (let i = 0; i < n; i++) {
    const p0 = points[i];
    const p1 = points[(i + 1) % n];
    const mx = (p0[0] + p1[0]) * 0.5;
    const my = (p0[1] + p1[1]) * 0.5;
    if (i === 0) {
      const prev = points[n - 1];
      shape.moveTo((prev[0] + p0[0]) * 0.5, (prev[1] + p0[1]) * 0.5);
    }
    shape.quadraticCurveTo(p0[0], p0[1], mx, my);
  }
  shape.closePath();
  return shape;
}

function createRoundedRectPath(x, y, w, h, r, isHole = false) {
  const path = isHole ? new THREE.Path() : new THREE.Shape();
  const rr = Math.min(r, w * 0.5, h * 0.5);
  path.moveTo(x + rr, y);
  path.lineTo(x + w - rr, y);
  path.quadraticCurveTo(x + w, y, x + w, y + rr);
  path.lineTo(x + w, y + h - rr);
  path.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  path.lineTo(x + rr, y + h);
  path.quadraticCurveTo(x, y + h, x, y + h - rr);
  path.lineTo(x, y + rr);
  path.quadraticCurveTo(x, y, x + rr, y);
  path.closePath();
  return path;
}

function createSculpted350Digits() {
  const group = new THREE.Group();
  const stoneTex = makeCrackedStoneTexture();
  const stoneMat = new THREE.MeshStandardMaterial({
    map: stoneTex,
    color: 0xd7dce0,
    roughness: 0.88,
    metalness: 0.04,
    flatShading: true,
  });

  const extrudeCfg = {
    depth: 1.12,
    bevelEnabled: true,
    bevelThickness: 0.14,
    bevelSize: 0.11,
    bevelSegments: 2,
    curveSegments: 10,
  };

  // --- Digit "3" (left) ---
  const shape3 = makeSmoothPolyShape([
    [-0.98, 2.38],
    [-0.92, 2.92],
    [-0.45, 3.26],
    [0.45, 3.26],
    [0.94, 2.94],
    [1.06, 2.42],
    [1.02, 2.0],
    [0.68, 1.66],
    [1.08, 1.24],
    [1.08, 0.68],
    [0.86, 0.2],
    [0.36, 0.0],
    [-0.5, 0.0],
    [-0.95, 0.3],
    [-1.04, 0.86],
    [-0.38, 0.9],
    [-0.26, 0.68],
    [0.24, 0.68],
    [0.38, 0.88],
    [0.38, 1.18],
    [0.18, 1.35],
    [-0.36, 1.35],
    [-0.36, 1.94],
    [0.18, 1.94],
    [0.35, 2.12],
    [0.35, 2.4],
    [0.18, 2.57],
    [-0.28, 2.57],
    [-0.38, 2.38],
  ]);
  const geo3 = new THREE.ExtrudeGeometry(shape3, extrudeCfg);
  geo3.translate(0, 0, -extrudeCfg.depth * 0.5);
  const mesh3 = new THREE.Mesh(geo3, stoneMat);
  mesh3.position.set(-2.35, 0, 0);
  mesh3.castShadow = true;
  mesh3.receiveShadow = true;
  group.add(mesh3);

  // --- Digit "5" (center) ---
  const shape5 = makeSmoothPolyShape([
    [0.94, 3.22],
    [-0.9, 3.22],
    [-0.98, 1.54],
    [-0.24, 1.54],
    [0.24, 1.54],
    [0.38, 1.36],
    [0.38, 0.86],
    [0.22, 0.67],
    [-0.3, 0.67],
    [-0.42, 0.94],
    [-1.02, 0.94],
    [-1.0, 0.44],
    [-0.56, 0.04],
    [0.44, 0.0],
    [0.92, 0.3],
    [1.06, 0.84],
    [1.06, 1.5],
    [0.86, 2.0],
    [0.4, 2.22],
    [-0.26, 2.22],
    [-0.26, 2.54],
    [0.94, 2.54],
  ]);
  const geo5 = new THREE.ExtrudeGeometry(shape5, extrudeCfg);
  geo5.translate(0, 0, -extrudeCfg.depth * 0.5);
  const mesh5 = new THREE.Mesh(geo5, stoneMat);
  mesh5.position.set(0.0, 0, 0);
  mesh5.castShadow = true;
  mesh5.receiveShadow = true;
  group.add(mesh5);

  // --- Digit "0" (right, with real hollow center opening!) ---
  const shape0 = createRoundedRectPath(-1.08, 0.0, 2.16, 3.28, 0.86, false);
  const hole0 = createRoundedRectPath(-0.44, 0.66, 0.88, 1.96, 0.38, true);
  shape0.holes.push(hole0);
  const geo0 = new THREE.ExtrudeGeometry(shape0, extrudeCfg);
  geo0.translate(0, 0, -extrudeCfg.depth * 0.5);
  const mesh0 = new THREE.Mesh(geo0, stoneMat);
  mesh0.position.set(2.38, 0, 0);
  mesh0.castShadow = true;
  mesh0.receiveShadow = true;
  group.add(mesh0);

  return group;
}

export class GameScene {
  constructor(canvas, minimapCanvas) {
    this.canvas = canvas;
    this.minimapCanvas = minimapCanvas;
    this.minimapCtx = minimapCanvas ? minimapCanvas.getContext("2d") : null;

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x74d4ff);
    this.scene.fog = new THREE.FogExp2(0x88dcff, 0.0046);

    // Portrait-friendly FOV for 9:16 mobile view!
    this.camera = new THREE.PerspectiveCamera(58, 9 / 16, 0.5, 360);
    this.camera.position.set(0, 14, 46);
    this.camera.lookAt(0, 1, 25);

    this.mapBuilt = false;
    this.mapConfig = null;
    this.localPlayerId = null;

    this.tanks = new Map();       // playerId -> { meshObj, targetX, targetZ, targetYaw, ... }
    this.projectiles = new Map(); // projId -> Mesh
    this.crates = new Map();      // crateId -> { group, type, baseY }
    this.particles = [];
    this.floatingTexts = [];
    this.clouds = [];
    this.fortressVisuals = {};

    this.oceanGeo = null;
    this.oceanBaseY = null;
    this.time = 0;

    // Camera smooth state + trauma shake
    this.camPos = new THREE.Vector3(0, 14, 46);
    this.camLook = new THREE.Vector3(0, 1.5, 25);
    this.shakeAmount = 0;

    // Last server state for radar
    this.lastState = null;

    this._setupLights();
    this._setupSkyAndOcean();
    this.resize();
  }

  _setupLights() {
    const hemi = new THREE.HemisphereLight(0xd8f5ff, 0x4ca66b, 0.95);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff6dc, 1.45);
    sun.position.set(42, 68, 35);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 1024;
    sun.shadow.mapSize.height = 1024;
    sun.shadow.camera.near = 10;
    sun.shadow.camera.far = 190;
    const d = 62;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.bias = -0.0005;
    this.scene.add(sun);

    const rim = new THREE.DirectionalLight(0x8be9fd, 0.35);
    rim.position.set(-45, 25, -40);
    this.scene.add(rim);
  }

  _setupSkyAndOcean() {
    // Sparkling animated low-poly ocean
    const oceanGeo = new THREE.PlaneGeometry(340, 340, 34, 34);
    oceanGeo.rotateX(-Math.PI / 2);
    const pos = oceanGeo.attributes.position;
    this.oceanBaseY = new Float32Array(pos.count);
    for (let i = 0; i < pos.count; i++) {
      this.oceanBaseY[i] = (Math.random() - 0.5) * 0.35;
      pos.setY(i, this.oceanBaseY[i]);
    }
    oceanGeo.computeVertexNormals();
    this.oceanGeo = oceanGeo;

    const oceanMat = new THREE.MeshStandardMaterial({
      color: 0x1cb5e0,
      emissive: 0x06486b,
      emissiveIntensity: 0.25,
      roughness: 0.35,
      metalness: 0.1,
      flatShading: true,
    });
    const ocean = new THREE.Mesh(oceanGeo, oceanMat);
    ocean.position.y = -1.25;
    ocean.receiveShadow = true;
    this.scene.add(ocean);

    // Cute puffy Low-Poly clouds drifting high in the sky
    const cloudMat = flatMat(0xffffff, 0.9);
    for (let i = 0; i < 12; i++) {
      const cloud = new THREE.Group();
      const puffs = 3 + Math.floor(Math.random() * 2);
      for (let p = 0; p < puffs; p++) {
        const g = new THREE.DodecahedronGeometry(2.4 + Math.random() * 1.8, 0);
        const m = new THREE.Mesh(g, cloudMat);
        m.position.set((p - 1.2) * 2.4, (Math.random() - 0.5) * 0.9, (Math.random() - 0.5) * 1.4);
        m.scale.set(1.2, 0.72, 1.0);
        cloud.add(m);
      }
      const angle = (i / 12) * Math.PI * 2;
      const dist = 58 + Math.random() * 48;
      cloud.position.set(Math.cos(angle) * dist, 28 + Math.random() * 14, Math.sin(angle) * dist);
      this.scene.add(cloud);
      this.clouds.push({ group: cloud, angle, dist, speed: 0.012 + Math.random() * 0.012 });
    }
  }

  buildMap(mapConfig) {
    if (this.mapBuilt) return;
    this.mapBuilt = true;
    this.mapConfig = mapConfig;
    const R = mapConfig.islandRadius || 51;

    // 1. White sea foam ring
    const foamGeo = new THREE.RingGeometry(R + 3.2, R + 6.4, 28);
    foamGeo.rotateX(-Math.PI / 2);
    const foamMat = new THREE.MeshBasicMaterial({
      color: 0xe6fbff,
      transparent: true,
      opacity: 0.65,
    });
    this.foamRing = new THREE.Mesh(foamGeo, foamMat);
    this.foamRing.position.y = -0.85;
    this.scene.add(this.foamRing);

    // 2. Underwater rocky base + Golden Sandy Beach (top at y = -0.05)
    const beachGeo = new THREE.CylinderGeometry(R + 3.2, R + 8.5, 2.2, 24);
    const beachMat = flatMat(0xffdf8e, 0.92);
    const beach = new THREE.Mesh(beachGeo, beachMat);
    beach.position.y = -1.15;
    beach.receiveShadow = true;
    this.scene.add(beach);

    // 3. Vibrant Lush Green Grass Island Top (top at y = +0.025, cleanly above beach)
    const grassGeo = new THREE.CylinderGeometry(R - 4.2, R - 2.0, 0.75, 24);
    const grassMat = flatMat(0x52c459, 0.88);
    const grass = new THREE.Mesh(grassGeo, grassMat);
    grass.position.y = -0.35;
    grass.receiveShadow = true;
    this.scene.add(grass);

    // 4. Cute central sand plaza & battle road connecting both fortresses
    const roadMat = flatMat(0xf4d58d, 0.95);
    const roadGeo = new THREE.BoxGeometry(8.5, 0.08, 72);
    const road = new THREE.Mesh(roadGeo, roadMat);
    road.position.y = 0.03;
    road.receiveShadow = true;
    this.scene.add(road);

    const plazaGeo = new THREE.CylinderGeometry(11.5, 12.2, 0.12, 12);
    const plaza = new THREE.Mesh(plazaGeo, flatMat(0xe8d7a8, 0.92));
    plaza.position.y = 0.03;
    plaza.receiveShadow = true;
    this.scene.add(plaza);

    // Decorative cute island details (tiny beach starfish & meadow flowers)
    this._addIslandDecor(R);

    // 5. Build Fortresses (Team A Red & Team B Blue)
    this._buildFortress("A", mapConfig.fortresses.A);
    this._buildFortress("B", mapConfig.fortresses.B);

    // 6. Build Obstacles matching server collisions exactly
    for (const obs of mapConfig.obstacles) {
      if (obs.kind === "fortress_A" || obs.kind === "fortress_B") continue;
      this._buildObstacle(obs);
    }
  }

  _addIslandDecor(R) {
    const flowerColors = [0xff758f, 0xffd166, 0xffffff, 0xc77dff, 0xff9f1c];
    const stemMat = flatMat(0x2f9e44);
    for (let i = 0; i < 42; i++) {
      const ang = Math.random() * Math.PI * 2;
      const dist = 14 + Math.random() * (R - 20);
      const x = Math.cos(ang) * dist;
      const z = Math.sin(ang) * dist;
      if (Math.abs(x) < 6) continue;
      const flower = new THREE.Group();
      const head = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.28, 0),
        flatMat(flowerColors[i % flowerColors.length])
      );
      head.position.y = 0.34;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.32, 4), stemMat);
      stem.position.y = 0.16;
      flower.add(stem, head);
      flower.position.set(x, 0.02, z);
      this.scene.add(flower);
    }

    // Scenic perimeter palm trees just outside playable radius on beach
    for (let i = 0; i < 14; i++) {
      const ang = (i / 14) * Math.PI * 2 + 0.18;
      const dist = R + 0.5;
      const palm = this._createPalmTree(1.0 + Math.random() * 0.35);
      palm.position.set(Math.cos(ang) * dist, 0.0, Math.sin(ang) * dist);
      palm.rotation.y = Math.random() * Math.PI * 2;
      this.scene.add(palm);
    }
  }

  _createPalmTree(scale = 1.0) {
    const g = new THREE.Group();
    const trunkMat = flatMat(0xb07d4f, 0.9);
    const leafMat = flatMat(0x2ec44d, 0.78);
    const cocoMat = flatMat(0x6f4518, 0.85);

    // Curved low-poly segmented trunk
    let y = 0;
    let leanX = 0;
    for (let i = 0; i < 4; i++) {
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.28 - i * 0.04, 0.35 - i * 0.04, 1.25, 6), trunkMat);
      seg.position.set(leanX, y + 0.6, 0);
      seg.rotation.z = -0.09 * (i + 1);
      seg.castShadow = true;
      g.add(seg);
      y += 1.12;
      leanX += 0.14 * (i + 1);
    }

    // Crown of 6 fronds
    const top = new THREE.Group();
    top.position.set(leanX, y + 0.1, 0);
    for (let f = 0; f < 6; f++) {
      const frond = new THREE.Mesh(new THREE.ConeGeometry(0.75, 2.8, 4), leafMat);
      frond.scale.set(1.0, 1.0, 0.25);
      frond.rotation.z = Math.PI / 2 + 0.35;
      frond.rotation.y = (f / 6) * Math.PI * 2;
      frond.position.set(Math.cos((f / 6) * Math.PI * 2) * 1.15, -0.1, -Math.sin((f / 6) * Math.PI * 2) * 1.15);
      frond.castShadow = true;
      top.add(frond);
    }

    // Cute coconuts
    for (let c = 0; c < 3; c++) {
      const coco = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), cocoMat);
      const a = (c / 3) * Math.PI * 2;
      coco.position.set(Math.cos(a) * 0.32, -0.35, Math.sin(a) * 0.32);
      top.add(coco);
    }

    g.add(top);
    g.scale.setScalar(scale);
    return g;
  }

  _buildFortress(team, cfg) {
    const isRed = team === "A";
    const teamColor = isRed ? 0xff4d5a : 0x2f8bff;
    const enemyColor = isRed ? 0x2f8bff : 0xff4d5a;
    const roofColor = isRed ? 0xe03131 : 0x1971c2;

    const group = new THREE.Group();
    group.position.set(cfg.x, 0, cfg.towerZ);

    // Castle stone base
    const stoneMat = flatMat(0xeef2f6, 0.85);
    const teamMat = flatMat(teamColor, 0.65);
    const roofMat = flatMat(roofColor, 0.7);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(3.7, 4.3, 4.4, 8), stoneMat);
    base.position.y = 2.2;
    base.castShadow = true;
    base.receiveShadow = true;
    group.add(base);

    // Colorful team trim ring
    const band = new THREE.Mesh(new THREE.CylinderGeometry(3.85, 3.85, 0.8, 8), teamMat);
    band.position.y = 3.8;
    group.add(band);

    // Cute battlements around top
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const merlon = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.9, 0.85), stoneMat);
      merlon.position.set(Math.cos(a) * 3.35, 4.75, Math.sin(a) * 3.35);
      merlon.rotation.y = -a;
      merlon.castShadow = true;
      group.add(merlon);
    }

    // Inner turret roof cone
    const spire = new THREE.Mesh(new THREE.ConeGeometry(2.6, 3.2, 8), roofMat);
    spire.position.y = 6.2;
    spire.castShadow = true;
    group.add(spire);

    // Door facing center of island
    const doorDir = isRed ? -1 : 1;
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.2, 0.6), flatMat(0x6f4e37));
    door.position.set(0, 1.1, doorDir * 3.9);
    group.add(door);

    // Tall Flag Pole
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 6.2, 6), flatMat(0xf8f9fa));
    pole.position.y = 9.5;
    group.add(pole);

    // Animated team flag (lowers & swaps color as enemy captures!)
    const flagMat = flatMat(teamColor, 0.45);
    const flag = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.45, 0.12), flagMat);
    flag.position.set(1.45, 11.7, 0);
    group.add(flag);

    this.scene.add(group);

    // Glowing Capture Zone Ring in front courtyard of fortress
    const ringGeo = new THREE.RingGeometry(cfg.captureRadius - 0.55, cfg.captureRadius, 32);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: teamColor,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.set(cfg.x, 0.12, cfg.z);
    this.scene.add(ring);

    // Translucent capture fill disc that expands as capture progresses!
    const fillGeo = new THREE.CircleGeometry(cfg.captureRadius - 0.6, 32);
    fillGeo.rotateX(-Math.PI / 2);
    const fillMat = new THREE.MeshBasicMaterial({
      color: enemyColor,
      transparent: true,
      opacity: 0.34,
    });
    const fill = new THREE.Mesh(fillGeo, fillMat);
    fill.position.set(cfg.x, 0.1, cfg.z);
    fill.scale.set(0.01, 0.01, 0.01);
    this.scene.add(fill);

    this.fortressVisuals[team] = {
      flag,
      flagMat,
      ring,
      ringMat,
      fill,
      teamColor: new THREE.Color(teamColor),
      enemyColor: new THREE.Color(enemyColor),
    };
  }

  _buildObstacle(obs) {
    const g = new THREE.Group();
    g.position.set(obs.x, 0, obs.z);

    if (obs.kind === "ruin") {
      const stone = flatMat(0xdce1e8, 0.88);
      const gold = flatMat(0xffd166, 0.55);
      const base = new THREE.Mesh(new THREE.BoxGeometry(obs.r * 1.65, 1.0, obs.r * 1.65), stone);
      base.position.y = 0.5;
      base.castShadow = true;
      base.receiveShadow = true;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(obs.r * 0.55, obs.r * 0.68, 3.6, 6), stone);
      col.position.y = 2.4;
      col.castShadow = true;
      const cap = new THREE.Mesh(new THREE.OctahedronGeometry(obs.r * 0.48, 0), gold);
      cap.position.y = 4.7;
      cap.castShadow = true;
      g.add(base, col, cap);
    } else if (obs.kind === "rock_palm" || obs.kind === "rock") {
      const rockMat = flatMat(0x95a5a6, 0.92);
      const mainRock = new THREE.Mesh(new THREE.DodecahedronGeometry(obs.r * 0.88, 0), rockMat);
      mainRock.position.y = obs.r * 0.45;
      mainRock.scale.set(1.08, 0.72, 1.02);
      mainRock.castShadow = true;
      mainRock.receiveShadow = true;
      g.add(mainRock);

      const subRock = new THREE.Mesh(new THREE.DodecahedronGeometry(obs.r * 0.48, 0), flatMat(0x7f8c8d));
      subRock.position.set(obs.r * 0.45, obs.r * 0.25, obs.r * 0.3);
      subRock.castShadow = true;
      g.add(subRock);

      if (obs.kind === "rock_palm") {
        const palm = this._createPalmTree(1.15);
        palm.position.set(-0.4, obs.r * 0.5, -0.3);
        g.add(palm);
      }
    } else if (obs.kind === "palm_cluster") {
      const bushMat = flatMat(0x37b24d, 0.85);
      const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(obs.r * 0.78, 0), bushMat);
      bush.position.y = 0.8;
      bush.scale.set(1.15, 0.65, 1.15);
      bush.castShadow = true;
      g.add(bush);
      const palm = this._createPalmTree(1.05);
      palm.position.set(0.3, 0.3, 0.2);
      g.add(palm);
    } else if (obs.kind === "stone_350") {
      // Gentle Low-Poly Grassy Hill (เนิน 350)
      const hillBase = new THREE.Mesh(
        new THREE.CylinderGeometry(5.1, 7.2, 1.0, 12),
        flatMat(0x46b850, 0.9)
      );
      hillBase.position.y = 0.48;
      hillBase.receiveShadow = true;
      hillBase.castShadow = true;
      g.add(hillBase);

      const hillTop = new THREE.Mesh(
        new THREE.CylinderGeometry(3.8, 5.2, 0.72, 12),
        flatMat(0x5fd166, 0.88)
      );
      hillTop.position.y = 1.28;
      hillTop.receiveShadow = true;
      hillTop.castShadow = true;
      g.add(hillTop);

      // Iconic Hill 350 Sculpture Assembly (slightly angled toward central battle lane)
      const sculptureGroup = new THREE.Group();
      sculptureGroup.position.y = 1.62;
      sculptureGroup.rotation.y = -0.22;

      // Low flat concrete/stone base slab under the giant 350 numbers
      const baseSlab = new THREE.Mesh(
        new THREE.BoxGeometry(7.9, 0.34, 2.35),
        flatMat(0xc8ced3, 0.92)
      );
      baseSlab.position.y = 0.16;
      baseSlab.castShadow = true;
      baseSlab.receiveShadow = true;
      sculptureGroup.add(baseSlab);

      // Giant 3D sculpted stone digits "3", "5", "0" (with real hollow hole in 0!)
      const digits350 = createSculpted350Digits();
      digits350.position.y = 0.34;
      digits350.scale.setScalar(0.95);
      sculptureGroup.add(digits350);

      // Warm reddish-brown natural rocks tucked around the base (matching the reference photo!)
      const brownRockMat = flatMat(0xa4643b, 0.92);
      const tanRockMat = flatMat(0xc28554, 0.9);
      [
        [-4.25, 0.35, 0.65, 0.78, brownRockMat],
        [-3.95, 0.25, 1.45, 0.48, tanRockMat],
        [4.2, 0.32, 0.55, 0.72, brownRockMat],
        [3.85, 0.22, -1.1, 0.58, tanRockMat],
      ].forEach(([rx, ry, rz, rr, mat]) => {
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(rr, 0), mat);
        rock.position.set(rx, ry, rz);
        rock.scale.set(1.25, 0.72, 1.05);
        rock.castShadow = true;
        sculptureGroup.add(rock);
      });

      // Tropical palm/banana tree on the left edge & low green bush on the right (like the photo!)
      const sidePalm = this._createPalmTree(0.82);
      sidePalm.position.set(-4.55, -0.35, -0.7);
      sculptureGroup.add(sidePalm);

      const sideBush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.82, 0), flatMat(0x2f9e44, 0.86));
      sideBush.position.set(4.55, 0.3, -0.35);
      sideBush.scale.set(1.1, 0.95, 1.0);
      sideBush.castShadow = true;
      sculptureGroup.add(sideBush);

      g.add(sculptureGroup);
    } else if (obs.kind === "barricade") {
      const woodMat = flatMat(0xd08c4f, 0.86);
      const strapMat = flatMat(0x5c677d, 0.6);
      const box1 = new THREE.Mesh(new THREE.BoxGeometry(obs.r * 1.4, 1.6, obs.r * 1.1), woodMat);
      box1.position.y = 0.8;
      box1.castShadow = true;
      box1.receiveShadow = true;
      const strap = new THREE.Mesh(new THREE.BoxGeometry(obs.r * 1.44, 0.24, obs.r * 1.14), strapMat);
      strap.position.y = 0.8;
      g.add(box1, strap);
    }

    this.scene.add(g);
  }

  _createCrateMesh(type) {
    const group = new THREE.Group();
    const isHealth = type === "health";

    // Outer box
    const boxColor = isHealth ? 0xf8fff9 : 0xffb703;
    const trimColor = isHealth ? 0x20c997 : 0xfb8500;
    const box = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.75, 1.75), flatMat(boxColor, 0.5));
    box.castShadow = true;
    group.add(box);

    // Corner frame / band
    const band = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.32, 1.86), flatMat(trimColor, 0.45));
    group.add(band);

    if (isHealth) {
      // Cute 3D bright red/pink medical cross on top & sides
      const crossMat = flatMat(0xff4d6d, 0.4);
      const bar1 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.28, 0.32), crossMat);
      bar1.position.y = 0.92;
      const bar2 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.95), crossMat);
      bar2.position.y = 0.92;
      group.add(bar1, bar2);

      // Front/back crosses
      const f1 = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.26, 1.84), crossMat);
      const f2 = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.82, 1.84), crossMat);
      group.add(f1, f2);
    } else {
      // 3 Cute golden ammo shells sticking out on top!
      const shellMat = flatMat(0xffd166, 0.3, 0.4);
      const tipMat = flatMat(0xe63946, 0.4);
      [-0.42, 0, 0.42].forEach((ox) => {
        const s = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.55, 6), shellMat);
        s.position.set(ox, 1.12, 0);
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.28, 6), tipMat);
        tip.position.set(ox, 1.52, 0);
        group.add(s, tip);
      });
    }

    // Glowing ring underneath
    const haloGeo = new THREE.RingGeometry(1.15, 1.55, 16);
    haloGeo.rotateX(-Math.PI / 2);
    const haloMat = new THREE.MeshBasicMaterial({
      color: isHealth ? 0x38d9a9 : 0xffd43b,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
    });
    const halo = new THREE.Mesh(haloGeo, haloMat);
    halo.position.y = -0.88;
    group.add(halo);

    return group;
  }

  addShake(amount) {
    this.shakeAmount = Math.min(1.2, this.shakeAmount + amount);
  }

  spawnParticles(x, y, z, color, count = 10, speed = 7) {
    const geo = new THREE.DodecahedronGeometry(0.26, 0);
    const mat = flatMat(color, 0.5);
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      const a = Math.random() * Math.PI * 2;
      const spd = (0.4 + Math.random() * 0.8) * speed;
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vx: Math.cos(a) * spd,
        vy: 3.5 + Math.random() * 5.5,
        vz: Math.sin(a) * spd,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
      });
    }
  }

  spawnFloatingText(x, y, z, text, color, bg) {
    const sprite = makeFloatingTextSprite(text, color, bg);
    sprite.position.set(x, y, z);
    this.scene.add(sprite);
    this.floatingTexts.push({ sprite, vy: 2.8, life: 1.25, maxLife: 1.25 });
  }

  syncState(state, localPlayerId) {
    this.localPlayerId = localPlayerId;
    this.lastState = state;

    // 1. Sync Tanks
    const seenPlayers = new Set();
    for (const p of state.players) {
      seenPlayers.add(p.id);
      let entry = this.tanks.get(p.id);
      if (!entry) {
        const meshObj = createCuteTank(p);
        meshObj.root.position.set(p.x, 0, p.z);
        meshObj.root.rotation.y = p.yaw;
        this.scene.add(meshObj.root);
        entry = {
          meshObj,
          team: p.team,
          targetX: p.x,
          targetZ: p.z,
          targetYaw: p.yaw,
          alive: p.alive,
          inQuiz: p.inQuiz,
          speedRatio: 0,
        };
        this.tanks.set(p.id, entry);
      }

      const dx = p.x - entry.targetX;
      const dz = p.z - entry.targetZ;
      const movedDist = Math.hypot(dx, dz);
      entry.speedRatio = movedDist < 0.03 ? 0 : Math.min(1, movedDist * 1.4);
      entry.targetX = p.x;
      entry.targetZ = p.z;
      entry.targetYaw = p.yaw;
      entry.alive = p.alive;
      entry.eliminated = !!p.eliminated;
      entry.inQuiz = p.inQuiz;
      entry.meshObj.root.visible = p.alive;
      entry.meshObj.updateBadge(p.name, p.team, p.hp, p.inQuiz);
    }

    for (const [id, entry] of this.tanks.entries()) {
      if (!seenPlayers.has(id)) {
        this.scene.remove(entry.meshObj.root);
        this.tanks.delete(id);
      }
    }

    // 2. Sync Projectiles
    const seenProj = new Set();
    for (const pr of state.projectiles) {
      seenProj.add(pr.id);
      let mesh = this.projectiles.get(pr.id);
      if (!mesh) {
        const color = pr.team === "A" ? 0xff5964 : 0x339af0;
        const geo = new THREE.SphereGeometry(0.38, 8, 8);
        const mat = new THREE.MeshStandardMaterial({
          color: 0xfff3bf,
          emissive: color,
          emissiveIntensity: 0.9,
          flatShading: true,
        });
        mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(pr.x, 1.55, pr.z);
        this.scene.add(mesh);
        this.projectiles.set(pr.id, mesh);
      } else {
        mesh.position.lerp(new THREE.Vector3(pr.x, 1.55, pr.z), 0.65);
      }
    }
    for (const [id, mesh] of this.projectiles.entries()) {
      if (!seenProj.has(id)) {
        this.scene.remove(mesh);
        this.projectiles.delete(id);
      }
    }

    // 3. Sync Crates
    const seenCrates = new Set();
    for (const c of state.crates) {
      seenCrates.add(c.id);
      if (!this.crates.has(c.id)) {
        const group = this._createCrateMesh(c.type);
        group.position.set(c.x, 1.1, c.z);
        this.scene.add(group);
        this.crates.set(c.id, { group, type: c.type, phase: Math.random() * Math.PI * 2 });
      }
    }
    for (const [id, item] of this.crates.entries()) {
      if (!seenCrates.has(id)) {
        this.scene.remove(item.group);
        this.crates.delete(id);
      }
    }

    // 4. Sync Fortress Capture Visuals
    this._updateFortressVisual("A", state.capture.A, state.capture.contestedA);
    this._updateFortressVisual("B", state.capture.B, state.capture.contestedB);
  }

  _updateFortressVisual(team, progress, contested) {
    const fv = this.fortressVisuals[team];
    if (!fv) return;
    const p = Math.max(0, Math.min(1, progress / 100));
    // Fill disc grows with capture progress
    const scale = Math.max(0.01, p);
    fv.fill.scale.set(scale, scale, scale);
    // Flag lowers as capture approaches 50%, then rises in enemy color!
    if (p < 0.5) {
      fv.flag.position.y = 11.7 - p * 5.0;
      fv.flagMat.color.copy(fv.teamColor);
    } else {
      fv.flag.position.y = 9.2 + (p - 0.5) * 5.0;
      fv.flagMat.color.copy(fv.enemyColor);
    }
    fv.ringMat.opacity = contested ? 0.55 + Math.sin(this.time * 12) * 0.35 : 0.72 + p * 0.25;
  }

  handleEvent(ev) {
    if (ev.kind === "shoot") {
      const tank = this.tanks.get(ev.playerId);
      if (tank) tank.meshObj.triggerRecoil();
      this.spawnParticles(ev.x, 1.55, ev.z, 0xfff3bf, 5, 4.5);
    } else if (ev.kind === "hit") {
      const tank = this.tanks.get(ev.targetId);
      if (tank) tank.meshObj.triggerHitFlash();
      this.spawnParticles(ev.x, 1.6, ev.z, 0xff922b, 10, 7.5);
      this.spawnFloatingText(ev.x, 3.6, ev.z, `-${ev.damage}%`, "#ff6b6b");
      if (ev.targetId === this.localPlayerId) {
        this.addShake(0.62);
      }
    } else if (ev.kind === "shield_block") {
      this.spawnParticles(ev.x, 1.8, ev.z, 0x66e3ff, 8, 5.5);
      this.spawnFloatingText(ev.x, 3.8, ev.z, "🛡️ ป้องกัน!", "#74f0ff");
    } else if (ev.kind === "boom") {
      this.spawnParticles(ev.x, 1.4, ev.z, 0xffd43b, 7, 5.5);
    } else if (ev.kind === "ko") {
      const color = ev.victimTeam === "A" ? 0xff4d5a : 0x2f8bff;
      this.spawnParticles(ev.x, 1.8, ev.z, color, 20, 10.5);
      this.spawnParticles(ev.x, 2.0, ev.z, 0xffd43b, 12, 9.0);
      if (ev.victimId === this.localPlayerId) {
        this.addShake(1.0);
      }
    } else if (ev.kind === "crate_spawn") {
      const col = ev.type === "ammo" ? 0xffd43b : 0x38d9a9;
      this.spawnParticles(ev.x, 1.6, ev.z, col, 12, 7.0);
    } else if (ev.kind === "crate_pickup") {
      const col = ev.crateType === "health" ? 0x38d9a9 : 0xffd43b;
      this.spawnParticles(ev.x, 1.4, ev.z, col, 10, 6.0);
    } else if (ev.kind === "quiz_feedback") {
      if (ev.correct) {
        const msg = ev.crateType === "health" ? `+${ev.deltaHp || 10}% HP!` : `กระสุนเต็ม 5!`;
        this.spawnParticles(ev.x, 2.2, ev.z, 0x51cf66, 12, 7.5);
        this.spawnFloatingText(ev.x, 4.0, ev.z, msg, "#51cf66");
      } else if (ev.crateType === "health") {
        this.spawnFloatingText(ev.x, 4.0, ev.z, `-2% HP`, "#ff6b6b");
      }
    }
  }

  resize() {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const w = parent.clientWidth || 360;
    const h = parent.clientHeight || 640;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  render(dt) {
    this.time += dt;

    // 1. Animate ocean waves gently
    if (this.oceanGeo && this.oceanBaseY) {
      const pos = this.oceanGeo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vz = pos.getZ(i);
        const wave = Math.sin(vx * 0.08 + this.time * 1.6) * Math.cos(vz * 0.08 + this.time * 1.2) * 0.35;
        pos.setY(i, this.oceanBaseY[i] + wave);
      }
      pos.needsUpdate = true;
    }

    if (this.foamRing) {
      const pulse = 1.0 + Math.sin(this.time * 2.2) * 0.015;
      this.foamRing.scale.set(pulse, pulse, 1);
    }

    // 2. Drift clouds
    for (const c of this.clouds) {
      c.angle += dt * c.speed;
      c.group.position.x = Math.cos(c.angle) * c.dist;
      c.group.position.z = Math.sin(c.angle) * c.dist;
    }

    // 3. Interpolate & animate tanks (crisp halt when stopped!)
    const posLerp = Math.min(1, dt * 18.0);
    const yawLerp = Math.min(1, dt * 18.0);
    for (const entry of this.tanks.values()) {
      const root = entry.meshObj.root;
      const dx = entry.targetX - root.position.x;
      const dz = entry.targetZ - root.position.z;
      if (Math.hypot(dx, dz) < 0.02) {
        root.position.x = entry.targetX;
        root.position.z = entry.targetZ;
      } else {
        root.position.x += dx * posLerp;
        root.position.z += dz * posLerp;
      }

      // Shortest-arc yaw interpolation
      let dyaw = entry.targetYaw - root.rotation.y;
      while (dyaw > Math.PI) dyaw -= Math.PI * 2;
      while (dyaw < -Math.PI) dyaw += Math.PI * 2;
      if (Math.abs(dyaw) < 0.004) {
        root.rotation.y = entry.targetYaw;
      } else {
        root.rotation.y += dyaw * yawLerp;
      }

      entry.meshObj.animate(dt, entry.speedRatio, entry.inQuiz);
    }

    // 4. Bob & spin crates
    for (const item of this.crates.values()) {
      item.phase += dt * 2.6;
      item.group.position.y = 1.05 + Math.sin(item.phase) * 0.28;
      item.group.rotation.y += dt * 1.4;
    }

    // 5. Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      p.vy -= 14.0 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y = Math.max(0.15, p.mesh.position.y + p.vy * dt);
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += dt * 6;
      p.mesh.rotation.y += dt * 5;
      const s = Math.max(0.05, p.life / p.maxLife);
      p.mesh.scale.setScalar(s);
    }

    // 6. Update floating texts
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      if (ft.life <= 0) {
        this.scene.remove(ft.sprite);
        ft.sprite.material.map.dispose();
        ft.sprite.material.dispose();
        this.floatingTexts.splice(i, 1);
        continue;
      }
      ft.sprite.position.y += ft.vy * dt;
      ft.sprite.material.opacity = Math.min(1, ft.life / 0.45);
    }

    // 7. Smooth, calm Third-Person Camera behind local player's tank (or alive teammate if eliminated!)
    let focusTank = this.localPlayerId ? this.tanks.get(this.localPlayerId) : null;
    if (focusTank && focusTank.eliminated) {
      const myTeam = focusTank.team;
      let teammate = null;
      for (const entry of this.tanks.values()) {
        if (entry.team === myTeam && entry.alive) {
          teammate = entry;
          break;
        }
      }
      if (teammate) focusTank = teammate;
    }

    if (focusTank) {
      const pos = focusTank.meshObj.root.position;
      const yaw = focusTank.meshObj.root.rotation.y;
      const fx = Math.sin(yaw);
      const fz = Math.cos(yaw);

      // Calm, steady third-person chase offset (easy on the eyes in 9:16 portrait)
      const camDist = 12.2;
      const camHeight = 7.8;
      const lookAhead = 6.5;

      const desiredPos = new THREE.Vector3(pos.x - fx * camDist, camHeight, pos.z - fz * camDist);
      const desiredLook = new THREE.Vector3(pos.x + fx * lookAhead, 1.4, pos.z + fz * lookAhead);

      this.camPos.lerp(desiredPos, Math.min(1, dt * 6.5));
      this.camLook.lerp(desiredLook, Math.min(1, dt * 8.0));
    } else {
      // Gentle island showcase orbit while in lobby
      const orbitA = this.time * 0.22;
      this.camPos.set(Math.sin(orbitA) * 52, 26, Math.cos(orbitA) * 52);
      this.camLook.set(0, 1, 0);
    }

    // Apply subtle trauma camera shake when hit!
    let sx = 0, sy = 0, sz = 0;
    if (this.shakeAmount > 0.005) {
      const s = this.shakeAmount * 0.55;
      sx = (Math.random() - 0.5) * s;
      sy = (Math.random() - 0.5) * s;
      sz = (Math.random() - 0.5) * s;
      this.shakeAmount = Math.max(0, this.shakeAmount - dt * 2.8);
    }

    this.camera.position.set(this.camPos.x + sx, this.camPos.y + sy, this.camPos.z + sz);
    this.camera.lookAt(this.camLook);

    this.renderer.render(this.scene, this.camera);
    this._renderMinimap();
  }

  _renderMinimap() {
    if (!this.minimapCtx || !this.mapConfig || !this.lastState) return;
    const ctx = this.minimapCtx;
    const size = this.minimapCanvas.width;
    const half = size / 2;
    const R = this.mapConfig.islandRadius || 51;
    const scale = (half - 7) / R;

    ctx.clearRect(0, 0, size, size);

    // Ocean circle
    ctx.fillStyle = "rgba(18, 128, 176, 0.85)";
    ctx.beginPath();
    ctx.arc(half, half, half - 1, 0, Math.PI * 2);
    ctx.fill();

    // Island land
    ctx.fillStyle = "#52c459";
    ctx.beginPath();
    ctx.arc(half, half, half - 7, 0, Math.PI * 2);
    ctx.fill();

    const local = this.lastState.players.find((p) => p.id === this.localPlayerId);
    // Flip map vertically if Team A so "up" is always toward enemy fortress? Keep fixed North-up (Blue top, Red bottom) — easy to read!
    const toX = (wx) => half + wx * scale;
    const toY = (wz) => half + wz * scale;

    // Fortresses
    const fA = this.mapConfig.fortresses.A;
    const fB = this.mapConfig.fortresses.B;
    ctx.fillStyle = "#ff4d5a";
    ctx.beginPath();
    ctx.arc(toX(fA.x), toY(fA.z), 6.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#2f8bff";
    ctx.beginPath();
    ctx.arc(toX(fB.x), toY(fB.z), 6.5, 0, Math.PI * 2);
    ctx.fill();

    // Crates (clear distinct circles: Gold for Ammo, Mint for Health)
    for (const c of this.lastState.crates) {
      const cx = toX(c.x);
      const cy = toY(c.z);
      ctx.fillStyle = c.type === "health" ? "#38d9a9" : "#ffd43b";
      ctx.beginPath();
      ctx.arc(cx, cy, c.type === "ammo" ? 3.5 : 3.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = c.type === "ammo" ? "#7c4d00" : "#0b5e46";
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    // Tanks
    for (const p of this.lastState.players) {
      if (!p.alive) continue;
      const px = toX(p.x);
      const py = toY(p.z);
      ctx.fillStyle = p.team === "A" ? "#ff2a3a" : "#1c7ed6";
      ctx.beginPath();
      ctx.arc(px, py, p.id === this.localPlayerId ? 4.8 : 3.4, 0, Math.PI * 2);
      ctx.fill();
      if (p.id === this.localPlayerId) {
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.stroke();
        // Heading tick
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + Math.sin(p.yaw) * 8, py + Math.cos(p.yaw) * 8);
        ctx.stroke();
      }
    }

    // Rim border
    ctx.strokeStyle = "rgba(255,255,255,0.65)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(half, half, half - 1, 0, Math.PI * 2);
    ctx.stroke();
  }
}
