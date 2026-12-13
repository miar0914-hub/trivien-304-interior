import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

/**
 * 창원 트리비앙 221동 304호 — 실측 비례 기반 인터랙티브 3D 배치도 뷰어
 * 기준 좌표계: 원본 정밀 감사 도면 923×676px (1m = 40px, 약 13,380 × 10,140mm)
 * ※ 공용부(엘리베이터·E/V홀·계단실)는 세대 전용부와 분리하여 바닥 윤곽선으로만 표시
 */

const SCALE = 40; // 40px = 1m
const ORIGIN_X = 405;
const ORIGIN_Y = 385;

const WALL_THICK = 0.12;

const CAMERA_PRESETS = {
  overview: {
    label: "전체 조감도",
    pos: [0.4, 13.8, 11.8],
    target: [0.1, 0.2, 0.35],
    keepCameraSide: true
  },
  top: {
    label: "탑뷰 (2D비교)",
    pos: [0.1, 16.2, 0.4],
    target: [0.1, 0.0, 0.1],
    keepCameraSide: true
  },
  living: {
    label: "거실 시점",
    pos: [-4.6, 4.3, 4.4],
    target: [-2.1, 0.65, -0.3]
  },
  kitchen: {
    label: "주방·다이닝",
    pos: [1.5, 4.8, 5.0],
    target: [3.0, 0.55, 1.1]
  },
  entry: {
    label: "전실·복도",
    pos: [6.6, 5.4, -5.0],
    target: [3.1, 0.5, -1.1]
  },
  bath: {
    label: "공용욕실",
    pos: [2.6, 4.2, -4.8],
    target: [1.75, 0.5, -2.75]
  },
  balcony: {
    label: "발코니 캣존",
    pos: [-7.2, 4.2, 4.8],
    target: [-4.3, 0.55, 3.2]
  }
};

const ROOM_LABELS = [
  { id: "entryway", text: "① 전실 (그레이)", px: 564, py: 326, y: 1.55 },
  { id: "hallway", text: "② 복도", px: 468, py: 340, y: 1.55 },
  { id: "living", text: "③ 거실 (확장)", px: 306, py: 368, y: 1.65 },
  { id: "kitchen", text: "④ 주방·다이닝", px: 520, py: 425, y: 1.6 },
  { id: "north", text: "⑤ 북측방", px: 292, py: 235, y: 1.55 },
  { id: "master", text: "⑥ 안방", px: 320, py: 520, y: 1.6 },
  { id: "room2", text: "⑦ 침실2 (확장방)", px: 534, py: 540, y: 1.6 },
  { id: "bath-main", text: "⑧ 공용욕실", px: 476, py: 272, y: 1.55 },
  { id: "bath-master", text: "⑨ 부부욕실", px: 418, py: 548, y: 1.5 },
  { id: "balcony", text: "⑩ 캣존·세탁", px: 231, py: 520, y: 1.5 },
  { id: "common", text: "공용부 (E/V홀)", px: 552, py: 185, y: 0.35, subtle: true }
];

class Trivien3DApp {
  constructor() {
    this.container = null;
    this.labelLayer = null;
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.controls = null;
    this.unitGroup = null;
    this.rafId = null;
    this.mounted = false;
    this.animatingCamera = false;
    this.camFromPos = new THREE.Vector3();
    this.camToPos = new THREE.Vector3();
    this.camFromTarget = new THREE.Vector3();
    this.camToTarget = new THREE.Vector3();
    this.camStartTime = 0;
    this.camDuration = 580;

    this.options = {
      livingLayout: "A", // "A": 안방벽 TV / 북측벽 소파, "B": 북측벽 기둥사이 TV / 안방벽 소파
      middleDoor: "sliding", // "sliding": 슬라이드 중문, "swing": 비대칭 양개형 스윙도어
      wallMode: "cutaway", // "cutaway" (1.35m), "full" (2.3m), "low" (0.45m)
      flippedV: false,
      showLabels: true,
      activePreset: "overview"
    };

    this.labelEls = [];
    this._onResize = this.resize.bind(this);
  }

  mount(containerEl, labelLayerEl) {
    if (!containerEl) return;
    if (this.mounted && this.container === containerEl) {
      this.resize();
      return;
    }

    this.container = containerEl;
    this.labelLayer = labelLayerEl;

    const w = Math.max(containerEl.clientWidth || 340, 280);
    const h = Math.max(containerEl.clientHeight || 420, 320);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color("#F3EFE8");

    this.camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 80);
    this.camera.position.set(...CAMERA_PRESETS.overview.pos);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;

    containerEl.innerHTML = "";
    containerEl.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.minDistance = 2.4;
    this.controls.maxDistance = 22;
    this.controls.maxPolarAngle = Math.PI / 2.08;
    this.controls.target.set(...CAMERA_PRESETS.overview.target);
    this.controls.update();

    this.controls.addEventListener("start", () => {
      this.animatingCamera = false;
    });

    this.setupLights();
    this.setupGround();
    this.rebuildModel();
    this.buildLabels();

    window.addEventListener("resize", this._onResize);
    this.mounted = true;
    this.startLoop();
  }

  setupLights() {
    const hemi = new THREE.HemisphereLight(0xfffaf2, 0xd8cec2, 0.85);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff7ea, 1.15);
    sun.position.set(-7, 13, 8);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 2048;
    sun.shadow.mapSize.height = 2048;
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 36;
    const d = 9.5;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.bias = -0.0005;
    this.scene.add(sun);

    const fill = new THREE.DirectionalLight(0xeef4ff, 0.42);
    fill.position.set(9, 8, -7);
    this.scene.add(fill);
  }

  setupGround() {
    const planeGeo = new THREE.PlaneGeometry(46, 46);
    const planeMat = new THREE.MeshStandardMaterial({ color: 0xeee9e0, roughness: 0.96, metalness: 0.0 });
    const ground = new THREE.Mesh(planeGeo, planeMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.06;
    ground.receiveShadow = true;
    this.scene.add(ground);

    const grid = new THREE.GridHelper(28, 28, 0xd9d0c3, 0xe4ddd2);
    grid.position.y = -0.055;
    this.scene.add(grid);
  }

  // Pixel (923x676) -> World meters
  wx(px) {
    return (px - ORIGIN_X) / SCALE;
  }

  wz(py) {
    const m = (py - ORIGIN_Y) / SCALE;
    return this.options.flippedV ? -m : m;
  }

  rectBounds(x1, y1, x2, y2) {
    const a = this.wx(x1);
    const b = this.wx(x2);
    const c = this.wz(y1);
    const d = this.wz(y2);
    return {
      cx: (a + b) / 2,
      cz: (c + d) / 2,
      w: Math.abs(b - a),
      d: Math.abs(d - c)
    };
  }

  getWallHeight() {
    if (this.options.wallMode === "full") return 2.3;
    if (this.options.wallMode === "low") return 0.45;
    return 1.35;
  }

  addBox(parent, w, h, d, x, y, z, mat, cast = true, receive = true) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    parent.add(mesh);
    return mesh;
  }

  addFloorRect(parent, x1, y1, x2, y2, color, yTop = 0.0) {
    const b = this.rectBounds(x1, y1, x2, y2);
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.78, metalness: 0.03 });
    return this.addBox(parent, b.w, 0.05, b.d, b.cx, yTop - 0.025, b.cz, mat, false, true);
  }

  addWallSegment(parent, x1, y1, x2, y2, wallH, thickness = WALL_THICK, color = 0xf5f1ea, yBase = 0) {
    const ax = this.wx(x1);
    const az = this.wz(y1);
    const bx = this.wx(x2);
    const bz = this.wz(y2);
    const dx = bx - ax;
    const dz = bz - az;
    const len = Math.hypot(dx, dz);
    if (len < 0.02) return;

    const wallMat = new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0.02 });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(len, wallH, thickness), wallMat);
    mesh.position.set((ax + bx) / 2, yBase + wallH / 2, (az + bz) / 2);
    mesh.rotation.y = -Math.atan2(dz, dx);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);

    // Architectural cutaway top cap
    const capMat = new THREE.MeshStandardMaterial({ color: 0xc9bfb1, roughness: 0.7 });
    const cap = new THREE.Mesh(new THREE.BoxGeometry(len + 0.005, 0.02, thickness + 0.006), capMat);
    cap.position.set((ax + bx) / 2, yBase + wallH + 0.01, (az + bz) / 2);
    cap.rotation.y = mesh.rotation.y;
    parent.add(cap);
  }

  addWindowWall(parent, x1, y1, x2, y2, wallH) {
    const sillH = Math.min(0.45, wallH * 0.55);
    this.addWallSegment(parent, x1, y1, x2, y2, sillH, WALL_THICK, 0xf5f1ea, 0);

    const glassH = Math.max(0.05, wallH - sillH - 0.05);
    if (glassH > 0.12) {
      const ax = this.wx(x1);
      const az = this.wz(y1);
      const bx = this.wx(x2);
      const bz = this.wz(y2);
      const len = Math.hypot(bx - ax, bz - az);
      const angle = -Math.atan2(bz - az, bx - ax);

      const glassMat = new THREE.MeshPhysicalMaterial({
        color: 0xd8ebf5,
        transparent: true,
        opacity: 0.42,
        roughness: 0.12,
        metalness: 0.05
      });
      const glass = new THREE.Mesh(new THREE.BoxGeometry(len - 0.08, glassH, 0.03), glassMat);
      glass.position.set((ax + bx) / 2, sillH + glassH / 2, (az + bz) / 2);
      glass.rotation.y = angle;
      parent.add(glass);

      const frameMat = new THREE.MeshStandardMaterial({ color: 0x4b4640, roughness: 0.45, metalness: 0.35 });
      const topFrame = new THREE.Mesh(new THREE.BoxGeometry(len, 0.04, 0.07), frameMat);
      topFrame.position.set((ax + bx) / 2, sillH + glassH + 0.02, (az + bz) / 2);
      topFrame.rotation.y = angle;
      parent.add(topFrame);
    }
  }

  // Interior hinged door helper (renders wood door leaf ajar + subtle floor swing arc)
  addHingedDoor(parent, hingePx, hingePy, widthPx, orientation, swingDir, wallH, matDoor) {
    const fz = this.options.flippedV ? -1 : 1;
    const doorH = Math.min(2.02, Math.max(1.05, wallH));
    const len = widthPx / SCALE;
    const hx = this.wx(hingePx);
    const hz = this.wz(hingePy);

    // orientation: "v" (door lies along Z wall when closed) or "h" (door lies along X wall when closed)
    // swingDir: { dx, dy } in original pixel coords indicating hinge->latch (base) and open direction
    const openAngle = 0.62; // ~35 deg ajar so entrance & direction are unmistakable
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.04, doorH, len), matDoor);
    leaf.castShadow = true;

    if (orientation === "v") {
      // Hinge at (hx, hz), closed latch at hz + swingDir.along * fz * len, opens toward swingDir.intoX
      const alongZ = swingDir.along * fz;
      const intoX = swingDir.intoX;
      const cx = hx + intoX * (len / 2) * Math.sin(openAngle);
      const cz = hz + alongZ * (len / 2) * Math.cos(openAngle);
      leaf.position.set(cx, doorH / 2, cz);
      leaf.rotation.y = alongZ * intoX * openAngle;
      parent.add(leaf);
    } else {
      // Horizontal wall: closed latch at hx + swingDir.along * len, opens toward swingDir.intoY * fz
      const alongX = swingDir.along;
      const intoZ = swingDir.intoY * fz;
      const hLeaf = new THREE.Mesh(new THREE.BoxGeometry(len, doorH, 0.04), matDoor);
      hLeaf.castShadow = true;
      const cx = hx + alongX * (len / 2) * Math.cos(openAngle);
      const cz = hz + intoZ * (len / 2) * Math.sin(openAngle);
      hLeaf.position.set(cx, doorH / 2, cz);
      hLeaf.rotation.y = -alongX * intoZ * openAngle;
      parent.add(hLeaf);
    }

    // Subtle wooden door threshold line on floor so opening is crystal clear from above
    const threshMat = new THREE.MeshBasicMaterial({ color: 0xb67b52, transparent: true, opacity: 0.45 });
    if (orientation === "v") {
      const alongZ = swingDir.along * fz;
      this.addBox(parent, 0.09, 0.015, len, hx, 0.018, hz + (alongZ * len) / 2, threshMat, false, false);
    } else {
      const alongX = swingDir.along;
      this.addBox(parent, len, 0.015, 0.09, hx + (alongX * len) / 2, 0.018, hz, threshMat, false, false);
    }
  }

  rebuildModel() {
    if (this.unitGroup) {
      this.scene.remove(this.unitGroup);
      this.unitGroup.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
    }

    const g = new THREE.Group();
    this.unitGroup = g;
    const wallH = this.getWallHeight();

    // Shared materials
    const matIvoryCab = new THREE.MeshStandardMaterial({ color: 0xf4efe7, roughness: 0.55 });
    const matOak = new THREE.MeshStandardMaterial({ color: 0xc29b70, roughness: 0.65 });
    const matDarkOak = new THREE.MeshStandardMaterial({ color: 0x7a593d, roughness: 0.6 });
    const matGraySofa = new THREE.MeshStandardMaterial({ color: 0x8d8a84, roughness: 0.9 });
    const matDarkMetal = new THREE.MeshStandardMaterial({ color: 0x2f2c29, roughness: 0.35, metalness: 0.55 });
    const matChampagne = new THREE.MeshStandardMaterial({ color: 0xb99d7a, roughness: 0.35, metalness: 0.45 });
    const matCeramic = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2, metalness: 0.05 });
    const matGlow = new THREE.MeshBasicMaterial({ color: 0xffe4b5 });
    const matStoneWall = new THREE.MeshStandardMaterial({ color: 0xe9e2d6, roughness: 0.72 });
    const matAppliance = new THREE.MeshStandardMaterial({ color: 0xe6e4e0, roughness: 0.32, metalness: 0.18 });
    const matMirror = new THREE.MeshStandardMaterial({ color: 0xdcebf4, roughness: 0.16, metalness: 0.22, emissive: 0x1b262c, emissiveIntensity: 0.12 });
    const matFabricGlass = new THREE.MeshPhysicalMaterial({
      color: 0xf7f2ea,
      transparent: true,
      opacity: 0.58,
      roughness: 0.35
    });

    // ============================================================
    // 1. 공용부 윤곽 (엘리베이터·홀·계단실 — 세대 전용부와 엄격 분리)
    // ============================================================
    const commonPadMat = new THREE.MeshStandardMaterial({
      color: 0xd8d5cf,
      roughness: 0.95,
      transparent: true,
      opacity: 0.55
    });
    const ev = this.rectBounds(378, 117, 489, 234);
    this.addBox(g, ev.w, 0.02, ev.d, ev.cx, -0.04, ev.cz, commonPadMat, false, true);
    const hall = this.rectBounds(489, 76, 618, 271);
    this.addBox(g, hall.w, 0.02, hall.d, hall.cx, -0.04, hall.cz, commonPadMat, false, true);
    const stair = this.rectBounds(618, 75, 735, 272);
    this.addBox(g, stair.w, 0.02, stair.d, stair.cx, -0.04, stair.cz, commonPadMat, false, true);

    // ============================================================
    // 2. 세대 전용부 바닥 존 (10개 실측 공간)
    // ============================================================
    this.addFloorRect(g, 526, 272, 618, 368, 0xb2b0ab, 0.0); // ① 넓은 전실 (그레이 타일)
    this.addFloorRect(g, 502, 307, 526, 368, 0xb2b0ab, 0.0); // ① 전실 좌측 코너
    this.addFloorRect(g, 434, 310, 502, 370, 0xdfd7ca, 0.01); // ② 복도
    this.addFloorRect(g, 187, 295, 434, 448, 0xdfd7ca, 0.01); // ③ 거실 (확장)
    this.addFloorRect(g, 378, 240, 428, 295, 0xdfd7ca, 0.01); // 히든장① 앞
    this.addFloorRect(g, 387, 448, 450, 503, 0xdfd7ca, 0.01); // 부부욕실 앞 코너
    this.addFloorRect(g, 434, 370, 618, 486, 0xdfd7ca, 0.01); // ④ 주방·식당 (확장)
    this.addFloorRect(g, 207, 179, 378, 295, 0xd8cbb6, 0.01); // ⑤ 북측방 (확장)
    this.addFloorRect(g, 255, 448, 387, 592, 0xd8cbb6, 0.01); // ⑥ 안방
    this.addFloorRect(g, 450, 486, 618, 592, 0xd8cbb6, 0.01); // ⑦ 침실2 (드레스룸)
    this.addFloorRect(g, 428, 237, 526, 307, 0xd3c7b8, -0.005); // ⑧ 공용욕실
    this.addFloorRect(g, 391, 503, 450, 592, 0xd3c7b8, -0.005); // ⑨ 부부욕실
    this.addFloorRect(g, 207, 448, 255, 592, 0xc9c6c0, -0.01); // ⑩ 안방 발코니 (127cm)

    // ============================================================
    // 3. 주요 외벽 & 내력벽 + 창호 + 실측 출입구 문 (clean-orig-304.png 정확 반영)
    // ============================================================
    const matRoomDoor = new THREE.MeshStandardMaterial({ color: 0xebe4d8, roughness: 0.55 });

    // 북측방 외벽 & 창호 + 우측 출입구 (x=378, y=258..291)
    this.addWindowWall(g, 207, 179, 378, 179, wallH);
    this.addWindowWall(g, 207, 179, 207, 295, wallH);
    this.addWallSegment(g, 378, 179, 378, 258, wallH); // 북측방 문 상단 벽
    this.addHingedDoor(g, 378, 290, 32, "v", { along: -1, intoX: -1 }, wallH, matRoomDoor); // ⑤ 북측방 입구 문
    this.addWallSegment(g, 207, 295, 378, 295, wallH);

    // 거실 좌측 파노라마 확장창
    this.addWindowWall(g, 187, 295, 187, 448, wallH);
    this.addWallSegment(g, 187, 295, 207, 295, wallH);
    this.addWallSegment(g, 187, 448, 207, 448, wallH);

    // 거실 북측벽 돌출 기둥 2개 (실제 304호 사진 반영)
    const col1 = this.rectBounds(235, 295, 252, 305);
    this.addBox(g, col1.w, wallH, col1.d, col1.cx, wallH / 2, col1.cz, matStoneWall);
    const col2 = this.rectBounds(354, 295, 371, 305);
    this.addBox(g, col2.w, wallH, col2.d, col2.cx, wallH / 2, col2.cz, matStoneWall);

    // 안방 & 안방 발코니 외벽 + 안방 입구 (x=387, y=456..489) + 부부욕실 입구 (x=387, y=508..538)
    this.addWindowWall(g, 207, 448, 207, 592, wallH);
    this.addWallSegment(g, 207, 592, 618, 592, wallH);
    this.addWallSegment(g, 255, 448, 387, 448, wallH); // 거실↔안방 내력벽
    this.addWindowWall(g, 255, 448, 255, 592, wallH); // 안방↔발코니 분합창
    this.addWallSegment(g, 387, 448, 387, 456, wallH); // 안방 문 상단 짧은 벽
    this.addHingedDoor(g, 387, 488, 32, "v", { along: -1, intoX: -1 }, wallH, matRoomDoor); // ⑥ 안방 입구 문
    this.addWallSegment(g, 387, 489, 387, 508, wallH); // 안방 문↔부부욕실 문 사이 기둥
    this.addHingedDoor(g, 387, 508, 30, "v", { along: 1, intoX: 1 }, wallH, matRoomDoor); // ⑨ 부부욕실 입구 문
    this.addWallSegment(g, 387, 538, 387, 592, wallH);

    // 부부욕실 & 침실2 좌측 경계벽 (y=486~592 빈틈 없이 마감)
    this.addWallSegment(g, 387, 503, 450, 503, wallH);
    this.addWallSegment(g, 450, 486, 450, 592, wallH);

    // 우측 외벽 (전실·주방 확장창·침실2 확장창)
    this.addWallSegment(g, 618, 272, 618, 372, wallH);
    this.addWindowWall(g, 618, 372, 618, 486, wallH); // 주방 확장창
    this.addWindowWall(g, 618, 486, 618, 592, wallH); // 침실2 확장창

    // 전실 상단 현관문 벽 & 공용욕실 벽
    this.addWallSegment(g, 526, 272, 554, 272, wallH); // 현관문 좌측
    this.addWallSegment(g, 596, 272, 618, 272, wallH); // 현관문 우측
    // 현관 방화문 (닫힘 표현)
    const frontDoor = this.rectBounds(554, 270, 596, 275);
    this.addBox(g, frontDoor.w, Math.min(2.1, wallH), frontDoor.d, frontDoor.cx, Math.min(2.1, wallH) / 2, frontDoor.cz, matDarkMetal);

    // 엘리베이터 뒤 히든장① 후면벽 + 공용욕실 벽체 + 출입구 (x=428, y=272..302)
    this.addWallSegment(g, 378, 237, 428, 237, wallH); // 히든장① 뒷벽(E/V 샤프트 차단)
    this.addWallSegment(g, 428, 237, 526, 237, wallH);
    this.addWallSegment(g, 526, 237, 526, 307, wallH);
    this.addWallSegment(g, 428, 237, 428, 272, wallH); // 공용욕실 문 상단
    this.addHingedDoor(g, 428, 272, 30, "v", { along: 1, intoX: 1 }, wallH, matRoomDoor); // ⑧ 공용욕실 입구 문
    this.addWallSegment(g, 428, 302, 428, 307, wallH);
    this.addWallSegment(g, 428, 307, 526, 307, wallH); // 공용욕실 하단벽 (복도·전실과 완전히 차단!)

    // 복도↔주방 경계벽 (거울 벽면!)
    this.addWallSegment(g, 434, 370, 520, 370, wallH);
    this.addWallSegment(g, 520, 370, 618, 370, wallH);

    // ============================================================
    // 4. ① 넓은 전실 (그레이 현관 + 띄움 신발장 + 벤치 + 중문 A/B안)
    // ============================================================
    // 우측 벽 띄움 신발장 + 분리수거/우산 키큰장
    const shoeCab = this.rectBounds(596, 278, 615, 364);
    const shoeH = Math.min(1.9, Math.max(1.0, wallH + 0.1));
    this.addBox(g, shoeCab.w, shoeH - 0.22, shoeCab.d, shoeCab.cx, 0.22 + (shoeH - 0.22) / 2, shoeCab.cz, matIvoryCab);
    // 하부 띄움 간접조명 (3000K warm glow)
    this.addBox(g, shoeCab.w * 0.7, 0.03, shoeCab.d - 0.06, shoeCab.cx, 0.19, shoeCab.cz, matGlow, false, false);

    // 전실 신발 벤치 (하단 벽 쪽)
    const bench = this.rectBounds(530, 349, 588, 366);
    this.addBox(g, bench.w, 0.44, bench.d, bench.cx, 0.22, bench.cz, matOak);

    // 현관 중문 (x=502, y=312..368) — A안 슬라이딩 vs B안 비대칭 양개형 스윙도어
    const doorH = Math.min(2.05, Math.max(1.15, wallH));
    if (this.options.middleDoor === "sliding") {
      // 슬라이드 원도어 + 패브릭 유리
      const door = this.rectBounds(500, 314, 504, 366);
      this.addBox(g, 0.05, doorH, door.d, door.cx, doorH / 2, door.cz, matFabricGlass, false, false);
      // 상부 무레일 샴페인 프레임
      this.addBox(g, 0.07, 0.06, door.d + 0.08, door.cx, doorH, door.cz, matChampagne);
    } else {
      // 비대칭 양개형 스윙도어 (큰문 80cm + 작은문 40cm) + 바닥 개폐 반경 경고 아크
      const fz = this.options.flippedV ? -1 : 1;
      const bigX = this.wx(502);
      const bigZ = this.wz(315);
      const smallZ = this.wz(366);

      // 큰문 (전실 쪽으로 약 35도 열림)
      const bigLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.04, doorH, 0.82), matFabricGlass);
      bigLeaf.position.set(bigX + 0.24, doorH / 2, bigZ + fz * 0.36);
      bigLeaf.rotation.y = fz * 0.6;
      g.add(bigLeaf);

      // 작은 보조문 (닫힘)
      const smallLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.04, doorH, 0.44), matFabricGlass);
      smallLeaf.position.set(bigX, doorH / 2, smallZ - fz * 0.22);
      g.add(smallLeaf);

      // 스윙 반경(전실 벤치 쪽 간섭 체크 아크)
      const thetaStart = fz === 1 ? -Math.PI / 2 : 0;
      const arcGeo = new THREE.RingGeometry(0.76, 0.84, 24, 1, thetaStart, Math.PI / 2);
      const arcMat = new THREE.MeshBasicMaterial({ color: 0xd97706, transparent: true, opacity: 0.48, side: THREE.DoubleSide });
      const arc = new THREE.Mesh(arcGeo, arcMat);
      arc.rotation.x = -Math.PI / 2;
      arc.position.set(bigX, 0.025, bigZ);
      g.add(arc);
    }

    // ============================================================
    // 5. ② 복도 (상단 외투 붙박이장 + 하단 벽면 대형 거울)
    // ============================================================
    const hallCloset = this.rectBounds(440, 310, 496, 325);
    this.addBox(g, hallCloset.w, Math.min(1.9, wallH), hallCloset.d, hallCloset.cx, Math.min(1.9, wallH) / 2, hallCloset.cz, matIvoryCab);

    // 복도 하단 벽면 거울 + 간접등
    const mirrorB = this.rectBounds(448, 364, 492, 367);
    const mirrorH = Math.min(1.25, wallH * 0.85);
    this.addBox(g, mirrorB.w, mirrorH, 0.03, mirrorB.cx, 0.35 + mirrorH / 2, mirrorB.cz, matMirror, false, false);
    this.addBox(g, mirrorB.w, 0.025, 0.04, mirrorB.cx, 0.35 + mirrorH + 0.03, mirrorB.cz, matGlow, false, false);

    // ============================================================
    // 6. ③ 거실 (TV/소파 A안·B안 전환 + 터닝도어 캣도어 + 히든장①②)
    // ============================================================
    const tvMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.18, metalness: 0.3 });
    const rugMat = new THREE.MeshStandardMaterial({ color: 0xede6dc, roughness: 0.96 });

    // 거실 중앙 러그 & 원형 소파 테이블
    const rug = this.rectBounds(245, 344, 360, 404);
    this.addBox(g, rug.w, 0.015, rug.d, rug.cx, 0.02, rug.cz, rugMat, false, true);
    const tablePos = this.rectBounds(290, 362, 322, 386);
    const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.04, 28), matOak);
    tableTop.position.set(tablePos.cx, 0.36, tablePos.cz);
    tableTop.castShadow = true;
    g.add(tableTop);
    const tableLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.34, 20), matDarkOak);
    tableLeg.position.set(tablePos.cx, 0.17, tablePos.cz);
    g.add(tableLeg);

    if (this.options.livingLayout === "A") {
      // [A안] 안방벽(하단) TV 반매립 + 좌측 게임기 수납장 / 북측벽(상단) 3.5인 소파
      const artWall = this.rectBounds(274, 441, 378, 445);
      this.addBox(g, artWall.w, Math.min(1.85, wallH), 0.05, artWall.cx, Math.min(1.85, wallH) / 2, artWall.cz, matStoneWall);
      const tv = this.rectBounds(296, 439, 356, 441);
      this.addBox(g, tv.w, 0.85, 0.05, tv.cx, 0.92, tv.cz, tvMat);
      // 좌측 코너 PS5/스위치 세로 수납장
      const gameCab = this.rectBounds(256, 428, 276, 444);
      this.addBox(g, gameCab.w, Math.min(1.6, wallH), gameCab.d, gameCab.cx, Math.min(1.6, wallH) / 2, gameCab.cz, matIvoryCab);

      // 북측벽 소파 (남향)
      this.addSofa(g, 260, 304, 354, 338, "south", matGraySofa);
    } else {
      // [B안] 북측벽 두 돌출 기둥 사이 TV 반매립 / 안방벽(하단) 3.5인 소파
      const tvPanel = this.rectBounds(252, 298, 354, 302);
      this.addBox(g, tvPanel.w, Math.min(1.85, wallH), 0.06, tvPanel.cx, Math.min(1.85, wallH) / 2, tvPanel.cz, matStoneWall);
      const tv = this.rectBounds(274, 301, 334, 304);
      this.addBox(g, tv.w, 0.85, 0.05, tv.cx, 0.92, tv.cz, tvMat);
      // 기둥 사이 하부 매립 셋탑/게임기 틈새 선반 (거실장 없이 깔끔)
      const consoleRecess = this.rectBounds(254, 299, 352, 308);
      this.addBox(g, consoleRecess.w, 0.28, consoleRecess.d, consoleRecess.cx, 0.28, consoleRecess.cz, matIvoryCab);

      // 안방벽 소파 (북향)
      this.addSofa(g, 262, 408, 362, 442, "north", matGraySofa);
    }

    // 거실 ↔ 발코니 터닝도어 + 하단 캣도어
    const turnDoor = this.rectBounds(212, 446, 250, 450);
    this.addBox(g, turnDoor.w, Math.min(2.0, wallH), 0.06, turnDoor.cx, Math.min(2.0, wallH) / 2, turnDoor.cz, matIvoryCab);
    const petDoor = this.rectBounds(226, 445, 236, 451);
    const petMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.4 });
    this.addBox(g, petDoor.w, 0.26, 0.08, petDoor.cx, 0.18, petDoor.cz, petMat);

    // 히든도어 수납장 ① (북측방 ↔ 공용욕실 사이)
    const hid1 = this.rectBounds(381, 240, 425, 262);
    this.addBox(g, hid1.w, Math.min(1.9, wallH), hid1.d, hid1.cx, Math.min(1.9, wallH) / 2, hid1.cz, matStoneWall);

    // 히든도어 수납장 ② 검토 위치 (부부욕실 앞 슬림 수납장)
    const hid2 = this.rectBounds(392, 486, 446, 500);
    const hid2Mat = new THREE.MeshStandardMaterial({ color: 0xe6dfd3, roughness: 0.65, transparent: true, opacity: 0.85 });
    this.addBox(g, hid2.w, Math.min(1.3, wallH), hid2.d, hid2.cx, Math.min(1.3, wallH) / 2, hid2.cz, hid2Mat);

    // ============================================================
    // 7. ④ 주방·다이닝 (베란다 확장 냉장고 + 일자 싱크대 + 다이닝 + 수납 가벽)
    // ============================================================
    // 일자 싱크대 하부장 (오크) & 세라믹 상판
    const sinkBase = this.rectBounds(440, 374, 562, 398);
    this.addBox(g, sinkBase.w, 0.84, sinkBase.d, sinkBase.cx, 0.42, sinkBase.cz, matOak);
    this.addBox(g, sinkBase.w + 0.02, 0.04, sinkBase.d + 0.02, sinkBase.cx, 0.86, sinkBase.cz, matCeramic);
    // 인덕션(좌측·원본 배관 위치) & 언더싱크볼(우측)
    const ind = this.rectBounds(468, 378, 496, 394);
    this.addBox(g, ind.w, 0.02, ind.d, ind.cx, 0.885, ind.cz, tvMat);
    const bowl = this.rectBounds(518, 378, 548, 394);
    this.addBox(g, bowl.w, 0.02, bowl.d, bowl.cx, 0.885, bowl.cz, matDarkMetal);

    // 확장 베란다 냉장고 (매트 아이보리 빌트인) + 보일러실 히든 도어
    const fridge = this.rectBounds(570, 374, 612, 404);
    this.addBox(g, fridge.w, Math.min(1.92, wallH + 0.2), fridge.d, fridge.cx, Math.min(1.92, wallH + 0.2) / 2, fridge.cz, matAppliance);

    // 다이닝 공간 (원형 4인 우드 식탁 + 의자 4개)
    const diningCenter = this.rectBounds(486, 434, 536, 474);
    const dTable = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.04, 32), matOak);
    dTable.position.set(diningCenter.cx, 0.74, diningCenter.cz);
    dTable.castShadow = true;
    g.add(dTable);
    const dPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.24, 0.72, 20), matDarkOak);
    dPedestal.position.set(diningCenter.cx, 0.36, diningCenter.cz);
    g.add(dPedestal);

    const chairOffsets = [
      [0, -0.68],
      [0, 0.68],
      [-0.68, 0],
      [0.68, 0]
    ];
    for (const [ox, oz] of chairOffsets) {
      this.addBox(g, 0.36, 0.44, 0.36, diningCenter.cx + ox, 0.22, diningCenter.cz + oz, matDarkOak);
    }

    // 주방 ↔ 침실2 수납 겸용 가벽 (미닫이 철거 후 붙박이장 일체형 가벽)
    const partWall = this.rectBounds(486, 482, 616, 506);
    const partH = Math.min(1.95, Math.max(1.25, wallH));
    this.addBox(g, partWall.w, partH, partWall.d, partWall.cx, partH / 2, partWall.cz, matIvoryCab);
    // ⑦ 침실2 출입구 도어 (좌측 x=454..484, 안쪽으로 열림)
    this.addWallSegment(g, 450, 486, 454, 486, wallH);
    this.addHingedDoor(g, 454, 486, 30, "h", { along: 1, intoY: 1 }, wallH, matRoomDoor);

    // ============================================================
    // 8. ⑥ 안방 (퀸 침대 + 하단 붙박이장 재설치) & ⑦ 침실2 (확장방 · 드레스룸 아님)
    // ============================================================
    // 안방 퀸 침대
    const fz = this.options.flippedV ? -1 : 1;
    const bed = this.rectBounds(268, 476, 336, 554);
    this.addBox(g, bed.w, 0.28, bed.d, bed.cx, 0.14, bed.cz, matOak);
    this.addBox(g, bed.w - 0.08, 0.24, bed.d - 0.08, bed.cx, 0.38, bed.cz, matIvoryCab);
    // 베개 2개
    const pillowZ = bed.cz - fz * (bed.d / 2 - 0.28);
    this.addBox(g, 0.55, 0.12, 0.32, bed.cx - 0.36, 0.54, pillowZ, matCeramic);
    this.addBox(g, 0.55, 0.12, 0.32, bed.cx + 0.36, 0.54, pillowZ, matCeramic);

    // 안방 하단 붙박이장 (재설치)
    const masterWard = this.rectBounds(260, 568, 382, 588);
    this.addBox(g, masterWard.w, Math.min(1.95, wallH), masterWard.d, masterWard.cx, Math.min(1.95, wallH) / 2, masterWard.cz, matIvoryCab);

    // ============================================================
    // 9. ⑧ 공용욕실 (원본 도면 배관 정확 반영: 좌상 변기 · 중상 세면대 · 우측 샤워벤치) & ⑨ 부부욕실
    // ============================================================
    // 공용욕실: 투피스 양변기(좌상) + 언더볼 세면대(중상) + 조적 하프파티션 + 좌식/입식 샤워 벤치(우측)
    const mainToilet = this.rectBounds(436, 240, 454, 260);
    this.addBox(g, mainToilet.w, 0.42, mainToilet.d, mainToilet.cx, 0.21, mainToilet.cz, matCeramic);
    const mainSink = this.rectBounds(462, 240, 486, 258);
    this.addBox(g, mainSink.w, 0.78, mainSink.d, mainSink.cx, 0.39, mainSink.cz, matCeramic);
    const halfPart = this.rectBounds(490, 240, 494, 286);
    this.addBox(g, halfPart.w, Math.min(1.15, wallH), halfPart.d, halfPart.cx, Math.min(1.15, wallH) / 2, halfPart.cz, matStoneWall);
    const showerBench = this.rectBounds(502, 242, 523, 286);
    this.addBox(g, showerBench.w, 0.43, showerBench.d, showerBench.cx, 0.215, showerBench.cz, matStoneWall);

    // 부부욕실: 작은 세면대 + 샤워 가능 동선 + 양변기
    const subSink = this.rectBounds(424, 508, 444, 524);
    this.addBox(g, subSink.w, 0.76, subSink.d, subSink.cx, 0.38, subSink.cz, matCeramic);
    const subToilet = this.rectBounds(422, 540, 444, 558);
    this.addBox(g, subToilet.w, 0.42, subToilet.d, subToilet.cx, 0.21, subToilet.cz, matCeramic);
    // 샤워 헤드 영역 표시 (바닥 구배존)
    const subShower = this.rectBounds(395, 562, 444, 588);
    this.addBox(g, subShower.w, 0.02, subShower.d, subShower.cx, 0.005, subShower.cz, matMirror, false, true);

    // ============================================================
    // 10. ⑩ 안방 발코니 (127cm 폭: 투인원 세탁건조기 + 리터로봇4 실측 비례)
    // ============================================================
    // 투인원 세탁건조기 (70cm × 85cm, 하단 배치)
    const wdPos = this.rectBounds(212, 550, 248, 586);
    this.addBox(g, 0.7, 1.55, 0.8, wdPos.cx, 0.775, wdPos.cz, matAppliance);
    // 드럼 원형 도어 2단 (워시타워/올인원 느낌)
    const drum1 = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.04, 24), matDarkMetal);
    drum1.rotation.x = Math.PI / 2;
    drum1.position.set(wdPos.cx, 0.45, wdPos.cz - fz * 0.41);
    g.add(drum1);
    const drum2 = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.04, 24), matDarkMetal);
    drum2.rotation.x = Math.PI / 2;
    drum2.position.set(wdPos.cx, 1.12, wdPos.cz - fz * 0.41);
    g.add(drum2);

    // 리터로봇4 (56 × 68.6 × 75cm, 중간 배치)
    const lrPos = this.rectBounds(214, 492, 244, 520);
    this.addBox(g, 0.56, 0.24, 0.68, lrPos.cx, 0.12, lrPos.cz, matCeramic);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.28, 22, 18), matCeramic);
    globe.position.set(lrPos.cx, 0.46, lrPos.cz);
    globe.castShadow = true;
    g.add(globe);
    const lrOpening = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.06, 20), matDarkMetal);
    lrOpening.rotation.x = Math.PI / 2;
    lrOpening.position.set(lrPos.cx, 0.46, lrPos.cz - fz * 0.25);
    g.add(lrOpening);

    this.scene.add(g);
  }

  addSofa(parent, x1, y1, x2, y2, facing, mat) {
    const b = this.rectBounds(x1, y1, x2, y2);
    const fz = this.options.flippedV ? -1 : 1;
    // Seat base
    this.addBox(parent, b.w, 0.42, b.d, b.cx, 0.21, b.cz, mat);
    // Backrest (flips cleanly with flippedV)
    const backOffset = (facing === "south" ? -1 : 1) * fz * (b.d / 2 - 0.11);
    this.addBox(parent, b.w, 0.42, 0.22, b.cx, 0.63, b.cz + backOffset, mat);
    // Armrests
    this.addBox(parent, 0.18, 0.26, b.d, b.cx - b.w / 2 + 0.09, 0.52, b.cz, mat);
    this.addBox(parent, 0.18, 0.26, b.d, b.cx + b.w / 2 - 0.09, 0.52, b.cz, mat);
  }

  buildLabels() {
    if (!this.labelLayer) return;
    this.labelLayer.innerHTML = "";
    this.labelEls = ROOM_LABELS.map((item) => {
      const el = document.createElement("div");
      el.className = "v3d-room-label" + (item.subtle ? " subtle" : "");
      el.textContent = item.text;
      this.labelLayer.appendChild(el);
      return { item, el };
    });
  }

  updateLabels() {
    if (!this.labelLayer || !this.camera || !this.renderer) return;
    const show = this.options.showLabels;
    this.labelLayer.style.display = show ? "block" : "none";
    if (!show) return;

    const w = this.renderer.domElement.clientWidth;
    const h = this.renderer.domElement.clientHeight;
    const v = new THREE.Vector3();

    for (const { item, el } of this.labelEls) {
      v.set(this.wx(item.px), item.y, this.wz(item.py));
      v.project(this.camera);
      if (v.z > 1) {
        el.style.opacity = "0";
        continue;
      }
      const sx = (v.x * 0.5 + 0.5) * w;
      const sy = (-v.y * 0.5 + 0.5) * h;
      el.style.opacity = "1";
      el.style.transform = `translate(-50%, -50%) translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px)`;
    }
  }

  setPreset(presetKey) {
    const preset = CAMERA_PRESETS[presetKey] || CAMERA_PRESETS.overview;
    this.options.activePreset = presetKey;
    const fz = this.options.flippedV ? -1 : 1;

    this.camFromPos.copy(this.camera.position);
    this.camFromTarget.copy(this.controls.target);

    if (preset.keepCameraSide) {
      // Keep camera on the same viewing side so vertical flip visibly mirrors top↔bottom
      this.camToPos.set(preset.pos[0], preset.pos[1], preset.pos[2]);
      this.camToTarget.set(preset.target[0], preset.target[1], preset.target[2] * fz);
    } else {
      this.camToPos.set(preset.pos[0], preset.pos[1], preset.pos[2] * fz);
      this.camToTarget.set(preset.target[0], preset.target[1], preset.target[2] * fz);
    }
    this.camStartTime = performance.now();
    this.animatingCamera = true;
  }

  setOptions(partial) {
    const prevFlip = this.options.flippedV;
    Object.assign(this.options, partial);
    this.rebuildModel();
    if (prevFlip !== this.options.flippedV) {
      this.setPreset(this.options.activePreset || "overview");
    }
  }

  setCameraRaw(pos, target, fov = 42) {
    this.animatingCamera = false;
    if (this.camera.fov !== fov) {
      this.camera.fov = fov;
      this.camera.updateProjectionMatrix();
    }
    this.camera.position.set(pos[0], pos[1], pos[2]);
    this.controls.target.set(target[0], target[1], target[2]);
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL("image/png");
  }

  resize() {
    if (!this.container || !this.renderer || !this.camera) return;
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (w < 40 || h < 40) return;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  startLoop() {
    const tick = (now) => {
      this.rafId = requestAnimationFrame(tick);
      if (this.animatingCamera) {
        const t = Math.min(1, (now - this.camStartTime) / this.camDuration);
        const ease = 1 - Math.pow(1 - t, 3);
        this.camera.position.lerpVectors(this.camFromPos, this.camToPos, ease);
        this.controls.target.lerpVectors(this.camFromTarget, this.camToTarget, ease);
        if (t >= 1) this.animatingCamera = false;
      }
      this.controls.update();
      this.renderer.render(this.scene, this.camera);
      this.updateLabels();
    };
    this.rafId = requestAnimationFrame(tick);
  }
}

const instance = new Trivien3DApp();
window.Trivien3DViewer = {
  mount: (container, labelLayer) => instance.mount(container, labelLayer),
  resize: () => instance.resize(),
  setPreset: (k) => instance.setPreset(k),
  setOptions: (opts) => instance.setOptions(opts),
  setCameraRaw: (pos, target, fov) => instance.setCameraRaw(pos, target, fov),
  getOptions: () => ({ ...instance.options })
};
