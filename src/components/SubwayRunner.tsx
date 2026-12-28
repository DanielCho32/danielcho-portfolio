"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { Gamepad2, PanelRightClose, PanelRightOpen } from "lucide-react";

const LANE_X = [-2.35, 0, 2.35];
const TRAIN_PALETTES = [
  { body: 0xdc2626, stripe: 0xfef08a }, // Red + yellow
  { body: 0x2563eb, stripe: 0x93c5fd }, // Blue + sky
  { body: 0x059669, stripe: 0xa7f3d0 }, // Emerald + mint
  { body: 0xea580c, stripe: 0xfed7aa }, // Orange + cream
];

interface ObstacleEntity {
  group: THREE.Group;
  lane: number;
  kind: "train" | "barrier";
  halfLength: number;
  active: boolean;
}

interface CoinEntity {
  mesh: THREE.Mesh;
  lane: number;
  baseY: number;
  collected: boolean;
}

function buildTrainMesh(palette: { body: number; stripe: number }) {
  const g = new THREE.Group();
  const len = 11.5;

  // Undercarriage
  const under = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 0.45, len - 0.4),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 })
  );
  under.position.y = 0.22;
  g.add(under);

  // Main metallic car body
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 2.25, len),
    new THREE.MeshStandardMaterial({
      color: palette.body,
      roughness: 0.35,
      metalness: 0.25,
    })
  );
  body.position.y = 1.55;
  g.add(body);

  // Silver roof cap
  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(1.76, 0.22, len - 0.2),
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.4,
      metalness: 0.4,
    })
  );
  roof.position.y = 2.75;
  g.add(roof);

  // Side accent stripe
  const stripe = new THREE.Mesh(
    new THREE.BoxGeometry(1.94, 0.28, len + 0.02),
    new THREE.MeshStandardMaterial({ color: palette.stripe, roughness: 0.4 })
  );
  stripe.position.y = 1.15;
  g.add(stripe);

  // Front windshield (facing +Z toward player)
  const windshield = new THREE.Mesh(
    new THREE.BoxGeometry(1.48, 0.78, 0.08),
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.15,
      metalness: 0.7,
    })
  );
  windshield.position.set(0, 1.98, len / 2 + 0.01);
  g.add(windshield);

  // Warm glowing headlights
  const lightMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
  const lightGeo = new THREE.CircleGeometry(0.18, 12);
  const leftLight = new THREE.Mesh(lightGeo, lightMat);
  leftLight.position.set(-0.56, 1.05, len / 2 + 0.03);
  g.add(leftLight);

  const rightLight = new THREE.Mesh(lightGeo, lightMat);
  rightLight.position.set(0.56, 1.05, len / 2 + 0.03);
  g.add(rightLight);

  return g;
}

function buildBarrierMesh() {
  const g = new THREE.Group();
  const legMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.5,
    metalness: 0.5,
  });

  const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.95, 0.12), legMat);
  leftLeg.position.set(-0.78, 0.47, 0);
  g.add(leftLeg);

  const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.95, 0.12), legMat);
  rightLeg.position.set(0.78, 0.47, 0);
  g.add(rightLeg);

  // Red & white striped crossbar
  const bar = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 0.36, 0.16),
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.45 })
  );
  bar.position.y = 0.88;
  g.add(bar);

  const stripeMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.45,
  });
  for (const sx of [-0.52, 0, 0.52]) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.37, 0.18), stripeMat);
    s.position.set(sx, 0.88, 0);
    g.add(s);
  }

  return g;
}

function buildRunnerCharacter() {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xfcd5b5, roughness: 0.65 });
  const hoodieMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.55 });
  const denimMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.7 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });
  const capMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.5 });
  const packMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });

  // Torso (hoodie)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.82, 0.4), hoodieMat);
  torso.position.y = 1.25;
  bodyGroup.add(torso);

  // Backpack (faces player on +Z)
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.62, 0.24), packMat);
  pack.position.set(0, 1.28, 0.28);
  bodyGroup.add(pack);

  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 16), skinMat);
  head.position.y = 1.92;
  bodyGroup.add(head);

  // Backwards red cap
  const capDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.295, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
    capMat
  );
  capDome.position.y = 1.96;
  bodyGroup.add(capDome);

  const capBrim = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 0.24), capMat);
  capBrim.position.set(0, 1.95, 0.26);
  bodyGroup.add(capBrim);

  // Articulated arms
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.46, 1.56, 0);
  const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.64, 0.2), hoodieMat);
  leftArm.position.y = -0.28;
  leftArmPivot.add(leftArm);
  bodyGroup.add(leftArmPivot);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.46, 1.56, 0);
  const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.64, 0.2), hoodieMat);
  rightArm.position.y = -0.28;
  rightArmPivot.add(rightArm);
  bodyGroup.add(rightArmPivot);

  // Articulated legs + sneakers
  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.18, 0.86, 0);
  const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.72, 0.24), denimMat);
  leftLeg.position.y = -0.36;
  leftLegPivot.add(leftLeg);
  const leftShoe = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, 0.36), shoeMat);
  leftShoe.position.set(0, -0.76, -0.05);
  leftLegPivot.add(leftShoe);
  bodyGroup.add(leftLegPivot);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.18, 0.86, 0);
  const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.72, 0.24), denimMat);
  rightLeg.position.y = -0.36;
  rightLegPivot.add(rightLeg);
  const rightShoe = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, 0.36), shoeMat);
  rightShoe.position.set(0, -0.76, -0.05);
  rightLegPivot.add(rightShoe);
  bodyGroup.add(rightLegPivot);

  // Ground shadow disc
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.55, 20),
    new THREE.MeshBasicMaterial({
      color: 0x0f172a,
      transparent: true,
      opacity: 0.32,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  root.add(shadow);

  return {
    root,
    bodyGroup,
    shadow,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
  };
}

export function SubwayRunner() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [collapsed, setCollapsed] = useState(false);
  const [autoPlay, setAutoPlay] = useState(true);
  const [score, setScore] = useState(0);
  const [coins, setCoins] = useState(0);

  const autoPlayRef = useRef(autoPlay);
  autoPlayRef.current = autoPlay;

  const controlsRef = useRef<{
    moveLeft: () => void;
    moveRight: () => void;
    jump: () => void;
    setLane: (lane: number) => void;
  }>({
    moveLeft: () => {},
    moveRight: () => {},
    jump: () => {},
    setLane: () => {},
  });

  useEffect(() => {
    if (collapsed) return;
    const container = containerRef.current;
    if (!container) return;

    // Scene, camera, renderer
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x8ecae6);
    scene.fog = new THREE.Fog(0xbae6fd, 38, 108);

    const width = Math.max(200, container.clientWidth);
    const height = Math.max(400, container.clientHeight);

    const camera = new THREE.PerspectiveCamera(56, width / height, 0.1, 130);
    camera.position.set(0, 4.9, 7.2);
    camera.lookAt(0, 1.5, -14);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    // Warm sunny Subway Surfers lighting
    const hemi = new THREE.HemisphereLight(0xf0f9ff, 0x78716c, 1.05);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfffbeb, 1.35);
    sun.position.set(12, 24, 14);
    scene.add(sun);

    // Ground ballast
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(36, 150),
      new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.95 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, 0, -55);
    scene.add(ground);

    // Metallic rails for 3 lanes
    const railMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.75,
      roughness: 0.3,
    });
    const railGeo = new THREE.BoxGeometry(0.08, 0.08, 140);
    for (const lx of LANE_X) {
      for (const offset of [-0.62, 0.62]) {
        const rail = new THREE.Mesh(railGeo, railMat);
        rail.position.set(lx + offset, 0.05, -55);
        scene.add(rail);
      }
    }

    // Recycled wooden railroad ties
    const tieGeo = new THREE.BoxGeometry(8.2, 0.06, 0.26);
    const tieMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.9 });
    const ties: THREE.Mesh[] = [];
    const TIE_COUNT = 52;
    const TIE_SPACING = 2.4;
    for (let i = 0; i < TIE_COUNT; i++) {
      const tie = new THREE.Mesh(tieGeo, tieMat);
      tie.position.set(0, 0.02, 10 - i * TIE_SPACING);
      scene.add(tie);
      ties.push(tie);
    }

    // Recycled urban station walls & buildings on left/right
    const sideProps: THREE.Group[] = [];
    const wallColors = [0xd6d3d1, 0xcbd5e1, 0xe7e5e4, 0xfde68a, 0xfecaca];
    const PROP_COUNT = 14;
    const PROP_SPACING = 9;
    for (let i = 0; i < PROP_COUNT; i++) {
      const row = new THREE.Group();
      for (const side of [-1, 1]) {
        const h = 5 + ((i * 3 + (side > 0 ? 2 : 0)) % 6);
        const bldg = new THREE.Mesh(
          new THREE.BoxGeometry(4.2, h, 7.2),
          new THREE.MeshStandardMaterial({
            color: wallColors[(i + (side > 0 ? 2 : 0)) % wallColors.length],
            roughness: 0.85,
          })
        );
        bldg.position.set(side * 6.9, h / 2, 0);
        row.add(bldg);

        // Low concrete curb
        const curb = new THREE.Mesh(
          new THREE.BoxGeometry(0.9, 0.55, 8.8),
          new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.8 })
        );
        curb.position.set(side * 4.4, 0.27, 0);
        row.add(curb);
      }
      row.position.z = 8 - i * PROP_SPACING;
      scene.add(row);
      sideProps.push(row);
    }

    // Runner character
    const runner = buildRunnerCharacter();
    scene.add(runner.root);

    // Obstacles & Coins pools
    const obstacles: ObstacleEntity[] = [];
    const coinList: CoinEntity[] = [];

    const coinGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.1, 18);
    coinGeo.rotateZ(Math.PI / 2);
    const coinMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xca8a04,
      emissiveIntensity: 0.22,
      metalness: 0.75,
      roughness: 0.2,
    });

    const spawnWave = (zPos: number) => {
      // Pick 1 or 2 lanes to block, always leaving at least 1 clean path
      const lanes = [0, 1, 2].sort(() => Math.random() - 0.5);
      const count = Math.random() < 0.4 ? 2 : 1;
      for (let i = 0; i < count; i++) {
        const lane = lanes[i];
        const isTrain = Math.random() < 0.68;
        const group = isTrain
          ? buildTrainMesh(TRAIN_PALETTES[Math.floor(Math.random() * TRAIN_PALETTES.length)])
          : buildBarrierMesh();
        group.position.set(LANE_X[lane], 0, zPos);
        scene.add(group);
        obstacles.push({
          group,
          lane,
          kind: isTrain ? "train" : "barrier",
          halfLength: isTrain ? 5.75 : 0.45,
          active: true,
        });
      }

      // Spawn a neat line of gold coins in an open lane
      const coinLane = lanes[count];
      for (let c = 0; c < 5; c++) {
        const mesh = new THREE.Mesh(coinGeo, coinMat);
        mesh.position.set(LANE_X[coinLane], 1.15, zPos + 4 - c * 2.2);
        scene.add(mesh);
        coinList.push({
          mesh,
          lane: coinLane,
          baseY: 1.15,
          collected: false,
        });
      }
    };

    // Pre-populate initial waves smoothly into the distance
    for (let w = 0; w < 5; w++) {
      spawnWave(-28 - w * 22);
    }

    // Gameplay state
    let targetLane = 1;
    let laneX = 0;
    let jumpY = 0;
    let jumpVel = 0;
    let runPhase = 0;
    let distance = 0;
    let coinCount = 0;
    let hudTimer = 0;
    let spawnDistAccum = 0;
    const BASE_SPEED = 23.5;

    const moveLeft = () => {
      targetLane = Math.max(0, targetLane - 1);
    };
    const moveRight = () => {
      targetLane = Math.min(2, targetLane + 1);
    };
    const jump = () => {
      if (jumpY <= 0.02) {
        jumpVel = 12.2;
      }
    };
    const setLane = (lane: number) => {
      targetLane = Math.max(0, Math.min(2, lane));
    };

    controlsRef.current = { moveLeft, moveRight, jump, setLane };

    const handleKey = (e: KeyboardEvent) => {
      if (autoPlayRef.current) return;
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        e.preventDefault();
        moveLeft();
      } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        e.preventDefault();
        moveRight();
      } else if (e.key === "ArrowUp" || e.key === "w" || e.key === "W" || e.key === " ") {
        e.preventDefault();
        jump();
      }
    };
    window.addEventListener("keydown", handleKey);

    const handleResize = () => {
      if (!container) return;
      const w = Math.max(200, container.clientWidth);
      const h = Math.max(400, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", handleResize);

    const isLaneBlocked = (lane: number, lookAhead: number) => {
      for (const o of obstacles) {
        if (!o.active || o.lane !== lane) continue;
        const frontZ = o.group.position.z + o.halfLength;
        const backZ = o.group.position.z - o.halfLength;
        if (frontZ > -lookAhead && backZ < 2.2) {
          return o;
        }
      }
      return null;
    };

    let lastTime = performance.now();
    let rafId = 0;

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const speed = Math.min(30, BASE_SPEED + distance * 0.002);
      const dz = speed * dt;
      distance += dz;
      spawnDistAccum += dz;

      // Smart, smooth Auto-Play AI (looks far ahead so motion is calm & never frantic)
      if (autoPlayRef.current) {
        const threat = isLaneBlocked(targetLane, 17);
        if (threat) {
          if (threat.kind === "barrier" && threat.group.position.z > -7.5) {
            jump();
          } else {
            const safeLanes = [0, 1, 2].filter((l) => !isLaneBlocked(l, 18));
            if (safeLanes.length > 0) {
              safeLanes.sort(
                (a, b) => Math.abs(a - targetLane) - Math.abs(b - targetLane)
              );
              targetLane = safeLanes[0];
            } else {
              jump();
            }
          }
        } else {
          // Gently steer toward an upcoming coin line if safe
          const upcomingCoin = coinList.find(
            (c) =>
              !c.collected &&
              c.mesh.position.z < -6 &&
              c.mesh.position.z > -16
          );
          if (upcomingCoin && !isLaneBlocked(upcomingCoin.lane, 18)) {
            targetLane = upcomingCoin.lane;
          }
        }
      }

      // Smooth lane glide + banking lean
      const desiredX = LANE_X[targetLane];
      const dx = desiredX - laneX;
      laneX += dx * Math.min(1, dt * 11);

      // Jump physics
      jumpY += jumpVel * dt;
      if (jumpY > 0) {
        jumpVel -= 32 * dt;
      } else {
        jumpY = 0;
        jumpVel = 0;
      }

      // Animate runner limbs
      runPhase += dt * 14;
      const stride = jumpY > 0.05 ? 0.35 : Math.sin(runPhase) * 0.85;
      runner.leftLegPivot.rotation.x = stride;
      runner.rightLegPivot.rotation.x = -stride;
      runner.leftArmPivot.rotation.x = -stride * 0.8;
      runner.rightArmPivot.rotation.x = stride * 0.8;

      const bob = jumpY > 0.05 ? 0 : Math.abs(Math.cos(runPhase)) * 0.1;
      runner.root.position.x = laneX;
      runner.bodyGroup.position.y = jumpY + bob;
      runner.bodyGroup.rotation.z = -dx * 0.11;
      const shadowScale = Math.max(0.45, 1 - jumpY * 0.18);
      runner.shadow.scale.set(shadowScale, shadowScale, 1);

      // Smooth over-the-shoulder Subway Surfers camera
      camera.position.x += (laneX * 0.45 - camera.position.x) * Math.min(1, dt * 6);
      camera.position.y += (4.9 + jumpY * 0.35 - camera.position.y) * Math.min(1, dt * 6);
      camera.lookAt(laneX * 0.25, 1.45 + jumpY * 0.2, -14);

      // Recycle ties
      for (const tie of ties) {
        tie.position.z += dz;
        if (tie.position.z > 12) {
          tie.position.z -= TIE_COUNT * TIE_SPACING;
        }
      }

      // Recycle side buildings
      for (const prop of sideProps) {
        prop.position.z += dz;
        if (prop.position.z > 16) {
          prop.position.z -= PROP_COUNT * PROP_SPACING;
        }
      }

      // Spawn new waves smoothly in the fog
      if (spawnDistAccum >= 22) {
        spawnDistAccum = 0;
        spawnWave(-106);
      }

      // Update obstacles
      for (let i = obstacles.length - 1; i >= 0; i--) {
        const o = obstacles[i];
        o.group.position.z += dz;
        if (o.group.position.z - o.halfLength > 14) {
          scene.remove(o.group);
          obstacles.splice(i, 1);
          continue;
        }
        // In manual play mode, soft collision penalty without jarring flash
        if (
          !autoPlayRef.current &&
          o.active &&
          Math.abs(o.group.position.x - laneX) < 0.95 &&
          o.group.position.z + o.halfLength > -0.4 &&
          o.group.position.z - o.halfLength < 0.4
        ) {
          const clearedBarrier = o.kind === "barrier" && jumpY > 1.05;
          if (!clearedBarrier) {
            o.active = false;
            distance = Math.max(0, distance - 100);
          }
        }
      }

      // Update coins
      for (let i = coinList.length - 1; i >= 0; i--) {
        const c = coinList[i];
        c.mesh.position.z += dz;
        c.mesh.rotation.y += dt * 3.8;
        c.mesh.position.y = c.baseY + Math.sin(now * 0.005 + i) * 0.1;

        if (
          !c.collected &&
          Math.abs(c.mesh.position.x - laneX) < 0.95 &&
          Math.abs(c.mesh.position.z) < 0.95
        ) {
          c.collected = true;
          c.mesh.visible = false;
          coinCount++;
        }

        if (c.mesh.position.z > 10) {
          scene.remove(c.mesh);
          coinList.splice(i, 1);
        }
      }

      // Update HUD cleanly 6x/sec
      hudTimer += dt;
      if (hudTimer >= 0.16) {
        hudTimer = 0;
        setScore(Math.floor(distance * 3));
        setCoins(coinCount);
      }

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("keydown", handleKey);
      window.removeEventListener("resize", handleResize);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [collapsed]);

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width;
    const relY = (e.clientY - rect.top) / rect.height;
    setAutoPlay(false);
    if (relY < 0.42) {
      controlsRef.current.jump();
    } else if (relX < 0.33) {
      controlsRef.current.setLane(0);
    } else if (relX > 0.66) {
      controlsRef.current.setLane(2);
    } else {
      controlsRef.current.setLane(1);
    }
  };

  if (collapsed) {
    return (
      <button
        type="button"
        onClick={() => setCollapsed(false)}
        title="Show Subway Runner"
        className="fixed right-4 bottom-4 z-50 hidden cursor-pointer items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-medium text-[var(--ink)] shadow-md transition-colors hover:border-[var(--accent)] lg:inline-flex no-print"
      >
        <PanelRightOpen className="h-3.5 w-3.5 text-[var(--accent)]" />
        Subway Runner
      </button>
    );
  }

  return (
    <aside
      aria-label="3D Subway Runner sidebar"
      className="fixed top-0 right-0 z-40 hidden h-screen w-[224px] flex-col border-l border-[var(--border)] bg-sky-300 lg:flex no-print"
    >
      {/* Top HUD */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex flex-col gap-2 bg-gradient-to-b from-slate-950/75 via-slate-950/35 to-transparent p-3 text-white">
        <div className="pointer-events-auto flex items-center justify-between">
          <span className="font-mono-clean text-[10px] font-semibold tracking-wider uppercase text-white/90">
            Subway 3D
          </span>
          <button
            type="button"
            onClick={() => setCollapsed(true)}
            title="Hide sidebar"
            className="cursor-pointer rounded p-1 text-white/80 transition-colors hover:bg-white/15 hover:text-white"
          >
            <PanelRightClose className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex items-baseline justify-between font-mono-clean">
          <div>
            <p className="text-[9px] uppercase tracking-wider text-white/70">
              Score
            </p>
            <p className="text-sm font-semibold tabular-nums">
              {score.toLocaleString()}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[9px] uppercase tracking-wider text-white/70">
              Coins
            </p>
            <p className="text-sm font-semibold text-amber-300 tabular-nums">
              {coins}
            </p>
          </div>
        </div>
      </div>

      {/* Three.js WebGL Mount */}
      <div
        ref={containerRef}
        onClick={handleClick}
        className="h-full w-full cursor-pointer"
      />

      {/* Bottom controls */}
      <div className="absolute inset-x-0 bottom-0 z-10 flex flex-col gap-1.5 bg-gradient-to-t from-slate-950/85 via-slate-950/45 to-transparent p-3 text-white">
        <button
          type="button"
          onClick={() => setAutoPlay((v) => !v)}
          className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-md border border-white/25 bg-white/15 px-2.5 py-1.5 text-[11px] font-medium backdrop-blur-xs transition-colors hover:bg-white/25"
        >
          <Gamepad2 className="h-3.5 w-3.5" />
          {autoPlay ? "Auto-Play: ON (click to play)" : "Playing (← → ↑ / click)"}
        </button>
      </div>
    </aside>
  );
}
