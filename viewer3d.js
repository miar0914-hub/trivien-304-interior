import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

/**
 * 창원 트리비앙 221동 304호 — 설계도급 인터랙티브 3D CAD 스튜디오
 * 기준 좌표계: 원본 정밀 감사 도면 923×676px (1m = 40px, 약 13,380 × 10,140mm)
 * 지원 기능:
 * - 클릭 선택 · 바닥 드래그 이동(1cm/5cm/10cm/자유 스냅) · 정밀 좌표(X/Z/Y) · 치수(가로W/두께D/높이H cm) · 회전(0~359°)
 * - 자유 색상(HEX 컬러피커 + 12종 인테리어 팔레트) · 재질 마감(무광/반광/유광/반투명 유리)
 * - 2점 거리 실측 자(Measure Tool) · 2D 원본 도면 바닥 투영(Blueprint Underlay) · 잠금/숨김/복제/삭제
 */

const SCALE = 40; // 40px = 1m
const ORIGIN_X = 405;
const ORIGIN_Y = 385;
const WALL_THICK = 0.12;

const COLOR_PRESETS = [
  { key: "white", hex: "#FFFFFF", label: "화이트" },
  { key: "ivory", hex: "#F4EFE7", label: "크림아이보리" },
  { key: "stone", hex: "#E6DFD3", label: "웜스톤" },
  { key: "beige", hex: "#D5C7B6", label: "웜베이지" },
  { key: "oak", hex: "#C29B70", label: "내추럴오크" },
  { key: "darkoak", hex: "#7A593D", label: "월넛우드" },
  { key: "appliance", hex: "#E6E4E0", label: "가전아이보리" },
  { key: "gray", hex: "#8D8A84", label: "웜그레이" },
  { key: "charcoal", hex: "#55534E", label: "차콜" },
  { key: "dark", hex: "#262523", label: "매트블랙" },
  { key: "sage", hex: "#8FA395", label: "세이지그린" },
  { key: "champagne", hex: "#C5A87E", label: "샴페인골드" }
];

const COLOR_MAP = Object.fromEntries(COLOR_PRESETS.map((c) => [c.key, c.hex]));

function resolveColorHex(val) {
  if (!val) return "#C29B70";
  if (typeof val === "string" && val.startsWith("#")) return val;
  return COLOR_MAP[val] || "#C29B70";
}

const ROOM_WALL_LINES_X = [187, 207, 255, 378, 387, 428, 450, 502, 526, 618];
const ROOM_WALL_LINES_Y = [179, 237, 272, 295, 307, 370, 448, 486, 503, 592];

// 창원시 성산구 반림동 트리비앙 221동 (위도 35.234°N, 경도 128.672°E, KST UTC+9) 실제 천문 태양 고도/방위 계산
function computeChangwonSun(hourKST = 13.5, season = "spring") {
  const latRad = THREE.MathUtils.degToRad(35.234);
  const declDeg = season === "summer" ? 23.44 : season === "winter" ? -23.44 : 0;
  const declRad = THREE.MathUtils.degToRad(declDeg);
  // 창원 경도 128.672°E vs 한국표준시 기준경도 135°E → 약 -25분 시차 (태양 남중 시각 ≈ 12:25 KST)
  const solarHour = hourKST + (128.672 - 135) / 15;
  const H = THREE.MathUtils.degToRad((solarHour - 12) * 15);

  const sinAlt = Math.sin(latRad) * Math.sin(declRad) + Math.cos(latRad) * Math.cos(declRad) * Math.cos(H);
  const altRad = Math.asin(Math.max(-1, Math.min(1, sinAlt)));
  const altDeg = THREE.MathUtils.radToDeg(altRad);

  const cosAlt = Math.max(0.0001, Math.cos(altRad));
  const cosAz = (Math.sin(declRad) - Math.sin(latRad) * sinAlt) / (Math.cos(latRad) * cosAlt);
  let azDeg = THREE.MathUtils.radToDeg(Math.acos(Math.max(-1, Math.min(1, cosAz))));
  if (Math.sin(H) > 0) azDeg = 360 - azDeg; // 오후(서쪽)

  return { altDeg, azDeg, altRad };
}

function compassLabelKR(deg) {
  const dirs = ["북", "북동", "동", "남동", "남", "남서", "서", "북서"];
  const idx = Math.round((((deg % 360) + 360) % 360) / 45) % 8;
  return dirs[idx];
}

const LIGHTING_PRESETS = {
  day: { bg: "#F3EFE8", sunPos: [-7, 13, 8], sunColor: 0xfff7ea, sunInt: 1.15, hemiInt: 0.88, fillInt: 0.42, exposure: 1.06, moodOn: false },
  morning: { bg: "#F6EFE6", sunPos: [11, 7.5, -6], sunColor: 0xffdfb8, sunInt: 1.25, hemiInt: 0.72, fillInt: 0.3, exposure: 1.02, moodOn: false },
  sunset: { bg: "#ECE2D6", sunPos: [-13, 5.2, 5], sunColor: 0xffb36b, sunInt: 1.35, hemiInt: 0.56, fillInt: 0.25, exposure: 0.98, moodOn: true },
  night: { bg: "#1E1C1A", sunPos: [-4, 10, 6], sunColor: 0x7b93b8, sunInt: 0.22, hemiInt: 0.26, fillInt: 0.14, exposure: 0.96, moodOn: true }
};

const FP_SPOTS = {
  entry: { label: "🚪 현관 입구", from: [562, 336], to: [430, 342] },
  living: { label: "🛋️ 거실 진입", from: [418, 348], to: [220, 385] },
  sofa: { label: "📺 소파→TV", from: [308, 336], to: [315, 442] },
  kitchen: { label: "🍳 주방·다이닝", from: [425, 415], to: [595, 432] },
  master: { label: "🛏️ 안방", from: [368, 474], to: [270, 535] },
  bath: { label: "🛁 공용욕실", from: [446, 286], to: [518, 255] }
};

const CAMERA_PRESETS = {
  overview: { label: "전체 조감도", pos: [0.4, 13.8, 11.8], target: [0.1, 0.2, 0.35], keepCameraSide: true },
  top: { label: "탑뷰 (2D설계)", pos: [0.1, 16.4, 0.25], target: [0.1, 0.0, 0.05], keepCameraSide: true },
  living: { label: "거실", pos: [-4.6, 4.3, 4.4], target: [-2.1, 0.65, -0.3] },
  kitchen: { label: "주방·다이닝", pos: [1.5, 4.8, 5.0], target: [3.0, 0.55, 1.1] },
  entry: { label: "전실·복도", pos: [6.6, 5.4, -5.0], target: [3.1, 0.5, -1.1] },
  bath: { label: "공용욕실", pos: [2.6, 4.2, -4.8], target: [1.75, 0.5, -2.75] },
  balcony: { label: "발코니 캣존", pos: [-7.2, 4.2, 4.8], target: [-4.3, 0.55, 3.2] }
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

const STRUCTURAL_LABELS = [
  { id: "st-col1", text: "🏛️ 기둥 ① (고정)", px: 241, py: 302, y: 1.6 },
  { id: "st-col2", text: "🏛️ 기둥 ② (고정)", px: 363, py: 302, y: 1.6 },
  { id: "st-wing", text: "🧱 내력벽 (고정)", px: 202, py: 448, y: 1.5 },
  { id: "st-mainwall", text: "🧱 안방 내력벽 (고정)", px: 320, py: 448, y: 1.5 }
];

const ITEM_TEMPLATES = {
  // 건축 · 벽 · 문
  wall: { label: "일반 가벽", cat: "arch", kind: "wall", w: 1.6, d: 0.12, h: 2.2, y: 0, rotY: 0, color: "#E6DFD3", finish: "matte" },
  glass_wall: { label: "유리 파티션", cat: "arch", kind: "wall", w: 1.2, d: 0.06, h: 2.1, y: 0, rotY: 0, color: "#D9E8F2", finish: "glass" },
  door_room: { label: "여닫이 방문", cat: "arch", kind: "door_room", w: 0.85, d: 0.08, h: 2.05, y: 0, rotY: 0, color: "#F4EFE7", finish: "satin" },
  door_sliding: { label: "원슬라이딩 중문", cat: "arch", kind: "door_sliding", w: 0.1, d: 1.46, h: 2.08, y: 0, rotY: 0, color: "#C5A87E", finish: "satin" },
  door_swing: { label: "양개형 중문", cat: "arch", kind: "door_swing", w: 0.1, d: 1.46, h: 2.08, y: 0, rotY: 0, color: "#C5A87E", finish: "satin" },
  pillar: { label: "기둥", cat: "arch", kind: "wall", w: 0.4, d: 0.4, h: 2.3, y: 0, rotY: 0, color: "#E6DFD3", finish: "matte" },
  // 수납 · 주방
  wall_cab: { label: "붙박이·수납장", cat: "storage", kind: "box", w: 1.2, d: 0.55, h: 2.0, y: 0, rotY: 0, color: "#F4EFE7", finish: "matte" },
  upper_cab: { label: "벽부착 상부장", cat: "storage", kind: "box", w: 1.4, d: 0.35, h: 0.7, y: 1.45, rotY: 0, color: "#FFFFFF", finish: "matte" },
  kitchen: { label: "일자 싱크대", cat: "storage", kind: "kitchen", w: 2.4, d: 0.62, h: 0.88, y: 0, rotY: 0, color: "#C29B70", finish: "satin" },
  island: { label: "아일랜드 식탁", cat: "storage", kind: "island", w: 1.6, d: 0.75, h: 0.88, y: 0, rotY: 0, color: "#C29B70", finish: "satin" },
  appliance: { label: "냉장고·가전", cat: "storage", kind: "appliance", w: 0.92, d: 0.75, h: 1.9, y: 0, rotY: 0, color: "#E6E4E0", finish: "satin" },
  // 가구 · 펫존
  sofa: { label: "소파", cat: "furniture", kind: "sofa", w: 2.4, d: 0.88, h: 0.84, y: 0, rotY: 0, color: "#8D8A84", finish: "matte" },
  tv: { label: "벽걸이 TV", cat: "furniture", kind: "tv", w: 1.5, d: 0.08, h: 0.85, y: 0.5, rotY: 0, color: "#262523", finish: "gloss" },
  dining_round: { label: "원형 식탁", cat: "furniture", kind: "dining_round", w: 1.1, d: 1.1, h: 0.75, y: 0, rotY: 0, color: "#C29B70", finish: "satin" },
  dining_rect: { label: "사각 식탁", cat: "furniture", kind: "dining_rect", w: 1.6, d: 0.85, h: 0.75, y: 0, rotY: 0, color: "#C29B70", finish: "satin" },
  bed: { label: "침대", cat: "furniture", kind: "bed", w: 1.6, d: 2.0, h: 0.56, y: 0, rotY: 0, color: "#C29B70", finish: "matte" },
  desk: { label: "책상", cat: "furniture", kind: "desk", w: 1.4, d: 0.7, h: 0.74, y: 0, rotY: 0, color: "#C29B70", finish: "satin" },
  cat_tower: { label: "캣타워", cat: "furniture", kind: "cat_tower", w: 0.6, d: 0.6, h: 1.65, y: 0, rotY: 0, color: "#C29B70", finish: "matte" },
  litter: { label: "자동 화장실", cat: "furniture", kind: "litter", w: 0.56, d: 0.68, h: 0.75, y: 0, rotY: 0, color: "#FFFFFF", finish: "gloss" }
};

function pxToX(px) {
  return Number(((px - ORIGIN_X) / SCALE).toFixed(2));
}
function pyToZ(py) {
  return Number(((py - ORIGIN_Y) / SCALE).toFixed(2));
}
function snapVal(v, step = 0.05) {
  if (!step || step <= 0) return Number(v.toFixed(3));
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
      color: "#F4EFE7",
      finish: "matte"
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
      color: "#C29B70",
      finish: "satin"
    },
    {
      id: "it-mid-door",
      label: middleDoor === "swing" ? "비대칭 양개형 중문" : "패브릭 원슬라이딩 중문",
      kind: middleDoor === "swing" ? "door_swing" : "door_sliding",
      x: pxToX(527),
      z: pyToZ(338.5),
      w: 0.1,
      d: 1.46,
      h: 2.08,
      y: 0,
      rotY: 0,
      color: "#C5A87E",
      finish: "satin"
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
      color: "#F4EFE7",
      finish: "matte"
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
      color: "#C29B70",
      finish: "satin"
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
      color: "#E6DFD3",
      finish: "matte"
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
      color: "#E6DFD3",
      finish: "matte"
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
      color: "#C29B70",
      finish: "satin"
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
      color: "#E6E4E0",
      finish: "satin"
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
      color: "#C29B70",
      finish: "satin"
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
      color: "#F4EFE7",
      finish: "matte"
    },
    // 공용욕실 파티션 & 벤치 (유리 vs 조적 직접 비교 편집 가능!)
    {
      id: "it-bath-part",
      label: "공용욕실 하프파티션",
      kind: "wall",
      x: pxToX(492),
      z: pyToZ(263),
      w: 0.1,
      d: 1.15,
      h: 1.15,
      y: 0,
      rotY: 0,
      color: "#E6DFD3",
      finish: "matte"
    },
    {
      id: "it-bath-bench",
      label: "공용욕실 샤워 벤치",
      kind: "box",
      x: pxToX(512.5),
      z: pyToZ(264),
      w: 0.52,
      d: 1.1,
      h: 0.43,
      y: 0,
      rotY: 0,
      color: "#E6DFD3",
      finish: "matte"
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
      color: "#C29B70",
      finish: "matte"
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
      color: "#F4EFE7",
      finish: "matte"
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
      color: "#E6E4E0",
      finish: "satin"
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
      color: "#FFFFFF",
      finish: "gloss"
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
        color: "#262523",
        finish: "gloss"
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
        color: "#F4EFE7",
        finish: "matte"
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
        color: "#8D8A84",
        finish: "matte"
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
        color: "#262523",
        finish: "gloss"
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
        color: "#F4EFE7",
        finish: "matte"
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
        color: "#8D8A84",
        finish: "matte"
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
    this.perspCamera = null;
    this.orthoCamera = null;
    this.controls = null;
    this.shellGroup = null;
    this.editableGroup = null;
    this.blueprintMesh = null;
    this.blueprintTex = null;
    this.selectionHelper = null;
    this.clearanceGroup = null;
    this.measureGroup = null;
    this.flowGroup = null;
    this.moodLightsGroup = null;
    this.studioGroundGroup = null;
    this.exteriorGroup = null;
    this.sunVisualGroup = null;
    this.sunOrbMesh = null;
    this.sunArcLine = null;
    this.skyDomeMat = null;
    this.wallColliders = []; // 고정 건축 벽체 AABB 충돌 박스 목록
    this.doorControllers = []; // 개폐 애니메이션 + 문 간섭 체크용 여닫이 문 목록
    this.slidingDoorControllers = []; // 3연동 슬라이드 중문 부드러운 개폐 애니메이션 목록
    this.doorInterferences = []; // 실시간 문 간섭 감지 결과
    this.doorWarnEls = [];
    this.hemiLight = null;
    this.sunLight = null;
    this.fillLight = null;
    this.rafId = null;
    this.mounted = false;

    // Camera transition
    this.animatingCamera = false;
    this.camFromPos = new THREE.Vector3();
    this.camToPos = new THREE.Vector3();
    this.camFromTarget = new THREE.Vector3();
    this.camToTarget = new THREE.Vector3();
    this.camStartTime = 0;
    this.camDuration = 520;

    // CAD Options
    this.options = {
      wallMode: "cutaway", // cutaway | full | low
      flippedV: true,
      showLabels: true,
      showStructural: true, // 내력벽·거실 기둥 강조 표시
      editMode: false,
      measureMode: false,
      fpMode: false, // 1인칭 사람 눈높이 워크스루 모드
      fpEyeHeight: 1.61, // 사이즈코리아 평균 남성(키 173cm → 눈높이 161cm) 기본값
      dropCeilingOn: true, // 시스템에어컨 3대 + 단내림(212cm) 기본 ON (거실·안방·침실2)
      showCeilingFan: true, // 거실 우물천장 48인치 슬림 실링팬 ON/OFF 비교!
      ortho2D: false, // 진짜 CAD 2D 직교 평면 투영
      lighting: "day", // day | morning | sunset | night
      sunHour: 14.5, // 창원 221동 실시간 태양 시각 (KST 6.0 ~ 21.0)
      sunSeason: "spring", // spring(봄·가을) | summer(여름 하지) | winter(겨울 동지)
      livingBearing: 215, // 221동 거실 창 기준 향 (215° 남서향 기본 / 180 남 / 135 남동 / 90 동 / 270 서)
      showExterior: true, // 221동 3층 실제 바깥전망 (조경수·중앙공원·인접동·창원 산 능선·하늘·태양)
      collisionOn: true, // 벽·가구 침범 방지 (반 이상 밀면 옆방 통과)
      doorsOpen: true, // 전체 문 열림/닫힘 상태
      showFlowCheck: false, // 문 회전반경 간섭 + 생활 동선 체크 오버레이
      snapStep: 0.05, // 0.01 | 0.05 | 0.10 | 0
      blueprintOpacity: 0, // 0 | 0.55 | 0.92
      activePreset: "overview"
    };
    this.prevWallModeBeforeFP = "cutaway";
    this.prevOrbitPos = new THREE.Vector3();
    this.prevOrbitTarget = new THREE.Vector3();
    this.ceilingGroup = null;
    this.ceilingFanRotor = null;
    this.acOverviewGroup = null;

    // 1st-person walkthrough state
    this.fpPos = new THREE.Vector3(0.3, 1.65, 0.2);
    this.fpYaw = Math.PI / 2;
    this.fpPitch = -0.05;
    this.fpLooking = false;
    this.fpLastPtr = { x: 0, y: 0 };
    this.fpMove = { forward: false, back: false, left: false, right: false, sprint: false };
    this.fpPointerLocked = false;
    this.lastFrameTime = performance.now();
    this.items = createDefaultItems("A", "sliding");
    this.selectedId = null;
    this.itemMeshMap = new Map();

    // Drag & Measure state
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.draggingItemId = null;
    this.dragOffset = new THREE.Vector3();
    this.didMoveDrag = false;
    this.pointerDownClient = { x: 0, y: 0 };
    this.rightDownClient = { x: 0, y: 0 };

    // 2-Point Ruler State (in world XZ)
    this.measurePtA = null;
    this.measurePtB = null;
    this.measureBadgeEl = null;
    this.selBadgeEl = null;
    this.clearanceBadgeEls = [];
    this.clearanceData = [];
    this.fpRadarEl = null;
    this.fpRadarDot = null;
    this.fpRadarCone = null;

    this.callbacks = { onSelect: null, onChange: null, onMeasure: null, onContextMenu: null, onFlowStatus: null, onDoorToggle: null, onFPLockChange: null, onSunUpdate: null };
    this.labelEls = [];
    this.structLabelEls = [];

    this._onResize = this.resize.bind(this);
    this._onPointerDown = this.handlePointerDown.bind(this);
    this._onPointerMove = this.handlePointerMove.bind(this);
    this._onPointerUp = this.handlePointerUp.bind(this);
    this._onContextMenu = this.handleContextMenu.bind(this);
    this._onPointerLockChange = this.handlePointerLockChange.bind(this);
  }

  mount(containerEl, labelLayerEl, callbacks = {}) {
    if (callbacks.onSelect) this.callbacks.onSelect = callbacks.onSelect;
    if (callbacks.onChange) this.callbacks.onChange = callbacks.onChange;
    if (callbacks.onMeasure) this.callbacks.onMeasure = callbacks.onMeasure;
    if (callbacks.onContextMenu) this.callbacks.onContextMenu = callbacks.onContextMenu;
    if (callbacks.onFlowStatus) this.callbacks.onFlowStatus = callbacks.onFlowStatus;
    if (callbacks.onDoorToggle) this.callbacks.onDoorToggle = callbacks.onDoorToggle;
    if (callbacks.onFPLockChange) this.callbacks.onFPLockChange = callbacks.onFPLockChange;
    if (callbacks.onSunUpdate) this.callbacks.onSunUpdate = callbacks.onSunUpdate;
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

    this.perspCamera = new THREE.PerspectiveCamera(42, w / h, 0.1, 280);
    this.perspCamera.position.set(...CAMERA_PRESETS.overview.pos);

    const aspect = w / h;
    const frustum = 7.4;
    this.orthoCamera = new THREE.OrthographicCamera(-frustum * aspect, frustum * aspect, frustum, -frustum, 0.1, 60);
    this.orthoCamera.position.set(0.1, 18, 0.01);
    this.orthoCamera.lookAt(0.1, 0, 0);

    this.camera = this.perspCamera;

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
    this.controls.minDistance = 2.0;
    this.controls.maxDistance = 26;
    this.controls.maxPolarAngle = Math.PI / 2.05;
    const fz = this.options.flippedV ? -1 : 1;
    this.controls.target.set(CAMERA_PRESETS.overview.target[0], CAMERA_PRESETS.overview.target[1], CAMERA_PRESETS.overview.target[2] * fz);
    this.controls.update();

    this.controls.addEventListener("start", () => {
      this.animatingCamera = false;
    });

    const dom = this.renderer.domElement;
    dom.addEventListener("pointerdown", this._onPointerDown);
    dom.addEventListener("contextmenu", this._onContextMenu);
    window.addEventListener("pointermove", this._onPointerMove);
    window.addEventListener("pointerup", this._onPointerUp);
    window.addEventListener("pointercancel", this._onPointerUp);
    document.addEventListener("pointerlockchange", this._onPointerLockChange);

    this.setupLights();
    this.setupGround();
    this.setupBlueprintUnderlay();
    this.rebuildExterior();
    this.rebuildShell();
    this.rebuildEditableItems();
    this.buildLabels();
    this.applySolarState();

    window.addEventListener("resize", this._onResize);
    this.mounted = true;
    this.startLoop();
  }

  setupLights() {
    this.hemiLight = new THREE.HemisphereLight(0xfffaf2, 0xd8cec2, 0.88);
    this.scene.add(this.hemiLight);

    const sun = new THREE.DirectionalLight(0xfff7ea, 1.15);
    sun.position.set(-7, 13, 8);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 2048;
    sun.shadow.mapSize.height = 2048;
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 65;
    const d = 12;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.bias = -0.0005;
    this.sunLight = sun;
    this.scene.add(sun);

    this.fillLight = new THREE.DirectionalLight(0xeef4ff, 0.42);
    this.fillLight.position.set(9, 8, -7);
    this.scene.add(this.fillLight);
  }

  // 나침반 방위각(북0°·동90°·남180°·서270°) → 304호 3D 월드 단위벡터 변환
  compassToWorldDir(azDeg) {
    const fz = this.options.flippedV ? -1 : 1;
    const delta = THREE.MathUtils.degToRad(azDeg - (this.options.livingBearing || 215));
    return {
      x: -Math.cos(delta),
      z: Math.sin(delta) * fz
    };
  }

  // 창원 트리비앙 221동 실시간 태양 위치·채광·하늘색·태양 궤적 아크 업데이트!
  applySolarState() {
    if (!this.scene || !this.sunLight) return;
    const hour = Number(this.options.sunHour ?? 14.5);
    const season = this.options.sunSeason || "spring";
    const { altDeg, azDeg, altRad } = computeChangwonSun(hour, season);
    const dir = this.compassToWorldDir(azDeg);

    const isNight = altDeg <= 0.5;
    const isGolden = !isNight && altDeg < 18;
    const sunDist = 26;
    const horiz = Math.cos(Math.max(0.06, altRad)) * sunDist;
    const sx = dir.x * horiz;
    const sy = Math.max(2.2, Math.sin(Math.max(0.06, altRad)) * sunDist);
    const sz = dir.z * horiz;

    let skyHex = "#BFDDF7";
    let sunHex = 0xfff7e8;
    let sunInt = 1.25;
    let hemiInt = 0.85;
    let fillInt = 0.4;
    let exposure = 1.06;

    if (isNight) {
      skyHex = "#151D30";
      sunHex = 0x6f8bb8;
      sunInt = 0.18;
      hemiInt = 0.24;
      fillInt = 0.12;
      exposure = 0.96;
    } else if (isGolden) {
      const t = Math.max(0, Math.min(1, altDeg / 18));
      skyHex = t < 0.45 ? "#E9A984" : "#E8C9A6";
      sunHex = t < 0.45 ? 0xff9b54 : 0xffbe7b;
      sunInt = 0.72 + t * 0.58;
      hemiInt = 0.46 + t * 0.34;
      fillInt = 0.22 + t * 0.15;
      exposure = 1.0 + t * 0.05;
    } else {
      const t = Math.min(1, (altDeg - 18) / 45);
      skyHex = this.options.showExterior && !this.options.ortho2D ? (t > 0.5 ? "#A9D3F5" : "#C5DFF6") : "#F3EFE8";
      sunHex = 0xfff8eb;
      sunInt = 1.15 + t * 0.22;
      hemiInt = 0.82 + t * 0.12;
      fillInt = 0.38;
      exposure = 1.06;
    }

    const useSkyBg = this.options.showExterior && !this.options.ortho2D;
    this.scene.background = new THREE.Color(useSkyBg ? skyHex : isNight ? "#1E1C1A" : isGolden ? "#ECE2D6" : "#F3EFE8");
    if (this.scene.fog) {
      this.scene.fog.color.set(useSkyBg ? skyHex : "#F3EFE8");
    }

    this.sunLight.position.set(sx, sy, sz);
    this.sunLight.color.setHex(sunHex);
    this.sunLight.intensity = sunInt;
    if (this.hemiLight) {
      this.hemiLight.color.set(isNight ? 0x6882b0 : isGolden ? 0xffe2be : 0xfffaf2);
      this.hemiLight.intensity = hemiInt;
    }
    if (this.fillLight) this.fillLight.intensity = fillInt;
    if (this.renderer) this.renderer.toneMappingExposure = exposure;
    this.rebuildMoodLights(isNight || (isGolden && altDeg < 10));

    // 하늘 위 실제 3D 태양 구슬 & 하루 태양 궤적 아크 업데이트
    this.updateSunVisual(sx, sy, sz, altDeg, sunHex, isNight);

    if (this.callbacks.onSunUpdate) {
      const hh = Math.floor(hour);
      const mm = Math.round((hour - hh) * 60);
      this.callbacks.onSunUpdate({
        hour,
        timeLabel: `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`,
        season,
        altDeg: Math.round(altDeg),
        azDeg: Math.round(azDeg),
        compassKR: compassLabelKR(azDeg),
        livingBearing: this.options.livingBearing,
        isNight,
        isGolden
      });
    }
  }

  updateSunVisual(sx, sy, sz, altDeg, sunHex, isNight) {
    this.disposeGroup(this.sunVisualGroup);
    if (!this.scene || this.options.ortho2D) return;
    const g = new THREE.Group();
    this.sunVisualGroup = g;

    // 1) 하늘 위 빛나는 태양 구슬 (멀리 배치해 1인칭 창밖에서도 실제 해가 보임!)
    if (!isNight) {
      const scaleFar = 3.2;
      const orb = new THREE.Mesh(
        new THREE.SphereGeometry(2.6, 20, 16),
        new THREE.MeshBasicMaterial({ color: sunHex })
      );
      orb.position.set(sx * scaleFar, Math.max(3, sy * scaleFar), sz * scaleFar);
      g.add(orb);

      const halo = new THREE.Mesh(
        new THREE.SphereGeometry(4.4, 18, 14),
        new THREE.MeshBasicMaterial({ color: sunHex, transparent: true, opacity: 0.24 })
      );
      halo.position.copy(orb.position);
      g.add(halo);
    }

    // 2) 조감도에서 한눈에 보이는 오늘의 태양 궤적 아크 + 현재 해 마커 (1인칭에서는 시야 방해 없게 숨김)
    if (!this.options.fpMode) {
      const arcPts = [];
      const arcR = 11.2;
      for (let h = 5.5; h <= 19.5; h += 0.35) {
        const s = computeChangwonSun(h, this.options.sunSeason || "spring");
        if (s.altDeg <= 0) continue;
        const d = this.compassToWorldDir(s.azDeg);
        const hr = Math.cos(s.altRad) * arcR;
        arcPts.push(new THREE.Vector3(d.x * hr, Math.sin(s.altRad) * arcR, d.z * hr));
      }
      if (arcPts.length >= 2) {
        const arcCurve = new THREE.CatmullRomCurve3(arcPts);
        const arcTube = new THREE.Mesh(
          new THREE.TubeGeometry(arcCurve, 40, 0.055, 6, false),
          new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.72 })
        );
        g.add(arcTube);
      }

      // 현재 시각 태양 위치 인디케이터 (아크 위 황금 구슬 + 채광 방향선)
      if (!isNight) {
        const cur = computeChangwonSun(this.options.sunHour ?? 14.5, this.options.sunSeason || "spring");
        const cd = this.compassToWorldDir(cur.azDeg);
        const chr = Math.cos(cur.altRad) * arcR;
        const px = cd.x * chr;
        const py = Math.sin(cur.altRad) * arcR;
        const pz = cd.z * chr;
        const marker = new THREE.Mesh(
          new THREE.SphereGeometry(0.55, 16, 12),
          new THREE.MeshBasicMaterial({ color: 0xffb703 })
        );
        marker.position.set(px, py, pz);
        g.add(marker);

        const rayGeo = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(px, py, pz),
          new THREE.Vector3(0, 0.2, 0)
        ]);
        g.add(new THREE.Line(rayGeo, new THREE.LineBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.48 })));
      }
    }

    this.scene.add(g);
  }

  // 창원 성산구 반림동 트리비앙 221동 304호(3층 높이 ≈ 지상 7.5m) 실제 단지 주변 전망 환경!
  rebuildExterior() {
    this.disposeGroup(this.exteriorGroup);
    if (!this.scene) return;
    const show = this.options.showExterior && !this.options.ortho2D;
    if (this.studioGroundGroup) this.studioGroundGroup.visible = !show;
    if (!show) {
      this.scene.fog = null;
      return;
    }

    this.scene.fog = new THREE.FogExp2(0xc5dff6, 0.0052);
    const g = new THREE.Group();
    this.exteriorGroup = g;
    const groundY = -7.5; // 304호(3층) 바닥 y=0 기준 → 단지 지상 바닥은 약 7.5m 아래!

    // 1) 221동 3층 하부 구조체 슬래브 & 아래층(1~2층) 외벽 (공중에 뜬 느낌 방지)
    const lowerWallMat = new THREE.MeshStandardMaterial({ color: 0xd9d2c5, roughness: 0.88 });
    const unitB = this.rectBounds(187, 179, 618, 592);
    this.addBox(g, unitB.w + 0.12, 7.42, unitB.d + 0.12, unitB.cx, -3.77, unitB.cz, lowerWallMat, false, true);

    // 2) 트리비앙 단지 지상 녹지 대지 & 산책로
    const lawn = new THREE.Mesh(
      new THREE.CircleGeometry(155, 48),
      new THREE.MeshStandardMaterial({ color: 0x8ea97a, roughness: 0.96 })
    );
    lawn.rotation.x = -Math.PI / 2;
    lawn.position.y = groundY;
    lawn.receiveShadow = true;
    g.add(lawn);

    // 단지 중앙 산책로 & 광장 포장 (거실·전실 앞 단지 공원길)
    const pathMat = new THREE.MeshStandardMaterial({ color: 0xcbc4b8, roughness: 0.92 });
    const p1 = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 110), pathMat);
    p1.rotation.x = -Math.PI / 2;
    p1.position.set(-18, groundY + 0.04, 0);
    g.add(p1);
    const p2 = new THREE.Mesh(new THREE.PlaneGeometry(110, 4.8), pathMat);
    p2.rotation.x = -Math.PI / 2;
    p2.position.set(10, groundY + 0.04, 24);
    g.add(p2);

    // 3) 3층 창문 눈높이에 걸리는 트리비앙 단지 조경수 (느티나무·소나무·벚나무 수관 뷰!)
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b5340, roughness: 0.9 });
    const crownMats = [
      new THREE.MeshStandardMaterial({ color: 0x4f7d46, roughness: 0.85 }),
      new THREE.MeshStandardMaterial({ color: 0x5f8f50, roughness: 0.85 }),
      new THREE.MeshStandardMaterial({ color: 0x3e6b3a, roughness: 0.88 }),
      new THREE.MeshStandardMaterial({ color: 0x739c58, roughness: 0.84 })
    ];
    const treeCoords = [
      // 거실·안방 앞쪽(서측 -X) 3층 초록 나무 뷰 (창 양옆을 액자처럼 감싸고 중앙으로는 앞동·하늘·산 능선이 시원하게 보이도록 배치!)
      [-13.5, -7.8, 8.2, 2.5], [-14.8, 6.2, 8.6, 2.7], [-12.5, 12.0, 8.0, 2.4],
      [-22.5, -11.5, 9.2, 3.0], [-24.0, -3.8, 7.6, 2.3], [-23.0, 8.5, 9.0, 2.9],
      [-16.5, -15.5, 8.4, 2.6], [-17.0, 16.5, 8.6, 2.7],
      // 주방·침실2 바깥(동측 +X) 단지 중앙공원 녹지
      [14.0, -6.5, 8.4, 2.6], [15.5, 5.8, 8.8, 2.8], [13.5, 13.8, 8.2, 2.5],
      [23.0, -10.0, 9.4, 3.1], [24.5, 2.2, 8.4, 2.7], [23.5, 11.5, 8.8, 2.8],
      // 북·남측 산책로 수목
      [-4.0, -16.5, 8.2, 2.5], [5.5, -18.0, 8.6, 2.7],
      [-3.5, 18.0, 8.4, 2.6], [6.5, 18.5, 8.8, 2.8]
    ];
    treeCoords.forEach(([tx, tz, totalH, rad], idx) => {
      const trunkH = totalH * 0.56;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, trunkH, 7), trunkMat);
      trunk.position.set(tx, groundY + trunkH / 2, tz);
      g.add(trunk);
      const cMat = crownMats[idx % crownMats.length];
      const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(rad, 1), cMat);
      c1.scale.set(1.05, 0.78, 1.05);
      c1.position.set(tx, groundY + trunkH + rad * 0.42, tz);
      g.add(c1);
    });

    // 4) 창원 트리비앙 실제 주변 인접 아파트 동 (아이보리 외벽 + 테라코타 지붕, 동간거리 약 40~55m)
    const bldgBodyMat = new THREE.MeshStandardMaterial({ color: 0xebe4d8, roughness: 0.82 });
    const bldgRoofMat = new THREE.MeshStandardMaterial({ color: 0xb85c42, roughness: 0.72 }); // 트리비앙 특유 테라코타 지붕!
    const bldgWinMat = new THREE.MeshStandardMaterial({ color: 0x6b8299, roughness: 0.25, metalness: 0.2 });

    const addTrivienBlock = (cx, cz, w, d, floors, rotDeg = 0) => {
      const bh = floors * 2.85;
      const blk = new THREE.Group();
      blk.position.set(cx, groundY, cz);
      blk.rotation.y = THREE.MathUtils.degToRad(rotDeg);
      // 본체
      const body = new THREE.Mesh(new THREE.BoxGeometry(w, bh, d), bldgBodyMat);
      body.position.y = bh / 2;
      body.castShadow = true;
      body.receiveShadow = true;
      blk.add(body);
      // 테라코타 경사 지붕 캡
      const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 1.6, d + 0.6), bldgRoofMat);
      roof.position.y = bh + 0.8;
      blk.add(roof);
      // 창문 띠 디테일 (층별 유리대)
      for (let f = 1; f < floors; f += 1) {
        const fy = f * 2.85 + 1.3;
        const winFront = new THREE.Mesh(new THREE.BoxGeometry(w * 0.84, 1.25, d + 0.14), bldgWinMat);
        winFront.position.y = fy;
        blk.add(winFront);
      }
      g.add(blk);
    };

    // 카카오 위성지도(kakao-221-sky) 기반 221동 주변 실제 배치 (앞동 211·212동 / 측후면 220·222·227동)
    addTrivienBlock(-44, -6, 13, 36, 15, 6);   // 211동 방향 (거실 창 밖 ~42m 동간거리)
    addTrivienBlock(-42, 34, 13, 32, 15, -10); // 212동 방향 (남서측)
    addTrivienBlock(48, 8, 13, 40, 15, -5);    // 222동/중앙광장 건너편 (~46m)
    addTrivienBlock(44, -36, 13, 32, 14, 14);  // 227동 방향
    addTrivienBlock(-4, -44, 36, 13, 15, 18);  // 220동 방향 (북측)
    addTrivienBlock(4, 48, 38, 13, 15, -8);    // 남측 인접동

    // 5) 원경 창원 산 능선 (비음산 · 정병산 · 불모산 실루엣)
    const mtnMat = new THREE.MeshBasicMaterial({ color: 0x7b9882, side: THREE.DoubleSide });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const r = 132 + (i % 3) * 10;
      const mh = 22 + (i % 4) * 9;
      const mw = 48 + (i % 3) * 14;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(mw, mh, 5), mtnMat);
      cone.position.set(Math.cos(a) * r, groundY + mh / 2 - 2, Math.sin(a) * r);
      g.add(cone);
    }

    this.scene.add(g);
  }

  applyLightingPreset(mode = "day") {
    this.options.lighting = mode;
    const hourMap = { morning: 8.5, day: 13.5, sunset: 17.5, night: 20.5 };
    if (mode in hourMap) {
      this.options.sunHour = hourMap[mode];
    }
    this.applySolarState();
  }

  rebuildMoodLights(on) {
    this.disposeGroup(this.moodLightsGroup);
    if (!on || !this.scene) return;
    const g = new THREE.Group();
    this.moodLightsGroup = g;
    const addWarm = (px, py, y, inten, dist) => {
      const l = new THREE.PointLight(0xffcf87, inten, dist, 1.6);
      l.position.set(this.wx(px), y, this.wz(py));
      g.add(l);
    };
    addWarm(306, 368, 2.05, 1.9, 10); // 거실 우물천장 간접등
    addWarm(512, 445, 1.9, 1.5, 8); // 주방·식탁 펜던트
    addWarm(580, 325, 0.45, 1.1, 4.5); // 전실 띄움 신발장 하부등
    addWarm(470, 355, 1.6, 0.9, 4.5); // 복도 거울 간접등
    addWarm(315, 515, 1.9, 1.1, 7); // 안방 간접등
    addWarm(475, 270, 1.95, 0.9, 5); // 공용욕실 간접등
    this.scene.add(g);
  }

  setupGround() {
    const g = new THREE.Group();
    this.studioGroundGroup = g;
    const planeMat = new THREE.MeshStandardMaterial({ color: 0xeee9e0, roughness: 0.96 });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(46, 46), planeMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.06;
    ground.receiveShadow = true;
    g.add(ground);

    const grid = new THREE.GridHelper(28, 56, 0xd4cabd, 0xe5dfd5);
    grid.position.y = -0.054;
    g.add(grid);
    this.scene.add(g);
  }

  // Exact 1:1 2D Blueprint Floor Underlay (clean-orig-304.png calibrated to 40px = 1m)
  setupBlueprintUnderlay() {
    const loader = new THREE.TextureLoader();
    loader.load("assets/clean-orig-304.png?v=5", (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      this.blueprintTex = tex;
      const w = 923 / SCALE; // 23.075m
      const d = 676 / SCALE; // 16.9m
      const mat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        opacity: this.options.blueprintOpacity,
        depthWrite: false,
        side: THREE.DoubleSide
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.y = 0.022;
      mesh.visible = this.options.blueprintOpacity > 0;
      this.blueprintMesh = mesh;
      this.syncBlueprintTransform();
      this.scene.add(mesh);
    });
  }

  syncBlueprintTransform() {
    if (!this.blueprintMesh) return;
    const fz = this.options.flippedV ? -1 : 1;
    const cx = (923 / 2 - ORIGIN_X) / SCALE; // +1.4125m
    const cz = ((676 / 2 - ORIGIN_Y) / SCALE) * fz; // -1.175m * fz
    this.blueprintMesh.position.set(cx, 0.022, cz);
    this.blueprintMesh.scale.set(1, fz, 1); // local Y maps to world -Z after -PI/2 X rotation
    this.blueprintMesh.material.opacity = this.options.blueprintOpacity;
    this.blueprintMesh.visible = this.options.blueprintOpacity > 0.01;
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
    if (this.options.wallMode === "full") return 2.28; // 2006년 창원 트리비앙 구축 표준 천장고 228cm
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

  addWallSegment(parent, x1, y1, x2, y2, wallH, thickness = WALL_THICK, color = 0xf5f1ea, yBase = 0, isStructural = true) {
    const ax = this.wx(x1);
    const az = this.wz(y1);
    const bx = this.wx(x2);
    const bz = this.wz(y2);
    const dx = bx - ax;
    const dz = bz - az;
    const len = Math.hypot(dx, dz);
    if (len < 0.02) return;

    const highlight = isStructural && this.options.showStructural;
    const wallMat = new THREE.MeshStandardMaterial({
      color: highlight ? 0xeae2d7 : color,
      roughness: 0.85,
      metalness: 0.02
    });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(len, wallH, thickness), wallMat);
    mesh.position.set((ax + bx) / 2, yBase + wallH / 2, (az + bz) / 2);
    mesh.rotation.y = -Math.atan2(dz, dx);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);

    const capColor = highlight ? 0xc84b31 : 0xc9bfb1;
    const capMat = new THREE.MeshStandardMaterial({ color: capColor, roughness: 0.55 });
    const cap = new THREE.Mesh(new THREE.BoxGeometry(len + 0.008, highlight ? 0.032 : 0.02, thickness + 0.01), capMat);
    cap.position.set((ax + bx) / 2, yBase + wallH + (highlight ? 0.016 : 0.01), (az + bz) / 2);
    cap.rotation.y = mesh.rotation.y;
    parent.add(cap);

    // 충돌 감지용 고정 벽체 AABB 등록 (축정렬 벽 + 외벽 여부 자동 판별)
    if (yBase === 0 && wallH >= 0.4) {
      const halfT = thickness / 2;
      const minX = Math.min(ax, bx) - (Math.abs(dx) < 0.02 ? halfT : 0);
      const maxX = Math.max(ax, bx) + (Math.abs(dx) < 0.02 ? halfT : 0);
      const minZ = Math.min(az, bz) - (Math.abs(dz) < 0.02 ? halfT : 0);
      const maxZ = Math.max(az, bz) + (Math.abs(dz) < 0.02 ? halfT : 0);
      const minPx = Math.min(x1, x2),
        maxPx = Math.max(x1, x2),
        minPy = Math.min(y1, y2),
        maxPy = Math.max(y1, y2);
      const isExterior =
        (y1 === 179 && y2 === 179) ||
        (y1 === 592 && y2 === 592) ||
        (x1 === 187 && x2 === 187) ||
        (x1 === 207 && x2 === 207) ||
        (x1 === 618 && x2 === 618) ||
        (y1 === 237 && y2 === 237) ||
        (y1 === 272 && y2 === 272 && maxPx > 526) ||
        (x1 === 526 && x2 === 526 && minPy < 272) ||
        (x1 === 378 && x2 === 378 && minPy < 237) ||
        (y1 === 295 && y2 === 295 && minPx < 207) ||
        (y1 === 448 && y2 === 448 && minPx < 207);
      this.wallColliders.push({
        minX,
        maxX,
        minZ,
        maxZ,
        isVertical: Math.abs(dx) < 0.02,
        isExterior,
        cx: (minX + maxX) / 2,
        cz: (minZ + maxZ) / 2
      });
    }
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
        roughness: 0.12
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

  addHingedDoor(parent, hingePx, hingePy, widthPx, orientation, swingDir, wallH, matDoor, doorName = "방문", doorId = "") {
    const fz = this.options.flippedV ? -1 : 1;
    const doorH = Math.min(2.05, Math.max(1.05, wallH)); // 2006년 구축 표준 방문 높이 205cm
    const len = widthPx / SCALE;
    const hx = this.wx(hingePx);
    const hz = this.wz(hingePy);

    // 힌지 중심 Pivot Group (0° 닫힘 ~ 88° 열림 부드럽게 애니메이션!)
    const pivot = new THREE.Group();
    pivot.position.set(hx, 0, hz);
    const id = doorId || `door-${hingePx}-${hingePy}`;
    pivot.userData.doorId = id;

    let openRotY = 0;
    let swingMinX = hx,
      swingMaxX = hx,
      swingMinZ = hz,
      swingMaxZ = hz;
    let arcStart = 0;

    if (orientation === "v") {
      const alongZ = swingDir.along * fz;
      const intoX = swingDir.intoX;
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.045, doorH, len), matDoor);
      leaf.castShadow = true;
      leaf.position.set(0, doorH / 2, (alongZ * len) / 2);
      leaf.userData.doorId = id;
      pivot.add(leaf);
      // 손잡이 디테일
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), new THREE.MeshStandardMaterial({ color: 0x3b3733, metalness: 0.6 }));
      knob.position.set(intoX * 0.035, 0.92, alongZ * (len - 0.1));
      pivot.add(knob);

      openRotY = alongZ * intoX * (Math.PI * 0.48); // ~86도 열림
      swingMinX = Math.min(hx, hx + intoX * len);
      swingMaxX = Math.max(hx, hx + intoX * len);
      swingMinZ = Math.min(hz, hz + alongZ * len);
      swingMaxZ = Math.max(hz, hz + alongZ * len);
      // RingGeometry after rotation.x = -PI/2 maps angle a -> (+cos a, -sin a) in XZ
      if (intoX > 0 && alongZ > 0) arcStart = -Math.PI / 2;
      else if (intoX > 0 && alongZ < 0) arcStart = 0;
      else if (intoX < 0 && alongZ < 0) arcStart = Math.PI / 2;
      else arcStart = Math.PI;
    } else {
      const alongX = swingDir.along;
      const intoZ = swingDir.intoY * fz;
      const hLeaf = new THREE.Mesh(new THREE.BoxGeometry(len, doorH, 0.045), matDoor);
      hLeaf.castShadow = true;
      hLeaf.position.set((alongX * len) / 2, doorH / 2, 0);
      hLeaf.userData.doorId = id;
      pivot.add(hLeaf);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), new THREE.MeshStandardMaterial({ color: 0x3b3733, metalness: 0.6 }));
      knob.position.set(alongX * (len - 0.1), 0.92, intoZ * 0.035);
      pivot.add(knob);

      openRotY = -alongX * intoZ * (Math.PI * 0.48);
      swingMinX = Math.min(hx, hx + alongX * len);
      swingMaxX = Math.max(hx, hx + alongX * len);
      swingMinZ = Math.min(hz, hz + intoZ * len);
      swingMaxZ = Math.max(hz, hz + intoZ * len);
      if (alongX > 0 && intoZ > 0) arcStart = -Math.PI / 2;
      else if (alongX > 0 && intoZ < 0) arcStart = 0;
      else if (alongX < 0 && intoZ < 0) arcStart = Math.PI / 2;
      else arcStart = Math.PI;
    }

    const isOpen = this.options.doorsOpen;
    pivot.rotation.y = isOpen ? openRotY : 0;
    parent.add(pivot);

    this.doorControllers.push({
      id,
      name: doorName,
      pivot,
      openRotY,
      isOpen,
      curRotY: pivot.rotation.y,
      hx,
      hz,
      len,
      arcStart,
      swingBox: { minX: swingMinX, maxX: swingMaxX, minZ: swingMinZ, maxZ: swingMaxZ }
    });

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
  // 1. 고정 건축 쉘 (외벽 · 내력벽 · 5개 실측 출입문 · 고정 배관)
  // ============================================================
  rebuildShell() {
    this.disposeGroup(this.shellGroup);
    this.wallColliders = [];
    this.doorControllers = [];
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

    // 10개 실측 공간 바닥 (전실 그레이 타일은 원슬라이딩 중문선 x=526까지, 안쪽 복도는 마루!)
    this.addFloorRect(g, 526, 272, 618, 368, 0xb2b0ab, 0.0);
    this.addFloorRect(g, 502, 307, 526, 370, 0xdfd7ca, 0.01);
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

    // 외벽 · 내력벽 · 5개 실측 출입문 (개별 이름·개폐·간섭체크 연동)
    this.addWindowWall(g, 207, 179, 378, 179, wallH);
    this.addWindowWall(g, 207, 179, 207, 295, wallH);
    this.addWallSegment(g, 378, 179, 378, 258, wallH);
    this.addHingedDoor(g, 378, 290, 32, "v", { along: -1, intoX: -1 }, wallH, matRoomDoor, "북측방 문", "door-north");
    this.addWallSegment(g, 207, 295, 378, 295, wallH);

    // 거실 확장창 + 북측벽 돌출 기둥 2개 (충돌 박스 포함)
    this.addWindowWall(g, 187, 295, 187, 448, wallH);
    this.addWallSegment(g, 187, 295, 207, 295, wallH);
    this.addWallSegment(g, 187, 448, 207, 448, wallH);
    const structColMat = new THREE.MeshStandardMaterial({
      color: this.options.showStructural ? 0xd9bfb2 : 0xe9e2d6,
      roughness: 0.68
    });
    const structCapMat = new THREE.MeshStandardMaterial({
      color: this.options.showStructural ? 0xc84b31 : 0xc9bfb1,
      roughness: 0.5
    });
    const addStructuralPillar = (x1, y1, x2, y2) => {
      const b = this.rectBounds(x1, y1, x2, y2);
      this.addBox(g, b.w, wallH, b.d, b.cx, wallH / 2, b.cz, structColMat);
      this.addBox(g, b.w + 0.016, 0.04, b.d + 0.016, b.cx, wallH + 0.02, b.cz, structCapMat, false, false);
      this.wallColliders.push({
        minX: b.cx - b.w / 2,
        maxX: b.cx + b.w / 2,
        minZ: b.cz - b.d / 2,
        maxZ: b.cz + b.d / 2,
        isVertical: false,
        cx: b.cx,
        cz: b.cz
      });
      if (this.options.showStructural) {
        const baseMat = new THREE.MeshBasicMaterial({ color: 0xc84b31, transparent: true, opacity: 0.32 });
        this.addBox(g, b.w + 0.06, 0.014, b.d + 0.06, b.cx, 0.018, b.cz, baseMat, false, false);
      }
    };
    addStructuralPillar(232, 295, 252, 310); // 기둥 ① (창가 쪽)
    addStructuralPillar(353, 295, 373, 310); // 기둥 ② (복도 쪽)

    // 안방 · 발코니 · 부부욕실 · 침실2 외벽 + 문
    this.addWindowWall(g, 207, 448, 207, 592, wallH);
    this.addWallSegment(g, 207, 592, 618, 592, wallH);
    this.addWallSegment(g, 255, 448, 387, 448, wallH);
    this.addWindowWall(g, 255, 448, 255, 592, wallH);
    this.addWallSegment(g, 387, 448, 387, 456, wallH);
    this.addHingedDoor(g, 387, 488, 32, "v", { along: -1, intoX: -1 }, wallH, matRoomDoor, "안방 문", "door-master");
    this.addWallSegment(g, 387, 489, 387, 508, wallH);
    this.addHingedDoor(g, 387, 508, 30, "v", { along: 1, intoX: 1 }, wallH, matRoomDoor, "부부욕실 문", "door-mbath");
    this.addWallSegment(g, 387, 538, 387, 592, wallH);

    this.addWallSegment(g, 387, 503, 450, 503, wallH);
    this.addWallSegment(g, 450, 486, 450, 592, wallH);
    this.addWallSegment(g, 450, 486, 454, 486, wallH);
    this.addHingedDoor(g, 454, 486, 30, "h", { along: 1, intoY: 1 }, wallH, matRoomDoor, "침실2 문", "door-room2");

    // 우측 외벽
    this.addWallSegment(g, 618, 272, 618, 372, wallH);
    this.addWindowWall(g, 618, 372, 618, 486, wallH);
    this.addWindowWall(g, 618, 486, 618, 592, wallH);

    // 현관 방화문 (개폐 가능!) & 공용욕실 외벽 (전실과 완벽 밀봉)
    this.addWallSegment(g, 526, 272, 554, 272, wallH);
    this.addWallSegment(g, 596, 272, 618, 272, wallH);
    this.addHingedDoor(g, 554, 272, 42, "h", { along: 1, intoY: 1 }, wallH, matDarkMetal, "현관 방화문", "door-front");

    this.addWallSegment(g, 378, 237, 428, 237, wallH);
    this.addWallSegment(g, 428, 237, 526, 237, wallH);
    this.addWallSegment(g, 526, 237, 526, 307, wallH);
    this.addWallSegment(g, 428, 237, 428, 272, wallH);
    this.addHingedDoor(g, 428, 272, 30, "v", { along: 1, intoX: 1 }, wallH, matRoomDoor, "공용욕실 문", "door-cbath");
    this.addWallSegment(g, 428, 302, 428, 307, wallH);
    this.addWallSegment(g, 428, 307, 526, 307, wallH);

    // 복도↔주방 경계벽 + 벽면 거울
    this.addWallSegment(g, 434, 370, 618, 370, wallH);
    const mirrorB = this.rectBounds(448, 364, 492, 367);
    const mirrorH = Math.min(1.25, wallH * 0.85);
    this.addBox(g, mirrorB.w, mirrorH, 0.03, mirrorB.cx, 0.35 + mirrorH / 2, mirrorB.cz, matMirror, false, false);
    this.addBox(g, mirrorB.w, 0.025, 0.04, mirrorB.cx, 0.35 + mirrorH + 0.03, mirrorB.cz, matGlow, false, false);

    // 거실↔발코니 터닝도어 (개폐 가능!) + 캣도어 표시
    this.addHingedDoor(g, 212, 448, 38, "h", { along: 1, intoY: 1 }, wallH, matIvoryCab, "발코니 터닝도어", "door-balcony");
    const petDoor = this.rectBounds(226, 445, 236, 451);
    this.addBox(g, petDoor.w, 0.24, 0.05, petDoor.cx, 0.16, petDoor.cz, new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.4 }));

    // 고정 배관 도기 (양변기·세면대)
    const mainToilet = this.rectBounds(436, 240, 454, 260);
    this.addBox(g, mainToilet.w, 0.42, mainToilet.d, mainToilet.cx, 0.21, mainToilet.cz, matCeramic);
    const mainSink = this.rectBounds(462, 240, 486, 258);
    this.addBox(g, mainSink.w, 0.78, mainSink.d, mainSink.cx, 0.39, mainSink.cz, matCeramic);

    const subSink = this.rectBounds(424, 508, 444, 524);
    this.addBox(g, subSink.w, 0.76, subSink.d, subSink.cx, 0.38, subSink.cz, matCeramic);
    const subToilet = this.rectBounds(422, 540, 444, 558);
    this.addBox(g, subToilet.w, 0.42, subToilet.d, subToilet.cx, 0.21, subToilet.cz, matCeramic);
    const subShower = this.rectBounds(395, 562, 444, 588);
    this.addBox(g, subShower.w, 0.02, subShower.d, subShower.cx, 0.005, subShower.cz, matMirror, false, true);

    this.scene.add(g);
    this.syncBlueprintTransform();
    this.rebuildCeiling();
    this.applySolarState();
  }

  // 천장 설비 (1인칭: 228cm 천장 + 우물천장 + 시스템에어컨 3대 단내림 212cm + 48인치 회전 실링팬 / 조감도: 3대 위치·실링팬 미리보기)
  rebuildCeiling() {
    this.disposeGroup(this.ceilingGroup);
    this.disposeGroup(this.acOverviewGroup);
    this.ceilingFanRotor = null;

    const ceilH = 2.28; // 창원 트리비앙 구축 표준 유효 천장고 228cm
    const acVentMat = new THREE.MeshStandardMaterial({ color: 0xfafaf8, roughness: 0.32 });
    const acSlotMat = new THREE.MeshStandardMaterial({ color: 0x3b3835, roughness: 0.5 });
    const acLedMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const fanWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf7f5f0, roughness: 0.35, metalness: 0.08 });
    const fanAccentMat = new THREE.MeshStandardMaterial({ color: 0xd5c7b6, roughness: 0.4, metalness: 0.2 });

    // 1-Way 매립형 시스템에어컨 헬퍼 (화이트 본체 + 다크 송풍 루버 + 은은한 LED)
    const addACUnit = (parent, cx, cz, len, isNorthSouth, yPos, blowDirX = 1) => {
      const ac = new THREE.Group();
      ac.position.set(cx, yPos, cz);
      const wX = isNorthSouth ? 0.36 : len;
      const dZ = isNorthSouth ? len : 0.36;
      this.addBox(ac, wX, 0.028, dZ, 0, 0, 0, acVentMat, false, false);
      if (isNorthSouth) {
        this.addBox(ac, 0.075, 0.032, len * 0.82, blowDirX * 0.08, -0.004, 0, acSlotMat, false, false);
        this.addBox(ac, 0.025, 0.032, 0.06, -blowDirX * 0.1, -0.004, len * 0.34, acLedMat, false, false);
      } else {
        this.addBox(ac, len * 0.82, 0.032, 0.075, 0, -0.004, blowDirX * 0.08, acSlotMat, false, false);
      }
      parent.add(ac);
    };

    // 루씨에어/에어라트론 스타일 48인치(지름 122cm) 슬림 3엽 실링팬 빌더
    const addCeilingFan = (parent, cx, cz, mountY) => {
      const fanGrp = new THREE.Group();
      fanGrp.position.set(cx, mountY, cz);
      // 천장 캐노피 + 슬림 다운로드(14cm) → 날개 높이 약 204cm (천장 228cm 기준)
      const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.04, 18), fanWhiteMat);
      canopy.position.y = -0.02;
      fanGrp.add(canopy);
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.16, 12), fanAccentMat);
      rod.position.y = -0.11;
      fanGrp.add(rod);

      const rotor = new THREE.Group();
      rotor.position.y = -0.21;
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.065, 22), fanWhiteMat);
      rotor.add(hub);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.06, 0.02, 18), fanAccentMat);
      cap.position.y = -0.038;
      rotor.add(cap);

      // 3개 유선형 날개 (반지름 61cm → 총 지름 122cm)
      for (let i = 0; i < 3; i++) {
        const arm = new THREE.Group();
        arm.rotation.y = (i * Math.PI * 2) / 3;
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.014, 0.13), fanWhiteMat);
        blade.position.set(0.34, 0, 0);
        blade.rotation.x = 0.11; // 실제 실링팬 날개 받음각!
        arm.add(blade);
        rotor.add(arm);
      }
      fanGrp.add(rotor);
      parent.add(fanGrp);
      this.ceilingFanRotor = rotor;
    };

    // 3대 설치 기준 실측 좌표: ① 거실 창가, ② 안방 창가, ③ 침실2(확장방) 창가
    const ac1 = this.rectBounds(187, 295, 224, 448); // 거실 1대
    const ac2 = this.rectBounds(255, 448, 292, 592); // 안방 1대
    const ac3 = this.rectBounds(582, 486, 618, 592); // 침실2 1대
    const fanCx = this.wx(312);
    const fanCz = this.wz(372);

    // A) 조감도 모드: 3대 에어컨 위치 + 회전 실링팬을 반투명 가이드로 깔끔하게 표시 (2D직교 제외)
    if (!this.options.fpMode) {
      if ((this.options.dropCeilingOn || this.options.showCeilingFan) && !this.options.ortho2D) {
        const ov = new THREE.Group();
        this.acOverviewGroup = ov;
        const ovY = this.getWallHeight() + 0.04;

        if (this.options.dropCeilingOn) {
          addACUnit(ov, ac1.cx, ac1.cz, 1.18, true, ovY, 1);
          addACUnit(ov, ac2.cx, ac2.cz, 0.98, true, ovY, 1);
          addACUnit(ov, ac3.cx, ac3.cz, 0.94, true, ovY, -1);

          // 은은한 냉방 송풍 방향 화살표/영역 표시
          const airMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.22, side: THREE.DoubleSide });
          const addAir = (x, z, w, d) => {
            const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), airMat);
            p.rotation.x = -Math.PI / 2;
            p.position.set(x, ovY - 0.02, z);
            ov.add(p);
          };
          addAir(ac1.cx + 0.65, ac1.cz, 0.9, 1.25);
          addAir(ac2.cx + 0.55, ac2.cz, 0.75, 1.05);
          addAir(ac3.cx - 0.55, ac3.cz, 0.75, 1.0);
        }

        if (this.options.showCeilingFan) {
          addCeilingFan(ov, fanCx, fanCz, ovY + 0.22);
        }
        this.scene.add(ov);
      }
      return;
    }

    // B) 1인칭 사람시점 모드: 실제 228cm 천장 + 우물천장 + 단내림(212cm) + 3대 매립형 에어컨 + 48인치 실링팬!
    const g = new THREE.Group();
    this.ceilingGroup = g;

    const ceilMat = new THREE.MeshStandardMaterial({ color: 0xfbf8f3, roughness: 0.9, side: THREE.DoubleSide });
    const dropMat = new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.88 });

    const unitRect = this.rectBounds(185, 177, 620, 594);
    const slab = new THREE.Mesh(new THREE.PlaneGeometry(unitRect.w, unitRect.d), ceilMat);
    slab.rotation.x = Math.PI / 2;
    slab.position.set(unitRect.cx, ceilH, unitRect.cz);
    g.add(slab);

    // 거실 우물천장 간접등 프레임 & 마그네틱 레일 라인
    const cove = this.rectBounds(228, 316, 400, 428);
    const glowMat = new THREE.MeshBasicMaterial({ color: 0xffe8c2, side: THREE.DoubleSide });
    this.addBox(g, cove.w, 0.02, 0.04, cove.cx, ceilH - 0.025, cove.cz - cove.d / 2, glowMat, false, false);
    this.addBox(g, cove.w, 0.02, 0.04, cove.cx, ceilH - 0.025, cove.cz + cove.d / 2, glowMat, false, false);
    this.addBox(g, 0.04, 0.02, cove.d, cove.cx - cove.w / 2, ceilH - 0.025, cove.cz, glowMat, false, false);
    this.addBox(g, 0.04, 0.02, cove.d, cove.cx + cove.w / 2, ceilH - 0.025, cove.cz, glowMat, false, false);

    // 매립 블랙 마그네틱 레일 라인
    const trackMat = new THREE.MeshBasicMaterial({ color: 0x22201e });
    this.addBox(g, cove.w * 0.78, 0.015, 0.04, cove.cx, ceilH - 0.015, cove.cz - cove.d * 0.25, trackMat, false, false);

    // ❄️ 시스템에어컨 3대(거실·안방·침실2) + 단내림(212cm) 목공 박스
    if (this.options.dropCeilingOn) {
      const dropH = 0.16; // 228cm -> 212cm
      const dropY = ceilH - dropH / 2;
      const acY = ceilH - dropH - 0.012;

      // 1호기: 거실 확장창 단내림 + 대형 1-Way 시스템에어컨
      this.addBox(g, ac1.w, dropH, ac1.d, ac1.cx, dropY, ac1.cz, dropMat, false, false);
      addACUnit(g, ac1.cx, ac1.cz, 1.18, true, acY, 1);

      // 2호기: 안방 창가 단내림 + 중형 1-Way 시스템에어컨
      this.addBox(g, ac2.w, dropH, ac2.d, ac2.cx, dropY, ac2.cz, dropMat, false, false);
      addACUnit(g, ac2.cx, ac2.cz, 0.98, true, acY, 1);

      // 3호기: 침실2(확장방) 창가 단내림 + 소형 1-Way 시스템에어컨
      this.addBox(g, ac3.w, dropH, ac3.d, ac3.cx, dropY, ac3.cz, dropMat, false, false);
      addACUnit(g, ac3.cx, ac3.cz, 0.94, true, acY, -1);
    }

    // 🌀 거실 우물천장 정중앙 48인치 슬림 실링팬 (날개 끝 바닥높이 약 204cm)
    if (this.options.showCeilingFan) {
      addCeilingFan(g, fanCx, fanCz, ceilH);
    }

    // 실내 천장 보조 조명 (거실·주방·전실 밝고 자연스럽게)
    const livingLight = new THREE.PointLight(0xfff6ea, 0.85, 12);
    livingLight.position.set(this.wx(306), ceilH - 0.14, this.wz(368));
    g.add(livingLight);
    const kitchenLight = new THREE.PointLight(0xfff6ea, 0.75, 11);
    kitchenLight.position.set(this.wx(515), ceilH - 0.14, this.wz(425));
    g.add(kitchenLight);
    const entryLight = new THREE.PointLight(0xfff4e2, 0.55, 8);
    entryLight.position.set(this.wx(540), ceilH - 0.14, this.wz(335));
    g.add(entryLight);

    this.scene.add(g);
  }

  teleportFP(spotKey = "living") {
    const spot = FP_SPOTS[spotKey] || FP_SPOTS.living;
    const fx = this.wx(spot.from[0]);
    const fz = this.wz(spot.from[1]);
    const tx = this.wx(spot.to[0]);
    const tz = this.wz(spot.to[1]);
    this.fpPos.set(fx, this.options.fpEyeHeight || 1.65, fz);
    this.fpYaw = Math.atan2(-(tx - fx), -(tz - fz));
    this.fpPitch = -0.05;
  }

  setFPMove(dir, active) {
    if (dir in this.fpMove) this.fpMove[dir] = !!active;
  }

  requestFPLock() {
    if (!this.options.fpMode || !this.renderer?.domElement) return;
    try {
      const p = this.renderer.domElement.requestPointerLock?.();
      if (p && typeof p.catch === "function") p.catch(() => {});
    } catch (_) {}
  }

  exitFPLock() {
    if (document.pointerLockElement === this.renderer?.domElement) {
      try {
        document.exitPointerLock?.();
      } catch (_) {}
    }
  }

  handlePointerLockChange() {
    const locked = !!(this.renderer?.domElement && document.pointerLockElement === this.renderer.domElement);
    this.fpPointerLocked = locked;
    if (!locked) {
      this.fpLooking = false;
    }
    if (this.callbacks.onFPLockChange) {
      this.callbacks.onFPLockChange(locked);
    }
  }

  // FPS 중앙 조준점 또는 마우스 지점에서 문(여닫이 + 3연동 중문) 열기/닫기
  interactDoorAtNDC(ndcX, ndcY, maxDist = Infinity) {
    this.pointer.set(ndcX, ndcY);
    this.raycaster.setFromCamera(this.pointer, this.camera);

    if (this.editableGroup) {
      const slideHits = this.raycaster.intersectObjects(this.editableGroup.children, true);
      if (slideHits.length > 0 && slideHits[0].distance <= maxDist) {
        let cur = slideHits[0].object;
        while (cur) {
          if (cur.userData && cur.userData.slidingDoorId) {
            this.toggleSlidingDoorById(cur.userData.slidingDoorId);
            return true;
          }
          cur = cur.parent;
        }
      }
    }

    if (this.shellGroup) {
      const doorHits = this.raycaster.intersectObjects(this.shellGroup.children, true);
      if (doorHits.length > 0 && doorHits[0].distance <= maxDist) {
        let cur = doorHits[0].object;
        while (cur) {
          if (cur.userData && cur.userData.doorId) {
            this.toggleDoorById(cur.userData.doorId);
            return true;
          }
          cur = cur.parent;
        }
      }
    }

    // FPS 근접 문 자동 감지 (열린 문 사이로 조준점이 통과했을 때도 E/F/클릭으로 가장 가까운 앞 문 여닫기!)
    if (this.options.fpMode && Number.isFinite(maxDist)) {
      let best = { dist: 2.2, type: null, id: null };
      const fz = this.options.flippedV ? -1 : 1;
      for (const sc of this.slidingDoorControllers) {
        const it = this.items.find((x) => x.id === sc.id);
        if (!it) continue;
        const d = Math.hypot(it.x - this.fpPos.x, it.z * fz - this.fpPos.z);
        if (d < best.dist) best = { dist: d, type: "slide", id: sc.id };
      }
      for (const dc of this.doorControllers) {
        const mx = (dc.swingBox.minX + dc.swingBox.maxX) / 2;
        const mz = (dc.swingBox.minZ + dc.swingBox.maxZ) / 2;
        const d = Math.hypot(mx - this.fpPos.x, mz - this.fpPos.z);
        if (d < best.dist) best = { dist: d, type: "hinge", id: dc.id };
      }
      if (best.type === "slide") {
        this.toggleSlidingDoorById(best.id);
        return true;
      }
      if (best.type === "hinge") {
        this.toggleDoorById(best.id);
        return true;
      }
    }
    return false;
  }

  // FPS 벽 미끄러짐 충돌 검사 (문 사이는 부드럽게 통과, 벽은 막고 옆으로 슬라이드!)
  canFPStandAt(wx, wz) {
    if (!this.options.collisionOn) return true;
    const r = 0.17;
    for (const wall of this.wallColliders) {
      if (wx + r > wall.minX && wx - r < wall.maxX && wz + r > wall.minZ && wz - r < wall.maxZ) {
        return false;
      }
    }
    return true;
  }

  setFPEyeHeight(meters) {
    this.options.fpEyeHeight = Math.max(0.3, Math.min(2.0, Number(meters) || 1.65));
    this.fpPos.y = this.options.fpEyeHeight;
  }

  // ============================================================
  // 2. 편집 가능한 요소 빌더 (색상 HEX + 마감 재질 + 19종 모델)
  // ============================================================
  createMainMaterial(item) {
    const hex = resolveColorHex(item.color);
    const finish = item.finish || "matte";
    if (finish === "glass") {
      return new THREE.MeshPhysicalMaterial({
        color: hex,
        transparent: true,
        opacity: 0.46,
        roughness: 0.16,
        metalness: 0.05
      });
    }
    if (finish === "gloss") {
      return new THREE.MeshStandardMaterial({ color: hex, roughness: 0.16, metalness: 0.24 });
    }
    if (finish === "satin") {
      return new THREE.MeshStandardMaterial({ color: hex, roughness: 0.44, metalness: 0.1 });
    }
    return new THREE.MeshStandardMaterial({ color: hex, roughness: 0.78, metalness: 0.03 });
  }

  buildItemMesh(item) {
    const fz = this.options.flippedV ? -1 : 1;
    const wallH = this.getWallHeight();
    const grp = new THREE.Group();
    grp.userData.itemId = item.id;

    const matMain = this.createMainMaterial(item);
    const matDark = new THREE.MeshStandardMaterial({ color: 0x262523, roughness: 0.35, metalness: 0.4 });
    const matDarkOak = new THREE.MeshStandardMaterial({ color: 0x7a593d, roughness: 0.6 });
    const matWhite = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 });
    const matIvory = new THREE.MeshStandardMaterial({ color: 0xf4efe7, roughness: 0.55 });
    const matGlow = new THREE.MeshBasicMaterial({ color: 0xffe4b5 });
    const matGlass = new THREE.MeshPhysicalMaterial({ color: 0xf7f2ea, transparent: true, opacity: 0.54, roughness: 0.28 });

    const w = Math.max(0.02, item.w || 0.6);
    const d = Math.max(0.02, item.d || 0.6);
    const rawH = Math.max(0.05, item.h || 0.8);
    const h = this.options.wallMode === "low" ? Math.min(rawH, 0.85) : Math.min(rawH, Math.max(wallH + 0.2, 2.4));
    const yBase = Math.max(0, item.y || 0);

    switch (item.kind) {
      case "sofa": {
        this.addBox(grp, w, h * 0.48, d, 0, h * 0.24, 0, matMain);
        const bkD = Math.min(0.24, d * 0.28);
        this.addBox(grp, w, h * 0.52, bkD, 0, h * 0.72, -fz * (d / 2 - bkD / 2), matMain);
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
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.3, r * 0.46, Math.max(0.06, h - 0.04), 20), matDarkOak);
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
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.22, Math.max(0.06, h - 0.04), 20), matDarkOak);
        leg.position.y = (h - 0.04) / 2;
        grp.add(leg);
        const cr = r + 0.16;
        for (const [cx, cz] of [[0, -cr], [0, cr], [-cr, 0], [cr, 0]]) {
          this.addBox(grp, 0.34, 0.44, 0.34, cx, 0.22, cz, matDarkOak);
        }
        break;
      }
      case "dining_rect": {
        this.addBox(grp, w, 0.045, d, 0, h - 0.022, 0, matMain);
        const lx = w / 2 - 0.08;
        const lz = d / 2 - 0.08;
        for (const [cx, cz] of [[-lx, -lz], [lx, -lz], [-lx, lz], [lx, lz]]) {
          this.addBox(grp, 0.06, h - 0.045, 0.06, cx, (h - 0.045) / 2, cz, matDarkOak);
        }
        const chOff = d / 2 + 0.18;
        for (const sx of [-w * 0.26, w * 0.26]) {
          this.addBox(grp, 0.36, 0.44, 0.36, sx, 0.22, -chOff, matDarkOak);
          this.addBox(grp, 0.36, 0.44, 0.36, sx, 0.22, chOff, matDarkOak);
        }
        break;
      }
      case "kitchen": {
        this.addBox(grp, w, Math.max(0.1, h - 0.04), d, 0, (h - 0.04) / 2, 0, matMain);
        this.addBox(grp, w + 0.02, 0.04, d + 0.02, 0, h - 0.02, 0, matWhite);
        this.addBox(grp, Math.min(0.7, w * 0.23), 0.02, d * 0.68, -w * 0.2, h + 0.005, 0, matDark);
        this.addBox(grp, Math.min(0.75, w * 0.24), 0.02, d * 0.68, w * 0.2, h + 0.005, 0, matDark);
        break;
      }
      case "island": {
        this.addBox(grp, w, Math.max(0.1, h - 0.05), d, 0, (h - 0.05) / 2, 0, matMain);
        this.addBox(grp, w + 0.04, 0.05, d + 0.04, 0, h - 0.025, 0, matWhite);
        break;
      }
      case "bed": {
        this.addBox(grp, w, h * 0.5, d, 0, h * 0.25, 0, matMain);
        this.addBox(grp, Math.max(0.1, w - 0.08), h * 0.44, Math.max(0.1, d - 0.08), 0, h * 0.7, 0, matIvory);
        const pz = -fz * (d / 2 - 0.26);
        this.addBox(grp, Math.min(0.54, w * 0.34), 0.11, 0.3, -w * 0.22, h + 0.02, pz, matWhite);
        this.addBox(grp, Math.min(0.54, w * 0.34), 0.11, 0.3, w * 0.22, h + 0.02, pz, matWhite);
        break;
      }
      case "desk": {
        this.addBox(grp, w, 0.04, d, 0, h - 0.02, 0, matMain);
        this.addBox(grp, 0.05, h - 0.04, Math.max(0.05, d - 0.06), -w / 2 + 0.06, (h - 0.04) / 2, 0, matDark);
        this.addBox(grp, 0.05, h - 0.04, Math.max(0.05, d - 0.06), w / 2 - 0.06, (h - 0.04) / 2, 0, matDark);
        break;
      }
      case "tv": {
        this.addBox(grp, w, h, Math.max(0.04, d), 0, h / 2, 0, matMain);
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
      case "door_room": {
        const openA = 0.6;
        const leaf = new THREE.Mesh(new THREE.BoxGeometry(w, h, Math.max(0.04, d)), matMain);
        leaf.position.set(-w / 2 + (w / 2) * Math.cos(openA), h / 2, fz * (w / 2) * Math.sin(openA));
        leaf.rotation.y = -fz * openA;
        leaf.castShadow = true;
        grp.add(leaf);
        const arcStart = fz === 1 ? -Math.PI / 2 : 0;
        const arc = new THREE.Mesh(
          new THREE.RingGeometry(w - 0.05, w, 24, 1, arcStart, Math.PI / 2),
          new THREE.MeshBasicMaterial({ color: 0xb67b52, transparent: true, opacity: 0.42, side: THREE.DoubleSide })
        );
        arc.rotation.x = -Math.PI / 2;
        arc.position.set(-w / 2, 0.025, 0);
        grp.add(arc);
        break;
      }
      case "door_sliding": {
        // 실제 원슬라이딩 패브릭 중문 (1장 통도어 + 상부 슬림 레일 + 하부 무레일!)
        // - 전실↔복도 코너(x≈3.05, 공용욕실 외벽 연장선)에 배치 시: 공용욕실 외벽(전실 쪽 면)으로 1장 통도어(100cm)가 부드럽게 슬라이드 (벽 뚫림 ZERO!)
        // - 그 외 일반 위치 배치 시: 고정 픽스창(48%) + 원슬라이딩 1짝(54%) 자립형으로 문틀 안에서 깔끔하게 슬라이드!
        const doorH = Math.min(h, Math.max(1.05, this.getWallHeight()));
        const frameT = Math.max(0.08, w);
        const stile = 0.036;
        const paneH = Math.max(0.2, doorH - 0.13);
        const isEntryWallPocket =
          Math.abs((item.x || 0) - 3.05) < 0.25 &&
          Math.abs((item.z || 0) - -1.16) < 0.35 &&
          Math.abs(((item.rotY || 0) % 180)) < 15;

        const matFabricGlass = new THREE.MeshPhysicalMaterial({
          color: 0xf6f2ea,
          roughness: 0.42,
          metalness: 0.02,
          transparent: true,
          opacity: 0.64
        });

        let fixedLen, doorLen, fixedZ, closedZ, openZ, railStartZ, railEndZ, trackX;
        if (isEntryWallPocket) {
          // 전실 코너 실측 시공: 남측(벤치 쪽) 고정 픽스창 48cm + 단일 원슬라이딩 1장 100cm (공용욕실 외벽 전실면 +X로 86cm 수납!)
          fixedLen = Math.max(0.32, d - 0.98);
          doorLen = Math.min(1.02, d - fixedLen + 0.02);
          fixedZ = fz * (d / 2 - fixedLen / 2);
          closedZ = -fz * (d / 2 - doorLen / 2);
          openZ = closedZ - fz * 0.85; // y=274.5까지 이동 (현관 외벽 y=272 안쪽에서 딱 멈춤!)
          railStartZ = fz * (d / 2);
          railEndZ = openZ - fz * (doorLen / 2 + 0.02);
          trackX = 0.068; // 공용욕실 외벽(x=526, 반두께 0.06) 전실 쪽 표면에 딱 붙어 슬라이드!
        } else {
          // 일반 자립형 원슬라이딩 (고정 픽스창 + 단일 슬라이딩 1짝)
          fixedLen = d * 0.48;
          doorLen = d * 0.54;
          fixedZ = -fz * (d / 2 - fixedLen / 2);
          closedZ = fz * (d / 2 - doorLen / 2);
          openZ = -fz * (d / 2 - doorLen / 2);
          railStartZ = -fz * (d / 2);
          railEndZ = fz * (d / 2);
          trackX = 0.04;
        }

        // 1) 상부 원슬라이딩 레일바 (하부 무레일 — 고양이·청소 고려!)
        const railLen = Math.abs(railEndZ - railStartZ);
        const railMidZ = (railStartZ + railEndZ) / 2;
        this.addBox(grp, frameT * 0.9, 0.06, railLen, trackX * 0.55, doorH - 0.025, railMidZ, matMain);
        // 남측 끝 세로 문선 프레임 (주방벽 밀착)
        this.addBox(grp, frameT * 0.8, doorH, 0.036, 0, doorH / 2, fz * (d / 2 - 0.018), matMain);

        // 2) 고정 패브릭 유리 픽스창 (파티션)
        const fixGrp = new THREE.Group();
        fixGrp.position.set(0, 0, fixedZ);
        this.addBox(fixGrp, 0.036, 0.045, fixedLen, 0, doorH - 0.065, 0, matMain);
        this.addBox(fixGrp, 0.036, 0.05, fixedLen, 0, 0.025, 0, matMain);
        this.addBox(fixGrp, 0.036, paneH, stile, 0, 0.055 + paneH / 2, -fixedLen / 2 + stile / 2, matMain);
        this.addBox(fixGrp, 0.036, paneH, stile, 0, 0.055 + paneH / 2, fixedLen / 2 - stile / 2, matMain);
        this.addBox(fixGrp, 0.014, paneH, Math.max(0.05, fixedLen - stile * 2), 0, 0.055 + paneH / 2, 0, matFabricGlass, false, false);
        fixGrp.userData.slidingDoorId = item.id;
        grp.add(fixGrp);

        // 3) 단일 원슬라이딩 패브릭 유리 문짝 (1장 통도어 + 세로 손잡이!)
        const isOpen = this.options.doorsOpen;
        const initProg = isOpen ? 1 : 0;
        const doorGrp = new THREE.Group();
        doorGrp.position.set(trackX, 0, closedZ + (openZ - closedZ) * initProg);
        doorGrp.userData.slidingDoorId = item.id;

        this.addBox(doorGrp, 0.036, 0.048, doorLen, 0, doorH - 0.072, 0, matMain);
        this.addBox(doorGrp, 0.036, 0.052, doorLen, 0, 0.03, 0, matMain);
        this.addBox(doorGrp, 0.036, paneH, stile, 0, 0.056 + paneH / 2, -doorLen / 2 + stile / 2, matMain);
        this.addBox(doorGrp, 0.036, paneH, stile, 0, 0.056 + paneH / 2, doorLen / 2 - stile / 2, matMain);
        this.addBox(doorGrp, 0.015, paneH, Math.max(0.08, doorLen - stile * 2), 0, 0.056 + paneH / 2, 0, matFabricGlass, false, false);

        // 슬림 세로 손잡이 (여는 방향 앞쪽 끝)
        const handleZ = isEntryWallPocket ? fz * (doorLen / 2 - 0.075) : -fz * (doorLen / 2 - 0.075);
        this.addBox(doorGrp, 0.056, Math.min(0.46, doorH * 0.34), 0.02, 0, Math.min(0.96, doorH * 0.56), handleZ, matDark, false, false);

        grp.add(doorGrp);
        grp.userData.slidingDoorId = item.id;
        this.slidingDoorControllers.push({
          id: item.id,
          name: item.label || "원슬라이딩 중문",
          panels: [{ group: doorGrp, closedZ, openZ }],
          isOpen,
          progress: initProg
        });
        break;
      }
      case "door_swing": {
        const doorH = Math.min(h, Math.max(1.05, this.getWallHeight()));
        const frameT = Math.max(0.09, w);
        const jambW = 0.036;
        const innerSpan = Math.max(0.45, d - jambW * 2);
        this.addBox(grp, frameT, 0.05, d, 0, doorH - 0.025, 0, matMain);
        this.addBox(grp, frameT, doorH, jambW, 0, doorH / 2, -d / 2 + jambW / 2, matMain);
        this.addBox(grp, frameT, doorH, jambW, 0, doorH / 2, d / 2 - jambW / 2, matMain);

        const bigLen = innerSpan * 0.64;
        const smallLen = innerSpan * 0.36;
        const isOpen = this.options.doorsOpen;
        const bigLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.035, doorH - 0.05, bigLen), matGlass);
        const openAngle = isOpen ? fz * 1.15 : 0;
        const hingeZ = fz * (innerSpan / 2);
        bigLeaf.position.set(
          isOpen ? Math.sin(Math.abs(openAngle)) * (bigLen / 2) : 0,
          (doorH - 0.05) / 2,
          hingeZ - fz * Math.cos(openAngle) * (bigLen / 2)
        );
        bigLeaf.rotation.y = openAngle;
        grp.add(bigLeaf);
        const smallLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.035, doorH - 0.05, smallLen), matGlass);
        smallLeaf.position.set(0, (doorH - 0.05) / 2, -fz * (innerSpan / 2 - smallLen / 2));
        grp.add(smallLeaf);
        break;
      }
      case "wall": {
        this.addBox(grp, w, h, d, 0, h / 2, 0, matMain, item.finish !== "glass", true);
        if (item.finish !== "glass") {
          const capCol = item.structural ? 0xc84b31 : 0xc9bfb1;
          const capMat = new THREE.MeshStandardMaterial({ color: capCol, roughness: 0.58 });
          this.addBox(grp, w + 0.01, item.structural ? 0.036 : 0.02, d + 0.01, 0, h + (item.structural ? 0.018 : 0.01), 0, capMat, false, false);
        }
        if (item.structural) {
          const baseMat = new THREE.MeshBasicMaterial({ color: 0xc84b31, transparent: true, opacity: 0.3 });
          this.addBox(grp, w + 0.05, 0.014, d + 0.05, 0, 0.015, 0, baseMat, false, false);
        }
        break;
      }
      default: {
        this.addBox(grp, w, h, d, 0, h / 2, 0, matMain, item.finish !== "glass", true);
        if (item.structural) {
          const capMat = new THREE.MeshStandardMaterial({ color: 0xc84b31, roughness: 0.55 });
          this.addBox(grp, w + 0.01, 0.032, d + 0.01, 0, h + 0.016, 0, capMat, false, false);
        }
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
    this.slidingDoorControllers = [];

    for (const item of this.items) {
      if (item.hidden) continue;
      const grp = this.buildItemMesh(item);
      g.add(grp);
      this.itemMeshMap.set(item.id, grp);
    }

    this.scene.add(g);
    this.updateSelectionHelper();
    this.rebuildFlowCheck();
  }

  // ============================================================
  // 2.5 스마트 충돌 방지 (벽 멈춤 + 반 이상 밀면 옆방 이동 + 가구 침범 차단)
  // ============================================================
  getItemFootprintHalf(item) {
    const rad = THREE.MathUtils.degToRad(item.rotY || 0);
    const c = Math.abs(Math.cos(rad));
    const s = Math.abs(Math.sin(rad));
    const w = Math.max(0.04, item.w || 0.6);
    const d = Math.max(0.04, item.d || 0.6);
    return {
      hx: (w * c + d * s) / 2,
      hz: (w * s + d * c) / 2
    };
  }

  // 304호 실내 외곽선 강제 가두기 (외벽·창문·현관문 바깥·공용부/E·V홀 절대 이탈 불가!)
  // 입력/출력은 비반전(unflipped) 실내 기준 좌표 (x = item.x, z = item.z)
  clampInsideUnit(ux, uz, hx = 0.2, hz = 0.2) {
    const clear = WALL_THICK / 2; // 0.06m (외벽 안쪽 면)
    const minXAll = (187 - ORIGIN_X) / SCALE + clear; // -5.39 (거실 서측창)
    const maxXAll = (618 - ORIGIN_X) / SCALE - clear; // +5.265 (우측 외벽)
    const minZAll = (179 - ORIGIN_Y) / SCALE + clear; // -5.09 (북측방 북측창)
    const maxZAll = (592 - ORIGIN_Y) / SCALE - clear; // +5.115 (안방/침실2 남측외벽)

    // 4개 외곽 오목부(집 바깥 금지 영역: 서북·서남 노치, 공용 E/V홀, 현관 바깥 복도/계단)
    const westNotchX = (207 - ORIGIN_X) / SCALE + clear; // -4.89 (북측방·발코니 서측벽)
    const livNorthZ = (295 - ORIGIN_Y) / SCALE + clear; // -2.19 (거실 북측 경계)
    const livSouthZ = (448 - ORIGIN_Y) / SCALE - clear; // +1.515 (거실 남측 경계)
    const evWestX = (378 - ORIGIN_X) / SCALE - clear; // -0.735 (북측방 동측벽)
    const evSouthZ = (237 - ORIGIN_Y) / SCALE + clear; // -3.64 (공용욕실·복도 북측외벽)
    const hallWestX = (526 - ORIGIN_X) / SCALE - clear; // +2.965 (공용욕실 동측외벽)
    const frontDoorZ = (272 - ORIGIN_Y) / SCALE + clear; // -2.765 (현관 방화문 외벽선)

    let x = ux;
    let z = uz;

    for (let pass = 0; pass < 3; pass++) {
      // 1) 전체 외곽 박스 내부로 강제 고정
      const effHx = Math.min(hx, (maxXAll - minXAll) / 2 - 0.02);
      const effHz = Math.min(hz, (maxZAll - minZAll) / 2 - 0.02);
      x = Math.max(minXAll + effHx, Math.min(maxXAll - effHx, x));
      z = Math.max(minZAll + effHz, Math.min(maxZAll - effHz, z));

      // 2) 서북 바깥 노치 (북측방 서측창 바깥: x < 207 && y < 295)
      if (x - effHx < westNotchX && z - effHz < livNorthZ) {
        const penX = westNotchX - (x - effHx);
        const penZ = livNorthZ - (z - effHz);
        if (penX <= penZ) x = westNotchX + effHx;
        else z = livNorthZ + effHz;
      }

      // 3) 서남 바깥 노치 (발코니 서측창 바깥: x < 207 && y > 448)
      if (x - effHx < westNotchX && z + effHz > livSouthZ) {
        const penX = westNotchX - (x - effHx);
        const penZ = z + effHz - livSouthZ;
        if (penX <= penZ) x = westNotchX + effHx;
        else z = livSouthZ - effHz;
      }

      // 4) 공용부 E/V홀 영역 (x > 378 && y < 237)
      if (x + effHx > evWestX && z - effHz < evSouthZ) {
        const penX = x + effHx - evWestX;
        const penZ = evSouthZ - (z - effHz);
        if (penX <= penZ) x = evWestX - effHx;
        else z = evSouthZ + effHz;
      }

      // 5) 현관문 바깥 공용복도·계단실 (x > 526 && y < 272)
      if (x + effHx > hallWestX && z - effHz < frontDoorZ) {
        const penX = x + effHx - hallWestX;
        const penZ = frontDoorZ - (z - effHz);
        if (penX <= penZ) x = hallWestX - effHx;
        else z = frontDoorZ + effHz;
      }
    }

    return { x: Number(x.toFixed(2)), z: Number(z.toFixed(2)) };
  }

  resolveItemCollision(item, candX, candZ) {
    const fz = this.options.flippedV ? -1 : 1;
    const { hx, hz } = this.getItemFootprintHalf(item);

    // 0) 집 밖 이탈 원천 봉쇄 (충돌방지 ON/OFF 상관없이 외벽·공용부 바깥으로는 절대 못 나감!)
    const preClamped = this.clampInsideUnit(candX, candZ, hx, hz);
    if (!this.options.collisionOn) return preClamped;

    // 중문/방문은 개구부에 끼워 맞추는 특수 요소라 내부벽 충돌만 완화 (외벽 이탈은 여전히 차단)
    if (item.kind === "door_sliding" || item.kind === "door_swing" || item.kind === "door_room") {
      return preClamped;
    }

    const pad = 0.01;
    let wx = preClamped.x;
    let wz = preClamped.z * fz;
    const prevWx = item.x;
    const prevWz = item.z * fz;

    // 1) 고정 벽체 충돌 처리 (외벽은 무조건 강력 차단 / 내부벽은 멈춤 후 반 이상 밀면 옆방 통과!)
    for (let pass = 0; pass < 2; pass++) {
      for (const wall of this.wallColliders) {
        const overlapX = Math.min(wx + hx, wall.maxX) - Math.max(wx - hx, wall.minX);
        const overlapZ = Math.min(wz + hz, wall.maxZ) - Math.max(wz - hz, wall.minZ);
        if (overlapX > 0.004 && overlapZ > 0.004) {
          const wallW = wall.maxX - wall.minX;
          const wallD = wall.maxZ - wall.minZ;
          const pushAlongX = wallW <= wallD ? true : wallD < wallW ? false : overlapX < overlapZ;

          if (pushAlongX) {
            const wasLeft = prevWx <= wall.cx;
            if (wall.isExterior) {
              wx = wasLeft ? wall.minX - hx - pad : wall.maxX + hx + pad;
            } else {
              const crossMargin = Math.min(hx * 0.25, 0.18);
              const crossedRight = wasLeft && wx > wall.cx + crossMargin;
              const crossedLeft = !wasLeft && wx < wall.cx - crossMargin;
              if (crossedRight) wx = wall.maxX + hx + pad;
              else if (crossedLeft) wx = wall.minX - hx - pad;
              else if (wasLeft) wx = wall.minX - hx - pad;
              else wx = wall.maxX + hx + pad;
            }
          } else {
            const wasTop = prevWz <= wall.cz;
            if (wall.isExterior) {
              wz = wasTop ? wall.minZ - hz - pad : wall.maxZ + hz + pad;
            } else {
              const crossMargin = Math.min(hz * 0.25, 0.18);
              const crossedBottom = wasTop && wz > wall.cz + crossMargin;
              const crossedTop = !wasTop && wz < wall.cz - crossMargin;
              if (crossedBottom) wz = wall.maxZ + hz + pad;
              else if (crossedTop) wz = wall.minZ - hz - pad;
              else if (wasTop) wz = wall.minZ - hz - pad;
              else wz = wall.maxZ + hz + pad;
            }
          }
        }
      }

      // 2) 다른 가구·가벽 침범 방지 (높이 Y가 겹치는 경우에만!)
      const myY1 = item.y || 0;
      const myY2 = myY1 + (item.h || 0.8);
      for (const other of this.items) {
        if (other.id === item.id || other.hidden) continue;
        if (other.kind === "door_sliding" || other.kind === "door_swing" || other.kind === "tv") continue;
        const oY1 = other.y || 0;
        const oY2 = oY1 + (other.h || 0.8);
        if (myY2 <= oY1 + 0.05 || myY1 >= oY2 - 0.05) continue; // 상부장 vs 하부장처럼 높이가 다르면 통과!

        const oh = this.getItemFootprintHalf(other);
        const ox = other.x;
        const oz = other.z * fz;
        const oMinX = ox - oh.hx,
          oMaxX = ox + oh.hx,
          oMinZ = oz - oh.hz,
          oMaxZ = oz + oh.hz;

        const overlapX = Math.min(wx + hx, oMaxX) - Math.max(wx - hx, oMinX);
        const overlapZ = Math.min(wz + hz, oMaxZ) - Math.max(wz - hz, oMinZ);
        if (overlapX > 0.008 && overlapZ > 0.008) {
          if (overlapX < overlapZ) {
            wx = wx < ox ? oMinX - hx - pad : oMaxX + hx + pad;
          } else {
            wz = wz < oz ? oMinZ - hz - pad : oMaxZ + hz + pad;
          }
        }
      }

      // 매 패스마다 집 외곽 안쪽으로 다시 강제 고정 (가구 밀림으로 집 밖으로 튕겨나감 방지!)
      const reClamped = this.clampInsideUnit(wx, wz * fz, hx, hz);
      wx = reClamped.x;
      wz = reClamped.z * fz;
    }

    return this.clampInsideUnit(wx, wz * fz, hx, hz);
  }

  // ============================================================
  // 2.6 문 개폐 제어 & 실시간 문 회전반경 간섭 · 생활 동선 체크
  // ============================================================
  toggleAllDoors(openState) {
    const next = typeof openState === "boolean" ? openState : !this.options.doorsOpen;
    this.options.doorsOpen = next;
    this.doorControllers.forEach((d) => (d.isOpen = next));
    this.slidingDoorControllers.forEach((s) => (s.isOpen = next));
    // 양개형 중문이 배치된 경우만 리빌드
    if (this.items.some((x) => !x.hidden && x.kind === "door_swing")) {
      this.rebuildEditableItems();
    }
    return next;
  }

  toggleSlidingDoorById(slideId) {
    const sc = this.slidingDoorControllers.find((s) => s.id === slideId);
    if (!sc) return null;
    sc.isOpen = !sc.isOpen;
    if (this.callbacks.onDoorToggle) {
      this.callbacks.onDoorToggle({ id: sc.id, name: sc.name, isOpen: sc.isOpen });
    }
    return sc;
  }

  toggleDoorById(doorId) {
    const dc = this.doorControllers.find((d) => d.id === doorId);
    if (!dc) return null;
    dc.isOpen = !dc.isOpen;
    if (this.callbacks.onDoorToggle) {
      this.callbacks.onDoorToggle({ id: dc.id, name: dc.name, isOpen: dc.isOpen });
    }
    return dc;
  }

  rebuildFlowCheck() {
    this.disposeGroup(this.flowGroup);
    this.doorInterferences = [];
    this.doorWarnEls.forEach((el) => (el.style.opacity = "0"));

    const g = new THREE.Group();
    this.flowGroup = g;
    const fz = this.options.flippedV ? -1 : 1;

    // 1) 모든 여닫이 문 90° 회전반경 간섭 자동 검사 (항상 계산, showFlowCheck ON일 때 바닥 표시!)
    for (const dc of this.doorControllers) {
      const blockedBy = [];
      for (const it of this.items) {
        if (it.hidden || (it.y || 0) >= 2.0) continue;
        if (it.kind === "door_sliding" || it.kind === "door_swing" || it.kind === "door_room") continue;
        const { hx, hz } = this.getItemFootprintHalf(it);
        const ix1 = it.x - hx,
          ix2 = it.x + hx;
        const iz1 = it.z * fz - hz,
          iz2 = it.z * fz + hz;

        // 원(힌지 중심, 반지름 len-0.06)과 가구 사각형의 최단거리로 정확한 간섭 체크!
        const nearestX = Math.max(ix1, Math.min(dc.hx, ix2));
        const nearestZ = Math.max(iz1, Math.min(dc.hz, iz2));
        const dist = Math.hypot(nearestX - dc.hx, nearestZ - dc.hz);
        // 또한 문이 열리는 사분면(swingBox)과 겹치는지 확인
        const inQuad =
          ix2 > dc.swingBox.minX + 0.04 &&
          ix1 < dc.swingBox.maxX - 0.04 &&
          iz2 > dc.swingBox.minZ + 0.04 &&
          iz1 < dc.swingBox.maxZ - 0.04;

        if (inQuad && dist < dc.len - 0.05) {
          blockedBy.push(it.label || "가구");
        }
      }

      const isBlocked = blockedBy.length > 0;
      if (isBlocked) {
        this.doorInterferences.push({
          doorName: dc.name,
          blockedBy,
          x: (dc.swingBox.minX + dc.swingBox.maxX) / 2,
          z: (dc.swingBox.minZ + dc.swingBox.maxZ) / 2
        });
      }

      if (this.options.showFlowCheck) {
        const col = isBlocked ? 0xe11d48 : 0x16a34a;
        const sector = new THREE.Mesh(
          new THREE.CircleGeometry(dc.len, 24, dc.arcStart, Math.PI / 2),
          new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: isBlocked ? 0.38 : 0.22, side: THREE.DoubleSide })
        );
        sector.rotation.x = -Math.PI / 2;
        sector.position.set(dc.hx, 0.032, dc.hz);
        g.add(sector);

        const rim = new THREE.Mesh(
          new THREE.RingGeometry(dc.len - 0.04, dc.len, 24, 1, dc.arcStart, Math.PI / 2),
          new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
        );
        rim.rotation.x = -Math.PI / 2;
        rim.position.set(dc.hx, 0.035, dc.hz);
        g.add(rim);
      }
    }

    // 2) 주요 생활 동선 라인 (현관→복도→거실→주방→각 방 & 캣존)
    if (this.options.showFlowCheck) {
      const flowPaths = [
        // 귀가 메인 동선 (현관 -> 전실 -> 중문 -> 복도 -> 거실 중앙)
        [[575, 275], [560, 336], [468, 342], [402, 348], [315, 372]],
        // 주방·다이닝 & 침실2 동선
        [[402, 348], [435, 420], [505, 420], [470, 488]],
        // 안방 & 북측방 & 공용욕실 동선
        [[402, 348], [402, 285], [375, 275]],
        [[402, 285], [435, 285]],
        [[402, 348], [402, 470], [375, 470]],
        // 거실 -> 캣도어 -> 발코니 동선
        [[315, 372], [230, 420], [230, 465], [230, 535]]
      ];

      for (const pts of flowPaths) {
        const vecs = pts.map(([px, py]) => new THREE.Vector3(this.wx(px), 0.04, this.wz(py)));
        const curve = new THREE.CatmullRomCurve3(vecs);
        const tube = new THREE.Mesh(
          new THREE.TubeGeometry(curve, 24, 0.045, 6, false),
          new THREE.MeshBasicMaterial({ color: 0x2563eb, transparent: true, opacity: 0.55 })
        );
        g.add(tube);
      }
      this.scene.add(g);
    }

    if (this.callbacks.onFlowStatus) {
      this.callbacks.onFlowStatus({
        showFlowCheck: this.options.showFlowCheck,
        interferences: this.doorInterferences.slice()
      });
    }
  }

  clearSelectionHelper() {
    if (this.selectionHelper) {
      this.scene.remove(this.selectionHelper);
      this.selectionHelper.geometry?.dispose();
      this.selectionHelper.material?.dispose();
      this.selectionHelper = null;
    }
    this.clearClearanceLines();
  }

  clearClearanceLines() {
    this.disposeGroup(this.clearanceGroup);
    this.clearanceGroup = null;
    this.clearanceData = [];
    this.clearanceBadgeEls.forEach((el) => (el.style.opacity = "0"));
  }

  // 실시간 4방향 벽 여유 간격 CAD 치수선 계산 (선택/드래그 시 자동 표시!)
  updateClearanceLines() {
    this.clearClearanceLines();
    if (!this.options.editMode || !this.selectedId) return;
    const grp = this.itemMeshMap.get(this.selectedId);
    if (!grp) return;

    const box = new THREE.Box3().setFromObject(grp);
    if (box.isEmpty()) return;

    const wallsX = ROOM_WALL_LINES_X.map((px) => this.wx(px)).sort((a, b) => a - b);
    const wallsZ = ROOM_WALL_LINES_Y.map((py) => this.wz(py)).sort((a, b) => a - b);

    const cx = (box.min.x + box.max.x) / 2;
    const cz = (box.min.z + box.max.z) / 2;

    const nearestLeft = wallsX.filter((w) => w <= box.min.x + 0.01).pop();
    const nearestRight = wallsX.find((w) => w >= box.max.x - 0.01);
    const nearestTop = wallsZ.filter((w) => w <= box.min.z + 0.01).pop();
    const nearestBottom = wallsZ.find((w) => w >= box.max.z - 0.01);

    const g = new THREE.Group();
    this.clearanceGroup = g;
    const yLine = 0.06;

    const addSeg = (ax, az, bx, bz) => {
      const distM = Math.hypot(bx - ax, bz - az);
      const distCm = Math.round(distM * 100);
      if (distCm < 4 || distCm > 450) return;
      const col = distCm >= 90 ? 0x16a34a : distCm >= 60 ? 0xd97706 : 0xe11d48;
      const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(ax, yLine, az), new THREE.Vector3(bx, yLine, bz)]);
      g.add(new THREE.Line(geo, new THREE.LineBasicMaterial({ color: col })));
      this.clearanceData.push({
        mx: (ax + bx) / 2,
        my: yLine + 0.06,
        mz: (az + bz) / 2,
        cm: distCm,
        cls: distCm >= 90 ? "ok" : distCm >= 60 ? "warn" : "tight"
      });
    };

    if (nearestLeft !== undefined) addSeg(nearestLeft, cz, box.min.x, cz);
    if (nearestRight !== undefined) addSeg(box.max.x, cz, nearestRight, cz);
    if (nearestTop !== undefined) addSeg(cx, nearestTop, cx, box.min.z);
    if (nearestBottom !== undefined) addSeg(cx, box.max.z, cx, nearestBottom);

    this.scene.add(g);
  }

  updateSelectionHelper() {
    this.clearSelectionHelper();
    if (!this.options.editMode || !this.selectedId) return;
    const grp = this.itemMeshMap.get(this.selectedId);
    if (!grp) return;
    const item = this.items.find((x) => x.id === this.selectedId);
    const col = item && item.structural ? 0xc84b31 : item && item.locked ? 0x6b7280 : 0xd97706;
    const helper = new THREE.BoxHelper(grp, col);
    this.selectionHelper = helper;
    this.scene.add(helper);
    this.updateClearanceLines();
  }

  // ============================================================
  // 3. 2-Point Distance Ruler (📏 실측 자)
  // ============================================================
  rebuildMeasureVisual() {
    this.disposeGroup(this.measureGroup);
    if (!this.measurePtA) return;
    const g = new THREE.Group();
    this.measureGroup = g;

    const pinMat = new THREE.MeshBasicMaterial({ color: 0xe11d48 });
    const pinA = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 12), pinMat);
    pinA.position.set(this.measurePtA.x, 0.08, this.measurePtA.z);
    g.add(pinA);

    if (this.measurePtB) {
      const pinB = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 12), pinMat);
      pinB.position.set(this.measurePtB.x, 0.08, this.measurePtB.z);
      g.add(pinB);

      const lineGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(this.measurePtA.x, 0.09, this.measurePtA.z),
        new THREE.Vector3(this.measurePtB.x, 0.09, this.measurePtB.z)
      ]);
      const line = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: 0xe11d48, linewidth: 2 }));
      g.add(line);
    }
    this.scene.add(g);
  }

  clearMeasure() {
    this.measurePtA = null;
    this.measurePtB = null;
    this.disposeGroup(this.measureGroup);
    if (this.measureBadgeEl) this.measureBadgeEl.style.opacity = "0";
    if (this.callbacks.onMeasure) this.callbacks.onMeasure(null);
  }

  // ============================================================
  // 4. Pointer Raycast Selection, Floor Drag & Ruler Clicks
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
    if (ev.button === 2) {
      this.rightDownClient = { x: ev.clientX, y: ev.clientY };
      return;
    }
    if (ev.button !== undefined && ev.button !== 0 && ev.pointerType === "mouse") return;
    this.pointerDownClient = { x: ev.clientX, y: ev.clientY };

    // 1인칭 FPS 모드:
    // - PC 마우스: 클릭하면 FPS 포인터 잠금 진입 (클릭 없이 마우스만으로 360° 시점 회전! 이미 잠금 상태면 조준점 앞 문 열기/닫기)
    // - 모바일 터치: 손가락 드래그로 자연스러운 시점 회전
    if (this.options.fpMode) {
      if (ev.pointerType !== "touch") {
        if (this.fpPointerLocked) {
          this.interactDoorAtNDC(0, 0, 3.6);
          return;
        }
        this.requestFPLock();
        return;
      }
      this.fpLooking = true;
      this.fpLastPtr = { x: ev.clientX, y: ev.clientY };
      return;
    }

    // 조감도 모드에서 문(여닫이문 + 3연동 슬라이드 중문) 클릭 시 개별 문 열기/닫기!
    if (!this.options.editMode && !this.options.measureMode) {
      const ndc = this.getPointerNDC(ev);
      if (this.interactDoorAtNDC(ndc.x, ndc.y)) return;
    }

    // 2-point ruler mode
    if (this.options.measureMode) {
      const ndc = this.getPointerNDC(ev);
      this.pointer.set(ndc.x, ndc.y);
      this.raycaster.setFromCamera(this.pointer, this.camera);
      const hit = new THREE.Vector3();
      if (this.raycaster.ray.intersectPlane(this.dragPlane, hit)) {
        const step = this.options.snapStep || 0.01;
        const pt = { x: snapVal(hit.x, step), z: snapVal(hit.z, step) };
        if (!this.measurePtA || (this.measurePtA && this.measurePtB)) {
          this.measurePtA = pt;
          this.measurePtB = null;
          this.rebuildMeasureVisual();
          if (this.callbacks.onMeasure) this.callbacks.onMeasure({ state: "first", distCm: 0 });
        } else {
          this.measurePtB = pt;
          this.rebuildMeasureVisual();
          const distM = Math.hypot(this.measurePtB.x - this.measurePtA.x, this.measurePtB.z - this.measurePtA.z);
          if (this.callbacks.onMeasure) this.callbacks.onMeasure({ state: "done", distCm: Math.round(distM * 100) });
        }
      }
      return;
    }

    if (!this.options.editMode || !this.editableGroup) return;

    const ndc = this.getPointerNDC(ev);
    this.pointer.set(ndc.x, ndc.y);
    this.raycaster.setFromCamera(this.pointer, this.camera);

    const hits = this.raycaster.intersectObjects(this.editableGroup.children, true);
    if (hits.length > 0) {
      const hitId = this.findItemIdFromObject(hits[0].object);
      if (hitId) {
        this.selectItem(hitId);
        const item = this.items.find((x) => x.id === hitId);
        if (item && !item.locked && !item.structural) {
          const planeHit = new THREE.Vector3();
          if (this.raycaster.ray.intersectPlane(this.dragPlane, planeHit)) {
            const fz = this.options.flippedV ? -1 : 1;
            this.draggingItemId = hitId;
            this.dragOffset.set(item.x - planeHit.x, 0, item.z * fz - planeHit.z);
            this.didMoveDrag = false;
            this.controls.enabled = false;
            this.renderer.domElement.style.cursor = "move";
          }
        }
      }
    }
  }

  handlePointerMove(ev) {
    // FPS 포인터 잠금 시: 클릭 없이 마우스 이동만으로 즉시 360° 시점 회전! (오른쪽 이동→오른쪽 보기, 위→위 보기)
    if (this.options.fpMode && this.fpPointerLocked) {
      const dx = Math.max(-120, Math.min(120, ev.movementX || 0));
      const dy = Math.max(-120, Math.min(120, ev.movementY || 0));
      this.fpYaw -= dx * 0.0024;
      this.fpPitch = Math.max(-1.25, Math.min(1.15, this.fpPitch - dy * 0.0022));
      return;
    }
    // 모바일 터치 드래그 시점 회전 (자연스러운 FPS 방향)
    if (this.options.fpMode && this.fpLooking) {
      const dx = ev.clientX - this.fpLastPtr.x;
      const dy = ev.clientY - this.fpLastPtr.y;
      this.fpLastPtr = { x: ev.clientX, y: ev.clientY };
      this.fpYaw -= dx * 0.0045;
      this.fpPitch = Math.max(-1.2, Math.min(1.1, this.fpPitch - dy * 0.0038));
      return;
    }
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
    const step = this.options.snapStep;
    const rawX = snapVal(Math.max(-6.4, Math.min(6.6, planeHit.x + this.dragOffset.x)), step);
    const rawZ = snapVal(Math.max(-6.0, Math.min(6.0, (planeHit.z + this.dragOffset.z) * fz)), step);
    const resolved = this.resolveItemCollision(item, rawX, rawZ);

    if (resolved.x !== item.x || resolved.z !== item.z) {
      item.x = resolved.x;
      item.z = resolved.z;
      grp.position.x = resolved.x;
      grp.position.z = resolved.z * fz;
      this.didMoveDrag = true;
      if (this.selectionHelper) this.selectionHelper.update();
      this.updateClearanceLines();
      if (this.options.showFlowCheck) this.rebuildFlowCheck();
    }
  }

  handlePointerUp(ev) {
    if (this.fpLooking) {
      this.fpLooking = false;
      if (this.renderer) this.renderer.domElement.style.cursor = "grab";
      return;
    }
    if (this.draggingItemId) {
      const moved = this.didMoveDrag;
      this.draggingItemId = null;
      this.didMoveDrag = false;
      this.controls.enabled = true;
      this.renderer.domElement.style.cursor = this.options.editMode ? "pointer" : "grab";
      if (moved) this.emitChange(true);
      return;
    }

    if (this.options.editMode && !this.options.measureMode && ev.target === this.renderer.domElement) {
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

  handleContextMenu(ev) {
    ev.preventDefault();
    if (!this.callbacks.onContextMenu || !this.editableGroup) return;
    // Allow normal OrbitControls right-drag panning if mouse moved > 6px
    const moved = Math.hypot(ev.clientX - this.rightDownClient.x, ev.clientY - this.rightDownClient.y);
    if (moved > 6) return;

    const ndc = this.getPointerNDC(ev);
    this.pointer.set(ndc.x, ndc.y);
    this.raycaster.setFromCamera(this.pointer, this.camera);

    const hits = this.raycaster.intersectObjects(this.editableGroup.children, true);
    if (hits.length > 0) {
      const hitId = this.findItemIdFromObject(hits[0].object);
      if (hitId) {
        const item = this.items.find((x) => x.id === hitId);
        if (item) {
          this.callbacks.onContextMenu({
            type: "item",
            item: { ...item },
            clientX: ev.clientX,
            clientY: ev.clientY
          });
          return;
        }
      }
    }

    const planeHit = new THREE.Vector3();
    if (this.raycaster.ray.intersectPlane(this.dragPlane, planeHit)) {
      this.callbacks.onContextMenu({
        type: "floor",
        worldX: planeHit.x,
        worldZ: planeHit.z,
        clientX: ev.clientX,
        clientY: ev.clientY
      });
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

  addItemAt(templateKey, worldX, worldZ) {
    const tpl = ITEM_TEMPLATES[templateKey] || ITEM_TEMPLATES.wall;
    const fz = this.options.flippedV ? -1 : 1;
    const step = this.options.snapStep || 0.05;
    const item = {
      id: `it-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      ...tpl,
      x: snapVal(worldX, step),
      z: snapVal(worldZ * fz, step),
      locked: false,
      structural: false,
      hidden: false
    };
    const { hx, hz } = this.getItemFootprintHalf(item);
    const clamped = this.clampInsideUnit(item.x, item.z, hx, hz);
    item.x = clamped.x;
    item.z = clamped.z;
    this.items.push(item);
    this.selectedId = item.id;
    this.rebuildEditableItems();
    this.emitChange(true);
    return item;
  }

  addItem(templateKey) {
    const tx = this.controls ? this.controls.target.x : -0.5;
    const tz = this.controls ? this.controls.target.z : 0;
    return this.addItemAt(templateKey, tx, tz);
  }

  updateItemById(id, patch, pushUndo = true) {
    const item = this.items.find((x) => x.id === id);
    if (!item) return;
    Object.assign(item, patch);
    if ("x" in patch || "z" in patch || "w" in patch || "d" in patch || "rotY" in patch) {
      const { hx, hz } = this.getItemFootprintHalf(item);
      const clamped = this.clampInsideUnit(item.x, item.z, hx, hz);
      item.x = clamped.x;
      item.z = clamped.z;
    }
    this.rebuildEditableItems();
    this.emitChange(pushUndo);
  }

  updateSelected(patch, pushUndo = true) {
    if (!this.selectedId) return;
    this.updateItemById(this.selectedId, patch, pushUndo);
  }

  nudgeSelected(screenDx, screenDz) {
    if (!this.selectedId) return;
    const item = this.items.find((x) => x.id === this.selectedId);
    if (!item || item.locked || item.structural) return;
    const fz = this.options.flippedV ? -1 : 1;
    const candX = Number((item.x + screenDx).toFixed(2));
    const candZ = Number((item.z + screenDz * fz).toFixed(2));
    const resolved = this.resolveItemCollision(item, candX, candZ);
    item.x = resolved.x;
    item.z = resolved.z;
    this.rebuildEditableItems();
    this.emitChange(true);
  }

  rotateSelected(deltaDeg) {
    if (!this.selectedId) return;
    const item = this.items.find((x) => x.id === this.selectedId);
    if (!item || item.locked || item.structural) return;
    item.rotY = ((Math.round(item.rotY || 0) + deltaDeg) % 360 + 360) % 360;
    const { hx, hz } = this.getItemFootprintHalf(item);
    const clamped = this.clampInsideUnit(item.x, item.z, hx, hz);
    item.x = clamped.x;
    item.z = clamped.z;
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
      x: Number((item.x + 0.35).toFixed(2)),
      z: Number((item.z + 0.35).toFixed(2)),
      locked: false,
      structural: false,
      hidden: false
    };
    const { hx, hz } = this.getItemFootprintHalf(copy);
    const clamped = this.clampInsideUnit(copy.x, copy.z, hx, hz);
    copy.x = clamped.x;
    copy.z = clamped.z;
    this.items.push(copy);
    this.selectedId = copy.id;
    this.rebuildEditableItems();
    this.emitChange(true);
  }

  deleteItemById(id) {
    const item = this.items.find((x) => x.id === id);
    if (!item || item.structural || item.locked) return false;
    this.items = this.items.filter((x) => x.id !== id);
    if (this.selectedId === id) this.selectedId = null;
    this.rebuildEditableItems();
    this.emitChange(true);
    return true;
  }

  // 가장 가까운 벽면에 0cm 밀착 스냅 (CAD 정렬 유틸)
  snapSelectedToNearestWall() {
    if (!this.selectedId) return false;
    const item = this.items.find((x) => x.id === this.selectedId);
    const grp = this.itemMeshMap.get(this.selectedId);
    if (!item || !grp || item.locked || item.structural) return false;

    const box = new THREE.Box3().setFromObject(grp);
    const halfX = (box.max.x - box.min.x) / 2;
    const halfZ = (box.max.z - box.min.z) / 2;
    const fz = this.options.flippedV ? -1 : 1;
    const wallsX = ROOM_WALL_LINES_X.map((px) => this.wx(px));
    const wallsZ = ROOM_WALL_LINES_Y.map((py) => this.wz(py));

    let best = { dist: Infinity, axis: null, val: 0 };
    for (const wx of wallsX) {
      const dL = Math.abs(box.min.x - (wx + WALL_THICK / 2));
      if (dL < best.dist) best = { dist: dL, axis: "x", val: wx + WALL_THICK / 2 + halfX };
      const dR = Math.abs(box.max.x - (wx - WALL_THICK / 2));
      if (dR < best.dist) best = { dist: dR, axis: "x", val: wx - WALL_THICK / 2 - halfX };
    }
    for (const wz of wallsZ) {
      const dT = Math.abs(box.min.z - (wz + WALL_THICK / 2));
      if (dT < best.dist) best = { dist: dT, axis: "z", val: (wz + WALL_THICK / 2 + halfZ) * fz };
      const dB = Math.abs(box.max.z - (wz - WALL_THICK / 2));
      if (dB < best.dist) best = { dist: dB, axis: "z", val: (wz - WALL_THICK / 2 - halfZ) * fz };
    }

    if (best.axis === "x") item.x = Number(best.val.toFixed(2));
    else if (best.axis === "z") item.z = Number(best.val.toFixed(2));
    else return false;

    const { hx, hz } = this.getItemFootprintHalf(item);
    const clamped = this.clampInsideUnit(item.x, item.z, hx, hz);
    item.x = clamped.x;
    item.z = clamped.z;

    this.rebuildEditableItems();
    this.emitChange(true);
    return true;
  }

  captureSnapshotDataUrl() {
    if (!this.renderer || !this.scene || !this.camera) return null;
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL("image/png");
  }

  deleteSelected() {
    if (!this.selectedId) return false;
    return this.deleteItemById(this.selectedId);
  }

  // Labels & Floating CAD Badges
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

    // 내력벽 · 거실 못나니 기둥 구조 표시 라벨
    this.structLabelEls = STRUCTURAL_LABELS.map((item) => {
      const el = document.createElement("div");
      el.className = "v3d-struct-label";
      el.textContent = item.text;
      this.labelLayer.appendChild(el);
      return { item, el };
    });

    // Measure floating distance badge
    this.measureBadgeEl = document.createElement("div");
    this.measureBadgeEl.className = "v3d-cad-badge measure";
    this.measureBadgeEl.style.opacity = "0";
    this.labelLayer.appendChild(this.measureBadgeEl);

    // Selected object floating CAD dimension badge
    this.selBadgeEl = document.createElement("div");
    this.selBadgeEl.className = "v3d-cad-badge sel";
    this.selBadgeEl.style.opacity = "0";
    this.labelLayer.appendChild(this.selBadgeEl);

    // 4-direction CAD clearance badges
    this.clearanceBadgeEls = [];
    for (let i = 0; i < 4; i++) {
      const cel = document.createElement("div");
      cel.className = "v3d-clear-badge";
      cel.style.opacity = "0";
      this.labelLayer.appendChild(cel);
      this.clearanceBadgeEls.push(cel);
    }

    // Door swing interference warning badges
    this.doorWarnEls = [];
    for (let i = 0; i < 6; i++) {
      const wel = document.createElement("div");
      wel.className = "v3d-cad-badge measure";
      wel.style.opacity = "0";
      this.labelLayer.appendChild(wel);
      this.doorWarnEls.push(wel);
    }

    // 1st-person minimap radar HUD
    const radar = document.createElement("div");
    radar.className = "v3d-fp-radar";
    radar.style.display = "none";
    radar.innerHTML = `
      <svg viewBox="175 170 460 435" width="118" height="112">
        <rect x="207" y="179" width="171" height="116" fill="#E8E1D5" stroke="#5A534B" stroke-width="4" />
        <rect x="187" y="295" width="247" height="153" fill="#EFEAE2" stroke="#5A534B" stroke-width="4" />
        <rect x="434" y="370" width="184" height="116" fill="#EFEAE2" stroke="#5A534B" stroke-width="4" />
        <rect x="434" y="307" width="68" height="63" fill="#EFEAE2" stroke="#5A534B" stroke-width="4" />
        <rect x="502" y="272" width="116" height="98" fill="#D4D2CE" stroke="#5A534B" stroke-width="4" />
        <rect x="428" y="237" width="98" height="70" fill="#DDE6EB" stroke="#5A534B" stroke-width="4" />
        <rect x="207" y="448" width="48" height="144" fill="#DCDAD6" stroke="#5A534B" stroke-width="4" />
        <rect x="255" y="448" width="132" height="144" fill="#E8E1D5" stroke="#5A534B" stroke-width="4" />
        <rect x="387" y="503" width="63" height="89" fill="#DDE6EB" stroke="#5A534B" stroke-width="4" />
        <rect x="450" y="486" width="168" height="106" fill="#E8E1D5" stroke="#5A534B" stroke-width="4" />
        <polygon id="v3dRadarCone" points="0,0 0,0 0,0" fill="rgba(37,99,235,0.28)" />
        <circle id="v3dRadarDot" cx="350" cy="360" r="12" fill="#2563EB" stroke="#FFF" stroke-width="4" />
      </svg>
    `;
    this.labelLayer.appendChild(radar);
    this.fpRadarEl = radar;
    this.fpRadarDot = radar.querySelector("#v3dRadarDot");
    this.fpRadarCone = radar.querySelector("#v3dRadarCone");
  }

  projectToScreen(vx, vy, vz, w, h) {
    const v = new THREE.Vector3(vx, vy, vz);
    v.project(this.camera);
    if (v.z > 1) return null;
    return { x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h };
  }

  updateLabels() {
    if (!this.labelLayer || !this.camera || !this.renderer) return;
    const w = this.renderer.domElement.clientWidth;
    const h = this.renderer.domElement.clientHeight;

    // Room labels (1인칭 모드에서는 시야 방해 없도록 자동 숨김)
    for (const { item, el } of this.labelEls) {
      if (!this.options.showLabels || this.options.fpMode) {
        el.style.opacity = "0";
        continue;
      }
      const pt = this.projectToScreen(this.wx(item.px), item.y, this.wz(item.py), w, h);
      if (!pt) {
        el.style.opacity = "0";
      } else {
        el.style.opacity = "1";
        el.style.transform = `translate(-50%, -50%) translate(${pt.x.toFixed(1)}px, ${pt.y.toFixed(1)}px)`;
      }
    }

    // Structural load-bearing wall & protruding pillar labels
    for (const { item, el } of this.structLabelEls) {
      if (!this.options.showStructural || this.options.fpMode) {
        el.style.opacity = "0";
        continue;
      }
      const pt = this.projectToScreen(this.wx(item.px), item.y, this.wz(item.py), w, h);
      if (!pt) {
        el.style.opacity = "0";
      } else {
        el.style.opacity = "1";
        el.style.transform = `translate(-50%, -50%) translate(${pt.x.toFixed(1)}px, ${pt.y.toFixed(1)}px)`;
      }
    }

    // Measure distance badge
    if (this.measureBadgeEl) {
      if (this.measurePtA && this.measurePtB) {
        const mx = (this.measurePtA.x + this.measurePtB.x) / 2;
        const mz = (this.measurePtA.z + this.measurePtB.z) / 2;
        const distCm = Math.round(Math.hypot(this.measurePtB.x - this.measurePtA.x, this.measurePtB.z - this.measurePtA.z) * 100);
        const pt = this.projectToScreen(mx, 0.35, mz, w, h);
        if (pt) {
          this.measureBadgeEl.textContent = `📏 ${distCm} cm (${(distCm / 100).toFixed(2)}m)`;
          this.measureBadgeEl.style.opacity = "1";
          this.measureBadgeEl.style.transform = `translate(-50%, -100%) translate(${pt.x.toFixed(1)}px, ${pt.y.toFixed(1)}px)`;
        } else {
          this.measureBadgeEl.style.opacity = "0";
        }
      } else {
        this.measureBadgeEl.style.opacity = "0";
      }
    }

    // Selected item CAD dimension HUD badge
    if (this.selBadgeEl) {
      const selItem = this.options.editMode && this.selectedId ? this.items.find((x) => x.id === this.selectedId && !x.hidden) : null;
      if (selItem) {
        const fz = this.options.flippedV ? -1 : 1;
        const pt = this.projectToScreen(selItem.x, (selItem.y || 0) + Math.min(selItem.h || 0.8, 2.2) + 0.25, selItem.z * fz, w, h);
        if (pt) {
          const wCm = Math.round((selItem.w || 0.6) * 100);
          const dCm = Math.round((selItem.d || 0.6) * 100);
          const hCm = Math.round((selItem.h || 0.8) * 100);
          this.selBadgeEl.textContent = `${selItem.structural ? "🏛️ 내력/기둥고정 · " : selItem.locked ? "🔒 " : ""}${selItem.label} · ${wCm}×${dCm}×${hCm}cm`;
          this.selBadgeEl.style.opacity = "1";
          this.selBadgeEl.style.transform = `translate(-50%, -100%) translate(${pt.x.toFixed(1)}px, ${pt.y.toFixed(1)}px)`;
        } else {
          this.selBadgeEl.style.opacity = "0";
        }
      } else {
        this.selBadgeEl.style.opacity = "0";
      }
    }

    // 4-direction CAD clearance badges
    for (let i = 0; i < this.clearanceBadgeEls.length; i++) {
      const el = this.clearanceBadgeEls[i];
      const d = this.clearanceData[i];
      if (!d || !this.options.editMode) {
        el.style.opacity = "0";
        continue;
      }
      const pt = this.projectToScreen(d.mx, d.my, d.mz, w, h);
      if (!pt) {
        el.style.opacity = "0";
      } else {
        el.className = `v3d-clear-badge ${d.cls}`;
        el.textContent = `${d.cm}cm`;
        el.style.opacity = "1";
        el.style.transform = `translate(-50%, -50%) translate(${pt.x.toFixed(1)}px, ${pt.y.toFixed(1)}px)`;
      }
    }

    // Door swing interference warning badges
    for (let i = 0; i < this.doorWarnEls.length; i++) {
      const el = this.doorWarnEls[i];
      const warn = this.doorInterferences[i];
      if (!warn || !this.options.showFlowCheck) {
        el.style.opacity = "0";
        continue;
      }
      const pt = this.projectToScreen(warn.x, 0.9, warn.z, w, h);
      if (!pt) {
        el.style.opacity = "0";
      } else {
        el.textContent = `⚠️ ${warn.doorName} 간섭 (${warn.blockedBy[0]})`;
        el.style.opacity = "1";
        el.style.transform = `translate(-50%, -100%) translate(${pt.x.toFixed(1)}px, ${pt.y.toFixed(1)}px)`;
      }
    }

    // 1st-person minimap radar dot & gaze cone
    if (this.fpRadarEl) {
      this.fpRadarEl.style.display = this.options.fpMode ? "block" : "none";
      if (this.options.fpMode && this.fpRadarDot && this.fpRadarCone) {
        const fz = this.options.flippedV ? -1 : 1;
        const px = this.fpPos.x * SCALE + ORIGIN_X;
        const py = (this.fpPos.z * fz) * SCALE + ORIGIN_Y;
        const svgEl = this.fpRadarEl.querySelector("svg");
        if (svgEl) svgEl.style.transform = this.options.flippedV ? "scaleY(-1)" : "none";
        this.fpRadarDot.setAttribute("cx", px.toFixed(1));
        this.fpRadarDot.setAttribute("cy", py.toFixed(1));
        const coneLen = 78;
        const spread = 0.52;
        const a1 = this.fpYaw - spread;
        const a2 = this.fpYaw + spread;
        const x1 = px + -Math.sin(a1) * coneLen;
        const y1 = py + -Math.cos(a1) * fz * coneLen;
        const x2 = px + -Math.sin(a2) * coneLen;
        const y2 = py + -Math.cos(a2) * fz * coneLen;
        this.fpRadarCone.setAttribute("points", `${px.toFixed(1)},${py.toFixed(1)} ${x1.toFixed(1)},${y1.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`);
      }
    }
  }

  setPreset(presetKey) {
    if (this.options.ortho2D) {
      this.setOptions({ ortho2D: false });
    }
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
    const prevBp = this.options.blueprintOpacity;
    const prevMeas = this.options.measureMode;
    const prevStruct = this.options.showStructural;
    const prevFP = this.options.fpMode;
    const prevOrtho = this.options.ortho2D;
    const prevLight = this.options.lighting;
    const prevFlow = this.options.showFlowCheck;
    const prevDrop = this.options.dropCeilingOn;
    const prevFan = this.options.showCeilingFan;
    const prevHour = this.options.sunHour;
    const prevSeason = this.options.sunSeason;
    const prevBearing = this.options.livingBearing;
    const prevExt = this.options.showExterior;
    Object.assign(this.options, partial);

    if (!this.mounted) return;

    if (prevDrop !== this.options.dropCeilingOn || prevFan !== this.options.showCeilingFan || prevOrtho !== this.options.ortho2D) {
      this.rebuildCeiling();
    }
    if (prevExt !== this.options.showExterior || prevOrtho !== this.options.ortho2D) {
      this.rebuildExterior();
      this.applySolarState();
    }
    if (
      prevHour !== this.options.sunHour ||
      prevSeason !== this.options.sunSeason ||
      prevBearing !== this.options.livingBearing ||
      prevFlip !== this.options.flippedV ||
      prevFP !== this.options.fpMode
    ) {
      this.applySolarState();
    }

    if (prevFlow !== this.options.showFlowCheck) {
      this.rebuildFlowCheck();
    }

    // 2D CAD 직교 투영 모드 전환 (왜곡 없는 평면 설계 뷰)
    if (prevOrtho !== this.options.ortho2D) {
      if (this.options.ortho2D) {
        if (this.options.fpMode) this.options.fpMode = false;
        this.camera = this.orthoCamera;
        this.orthoCamera.position.set(0.1, 18, 0.01);
        this.orthoCamera.zoom = 1.08;
        this.orthoCamera.updateProjectionMatrix();
        this.controls.object = this.orthoCamera;
        this.controls.target.set(0.1, 0, 0);
        this.controls.enableRotate = false;
        this.controls.update();
      } else {
        this.camera = this.perspCamera;
        this.controls.object = this.perspCamera;
        this.controls.enableRotate = true;
        this.controls.update();
      }
      this.resize();
    }

    if (prevLight !== this.options.lighting) {
      this.applyLightingPreset(this.options.lighting);
    }

    // 1인칭 사람 눈높이 모드 진입/해제 처리
    if (prevFP !== this.options.fpMode) {
      if (this.options.fpMode) {
        if (this.options.ortho2D) {
          this.options.ortho2D = false;
          this.camera = this.perspCamera;
          this.controls.object = this.perspCamera;
          this.controls.enableRotate = true;
        }
        this.prevOrbitPos.copy(this.perspCamera.position);
        this.prevOrbitTarget.copy(this.controls.target);
        this.prevWallModeBeforeFP = prevWall;
        this.options.wallMode = "full";
        this.controls.enabled = false;
        this.animatingCamera = false;
        this.perspCamera.fov = 64;
        this.perspCamera.updateProjectionMatrix();
        this.teleportFP("living");
        this.rebuildShell();
        this.rebuildEditableItems();
        this.renderer.domElement.style.cursor = "crosshair";
        return;
      } else {
        this.exitFPLock();
        this.options.wallMode = this.prevWallModeBeforeFP || "cutaway";
        this.fpMove = { forward: false, back: false, left: false, right: false, sprint: false };
        this.controls.enabled = true;
        this.perspCamera.fov = 42;
        this.perspCamera.updateProjectionMatrix();
        this.perspCamera.position.copy(this.prevOrbitPos);
        this.controls.target.copy(this.prevOrbitTarget);
        this.controls.update();
        this.rebuildShell();
        this.rebuildEditableItems();
      }
    }

    if (prevFlip !== this.options.flippedV || prevWall !== this.options.wallMode || prevStruct !== this.options.showStructural) {
      this.rebuildShell();
      this.rebuildEditableItems();
    }
    if (prevBp !== this.options.blueprintOpacity || prevFlip !== this.options.flippedV) {
      this.syncBlueprintTransform();
    }
    if (prevFlip !== this.options.flippedV) {
      this.clearMeasure();
      if (this.options.fpMode) this.teleportFP("living");
      else this.setPreset(this.options.activePreset || "overview");
    }
    if (prevMeas !== this.options.measureMode) {
      if (!this.options.measureMode) this.clearMeasure();
      this.renderer.domElement.style.cursor = this.options.measureMode ? "crosshair" : this.options.editMode ? "pointer" : "grab";
    }
    if (prevEdit !== this.options.editMode) {
      if (!this.options.editMode) this.selectItem(null);
      else this.updateSelectionHelper();
      this.renderer.domElement.style.cursor = this.options.measureMode ? "crosshair" : this.options.editMode ? "pointer" : "grab";
    }
  }

  resize() {
    if (!this.container || !this.renderer || !this.perspCamera) return;
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (w < 40 || h < 40) return;
    const aspect = w / h;
    this.perspCamera.aspect = aspect;
    this.perspCamera.updateProjectionMatrix();
    if (this.orthoCamera) {
      const frustum = 7.4;
      this.orthoCamera.left = -frustum * aspect;
      this.orthoCamera.right = frustum * aspect;
      this.orthoCamera.top = frustum;
      this.orthoCamera.bottom = -frustum;
      this.orthoCamera.updateProjectionMatrix();
    }
    this.renderer.setSize(w, h);
  }

  startLoop() {
    const lookTarget = new THREE.Vector3();
    const tick = (now) => {
      this.rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTime) / 1000));
      this.lastFrameTime = now;

      if (this.options.fpMode) {
        const baseSpeed = this.fpMove.sprint ? 4.1 : 2.45;
        const speed = baseSpeed * dt;
        const fwdX = -Math.sin(this.fpYaw);
        const fwdZ = -Math.cos(this.fpYaw);
        const rgtX = Math.cos(this.fpYaw);
        const rgtZ = -Math.sin(this.fpYaw);

        let mx = 0;
        let mz = 0;
        if (this.fpMove.forward) {
          mx += fwdX;
          mz += fwdZ;
        }
        if (this.fpMove.back) {
          mx -= fwdX;
          mz -= fwdZ;
        }
        if (this.fpMove.right) {
          mx += rgtX;
          mz += rgtZ;
        }
        if (this.fpMove.left) {
          mx -= rgtX;
          mz -= rgtZ;
        }
        const mLen = Math.hypot(mx, mz);
        if (mLen > 0.001) {
          const stepX = (mx / mLen) * speed;
          const stepZ = (mz / mLen) * speed;
          // FPS 축별 분리 충돌 (벽 앞에서 자연스럽게 미끄러지고 문은 부드럽게 통과!)
          const candX = this.fpPos.x + stepX;
          if (this.canFPStandAt(candX, this.fpPos.z)) this.fpPos.x = candX;
          const candZ = this.fpPos.z + stepZ;
          if (this.canFPStandAt(this.fpPos.x, candZ)) this.fpPos.z = candZ;
        }
        // Keep eye strictly inside 304 apartment interior polygon (외벽·공용부 이탈 불가)
        const fz = this.options.flippedV ? -1 : 1;
        const fpClamped = this.clampInsideUnit(this.fpPos.x, this.fpPos.z * fz, 0.2, 0.2);
        this.fpPos.x = fpClamped.x;
        this.fpPos.z = fpClamped.z * fz;
        this.fpPos.y = this.options.fpEyeHeight || 1.65;

        const cosP = Math.cos(this.fpPitch);
        const dirX = -Math.sin(this.fpYaw) * cosP;
        const dirY = Math.sin(this.fpPitch);
        const dirZ = -Math.cos(this.fpYaw) * cosP;

        this.camera.position.copy(this.fpPos);
        lookTarget.set(this.fpPos.x + dirX, this.fpPos.y + dirY, this.fpPos.z + dirZ);
        this.camera.lookAt(lookTarget);
      } else {
        if (this.animatingCamera) {
          const t = Math.min(1, (now - this.camStartTime) / this.camDuration);
          const ease = 1 - Math.pow(1 - t, 3);
          this.camera.position.lerpVectors(this.camFromPos, this.camToPos, ease);
          this.controls.target.lerpVectors(this.camFromTarget, this.camToTarget, ease);
          if (t >= 1) this.animatingCamera = false;
        }
        this.controls.update();
      }

      // 부드러운 문 개폐 애니메이션 (여닫이 0° ↔ 86° + 3연동 슬라이드 중문 0 ↔ 1)
      for (const dc of this.doorControllers) {
        const targetRot = dc.isOpen ? dc.openRotY : 0;
        if (Math.abs(dc.curRotY - targetRot) > 0.004) {
          dc.curRotY += (targetRot - dc.curRotY) * Math.min(1, dt * 11);
          dc.pivot.rotation.y = dc.curRotY;
        }
      }
      for (const sc of this.slidingDoorControllers) {
        const targetP = sc.isOpen ? 1 : 0;
        if (Math.abs(sc.progress - targetP) > 0.003) {
          sc.progress += (targetP - sc.progress) * Math.min(1, dt * 10);
          if (Math.abs(sc.progress - targetP) <= 0.003) sc.progress = targetP;
          for (const p of sc.panels) {
            p.group.position.z = p.closedZ + (p.openZ - p.closedZ) * sc.progress;
          }
        }
      }

      // 거실 실링팬 부드러운 저속 회전 애니메이션!
      if (this.ceilingFanRotor) {
        this.ceilingFanRotor.rotation.y += dt * 1.15;
      }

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
  addItemAt: (tpl, wx, wz) => instance.addItemAt(tpl, wx, wz),
  updateSelected: (patch, pushUndo) => instance.updateSelected(patch, pushUndo),
  updateItemById: (id, patch, pushUndo) => instance.updateItemById(id, patch, pushUndo),
  nudgeSelected: (dx, dz) => instance.nudgeSelected(dx, dz),
  rotateSelected: (deg) => instance.rotateSelected(deg),
  duplicateSelected: () => instance.duplicateSelected(),
  deleteSelected: () => instance.deleteSelected(),
  deleteItemById: (id) => instance.deleteItemById(id),
  clearMeasure: () => instance.clearMeasure(),
  snapSelectedToNearestWall: () => instance.snapSelectedToNearestWall(),
  captureSnapshotDataUrl: () => instance.captureSnapshotDataUrl(),
  toggleAllDoors: (openState) => instance.toggleAllDoors(openState),
  teleportFP: (spotKey) => instance.teleportFP(spotKey),
  setFPMove: (dir, active) => instance.setFPMove(dir, active),
  setFPEyeHeight: (m) => instance.setFPEyeHeight(m),
  requestFPLock: () => instance.requestFPLock(),
  exitFPLock: () => instance.exitFPLock(),
  isFPLocked: () => !!instance.fpPointerLocked,
  interactCenterDoor: () => instance.interactDoorAtNDC(0, 0, 3.6),
  createDefaultItems,
  ITEM_TEMPLATES,
  COLOR_PRESETS,
  resolveColorHex
};
