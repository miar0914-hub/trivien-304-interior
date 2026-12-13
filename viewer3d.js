import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

/**
 * 창원 트리비앙 221동 304호 — 실측 비례 인터랙티브 3D 배치도 & 직접 편집기
 * 기준 좌표계: 원본 정밀 감사 도면 923×676px (1m = 40px, 약 13,380 × 10,140mm)
 * - 외벽·내력벽·방 바닥·실측 출입문(5개): 고정 건축 쉘
 * - 가구·수납장·가벽·중문: 클릭 선택, 드래그 이동(5cm 스냅), 10cm 미세이동, 회전, 치수(cm) 편집, 추가/삭제, 가안별 저장 지원
 */

const SCALE = 40; // 40px = 1m
const ORIGIN_X = 405;
const ORIGIN_Y = 385;
const WALL_THICK = 0.12;

const COLOR_PALETTE = {
  ivory: 0xf4efe7,
  oak: 0xc29b70,
  darkoak: 0x7a593d,
  stone: 0xe6dfd3,
  gray: 0x8d8a84,
  dark: 0x262523,
  white: 0xffffff,
  champagne: 0xb99d7a,
  appliance: 0xe6e4e0
};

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

const ITEM_TEMPLATES = {
  wall: { label: "새 가벽", kind: "wall", w: 1.6, d: 0.14, h: 1.85, y: 0, rotY: 0, color: "stone" },
  wall_cab: { label: "붙박이·수납장", kind: "box", w: 1.2, d: 0.55, h: 1.9, y: 0, rotY: 0, color: "ivory" },
  door_sliding: { label: "슬라이드 중문", kind: "door_sliding", w: 0.08, d: 1.3, h: 2.02, y: 0, rotY: 0, color: "champagne" },
  door_swing: { label: "양개형 중문", kind: "door_swing", w: 0.08, d: 1.3, h: 2.02, y: 0, rotY: 0, color: "champagne" },
  sofa: { label: "소파", kind: "sofa", w: 2.4, d: 0.88, h: 0.84, y: 0, rotY: 0, color: "gray" },
  tv: { label: "벽걸이 TV", kind: "tv", w: 1.5, d: 0.08, h: 0.85, y: 0.5, rotY: 0, color: "dark" },
  dining_round: { label: "원형 식탁", kind: "dining_round", w: 1.1, d: 1.1, h: 0.75, y: 0, rotY: 0, color: "oak" },
  island: { label: "아일랜드 식탁", kind: "island", w: 1.6, d: 0.75, h: 0.88, y: 0, rotY: 0, color: "oak" },
  bed: { label: "침대", kind: "bed", w: 1.6, d: 2.0, h: 0.56, y: 0, rotY: 0, color: "oak" },
  desk: { label: "책상", kind: "desk", w: 1.4, d: 0.7, h: 0.74, y: 0, rotY: 0, color: "oak" },
  cat_tower: { label: "캣타워", kind: "cat_tower", w: 0.6, d: 0.6, h: 1.65, y: 0, rotY: 0, color: "oak" },
  litter: { label: "자동 화장실", kind: "litter", w: 0.56, d: 0.68, h: 0.75, y: 0, rotY: 0, color: "white" }
};

function pxToX(px) {
  return Number(((px - ORIGIN_X) / SCALE).toFixed(2));
}
function pyToZ(py) {
  return Number(((py - ORIGIN_Y) / SCALE).toFixed(2));
}
function snap(v, step = 0.05) {
  return Number((Math.round(v / step) * step).toFixed(2));
}

function createDefaultItems(livingLayout = "A", middleDoor = "sliding") {
  const items = [
    // 전실 & 복도
    {
      id: "it-shoe",
      label: "전실 띄움 신발장",
      kind: "floating_cab",
      x: pxToX(605.5),
      z: pyToZ(321),
      w: 0.48,
      d: 2.15,
      h: 1.68,
      y: 0.22,
      rotY: 0,
      color: "ivory"
    },
    {
      id: "it-bench",
      label: "전실 신발 벤치",
      kind: "box",
      x: pxToX(559),
      z: pyToZ(357.5),
      w: 1.45,
      d: 0.42,
      h: 0.44,
      y: 0,
      rotY: 0,
      color: "oak"
    },
    {
      id: "it-mid-door",
      label: middleDoor === "swing" ? "비대칭 양개형 중문" : "패브릭 슬라이드 중문",
      kind: middleDoor === "swing" ? "door_swing" : "door_sliding",
      x: pxToX(502),
      z: pyToZ(340),
      w: 0.08,
      d: 1.3,
      h: 2.02,
      y: 0,
      rotY: 0,
      color: "champagne"
    },
    {
      id: "it-hall-closet",
      label: "복도 외투 붙박이장",
      kind: "box",
      x: pxToX(468),
      z: pyToZ(317.5),
      w: 1.4,
      d: 0.38,
      h: 1.9,
      y: 0,
      rotY: 0,
      color: "ivory"
    },
    // 거실 공통
    {
      id: "it-coffee-table",
      label: "거실 원형 테이블",
      kind: "table_round",
      x: pxToX(306),
      z: pyToZ(374),
      w: 0.92,
      d: 0.92,
      h: 0.38,
      y: 0,
      rotY: 0,
      color: "oak"
    },
    {
      id: "it-hidden1",
      label: "히든도어 수납장 ①",
      kind: "box",
      x: pxToX(403),
      z: pyToZ(251),
      w: 1.1,
      d: 0.55,
      h: 1.9,
      y: 0,
      rotY: 0,
      color: "stone"
    },
    {
      id: "it-hidden2",
      label: "히든도어 수납장 ② (검토)",
      kind: "box",
      x: pxToX(419),
      z: pyToZ(493),
      w: 1.35,
      d: 0.35,
      h: 1.3,
      y: 0,
      rotY: 0,
      color: "stone"
    },
    // 주방 & 침실2 수납 가벽
    {
      id: "it-kitchen-sink",
      label: "일자 싱크대 (인덕션·싱크볼)",
      kind: "kitchen",
      x: pxToX(501),
      z: pyToZ(386),
      w: 3.05,
      d: 0.6,
      h: 0.88,
      y: 0,
      rotY: 0,
      color: "oak"
    },
    {
      id: "it-fridge",
      label: "빌트인 냉장고 (확장부)",
      kind: "appliance",
      x: pxToX(591),
      z: pyToZ(389),
      w: 1.05,
      d: 0.75,
      h: 1.92,
      y: 0,
      rotY: 0,
      color: "appliance"
    },
    {
      id: "it-dining",
      label: "4인 원형 식탁",
      kind: "dining_round",
      x: pxToX(511),
      z: pyToZ(454),
      w: 1.1,
      d: 1.1,
      h: 0.75,
      y: 0,
      rotY: 0,
      color: "oak"
    },
    {
      id: "it-partition",
      label: "수납 겸용 가벽 (침실2)",
      kind: "wall",
      x: pxToX(551),
      z: pyToZ(494),
      w: 3.25,
      d: 0.6,
      h: 1.95,
      y: 0,
      rotY: 0,
      color: "ivory"
    },
    // 안방 & 발코니
    {
      id: "it-master-bed",
      label: "안방 퀸 침대",
      kind: "bed",
      x: pxToX(302),
      z: pyToZ(515),
      w: 1.7,
      d: 1.95,
      h: 0.56,
      y: 0,
      rotY: 0,
      color: "oak"
    },
    {
      id: "it-master-ward",
      label: "안방 붙박이장 (재설치)",
      kind: "box",
      x: pxToX(321),
      z: pyToZ(578),
      w: 3.05,
      d: 0.5,
      h: 1.95,
      y: 0,
      rotY: 0,
      color: "ivory"
    },
    {
      id: "it-washer",
      label: "투인원 세탁건조기",
      kind: "washer",
      x: pxToX(230),
      z: pyToZ(568),
      w: 0.7,
      d: 0.8,
      h: 1.55,
      y: 0,
      rotY: 0,
      color: "appliance"
    },
    {
      id: "it-litter",
      label: "리터로봇4",
      kind: "litter",
      x: pxToX(229),
      z: pyToZ(506),
      w: 0.56,
      d: 0.68,
      h: 0.75,
      y: 0,
      rotY: 0,
      color: "white"
    }
  ];

  if (livingLayout === "A") {
    items.push(
      {
        id: "it-tv",
        label: "65인치 TV (안방벽 반매립)",
        kind: "tv",
        x: pxToX(326),
        z: pyToZ(440),
        w: 1.5,
        d: 0.08,
        h: 0.85,
        y: 0.5,
        rotY: 0,
        color: "dark"
      },
      {
        id: "it-game-cab",
        label: "게임기 세로 수납장 (PS5·스위치)",
        kind: "box",
        x: pxToX(266),
        z: pyToZ(436),
        w: 0.5,
        d: 0.4,
        h: 1.6,
        y: 0,
        rotY: 0,
        color: "ivory"
      },
      {
        id: "it-sofa",
        label: "3.5인 패브릭 소파",
        kind: "sofa",
        x: pxToX(307),
        z: pyToZ(321),
        w: 2.35,
        d: 0.85,
        h: 0.84,
        y: 0,
        rotY: 0,
        color: "gray"
      }
    );
  } else {
    items.push(
      {
        id: "it-tv",
        label: "65인치 TV (기둥사이 반매립)",
        kind: "tv",
        x: pxToX(304),
        z: pyToZ(303),
        w: 1.5,
        d: 0.08,
        h: 0.85,
        y: 0.5,
        rotY: 180,
        color: "dark"
      },
      {
        id: "it-tv-recess",
        label: "기둥사이 하부 매립선반",
        kind: "box",
        x: pxToX(303),
        z: pyToZ(304),
        w: 2.45,
        d: 0.24,
        h: 0.28,
        y: 0.14,
        rotY: 0,
        color: "ivory"
      },
      {
        id: "it-sofa",
        label: "3.5인 패브릭 소파",
        kind: "sofa",
        x: pxToX(312),
        z: pyToZ(425),
        w: 2.5,
        d: 0.85,
        h: 0.84,
        y: 0,
        rotY: 180,
        color: "gray"
      }
    );
  }

  return items;
}

class Trivien3DApp {
  constructor() {
    this.container = null;
    this.labelLayer = null;
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.controls = null;
    this.shellGroup = null;
    this.editableGroup = null;
    this.selectionHelper = null;
    this.rafId = null;
    this.mounted = false;

    // Camera transition
    this.animatingCamera = false;
    this.camFromPos = new THREE.Vector3();
    this.camToPos = new THREE.Vector3();
    this.camFromTarget = new THREE.Vector3();
    this.camToTarget = new THREE.Vector3();
    this.camStartTime = 0;
    this.camDuration = 540;

    // Editor state
    this.options = {
      wallMode: "cutaway", // cutaway | full | low
      flippedV: true,
      showLabels: true,
      editMode: false,
      activePreset: "overview"
    };
    this.items = createDefaultItems("A", "sliding");
    this.selectedId = null;
    this.itemMeshMap = new Map();

    // Pointer drag state
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.draggingItemId = null;
    this.dragOffset = new THREE.Vector3();
    this.dragStartPos = { x: 0, z: 0 };
    this.didMoveDrag = false;
    this.pointerDownClient = { x: 0, y: 0 };

    // Callbacks registered by app.js
    this.callbacks = {
      onSelect: null,
      onChange: null
    };

    this.labelEls = [];
    this._onResize = this.resize.bind(this);
    this._onPointerDown = this.handlePointerDown.bind(this);
    this._onPointerMove = this.handlePointerMove.bind(this);
    this._onPointerUp = this.handlePointerUp.bind(this);
  }

  mount(containerEl, labelLayerEl, callbacks = {}) {
    if (callbacks.onSelect) this.callbacks.onSelect = callbacks.onSelect;
    if (callbacks.onChange) this.callbacks.onChange = callbacks.onChange;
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
    this.controls.minDistance = 2.2;
    this.controls.maxDistance = 24;
    this.controls.maxPolarAngle = Math.PI / 2.08;
    const fz = this.options.flippedV ? -1 : 1;
    this.controls.target.set(CAMERA_PRESETS.overview.target[0], CAMERA_PRESETS.overview.target[1], CAMERA_PRESETS.overview.target[2] * fz);
    this.controls.update();

    this.controls.addEventListener("start", () => {
      this.animatingCamera = false;
    });

    const dom = this.renderer.domElement;
    dom.addEventListener("pointerdown", this._onPointerDown);
    window.addEventListener("pointermove", this._onPointerMove);
    window.addEventListener("pointerup", this._onPointerUp);
    window.addEventListener("pointercancel", this._onPointerUp);

    this.setupLights();
    this.setupGround();
    this.rebuildShell();
    this.rebuildEditableItems();
    this.buildLabels();

    window.addEventListener("resize", this._onResize);
    this.mounted = true;
    this.startLoop();
  }

  setupLights() {
    const hemi = new THREE.HemisphereLight(0xfffaf2, 0xd8cec2, 0.86);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff7ea, 1.15);
    sun.position.set(-7, 13, 8);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 2048;
    sun.shadow.mapSize.height = 2048;
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 36;
    const d = 9.8;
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
    return { cx: (a + b) / 2, cz: (c + d) / 2, w: Math.abs(b - a), d: Math.abs(d - c) };
  }

  getWallHeight() {
    if (this.options.wallMode === "full") return 2.3;
    if (this.options.wallMode === "low") return 0.45;
    return 1.35;
  }

  disposeGroup(grp) {
    if (!grp) return;
    this.scene.remove(grp);
    grp.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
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

  addHingedDoor(parent, hingePx, hingePy, widthPx, orientation, swingDir, wallH, matDoor) {
    const fz = this.options.flippedV ? -1 : 1;
    const doorH = Math.min(2.02, Math.max(1.05, wallH));
    const len = widthPx / SCALE;
    const hx = this.wx(hingePx);
    const hz = this.wz(hingePy);
    const openAngle = 0.62;

    if (orientation === "v") {
      const alongZ = swingDir.along * fz;
      const intoX = swingDir.intoX;
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.04, doorH, len), matDoor);
      leaf.castShadow = true;
      leaf.position.set(hx + intoX * (len / 2) * Math.sin(openAngle), doorH / 2, hz + alongZ * (len / 2) * Math.cos(openAngle));
      leaf.rotation.y = alongZ * intoX * openAngle;
      parent.add(leaf);
    } else {
      const alongX = swingDir.along;
      const intoZ = swingDir.intoY * fz;
      const hLeaf = new THREE.Mesh(new THREE.BoxGeometry(len, doorH, 0.04), matDoor);
      hLeaf.castShadow = true;
      hLeaf.position.set(hx + alongX * (len / 2) * Math.cos(openAngle), doorH / 2, hz + intoZ * (len / 2) * Math.sin(openAngle));
      hLeaf.rotation.y = -alongX * intoZ * openAngle;
      parent.add(hLeaf);
    }

    const threshMat = new THREE.MeshBasicMaterial({ color: 0xb67b52, transparent: true, opacity: 0.45 });
    if (orientation === "v") {
      const alongZ = swingDir.along * fz;
      this.addBox(parent, 0.09, 0.015, len, hx, 0.018, hz + (alongZ * len) / 2, threshMat, false, false);
    } else {
      const alongX = swingDir.along;
      this.addBox(parent, len, 0.015, 0.09, hx + (alongX * len) / 2, 0.018, hz, threshMat, false, false);
    }
  }

  // ============================================================
  // 1. 고정 건축 쉘 (공용부 · 10개 방 바닥 · 외벽 · 내력벽 · 5개 실측 출입문 · 고정 욕실설비)
  // ============================================================
  rebuildShell() {
    this.disposeGroup(this.shellGroup);
    const g = new THREE.Group();
    this.shellGroup = g;
    const wallH = this.getWallHeight();

    const matStoneWall = new THREE.MeshStandardMaterial({ color: 0xe9e2d6, roughness: 0.72 });
    const matIvoryCab = new THREE.MeshStandardMaterial({ color: 0xf4efe7, roughness: 0.55 });
    const matDarkMetal = new THREE.MeshStandardMaterial({ color: 0x2f2c29, roughness: 0.35, metalness: 0.55 });
    const matCeramic = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2, metalness: 0.05 });
    const matGlow = new THREE.MeshBasicMaterial({ color: 0xffe4b5 });
    const matMirror = new THREE.MeshStandardMaterial({
      color: 0xdcebf4,
      roughness: 0.16,
      metalness: 0.22,
      emissive: 0x1b262c,
      emissiveIntensity: 0.12
    });
    const matRoomDoor = new THREE.MeshStandardMaterial({ color: 0xebe4d8, roughness: 0.55 });

    // 공용부 바닥 윤곽
    const commonPadMat = new THREE.MeshStandardMaterial({ color: 0xd8d5cf, roughness: 0.95, transparent: true, opacity: 0.55 });
    const ev = this.rectBounds(378, 117, 489, 234);
    this.addBox(g, ev.w, 0.02, ev.d, ev.cx, -0.04, ev.cz, commonPadMat, false, true);
    const hall = this.rectBounds(489, 76, 618, 271);
    this.addBox(g, hall.w, 0.02, hall.d, hall.cx, -0.04, hall.cz, commonPadMat, false, true);
    const stair = this.rectBounds(618, 75, 735, 272);
    this.addBox(g, stair.w, 0.02, stair.d, stair.cx, -0.04, stair.cz, commonPadMat, false, true);

    // 10개 실측 공간 바닥
    this.addFloorRect(g, 526, 272, 618, 368, 0xb2b0ab, 0.0);
    this.addFloorRect(g, 502, 307, 526, 368, 0xb2b0ab, 0.0);
    this.addFloorRect(g, 434, 310, 502, 370, 0xdfd7ca, 0.01);
    this.addFloorRect(g, 187, 295, 434, 448, 0xdfd7ca, 0.01);
    this.addFloorRect(g, 378, 240, 428, 295, 0xdfd7ca, 0.01);
    this.addFloorRect(g, 387, 448, 450, 503, 0xdfd7ca, 0.01);
    this.addFloorRect(g, 434, 370, 618, 486, 0xdfd7ca, 0.01);
    this.addFloorRect(g, 207, 179, 378, 295, 0xd8cbb6, 0.01);
    this.addFloorRect(g, 255, 448, 387, 592, 0xd8cbb6, 0.01);
    this.addFloorRect(g, 450, 486, 618, 592, 0xd8cbb6, 0.01);
    this.addFloorRect(g, 428, 237, 526, 307, 0xd3c7b8, -0.005);
    this.addFloorRect(g, 391, 503, 450, 592, 0xd3c7b8, -0.005);
    this.addFloorRect(g, 207, 448, 255, 592, 0xc9c6c0, -0.01);

    // 외벽 · 내력벽 · 5개 실측 출입문
    this.addWindowWall(g, 207, 179, 378, 179, wallH);
    this.addWindowWall(g, 207, 179, 207, 295, wallH);
    this.addWallSegment(g, 378, 179, 378, 258, wallH);
    this.addHingedDoor(g, 378, 290, 32, "v", { along: -1, intoX: -1 }, wallH, matRoomDoor); // 북측방 문
    this.addWallSegment(g, 207, 295, 378, 295, wallH);

    // 거실 좌측 확장창 + 북측벽 돌출 기둥 2개
    this.addWindowWall(g, 187, 295, 187, 448, wallH);
    this.addWallSegment(g, 187, 295, 207, 295, wallH);
    this.addWallSegment(g, 187, 448, 207, 448, wallH);
    const col1 = this.rectBounds(235, 295, 252, 305);
    this.addBox(g, col1.w, wallH, col1.d, col1.cx, wallH / 2, col1.cz, matStoneWall);
    const col2 = this.rectBounds(354, 295, 371, 305);
    this.addBox(g, col2.w, wallH, col2.d, col2.cx, wallH / 2, col2.cz, matStoneWall);

    // 안방 · 발코니 · 부부욕실 · 침실2 외벽
    this.addWindowWall(g, 207, 448, 207, 592, wallH);
    this.addWallSegment(g, 207, 592, 618, 592, wallH);
    this.addWallSegment(g, 255, 448, 387, 448, wallH);
    this.addWindowWall(g, 255, 448, 255, 592, wallH);
    this.addWallSegment(g, 387, 448, 387, 456, wallH);
    this.addHingedDoor(g, 387, 488, 32, "v", { along: -1, intoX: -1 }, wallH, matRoomDoor); // 안방 문
    this.addWallSegment(g, 387, 489, 387, 508, wallH);
    this.addHingedDoor(g, 387, 508, 30, "v", { along: 1, intoX: 1 }, wallH, matRoomDoor); // 부부욕실 문
    this.addWallSegment(g, 387, 538, 387, 592, wallH);

    this.addWallSegment(g, 387, 503, 450, 503, wallH);
    this.addWallSegment(g, 450, 486, 450, 592, wallH);
    this.addWallSegment(g, 450, 486, 454, 486, wallH);
    this.addHingedDoor(g, 454, 486, 30, "h", { along: 1, intoY: 1 }, wallH, matRoomDoor); // 침실2 문

    // 우측 외벽 (전실 · 주방 확장창 · 침실2 확장창)
    this.addWallSegment(g, 618, 272, 618, 372, wallH);
    this.addWindowWall(g, 618, 372, 618, 486, wallH);
    this.addWindowWall(g, 618, 486, 618, 592, wallH);

    // 현관 방화문 & 공용욕실 벽체 (전실과 완벽 차단)
    this.addWallSegment(g, 526, 272, 554, 272, wallH);
    this.addWallSegment(g, 596, 272, 618, 272, wallH);
    const frontDoor = this.rectBounds(554, 270, 596, 275);
    this.addBox(g, frontDoor.w, Math.min(2.1, wallH), frontDoor.d, frontDoor.cx, Math.min(2.1, wallH) / 2, frontDoor.cz, matDarkMetal);

    this.addWallSegment(g, 378, 237, 428, 237, wallH);
    this.addWallSegment(g, 428, 237, 526, 237, wallH);
    this.addWallSegment(g, 526, 237, 526, 307, wallH);
    this.addWallSegment(g, 428, 237, 428, 272, wallH);
    this.addHingedDoor(g, 428, 272, 30, "v", { along: 1, intoX: 1 }, wallH, matRoomDoor); // 공용욕실 문
    this.addWallSegment(g, 428, 302, 428, 307, wallH);
    this.addWallSegment(g, 428, 307, 526, 307, wallH);

    // 복도↔주방 벽 + 벽면 거울
    this.addWallSegment(g, 434, 370, 618, 370, wallH);
    const mirrorB = this.rectBounds(448, 364, 492, 367);
    const mirrorH = Math.min(1.25, wallH * 0.85);
    this.addBox(g, mirrorB.w, mirrorH, 0.03, mirrorB.cx, 0.35 + mirrorH / 2, mirrorB.cz, matMirror, false, false);
    this.addBox(g, mirrorB.w, 0.025, 0.04, mirrorB.cx, 0.35 + mirrorH + 0.03, mirrorB.cz, matGlow, false, false);

    // 거실↔발코니 터닝도어 + 하단 캣도어
    const turnDoor = this.rectBounds(212, 446, 250, 450);
    this.addBox(g, turnDoor.w, Math.min(2.0, wallH), 0.06, turnDoor.cx, Math.min(2.0, wallH) / 2, turnDoor.cz, matIvoryCab);
    const petDoor = this.rectBounds(226, 445, 236, 451);
    const petMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.4 });
    this.addBox(g, petDoor.w, 0.26, 0.08, petDoor.cx, 0.18, petDoor.cz, petMat);

    // 고정 욕실 배관 설비 (공용욕실: 변기·세면대·하프파티션·샤워벤치 / 부부욕실: 미니세면대·변기·샤워존)
    const mainToilet = this.rectBounds(436, 240, 454, 260);
    this.addBox(g, mainToilet.w, 0.42, mainToilet.d, mainToilet.cx, 0.21, mainToilet.cz, matCeramic);
    const mainSink = this.rectBounds(462, 240, 486, 258);
    this.addBox(g, mainSink.w, 0.78, mainSink.d, mainSink.cx, 0.39, mainSink.cz, matCeramic);
    const halfPart = this.rectBounds(490, 240, 494, 286);
    this.addBox(g, halfPart.w, Math.min(1.15, wallH), halfPart.d, halfPart.cx, Math.min(1.15, wallH) / 2, halfPart.cz, matStoneWall);
    const showerBench = this.rectBounds(502, 242, 523, 286);
    this.addBox(g, showerBench.w, 0.43, showerBench.d, showerBench.cx, 0.215, showerBench.cz, matStoneWall);

    const subSink = this.rectBounds(424, 508, 444, 524);
    this.addBox(g, subSink.w, 0.76, subSink.d, subSink.cx, 0.38, subSink.cz, matCeramic);
    const subToilet = this.rectBounds(422, 540, 444, 558);
    this.addBox(g, subToilet.w, 0.42, subToilet.d, subToilet.cx, 0.21, subToilet.cz, matCeramic);
    const subShower = this.rectBounds(395, 562, 444, 588);
    this.addBox(g, subShower.w, 0.02, subShower.d, subShower.cx, 0.005, subShower.cz, matMirror, false, true);

    this.scene.add(g);
  }

  // ============================================================
  // 2. 직접 편집 가능한 가구 · 수납장 · 가벽 · 중문
  // ============================================================
  buildItemMesh(item) {
    const fz = this.options.flippedV ? -1 : 1;
    const wallH = this.getWallHeight();
    const grp = new THREE.Group();
    grp.userData.itemId = item.id;

    const baseColor = COLOR_PALETTE[item.color] ?? COLOR_PALETTE.oak;
    const matMain = new THREE.MeshStandardMaterial({ color: baseColor, roughness: 0.62 });
    const matDark = new THREE.MeshStandardMaterial({ color: 0x262523, roughness: 0.35, metalness: 0.4 });
    const matDarkOak = new THREE.MeshStandardMaterial({ color: 0x7a593d, roughness: 0.6 });
    const matWhite = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 });
    const matIvory = new THREE.MeshStandardMaterial({ color: 0xf4efe7, roughness: 0.55 });
    const matGlow = new THREE.MeshBasicMaterial({ color: 0xffe4b5 });
    const matGlass = new THREE.MeshPhysicalMaterial({ color: 0xf7f2ea, transparent: true, opacity: 0.58, roughness: 0.35 });

    const w = Math.max(0.06, item.w || 0.6);
    const d = Math.max(0.06, item.d || 0.6);
    // Clamp tall items cleanly when in low-wall mode, otherwise keep true height
    const rawH = Math.max(0.1, item.h || 0.8);
    const h = this.options.wallMode === "low" ? Math.min(rawH, 0.9) : Math.min(rawH, Math.max(wallH + 0.15, 1.4));
    const yBase = item.y || 0;

    switch (item.kind) {
      case "sofa": {
        this.addBox(grp, w, h * 0.48, d, 0, h * 0.24, 0, matMain);
        this.addBox(grp, w, h * 0.52, Math.min(0.24, d * 0.28), 0, h * 0.72, -fz * (d / 2 - Math.min(0.12, d * 0.14)), matMain);
        const armW = Math.min(0.18, w * 0.1);
        this.addBox(grp, armW, h * 0.32, d, -w / 2 + armW / 2, h * 0.6, 0, matMain);
        this.addBox(grp, armW, h * 0.32, d, w / 2 - armW / 2, h * 0.6, 0, matMain);
        break;
      }
      case "table_round": {
        const r = Math.min(w, d) / 2;
        const top = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.04, 28), matMain);
        top.position.y = h - 0.02;
        top.castShadow = true;
        grp.add(top);
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.3, r * 0.46, h - 0.04, 20), matDarkOak);
        leg.position.y = (h - 0.04) / 2;
        grp.add(leg);
        break;
      }
      case "dining_round": {
        const r = Math.min(w, d) / 2;
        const top = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.04, 32), matMain);
        top.position.y = h - 0.02;
        top.castShadow = true;
        grp.add(top);
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.22, h - 0.04, 20), matDarkOak);
        leg.position.y = (h - 0.04) / 2;
        grp.add(leg);
        const cr = r + 0.16;
        for (const [cx, cz] of [[0, -cr], [0, cr], [-cr, 0], [cr, 0]]) {
          this.addBox(grp, 0.34, 0.44, 0.34, cx, 0.22, cz, matDarkOak);
        }
        break;
      }
      case "kitchen": {
        this.addBox(grp, w, h - 0.04, d, 0, (h - 0.04) / 2, 0, matMain);
        this.addBox(grp, w + 0.02, 0.04, d + 0.02, 0, h - 0.02, 0, matWhite);
        // 인덕션(좌) & 언더싱크볼(우)
        this.addBox(grp, Math.min(0.7, w * 0.23), 0.02, d * 0.68, -w * 0.2, h + 0.005, 0, matDark);
        this.addBox(grp, Math.min(0.75, w * 0.24), 0.02, d * 0.68, w * 0.2, h + 0.005, 0, matDark);
        break;
      }
      case "island": {
        this.addBox(grp, w, h - 0.05, d, 0, (h - 0.05) / 2, 0, matMain);
        this.addBox(grp, w + 0.04, 0.05, d + 0.04, 0, h - 0.025, 0, matWhite);
        break;
      }
      case "bed": {
        this.addBox(grp, w, h * 0.5, d, 0, h * 0.25, 0, matMain);
        this.addBox(grp, w - 0.08, h * 0.44, d - 0.08, 0, h * 0.7, 0, matIvory);
        const pz = -fz * (d / 2 - 0.26);
        this.addBox(grp, Math.min(0.54, w * 0.34), 0.11, 0.3, -w * 0.22, h + 0.02, pz, matWhite);
        this.addBox(grp, Math.min(0.54, w * 0.34), 0.11, 0.3, w * 0.22, h + 0.02, pz, matWhite);
        break;
      }
      case "desk": {
        this.addBox(grp, w, 0.04, d, 0, h - 0.02, 0, matMain);
        this.addBox(grp, 0.05, h - 0.04, d - 0.06, -w / 2 + 0.06, (h - 0.04) / 2, 0, matDark);
        this.addBox(grp, 0.05, h - 0.04, d - 0.06, w / 2 - 0.06, (h - 0.04) / 2, 0, matDark);
        break;
      }
      case "tv": {
        this.addBox(grp, w, h, Math.max(0.05, d), 0, h / 2, 0, matDark);
        break;
      }
      case "floating_cab": {
        this.addBox(grp, w, h, d, 0, h / 2, 0, matMain);
        this.addBox(grp, w * 0.72, 0.03, d * 0.9, 0, -0.02, 0, matGlow, false, false);
        break;
      }
      case "washer": {
        this.addBox(grp, w, h, d, 0, h / 2, 0, matMain);
        const dr = Math.min(w, h * 0.45) * 0.33;
        const d1 = new THREE.Mesh(new THREE.CylinderGeometry(dr, dr, 0.04, 24), matDark);
        d1.rotation.x = Math.PI / 2;
        d1.position.set(0, h * 0.3, -fz * (d / 2 + 0.01));
        grp.add(d1);
        const d2 = new THREE.Mesh(new THREE.CylinderGeometry(dr, dr, 0.04, 24), matDark);
        d2.rotation.x = Math.PI / 2;
        d2.position.set(0, h * 0.72, -fz * (d / 2 + 0.01));
        grp.add(d2);
        break;
      }
      case "litter": {
        this.addBox(grp, w, h * 0.32, d, 0, h * 0.16, 0, matMain);
        const gr = Math.min(w, d) * 0.46;
        const globe = new THREE.Mesh(new THREE.SphereGeometry(gr, 20, 16), matMain);
        globe.position.set(0, h * 0.62, 0);
        globe.castShadow = true;
        grp.add(globe);
        const hole = new THREE.Mesh(new THREE.CylinderGeometry(gr * 0.56, gr * 0.56, 0.06, 18), matDark);
        hole.rotation.x = Math.PI / 2;
        hole.position.set(0, h * 0.62, -fz * (gr * 0.9));
        grp.add(hole);
        break;
      }
      case "cat_tower": {
        this.addBox(grp, w, 0.04, d, 0, 0.02, 0, matMain);
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, h * 0.88, 14), matDarkOak);
        post.position.set(0, h * 0.46, 0);
        grp.add(post);
        this.addBox(grp, w * 0.85, 0.04, d * 0.85, 0, h * 0.48, 0, matMain);
        this.addBox(grp, w * 0.75, 0.04, d * 0.75, 0, h * 0.92, 0, matMain);
        break;
      }
      case "door_sliding": {
        this.addBox(grp, 0.05, h, d, 0, h / 2, 0, matGlass, false, false);
        this.addBox(grp, 0.08, 0.06, d + 0.08, 0, h, 0, matMain);
        break;
      }
      case "door_swing": {
        const bigLen = d * 0.64;
        const smallLen = d * 0.36;
        const bigLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.04, h, bigLen), matGlass);
        bigLeaf.position.set(0.22, h / 2, -fz * (d / 2 - bigLen * 0.44));
        bigLeaf.rotation.y = fz * 0.6;
        grp.add(bigLeaf);
        const smallLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.04, h, smallLen), matGlass);
        smallLeaf.position.set(0, h / 2, fz * (d / 2 - smallLen / 2));
        grp.add(smallLeaf);
        // 스윙 반경 경고 아크
        const thetaStart = fz === 1 ? -Math.PI / 2 : 0;
        const arcGeo = new THREE.RingGeometry(bigLen - 0.07, bigLen, 24, 1, thetaStart, Math.PI / 2);
        const arcMat = new THREE.MeshBasicMaterial({ color: 0xd97706, transparent: true, opacity: 0.48, side: THREE.DoubleSide });
        const arc = new THREE.Mesh(arcGeo, arcMat);
        arc.rotation.x = -Math.PI / 2;
        arc.position.set(0, 0.025, -fz * (d / 2));
        grp.add(arc);
        break;
      }
      case "wall": {
        this.addBox(grp, w, h, d, 0, h / 2, 0, matMain);
        const capMat = new THREE.MeshStandardMaterial({ color: 0xc9bfb1, roughness: 0.7 });
        this.addBox(grp, w + 0.01, 0.02, d + 0.01, 0, h + 0.01, 0, capMat, false, false);
        break;
      }
      default: {
        this.addBox(grp, w, h, d, 0, h / 2, 0, matMain);
        break;
      }
    }

    grp.position.set(item.x, yBase, item.z * fz);
    grp.rotation.y = THREE.MathUtils.degToRad((item.rotY || 0) * fz);
    return grp;
  }

  rebuildEditableItems() {
    this.disposeGroup(this.editableGroup);
    this.clearSelectionHelper();

    const g = new THREE.Group();
    this.editableGroup = g;
    this.itemMeshMap.clear();

    for (const item of this.items) {
      const grp = this.buildItemMesh(item);
      g.add(grp);
      this.itemMeshMap.set(item.id, grp);
    }

    this.scene.add(g);
    this.updateSelectionHelper();
  }

  clearSelectionHelper() {
    if (this.selectionHelper) {
      this.scene.remove(this.selectionHelper);
      this.selectionHelper.geometry?.dispose();
      this.selectionHelper.material?.dispose();
      this.selectionHelper = null;
    }
  }

  updateSelectionHelper() {
    this.clearSelectionHelper();
    if (!this.options.editMode || !this.selectedId) return;
    const grp = this.itemMeshMap.get(this.selectedId);
    if (!grp) return;
    const helper = new THREE.BoxHelper(grp, 0xd97706);
    this.selectionHelper = helper;
    this.scene.add(helper);
  }

  // ============================================================
  // 3. Pointer Raycast Selection & Drag-to-Move (PC + Mobile)
  // ============================================================
  getPointerNDC(ev) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    return {
      x: ((ev.clientX - rect.left) / rect.width) * 2 - 1,
      y: -((ev.clientY - rect.top) / rect.height) * 2 + 1
    };
  }

  findItemIdFromObject(obj) {
    let cur = obj;
    while (cur) {
      if (cur.userData && cur.userData.itemId) return cur.userData.itemId;
      cur = cur.parent;
    }
    return null;
  }

  handlePointerDown(ev) {
    if (!this.options.editMode || !this.editableGroup) return;
    if (ev.button !== undefined && ev.button !== 0 && ev.pointerType === "mouse") return;

    this.pointerDownClient = { x: ev.clientX, y: ev.clientY };
    const ndc = this.getPointerNDC(ev);
    this.pointer.set(ndc.x, ndc.y);
    this.raycaster.setFromCamera(this.pointer, this.camera);

    const hits = this.raycaster.intersectObjects(this.editableGroup.children, true);
    if (hits.length > 0) {
      const hitId = this.findItemIdFromObject(hits[0].object);
      if (hitId) {
        this.selectItem(hitId);
        const item = this.items.find((x) => x.id === hitId);
        if (item) {
          const planeHit = new THREE.Vector3();
          if (this.raycaster.ray.intersectPlane(this.dragPlane, planeHit)) {
            const fz = this.options.flippedV ? -1 : 1;
            this.draggingItemId = hitId;
            this.dragStartPos = { x: item.x, z: item.z };
            this.dragOffset.set(item.x - planeHit.x, 0, item.z * fz - planeHit.z);
            this.didMoveDrag = false;
            this.controls.enabled = false;
            this.renderer.domElement.style.cursor = "move";
          }
        }
        return;
      }
    }
  }

  handlePointerMove(ev) {
    if (!this.draggingItemId || !this.options.editMode) return;
    const ndc = this.getPointerNDC(ev);
    this.pointer.set(ndc.x, ndc.y);
    this.raycaster.setFromCamera(this.pointer, this.camera);

    const planeHit = new THREE.Vector3();
    if (!this.raycaster.ray.intersectPlane(this.dragPlane, planeHit)) return;

    const item = this.items.find((x) => x.id === this.draggingItemId);
    const grp = this.itemMeshMap.get(this.draggingItemId);
    if (!item || !grp) return;

    const fz = this.options.flippedV ? -1 : 1;
    const nextX = snap(Math.max(-6.2, Math.min(6.4, planeHit.x + this.dragOffset.x)), 0.05);
    const nextWorldZ = planeHit.z + this.dragOffset.z;
    const nextZ = snap(Math.max(-5.8, Math.min(5.8, nextWorldZ * fz)), 0.05);

    if (nextX !== item.x || nextZ !== item.z) {
      item.x = nextX;
      item.z = nextZ;
      grp.position.x = nextX;
      grp.position.z = nextZ * fz;
      this.didMoveDrag = true;
      if (this.selectionHelper) this.selectionHelper.update();
    }
  }

  handlePointerUp(ev) {
    if (this.draggingItemId) {
      const moved = this.didMoveDrag;
      this.draggingItemId = null;
      this.didMoveDrag = false;
      this.controls.enabled = true;
      this.renderer.domElement.style.cursor = this.options.editMode ? "pointer" : "grab";
      if (moved) {
        this.emitChange(true);
      }
      return;
    }

    // Short tap on empty floor in edit mode clears selection
    if (this.options.editMode && ev.target === this.renderer.domElement) {
      const dist = Math.hypot(ev.clientX - this.pointerDownClient.x, ev.clientY - this.pointerDownClient.y);
      if (dist < 6) {
        const ndc = this.getPointerNDC(ev);
        this.pointer.set(ndc.x, ndc.y);
        this.raycaster.setFromCamera(this.pointer, this.camera);
        const hits = this.raycaster.intersectObjects(this.editableGroup.children, true);
        if (hits.length === 0 && this.selectedId) {
          this.selectItem(null);
        }
      }
    }
  }

  selectItem(id) {
    this.selectedId = id;
    this.updateSelectionHelper();
    if (this.callbacks.onSelect) {
      const item = this.items.find((x) => x.id === id) || null;
      this.callbacks.onSelect(item ? { ...item } : null);
    }
  }

  emitChange(pushUndo = true) {
    if (this.callbacks.onChange) {
      this.callbacks.onChange(JSON.parse(JSON.stringify(this.items)), pushUndo);
    }
    if (this.callbacks.onSelect && this.selectedId) {
      const item = this.items.find((x) => x.id === this.selectedId) || null;
      this.callbacks.onSelect(item ? { ...item } : null);
    }
  }

  // Public Editor Actions
  setItems(nextItems, keepSelection = true) {
    this.items = JSON.parse(JSON.stringify(Array.isArray(nextItems) ? nextItems : []));
    if (!keepSelection || !this.items.find((x) => x.id === this.selectedId)) {
      this.selectedId = null;
    }
    if (this.mounted) {
      this.rebuildEditableItems();
      if (this.callbacks.onSelect) {
        const cur = this.items.find((x) => x.id === this.selectedId) || null;
        this.callbacks.onSelect(cur ? { ...cur } : null);
      }
    }
  }

  getItems() {
    return JSON.parse(JSON.stringify(this.items));
  }

  addItem(templateKey) {
    const tpl = ITEM_TEMPLATES[templateKey] || ITEM_TEMPLATES.wall;
    const fz = this.options.flippedV ? -1 : 1;
    // Spawn near current camera look target inside unit bounds
    const tx = this.controls ? this.controls.target.x : -0.5;
    const tz = this.controls ? this.controls.target.z * fz : 0;
    const item = {
      id: `it-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      ...tpl,
      x: snap(Math.max(-4.5, Math.min(4.5, tx)), 0.05),
      z: snap(Math.max(-4.0, Math.min(4.0, tz)), 0.05)
    };
    this.items.push(item);
    this.selectedId = item.id;
    this.rebuildEditableItems();
    this.emitChange(true);
    return item;
  }

  updateSelected(patch, pushUndo = true) {
    if (!this.selectedId) return;
    const item = this.items.find((x) => x.id === this.selectedId);
    if (!item) return;
    Object.assign(item, patch);
    this.rebuildEditableItems();
    this.emitChange(pushUndo);
  }

  nudgeSelected(screenDx, screenDz) {
    if (!this.selectedId) return;
    const item = this.items.find((x) => x.id === this.selectedId);
    if (!item) return;
    const fz = this.options.flippedV ? -1 : 1;
    item.x = snap(item.x + screenDx, 0.05);
    item.z = snap(item.z + screenDz * fz, 0.05);
    this.rebuildEditableItems();
    this.emitChange(true);
  }

  rotateSelected(deltaDeg) {
    if (!this.selectedId) return;
    const item = this.items.find((x) => x.id === this.selectedId);
    if (!item) return;
    item.rotY = ((item.rotY || 0) + deltaDeg + 360) % 360;
    this.rebuildEditableItems();
    this.emitChange(true);
  }

  duplicateSelected() {
    if (!this.selectedId) return;
    const item = this.items.find((x) => x.id === this.selectedId);
    if (!item) return;
    const copy = {
      ...JSON.parse(JSON.stringify(item)),
      id: `it-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      label: `${item.label} (복사)`,
      x: snap(item.x + 0.35, 0.05),
      z: snap(item.z + 0.35, 0.05)
    };
    this.items.push(copy);
    this.selectedId = copy.id;
    this.rebuildEditableItems();
    this.emitChange(true);
  }

  deleteSelected() {
    if (!this.selectedId) return;
    this.items = this.items.filter((x) => x.id !== this.selectedId);
    this.selectedId = null;
    this.rebuildEditableItems();
    this.emitChange(true);
  }

  // Labels & Camera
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
    const prevWall = this.options.wallMode;
    const prevEdit = this.options.editMode;
    Object.assign(this.options, partial);

    if (!this.mounted) return;
    if (prevFlip !== this.options.flippedV || prevWall !== this.options.wallMode) {
      this.rebuildShell();
      this.rebuildEditableItems();
    }
    if (prevFlip !== this.options.flippedV) {
      this.setPreset(this.options.activePreset || "overview");
    }
    if (prevEdit !== this.options.editMode) {
      if (!this.options.editMode) this.selectItem(null);
      else this.updateSelectionHelper();
      this.renderer.domElement.style.cursor = this.options.editMode ? "pointer" : "grab";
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
  mount: (container, labelLayer, callbacks) => instance.mount(container, labelLayer, callbacks),
  resize: () => instance.resize(),
  setPreset: (k) => instance.setPreset(k),
  setOptions: (opts) => instance.setOptions(opts),
  getOptions: () => ({ ...instance.options }),
  setItems: (items, keepSel) => instance.setItems(items, keepSel),
  getItems: () => instance.getItems(),
  selectItem: (id) => instance.selectItem(id),
  addItem: (tpl) => instance.addItem(tpl),
  updateSelected: (patch, pushUndo) => instance.updateSelected(patch, pushUndo),
  nudgeSelected: (dx, dz) => instance.nudgeSelected(dx, dz),
  rotateSelected: (deg) => instance.rotateSelected(deg),
  duplicateSelected: () => instance.duplicateSelected(),
  deleteSelected: () => instance.deleteSelected(),
  setCameraRaw: (pos, target, fov) => instance.setCameraRaw(pos, target, fov),
  createDefaultItems,
  ITEM_TEMPLATES
};
