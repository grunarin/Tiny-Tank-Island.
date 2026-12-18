/**
 * Cute Low-Poly 3D Chibi Tank Builder (Three.js)
 * Forward direction is +Z (matching server yaw convention: forward = [sin(yaw), 0, cos(yaw)]).
 */

import * as THREE from "three";

const TEAM_PALETTE = {
  A: {
    main: 0xff4d5a,      // Bright strawberry red
    accent: 0xff8fa3,    // Pastel pink-red trim
    dark: 0xc92a3e,      // Deep crimson shadow
    flag: 0xffd166,      // Sunny yellow star/emblem
  },
  B: {
    main: 0x2f8bff,      // Bright sky-cobalt blue
    accent: 0x74c0fc,    // Soft pastel blue trim
    dark: 0x1864ab,      // Deep ocean blue
    flag: 0xffe066,      // Sunny yellow emblem
  },
};

function flatMat(color, roughness = 0.72, metalness = 0.05) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    flatShading: true,
  });
}

function makeNameBadgeTexture(name, team, hp, inQuiz) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 84;
  const ctx = canvas.getContext("2d");

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Pill background
  ctx.fillStyle = "rgba(18, 28, 45, 0.72)";
  ctx.beginPath();
  ctx.roundRect(14, 10, 228, 62, 18);
  ctx.fill();

  // Team dot
  ctx.fillStyle = team === "A" ? "#ff4d5a" : "#2f8bff";
  ctx.beginPath();
  ctx.arc(36, 30, 8, 0, Math.PI * 2);
  ctx.fill();

  // Player name
  ctx.font = "700 21px 'Kanit', 'Fredoka', sans-serif";
  ctx.fillStyle = "#ffffff";
  ctx.textBaseline = "middle";
  const label = inQuiz ? `📖 ${name}` : name;
  ctx.fillText(label.slice(0, 14), 52, 30);

  // HP bar background
  ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
  ctx.beginPath();
  ctx.roundRect(28, 48, 200, 13, 6);
  ctx.fill();

  // HP bar fill
  const ratio = Math.max(0, Math.min(1, hp / 100));
  ctx.fillStyle = ratio > 0.5 ? "#38d9a9" : ratio > 0.25 ? "#ffd43b" : "#ff5252";
  if (ratio > 0) {
    ctx.beginPath();
    ctx.roundRect(28, 48, Math.max(8, 200 * ratio), 13, 6);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export function createCuteTank(player) {
  const pal = TEAM_PALETTE[player.team] || TEAM_PALETTE.A;
  const root = new THREE.Group();

  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const mainMat = flatMat(pal.main);
  const accentMat = flatMat(pal.accent);
  const darkMat = flatMat(pal.dark);
  const treadMat = flatMat(0x3a404d, 0.9);
  const wheelMat = flatMat(0xdce3ec, 0.6);
  const whiteMat = flatMat(0xffffff, 0.5);
  const eyePupilMat = flatMat(0x1f2633, 0.3);
  const metalMat = flatMat(0xadb5bd, 0.45, 0.25);

  // --- Tracks (Left & Right chunky treads) ---
  const trackGeo = new THREE.BoxGeometry(0.68, 0.72, 2.75);
  const leftTrack = new THREE.Mesh(trackGeo, treadMat);
  leftTrack.position.set(1.08, 0.4, 0);
  leftTrack.castShadow = true;
  leftTrack.receiveShadow = true;
  bodyGroup.add(leftTrack);

  const rightTrack = new THREE.Mesh(trackGeo, treadMat);
  rightTrack.position.set(-1.08, 0.4, 0);
  rightTrack.castShadow = true;
  rightTrack.receiveShadow = true;
  bodyGroup.add(rightTrack);

  // Cute round wheels along both treads
  const wheelGeo = new THREE.CylinderGeometry(0.26, 0.26, 0.76, 8);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheels = [];
  [-0.95, -0.32, 0.32, 0.95].forEach((zPos) => {
    [-1.08, 1.08].forEach((xPos) => {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.position.set(xPos, 0.34, zPos);
      bodyGroup.add(w);
      wheels.push(w);
    });
  });

  // --- Lower Chibi Hull ---
  const hullGeo = new THREE.BoxGeometry(1.85, 0.85, 2.55);
  const hull = new THREE.Mesh(hullGeo, mainMat);
  hull.position.set(0, 0.78, 0);
  hull.castShadow = true;
  hull.receiveShadow = true;
  bodyGroup.add(hull);

  // Cute sloped front bumper
  const bumperGeo = new THREE.BoxGeometry(1.75, 0.48, 0.52);
  const bumper = new THREE.Mesh(bumperGeo, accentMat);
  bumper.position.set(0, 0.62, 1.32);
  bumper.rotation.x = 0.28;
  bumper.castShadow = true;
  bodyGroup.add(bumper);

  // White racing stripe on top
  const stripeGeo = new THREE.BoxGeometry(0.45, 0.08, 2.48);
  const stripe = new THREE.Mesh(stripeGeo, whiteMat);
  stripe.position.set(0, 1.22, 0);
  bodyGroup.add(stripe);

  // Expressive Cute Eyes / Headlights on Front (+Z)
  const eyeGeo = new THREE.SphereGeometry(0.21, 8, 8);
  const pupilGeo = new THREE.SphereGeometry(0.11, 8, 8);
  [-0.52, 0.52].forEach((ex) => {
    const eye = new THREE.Mesh(eyeGeo, whiteMat);
    eye.position.set(ex, 0.9, 1.28);
    bodyGroup.add(eye);

    const pupil = new THREE.Mesh(pupilGeo, eyePupilMat);
    pupil.position.set(ex, 0.9, 1.43);
    bodyGroup.add(pupil);
  });

  // Cute exhaust pipes on back (-Z)
  const pipeGeo = new THREE.CylinderGeometry(0.12, 0.14, 0.55, 6);
  [-0.55, 0.55].forEach((px) => {
    const pipe = new THREE.Mesh(pipeGeo, metalMat);
    pipe.position.set(px, 0.95, -1.35);
    pipe.rotation.x = -0.35;
    bodyGroup.add(pipe);
  });

  // --- Turret Group (rotates independently / recoils) ---
  const turretGroup = new THREE.Group();
  turretGroup.position.set(0, 1.32, -0.05);
  bodyGroup.add(turretGroup);

  // Chubby dome-like low-poly turret
  const turretBaseGeo = new THREE.CylinderGeometry(0.76, 0.92, 0.68, 8);
  const turretBase = new THREE.Mesh(turretBaseGeo, mainMat);
  turretBase.position.y = 0.28;
  turretBase.castShadow = true;
  turretGroup.add(turretBase);

  // Cute hatch cap on top
  const hatchGeo = new THREE.CylinderGeometry(0.38, 0.42, 0.16, 8);
  const hatch = new THREE.Mesh(hatchGeo, accentMat);
  hatch.position.set(0, 0.66, -0.08);
  turretGroup.add(hatch);

  // Little team flag antenna
  const poleGeo = new THREE.CylinderGeometry(0.035, 0.035, 1.25, 5);
  const pole = new THREE.Mesh(poleGeo, metalMat);
  pole.position.set(-0.48, 1.05, -0.45);
  turretGroup.add(pole);

  const flagGeo = new THREE.BoxGeometry(0.06, 0.34, 0.52);
  const flagMat = flatMat(pal.flag, 0.5);
  const flag = new THREE.Mesh(flagGeo, flagMat);
  flag.position.set(-0.48, 1.48, -0.7);
  turretGroup.add(flag);

  // Cannon barrel group (for recoil)
  const barrelGroup = new THREE.Group();
  barrelGroup.position.set(0, 0.32, 0.65);
  turretGroup.add(barrelGroup);

  const barrelGeo = new THREE.CylinderGeometry(0.16, 0.21, 1.45, 8);
  barrelGeo.rotateX(Math.PI / 2);
  const barrel = new THREE.Mesh(barrelGeo, darkMat);
  barrel.position.z = 0.65;
  barrel.castShadow = true;
  barrelGroup.add(barrel);

  // Cute chunky muzzle tip
  const muzzleGeo = new THREE.CylinderGeometry(0.24, 0.22, 0.32, 8);
  muzzleGeo.rotateX(Math.PI / 2);
  const muzzle = new THREE.Mesh(muzzleGeo, accentMat);
  muzzle.position.z = 1.38;
  barrelGroup.add(muzzle);

  // Soft ground shadow disc
  const shadowGeo = new THREE.CircleGeometry(1.7, 14);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({
    color: 0x0b1a26,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  });
  const shadowDisc = new THREE.Mesh(shadowGeo, shadowMat);
  shadowDisc.position.y = 0.09;
  root.add(shadowDisc);

  // Quiz protection shield (glowing bubble + spinning ring when answering vocab quiz)
  const quizShieldGroup = new THREE.Group();
  const quizHaloGeo = new THREE.TorusGeometry(1.9, 0.11, 6, 20);
  quizHaloGeo.rotateX(Math.PI / 2);
  const quizHaloMat = new THREE.MeshBasicMaterial({
    color: 0x38d9a9,
    transparent: true,
    opacity: 0.9,
  });
  const quizHalo = new THREE.Mesh(quizHaloGeo, quizHaloMat);
  quizHalo.position.y = 0.28;
  quizShieldGroup.add(quizHalo);

  const shieldDomeGeo = new THREE.SphereGeometry(2.15, 14, 12);
  const shieldDomeMat = new THREE.MeshStandardMaterial({
    color: 0x66e3ff,
    emissive: 0x22b8cf,
    emissiveIntensity: 0.45,
    transparent: true,
    opacity: 0.28,
    roughness: 0.2,
    depthWrite: false,
  });
  const shieldDome = new THREE.Mesh(shieldDomeGeo, shieldDomeMat);
  shieldDome.position.y = 1.25;
  quizShieldGroup.add(shieldDome);

  quizShieldGroup.visible = false;
  root.add(quizShieldGroup);

  // Floating Name & HP Badge Sprite
  const badgeTex = makeNameBadgeTexture(player.name, player.team, player.hp ?? 100, false);
  const badgeMat = new THREE.SpriteMaterial({ map: badgeTex, transparent: true, depthTest: false });
  const badge = new THREE.Sprite(badgeMat);
  badge.scale.set(3.9, 1.28, 1);
  badge.position.set(0, 3.45, 0);
  root.add(badge);

  return {
    root,
    bodyGroup,
    turretGroup,
    barrelGroup,
    flag,
    wheels,
    quizShieldGroup,
    quizHalo,
    shieldDome,
    badge,
    lastBadgeKey: `${player.name}|${player.hp ?? 100}|false`,
    recoil: 0,
    hitFlash: 0,
    wobblePhase: Math.random() * Math.PI * 2,
    updateBadge(name, team, hp, inQuiz) {
      const key = `${name}|${hp}|${inQuiz}`;
      if (key === this.lastBadgeKey) return;
      this.lastBadgeKey = key;
      const oldMap = this.badge.material.map;
      this.badge.material.map = makeNameBadgeTexture(name, team, hp, inQuiz);
      this.badge.material.needsUpdate = true;
      if (oldMap) oldMap.dispose();
    },
    triggerRecoil() {
      this.recoil = 1.0;
    },
    triggerHitFlash() {
      this.hitFlash = 1.0;
    },
    animate(dt, speedRatio, inQuiz) {
      // Barrel recoil spring
      if (this.recoil > 0) {
        this.recoil = Math.max(0, this.recoil - dt * 5.2);
        this.barrelGroup.position.z = 0.65 - this.recoil * 0.36;
      } else {
        this.barrelGroup.position.z = 0.65;
      }

      // Subtle cute bounce ONLY when actually moving (zero wobble when stopped!)
      if (speedRatio > 0.08) {
        this.wobblePhase += dt * (4.0 + speedRatio * 7.5);
        this.bodyGroup.position.y = Math.abs(Math.sin(this.wobblePhase)) * (speedRatio * 0.055);
        this.bodyGroup.rotation.z = Math.sin(this.wobblePhase * 0.5) * speedRatio * 0.025;
      } else {
        this.bodyGroup.position.y *= 0.8;
        this.bodyGroup.rotation.z *= 0.8;
      }

      // Gentle flag sway
      this.flag.rotation.y = Math.sin(performance.now() * 0.004 + this.wobblePhase) * 0.22;

      // Roll wheels
      if (speedRatio > 0.05) {
        const spin = dt * speedRatio * 9.0;
        for (const w of this.wheels) {
          w.rotation.x += spin;
        }
      }

      // Hit scale pop
      if (this.hitFlash > 0) {
        this.hitFlash = Math.max(0, this.hitFlash - dt * 4.5);
        const s = 1.0 + Math.sin(this.hitFlash * Math.PI) * 0.14;
        this.bodyGroup.scale.set(s, 2.0 - s, s);
      } else {
        this.bodyGroup.scale.set(1, 1, 1);
      }

      // Quiz protection shield dome + ring
      this.quizShieldGroup.visible = !!inQuiz;
      if (inQuiz) {
        this.quizHalo.rotation.z += dt * 2.5;
        const pulse = 1.0 + Math.sin(performance.now() * 0.008) * 0.04;
        this.shieldDome.scale.setScalar(pulse);
      }
    },
  };
}
