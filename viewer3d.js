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
  bath: { label: "🛁 공용욕실", from: [450, 292], to: [502, 258] }
};

const CAMERA_PRESETS = {
  overview: { label: "전체 조감도", pos: [0.4, 13.8, 11.8], target: [0.1, 0.2, 0.35], keepCameraSide: true },
  top: { label: "탑뷰 (2D설계)", pos: [0.1, 16.4, 0.25], target: [0.1, 0.0, 0.05], keepCameraSide: true },
  living: { label: "거실", pos: [-4.6, 4.3, 4.4], target: [-2.1, 0.65, -0.3] },
  kitchen: { label: "주방·다이닝", pos: [1.5, 4.8, 5.0], target: [3.0, 0.55, 1.1] },
  entry: { label: "전실·복도", pos: [6.6, 5.4, -5.0], target: [3.1, 0.5, -1.1] },
  bath: { label: "공용욕실", pos: [2.6, 4.2, -4.8], target: [1.75, 0.5, -2.75] },
  balcony: { label: "발코니 세탁실", pos: [-7.2, 4.2, 4.8], target: [-4.3, 0.55, 3.2] }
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
  { id: "balcony", text: "⑩ 발코니·세탁", px: 231, py: 520, y: 1.5 },
  { id: "kitchen-boiler", text: "🔥 보일러", px: 608, py: 468, y: 1.7 },
  { id: "common", text: "공용부 (E/V홀)", px: 552, py: 185, y: 0.35, subtle: true }
];

const STRUCTURAL_LABELS = [
  { id: "st-col1", text: "🏛️ 기둥 ① (고정)", px: 241, py: 302, y: 1.6 },
  { id: "st-col2", text: "🏛️ 기둥 ② (고정)", px: 363, py: 302, y: 1.6 },
  { id: "st-wing", text: "🧱 내력벽 (고정)", px: 202, py: 448, y: 1.5 },
  { id: "st-mainwall", text: "🧱 안방 내력벽 (고정)", px: 320, py: 448, y: 1.5 },
  { id: "st-kitchen-pit", text: "🏛️ 설비피트 기둥 (고정)", px: 632, py: 387, y: 1.7 }
];

const ITEM_TEMPLATES = {
  // 건축 · 벽 · 문
  wall: { label: "일반 가벽", cat: "arch", kind: "wall", w: 1.6, d: 0.12, h: 2.2, y: 0, rotY: 0, color: "#E6DFD3", finish: "matte" },
  glass_wall: { label: "유리 파티션", cat: "arch", kind: "wall", w: 1.2, d: 0.06, h: 2.1, y: 0, rotY: 0, color: "#D9E8F2", finish: "glass" },
  door_room: { label: "여닫이 방문", cat: "arch", kind: "door_room", w: 0.85, d: 0.08, h: 2.05, y: 0, rotY: 0, color: "#F4EFE7", finish: "satin" },
  door_sliding: { label: "원슬라이딩 중문", cat: "arch", kind: "door_sliding", w: 0.1, d: 1.46, h: 2.08, y: 0, rotY: 0, color: "#C5A87E", finish: "satin" },
  door_swing: { label: "양개형 중문", cat: "arch", kind: "door_swing", w: 0.1, d: 1.46, h: 2.08, y: 0, rotY: 0, color: "#C5A87E", finish: "satin" },
  pillar: { label: "기둥", cat: "arch", kind: "wall", w: 0.4, d: 0.4, h: 2.3, y: 0, rotY: 0, color: "#E6DFD3", finish: "matte" },
  bathtub: { label: "욕조 (타일마감)", cat: "arch", kind: "bathtub", w: 0.75, d: 1.6, h: 0.54, y: 0, rotY: 0, color: "#E6DFD3", finish: "matte" },
  // 수납 · 주방
  wall_cab: { label: "붙박이·수납장", cat: "storage", kind: "box", w: 1.2, d: 0.55, h: 2.0, y: 0, rotY: 0, color: "#F4EFE7", finish: "matte" },
  upper_cab: { label: "벽부착 상부장", cat: "storage", kind: "box", w: 1.4, d: 0.35, h: 0.7, y: 1.45, rotY: 0, color: "#FFFFFF", finish: "matte" },
  kitchen: { label: "일자 싱크대", cat: "storage", kind: "kitchen", w: 2.4, d: 0.62, h: 0.88, y: 0, rotY: 0, color: "#C29B70", finish: "satin" },
  island: { label: "아일랜드 식탁", cat: "storage", kind: "island", w: 1.6, d: 0.75, h: 0.88, y: 0, rotY: 0, color: "#C29B70", finish: "satin" },
  dishwasher: { label: "LG 식세기 (단올림 30cm)", cat: "storage", kind: "dishwasher", w: 0.6, d: 0.6, h: 1.14, y: 0, rotY: 0, color: "#EBE5DA", finish: "satin" },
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

function createDefaultItems(livingLayout = "B", middleDoor = "sliding") {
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
      label: "복도 풀하이트 붙박이장 (246cm)",
      kind: "box",
      x: pxToX(475),
      z: pyToZ(317),
      w: 2.46,
      d: 0.38,
      h: 2.22,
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
      label: "삼성 비스포크 뚱냉 RF85A91033Y (91×93×185)",
      kind: "appliance",
      x: 4.75,
      z: 0.2,
      w: 0.91,
      d: 0.93,
      h: 1.85,
      y: 0,
      rotY: 0,
      color: "#E8E3DA",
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
    // 공용욕실 아크릴/SMC 욕조 + 600각 포세린 타일 에이프런 마감 (치수·위치 직접 편집 가능!)
    {
      id: "it-bath-tub",
      label: "공용욕실 욕조 (타일마감)",
      kind: "bathtub",
      x: pxToX(508.5),
      z: pyToZ(272),
      w: 0.75,
      d: 1.6,
      h: 0.54,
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
      label: "LG 워시콤보+미니워시 (70×83×135)",
      kind: "washer",
      x: pxToX(230),
      z: pyToZ(568),
      w: 0.7,
      d: 0.83,
      h: 1.35,
      y: 0,
      rotY: 0,
      color: "#E8E3DA",
      finish: "satin"
    },
    {
      id: "it-litter",
      label: "리터로봇4 (북측방)",
      kind: "litter",
      x: pxToX(230),
      z: pyToZ(206),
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
        id: "it-tv-recess-wall",
        label: "기둥사이 TV 반매립 월·히든수납 (PS5·셋탑)",
        kind: "tv_recess_wall",
        x: pxToX(302.5),
        z: pyToZ(303.5),
        w: 2.52,
        d: 0.32,
        h: 2.28,
        y: 0,
        rotY: 0,
        color: "#EAE2D6",
        finish: "matte"
      },
      {
        id: "it-tv-side-cab",
        label: "기둥① 옆 창가 히든 수납장 (102×32)",
        kind: "box",
        x: -4.84,
        z: -2.04,
        w: 1.02,
        d: 0.32,
        h: 2.28,
        y: 0,
        rotY: 0,
        color: "#EAE2D6",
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

  // C안: 원본 도면 기준 주방 베란다 유지(폭 117cm × 길이 270cm) + 삼성 비스포크 뚱냉 RF85A91033Y (91.2×93×185.3cm) 실측 배치!
  if (livingLayout === "C") {
    const sink = items.find((x) => x.id === "it-kitchen-sink");
    if (sink) {
      sink.x = pxToX(498);
      sink.w = 2.95;
    }
    const dining = items.find((x) => x.id === "it-dining");
    if (dining) {
      dining.x = pxToX(515);
      dining.z = pyToZ(440);
    }
    const part = items.find((x) => x.id === "it-partition");
    if (part) {
      // 좌측(x=1.125~2.025m) 90cm 침실2 출입구 확보! 우측은 주방 발코니 분합창/경계벽(x=4.16m)에 밀착!
      part.x = pxToX(528.6);
      part.w = 2.14;
      part.d = 0.56;
    }
    const fridge = items.find((x) => x.id === "it-fridge");
    if (fridge) {
      // 실제 트리비앙 25평 주방 발코니 구조(필립·로운인테리어 사례): 싱크대쪽(북측 전실벽 맞은편) 냉장고 자리!
      fridge.label = "삼성 비스포크 뚱냉 RF85A91033Y (91×93×185)";
      fridge.x = 4.75;
      fridge.z = 0.2;
      fridge.w = 0.91;
      fridge.d = 0.93;
      fridge.h = 1.85;
      fridge.rotY = 0;
      fridge.color = "#E8E3DA";
      fridge.finish = "satin";
    }
    items.push(
      {
        id: "it-kb-fridge-up",
        label: "냉장고 상부장 (발코니 북측)",
        kind: "box",
        x: 4.75,
        z: 0.06,
        w: 0.98,
        d: 0.68,
        h: 0.38,
        y: 1.88,
        rotY: 0,
        color: "#F7F5F0",
        finish: "matte"
      },
      {
        id: "it-kb-floor",
        label: "주방 발코니 타일 바닥 (폭 117cm)",
        kind: "box",
        x: pxToX(594.5),
        z: pyToZ(428),
        w: 1.12,
        d: 2.84,
        h: 0.03,
        y: 0,
        rotY: 0,
        color: "#C9C6C0",
        finish: "matte",
        locked: true
      },
      {
        id: "it-kb-door",
        label: "주방↔발코니 분합창 (2짝 슬라이딩)",
        kind: "door_sliding",
        x: pxToX(571),
        z: pyToZ(428),
        w: 0.12,
        d: 2.8,
        h: 2.12,
        y: 0,
        rotY: 0,
        color: "#E8E4DC",
        finish: "satin"
      },
      {
        id: "it-kb-southwall",
        label: "주방 발코니↔침실2 경계벽",
        kind: "wall",
        x: pxToX(594.5),
        z: pyToZ(486),
        w: 1.16,
        d: 0.14,
        h: 2.25,
        y: 0,
        rotY: 0,
        color: "#ECE6DC",
        finish: "matte"
      },
      {
        id: "it-kb-boiler",
        label: "주방 발코니 벽걸이 보일러",
        kind: "boiler",
        x: 5.03,
        z: 2.31,
        w: 0.44,
        d: 0.26,
        h: 1.92,
        y: 0,
        rotY: 0,
        color: "#F4F2ED",
        finish: "satin"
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
    this.exteriorBlockers = []; // 인접 아파트 동 그림자·일조권 차폐 판정용 메쉬 목록
    this.sunVisualGroup = null;
    this.sunOrbMesh = null;
    this.sunArcLine = null;
    this.skyDomeMat = null;
    this.wallColliders = []; // 고정 건축 벽체 AABB 충돌 박스 목록
    this.doorControllers = []; // 개폐 애니메이션 + 문 간섭 체크용 여닫이 문 목록
    this.slidingDoorControllers = []; // 슬라이드 중문·분합창 부드러운 개폐 애니메이션 목록
    this.furnitureDoorControllers = []; // 붙박이장·신발장·냉장고·세탁기 개폐 애니메이션 목록
    this.furnitureOpenMap = new Map(); // 리빌드 시에도 개별 가구 문 열림 상태 유지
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
      furnDoorsOpen: false, // 붙박이장·신발장·냉장고·세탁기 문 전체 열림 상태
      texturesOn: true, // 레퍼런스 기반 실사 PBR 텍스처(웜스톤 월패널·600각 타일·오크 마루·우드결·패브릭)
      materialTheme: "default", // default(기본 웜스톤·그레이) | bamboo(밤부하우스 우드앤화이트 자재 조합)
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
    this.isMobileDevice = typeof window !== "undefined" && (window.innerWidth <= 820 || (navigator.maxTouchPoints || 0) > 0);
    this._viewW = 640;
    this._viewH = 480;
    this._lastCamSig = "";
    // 30초 시네마틱 자동 홈투어 상태
    this.tourActive = false;
    this.tourElapsed = 0;
    this.tourDuration = 30;
    this.tourCurvePos = null;
    this.tourCurveLook = null;
    this.tourStops = [];
    this.tourPrevWallMode = "cutaway";
    this.tourPrevDoorsOpen = true;
    this.tourPrevFP = false;
    this.tourPrevOrbitPos = new THREE.Vector3();
    this.tourPrevOrbitTarget = new THREE.Vector3();
    this.tourLastEmitTime = 0;
    this.items = createDefaultItems("B", "sliding");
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

    this.perspCamera = new THREE.PerspectiveCamera(42, w / h, 0.1, 380);
    this.perspCamera.position.set(...CAMERA_PRESETS.overview.pos);

    const aspect = w / h;
    const frustum = 7.4;
    this.orthoCamera = new THREE.OrthographicCamera(-frustum * aspect, frustum * aspect, frustum, -frustum, 0.1, 60);
    this.orthoCamera.position.set(0.1, 18, 0.01);
    this.orthoCamera.lookAt(0.1, 0, 0);

    this.camera = this.perspCamera;

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
    this.renderer.setSize(w, h);
    this._viewW = w;
    this._viewH = h;
    // 60FPS 최적화: 모바일 DPR 1.5 / PC 1.75 상한으로 고화질 유지 + GPU 부하 대폭 절감!
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.isMobileDevice ? 1.5 : 1.75));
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
    this.initTextureLibrary();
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
    const shadowRes = this.isMobileDevice ? 1024 : 2048;
    sun.shadow.mapSize.width = shadowRes;
    sun.shadow.mapSize.height = shadowRes;
    sun.shadow.camera.near = 10;
    sun.shadow.camera.far = 230;
    const d = 24;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.03;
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

  // 304호(3층 거실 창문 y=1.2m) 기준 해당 시각 태양광이 인접 15~16층 동(212동 좌측 / 211동 우측 등)에 가려지는지 실제 3D 레이캐스트 판정!
  evaluate304LivingSun(hour, season) {
    const { altDeg, azDeg, altRad } = computeChangwonSun(hour, season);
    if (altDeg <= 0.8) return { status: "night", blocker: null, label: "야간 (일몰)", altDeg, azDeg };

    const dir = this.compassToWorldDir(azDeg);
    // 거실 창문은 -X 방향을 바라봄 → dir.x < -0.08 이어야 거실 정면(남서측)에서 해가 들어옴!
    if (dir.x >= -0.06) {
      return { status: "back", blocker: "221동 후면", label: "후면(주방·동측 채광)", altDeg, azDeg };
    }

    if (this.options.showExterior && this.exteriorBlockers.length > 0) {
      const sunVec = new THREE.Vector3(
        dir.x * Math.cos(altRad),
        Math.sin(altRad),
        dir.z * Math.cos(altRad)
      ).normalize();
      const winOrigin = new THREE.Vector3(this.wx(187) - 0.15, 1.25, this.wz(372));
      const rc = new THREE.Raycaster(winOrigin, sunVec, 1.0, 140);
      const hits = rc.intersectObjects(this.exteriorBlockers, false);
      if (hits.length > 0) {
        const blkName = hits[0].object.userData?.blockLabel || "인접동";
        return { status: "shaded", blocker: blkName, label: `${blkName} 가림(3층 그늘)`, altDeg, azDeg };
      }
    }

    return { status: "direct", blocker: null, label: "직사광선 유입 (정문 트임)", altDeg, azDeg };
  }

  // 선택된 계절의 하루(06:00~20:00, 30분 단위) 304호 3층 거실 일조량 타임라인 계산 (오늘의집 일조 분석 스타일!)
  computeDailySunlightProfile(season = this.options.sunSeason || "spring") {
    const slots = [];
    let directHours = 0;
    let shadedHours = 0;
    let firstDirect = null;
    let lastDirect = null;
    for (let h = 6.0; h <= 20.0; h += 0.5) {
      const ev = this.evaluate304LivingSun(h, season);
      slots.push({ hour: h, status: ev.status, blocker: ev.blocker, label: ev.label });
      if (ev.status === "direct") {
        directHours += 0.5;
        if (firstDirect === null) firstDirect = h;
        lastDirect = h + 0.5;
      } else if (ev.status === "shaded") {
        shadedHours += 0.5;
      }
    }
    const fmtH = (val) => {
      if (val === null) return "--:--";
      const hh = Math.floor(val);
      const mm = Math.round((val - hh) * 60);
      return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
    };
    return {
      season,
      slots,
      directHours,
      shadedHours,
      directWindow: firstDirect !== null ? `${fmtH(firstDirect)}~${fmtH(lastDirect)}` : "없음"
    };
  }

  // 창원 트리비앙 221동 실시간 태양 위치·채광·3층 인접동 그림자·하늘색·태양 궤적 아크 업데이트!
  applySolarState() {
    if (!this.scene || !this.sunLight) return;
    const hour = Number(this.options.sunHour ?? 14.5);
    const season = this.options.sunSeason || "spring";
    const { altDeg, azDeg, altRad } = computeChangwonSun(hour, season);
    const dir = this.compassToWorldDir(azDeg);

    const isNight = altDeg <= 0.5;
    const isGolden = !isNight && altDeg < 18;
    // 태양 광원을 인접 아파트 동(32~65m)보다 훨씬 멀리(115m) 배치해 15~16층 동이 3층 304호에 실제 그림자를 드리우게 함!
    const sunDist = 115;
    const horiz = Math.cos(Math.max(0.06, altRad)) * sunDist;
    const sx = dir.x * horiz;
    const sy = Math.max(4.5, Math.sin(Math.max(0.06, altRad)) * sunDist);
    const sz = dir.z * horiz;

    const shadeInfo = this.evaluate304LivingSun(hour, season);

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
      sunInt = 0.85 + t * 0.65;
      hemiInt = 0.44 + t * 0.28;
      fillInt = 0.2 + t * 0.12;
      exposure = 1.0 + t * 0.04;
    } else {
      const t = Math.min(1, (altDeg - 18) / 45);
      skyHex = this.options.showExterior && !this.options.ortho2D ? (t > 0.5 ? "#A9D3F5" : "#C5DFF6") : "#F3EFE8";
      sunHex = 0xfff8eb;
      sunInt = 1.35 + t * 0.28;
      hemiInt = shadeInfo.status === "shaded" ? 0.62 : 0.72 + t * 0.1;
      fillInt = shadeInfo.status === "shaded" ? 0.26 : 0.32;
      exposure = 1.05;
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
    this.updateSunVisual(sx * 0.85, sy * 0.85, sz * 0.85, altDeg, sunHex, isNight);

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
        isGolden,
        shadeStatus: shadeInfo.status,
        shadeBlocker: shadeInfo.blocker,
        shadeLabel: shadeInfo.label,
        dailyProfile: this.computeDailySunlightProfile(season)
      });
    }
  }

  updateSunVisual(sx, sy, sz, altDeg, sunHex, isNight) {
    this.disposeGroup(this.sunVisualGroup);
    if (!this.scene || this.options.ortho2D) return;
    const g = new THREE.Group();
    this.sunVisualGroup = g;

    const extOn = !!this.options.showExterior;
    // 바깥 전망 ON일 때는 주변 아파트 동(32~68m)보다 훨씬 먼 하늘(반지름 96m)에 태양 궤적 아크와 태양을 배치!
    // → 실제로 태양이 212동·211동 뒤로 숨었다가 정문 트임 사이로 나오는 모습이 완벽하게 보임!
    const arcR = extOn ? 96 : 11.2;
    const cur = computeChangwonSun(this.options.sunHour ?? 14.5, this.options.sunSeason || "spring");
    const cd = this.compassToWorldDir(cur.azDeg);
    const chr = Math.cos(Math.max(0.02, cur.altRad)) * arcR;
    const px = cd.x * chr;
    const py = Math.max(extOn ? 3.0 : 0.8, Math.sin(Math.max(0.02, cur.altRad)) * arcR);
    const pz = cd.z * chr;

    // 1) 조감도에서 하늘 멀리(인접 아파트 동 뒤편!) 그려지는 오늘의 태양 궤적 아크
    if (!this.options.fpMode) {
      const arcPts = [];
      for (let h = 5.5; h <= 19.5; h += 0.3) {
        const s = computeChangwonSun(h, this.options.sunSeason || "spring");
        if (s.altDeg <= 0) continue;
        const d = this.compassToWorldDir(s.azDeg);
        const hr = Math.cos(s.altRad) * arcR;
        arcPts.push(new THREE.Vector3(d.x * hr, Math.sin(s.altRad) * arcR, d.z * hr));
      }
      if (arcPts.length >= 2) {
        const arcCurve = new THREE.CatmullRomCurve3(arcPts);
        const arcTube = new THREE.Mesh(
          new THREE.TubeGeometry(arcCurve, 48, extOn ? 0.36 : 0.055, 6, false),
          new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: extOn ? 0.65 : 0.72, fog: false })
        );
        g.add(arcTube);
      }
    }

    // 2) 단일 태양 구슬 + 후광 + 304호 방향 채광선 (아크와 정확히 일치, 중복 태양 제거!)
    if (!isNight) {
      const sunRad = extOn ? 3.2 : 0.55;
      const orb = new THREE.Mesh(
        new THREE.SphereGeometry(sunRad, 20, 16),
        new THREE.MeshBasicMaterial({ color: extOn ? sunHex : 0xffb703, fog: false })
      );
      orb.position.set(px, py, pz);
      g.add(orb);

      const halo = new THREE.Mesh(
        new THREE.SphereGeometry(sunRad * 1.75, 18, 14),
        new THREE.MeshBasicMaterial({ color: sunHex, transparent: true, opacity: 0.26, fog: false })
      );
      halo.position.copy(orb.position);
      g.add(halo);

      if (!this.options.fpMode) {
        const rayGeo = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(px, py, pz),
          new THREE.Vector3(0, 0.4, 0)
        ]);
        g.add(new THREE.Line(rayGeo, new THREE.LineBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.42, fog: false })));
      }
    }

    this.scene.add(g);
    g.updateMatrixWorld(true);
  }

  createSignTexture(title, sub = "", bg = "#3d352e", fg = "#f8f4ec", accent = "#c86d4d", w = 512, h = 128) {
    const cvs = document.createElement("canvas");
    cvs.width = w;
    cvs.height = h;
    const ctx = cvs.getContext("2d");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, w, Math.max(6, Math.round(h * 0.08)));
    ctx.fillRect(0, h - Math.max(6, Math.round(h * 0.08)), w, Math.max(6, Math.round(h * 0.08)));
    ctx.fillStyle = fg;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    if (sub) {
      ctx.font = `800 ${Math.round(h * 0.34)}px "Noto Sans KR", "Malgun Gothic", sans-serif`;
      ctx.fillText(title, w / 2, h * 0.42);
      ctx.fillStyle = "#e6d8c7";
      ctx.font = `600 ${Math.round(h * 0.2)}px "Noto Sans KR", "Malgun Gothic", sans-serif`;
      ctx.fillText(sub, w / 2, h * 0.74);
    } else {
      ctx.font = `800 ${Math.round(h * 0.44)}px "Noto Sans KR", "Malgun Gothic", sans-serif`;
      ctx.fillText(title, w / 2, h * 0.52);
    }
    const tex = new THREE.CanvasTexture(cvs);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  // 창원 성산구 반림동 트리비앙 221동 304호(3층: 1F·2F 상부 y=0) 실제 단지·정문·조경 전망!
  rebuildExterior() {
    this.disposeGroup(this.exteriorGroup);
    this.exteriorBlockers = [];
    if (!this.scene) return;
    const show = this.options.showExterior && !this.options.ortho2D;
    if (this.studioGroundGroup) this.studioGroundGroup.visible = !show;
    if (!show) {
      this.scene.fog = null;
      return;
    }

    this.scene.fog = new THREE.FogExp2(0xc5dff6, 0.0044);
    const g = new THREE.Group();
    this.exteriorGroup = g;
    const fz = this.options.flippedV ? -1 : 1;
    const floorH = 3.0; // 실제 아파트 층고 약 3.0m
    const groundY = -floorH * 2; // -6.0m → 1층(-6~-3) + 2층(-3~0) + 3층 304호(0~+2.28)!

    // =====================================================================
    // 1) 221동 1층(석재 기단부 + 공동현관) · 2층(204호) · 3층(304호) 입체 외관
    // =====================================================================
    const unitB = this.rectBounds(187, 179, 618, 592);
    const evB = this.rectBounds(378, 76, 735, 272);
    const stone1FMat = new THREE.MeshStandardMaterial({ color: 0x867f75, roughness: 0.88 });
    const stoneTrimMat = new THREE.MeshStandardMaterial({ color: 0x676159, roughness: 0.82 });
    const facade2FMat = new THREE.MeshStandardMaterial({ color: 0xe6dfd3, roughness: 0.84 });
    const slabBandMat = new THREE.MeshStandardMaterial({ color: 0xcfc6b8, roughness: 0.72 });
    const accentTerraMat = new THREE.MeshStandardMaterial({ color: 0xb16347, roughness: 0.74 });
    const lowerGlassMat = new THREE.MeshStandardMaterial({ color: 0x4f687d, roughness: 0.18, metalness: 0.35 });
    const lowerFrameMat = new THREE.MeshStandardMaterial({ color: 0xf4f2ee, roughness: 0.42 });
    const railMetalMat = new THREE.MeshStandardMaterial({ color: 0x62676d, roughness: 0.35, metalness: 0.65 });

    // 1층 본체(석재 마감) + 2층 본체(아이보리 도장)
    this.addBox(g, unitB.w + 0.14, floorH, unitB.d + 0.14, unitB.cx, groundY + floorH * 0.5, unitB.cz, stone1FMat, true, true);
    this.addBox(g, unitB.w + 0.14, floorH - 0.06, unitB.d + 0.14, unitB.cx, -floorH * 0.5 - 0.03, unitB.cz, facade2FMat, true, true);

    // 1층/2층 E/V 홀 · 계단실 코어 타워
    this.addBox(g, evB.w, floorH, evB.d, evB.cx, groundY + floorH * 0.5, evB.cz, stone1FMat, true, true);
    this.addBox(g, evB.w, floorH - 0.06, evB.d, evB.cx, -floorH * 0.5 - 0.03, evB.cz, facade2FMat, true, true);

    // 층간 슬래브 수평 몰딩 띠 (1F 바닥 · 1F/2F 경계 · 2F/3F 경계) → 3층 구조가 한눈에 뚜렷함!
    [-5.92, -3.02, -0.09].forEach((by, i) => {
      const m = i === 0 ? stoneTrimMat : slabBandMat;
      const h = i === 2 ? 0.14 : 0.16;
      this.addBox(g, unitB.w + 0.34, h, unitB.d + 0.34, unitB.cx, by, unitB.cz, m, false, true);
      this.addBox(g, evB.w + 0.22, h, evB.d + 0.22, evB.cx, by, evB.cz, m, false, true);
    });
    // 1층 석재 중간 줄눈 띠
    this.addBox(g, unitB.w + 0.2, 0.06, unitB.d + 0.2, unitB.cx, groundY + 1.55, unitB.cz, stoneTrimMat, false, false);

    // 221동 코너 테라코타 수직 포인트 기둥 (2F/3F 슬래브 하부까지만 올려 E/V홀 바닥 돌출 방지)
    const cornerXs = [unitB.cx - unitB.w / 2 - 0.05, unitB.cx + unitB.w / 2 + 0.05];
    const cornerZs = [unitB.cz - unitB.d / 2 - 0.05, unitB.cz + unitB.d / 2 + 0.05];
    const colH = floorH * 2 - 0.14;
    cornerXs.forEach((cx, xi) => {
      cornerZs.forEach((cz, zi) => {
        const isEvInteriorCorner = xi === 1 && ((fz < 0 && zi === 1) || (fz > 0 && zi === 0));
        if (isEvInteriorCorner) return;
        this.addBox(g, 0.26, colH, 0.26, cx, groundY + colH / 2, cz, accentTerraMat, false, true);
      });
    });

    // 1층 공동현관 필로티 로비 입구 (E/V홀 외측 py=76 방향: 자동유리문 + 캐노피 + 계단)
    const lobbyZ = this.wz(76);
    const lobbyOutZ = this.wz(66) > lobbyZ ? 1 : -1;
    const lobbyCx = this.wx(552);
    this.addBox(g, 2.8, 2.45, 0.18, lobbyCx, groundY + 1.24, lobbyZ + lobbyOutZ * 0.08, new THREE.MeshStandardMaterial({ color: 0x33302d, roughness: 0.4, metalness: 0.5 }), false, false);
    this.addBox(g, 2.35, 2.18, 0.22, lobbyCx, groundY + 1.12, lobbyZ + lobbyOutZ * 0.09, new THREE.MeshStandardMaterial({ color: 0x89aec8, emissive: 0x3a2f22, emissiveIntensity: 0.38, roughness: 0.16 }), false, false);
    this.addBox(g, 0.06, 2.18, 0.24, lobbyCx, groundY + 1.12, lobbyZ + lobbyOutZ * 0.1, new THREE.MeshStandardMaterial({ color: 0x262422 }), false, false);
    // 공동현관 캐노피 차양 & 계단
    this.addBox(g, 3.6, 0.22, 1.5, lobbyCx, groundY + 2.62, lobbyZ + lobbyOutZ * 0.78, new THREE.MeshStandardMaterial({ color: 0x3c3733, roughness: 0.5, metalness: 0.4 }), true, true);
    this.addBox(g, 3.4, 0.18, 1.2, lobbyCx, groundY + 0.09, lobbyZ + lobbyOutZ * 0.65, stoneTrimMat, false, true);

    // 1층(104호) · 2층(204호) 304호와 수직 정렬된 멀티 창호 + 외부 발코니 난간!
    const addLowerStoryWindow = (x1, y1, x2, y2, baseY, panes, outX, outPy) => {
      const ax = this.wx(x1), az = this.wz(y1);
      const bx = this.wx(x2), bz = this.wz(y2);
      const len = Math.hypot(bx - ax, bz - az);
      const dx = bx - ax, dz = bz - az;
      const angle = -Math.atan2(dz, dx);
      const outZWorld = outPy * fz;
      const dot = outX * (-dz / len) + outZWorld * (dx / len);
      const os = dot >= 0 ? 1 : -1;

      const wg = new THREE.Group();
      wg.position.set((ax + bx) / 2, baseY, (az + bz) / 2);
      wg.rotation.y = angle;

      const winW = len - 0.18;
      const winH = 1.68;
      const winY = 1.62;
      const faceZ = os * 0.12;
      // 화이트 창틀 + 유리
      this.addBox(wg, winW + 0.08, winH + 0.08, 0.08, 0, winY, faceZ, lowerFrameMat, false, false);
      this.addBox(wg, winW, winH, 0.09, 0, winY, faceZ + os * 0.01, lowerGlassMat, false, false);
      // 분할 창살 (2~3분할)
      const splits = panes === 3 ? [-0.25, 0.25] : [0];
      splits.forEach((r) => {
        this.addBox(wg, 0.045, winH, 0.11, winW * r, winY, faceZ + os * 0.02, lowerFrameMat, false, false);
      });
      // 외부 난간대 (1층/2층 발코니 느낌)
      const rZ = faceZ + os * 0.1;
      this.addBox(wg, winW + 0.06, 0.032, 0.032, 0, 1.18, rZ, railMetalMat, false, false);
      this.addBox(wg, winW + 0.06, 0.024, 0.024, 0, 0.78, rZ, railMetalMat, false, false);
      const pCount = Math.max(4, Math.floor(winW / 0.34));
      for (let i = 0; i <= pCount; i++) {
        const px = -winW / 2 + (winW * i) / pCount;
        this.addBox(wg, 0.016, 0.42, 0.016, px, 0.98, rZ, railMetalMat, false, false);
      }
      g.add(wg);
    };

    [groundY, -floorH].forEach((by) => {
      // 서측(-X): 거실 확장창 · 발코니창 · 북측방 서창 (unitB 외벽 x=187 면에 3개 베이 전부 깔끔하게 정렬!)
      addLowerStoryWindow(187, 300, 187, 443, by, 3, -1, 0);
      addLowerStoryWindow(187, 456, 187, 584, by, 3, -1, 0);
      addLowerStoryWindow(187, 194, 187, 280, by, 2, -1, 0);
      // 동측(+X): 주방창 · 침실2창 (북측방 y=179 북측 외벽은 원본 도면대로 창문 없는 콘크리트 외벽!)
      addLowerStoryWindow(618, 392, 618, 472, by, 2, 1, 0);
      addLowerStoryWindow(618, 502, 618, 576, by, 2, 1, 0);
    });

    // 계단실 수직 유리띠 (1F~2F E/V 타워)
    this.addBox(g, 1.15, floorH * 1.72, 0.12, this.wx(676), groundY + floorH * 1.05, lobbyZ + lobbyOutZ * 0.06, lowerGlassMat, false, false);

    // 1F · 2F · 3F(304호) 층수 식별 건축 사인패널 (건물 남/북 외벽 코너에 깔끔하게 표기!)
    const floorBadges = [
      { label: "3F · 304호", sub: "우리집", y: 0.72, bg: "#b15335", accent: "#f6d5a3" },
      { label: "2F · 204호", sub: "", y: -1.55, bg: "#4e4942", accent: "#c7bdb0" },
      { label: "1F · 221동", sub: "", y: -4.5, bg: "#3b3732", accent: "#a89f92" }
    ];
    const badgeFaceZ = unitB.cz + (unitB.d / 2 + 0.16);
    const badgeFaceBackZ = unitB.cz - (unitB.d / 2 + 0.16);
    floorBadges.forEach((fb) => {
      const tex = this.createSignTexture(fb.label, fb.sub, fb.bg, "#ffffff", fb.accent, 256, 96);
      const bMat = new THREE.MeshBasicMaterial({ map: tex });
      // 앞·뒤 측면 양쪽에 부착해 어느 방향에서 돌려봐도 1F→2F→3F가 바로 보임!
      const pFront = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 0.54), bMat);
      pFront.position.set(unitB.cx - unitB.w / 2 + 1.1, fb.y, badgeFaceZ);
      g.add(pFront);

      const pBack = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 0.54), bMat);
      pBack.rotation.y = Math.PI;
      pBack.position.set(unitB.cx - unitB.w / 2 + 1.1, fb.y, badgeFaceBackZ);
      g.add(pBack);
    });

    // =====================================================================
    // 2) 트리비앙 단지 지상 녹지 · 중앙 진입도로 · 창원 트리비앙 정문 (-X 정면!)
    // =====================================================================
    const lawn = new THREE.Mesh(
      new THREE.CircleGeometry(175, 56),
      new THREE.MeshStandardMaterial({ color: 0x7e9e66, roughness: 0.96 })
    );
    lawn.rotation.x = -Math.PI / 2;
    lawn.position.y = groundY;
    lawn.receiveShadow = true;
    g.add(lawn);

    const asphaltMat = new THREE.MeshStandardMaterial({ color: 0x565a60, roughness: 0.92 });
    const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0xcfc6b9, roughness: 0.88 });
    const curbMat = new THREE.MeshStandardMaterial({ color: 0xe3ddd2, roughness: 0.8 });
    const laneWhiteMat = new THREE.MeshBasicMaterial({ color: 0xf4f4f0 });
    const laneYellowMat = new THREE.MeshBasicMaterial({ color: 0xf2be42 });

    const addGroundStrip = (w, d, x, z, mat, yOff = 0.03) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, groundY + yOff, z);
      m.receiveShadow = true;
      g.add(m);
    };

    // 221동 앞 보행 광장 & 산책로
    addGroundStrip(5.2, 88, -11.5, 0, sidewalkMat, 0.03);
    addGroundStrip(24, 5.2, 4, lobbyZ + lobbyOutZ * 5.2, sidewalkMat, 0.03);
    addGroundStrip(5.2, 88, 17, 0, sidewalkMat, 0.03);

    // 221동 ↔ 트리비앙 정문 중앙 진입도로 (거실 창문 -X 정면으로 곧게 뻗은 실제 진입로!)
    addGroundStrip(68, 9.2, -48, 0, asphaltMat, 0.04);
    addGroundStrip(66, 2.8, -47, -6.1, sidewalkMat, 0.05);
    addGroundStrip(66, 2.8, -47, 6.1, sidewalkMat, 0.05);
    // 도로 경계석
    this.addBox(g, 66, 0.14, 0.22, -47, groundY + 0.07, -4.65, curbMat, false, true);
    this.addBox(g, 66, 0.14, 0.22, -47, groundY + 0.07, 4.65, curbMat, false, true);
    // 중앙선 점선 & 횡단보도
    for (let dx = -19; dx >= -70; dx -= 5.2) {
      if (Math.abs(dx + 55.5) < 4) continue;
      addGroundStrip(2.6, 0.18, dx, 0, laneYellowMat, 0.055);
    }
    [-19, -48].forEach((cx) => {
      for (let cz = -3.6; cz <= 3.6; cz += 1.2) {
        addGroundStrip(2.2, 0.55, cx, cz, laneWhiteMat, 0.055);
      }
    });

    // 원이대로 6차선 대로 (정문 바깥 x = -80, Z방향으로 가로지름!)
    addGroundStrip(18, 220, -82, 0, asphaltMat, 0.035);
    addGroundStrip(1.4, 220, -82, 0, new THREE.MeshStandardMaterial({ color: 0x5c7f48, roughness: 0.9 }), 0.06);
    for (let dz = -95; dz <= 95; dz += 7) {
      addGroundStrip(0.18, 3.2, -77.2, dz, laneWhiteMat, 0.05);
      addGroundStrip(0.18, 3.2, -86.8, dz, laneWhiteMat, 0.05);
    }

    // =====================================================================
    // 3) 창원 트리비앙 정문 (문주 · 아치 캐노피 · 간판 · 경비실 · 차단기)
    // =====================================================================
    const gateX = -56;
    const gateStoneMat = new THREE.MeshStandardMaterial({ color: 0x615b53, roughness: 0.78 });
    const gateCreamMat = new THREE.MeshStandardMaterial({ color: 0xede6da, roughness: 0.72 });
    const gateRoofMat = new THREE.MeshStandardMaterial({ color: 0x3b3632, roughness: 0.6, metalness: 0.25 });
    const gateTerraMat = new THREE.MeshStandardMaterial({ color: 0xb65d42, roughness: 0.68 });

    // 양측 정문 대형 석재 문주 (z = ±8.2)
    [-8.2, 8.2].forEach((gz) => {
      this.addBox(g, 2.2, 5.4, 2.4, gateX, groundY + 2.7, gz, gateStoneMat, true, true);
      this.addBox(g, 2.45, 0.42, 2.65, gateX, groundY + 5.45, gz, gateCreamMat, false, true);
      // 측면 석축 화단 날개벽
      const wingDir = gz < 0 ? -1 : 1;
      this.addBox(g, 1.3, 1.15, 7.2, gateX, groundY + 0.58, gz + wingDir * 4.8, gateStoneMat, true, true);
      this.addBox(g, 1.45, 0.16, 7.4, gateX, groundY + 1.2, gz + wingDir * 4.8, gateCreamMat, false, true);
    });

    // 정문 대형 아치형 캐노피 지붕 (221동 거실 창밖 정중앙에서 또렷하게 보이는 랜드마크!)
    this.addBox(g, 4.4, 0.72, 20.6, gateX, groundY + 5.75, 0, gateCreamMat, true, true);
    this.addBox(g, 4.7, 0.42, 21.0, gateX, groundY + 6.26, 0, gateTerraMat, true, true);
    this.addBox(g, 3.9, 0.16, 18.8, gateX, groundY + 5.34, 0, gateRoofMat, false, false);

    // 정문 캐노피 '트리비앙 정문 · TRIVIEN' 간판 (221동 방향 +X, 원이대로 방향 -X 양면)
    const gateSignTex = this.createSignTexture("창원 트리비앙 정문", "CHANGWON TRIVIEN · MAIN GATE", "#3a332d", "#fff8ee", "#c46243", 768, 160);
    const gateSignMat = new THREE.MeshBasicMaterial({ map: gateSignTex });
    const signIn = new THREE.Mesh(new THREE.PlaneGeometry(11.4, 1.42), gateSignMat);
    signIn.rotation.y = Math.PI / 2;
    signIn.position.set(gateX + 2.24, groundY + 5.82, 0);
    g.add(signIn);
    const signOut = new THREE.Mesh(new THREE.PlaneGeometry(11.4, 1.42), gateSignMat);
    signOut.rotation.y = -Math.PI / 2;
    signOut.position.set(gateX - 2.24, groundY + 5.82, 0);
    g.add(signOut);

    // 중앙 경비실(안내소) & 입·출차 차단기
    this.addBox(g, 2.3, 0.9, 1.9, gateX, groundY + 0.45, 0, gateStoneMat, true, true);
    this.addBox(g, 2.15, 1.45, 1.75, gateX, groundY + 1.62, 0, new THREE.MeshStandardMaterial({ color: 0x7ba0bd, emissive: 0x3b3020, emissiveIntensity: 0.35, roughness: 0.2 }), false, false);
    this.addBox(g, 2.7, 0.28, 2.3, gateX, groundY + 2.48, 0, gateRoofMat, true, true);
    // 차량 차단기 좌/우 (빨강-흰색 바)
    const barRed = new THREE.MeshStandardMaterial({ color: 0xd9483b, roughness: 0.4 });
    const barWhite = new THREE.MeshStandardMaterial({ color: 0xfafaf8, roughness: 0.4 });
    const barPost = new THREE.MeshStandardMaterial({ color: 0xe59f28, roughness: 0.45 });
    [-1.15, 1.15].forEach((bz) => {
      const dir = bz < 0 ? -1 : 1;
      this.addBox(g, 0.34, 1.05, 0.34, gateX + 0.4, groundY + 0.52, bz, barPost, false, true);
      for (let s = 0; s < 5; s++) {
        this.addBox(g, 0.08, 0.08, 0.62, gateX + 0.4, groundY + 0.92, bz + dir * (0.45 + s * 0.62), s % 2 === 0 ? barRed : barWhite, false, false);
      }
    });

    // =====================================================================
    // 4) 다층 수관 조경수(느티나무·소나무·가로수) · 관목 화단 · 가로등 · 벤치
    //    (정문 시야 z=-7.5..+7.5는 시원하게 열고 양옆을 입체 조경으로 감쌈!)
    // =====================================================================
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x624b3a, roughness: 0.92 });
    const crownPalette = [
      new THREE.MeshStandardMaterial({ color: 0x4b7c43, roughness: 0.86 }),
      new THREE.MeshStandardMaterial({ color: 0x5f914e, roughness: 0.84 }),
      new THREE.MeshStandardMaterial({ color: 0x3b6838, roughness: 0.88 }),
      new THREE.MeshStandardMaterial({ color: 0x76a259, roughness: 0.82 })
    ];
    const pineMat = new THREE.MeshStandardMaterial({ color: 0x2f5a34, roughness: 0.88 });
    const shrubMat = new THREE.MeshStandardMaterial({ color: 0x4f7d41, roughness: 0.9 });
    const flowerMat = new THREE.MeshStandardMaterial({ color: 0xd67c93, roughness: 0.85 });

    const addDetailedTree = (tx, tz, totalH, rad, kind = "leaf", seed = 0) => {
      const trunkH = totalH * 0.52;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.28, trunkH, 7), trunkMat);
      trunk.position.set(tx, groundY + trunkH / 2, tz);
      trunk.castShadow = true;
      g.add(trunk);

      if (kind === "pine") {
        // 한국 아파트 조경 소나무 (3단 층상 수관)
        for (let k = 0; k < 3; k++) {
          const r = rad * (1.05 - k * 0.22);
          const cone = new THREE.Mesh(new THREE.ConeGeometry(r, rad * 0.95, 8), pineMat);
          cone.position.set(tx + (k === 1 ? 0.25 : 0), groundY + trunkH + k * (rad * 0.52) + rad * 0.25, tz);
          g.add(cone);
        }
      } else {
        // 자연스러운 다중 클러스터 활엽수 (느티나무·왕벚나무)
        const baseC = crownPalette[seed % crownPalette.length];
        const hiC = crownPalette[(seed + 1) % crownPalette.length];
        const offsets = [
          [0, 0.45, 0, 0.95, baseC],
          [0.52, 0.22, 0.36, 0.72, hiC],
          [-0.48, 0.26, -0.32, 0.76, baseC],
          [0.24, 0.68, -0.35, 0.66, hiC]
        ];
        offsets.forEach(([ox, oy, oz, sc, mat]) => {
          const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(rad * sc, 1), mat);
          puff.scale.set(1.08, 0.82, 1.08);
          puff.position.set(tx + ox * rad, groundY + trunkH + oy * rad, tz + oz * rad);
          g.add(puff);
        });
      }
    };

    const addShrubRow = (x1, z1, x2, z2, count, withBloom = false) => {
      for (let i = 0; i < count; i++) {
        const t = count === 1 ? 0.5 : i / (count - 1);
        const sx = x1 + (x2 - x1) * t;
        const sz = z1 + (z2 - z1) * t;
        const s = new THREE.Mesh(new THREE.DodecahedronGeometry(0.58 + (i % 2) * 0.12, 1), i % 3 === 0 && withBloom ? flowerMat : shrubMat);
        s.scale.set(1.15, 0.72, 1.15);
        s.position.set(sx, groundY + 0.38, sz);
        g.add(s);
      }
    };

    // 단지 가로등 + 벤치
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x35373a, roughness: 0.45, metalness: 0.5 });
    const lampGlowMat = new THREE.MeshBasicMaterial({ color: 0xfff0cc });
    const benchWoodMat = new THREE.MeshStandardMaterial({ color: 0x9b6e46, roughness: 0.75 });
    const addParkLamp = (lx, lz) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 3.6, 8), poleMat);
      pole.position.set(lx, groundY + 1.8, lz);
      g.add(pole);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), lampGlowMat);
      bulb.position.set(lx, groundY + 3.7, lz);
      g.add(bulb);
    };

    // 진입도로 양옆 가로등 · 벤치 · 관목 화단 (정문까지 정돈된 조경 축선!)
    [-20, -32, -44].forEach((lx) => {
      addParkLamp(lx, -7.6);
      addParkLamp(lx, 7.6);
    });
    [-26, -38].forEach((bx) => {
      this.addBox(g, 1.8, 0.45, 0.55, bx, groundY + 0.25, -8.3, benchWoodMat, false, true);
      this.addBox(g, 1.8, 0.45, 0.55, bx, groundY + 0.25, 8.3, benchWoodMat, false, true);
    });
    addShrubRow(-17, -8.6, -49, -8.6, 14, true);
    addShrubRow(-17, 8.6, -49, 8.6, 14, true);
    addShrubRow(-7.2, -5.0, -7.2, 5.0, 8, true);

    // 3층 창밖 가로수 & 정원수 (정문 시야는 열고 양옆을 풍성하게 액자 프레이밍!)
    const treeSpecs = [
      // 정문 진입도로 양측 가로수 (좌/우 정렬)
      [-18, -10.5, 7.6, 2.2, "leaf"], [-18, 10.5, 7.8, 2.2, "leaf"],
      [-28, -10.8, 8.0, 2.3, "leaf"], [-28, 10.8, 8.2, 2.3, "leaf"],
      [-39, -10.8, 7.8, 2.2, "leaf"], [-39, 10.8, 8.0, 2.2, "leaf"],
      [-49, -11.5, 8.2, 2.4, "pine"], [-49, 11.5, 8.4, 2.4, "pine"],
      // 221동 앞 좌·우 조경 정원 (소나무·느티나무 혼합)
      [-14, -17.5, 8.6, 2.6, "pine"], [-14, 17.5, 8.5, 2.5, "leaf"],
      [-24, -18.5, 9.0, 2.7, "leaf"], [-24, 18.5, 8.8, 2.6, "pine"],
      [-58, -16.5, 8.6, 2.5, "pine"], [-58, 16.5, 8.6, 2.5, "pine"],
      // 원이대로 중앙분리대 & 가로수
      [-71, -18, 8.2, 2.4, "leaf"], [-71, 18, 8.2, 2.4, "leaf"],
      [-82, -26, 7.6, 2.1, "leaf"], [-82, -10, 7.4, 2.0, "leaf"],
      [-82, 10, 7.4, 2.0, "leaf"], [-82, 26, 7.6, 2.1, "leaf"],
      // 동측(+X) 주방·침실2 바깥 단지 공원 조경수
      [15, -8.5, 8.0, 2.3, "leaf"], [16, 7.5, 8.4, 2.4, "pine"],
      [25, -13, 8.8, 2.6, "leaf"], [26, 12, 8.6, 2.5, "leaf"],
      // 북·남측 산책로 수목
      [-3, -19, 8.2, 2.4, "leaf"], [8, -20, 8.4, 2.4, "pine"],
      [-3, 19, 8.2, 2.4, "pine"], [8, 20, 8.5, 2.5, "leaf"]
    ];
    treeSpecs.forEach(([tx, tz, th, rad, kind], idx) => addDetailedTree(tx, tz, th, rad, kind, idx));

    // =====================================================================
    // 5) 주변 트리비앙 아파트 동 (4면 전체 창호 + 1층 석재 + 테라코타 지붕!)
    //    → 절대 민무늬 회색 벽 없음! 정문 축선(-X 중앙) 완전히 열어둠!
    // =====================================================================
    const bldgBodyMat = new THREE.MeshStandardMaterial({ color: 0xebe4d8, roughness: 0.82 });
    const bldgRoofMat = new THREE.MeshStandardMaterial({ color: 0xb85c42, roughness: 0.72 });
    const bldgWinMat = new THREE.MeshStandardMaterial({ color: 0x5c758c, roughness: 0.22, metalness: 0.25 });
    const bldgBandMat = new THREE.MeshStandardMaterial({ color: 0xd7cfc2, roughness: 0.8 });

    const addTrivienBlock = (cx, cz, w, d, floors, rotDeg = 0, blockLabel = "") => {
      const fh = 2.88;
      const bh = floors * fh;
      const blk = new THREE.Group();
      blk.position.set(cx, groundY, cz);
      blk.rotation.y = THREE.MathUtils.degToRad(rotDeg);

      // 1층 석재 기단부 + 본체 (3층 304호 실제 그림자 투사 + 일조권 레이캐스트 차폐 등록!)
      const base1 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, fh, d + 0.2), stone1FMat);
      base1.position.y = fh / 2;
      base1.castShadow = true;
      base1.receiveShadow = true;
      base1.userData.blockLabel = blockLabel;
      blk.add(base1);

      const body = new THREE.Mesh(new THREE.BoxGeometry(w, bh - fh, d), bldgBodyMat);
      body.position.y = fh + (bh - fh) / 2;
      body.castShadow = true;
      body.receiveShadow = true;
      body.userData.blockLabel = blockLabel;
      blk.add(body);

      // 테라코타 2단 지붕 + 옥탑
      const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.7, 1.5, d + 0.7), bldgRoofMat);
      roof.position.y = bh + 0.75;
      roof.castShadow = true;
      roof.userData.blockLabel = blockLabel;
      blk.add(roof);
      const roofTop = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, 1.1, d * 0.72), bldgRoofMat);
      roofTop.position.y = bh + 2.0;
      roofTop.castShadow = true;
      roofTop.userData.blockLabel = blockLabel;
      blk.add(roofTop);

      this.exteriorBlockers.push(base1, body, roof, roofTop);

      // 아파트 상단 외벽 동 번호 표기 (예: 212동, 211동 — 창밖에서 어느 동이 해를 가리는지 바로 식별!)
      if (blockLabel) {
        const numOnly = blockLabel.split(" ")[0];
        const dongTex = this.createSignTexture(numOnly, `${floors}F`, "#3e3731", "#fff9f0", "#c46243", 256, 128);
        const dongMat = new THREE.MeshBasicMaterial({ map: dongTex });
        const signX = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 2.2), dongMat);
        signX.rotation.y = Math.PI / 2;
        signX.position.set(w / 2 + 0.14, Math.min(bh - 3.5, 16.5), 0);
        blk.add(signX);
        const signZ1 = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 2.2), dongMat);
        signZ1.position.set(0, Math.min(bh - 3.5, 16.5), d / 2 + 0.14);
        blk.add(signZ1);
        const signZ2 = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 2.2), dongMat);
        signZ2.rotation.y = Math.PI;
        signZ2.position.set(0, Math.min(bh - 3.5, 16.5), -d / 2 - 0.14);
        blk.add(signZ2);
      }

      // ±Z 면 + ±X 면 4면 전체 층별 창호 & 수평 발코니 띠!
      const isLongZ = d > w;
      for (let f = 1; f < floors; f++) {
        const fy = f * fh + 1.35;
        if (isLongZ) {
          const winX = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, 1.32, d * 0.84), bldgWinMat);
          winX.position.y = fy;
          blk.add(winX);
          const slab = new THREE.Mesh(new THREE.BoxGeometry(w + 0.28, 0.16, d + 0.16), bldgBandMat);
          slab.position.y = f * fh;
          blk.add(slab);
          const winZ = new THREE.Mesh(new THREE.BoxGeometry(w * 0.42, 1.25, d + 0.16), bldgWinMat);
          winZ.position.y = fy;
          blk.add(winZ);
        } else {
          const winZ = new THREE.Mesh(new THREE.BoxGeometry(w * 0.84, 1.32, d + 0.16), bldgWinMat);
          winZ.position.y = fy;
          blk.add(winZ);
          const slab = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, 0.16, d + 0.28), bldgBandMat);
          slab.position.y = f * fh;
          blk.add(slab);
          const winX = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, 1.25, d * 0.42), bldgWinMat);
          winX.position.y = fy;
          blk.add(winX);
        }
      }
      g.add(blk);
    };

    // 카카오 위성지도(kakao-221-sky) + 트리비앙 15~18층 실측 기반 배치!
    // 거실(-X 남서향)에서 정면을 봤을 때:
    //  · 좌측(남측 +Z when fz=-1): 212동(16F)·205동(15F)·213동(16F) → 오전~정오 남쪽 해 가림!
    //  · 중앙(-X 정면): 정문 진입로 22m 폭 시원하게 개방 → 정오~오후 초반 직사광선 유입!
    //  · 우측(서측 -Z when fz=-1): 211동(16F)·204동(15F) → 늦은 오후 서쪽 해 가림!
    addTrivienBlock(-32, -26 * fz, 14, 30, 16, -10 * fz, "212동 (좌측·남)");
    addTrivienBlock(-58, -29 * fz, 14, 28, 15, -6 * fz, "205동 (좌측·남서)");
    addTrivienBlock(-10, -45 * fz, 34, 14, 16, -8 * fz, "213동 (남동)");
    addTrivienBlock(-32, 26 * fz, 14, 30, 16, 10 * fz, "211동 (우측·서)");
    addTrivienBlock(-58, 29 * fz, 14, 28, 15, 6 * fz, "204동 (우측·서)");
    addTrivienBlock(48, -10 * fz, 13, 38, 15, 5 * fz, "222동 (동측)");
    addTrivienBlock(44, 36 * fz, 13, 30, 14, -14 * fz, "227동 (북동)");
    addTrivienBlock(-2, 48 * fz, 34, 13, 15, -10 * fz, "220동 (북측)");

    // 원이대로 건너편 창원스포츠파크 녹지 & 실내수영장/벨로드롬 원경 지붕 실루엣
    const domeMat = new THREE.MeshStandardMaterial({ color: 0xd9dde2, roughness: 0.65 });
    const dome1 = new THREE.Mesh(new THREE.CylinderGeometry(16, 19, 7.5, 20), domeMat);
    dome1.position.set(-116, groundY + 3.5, 16 * fz);
    g.add(dome1);
    const dome2 = new THREE.Mesh(new THREE.CylinderGeometry(13, 16, 6.5, 18), domeMat);
    dome2.position.set(-114, groundY + 3.0, -24 * fz);
    g.add(dome2);

    // 6) 원경 창원 산 능선 (비음산 · 정병산 · 불모산 실루엣)
    const mtnMat = new THREE.MeshBasicMaterial({ color: 0x7b9882, side: THREE.DoubleSide });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const r = 148 + (i % 3) * 10;
      const mh = 22 + (i % 4) * 9;
      const mw = 52 + (i % 3) * 14;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(mw, mh, 5), mtnMat);
      cone.position.set(Math.cos(a) * r, groundY + mh / 2 - 2, Math.sin(a) * r);
      g.add(cone);
    }

    this.scene.add(g);
    g.updateMatrixWorld(true);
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
    g.updateMatrixWorld(true);
  }

  // ============================================================
  // 레퍼런스 기반 고해상도 PBR 텍스처 라이브러리 (웜스톤 월패널·600각 타일·오크 마루·우드결·패브릭·리브드 유리)
  // ============================================================
  initTextureLibrary() {
    this.texLib = {};
    const aniso = Math.min(8, this.renderer?.capabilities?.getMaxAnisotropy?.() || 4);

    const makeTex = (size, drawFn, repeatX = 1, repeatY = 1, isColor = true) => {
      const cvs = document.createElement("canvas");
      cvs.width = size;
      cvs.height = size;
      const ctx = cvs.getContext("2d");
      drawFn(ctx, size);
      const tex = new THREE.CanvasTexture(cvs);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX, repeatY);
      tex.anisotropy = aniso;
      if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
      tex.userData = { shared: true };
      tex.needsUpdate = true;
      return tex;
    };

    // 결정적(시드) 노이즈 유틸
    const hash = (x, y) => {
      const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
      return n - Math.floor(n);
    };

    // 1) 거실·복도 웜스톤 월패널 (ref-living-wall-1.jpg: 회벽 미장 클라우드 + 600mm 세로 음각 라인)
    this.texLib.stoneWall = makeTex(512, (ctx, S) => {
      ctx.fillStyle = "#f2eee7";
      ctx.fillRect(0, 0, S, S);
      // 부드러운 석재 구름결 (라임스톤/스투코 질감)
      for (let i = 0; i < 160; i++) {
        const cx = hash(i, 1) * S;
        const cy = hash(i, 2) * S;
        const r = 28 + hash(i, 3) * 85;
        const v = 224 + Math.round(hash(i, 4) * 24);
        const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
        grad.addColorStop(0, `rgba(${v},${v - 3},${v - 8},0.16)`);
        grad.addColorStop(1, "rgba(242,238,231,0)");
        ctx.fillStyle = grad;
        ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      }
      // 미세 석재 입자
      for (let i = 0; i < 2400; i++) {
        const x = hash(i, 7) * S;
        const y = hash(i, 8) * S;
        const d = hash(i, 9) > 0.5 ? 250 : 214;
        ctx.fillStyle = `rgba(${d},${d - 2},${d - 5},0.18)`;
        ctx.fillRect(x, y, 2, 2);
      }
      // 레퍼런스 시그니처: 세로 음각 라인 (패널 분할 + 3줄 슬림 포인트 라인)
      const drawGroove = (gx, alpha = 0.28) => {
        ctx.fillStyle = `rgba(115,105,94,${alpha})`;
        ctx.fillRect(gx, 0, 2, S);
        ctx.fillStyle = "rgba(255,255,255,0.45)";
        ctx.fillRect(gx + 2, 0, 1.5, S);
      };
      drawGroove(0, 0.26);
      drawGroove(256, 0.22);
      // 3줄 음각 포인트
      drawGroove(380, 0.24);
      drawGroove(392, 0.24);
      drawGroove(404, 0.24);
    }, 1, 1);

    // 2) 거실·복도·주방 600각 아이보리 포세린 스톤 장판/타일 (ref-living-wall-1.jpg & ref-kitchen-1.jpg)
    this.texLib.stoneFloor = makeTex(512, (ctx, S) => {
      ctx.fillStyle = "#ece7df";
      ctx.fillRect(0, 0, S, S);
      const cell = S / 2; // 2x2 타일 = 1.2m x 1.2m (타일 1장 600x600mm!)
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 2; c++) {
          const x0 = c * cell;
          const y0 = r * cell;
          const base = 232 + Math.round((hash(r * 3 + c, 11) - 0.5) * 8);
          ctx.fillStyle = `rgb(${base},${base - 4},${base - 10})`;
          ctx.fillRect(x0 + 2, y0 + 2, cell - 4, cell - 4);
          // 자연스러운 스톤 클라우드 베인
          for (let k = 0; k < 28; k++) {
            const px = x0 + hash(k + r * 31 + c * 7, 13) * cell;
            const py = y0 + hash(k + r * 31 + c * 7, 17) * cell;
            const rad = 18 + hash(k, 19) * 52;
            const v = base + (hash(k, 23) > 0.5 ? 10 : -12);
            const g = ctx.createRadialGradient(px, py, 2, px, py, rad);
            g.addColorStop(0, `rgba(${v},${v - 3},${v - 7},0.16)`);
            g.addColorStop(1, "rgba(235,230,222,0)");
            ctx.fillStyle = g;
            ctx.fillRect(x0 + 2, y0 + 2, cell - 4, cell - 4);
          }
        }
      }
      // 톤온톤 미세 줄눈 (메지)
      ctx.strokeStyle = "rgba(155,146,135,0.42)";
      ctx.lineWidth = 2.5;
      for (let i = 0; i <= 2; i++) {
        const p = i * cell;
        ctx.beginPath();
        ctx.moveTo(p, 0);
        ctx.lineTo(p, S);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, p);
        ctx.lineTo(S, p);
        ctx.stroke();
      }
    }, 1, 1);

    // 3) 침실 내추럴 오크 강마루 (120×1200mm 엇갈림 시공 원목결)
    this.texLib.woodFloor = makeTex(512, (ctx, S) => {
      ctx.fillStyle = "#dfd0bb";
      ctx.fillRect(0, 0, S, S);
      const planks = 6;
      const ph = S / planks;
      for (let r = 0; r < planks; r++) {
        const y0 = r * ph;
        const tone = (hash(r, 31) - 0.5) * 16;
        ctx.fillStyle = `rgb(${Math.round(224 + tone)},${Math.round(207 + tone * 0.9)},${Math.round(184 + tone * 0.8)})`;
        ctx.fillRect(0, y0, S, ph);
        // 결 라인 (나무 섬유결)
        for (let s = 0; s < 36; s++) {
          const sy = y0 + hash(r * 50 + s, 37) * ph;
          const dark = hash(s, 41) > 0.4;
          ctx.fillStyle = dark ? "rgba(150,122,90,0.13)" : "rgba(255,248,236,0.14)";
          ctx.fillRect(0, sy, S, 1.2 + hash(s, 43) * 1.8);
        }
        // 가로 마루 틈새 + 엇갈림 세로 이음매
        ctx.fillStyle = "rgba(118,95,70,0.38)";
        ctx.fillRect(0, y0, S, 1.6);
        const jointX = ((r % 3) * 170 + 64) % S;
        ctx.fillRect(jointX, y0, 1.6, ph);
      }
    }, 1, 1);

    // 4) 전실·발코니 그레이 600각 포세린 스톤 타일 (그레이 현관 레퍼런스!)
    this.texLib.grayTile = makeTex(512, (ctx, S) => {
      ctx.fillStyle = "#989691";
      ctx.fillRect(0, 0, S, S);
      const cell = S / 2;
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 2; c++) {
          const x0 = c * cell;
          const y0 = r * cell;
          const base = 160 + Math.round((hash(r * 5 + c, 53) - 0.5) * 12);
          ctx.fillStyle = `rgb(${base},${base - 1},${base - 4})`;
          ctx.fillRect(x0 + 2, y0 + 2, cell - 4, cell - 4);
          for (let k = 0; k < 34; k++) {
            const px = x0 + hash(k + r * 17 + c * 9, 59) * cell;
            const py = y0 + hash(k + r * 17 + c * 9, 61) * cell;
            const rad = 16 + hash(k, 67) * 56;
            const v = base + (hash(k, 71) > 0.5 ? 16 : -18);
            const g = ctx.createRadialGradient(px, py, 2, px, py, rad);
            g.addColorStop(0, `rgba(${v},${v},${v - 2},0.22)`);
            g.addColorStop(1, "rgba(155,153,148,0)");
            ctx.fillStyle = g;
            ctx.fillRect(x0 + 2, y0 + 2, cell - 4, cell - 4);
          }
        }
      }
      ctx.strokeStyle = "rgba(80,78,74,0.55)";
      ctx.lineWidth = 3;
      for (let i = 0; i <= 2; i++) {
        const p = i * cell;
        ctx.beginPath();
        ctx.moveTo(p, 0);
        ctx.lineTo(p, S);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, p);
        ctx.lineTo(S, p);
        ctx.stroke();
      }
    }, 1, 1);

    // 5) 욕실 베이지 600각 포세린 타일 (ref-bath-sit-shower.jpg!)
    this.texLib.bathTile = makeTex(512, (ctx, S) => {
      ctx.fillStyle = "#d8ccb9";
      ctx.fillRect(0, 0, S, S);
      const cell = S / 2;
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 2; c++) {
          const x0 = c * cell;
          const y0 = r * cell;
          const base = 216 + Math.round((hash(r * 7 + c, 73) - 0.5) * 10);
          ctx.fillStyle = `rgb(${base},${base - 11},${base - 26})`;
          ctx.fillRect(x0 + 2, y0 + 2, cell - 4, cell - 4);
          for (let k = 0; k < 26; k++) {
            const px = x0 + hash(k + r * 19 + c * 5, 79) * cell;
            const py = y0 + hash(k + r * 19 + c * 5, 83) * cell;
            const rad = 18 + hash(k, 89) * 48;
            const v = base + (hash(k, 97) > 0.5 ? 12 : -14);
            const g = ctx.createRadialGradient(px, py, 2, px, py, rad);
            g.addColorStop(0, `rgba(${v},${v - 10},${v - 22},0.18)`);
            g.addColorStop(1, "rgba(214,202,184,0)");
            ctx.fillStyle = g;
            ctx.fillRect(x0 + 2, y0 + 2, cell - 4, cell - 4);
          }
        }
      }
      ctx.strokeStyle = "rgba(138,124,106,0.45)";
      ctx.lineWidth = 2.5;
      for (let i = 0; i <= 2; i++) {
        const p = i * cell;
        ctx.beginPath();
        ctx.moveTo(p, 0);
        ctx.lineTo(p, S);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, p);
        ctx.lineTo(S, p);
        ctx.stroke();
      }
    }, 1, 1);

    // 6) 뉴트럴 세로 우드결 (color와 곱해져 오크·월넛·아이보리 우드 모두 리얼하게 표현! ref-kitchen-1.jpg)
    this.texLib.woodGrain = makeTex(512, (ctx, S) => {
      ctx.fillStyle = "#f2ece4";
      ctx.fillRect(0, 0, S, S);
      for (let x = 0; x < S; x += 2) {
        const wave = Math.sin(x * 0.045) * 0.5 + Math.sin(x * 0.13 + 1.2) * 0.35 + (hash(x, 107) - 0.5) * 0.5;
        const v = Math.round(234 + wave * 20);
        ctx.fillStyle = `rgb(${v},${v - 2},${v - 5})`;
        ctx.fillRect(x, 0, 2, S);
      }
      // 은은한 나이테 곡선 무늬
      ctx.strokeStyle = "rgba(120,96,72,0.16)";
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 24; i++) {
        const bx = hash(i, 113) * S;
        ctx.beginPath();
        for (let y = 0; y <= S; y += 16) {
          const ox = bx + Math.sin(y * 0.018 + i) * 10;
          if (y === 0) ctx.moveTo(ox, y);
          else ctx.lineTo(ox, y);
        }
        ctx.stroke();
      }
    }, 1, 1);

    // 8) 소파·침구 부클레/린넨 패브릭 직조 질감 (color와 자연스럽게 합성!)
    this.texLib.fabricWeave = makeTex(256, (ctx, S) => {
      ctx.fillStyle = "#efefef";
      ctx.fillRect(0, 0, S, S);
      for (let y = 0; y < S; y += 4) {
        for (let x = 0; x < S; x += 4) {
          const alt = ((x + y) / 4) % 2 === 0;
          const n = Math.round((hash(x, y) - 0.5) * 18);
          const v = (alt ? 242 : 226) + n;
          ctx.fillStyle = `rgb(${v},${v},${v})`;
          ctx.fillRect(x, y, 3, 3);
        }
      }
    }, 4, 4);

    // 9) 중문 패브릭/모루 리브드 유리 텍스처 (ref-hallway-overall.jpg!)
    this.texLib.fabricGlass = makeTex(256, (ctx, S) => {
      ctx.fillStyle = "#f7f4ee";
      ctx.fillRect(0, 0, S, S);
      for (let x = 0; x < S; x += 4) {
        ctx.fillStyle = x % 8 === 0 ? "rgba(205,196,184,0.34)" : "rgba(255,255,255,0.45)";
        ctx.fillRect(x, 0, 2, S);
      }
      for (let y = 0; y < S; y += 6) {
        ctx.fillStyle = "rgba(195,188,178,0.16)";
        ctx.fillRect(0, y, S, 1.5);
      }
    }, 2, 2);

    // ============================================================
    // 🪵 밤부하우스 (우드앤화이트 BEST 자재 조합) 전용 PBR 텍스처 7종
    // ============================================================
    // B1) LX 디아망 내추럴 회벽 크림화이트 (은은하고 깨끗한 웜화이트 미세 회벽 플라스터)
    this.texLib.bambooWall = makeTex(512, (ctx, S) => {
      ctx.fillStyle = "#f4f0e8";
      ctx.fillRect(0, 0, S, S);
      for (let i = 0; i < 65; i++) {
        const px = hash(i, 201) * S;
        const py = hash(i, 203) * S;
        const rad = 35 + hash(i, 205) * 90;
        const v = hash(i, 207) > 0.5 ? 250 : 235;
        const gr = ctx.createRadialGradient(px, py, 2, px, py, rad);
        gr.addColorStop(0, `rgba(${v},${v - 3},${v - 9},0.16)`);
        gr.addColorStop(1, "rgba(244,240,232,0)");
        ctx.fillStyle = gr;
        ctx.fillRect(0, 0, S, S);
      }
      for (let i = 0; i < 1600; i++) {
        const x = hash(i, 211) * S;
        const y = hash(i, 213) * S;
        ctx.fillStyle = i % 2 === 0 ? "rgba(255,254,250,0.22)" : "rgba(195,188,176,0.12)";
        ctx.fillRect(x, y, 2, 1.5);
      }
    }, 1, 1);

    // B2) 구정마루 마뷸러스 엘 900각 젠틀판타지 (이음매 적고 확장감 있는 900×900 웜 그레이지-아이보리 스퀘어 마루!)
    this.texLib.bambooFloor900 = makeTex(512, (ctx, S) => {
      ctx.fillStyle = "#ddd5c9";
      ctx.fillRect(0, 0, S, S);
      const cell = S / 2;
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 2; c++) {
          const x0 = c * cell;
          const y0 = r * cell;
          const base = 224 + Math.round((hash(r * 5 + c, 221) - 0.5) * 6);
          ctx.fillStyle = `rgb(${base},${base - 6},${base - 14})`;
          ctx.fillRect(x0 + 1, y0 + 1, cell - 2, cell - 2);
          for (let k = 0; k < 24; k++) {
            const px = x0 + hash(k + r * 23 + c * 11, 223) * cell;
            const py = y0 + hash(k + r * 23 + c * 11, 227) * cell;
            const rad = 22 + hash(k, 229) * 58;
            const v = base + (hash(k, 233) > 0.5 ? 9 : -10);
            const gr = ctx.createRadialGradient(px, py, 2, px, py, rad);
            gr.addColorStop(0, `rgba(${v},${v - 5},${v - 11},0.16)`);
            gr.addColorStop(1, "rgba(221,213,201,0)");
            ctx.fillStyle = gr;
            ctx.fillRect(x0 + 1, y0 + 1, cell - 2, cell - 2);
          }
        }
      }
      // 900각 마뷸러스 엘 특유의 초슬림 톤온톤 이음매
      ctx.strokeStyle = "rgba(168,158,144,0.34)";
      ctx.lineWidth = 1.6;
      for (let i = 0; i <= 2; i++) {
        const p = i * cell;
        ctx.beginPath();
        ctx.moveTo(p, 0);
        ctx.lineTo(p, S);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, p);
        ctx.lineTo(S, p);
        ctx.stroke();
      }
    }, 1, 1);

    // B3) 벨라세라믹 BTL-IVORY (현관 아이보리 600각 포세린 타일)
    this.texLib.bambooEntryTile = makeTex(512, (ctx, S) => {
      ctx.fillStyle = "#e6e0d5";
      ctx.fillRect(0, 0, S, S);
      const cell = S / 2;
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 2; c++) {
          const x0 = c * cell;
          const y0 = r * cell;
          const base = 232 + Math.round((hash(r * 7 + c, 241) - 0.5) * 7);
          ctx.fillStyle = `rgb(${base},${base - 5},${base - 13})`;
          ctx.fillRect(x0 + 2, y0 + 2, cell - 4, cell - 4);
          for (let k = 0; k < 20; k++) {
            const px = x0 + hash(k + r * 17 + c * 9, 243) * cell;
            const py = y0 + hash(k + r * 17 + c * 9, 247) * cell;
            const gr = ctx.createRadialGradient(px, py, 2, px, py, 24 + hash(k, 251) * 44);
            gr.addColorStop(0, "rgba(210,202,190,0.18)");
            gr.addColorStop(1, "rgba(230,224,213,0)");
            ctx.fillStyle = gr;
            ctx.fillRect(x0 + 2, y0 + 2, cell - 4, cell - 4);
          }
        }
      }
      ctx.strokeStyle = "rgba(175,166,154,0.42)";
      ctx.lineWidth = 2.2;
      for (let i = 0; i <= 2; i++) {
        const p = i * cell;
        ctx.beginPath();
        ctx.moveTo(p, 0);
        ctx.lineTo(p, S);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, p);
        ctx.lineTo(S, p);
        ctx.stroke();
      }
    }, 1, 1);

    // B4) 한솔 메종라이트오크 (일자결·저채도 재팬디 라이트 애쉬오크 — 주방/공용부/중문!)
    this.texLib.bambooMaisonOak = makeTex(512, (ctx, S) => {
      ctx.fillStyle = "#c2ac90";
      ctx.fillRect(0, 0, S, S);
      for (let x = 0; x < S; x += 2) {
        const wave = Math.sin(x * 0.09) * 0.45 + Math.sin(x * 0.27 + 0.7) * 0.3 + (hash(x, 261) - 0.5) * 0.6;
        const r = Math.round(194 + wave * 15);
        const g = Math.round(173 + wave * 14);
        const b = Math.round(145 + wave * 12);
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fillRect(x, 0, 2, S);
      }
      // 깔끔한 일자 미세 목재결
      ctx.strokeStyle = "rgba(122,102,78,0.18)";
      ctx.lineWidth = 1.1;
      for (let i = 0; i < 42; i++) {
        const bx = hash(i, 263) * S;
        ctx.beginPath();
        ctx.moveTo(bx, 0);
        ctx.lineTo(bx + (hash(i, 269) - 0.5) * 4, S);
        ctx.stroke();
      }
    }, 1, 1);

    // B5) 한솔 조슈아라이트 (따뜻하고 밝은 허니 오크결 — 침실 포인트!)
    this.texLib.bambooJoshuaOak = makeTex(512, (ctx, S) => {
      ctx.fillStyle = "#d1b794";
      ctx.fillRect(0, 0, S, S);
      for (let x = 0; x < S; x += 2) {
        const wave = Math.sin(x * 0.06) * 0.5 + Math.sin(x * 0.19 + 1.5) * 0.35 + (hash(x, 271) - 0.5) * 0.5;
        const r = Math.round(210 + wave * 16);
        const g = Math.round(184 + wave * 14);
        const b = Math.round(148 + wave * 12);
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fillRect(x, 0, 2, S);
      }
      ctx.strokeStyle = "rgba(148,118,80,0.18)";
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 28; i++) {
        const bx = hash(i, 277) * S;
        ctx.beginPath();
        for (let y = 0; y <= S; y += 20) {
          const ox = bx + Math.sin(y * 0.02 + i) * 9;
          if (y === 0) ctx.moveTo(ox, y);
          else ctx.lineTo(ox, y);
        }
        ctx.stroke();
      }
    }, 1, 1);

    // B6) 트래버틴 세라믹 (거실 식탁 · 현관 스톤 벤치 벨라세라믹 BL-612-F-02!)
    this.texLib.bambooTravertine = makeTex(512, (ctx, S) => {
      ctx.fillStyle = "#e6ded2";
      ctx.fillRect(0, 0, S, S);
      for (let y = 0; y < S; y += 2) {
        const band = Math.sin(y * 0.07) * 0.5 + Math.sin(y * 0.21 + 1.1) * 0.35 + (hash(y, 281) - 0.5) * 0.45;
        const v = Math.round(229 + band * 12);
        ctx.fillStyle = `rgb(${v},${v - 6},${v - 14})`;
        ctx.fillRect(0, y, S, 2);
      }
      for (let i = 0; i < 90; i++) {
        const x = hash(i, 283) * S;
        const y = hash(i, 293) * S;
        const len = 18 + hash(i, 307) * 65;
        ctx.fillStyle = "rgba(182,171,156,0.22)";
        ctx.fillRect(x, y, len, 1.5 + hash(i, 311) * 1.5);
      }
    }, 1, 1);

    // B7) 밤부하우스 욕실 샌드 아이보리 600각 포세린 타일
    this.texLib.bambooBathTile = makeTex(512, (ctx, S) => {
      ctx.fillStyle = "#dfd9cf";
      ctx.fillRect(0, 0, S, S);
      const cell = S / 2;
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 2; c++) {
          const x0 = c * cell;
          const y0 = r * cell;
          const base = 225 + Math.round((hash(r * 7 + c, 313) - 0.5) * 7);
          ctx.fillStyle = `rgb(${base},${base - 5},${base - 12})`;
          ctx.fillRect(x0 + 2, y0 + 2, cell - 4, cell - 4);
        }
      }
      ctx.strokeStyle = "rgba(164,156,144,0.4)";
      ctx.lineWidth = 2.2;
      for (let i = 0; i <= 2; i++) {
        const p = i * cell;
        ctx.beginPath();
        ctx.moveTo(p, 0);
        ctx.lineTo(p, S);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, p);
        ctx.lineTo(S, p);
        ctx.stroke();
      }
    }, 1, 1);

    // ============================================================
    // 🖤 모던 럭셔리 (짙은 월넛 · 칼라카타/네로 마퀴나 대리석 · 브라스 황동) PBR 텍스처 3종
    // ============================================================
    // L1) 화이트 칼라카타 골드 대리석 (거실·복도·욕실 대형 900각 대리석 바닥!)
    this.texLib.luxMarbleWhite = makeTex(512, (ctx, S) => {
      ctx.fillStyle = "#ece9e3";
      ctx.fillRect(0, 0, S, S);
      const cell = S / 2;
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 2; c++) {
          const x0 = c * cell;
          const y0 = r * cell;
          ctx.fillStyle = r === c ? "#efede8" : "#eae6df";
          ctx.fillRect(x0 + 1, y0 + 1, cell - 2, cell - 2);
          // 대각선 골드·그레이 천연 대리석 베인
          for (let v = 0; v < 5; v++) {
            ctx.strokeStyle = v % 2 === 0 ? "rgba(174,152,118,0.22)" : "rgba(130,126,122,0.18)";
            ctx.lineWidth = 1.2 + hash(v + r * 7 + c, 401) * 2.4;
            ctx.beginPath();
            const sx = x0 + hash(v + r * 11, 403) * cell;
            ctx.moveTo(sx, y0);
            ctx.bezierCurveTo(
              x0 + hash(v + c * 13, 407) * cell,
              y0 + cell * 0.35,
              x0 + hash(v + r * 17, 409) * cell,
              y0 + cell * 0.7,
              x0 + hash(v + c * 19, 419) * cell,
              y0 + cell
            );
            ctx.stroke();
          }
        }
      }
      ctx.strokeStyle = "rgba(165,158,148,0.32)";
      ctx.lineWidth = 1.5;
      for (let i = 0; i <= 2; i++) {
        const p = i * cell;
        ctx.beginPath();
        ctx.moveTo(p, 0);
        ctx.lineTo(p, S);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, p);
        ctx.lineTo(S, p);
        ctx.stroke();
      }
    }, 1, 1);

    // L2) 네로 마퀴나 다크 마블 (TV 아트월 · 식탁 상판 · 주방 상판/미드웨이 · 현관 호텔 로비!)
    this.texLib.luxMarbleDark = makeTex(512, (ctx, S) => {
      ctx.fillStyle = "#2b2928";
      ctx.fillRect(0, 0, S, S);
      for (let i = 0; i < 40; i++) {
        const px = hash(i, 421) * S;
        const py = hash(i, 431) * S;
        const gr = ctx.createRadialGradient(px, py, 2, px, py, 35 + hash(i, 433) * 85);
        gr.addColorStop(0, "rgba(70,66,62,0.22)");
        gr.addColorStop(1, "rgba(43,41,40,0)");
        ctx.fillStyle = gr;
        ctx.fillRect(0, 0, S, S);
      }
      for (let v = 0; v < 10; v++) {
        ctx.strokeStyle = v % 3 === 0 ? "rgba(210,180,120,0.34)" : "rgba(232,228,220,0.22)";
        ctx.lineWidth = 1.0 + hash(v, 439) * 2.0;
        ctx.beginPath();
        ctx.moveTo(hash(v, 443) * S, 0);
        ctx.bezierCurveTo(hash(v, 449) * S, S * 0.33, hash(v, 457) * S, S * 0.66, hash(v, 461) * S, S);
        ctx.stroke();
      }
    }, 1, 1);

    // L3) 아메리칸 딥 월넛 원목 (짙은 고급 에스프레소 월넛 세로결 — 주방·수납가벽·중문·침실!)
    this.texLib.luxWalnut = makeTex(512, (ctx, S) => {
      ctx.fillStyle = "#4d3626";
      ctx.fillRect(0, 0, S, S);
      for (let x = 0; x < S; x += 2) {
        const wave = Math.sin(x * 0.08) * 0.5 + Math.sin(x * 0.22 + 0.9) * 0.35 + (hash(x, 463) - 0.5) * 0.5;
        const r = Math.round(77 + wave * 18);
        const g = Math.round(54 + wave * 14);
        const b = Math.round(38 + wave * 10);
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fillRect(x, 0, 2, S);
      }
      ctx.strokeStyle = "rgba(32,20,12,0.32)";
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 36; i++) {
        const bx = hash(i, 467) * S;
        ctx.beginPath();
        for (let y = 0; y <= S; y += 24) {
          const ox = bx + Math.sin(y * 0.016 + i) * 7;
          if (y === 0) ctx.moveTo(ox, y);
          else ctx.lineTo(ox, y);
        }
        ctx.stroke();
      }
    }, 1, 1);
  }

  // 공용 텍스처의 실측 비율(미터당 반복수) 클론 생성기 (GPU 이미지는 공유해 초경량!)
  getScaledTex(key, repeatX = 1, repeatY = 1) {
    if (!this.options.texturesOn || !this.texLib || !this.texLib[key]) return null;
    const base = this.texLib[key];
    const t = base.clone();
    t.repeat.set(Math.max(0.25, repeatX), Math.max(0.25, repeatY));
    t.needsUpdate = true;
    return t;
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
    g.updateMatrixWorld(true);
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
        const disposeMat = (m) => {
          if (m.map && m.map !== this.blueprintTex && !m.map.userData?.shared) m.map.dispose();
          if (m.bumpMap && !m.bumpMap.userData?.shared) m.bumpMap.dispose();
          m.dispose();
        };
        if (Array.isArray(obj.material)) obj.material.forEach(disposeMat);
        else disposeMat(obj.material);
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

  addFloorRect(parent, x1, y1, x2, y2, color, yTop = 0.0, texKey = null) {
    const b = this.rectBounds(x1, y1, x2, y2);
    const theme = this.options.materialTheme || "default";
    let effTexKey = texKey;
    let effColor = color;
    if (theme === "bamboo") {
      if (texKey === "stoneFloor" || texKey === "woodFloor") {
        effTexKey = "bambooFloor900"; // 마뷸러스 엘 900각 젠틀판타지
        effColor = 0xddd5c9;
      } else if (texKey === "grayTile" && x1 >= 520) {
        effTexKey = "bambooEntryTile"; // 현관 바닥: 벨라세라믹 BTL-IVORY
        effColor = 0xe6e0d5;
      } else if (texKey === "bathTile") {
        effTexKey = "bambooBathTile";
        effColor = 0xdfd9cf;
      }
    } else if (theme === "luxury") {
      if (texKey === "stoneFloor" || texKey === "bathTile") {
        effTexKey = "luxMarbleWhite"; // 칼라카타 화이트 골드 대리석 900각
        effColor = 0xece9e3;
      } else if (texKey === "woodFloor") {
        effTexKey = "luxWalnut"; // 침실 짙은 월넛 원목 마루
        effColor = 0x5c4330;
      } else if (texKey === "grayTile" && x1 >= 520) {
        effTexKey = "luxMarbleDark"; // 호텔 로비풍 네로 마퀴나 다크 마블 현관!
        effColor = 0x2f2d2c;
      }
    }
    const tileScale =
      effTexKey === "bambooFloor900" || effTexKey === "luxMarbleWhite"
        ? 1.8
        : effTexKey === "woodFloor" || effTexKey === "luxWalnut"
          ? 1.45
          : 1.2;
    const map = effTexKey ? this.getScaledTex(effTexKey, b.w / tileScale, b.d / tileScale) : null;
    const isMarble = effTexKey === "luxMarbleWhite" || effTexKey === "luxMarbleDark";
    const mat = new THREE.MeshStandardMaterial({
      color: map ? 0xffffff : effColor,
      map: map || null,
      bumpMap: map || null,
      bumpScale: map ? (isMarble ? 0.004 : 0.007) : 0,
      roughness: isMarble ? 0.28 : effTexKey === "stoneFloor" || effTexKey === "bambooFloor900" || effTexKey === "bathTile" || effTexKey === "bambooBathTile" ? 0.54 : effTexKey === "woodFloor" ? 0.62 : 0.68,
      metalness: isMarble ? 0.1 : 0.03
    });
    return this.addBox(parent, b.w, 0.05, b.d, b.cx, yTop - 0.025, b.cz, mat, false, true);
  }

  addWallSegment(parent, x1, y1, x2, y2, wallH, thickness = WALL_THICK, color = 0xf5f1ea, yBase = 0, isStructural = true, texKey = "stoneWall") {
    const ax = this.wx(x1);
    const az = this.wz(y1);
    const bx = this.wx(x2);
    const bz = this.wz(y2);
    const dx = bx - ax;
    const dz = bz - az;
    const len = Math.hypot(dx, dz);
    if (len < 0.02) return;

    const theme = this.options.materialTheme || "default";
    const isBamboo = theme === "bamboo";
    const isLuxury = theme === "luxury";
    let effTexKey = texKey;
    if (isBamboo) {
      if (texKey === "stoneWall") effTexKey = "bambooWall";
      else if (texKey === "bathTile") effTexKey = "bambooBathTile";
    } else if (isLuxury) {
      if (texKey === "stoneWall") effTexKey = "bambooWall"; // 깨끗한 갤러리 웜 알라바스터 벽체
      else if (texKey === "bathTile") effTexKey = "luxMarbleWhite";
    }
    const highlight = isStructural && this.options.showStructural;
    const map = effTexKey && wallH >= 0.2 ? this.getScaledTex(effTexKey, len / 1.8, Math.max(0.25, wallH / 2.3)) : null;
    const wallMat = new THREE.MeshStandardMaterial({
      color: map
        ? highlight
          ? isBamboo || isLuxury
            ? 0xfaf7f2
            : 0xf7f2eb
          : 0xffffff
        : highlight
          ? isBamboo || isLuxury
            ? 0xf2eee7
            : 0xeae2d7
          : isBamboo || isLuxury
            ? 0xf4f0e8
            : color,
      map: map || null,
      bumpMap: map || null,
      bumpScale: map ? (effTexKey === "bambooWall" ? 0.004 : 0.008) : 0,
      roughness: effTexKey === "luxMarbleWhite" ? 0.3 : effTexKey === "bathTile" || effTexKey === "bambooBathTile" ? 0.5 : 0.82,
      metalness: effTexKey === "luxMarbleWhite" ? 0.08 : 0.02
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

    // 6cm 슬림 걸레받이 (욕실 타일벽 제외, 일반 실내벽 하단에 리얼한 건축 마감선!)
    if (yBase === 0 && wallH >= 1.2 && texKey !== "bathTile") {
      const baseMat = new THREE.MeshStandardMaterial({ color: 0xe6dfd3, roughness: 0.52 });
      const baseTrim = new THREE.Mesh(new THREE.BoxGeometry(len, 0.06, thickness + 0.014), baseMat);
      baseTrim.position.set((ax + bx) / 2, 0.03, (az + bz) / 2);
      baseTrim.rotation.y = mesh.rotation.y;
      parent.add(baseTrim);
    }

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

  // 한국 아파트 영림 이중창 스타일 (2~3분할 미닫이 샷시 · 창틀 · 창대 · 손잡이 · 외부 추락방지 난간대)
  addWindowWall(parent, x1, y1, x2, y2, wallH, opts = {}) {
    const fz = this.options.flippedV ? -1 : 1;
    const sillTarget = opts.sill ?? 0.42;
    const sillH = Math.min(sillTarget, wallH * 0.52);
    this.addWallSegment(parent, x1, y1, x2, y2, sillH, WALL_THICK, 0xf5f1ea, 0);

    const winTop = wallH >= 2.15 ? 2.11 : wallH - 0.02;
    if (wallH >= 2.15) {
      // 창 상부 인방벽 (천장/단내림과 자연스럽게 연결)
      this.addWallSegment(parent, x1, y1, x2, y2, wallH - winTop, WALL_THICK, 0xf5f1ea, winTop, false);
    }

    const winH = Math.max(0.05, winTop - sillH);
    if (winH <= 0.16) return;

    const ax = this.wx(x1), az = this.wz(y1);
    const bx = this.wx(x2), bz = this.wz(y2);
    const dx = bx - ax, dz = bz - az;
    const len = Math.hypot(dx, dz);
    if (len < 0.25) return;
    const angle = -Math.atan2(dz, dx);

    const outX = opts.outX ?? 0;
    const outZ = (opts.outPy ?? 0) * fz;
    const dot = outX * (-dz / len) + outZ * (dx / len);
    const outSign = dot >= 0 ? 1 : -1;

    const wg = new THREE.Group();
    wg.position.set((ax + bx) / 2, 0, (az + bz) / 2);
    wg.rotation.y = angle;

    const pvcOuterMat = new THREE.MeshStandardMaterial({ color: 0xf4f1eb, roughness: 0.44, metalness: 0.04 });
    const pvcSashMat = new THREE.MeshStandardMaterial({ color: 0xfaf8f4, roughness: 0.38, metalness: 0.05 });
    const gasketMat = new THREE.MeshStandardMaterial({ color: 0x45433f, roughness: 0.55 });
    const handleMat = new THREE.MeshStandardMaterial({ color: 0x2e2c2a, roughness: 0.32, metalness: 0.6 });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xd8eef9,
      transparent: true,
      opacity: 0.22,
      roughness: 0.08,
      metalness: 0.1
    });

    const fT = 0.055; // 외곽 창틀 두께
    const fD = WALL_THICK + 0.018;

    // 1) 실내 창대(창턱) + 4면 PVC 외곽 창틀
    this.addBox(wg, len + 0.02, 0.032, WALL_THICK + 0.05, 0, sillH + 0.016, -outSign * 0.01, pvcOuterMat, false, true);
    this.addBox(wg, len, fT, fD, 0, sillH + fT / 2 + 0.015, 0, pvcOuterMat, false, true); // 하부 레일틀
    this.addBox(wg, len, fT, fD, 0, winTop - fT / 2, 0, pvcOuterMat, false, true); // 상부 틀
    this.addBox(wg, fT, winH, fD, -len / 2 + fT / 2, sillH + winH / 2, 0, pvcOuterMat, false, true); // 좌측 틀
    this.addBox(wg, fT, winH, fD, len / 2 - fT / 2, sillH + winH / 2, 0, pvcOuterMat, false, true); // 우측 틀
    // 이중창 하부 레일 홈 디테일
    this.addBox(wg, len - fT * 2, 0.014, 0.014, 0, sillH + fT + 0.018, -0.02, gasketMat, false, false);
    this.addBox(wg, len - fT * 2, 0.014, 0.014, 0, sillH + fT + 0.018, 0.02, gasketMat, false, false);

    // 2) 2분할(1:1) 또는 3분할(1:2:1 파노라마 거실창) 슬라이딩 샷시 창짝!
    const innerW = Math.max(0.2, len - fT * 2);
    const innerH = Math.max(0.12, winH - fT * 2 - 0.015);
    const innerCY = sillH + fT + 0.015 + innerH / 2;
    const panes = opts.panes || (len >= 3.2 ? 3 : 2);
    const ratios = panes === 3 ? [0.24, 0.52, 0.24] : [0.5, 0.5];
    const sBar = 0.044;
    const sDepth = 0.034;

    let cursorX = -innerW / 2;
    ratios.forEach((ratio, idx) => {
      const pw = innerW * ratio + (panes === 2 ? 0.016 : idx === 1 ? 0.028 : 0.012);
      const pcx = cursorX + (innerW * ratio) / 2;
      cursorX += innerW * ratio;
      const trackZ = (idx % 2 === 0 ? -1 : 1) * outSign * 0.018;

      // 4면 창짝 프레임
      this.addBox(wg, pw, sBar, sDepth, pcx, innerCY + innerH / 2 - sBar / 2, trackZ, pvcSashMat, false, false);
      this.addBox(wg, pw, sBar, sDepth, pcx, innerCY - innerH / 2 + sBar / 2, trackZ, pvcSashMat, false, false);
      this.addBox(wg, sBar, innerH, sDepth, pcx - pw / 2 + sBar / 2, innerCY, trackZ, pvcSashMat, false, false);
      this.addBox(wg, sBar, innerH, sDepth, pcx + pw / 2 - sBar / 2, innerCY, trackZ, pvcSashMat, false, false);

      // 유리 주변 얇은 다크 가스켓 엣지 (밝은 하늘 배경에서도 창살이 선명하게 살아남!)
      const gw = Math.max(0.08, pw - sBar * 2);
      const gh = Math.max(0.08, innerH - sBar * 2);
      this.addBox(wg, gw + 0.012, 0.01, sDepth + 0.004, pcx, innerCY + gh / 2, trackZ, gasketMat, false, false);
      this.addBox(wg, gw + 0.012, 0.01, sDepth + 0.004, pcx, innerCY - gh / 2, trackZ, gasketMat, false, false);
      this.addBox(wg, 0.01, gh + 0.012, sDepth + 0.004, pcx - gw / 2, innerCY, trackZ, gasketMat, false, false);
      this.addBox(wg, 0.01, gh + 0.012, sDepth + 0.004, pcx + gw / 2, innerCY, trackZ, gasketMat, false, false);

      // 맑은 복층유리
      const glass = new THREE.Mesh(new THREE.BoxGeometry(gw, gh, 0.012), glassMat);
      glass.position.set(pcx, innerCY, trackZ);
      wg.add(glass);

      // 오토락 창문 손잡이 (양쪽 슬라이딩 창짝 안쪽 프레임에 부착)
      if (wallH >= 1.2 && ((panes === 3 && (idx === 0 || idx === 2)) || (panes === 2 && idx === 0))) {
        const hx = idx === 0 ? pcx + pw / 2 - sBar * 0.55 : pcx - pw / 2 + sBar * 0.55;
        const hy = Math.min(innerCY + 0.05, Math.max(sillH + 0.28, 1.18));
        this.addBox(wg, 0.022, 0.16, 0.032, hx, hy, trackZ - outSign * 0.024, handleMat, false, false);
      }
    });

    // 3) 외부 스테인리스 추락방지 난간대 (실제 아파트 3층 거실·방 외창 디테일!)
    if (opts.railing && wallH >= 1.2) {
      const railMat = new THREE.MeshStandardMaterial({ color: 0x5c6268, roughness: 0.34, metalness: 0.72 });
      const rZ = outSign * (WALL_THICK / 2 + 0.085);
      const rTop = Math.min(winTop - 0.14, Math.max(sillH + 0.34, 1.08));
      const rBot = sillH + 0.08;
      const rH = Math.max(0.2, rTop - rBot);
      const rSpan = len - 0.08;
      // 상·하 수평 바
      this.addBox(wg, rSpan, 0.032, 0.034, 0, rTop, rZ, railMat, false, false);
      this.addBox(wg, rSpan, 0.022, 0.024, 0, rBot, rZ, railMat, false, false);
      // 수직 간살 (20cm 간격)
      const pickets = Math.max(4, Math.floor(rSpan / 0.2));
      for (let i = 0; i <= pickets; i++) {
        const px = -rSpan / 2 + (rSpan * i) / pickets;
        this.addBox(wg, 0.015, rH, 0.015, px, rBot + rH / 2, rZ, railMat, false, false);
      }
      // 좌·우 외벽 고정 브라켓
      [-rSpan / 2 + 0.02, rSpan / 2 - 0.02].forEach((bxp) => {
        this.addBox(wg, 0.024, 0.024, 0.1, bxp, rTop, rZ - outSign * 0.05, railMat, false, false);
        this.addBox(wg, 0.024, 0.024, 0.1, bxp, rBot, rZ - outSign * 0.05, railMat, false, false);
      });
    }

    parent.add(wg);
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
      // 브러시드 니켈 방문 레버 손잡이 (양면 로제트 + 슬림 레버바)
      const leverMat = new THREE.MeshStandardMaterial({ color: 0x62666b, roughness: 0.28, metalness: 0.78 });
      const rose = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.048, 0.048), leverMat);
      rose.position.set(0, 0.94, alongZ * (len - 0.085));
      pivot.add(rose);
      const lever1 = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.02, 0.11), leverMat);
      lever1.position.set(0.052, 0.94, alongZ * (len - 0.13));
      pivot.add(lever1);
      const lever2 = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.02, 0.11), leverMat);
      lever2.position.set(-0.052, 0.94, alongZ * (len - 0.13));
      pivot.add(lever2);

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
    } else if (id === "door-balcony") {
      // 실제 한국 아파트 단열 터닝도어 (두꺼운 화이트 PVC 프레임 + 대형 불투명 복층유리 + 외측 3단 노출 경첩 + 전용 레버 손잡이 + 고무 가스켓!)
      const alongX = swingDir.along;
      const intoZ = swingDir.intoY * fz;
      const pvcMat = new THREE.MeshStandardMaterial({ color: 0xf8f7f4, roughness: 0.36, metalness: 0.04 });
      const gasketMat = new THREE.MeshStandardMaterial({ color: 0x3b3d40, roughness: 0.8 });
      const turnGlassMat = new THREE.MeshPhysicalMaterial({
        color: 0xedf3f7,
        emissive: 0xfffaf0,
        emissiveIntensity: 0.1,
        transparent: true,
        opacity: 0.52,
        roughness: 0.28,
        metalness: 0.04
      });
      const turnHandleMat = new THREE.MeshStandardMaterial({ color: 0xb4bac0, roughness: 0.22, metalness: 0.85 });

      // 고정 외측 화이트 PVC 터닝도어 문틀 (좌·우 잼 + 상부 프레임 + 하부 단열 문턱)
      const frameDepth = 0.135;
      const frameThick = 0.048;
      const frameCX = hx + (alongX * len) / 2;
      this.addBox(parent, frameThick, doorH, frameDepth, hx - alongX * (frameThick * 0.35), doorH / 2, hz, pvcMat, false, true);
      this.addBox(parent, frameThick, doorH, frameDepth, hx + alongX * (len + frameThick * 0.35), doorH / 2, hz, pvcMat, false, true);
      this.addBox(parent, len + frameThick * 1.4, frameThick, frameDepth, frameCX, doorH + frameThick * 0.3, hz, pvcMat, false, true);
      this.addBox(parent, len + frameThick * 1.4, 0.04, frameDepth, frameCX, 0.02, hz, pvcMat, false, true);

      // 터닝도어 본체 도어짝 (두께 6.8cm · 좌우 세로바 11cm · 하단 14cm · 상단 11cm · 중앙 대형 불투명 복층유리!)
      const leafT = 0.068;
      const stileW = 0.105;
      const botRailH = 0.135;
      const topRailH = 0.105;
      const glassW = Math.max(0.24, len - stileW * 2);
      const glassH = Math.max(0.45, doorH - botRailH - topRailH);
      const glassCY = botRailH + glassH / 2;
      const cxLocal = (alongX * len) / 2;

      const addTurnPart = (bw, bh, bd, lx, ly, lz, mat, cast = true) => {
        const m = this.addBox(pivot, bw, bh, bd, lx, ly, lz, mat, cast, true);
        m.userData.doorId = id;
        return m;
      };
      // 4면 두꺼운 화이트 PVC 도어 프레임
      addTurnPart(stileW, doorH, leafT, alongX * (stileW / 2), doorH / 2, 0, pvcMat);
      addTurnPart(stileW, doorH, leafT, alongX * (len - stileW / 2), doorH / 2, 0, pvcMat);
      addTurnPart(glassW, botRailH, leafT, cxLocal, botRailH / 2, 0, pvcMat);
      addTurnPart(glassW, topRailH, leafT, cxLocal, doorH - topRailH / 2, 0, pvcMat);
      // 유리 테두리 블랙 EPDM 가스켓 라인 + 중앙 대형 불투명 복층유리
      addTurnPart(glassW + 0.012, glassH + 0.012, leafT * 0.56, cxLocal, glassCY, 0, gasketMat, false);
      addTurnPart(glassW - 0.014, glassH - 0.014, 0.024, cxLocal, glassCY, 0, turnGlassMat, false);
      // 터닝도어 시그니처: 발코니쪽 노출형 3단 화이트 대형 경첩
      const hingeYList = doorH >= 1.75 ? [0.34, doorH * 0.52, doorH - 0.28] : [0.28, doorH * 0.62, doorH - 0.16];
      hingeYList.forEach((hy) => {
        addTurnPart(0.055, 0.095, 0.028, alongX * 0.032, hy, intoZ * (leafT / 2 + 0.012), pvcMat, false);
        addTurnPart(0.018, 0.11, 0.018, alongX * 0.008, hy, intoZ * (leafT / 2 + 0.018), turnHandleMat, false);
      });
      // 터닝도어 전용 세로형 잠금 플레이트 + 실버 레버 손잡이 (양면)
      const hX = alongX * (len - 0.055);
      const hY = Math.min(0.98, doorH * 0.55);
      addTurnPart(0.036, 0.17, 0.014, hX, hY, leafT / 2 + 0.007, turnHandleMat, false);
      addTurnPart(0.036, 0.17, 0.014, hX, hY, -(leafT / 2 + 0.007), turnHandleMat, false);
      addTurnPart(0.115, 0.022, 0.02, hX - alongX * 0.045, hY + 0.02, leafT / 2 + 0.042, turnHandleMat, false);
      addTurnPart(0.115, 0.022, 0.02, hX - alongX * 0.045, hY + 0.02, -(leafT / 2 + 0.042), turnHandleMat, false);

      openRotY = -alongX * intoZ * (Math.PI * 0.48);
      swingMinX = Math.min(hx, hx + alongX * len);
      swingMaxX = Math.max(hx, hx + alongX * len);
      swingMinZ = Math.min(hz, hz + intoZ * len);
      swingMaxZ = Math.max(hz, hz + intoZ * len);
      if (alongX > 0 && intoZ > 0) arcStart = -Math.PI / 2;
      else if (alongX > 0 && intoZ < 0) arcStart = 0;
      else if (alongX < 0 && intoZ < 0) arcStart = Math.PI / 2;
      else arcStart = Math.PI;
    } else {
      const alongX = swingDir.along;
      const intoZ = swingDir.intoY * fz;
      const hLeaf = new THREE.Mesh(new THREE.BoxGeometry(len, doorH, 0.045), matDoor);
      hLeaf.castShadow = true;
      hLeaf.position.set((alongX * len) / 2, doorH / 2, 0);
      hLeaf.userData.doorId = id;
      pivot.add(hLeaf);
      const leverMatH = new THREE.MeshStandardMaterial({ color: 0x62666b, roughness: 0.28, metalness: 0.78 });
      const roseH = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.048, 0.085), leverMatH);
      roseH.position.set(alongX * (len - 0.085), 0.94, 0);
      pivot.add(roseH);
      const leverH1 = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.02, 0.018), leverMatH);
      leverH1.position.set(alongX * (len - 0.13), 0.94, 0.052);
      pivot.add(leverH1);
      const leverH2 = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.02, 0.018), leverMatH);
      leverH2.position.set(alongX * (len - 0.13), 0.94, -0.052);
      pivot.add(leverH2);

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

    const theme = this.options.materialTheme || "default";
    const isBamboo = theme === "bamboo";
    const isLuxury = theme === "luxury";
    const matStoneWall = new THREE.MeshStandardMaterial({ color: isBamboo || isLuxury ? 0xf4f0e8 : 0xe9e2d6, roughness: 0.76 });
    const matIvoryCab = new THREE.MeshStandardMaterial({ color: isLuxury ? 0x4d3626 : isBamboo ? 0xefece6 : 0xf4efe7, roughness: 0.55 });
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
    const matRoomDoor = new THREE.MeshStandardMaterial({ color: isLuxury ? 0x5c4330 : isBamboo ? 0xefece6 : 0xebe4d8, roughness: 0.52 }); // 밤부: 영림 PS170 / 럭셔리: 월넛!

    // 공용부 바닥 윤곽
    const commonPadMat = new THREE.MeshStandardMaterial({ color: 0xd8d5cf, roughness: 0.95, transparent: true, opacity: 0.55 });
    const ev = this.rectBounds(378, 117, 489, 234);
    this.addBox(g, ev.w, 0.02, ev.d, ev.cx, -0.04, ev.cz, commonPadMat, false, true);
    const hall = this.rectBounds(489, 76, 618, 271);
    this.addBox(g, hall.w, 0.02, hall.d, hall.cx, -0.04, hall.cz, commonPadMat, false, true);
    const stair = this.rectBounds(618, 75, 735, 272);
    this.addBox(g, stair.w, 0.02, stair.d, stair.cx, -0.04, stair.cz, commonPadMat, false, true);

    // 10개 실측 공간 바닥 (레퍼런스 기반 600각 스톤 장판 · 그레이 현관 타일 · 오크 강마루 · 베이지 욕실 타일!)
    this.addFloorRect(g, 526, 272, 618, 368, 0xb2b0ab, 0.0, "grayTile");
    this.addFloorRect(g, 502, 307, 526, 370, 0xdfd7ca, 0.01, "stoneFloor");
    this.addFloorRect(g, 434, 310, 502, 370, 0xdfd7ca, 0.01, "stoneFloor");
    this.addFloorRect(g, 187, 295, 434, 448, 0xdfd7ca, 0.01, "stoneFloor");
    this.addFloorRect(g, 378, 240, 428, 295, 0xdfd7ca, 0.01, "stoneFloor");
    this.addFloorRect(g, 387, 448, 450, 503, 0xdfd7ca, 0.01, "stoneFloor");
    this.addFloorRect(g, 434, 370, 618, 486, 0xdfd7ca, 0.01, "stoneFloor");
    this.addFloorRect(g, 207, 179, 378, 295, 0xd8cbb6, 0.01, "woodFloor");
    this.addFloorRect(g, 255, 448, 387, 592, 0xd8cbb6, 0.01, "woodFloor");
    this.addFloorRect(g, 450, 486, 618, 592, 0xd8cbb6, 0.01, "woodFloor");
    this.addFloorRect(g, 428, 237, 526, 307, 0xd3c7b8, -0.005, "bathTile");
    this.addFloorRect(g, 391, 503, 450, 592, 0xd3c7b8, -0.005, "bathTile");
    this.addFloorRect(g, 207, 448, 255, 592, 0xc9c6c0, -0.01, "grayTile");

    // 북측방 외벽: 북측(y=179)은 원본 도면대로 100% 막힌 콘크리트 외벽! 서측(x=207)에만 2분할 창문(폭 215cm)!
    this.addWallSegment(g, 207, 179, 378, 179, wallH);
    this.addWallSegment(g, 207, 179, 207, 194, wallH);
    this.addWindowWall(g, 207, 194, 207, 280, wallH, { panes: 2, sill: 0.78, railing: true, outX: -1, outPy: 0 });
    this.addWallSegment(g, 207, 280, 207, 295, wallH);
    this.addWallSegment(g, 378, 179, 378, 258, wallH);
    this.addHingedDoor(g, 378, 290, 32, "v", { along: -1, intoX: -1 }, wallH, matRoomDoor, "북측방 문", "door-north");
    this.addWallSegment(g, 207, 295, 378, 295, wallH);

    // 거실 확장창 (1:2:1 파노라마 3분할 이중창 + 외부 스테인리스 난간) + 북측벽 돌출 기둥 2개
    this.addWallSegment(g, 187, 295, 187, 302, wallH);
    this.addWindowWall(g, 187, 302, 187, 441, wallH, { panes: 3, sill: 0.28, railing: true, outX: -1, outPy: 0 });
    this.addWallSegment(g, 187, 441, 187, 448, wallH);
    this.addWallSegment(g, 187, 295, 207, 295, wallH);
    this.addWallSegment(g, 187, 448, 207, 448, wallH);
    const structColTex = this.getScaledTex(isBamboo ? "bambooWall" : "stoneWall", 0.5, 1.0);
    const structColMat = new THREE.MeshStandardMaterial({
      color: this.options.showStructural ? (structColTex ? (isBamboo ? 0xf6f0ea : 0xebe0d7) : 0xd9bfb2) : structColTex ? 0xffffff : isBamboo ? 0xf4f0e8 : 0xe9e2d6,
      map: structColTex || null,
      bumpMap: structColTex || null,
      bumpScale: structColTex ? 0.008 : 0,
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
    addStructuralPillar(618, 370, 646, 404); // 주방 발코니 동북측 설비피트 기둥 (AD/PD 샤프트, 70×85cm, 고정!)

    // 안방 · 발코니 · 부부욕실 · 침실2 외벽 + 문
    this.addWallSegment(g, 207, 448, 207, 458, wallH);
    this.addWindowWall(g, 207, 458, 207, 582, wallH, { panes: 3, sill: 0.82, railing: true, outX: -1, outPy: 0 });
    this.addWallSegment(g, 207, 582, 207, 592, wallH);
    this.addWallSegment(g, 207, 592, 618, 592, wallH);
    this.addWallSegment(g, 255, 448, 387, 448, wallH);
    this.addWindowWall(g, 255, 448, 255, 592, wallH, { panes: 2, sill: 0.26, railing: false, outX: -1, outPy: 0 });
    this.addWallSegment(g, 387, 448, 387, 456, wallH);
    this.addHingedDoor(g, 387, 488, 32, "v", { along: -1, intoX: -1 }, wallH, matRoomDoor, "안방 문", "door-master");
    this.addWallSegment(g, 387, 489, 387, 508, wallH);
    this.addHingedDoor(g, 387, 508, 30, "v", { along: 1, intoX: 1 }, wallH, matRoomDoor, "부부욕실 문", "door-mbath");
    this.addWallSegment(g, 387, 538, 387, 592, wallH);

    this.addWallSegment(g, 387, 503, 450, 503, wallH);
    this.addWallSegment(g, 450, 486, 450, 592, wallH);
    this.addWallSegment(g, 450, 486, 454, 486, wallH);
    this.addHingedDoor(g, 454, 486, 30, "h", { along: 1, intoY: 1 }, wallH, matRoomDoor, "침실2 문", "door-room2");

    // 우측 외벽 (주방창 · 침실2창 양쪽 기둥벽 확보해 현실적인 창 비율 구현)
    this.addWallSegment(g, 618, 272, 618, 392, wallH);
    this.addWindowWall(g, 618, 392, 618, 472, wallH, { panes: 2, sill: 0.9, railing: true, outX: 1, outPy: 0 });
    this.addWallSegment(g, 618, 472, 618, 502, wallH);
    this.addWindowWall(g, 618, 502, 618, 576, wallH, { panes: 2, sill: 0.78, railing: true, outX: 1, outPy: 0 });
    this.addWallSegment(g, 618, 576, 618, 592, wallH);

    // 현관 방화문 (개폐 가능!) & 공용욕실 외벽 (전실과 완벽 밀봉)
    this.addWallSegment(g, 526, 272, 554, 272, wallH);
    this.addWallSegment(g, 596, 272, 618, 272, wallH);
    this.addHingedDoor(g, 554, 272, 42, "h", { along: 1, intoY: 1 }, wallH, matDarkMetal, "현관 방화문", "door-front");

    this.addWallSegment(g, 378, 237, 428, 237, wallH);
    this.addWallSegment(g, 428, 237, 526, 237, wallH, WALL_THICK, 0xf5f1ea, 0, true, "bathTile");
    // 공용욕실 동측벽(x=526): 전실(526~618, y=272~368)과 실제로 통하는 욕실 환기창(y=275~302)!
    // 조감도(cut=1.35m)에서도 선명하게 보이도록 하부 턱 84cm~131cm로 개구부 표현, 전체벽/1인칭(2.28m)에서는 실측 118~184cm!
    this.addWallSegment(g, 526, 237, 526, 275, wallH, WALL_THICK, 0xf5f1ea, 0, true, "bathTile");
    if (wallH >= 1.0) {
      const isFullBathWall = wallH >= 1.95;
      const bwSill = isFullBathWall ? 1.18 : 0.84;
      const bwTop = isFullBathWall ? 1.84 : wallH - 0.03;
      const bwH = Math.max(0.24, bwTop - bwSill);
      const bwCY = bwSill + bwH / 2;
      // 창턱 하부 벽체 (빨간 상단캡 없이 깔끔하게 창틀 안착!)
      this.addWallSegment(g, 526, 275, 526, 302, bwSill, WALL_THICK, 0xf5f1ea, 0, false, "bathTile");
      if (isFullBathWall) {
        this.addWallSegment(g, 526, 275, 526, 302, wallH - bwTop, WALL_THICK, 0xf5f1ea, bwTop, true, "bathTile");
      }
      const bwB = this.rectBounds(524, 275, 528, 302);
      const bwFrameMat = new THREE.MeshStandardMaterial({ color: 0xf9f7f3, roughness: 0.36 });
      const bwGlassMat = new THREE.MeshPhysicalMaterial({
        color: 0xd8ecf6,
        emissive: 0xfff5e4,
        emissiveIntensity: 0.16,
        transparent: true,
        opacity: 0.54,
        roughness: 0.3
      });
      const bwHandleMat = new THREE.MeshStandardMaterial({ color: 0x3b3835, roughness: 0.35, metalness: 0.5 });
      // 4면 화이트 PVC 창틀 + 2짝 미닫이 창살 + 불투명 반투명유리 + 잠금 손잡이 (전실·욕실 양면에서 또렷하게!)
      this.addBox(g, WALL_THICK + 0.028, 0.042, bwB.d, bwB.cx, bwSill + 0.021, bwB.cz, bwFrameMat, false, true);
      this.addBox(g, WALL_THICK + 0.028, 0.042, bwB.d, bwB.cx, bwTop - 0.021, bwB.cz, bwFrameMat, false, true);
      this.addBox(g, WALL_THICK + 0.028, bwH, 0.042, bwB.cx, bwCY, bwB.cz - bwB.d / 2 + 0.021, bwFrameMat, false, true);
      this.addBox(g, WALL_THICK + 0.028, bwH, 0.042, bwB.cx, bwCY, bwB.cz + bwB.d / 2 - 0.021, bwFrameMat, false, true);
      this.addBox(g, 0.052, bwH - 0.06, 0.038, bwB.cx, bwCY, bwB.cz, bwFrameMat, false, false);
      this.addBox(g, 0.024, bwH - 0.08, bwB.d - 0.08, bwB.cx, bwCY, bwB.cz, bwGlassMat, false, false);
      this.addBox(g, 0.085, 0.09, 0.02, bwB.cx, bwCY - 0.02, bwB.cz + 0.035, bwHandleMat, false, false);
    } else {
      this.addWallSegment(g, 526, 275, 526, 302, wallH, WALL_THICK, 0xf5f1ea, 0, true, "bathTile");
    }
    this.addWallSegment(g, 526, 302, 526, 307, wallH, WALL_THICK, 0xf5f1ea, 0, true, "bathTile");
    this.addWallSegment(g, 428, 237, 428, 272, wallH, WALL_THICK, 0xf5f1ea, 0, true, "bathTile");
    this.addHingedDoor(g, 428, 272, 30, "v", { along: 1, intoX: 1 }, wallH, matRoomDoor, "공용욕실 문", "door-cbath");
    this.addWallSegment(g, 428, 302, 428, 307, wallH, WALL_THICK, 0xf5f1ea, 0, true, "bathTile");
    this.addWallSegment(g, 428, 307, 526, 307, wallH, WALL_THICK, 0xf5f1ea, 0, true, "bathTile");

    // 복도↔주방 경계벽 + 레퍼런스(ref-hallway-mirror.jpg) 길쭉한 풀하이트 프레임리스 전신거울 (폭 70cm × 바닥~천장)!
    this.addWallSegment(g, 434, 370, 618, 370, wallH);
    const mirrorB = this.rectBounds(458, 366.2, 486, 367.6);
    const mirrorW = mirrorB.w; // 70cm
    const mirrorH = Math.max(0.4, wallH - 0.04); // 바닥(2cm)~천장(2cm) 길쭉한 풀하이트!
    const mirrorY = 0.02 + mirrorH / 2;
    const mirrorZ = mirrorB.cz;
    const mirrorZOff = this.options.flippedV ? -1 : 1;
    const mirrorTrimMat = new THREE.MeshStandardMaterial({ color: 0xc8c0b4, roughness: 0.3, metalness: 0.55 });
    // 초슬림 매립 알루미늄 헤어라인 프레임 + 풀하이트 거울 유리 + 양측 은은한 세로 간접 라인
    this.addBox(g, mirrorW + 0.016, mirrorH + 0.012, 0.016, mirrorB.cx, mirrorY, mirrorZ + mirrorZOff * 0.004, mirrorTrimMat, false, false);
    this.addBox(g, mirrorW, mirrorH, 0.02, mirrorB.cx, mirrorY, mirrorZ, matMirror, false, false);
    this.addBox(g, 0.012, mirrorH - 0.06, 0.008, mirrorB.cx - mirrorW / 2 - 0.012, mirrorY, mirrorZ + mirrorZOff * 0.008, matGlow, false, false);
    this.addBox(g, 0.012, mirrorH - 0.06, 0.008, mirrorB.cx + mirrorW / 2 + 0.012, mirrorY, mirrorZ + mirrorZOff * 0.008, matGlow, false, false);

    // 거실 코지 부클레 러그 (거실 소파·테이블 존을 따뜻하게 잡아주는 패브릭 러그!)
    const rugTex = this.getScaledTex("fabricWeave", 5, 4);
    const rugMat = new THREE.MeshStandardMaterial({
      color: 0xe6ded2,
      map: rugTex || null,
      bumpMap: rugTex || null,
      bumpScale: rugTex ? 0.012 : 0,
      roughness: 0.92
    });
    const rugB = this.rectBounds(252, 336, 358, 412);
    this.addBox(g, rugB.w, 0.012, rugB.d, rugB.cx, 0.016, rugB.cz, rugMat, false, true);

    // 거실↔발코니 단열 터닝도어 (실제 화이트 PVC 프레임 + 불투명 복층유리 + 3단 경첩, 폭 90cm, 좌측 우수관 간섭 ZERO!)
    this.addWallSegment(g, 207, 448, 215, 448, wallH);
    this.addHingedDoor(g, 215, 448, 36, "h", { along: 1, intoY: 1 }, wallH, matIvoryCab, "발코니 터닝도어", "door-balcony");
    this.addWallSegment(g, 251, 448, 255, 448, wallH);

    // 안방 발코니 실물 설비 (로운인테리어 사례 기준): 터닝도어 좌측 외벽 코너 우수관(Ø110) + 베란다 청소건 + 세탁기 슬림 수전 + 바닥 배수구!
    const pipeMat = new THREE.MeshStandardMaterial({ color: 0xf4f2ed, roughness: 0.48 });
    const collarMat = new THREE.MeshStandardMaterial({ color: 0xd5d0c7, roughness: 0.45, metalness: 0.25 });
    const balChromeMat = new THREE.MeshStandardMaterial({ color: 0xbec5cc, roughness: 0.2, metalness: 0.85 });
    const dpX = this.wx(210.8);
    const dpZ = this.wz(453.2);
    // 바닥~천장(wallH) 수직 우수관 (외벽 x=207, 터닝도어 y=448 바로 안쪽 코너!)
    const drainPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, wallH, 20), pipeMat);
    drainPipe.position.set(dpX, wallH / 2, dpZ);
    drainPipe.castShadow = true;
    drainPipe.receiveShadow = true;
    g.add(drainPipe);
    // 우수관 바닥 소켓 & 고정 밴드 클램프
    const pipeBase = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.082, 0.055, 20), collarMat);
    pipeBase.position.set(dpX, 0.028, dpZ);
    g.add(pipeBase);
    if (wallH >= 1.2) {
      const clamp1 = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.066, 0.024, 18), collarMat);
      clamp1.position.set(dpX, 1.05, dpZ);
      g.add(clamp1);
    }
    // 외벽(x=207) 창턱 아래: 베란다 청소건(y=470) + 세탁기 벽밀착 슬림 수전(y=536) + 바닥 거름망 배수구
    this.addBox(g, 0.04, 0.05, 0.08, this.wx(209.8), 0.56, this.wz(470), balChromeMat, false, false);
    this.addBox(g, 0.035, 0.14, 0.035, this.wx(210.4), 0.72, this.wz(470), pipeMat, false, false);
    this.addBox(g, 0.045, 0.04, 0.18, this.wx(209.8), 0.68, this.wz(536), balChromeMat, false, false);
    this.addBox(g, 0.11, 0.008, 0.11, this.wx(218), 0.004, this.wz(458), balChromeMat, false, false);

    // 고정 배관 도기 (투피스 양변기 · 사각 도기 세면대 · 거위목 수전 · 우드 슬라이드 거울장 · 원형 샤워거울 & 레인샤워기!)
    const chromeMat = new THREE.MeshStandardMaterial({
      color: isLuxury ? 0xcba65b : 0xbec5cc, // 모던 럭셔리: 새틴 브라스(황동) 수전 & 샤워기!
      roughness: isLuxury ? 0.24 : 0.2,
      metalness: isLuxury ? 0.88 : 0.85
    });
    const bathWoodTex = this.getScaledTex(isLuxury ? "luxWalnut" : isBamboo ? "bambooMaisonOak" : "woodGrain", 1.2, 1.5);
    const bathWoodMat = new THREE.MeshStandardMaterial({
      color: isLuxury ? 0xffffff : isBamboo ? 0xd2ccc3 : 0x9c6e44, // 럭셔리: 딥 월넛 / 밤부: 예림 매트 샌드그레이!
      map: isBamboo ? null : bathWoodTex || null,
      bumpMap: isBamboo ? null : bathWoodTex || null,
      bumpScale: !isBamboo && bathWoodTex ? 0.01 : 0,
      roughness: isBamboo ? 0.68 : 0.54
    });

    // 🪟 거실 확장창 & 안방 창문 반투명 린넨 시어 커튼 + 🪴 거실 창가 올리브나무 화분 & 복도/안방 소품 (60fps 저폴리곤!)
    if (wallH >= 1.1) {
      const curtainMat = new THREE.MeshPhysicalMaterial({
        color: isLuxury ? 0xe7dfd2 : 0xfaf7f2,
        transparent: true,
        opacity: 0.64,
        roughness: 0.9,
        side: THREE.DoubleSide
      });
      const addLinenCurtain = (px, py1, py2, hTop, hBot = 0.04) => {
        const cx = this.wx(px);
        const z1 = this.wz(py1);
        const z2 = this.wz(py2);
        const zMin = Math.min(z1, z2);
        const zMax = Math.max(z1, z2);
        const spanZ = zMax - zMin;
        const ch = Math.max(0.4, hTop - hBot);
        const cy = hBot + ch / 2;
        // 양옆으로 자연스럽게 걷어 올린 주름 린넨 커튼 패널 (빛 투과 + 주름 웨이브!)
        const sideW = Math.min(0.48, spanZ * 0.22);
        for (const side of [-1, 1]) {
          const baseZ = side < 0 ? zMin + sideW / 2 : zMax - sideW / 2;
          for (let f = 0; f < 4; f++) {
            const fzOff = (f - 1.5) * (sideW / 4);
            const fxOff = (f % 2 === 0 ? 0.025 : -0.02);
            this.addBox(g, 0.018, ch, sideW / 3.4, cx + fxOff, cy, baseZ + fzOff, curtainMat, false, false);
          }
        }
        // 중앙 얇은 반투명 쉬폰 레이어 (창밖 전망이 은은하게 비침!)
        const sheerMat = new THREE.MeshPhysicalMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0.16,
          roughness: 0.92,
          side: THREE.DoubleSide
        });
        this.addBox(g, 0.008, ch, Math.max(0.2, spanZ - sideW * 1.8), cx - 0.015, cy, (zMin + zMax) / 2, sheerMat, false, false);
      };
      addLinenCurtain(192.5, 304, 439, wallH - 0.02, 0.03); // 거실 확장창 린넨 커튼
      addLinenCurtain(259, 456, 584, wallH - 0.02, 0.28);   // 안방 창문 린넨 커튼

      // 🪴 거실 창가 대형 세라믹 올리브나무 화분 (밤부하우스 감성 플랜테리어!)
      const potMat = new THREE.MeshStandardMaterial({ color: isLuxury ? 0x353230 : 0xe9e2d7, roughness: 0.62 });
      const soilMat = new THREE.MeshStandardMaterial({ color: 0x4b3a2c, roughness: 0.95 });
      const stemMat = new THREE.MeshStandardMaterial({ color: 0x6f5741, roughness: 0.85 });
      const leafMat1 = new THREE.MeshStandardMaterial({ color: 0x657c58, roughness: 0.78 });
      const leafMat2 = new THREE.MeshStandardMaterial({ color: 0x7b926b, roughness: 0.78 });
      const addIndoorPlant = (px, py, scale = 1.0) => {
        const pGrp = new THREE.Group();
        pGrp.position.set(this.wx(px), 0, this.wz(py));
        const potH = 0.36 * scale;
        const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.15 * scale, 0.12 * scale, potH, 14), potMat);
        pot.position.y = potH / 2;
        pot.castShadow = true;
        pGrp.add(pot);
        const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.14 * scale, 0.14 * scale, 0.02, 12), soilMat);
        soil.position.y = potH - 0.01;
        pGrp.add(soil);
        const stemH = 0.72 * scale;
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.016 * scale, 0.022 * scale, stemH, 8), stemMat);
        stem.position.y = potH + stemH / 2 - 0.04;
        pGrp.add(stem);
        const clusters = [
          [0, 1.08, 0, 0.22, leafMat1],
          [-0.14, 0.92, 0.09, 0.17, leafMat2],
          [0.15, 0.96, -0.08, 0.16, leafMat1],
          [0.06, 0.82, 0.14, 0.14, leafMat2],
          [-0.1, 1.18, -0.06, 0.15, leafMat2]
        ];
        clusters.forEach(([ox, oy, oz, rad, lm]) => {
          const lf = new THREE.Mesh(new THREE.DodecahedronGeometry(rad * scale, 0), lm);
          lf.position.set(ox * scale, oy * scale, oz * scale);
          lf.castShadow = true;
          pGrp.add(lf);
        });
        g.add(pGrp);
      };
      addIndoorPlant(203, 434, 1.05); // 거실 확장창 남서 코너 대형 올리브나무 화분!
      addIndoorPlant(441, 474, 0.65); // 주방·침실2 입구 코너 미니 관엽 화분!
    }
    const fzShell = this.options.flippedV ? -1 : 1;

    const addRealToilet = (cx, cz, faceZ) => {
      // 물탱크 + 둥근 도기 바디 + 시트 뚜껑
      this.addBox(g, 0.36, 0.74, 0.17, cx, 0.37, cz - faceZ * 0.17, matCeramic);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.13, 0.36, 20), matCeramic);
      base.position.set(cx, 0.18, cz + faceZ * 0.04);
      g.add(base);
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 0.08, 22), matCeramic);
      bowl.scale.set(0.95, 1, 1.22);
      bowl.position.set(cx, 0.39, cz + faceZ * 0.06);
      g.add(bowl);
    };
    const addRealBasin = (cx, cz, faceZ) => {
      // 모던 사각 하프 세면대 + 브러시드 수전 + 하부 트랩
      this.addBox(g, 0.5, 0.16, 0.42, cx, 0.78, cz, matCeramic);
      this.addBox(g, 0.4, 0.03, 0.3, cx, 0.85, cz + faceZ * 0.02, new THREE.MeshStandardMaterial({ color: 0xe5e9ee, roughness: 0.25 }), false, false);
      const trap = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.26, 12), chromeMat);
      trap.position.set(cx, 0.58, cz - faceZ * 0.06);
      g.add(trap);
      const fBody = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.14, 12), chromeMat);
      fBody.position.set(cx, 0.92, cz - faceZ * 0.15);
      g.add(fBody);
      const fSpout = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.11, 10), chromeMat);
      fSpout.rotation.x = Math.PI / 2;
      fSpout.position.set(cx, 0.96, cz - faceZ * 0.1);
      g.add(fSpout);
    };

    const mainToilet = this.rectBounds(436, 242, 454, 262);
    addRealToilet(mainToilet.cx, mainToilet.cz, fzShell);
    const mainSink = this.rectBounds(462, 242, 486, 260);
    addRealBasin(mainSink.cx, mainSink.cz, fzShell);

    // 공용욕실 부티크 스파 풀 디테일 (ref-bath-sit-shower.jpg: 우드+밀크글라스 벽등 니치+슬라이드 거울장 + 모자이크 젠다이 + 어메니티 + 레인샤워기·샴푸니치·백라이트 원형거울!)
    const amberGlassMat = new THREE.MeshStandardMaterial({ color: 0x7c4521, roughness: 0.18, metalness: 0.1 });
    const towelCreamMat = new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.88 });
    const warmGlobeMat = new THREE.MeshBasicMaterial({ color: 0xfff6e0 });

    if (wallH >= 1.2) {
      // 1) 연속 600각 포세린 타일 젠다이 선반 (모자이크 타일 X, 벽과 동일한 베이지 600각 통일 마감!) + 어메니티
      const zendai = this.rectBounds(431, 240, 491, 246);
      const zendaiTex = this.options.texturesOn ? this.getScaledTex("bathTile", 1.35, 0.22) : null;
      const zendaiMat = new THREE.MeshStandardMaterial({
        color: zendaiTex ? 0xffffff : 0xe4dbcd,
        map: zendaiTex || null,
        bumpMap: zendaiTex || null,
        bumpScale: zendaiTex ? 0.008 : 0,
        roughness: 0.52
      });
      const zendaiCapMat = new THREE.MeshStandardMaterial({ color: 0xe9e1d5, roughness: 0.44 });
      this.addBox(g, zendai.w, 0.11, zendai.d, zendai.cx, 1.03, zendai.cz, zendaiMat, false, true);
      this.addBox(g, zendai.w + 0.006, 0.016, zendai.d + 0.008, zendai.cx, 1.09, zendai.cz, zendaiCapMat, false, false);
      // 젠다이 위 핸드워시 펌프 보틀 · 세라믹 컵 · 롤 타월
      const soap = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.03, 0.11, 14), amberGlassMat);
      soap.position.set(this.wx(480), 1.155, this.wz(243));
      g.add(soap);
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.022, 0.08, 14), matCeramic);
      cup.position.set(this.wx(473), 1.14, this.wz(243));
      g.add(cup);
      const roll1 = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.14, 14), towelCreamMat);
      roll1.rotation.z = Math.PI / 2;
      roll1.position.set(this.wx(444), 1.135, this.wz(243));
      g.add(roll1);
      // 벽부착 휴지걸이 + 크롬 수건걸이 & 걸린 수건
      this.addBox(g, 0.12, 0.025, 0.07, this.wx(431), 0.68, this.wz(254), chromeMat, false, false);
      this.addBox(g, 0.018, 0.018, 0.42, this.wx(431), 1.15, this.wz(268), chromeMat, false, false);
      this.addBox(g, 0.032, 0.34, 0.28, this.wx(432), 0.99, this.wz(268), towelCreamMat, false, false);
      // 바닥 거름망 배수구 (일반 유가 · 욕조 앞 바닥 노출)
      this.addBox(g, 0.11, 0.008, 0.11, this.wx(482), 0.002, this.wz(282), chromeMat, false, false);

      // 2) 우드 + 밀크글라스 원형 벽등 오픈니치 + 프레임리스 슬라이드 거울장!
      if (wallH >= 1.85) {
        const cabZ = this.wz(243);
        // 좌측 우드 도어장
        this.addBox(g, 0.34, 0.72, 0.18, this.wx(438), 1.62, cabZ, bathWoodMat);
        // 중앙좌측: 따뜻한 우드 오픈니치 + 빛나는 밀크글라스 원형 구슬 벽등
        this.addBox(g, 0.26, 0.72, 0.025, this.wx(450), 1.62, this.wz(240), bathWoodMat, false, false);
        this.addBox(g, 0.26, 0.025, 0.18, this.wx(450), 1.97, cabZ, bathWoodMat, false, false);
        this.addBox(g, 0.26, 0.025, 0.18, this.wx(450), 1.27, cabZ, bathWoodMat, false, false);
        const globe = new THREE.Mesh(new THREE.SphereGeometry(0.068, 20, 16), warmGlobeMat);
        globe.position.set(this.wx(450), 1.72, this.wz(244));
        g.add(globe);
        // 우측: 프레임리스 슬라이드 거울장 2짝 + 하부 따뜻한 LED 간접등
        this.addBox(g, 0.78, 0.72, 0.17, this.wx(472), 1.62, cabZ, matMirror);
        this.addBox(g, 0.008, 0.72, 0.176, this.wx(472), 1.62, cabZ, new THREE.MeshStandardMaterial({ color: 0x6b6862 }), false, false);
        this.addBox(g, 1.32, 0.02, 0.024, this.wx(460), 1.24, this.wz(242), matGlow, false, false);
      }

      // 3) 욕조 샤워존 (북측 배관벽 x=508, y=241): 욕조 토수구 겸용 써모스탯 수전 + 슬라이드바 + 레인샤워기 + 동측벽 매립 샴푸니치!
      const tubX = this.wx(508.5);
      const tubWallZ = this.wz(240.5);
      const tubDirZ = fzShell; // 북측벽에서 욕조 안쪽(+Z) 방향
      // 욕조 토수구 + 써모스탯 혼합수전 (욕조 상단 54cm 위 약 72cm 높이)
      this.addBox(g, 0.26, 0.048, 0.075, tubX, 0.74, tubWallZ + tubDirZ * 0.035, chromeMat, false, false);
      this.addBox(g, 0.045, 0.026, 0.14, tubX, 0.72, tubWallZ + tubDirZ * 0.09, chromeMat, false, false);
      // 수직 높이조절 슬라이드바 + 핸드샤워기
      const shBar = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, Math.min(1.06, wallH - 0.92), 10), chromeMat);
      shBar.position.set(tubX, Math.min(1.48, wallH - 0.44), tubWallZ + tubDirZ * 0.045);
      g.add(shBar);
      const handHead = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.02, 0.09, 14), chromeMat);
      handHead.rotation.x = tubDirZ * 0.55;
      handHead.position.set(tubX + 0.05, 1.32, tubWallZ + tubDirZ * 0.085);
      g.add(handHead);

      // 동측벽(환기창 북측 y=250..268) 매립 타일 샴푸 니치 + 은은한 간접등 + 샴푸·바디워시 2병
      const nicheX = this.wx(522.4);
      const nicheZ = this.wz(259);
      this.addBox(g, 0.05, 0.34, 0.44, nicheX, 1.18, nicheZ, new THREE.MeshStandardMaterial({ color: 0xcabfae, roughness: 0.58 }), false, false);
      this.addBox(g, 0.065, 0.018, 0.44, nicheX - 0.01, 1.02, nicheZ, zendaiCapMat, false, false);
      this.addBox(g, 0.02, 0.014, 0.4, nicheX - 0.015, 1.34, nicheZ, matGlow, false, false);
      const shBot1 = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.15, 12), amberGlassMat);
      shBot1.position.set(this.wx(521.2), 1.105, this.wz(255));
      g.add(shBot1);
      const shBot2 = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.135, 12), new THREE.MeshStandardMaterial({ color: 0x657d6a, roughness: 0.25 }));
      shBot2.position.set(this.wx(521.2), 1.098, this.wz(262));
      g.add(shBot2);

      if (wallH >= 1.75) {
        // 오버헤드 레인샤워 헤드 + 암 (북측벽에서 욕조 중심 방향으로 돌출)
        const shArm = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.28, 10), chromeMat);
        shArm.rotation.x = Math.PI / 2;
        shArm.position.set(tubX, 2.02, tubWallZ + tubDirZ * 0.14);
        g.add(shArm);
        const shHead = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.018, 24), chromeMat);
        shHead.position.set(tubX, 2.0, tubWallZ + tubDirZ * 0.28);
        g.add(shHead);
      }
    }

    const subSink = this.rectBounds(424, 508, 444, 524);
    addRealBasin(subSink.cx, subSink.cz, -fzShell);
    const subToilet = this.rectBounds(422, 540, 444, 558);
    addRealToilet(subToilet.cx, subToilet.cz, -fzShell);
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
    slab.castShadow = true; // 4층 바닥 슬래브가 3층 304호의 여름 고각 태양광을 실제처럼 차단!
    g.add(slab);

    // 거실 우물천장 간접등 프레임 & 마그네틱 레일 라인
    const cove = this.rectBounds(228, 316, 400, 428);
    const glowMat = new THREE.MeshBasicMaterial({ color: 0xffe8c2, side: THREE.DoubleSide });
    this.addBox(g, cove.w, 0.02, 0.04, cove.cx, ceilH - 0.025, cove.cz - cove.d / 2, glowMat, false, false);
    this.addBox(g, cove.w, 0.02, 0.04, cove.cx, ceilH - 0.025, cove.cz + cove.d / 2, glowMat, false, false);
    this.addBox(g, 0.04, 0.02, cove.d, cove.cx - cove.w / 2, ceilH - 0.025, cove.cz, glowMat, false, false);
    this.addBox(g, 0.04, 0.02, cove.d, cove.cx + cove.w / 2, ceilH - 0.025, cove.cz, glowMat, false, false);

    // 매립 블랙 마그네틱 레일 라인 + 스포트 헤드 2개 + 천장 매입 다운라이트 8구 + 식탁 펜던트등!
    const trackMat = new THREE.MeshBasicMaterial({ color: 0x22201e });
    this.addBox(g, cove.w * 0.78, 0.015, 0.04, cove.cx, ceilH - 0.015, cove.cz - cove.d * 0.25, trackMat, false, false);
    [-cove.w * 0.22, cove.w * 0.22].forEach((sx) => {
      const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.09, 12), trackMat);
      sp.position.set(cove.cx + sx, ceilH - 0.055, cove.cz - cove.d * 0.25);
      g.add(sp);
    });
    // 매입 원형 LED 다운라이트 (3500K 웜화이트)
    const dlRimMat = new THREE.MeshStandardMaterial({ color: 0xf4f1eb, roughness: 0.4 });
    const dlBulbMat = new THREE.MeshBasicMaterial({ color: 0xfff2d6 });
    const dlSpots = [
      [256, 336], [356, 336], [256, 408], [356, 408], // 거실 코너 4구
      [468, 340], [564, 326], // 복도 · 전실
      [480, 410], [545, 410] // 주방 조리라인
    ];
    dlSpots.forEach(([px, py]) => {
      const dx = this.wx(px), dz = this.wz(py);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.01, 16), dlRimMat);
      rim.position.set(dx, ceilH - 0.006, dz);
      g.add(rim);
      const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.012, 16), dlBulbMat);
      bulb.position.set(dx, ceilH - 0.008, dz);
      g.add(bulb);
    });
    // 다이닝 식탁 위 모던 돔 펜던트 조명 (식탁 위치 자동 추적!)
    const diningItem = this.items.find((x) => !x.hidden && (x.kind === "dining_round" || x.kind === "dining_rect"));
    if (diningItem) {
      const fzC = this.options.flippedV ? -1 : 1;
      const dnx = diningItem.x;
      const dnz = diningItem.z * fzC;
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.56, 8), trackMat);
      cord.position.set(dnx, ceilH - 0.28, dnz);
      g.add(cord);
      const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.22, 0.14, 24), new THREE.MeshStandardMaterial({ color: 0xf4efe7, roughness: 0.42 }));
      shade.position.set(dnx, ceilH - 0.58, dnz);
      g.add(shade);
      const pGlow = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 10), dlBulbMat);
      pGlow.position.set(dnx, ceilH - 0.64, dnz);
      g.add(pGlow);
    }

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
    const bathLight = new THREE.PointLight(0xfff6e8, 0.95, 7.5);
    bathLight.position.set(this.wx(478), ceilH - 0.12, this.wz(270));
    g.add(bathLight);
    // 공용욕실 샤워벽 상단 따뜻한 호텔식 천장 간접등 라인 (ref-bath-sit-shower.jpg!)
    this.addBox(g, 2.25, 0.02, 0.035, this.wx(477), ceilH - 0.02, this.wz(241), glowMat, false, false);
    // 공용욕실 힘펠 스타일 매립 환풍기 디테일
    this.addBox(g, 0.24, 0.014, 0.24, this.wx(476), ceilH - 0.008, this.wz(274), acVentMat, false, false);
    this.addBox(g, 0.18, 0.016, 0.18, this.wx(476), ceilH - 0.01, this.wz(274), acSlotMat, false, false);

    this.scene.add(g);
    g.updateMatrixWorld(true);
  }

  teleportFP(spotKey = "living") {
    let spot = FP_SPOTS[spotKey] || FP_SPOTS.living;
    // 기둥사이 TV 반매립(메인) 가안일 때는 '소파→TV' 버튼 클릭 시 안방벽 소파에서 북측 양기둥 TV를 바라보도록 자동 맞춤!
    if (spotKey === "sofa" && this.items.some((x) => !x.hidden && x.kind === "tv_recess_wall")) {
      spot = { label: "📺 소파→TV", from: [312, 412], to: [302, 304] };
    }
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
          if (cur.userData && cur.userData.furnDoorId) {
            this.toggleFurnitureDoorById(cur.userData.furnDoorId);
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

    // FPS 근접 문·가구 자동 감지 (열린 문 사이로 조준점이 통과했을 때도 E/F/클릭으로 가장 가까운 앞 문/가구 여닫기!)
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
      for (const fc of this.furnitureDoorControllers) {
        const it = this.items.find((x) => x.id === fc.id);
        if (!it) continue;
        const d = Math.hypot(it.x - this.fpPos.x, it.z * fz - this.fpPos.z);
        if (d < best.dist) best = { dist: d, type: "furn", id: fc.id };
      }
      if (best.type === "slide") {
        this.toggleSlidingDoorById(best.id);
        return true;
      }
      if (best.type === "hinge") {
        this.toggleDoorById(best.id);
        return true;
      }
      if (best.type === "furn") {
        this.toggleFurnitureDoorById(best.id);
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

    // 레퍼런스 기반 PBR 재질 자동 매핑 (기본 웜스톤 ↔ 밤부 우드&화이트 ↔ 모던 럭셔리 실시간 전환!)
    const theme = this.options.materialTheme || "default";
    const isBamboo = theme === "bamboo";
    const isLuxury = theme === "luxury";
    let tex = null;
    let bumpScale = 0;
    let tintHex = hex;
    const k = item.kind || "";
    const id = item.id || "";
    const lbl = item.label || "";
    const span = Math.max(item.w || 0.8, item.d || 0.8);

    if (isLuxury) {
      if (k === "bathtub" || id === "it-bath-part" || id === "it-bath-bench" || id === "it-bath-tub" || /욕실|욕조/.test(lbl)) {
        tex = this.getScaledTex("luxMarbleWhite", span / 1.1, Math.max(0.5, (item.h || 0.6) / 1.1));
        bumpScale = 0.005;
        tintHex = tex ? "#FFFFFF" : "#ECE9E3";
      } else if (k === "kitchen" || k === "island" || id === "it-partition" || k === "door_sliding" || k === "door_swing" || k === "bed" || k === "desk") {
        // 모던 럭셔리 핵심: 짙은 아메리칸 월넛 원목!
        tex = this.getScaledTex("luxWalnut", Math.max(1, span * 0.85), 1.1);
        bumpScale = 0.009;
        tintHex = tex ? "#FFFFFF" : "#4D3626";
      } else if (k === "dining_round" || k === "dining_rect" || k === "table_round" || id === "it-bench" || k === "tv_recess_wall") {
        // 네로 마퀴나 다크 마블 (골드 베인 대리석 TV 아트월 · 식탁 · 현관 벤치!)
        tex = this.getScaledTex("luxMarbleDark", Math.max(0.8, span * 0.7), 1.0);
        bumpScale = 0.005;
        tintHex = tex ? "#FFFFFF" : "#2B2928";
      } else if (k === "sofa") {
        // 딥 차콜-토프 호텔 벨벳 부클레 소파
        tex = this.getScaledTex("fabricWeave", span * 2.2, 2.2);
        bumpScale = 0.013;
        tintHex = "#4A4642";
      } else if (["wall", "floating_cab", "box"].includes(k) && !/보일러/.test(lbl)) {
        // 웜 스모크 그레이지 무광 도장 가구
        tex = this.getScaledTex("bambooWall", Math.max(0.6, span / 1.7), Math.max(0.5, (item.h || 1.8) / 2.2));
        bumpScale = 0.004;
        tintHex = "#5A5550";
      }
    } else if (isBamboo) {
      if (k === "bathtub" || id === "it-bath-part" || id === "it-bath-bench" || id === "it-bath-tub" || /욕실|욕조/.test(lbl)) {
        tex = this.getScaledTex("bambooBathTile", span / 1.1, Math.max(0.5, (item.h || 0.6) / 1.1));
        bumpScale = 0.008;
        tintHex = tex ? "#FFFFFF" : "#DFD9CF";
      } else if (id === "it-kb-floor" || /발코니.*바닥/.test(lbl)) {
        tex = this.getScaledTex("bambooEntryTile", (item.w || 1) / 1.1, (item.d || 2.5) / 1.1);
        bumpScale = 0.008;
        tintHex = tex ? "#FFFFFF" : "#E6E0D5";
      } else if (k === "kitchen" || k === "island" || id === "it-partition" || k === "door_sliding" || k === "door_swing") {
        // 공용부·주방·수납가벽·현관중문: 한솔 메종라이트오크 (저채도 일자결 재팬디 우드!)
        tex = this.getScaledTex("bambooMaisonOak", Math.max(1, span * 0.85), 1.1);
        bumpScale = 0.008;
        tintHex = tex ? "#FFFFFF" : "#C2AC90";
      } else if (k === "bed" || k === "desk" || k === "cat_tower") {
        // 침실 우드: 한솔 조슈아라이트 (따뜻하고 밝은 우드!)
        tex = this.getScaledTex("bambooJoshuaOak", Math.max(1, span * 0.9), 1.1);
        bumpScale = 0.009;
        tintHex = tex ? "#FFFFFF" : "#D1B794";
      } else if (k === "dining_round" || k === "dining_rect" || k === "table_round" || id === "it-bench") {
        // 거실 식탁(트래버틴 세라믹) & 현관 벤치(벨라세라믹 BL-612-F-02 스톤)
        tex = this.getScaledTex("bambooTravertine", Math.max(1, span * 0.9), 1.0);
        bumpScale = 0.008;
        tintHex = tex ? "#FFFFFF" : "#E6DED2";
      } else if (k === "sofa") {
        // 웜 크림 부클레 소파
        tex = this.getScaledTex("fabricWeave", span * 2.2, 2.2);
        bumpScale = 0.013;
        tintHex = "#E8E2D7";
      } else if (k === "tv_recess_wall") {
        // TV 아트월: 디아망 크림화이트 / 영림 PS170 톤다운 웜화이트
        tex = this.getScaledTex("bambooWall", Math.max(0.6, span / 1.7), Math.max(0.5, (item.h || 1.8) / 2.2));
        bumpScale = 0.004;
        tintHex = tex ? "#F8F5EF" : "#EFECE6";
      } else if (["wall", "floating_cab", "box"].includes(k) && !/보일러/.test(lbl)) {
        // 일반 가구·붙박이장·신발장: 한솔 포그그레이 (부드러운 웜 포그그레이 매트!)
        tex = this.getScaledTex("bambooWall", Math.max(0.6, span / 1.7), Math.max(0.5, (item.h || 1.8) / 2.2));
        bumpScale = 0.003;
        tintHex = "#E1DDD6";
      }
    } else if (this.options.texturesOn && this.texLib) {
      if (k === "bathtub" || id === "it-bath-part" || id === "it-bath-bench" || id === "it-bath-tub" || /욕실|욕조/.test(lbl)) {
        tex = this.getScaledTex("bathTile", span / 1.1, Math.max(0.5, (item.h || 0.6) / 1.1));
        bumpScale = 0.01;
        tintHex = "#FFFFFF";
      } else if (id === "it-kb-floor" || /발코니.*바닥/.test(lbl)) {
        tex = this.getScaledTex("grayTile", (item.w || 1) / 1.1, (item.d || 2.5) / 1.1);
        bumpScale = 0.01;
        tintHex = "#FFFFFF";
      } else if (k === "sofa") {
        tex = this.getScaledTex("fabricWeave", span * 2.2, 2.2);
        bumpScale = 0.014;
      } else if (["kitchen", "island", "dining_round", "dining_rect", "table_round", "desk", "bed", "cat_tower"].includes(k) || id === "it-bench") {
        tex = this.getScaledTex("woodGrain", Math.max(1, span * 0.9), 1.2);
        bumpScale = 0.01;
      } else if (["tv_recess_wall", "wall", "floating_cab", "box"].includes(k) && !/보일러/.test(lbl)) {
        tex = this.getScaledTex("stoneWall", Math.max(0.6, span / 1.7), Math.max(0.5, (item.h || 1.8) / 2.2));
        bumpScale = 0.008;
      }
    }

    const common = {
      color: tintHex,
      map: tex || null,
      bumpMap: tex || null,
      bumpScale: tex ? bumpScale : 0
    };
    if (finish === "gloss") {
      return new THREE.MeshStandardMaterial({ ...common, roughness: 0.16, metalness: 0.24 });
    }
    if (finish === "satin") {
      return new THREE.MeshStandardMaterial({ ...common, roughness: 0.44, metalness: 0.08 });
    }
    return new THREE.MeshStandardMaterial({ ...common, roughness: 0.78, metalness: 0.03 });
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
    const fabricBedTex = this.getScaledTex("fabricWeave", 3, 3);
    const matIvory = new THREE.MeshStandardMaterial({
      color: 0xf6f2ea,
      map: fabricBedTex || null,
      bumpMap: fabricBedTex || null,
      bumpScale: fabricBedTex ? 0.01 : 0,
      roughness: 0.65
    });
    const matGlow = new THREE.MeshBasicMaterial({ color: 0xffe4b5 });
    const matGlass = new THREE.MeshPhysicalMaterial({ color: 0xf7f2ea, transparent: true, opacity: 0.54, roughness: 0.28 });

    const w = Math.max(0.02, item.w || 0.6);
    const d = Math.max(0.02, item.d || 0.6);
    const rawH = Math.max(0.05, item.h || 0.8);
    const h = this.options.wallMode === "low" ? Math.min(rawH, 0.85) : Math.min(rawH, Math.max(wallH + 0.2, 2.4));
    const yBase = Math.max(0, item.y || 0);

    switch (item.kind) {
      case "sofa": {
        // 모던 부클레/패브릭 디자이너 소파 (로봇청소기 하부 다리 + 3분할 좌방석 + 등받이 쿠션 + 포인트 쿠션 2개!)
        const legH = 0.08;
        const baseH = h * 0.24;
        const seatH = h * 0.2;
        const bkD = Math.min(0.22, d * 0.26);
        const armW = Math.min(0.16, w * 0.09);
        // 하부 슬림 다리 4개
        const legOffX = w / 2 - 0.12;
        const legOffZ = d / 2 - 0.12;
        for (const [lx, lz] of [[-legOffX, -legOffZ], [legOffX, -legOffZ], [-legOffX, legOffZ], [legOffX, legOffZ]]) {
          const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.016, legH, 10), matDark);
          lg.position.set(lx, legH / 2, lz);
          grp.add(lg);
        }
        // 하부 프레임 + 3분할 볼륨 좌방석 쿠션
        this.addBox(grp, w, baseH, d, 0, legH + baseH / 2, 0, matMain);
        const innerW = Math.max(0.4, w - armW * 2 - 0.02);
        const segs = w >= 2.1 ? 3 : 2;
        const segW = innerW / segs;
        for (let i = 0; i < segs; i++) {
          const sx = -innerW / 2 + segW * (i + 0.5);
          this.addBox(grp, segW - 0.016, seatH, d - bkD * 0.6, sx, legH + baseH + seatH / 2, fz * (bkD * 0.26), matMain);
          // 분할 등받이 쿠션
          const backH = h - (legH + baseH + seatH * 0.4);
          this.addBox(grp, segW - 0.018, backH, bkD * 0.85, sx, legH + baseH + seatH * 0.4 + backH / 2, -fz * (d / 2 - bkD * 0.9), matMain);
        }
        // 뒤판 + 슬림 팔걸이
        this.addBox(grp, w, h - legH, bkD * 0.45, 0, legH + (h - legH) / 2, -fz * (d / 2 - bkD * 0.22), matMain);
        this.addBox(grp, armW, h * 0.48, d, -w / 2 + armW / 2, legH + baseH + h * 0.14, 0, matMain);
        this.addBox(grp, armW, h * 0.48, d, w / 2 - armW / 2, legH + baseH + h * 0.14, 0, matMain);
        // 코지 포인트 쿠션 2개 (크림 아이보리 + 웜 베이지)
        const pil1Mat = new THREE.MeshStandardMaterial({ color: 0xf4eee4, map: fabricBedTex || null, roughness: 0.78 });
        const pil2Mat = new THREE.MeshStandardMaterial({ color: 0xcabaa5, map: fabricBedTex || null, roughness: 0.78 });
        const pilY = legH + baseH + seatH + 0.14;
        const p1 = this.addBox(grp, 0.34, 0.32, 0.12, -innerW / 2 + 0.22, pilY, -fz * (d / 2 - bkD - 0.14), pil1Mat);
        p1.rotation.z = 0.12;
        p1.rotation.y = fz * 0.28;
        const p2 = this.addBox(grp, 0.34, 0.32, 0.12, innerW / 2 - 0.22, pilY, -fz * (d / 2 - bkD - 0.14), pil2Mat);
        p2.rotation.z = -0.1;
        p2.rotation.y = -fz * 0.24;
        break;
      }
      case "table_round": {
        const r = Math.min(w, d) / 2;
        const top = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.98, 0.036, 32), matMain);
        top.position.y = h - 0.018;
        top.castShadow = true;
        top.receiveShadow = true;
        grp.add(top);
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.26, r * 0.42, Math.max(0.06, h - 0.036), 24), matDarkOak);
        leg.position.y = (h - 0.036) / 2;
        grp.add(leg);
        // 오브제 트레이 + 도자기 화병 포인트
        const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.13, 0.016, 20), matIvory);
        tray.position.set(r * 0.18, h + 0.008, -r * 0.12);
        grp.add(tray);
        const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.052, 0.13, 16), new THREE.MeshStandardMaterial({ color: 0xe8dfd3, roughness: 0.45 }));
        vase.position.set(r * 0.18, h + 0.08, -r * 0.12);
        grp.add(vase);
        break;
      }
      case "dining_round": {
        const r = Math.min(w, d) / 2;
        const top = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.98, 0.038, 36), matMain);
        top.position.y = h - 0.019;
        top.castShadow = true;
        top.receiveShadow = true;
        grp.add(top);
        const themeDin = this.options.materialTheme || "default";
        const legMat =
          themeDin === "luxury"
            ? new THREE.MeshStandardMaterial({ color: 0xc8a45d, roughness: 0.24, metalness: 0.86 }) // 브라스 황동 원뿔 다리!
            : themeDin === "bamboo"
              ? new THREE.MeshStandardMaterial({ color: 0xf4f1eb, roughness: 0.42 })
              : matDarkOak;
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.22, Math.max(0.06, h - 0.038), 24), legMat);
        leg.position.y = (h - 0.038) / 2;
        grp.add(leg);
        // 테이블 중앙 도자기 볼 오브제
        const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.08, 0.065, 20), matIvory);
        bowl.position.set(0, h + 0.032, 0);
        grp.add(bowl);
        // 슬림 우드+패브릭 디자이너 식탁 의자 4개 (4개 다리 + 패브릭 방석 + 등받이!)
        const addDiningChair = (cx, cz, faceAngle) => {
          const ch = new THREE.Group();
          ch.position.set(cx, 0, cz);
          ch.rotation.y = faceAngle;
          const sw = 0.4, sd = 0.38, sh = 0.44;
          for (const [lx, lz] of [[-0.16, -0.15], [0.16, -0.15], [-0.16, 0.15], [0.16, 0.15]]) {
            const cLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.012, sh, 8), matDarkOak);
            cLeg.position.set(lx, sh / 2, lz);
            ch.add(cLeg);
          }
          this.addBox(ch, sw, 0.045, sd, 0, sh + 0.01, 0, matIvory);
          // 등받이 기둥 + 곡선 느낌 가로 등판
          this.addBox(ch, 0.026, 0.36, 0.026, -0.16, sh + 0.18, -0.16, matDarkOak);
          this.addBox(ch, 0.026, 0.36, 0.026, 0.16, sh + 0.18, -0.16, matDarkOak);
          this.addBox(ch, sw, 0.15, 0.032, 0, sh + 0.3, -0.16, matDarkOak);
          grp.add(ch);
        };
        const cr = r + 0.2;
        addDiningChair(0, -cr, 0);
        addDiningChair(0, cr, Math.PI);
        addDiningChair(-cr, 0, Math.PI / 2);
        addDiningChair(cr, 0, -Math.PI / 2);
        break;
      }
      case "dining_rect": {
        this.addBox(grp, w, 0.042, d, 0, h - 0.021, 0, matMain);
        const lx = w / 2 - 0.09;
        const lz = d / 2 - 0.09;
        for (const [cx, cz] of [[-lx, -lz], [lx, -lz], [-lx, lz], [lx, lz]]) {
          const tLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.022, h - 0.042, 12), matDarkOak);
          tLeg.position.set(cx, (h - 0.042) / 2, cz);
          grp.add(tLeg);
        }
        const addRectChair = (cx, cz, faceAngle) => {
          const ch = new THREE.Group();
          ch.position.set(cx, 0, cz);
          ch.rotation.y = faceAngle;
          for (const [px, pz] of [[-0.16, -0.15], [0.16, -0.15], [-0.16, 0.15], [0.16, 0.15]]) {
            const cLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.012, 0.44, 8), matDarkOak);
            cLeg.position.set(px, 0.22, pz);
            ch.add(cLeg);
          }
          this.addBox(ch, 0.4, 0.045, 0.38, 0, 0.45, 0, matIvory);
          this.addBox(ch, 0.026, 0.36, 0.026, -0.16, 0.62, -0.16, matDarkOak);
          this.addBox(ch, 0.026, 0.36, 0.026, 0.16, 0.62, -0.16, matDarkOak);
          this.addBox(ch, 0.4, 0.15, 0.032, 0, 0.74, -0.16, matDarkOak);
          grp.add(ch);
        };
        const chOff = d / 2 + 0.2;
        for (const sx of [-w * 0.26, w * 0.26]) {
          addRectChair(sx, -chOff, 0);
          addRectChair(sx, chOff, Math.PI);
        }
        break;
      }
      case "kitchen": {
        // ref-kitchen-1.jpg 스타일 디자이너 주방: 하부 오크장(걸레받이 리세스 + 도어 라인) + 12T 화이트 세라믹 상판 + 언더싱크볼·거위목 수전 + 3구 인덕션 + 상부장 & 4000K 하부 간접등!
        const kickH = 0.09;
        const cabH = Math.max(0.15, h - 0.04 - kickH);
        const themeKit = this.options.materialTheme || "default";
        const isBambooKit = themeKit === "bamboo";
        const isLuxKit = themeKit === "luxury";
        const steelMat = new THREE.MeshStandardMaterial({
          color: isLuxKit ? 0xcba65b : 0xb8bec5, // 럭셔리: 브러시드 브라스 수전!
          roughness: 0.22,
          metalness: isLuxKit ? 0.88 : 0.78
        });
        const sinkInnerMat = new THREE.MeshStandardMaterial({ color: isLuxKit ? 0x3a3b3e : 0x8d959e, roughness: 0.28, metalness: 0.72 });
        const seamMat = new THREE.MeshStandardMaterial({ color: isLuxKit ? 0x2a1d14 : isBambooKit ? 0x8e7960 : 0x6f553b, roughness: 0.7 });
        const upperMat =
          isBambooKit || isLuxKit
            ? matMain // 밤부: 메종라이트오크 / 럭셔리: 딥 월넛 상·하부장 통일!
            : new THREE.MeshStandardMaterial({ color: 0xf7f5f0, roughness: 0.52 });

        // 하부 걸레받이(안쪽 리세스) + 오크 하부장 본체 + 중앙 LG 디오스 오브제 14인용 빌트인 식기세척기(DUE6BGL1 · 15cm 걸레받이 · 도어 하향 개폐!)
        const hasBuiltInDW = w >= 2.2;
        const dwW = 0.6;
        const dwX = -0.05; // 좌측 인덕션(-0.42) ↔ 우측 언더싱크볼(+0.30) 정중앙 60cm 빌트인!
        if (hasBuiltInDW) {
          const leftW = Math.max(0.2, dwX - dwW / 2 - -w / 2);
          const leftCX = -w / 2 + leftW / 2;
          const rightW = Math.max(0.2, w / 2 - (dwX + dwW / 2));
          const rightCX = w / 2 - rightW / 2;
          // 좌·우 하부장 몸통 & 걸레받이
          this.addBox(grp, leftW - 0.02, kickH, d - 0.08, leftCX, kickH / 2, -fz * 0.03, matDark, false, true);
          this.addBox(grp, leftW, cabH, d, leftCX, kickH + cabH / 2, 0, matMain);
          this.addBox(grp, rightW - 0.02, kickH, d - 0.08, rightCX, kickH / 2, -fz * 0.03, matDark, false, true);
          this.addBox(grp, rightW, cabH, d, rightCX, kickH + cabH / 2, 0, matMain);
          // 좌·우 하부장 도어 분할 라인
          this.addBox(grp, 0.008, cabH - 0.02, 0.008, leftCX, kickH + cabH / 2, fz * (d / 2 + 0.003), seamMat, false, false);
          this.addBox(grp, 0.008, cabH - 0.02, 0.008, rightCX, kickH + cabH / 2, fz * (d / 2 + 0.003), seamMat, false, false);

          // LG 디오스 오브제컬렉션 14인용 빌트인 식기세척기 (DUE6BGL1 · 598×815×567mm · 15cm 높임 걸레받이)
          const dwPlinthH = 0.145; // 15cm 걸레받이 살짝 높임 비율!
          const dwDoorH = h - 0.04 - dwPlinthH;
          const dwDoorT = 0.034;
          const dwId = `${item.id}-dishwasher`;
          const isDwOpen = this.furnitureOpenMap.has(dwId) ? this.furnitureOpenMap.get(dwId) : !!this.options.furnDoorsOpen;
          const dwPanelMat = new THREE.MeshStandardMaterial({ color: isBambooKit ? 0xefece6 : 0xebe5da, roughness: 0.36, metalness: 0.08 });
          const dwTubMat = new THREE.MeshStandardMaterial({ color: 0x9aa2ab, roughness: 0.28, metalness: 0.72 });
          const dwRackMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.35, metalness: 0.55 });
          const dwLedMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe });

          // 하단 15cm 어두운 걸레받이 리세스
          this.addBox(grp, dwW - 0.01, dwPlinthH, d - 0.1, dwX, dwPlinthH / 2, -fz * 0.04, matDark, false, true);
          // 내부 스테인리스 터브 + 상·중단 랙
          const tubD = d - dwDoorT - 0.02;
          const tubZ = -fz * (dwDoorT / 2 + 0.01);
          this.addBox(grp, dwW - 0.02, dwDoorH, 0.02, dwX, dwPlinthH + dwDoorH / 2, tubZ - fz * (tubD / 2), dwTubMat, false, false);
          this.addBox(grp, 0.02, dwDoorH, tubD, dwX - dwW / 2 + 0.01, dwPlinthH + dwDoorH / 2, tubZ, dwTubMat, false, false);
          this.addBox(grp, 0.02, dwDoorH, tubD, dwX + dwW / 2 - 0.01, dwPlinthH + dwDoorH / 2, tubZ, dwTubMat, false, false);
          this.addBox(grp, dwW - 0.06, 0.018, tubD - 0.08, dwX, dwPlinthH + dwDoorH * 0.58, tubZ, dwRackMat, false, false);
          this.addBox(grp, dwW - 0.06, 0.014, tubD - 0.08, dwX, dwPlinthH + dwDoorH * 0.84, tubZ, dwRackMat, false, false);

          // 슬라이딩 하단 식기 바스켓 + 흰 접시 4장 (문 열면 앞으로 슬라이드!)
          const rackGrp = new THREE.Group();
          const rackClosedZ = tubZ;
          const rackOpenZ = tubZ + fz * 0.36;
          rackGrp.position.set(dwX, dwPlinthH + 0.11, isDwOpen ? rackOpenZ : rackClosedZ);
          this.addBox(rackGrp, dwW - 0.07, 0.05, tubD - 0.1, 0, 0, 0, dwRackMat, false, false);
          for (let pi = -1.5; pi <= 1.5; pi += 1) {
            const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.014, 16), matWhite);
            pl.rotation.z = Math.PI / 2;
            pl.position.set(pi * 0.075, 0.085, 0);
            rackGrp.add(pl);
          }
          grp.add(rackGrp);

          // 하단 힌지 기준 앞으로 82° 젖혀지는 LG 오브제 식세기 도어 (히든 포켓 손잡이 + 진행 LED 바)
          const dwPivot = new THREE.Group();
          dwPivot.position.set(dwX, dwPlinthH, fz * (d / 2 - dwDoorT / 2));
          const dwDoorMesh = this.addBox(dwPivot, dwW - 0.008, dwDoorH - 0.006, dwDoorT, 0, dwDoorH / 2, 0, dwPanelMat, true, true);
          dwDoorMesh.userData.furnDoorId = dwId;
          // 상단 히든 포켓 손잡이 그루브 + LG 오브제 상태 LED
          this.addBox(dwPivot, dwW - 0.08, 0.026, 0.012, 0, dwDoorH - 0.028, fz * (dwDoorT / 2 + 0.002), matDark, false, false);
          this.addBox(dwPivot, 0.14, 0.008, 0.006, 0, dwDoorH - 0.068, fz * (dwDoorT / 2 + 0.003), dwLedMat, false, false);
          // 도어 내측 스테인리스 라이너 & 세제 투입구
          this.addBox(dwPivot, dwW - 0.05, dwDoorH - 0.05, 0.008, 0, dwDoorH / 2, -fz * (dwDoorT / 2 + 0.002), dwTubMat, false, false);
          const openRotX = fz * 1.42;
          dwPivot.rotation.x = isDwOpen ? openRotX : 0;
          grp.add(dwPivot);

          this.furnitureDoorControllers.push({
            id: dwId,
            name: "LG 오브제 식기세척기",
            isOpen: isDwOpen,
            progress: isDwOpen ? 1 : 0,
            panels: [{ pivot: dwPivot, axis: "x", openRotX, openRotY: 0 }],
            drawers: [{ group: rackGrp, axis: "z", closedPos: rackClosedZ, openPos: rackOpenZ }]
          });
        } else {
          this.addBox(grp, w - 0.04, kickH, d - 0.08, 0, kickH / 2, -fz * 0.03, matDark, false, true);
          this.addBox(grp, w, cabH, d, 0, kickH + cabH / 2, 0, matMain);
          const doors = Math.max(3, Math.round(w / 0.55));
          for (let i = 1; i < doors; i++) {
            const dx = -w / 2 + (w * i) / doors;
            this.addBox(grp, 0.008, cabH - 0.02, 0.008, dx, kickH + cabH / 2, fz * (d / 2 + 0.003), seamMat, false, false);
          }
        }
        const doors = Math.max(3, Math.round(w / 0.55));

        // 12T 세라믹 상판 (럭셔리: 칼라카타 마블 상판!)
        const counterTopMat = isLuxKit
          ? new THREE.MeshStandardMaterial({
              color: 0xffffff,
              map: this.getScaledTex("luxMarbleWhite", w / 1.4, 0.5),
              roughness: 0.24,
              metalness: 0.08
            })
          : matWhite;
        this.addBox(grp, w + 0.02, 0.036, d + 0.03, 0, h - 0.018, fz * 0.01, counterTopMat);

        // 좌측(-w*0.24): 쇼트 글라스 3구 인덕션 (화구 링 디테일)
        const indX = -w * 0.24;
        this.addBox(grp, 0.62, 0.012, d * 0.72, indX, h + 0.006, 0, matDark, false, false);
        const ringMat = new THREE.MeshBasicMaterial({ color: 0x94a3b8 });
        [[-0.14, -0.06, 0.09], [-0.14, 0.1, 0.065], [0.14, 0.02, 0.11]].forEach(([ox, oz, rad]) => {
          const rg = new THREE.Mesh(new THREE.RingGeometry(rad - 0.008, rad, 24), ringMat);
          rg.rotation.x = -Math.PI / 2;
          rg.position.set(indX + ox, h + 0.014, oz);
          grp.add(rg);
        });

        // 우측(+w*0.22): 브러시드 스테인리스 언더싱크볼 + 거위목(ㄱ자) 주방 수전!
        const sinkX = w * 0.22;
        this.addBox(grp, 0.74, 0.014, d * 0.7, sinkX, h + 0.004, 0, steelMat, false, false);
        this.addBox(grp, 0.66, 0.016, d * 0.58, sinkX, h + 0.006, 0, sinkInnerMat, false, false);
        // ㄱ자 거위목 수전 (뒤쪽에서 올라와 싱크볼 중앙으로 꺾임)
        const fauZ = -fz * (d * 0.36);
        const fStem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, 0.3, 12), steelMat);
        fStem.position.set(sinkX, h + 0.15, fauZ);
        grp.add(fStem);
        const fNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.2, 12), steelMat);
        fNeck.rotation.x = Math.PI / 2;
        fNeck.position.set(sinkX, h + 0.295, fauZ + fz * 0.095);
        grp.add(fNeck);
        const fTip = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.013, 0.06, 10), steelMat);
        fTip.position.set(sinkX, h + 0.268, fauZ + fz * 0.185);
        grp.add(fTip);

        // 화이트 무광 상부장 + 미드웨이 타일 + 4000K 하부 LED 간접등 + 매립 후드 + 여닫이 도어 개폐 (조감도·1인칭 모두 표시!)
        if (wallH >= 1.0) {
          const upY0 = 1.5;
          const upH = 0.74; // 바닥 150cm ~ 224cm (천장 228cm 맞춤!)
          const upD = Math.min(0.36, d * 0.6);
          const upZ = -fz * (d / 2 - upD / 2);
          const backZ = -fz * (d / 2 - 0.01);
          const sign = fz; // 북측 주방벽 → 주방 실내(+Z * fz) 정면!

          // 1) 주방 미드웨이 포세린 타일 백스플래시 (상판 88cm ~ 상부장 하단 150cm · 럭셔리: 칼라카타 골드 마블 / 밤부: 벨라세라믹 아이보리!)
          const midH = upY0 - h;
          const midTexKey = isLuxKit ? "luxMarbleWhite" : isBambooKit ? "bambooEntryTile" : "stoneFloor";
          const midTex = this.options.texturesOn ? this.getScaledTex(midTexKey, w / 1.15, midH / 1.15) : null;
          const midMat = new THREE.MeshStandardMaterial({
            color: midTex ? (isLuxKit ? 0xffffff : isBambooKit ? 0xf6f1e8 : 0xfaf7f2) : isBambooKit ? 0xede8df : 0xefeae2,
            map: midTex || null,
            bumpMap: midTex || null,
            bumpScale: midTex ? 0.007 : 0,
            roughness: isLuxKit ? 0.26 : 0.48
          });
          this.addBox(grp, w, midH, 0.018, 0, h + midH / 2, backZ, midMat, false, true);

          // 2) 상부장 몸통 (후면·좌·우·상·하) + 내부 선반 + 식기 포인트
          const t = 0.022;
          const doorT = 0.02;
          const bodyD = upD - doorT;
          const bodyZ = upZ - sign * (doorT / 2);
          const innerMat = new THREE.MeshStandardMaterial({ color: 0xeae3d8, roughness: 0.78 });
          const dishMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.22 });
          this.addBox(grp, w, upH, t, 0, upY0 + upH / 2, bodyZ - sign * (bodyD / 2 - t / 2), upperMat, false, true);
          this.addBox(grp, t, upH, bodyD, -w / 2 + t / 2, upY0 + upH / 2, bodyZ, upperMat, true, true);
          this.addBox(grp, t, upH, bodyD, w / 2 - t / 2, upY0 + upH / 2, bodyZ, upperMat, true, true);
          this.addBox(grp, w, t, bodyD, 0, upY0 + upH - t / 2, bodyZ, upperMat, true, true);
          this.addBox(grp, w, t, bodyD, 0, upY0 + t / 2, bodyZ, upperMat, false, true);
          // 내부 선반 + 접시·머그컵 소품 (문을 열면 보임!)
          this.addBox(grp, w - t * 2, 0.018, bodyD - t * 1.4, 0, upY0 + upH * 0.48, bodyZ, innerMat, false, false);
          for (let di = 0; di < 3; di++) {
            const px = w * (0.08 + di * 0.12);
            const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.045, 16), dishMat);
            plate.position.set(px, upY0 + t + 0.024, bodyZ);
            grp.add(plate);
            const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.034, 0.085, 12), dishMat);
            mug.position.set(px - 0.05, upY0 + upH * 0.48 + 0.052, bodyZ);
            grp.add(mug);
          }

          // 3) 상부장 핸들리스 여닫이 도어 (E/F/클릭 · 🗄️ 가구문 연동 개폐!)
          const upDoorId = `${item.id}-upper`;
          const isUpOpen = this.furnitureOpenMap.has(upDoorId) ? this.furnitureOpenMap.get(upDoorId) : !!this.options.furnDoorsOpen;
          const upPanels = [];
          const upDoors = Math.max(4, Math.min(6, Math.round(w / 0.52)));
          const slotW = w / upDoors;
          const doorZ = upZ + sign * (upD / 2 - doorT / 2);
          for (let i = 0; i < upDoors; i++) {
            const isRightHinge = i % 2 === 1;
            const leftEdge = -w / 2 + i * slotW;
            const pw = slotW - 0.008;
            const pivot = new THREE.Group();
            pivot.position.set(isRightHinge ? leftEdge + slotW - 0.004 : leftEdge + 0.004, upY0 + upH / 2, doorZ);
            const leafOffX = isRightHinge ? -pw / 2 : pw / 2;
            const leaf = this.addBox(pivot, pw, upH - 0.01, doorT, leafOffX, 0, 0, upperMat, true, true);
            leaf.userData.furnDoorId = upDoorId;
            // 미세 핑거풀 하단 그루브 라인
            this.addBox(pivot, pw - 0.01, 0.006, 0.004, leafOffX, -upH / 2 + 0.016, sign * (doorT / 2 + 0.002), new THREE.MeshStandardMaterial({ color: 0xd8d2c8 }), false, false);
            const openRotY = (isRightHinge ? 1 : -1) * sign * 1.45;
            pivot.rotation.y = isUpOpen ? openRotY : 0;
            grp.add(pivot);
            upPanels.push({ pivot, openRotY });
          }
          this.furnitureDoorControllers.push({
            id: upDoorId,
            name: "주방 상부장",
            isOpen: isUpOpen,
            progress: isUpOpen ? 1 : 0,
            panels: upPanels,
            drawers: []
          });

          // 4) 상부장 하부 4000K LED 간접등 라인 + 인덕션 위 빌트인 매립 후드
          this.addBox(grp, w - 0.08, 0.016, 0.025, 0, upY0 - 0.008, upZ - sign * (upD * 0.25), matGlow, false, false);
          this.addBox(grp, 0.66, 0.026, upD * 0.86, indX, upY0 - 0.013, upZ, steelMat, false, false);
          this.addBox(grp, 0.52, 0.008, upD * 0.56, indX, upY0 - 0.027, upZ, sinkInnerMat, false, false);
        }
        break;
      }
      case "island": {
        this.addBox(grp, w, Math.max(0.1, h - 0.05), d, 0, (h - 0.05) / 2, 0, matMain);
        this.addBox(grp, w + 0.04, 0.05, d + 0.04, 0, h - 0.025, 0, matWhite);
        break;
      }
      case "dishwasher": {
        // 독립 배치용 LG 오브제 식기세척기 단올림 키높이장 (하부 30cm 서랍 단올림 + 상부 80cm LG 식세기 · 도어 하향 개폐!)
        const pedH = Math.max(0.15, h - 0.84);
        const dwH = h - pedH - 0.035;
        const isOpen = this.furnitureOpenMap.has(item.id) ? this.furnitureOpenMap.get(item.id) : !!this.options.furnDoorsOpen;
        const pedMat = new THREE.MeshStandardMaterial({ color: this.options.materialTheme === "bamboo" ? 0xc2ac90 : 0xd8cec0, roughness: 0.58 });
        const dwTubMat = new THREE.MeshStandardMaterial({ color: 0x9aa2ab, roughness: 0.28, metalness: 0.72 });
        const dwLedMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe });
        // 하부 단올림 서랍 받침대 + 상판 세라믹 마감
        this.addBox(grp, w, pedH, d, 0, pedH / 2, 0, pedMat);
        this.addBox(grp, w - 0.06, 0.016, 0.012, 0, pedH - 0.03, fz * (d / 2 + 0.003), matDark, false, false);
        this.addBox(grp, w + 0.02, 0.035, d + 0.02, 0, h - 0.0175, 0, matWhite);
        // 내부 스텐 터브
        this.addBox(grp, w - 0.04, dwH, d - 0.06, 0, pedH + dwH / 2, -fz * 0.02, dwTubMat, true, true);
        // 전면 하향 개폐 도어
        const dwPivot = new THREE.Group();
        dwPivot.position.set(0, pedH, fz * (d / 2 - 0.02));
        const dMesh = this.addBox(dwPivot, w - 0.008, dwH - 0.006, 0.036, 0, dwH / 2, 0, matMain);
        dMesh.userData.furnDoorId = item.id;
        this.addBox(dwPivot, w - 0.08, 0.026, 0.012, 0, dwH - 0.028, fz * 0.02, matDark, false, false);
        this.addBox(dwPivot, 0.14, 0.008, 0.006, 0, dwH - 0.068, fz * 0.021, dwLedMat, false, false);
        const openRotX = fz * 1.42;
        dwPivot.rotation.x = isOpen ? openRotX : 0;
        grp.add(dwPivot);
        this.furnitureDoorControllers.push({
          id: item.id,
          name: item.label || "LG 식세기 (단올림)",
          isOpen,
          progress: isOpen ? 1 : 0,
          panels: [{ pivot: dwPivot, axis: "x", openRotX, openRotY: 0 }],
          drawers: []
        });
        break;
      }
      case "bed": {
        // 호텔식 쿠션 헤드보드 + 우드 프레임 + 매트리스 + 접힌 이불 덮개(듀벳) + 볼륨 베개!
        const legH = 0.07;
        const frameH = h * 0.42;
        const matH = h * 0.46;
        // 하부 다리 + 우드 베이스 프레임
        for (const [lx, lz] of [[-w / 2 + 0.1, -d / 2 + 0.1], [w / 2 - 0.1, -d / 2 + 0.1], [-w / 2 + 0.1, d / 2 - 0.1], [w / 2 - 0.1, d / 2 - 0.1]]) {
          const bLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.018, legH, 10), matDarkOak);
          bLeg.position.set(lx, legH / 2, lz);
          grp.add(bLeg);
        }
        this.addBox(grp, w, frameH, d, 0, legH + frameH / 2, 0, matMain);
        // 화이트 매트리스
        const mW = Math.max(0.1, w - 0.06);
        const mD = Math.max(0.1, d - 0.08);
        const mTop = legH + frameH + matH;
        this.addBox(grp, mW, matH, mD, 0, legH + frameH + matH / 2, fz * 0.02, matIvory);
        // 호텔식 듀벳(이불 덮개) + 상단 접힘 폴드 + 포인트 블랭킷
        const duvetMat = new THREE.MeshStandardMaterial({ color: 0xe6dfd3, map: fabricBedTex || null, bumpMap: fabricBedTex || null, bumpScale: fabricBedTex ? 0.012 : 0, roughness: 0.78 });
        const throwMat = new THREE.MeshStandardMaterial({ color: 0x9ca998, map: fabricBedTex || null, roughness: 0.82 });
        const duvD = mD * 0.68;
        this.addBox(grp, mW + 0.03, 0.06, duvD, 0, mTop + 0.015, fz * (mD / 2 - duvD / 2 + 0.02), duvetMat);
        // 발치 쪽 세이지그린 침대 러너
        this.addBox(grp, mW + 0.045, 0.072, 0.42, 0, mTop + 0.018, fz * (mD / 2 - 0.34), throwMat);
        // 우드 헤드보드 + 쿠션 패널
        const headZ = -fz * (d / 2 - 0.045);
        const headH = h + 0.52;
        this.addBox(grp, w + 0.04, headH, 0.07, 0, headH / 2, headZ, matMain);
        const padMat = new THREE.MeshStandardMaterial({ color: 0xefe9df, map: fabricBedTex || null, roughness: 0.75 });
        this.addBox(grp, w - 0.08, headH * 0.5, 0.045, 0, mTop + headH * 0.22, headZ + fz * 0.045, padMat);
        // 베개 (싱글/슈퍼싱글 1개, 더블 이상 2개)
        const pz = -fz * (d / 2 - 0.3);
        if (w <= 1.25) {
          this.addBox(grp, Math.min(0.58, w * 0.56), 0.13, 0.34, 0, mTop + 0.065, pz, matWhite);
        } else {
          this.addBox(grp, Math.min(0.56, w * 0.35), 0.13, 0.34, -w * 0.22, mTop + 0.065, pz, matWhite);
          this.addBox(grp, Math.min(0.56, w * 0.35), 0.13, 0.34, w * 0.22, mTop + 0.065, pz, matWhite);
        }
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
      case "tv_recess_wall": {
        // 양기둥 사이 풀플러시 TV 반매립 아트월 + 하부/좌우 히든 푸시도어 수납장 (셋탑·공유기·PS5·스위치 수납!)
        const effH = Math.min(h, Math.max(1.25, this.getWallHeight()));
        const isOpen = this.furnitureOpenMap.has(item.id) ? this.furnitureOpenMap.get(item.id) : !!this.options.furnDoorsOpen;
        const sign = fz; // 북측 기둥벽 → 거실(+py = +fz) 정면!
        const t = 0.025;
        const doorT = 0.022;
        const innerMat = new THREE.MeshStandardMaterial({ color: 0xddd3c4, roughness: 0.82 });
        const nicheMat = new THREE.MeshStandardMaterial({ color: 0x3b3835, roughness: 0.72 });
        const tvScreenMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.18, metalness: 0.3 });
        const seamMat = new THREE.MeshStandardMaterial({ color: 0x9c9286, roughness: 0.65 });
        const psWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 });
        const ledGreenMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
        const ledBlueMat = new THREE.MeshBasicMaterial({ color: 0x3b82f6 });
        const ledRedMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });

        const lowerH = Math.min(0.64, effH * 0.42);
        const tvBottom = lowerH + 0.02;
        const tvBoxH = Math.min(0.96, Math.max(0.45, effH - tvBottom - 0.14));
        const tvTop = tvBottom + tvBoxH;
        const tvBoxW = Math.min(1.62, w * 0.66);
        const sideW = Math.max(0.18, (w - tvBoxW) / 2);

        const bodyD = Math.max(0.16, d - doorT);
        const bodyZ = -sign * (doorT / 2);
        const frontDoorZ = sign * (d / 2 - doorT / 2);
        const panels = [];

        // 1) 전체 후면 백패널 + 좌/우/바닥 외곽 프레임
        this.addBox(grp, w, effH, t, 0, effH / 2, bodyZ - sign * (bodyD / 2 - t / 2), matMain);
        this.addBox(grp, t, effH, bodyD, -w / 2 + t / 2, effH / 2, bodyZ, matMain);
        this.addBox(grp, t, effH, bodyD, w / 2 - t / 2, effH / 2, bodyZ, matMain);
        this.addBox(grp, w, t, bodyD, 0, t / 2, bodyZ, matMain);
        // 하부↔TV 경계 선반 & TV 상단 아트월 일체형 패널
        this.addBox(grp, w, t, bodyD, 0, lowerH, bodyZ, innerMat);
        if (effH - tvTop > 0.06) {
          const topH = effH - tvTop;
          this.addBox(grp, w, topH, d, 0, tvTop + topH / 2, 0, matMain);
          // 웜스톤 세로 음각 라인 포인트 (레퍼런스 감성)
          [-w * 0.34, 0, w * 0.34].forEach((lx) => {
            this.addBox(grp, 0.008, topH - 0.02, 0.008, lx, tvTop + topH / 2, sign * (d / 2 + 0.003), seamMat, false, false);
          });
        }

        // 2) 중앙 반매립 TV 니치 박스 + 65인치 TV (벽면과 깔끔하게 반매립!) + 은은한 간접조명
        const nicheBackZ = sign * (d / 2 - 0.13);
        this.addBox(grp, tvBoxW, tvBoxH, 0.025, 0, tvBottom + tvBoxH / 2, nicheBackZ, nicheMat, false, true);
        // 니치 좌/우/상/하 테두리
        this.addBox(grp, 0.022, tvBoxH, 0.14, -tvBoxW / 2 + 0.011, tvBottom + tvBoxH / 2, sign * (d / 2 - 0.07), innerMat, false, false);
        this.addBox(grp, 0.022, tvBoxH, 0.14, tvBoxW / 2 - 0.011, tvBottom + tvBoxH / 2, sign * (d / 2 - 0.07), innerMat, false, false);
        // 65인치 TV 본체 (반매립 상태: 앞면이 아트월과 일자!)
        const screenW = Math.max(0.6, tvBoxW - 0.12);
        const screenH = Math.max(0.35, tvBoxH - 0.1);
        this.addBox(grp, screenW, screenH, 0.055, 0, tvBottom + tvBoxH / 2, sign * (d / 2 - 0.045), tvScreenMat);
        // TV 뒤 은은한 간접등 라인
        this.addBox(grp, screenW * 0.88, 0.018, 0.018, 0, tvBottom + tvBoxH - 0.03, nicheBackZ + sign * 0.02, matGlow, false, false);

        // 3) 하부 반매립 히든 수납장 내부 (선반 + 셋탑박스 + 공유기 + 닌텐도 스위치 + PS5!)
        this.addBox(grp, w - t * 2, 0.018, bodyD - t * 2, 0, lowerH * 0.48, bodyZ, innerMat, false, false);
        // 중앙 세로 칸막이
        this.addBox(grp, 0.02, lowerH, bodyD - t, 0, lowerH / 2, bodyZ, innerMat, false, false);
        // 내부 기기 디테일 (문 열면 셋탑·공유기·스위치·PS5가 쏙 들어가 있는 모습!)
        // - 셋탑박스 (좌측 상단)
        this.addBox(grp, 0.24, 0.045, 0.18, -w * 0.34, lowerH * 0.54, bodyZ, matDark, false, false);
        this.addBox(grp, 0.025, 0.01, 0.01, -w * 0.34 + 0.08, lowerH * 0.54, bodyZ + sign * 0.095, ledGreenMat, false, false);
        // - Wi-Fi 공유기 (좌측 중앙)
        this.addBox(grp, 0.22, 0.05, 0.14, -w * 0.12, lowerH * 0.54, bodyZ, psWhiteMat, false, false);
        this.addBox(grp, 0.01, 0.13, 0.01, -w * 0.12 - 0.07, lowerH * 0.62, bodyZ - sign * 0.04, matDark, false, false);
        this.addBox(grp, 0.01, 0.13, 0.01, -w * 0.12 + 0.07, lowerH * 0.62, bodyZ - sign * 0.04, matDark, false, false);
        // - 닌텐도 스위치 독 (우측 중앙)
        this.addBox(grp, 0.22, 0.11, 0.06, w * 0.14, lowerH * 0.58, bodyZ, matDark, false, false);
        this.addBox(grp, 0.032, 0.1, 0.022, w * 0.14 - 0.11, lowerH * 0.58, bodyZ, ledBlueMat, false, false);
        this.addBox(grp, 0.032, 0.1, 0.022, w * 0.14 + 0.11, lowerH * 0.58, bodyZ, ledRedMat, false, false);
        // - PS5 게임기 (우측 하부 가로 배치 + 측면 수납칸)
        this.addBox(grp, 0.38, 0.1, 0.22, w * 0.3, lowerH * 0.18, bodyZ, psWhiteMat, false, false);
        this.addBox(grp, 0.35, 0.055, 0.23, w * 0.3, lowerH * 0.18, bodyZ, matDark, false, false);

        // 하부 4짝 손잡이 없는 히든 푸시도어 (닫으면 깔끔한 플러시 벽면, 열면 92° 개방!)
        const lowCount = 4;
        const lowSlotW = w / lowCount;
        for (let i = 0; i < lowCount; i++) {
          const isRightHinge = i % 2 === 1;
          const leftEdge = -w / 2 + i * lowSlotW;
          const pw = lowSlotW - 0.008;
          const pivot = new THREE.Group();
          pivot.position.set(isRightHinge ? leftEdge + lowSlotW - 0.004 : leftEdge + 0.004, lowerH / 2, frontDoorZ);
          const leafOffX = isRightHinge ? -pw / 2 : pw / 2;
          this.addBox(pivot, pw, lowerH - 0.012, doorT, leafOffX, 0, 0, matMain);
          // 초슬림 히든 섀도우 갭 라인 (손잡이 없이 푸시 오픈!)
          this.addBox(pivot, pw, 0.006, 0.004, leafOffX, lowerH / 2 - 0.008, sign * (doorT / 2 + 0.002), seamMat, false, false);
          const openRotY = (isRightHinge ? 1 : -1) * sign * 1.6;
          pivot.rotation.y = isOpen ? openRotY : 0;
          grp.add(pivot);
          panels.push({ pivot, openRotY });
        }

        // 4) TV 좌·우 반매립 틈새 세로 히든 수납장 (2짝 푸시도어 → 바깥쪽 힌지로 TV 간섭 ZERO!)
        if (sideW >= 0.24 && tvBoxH >= 0.5) {
          [-1, 1].forEach((side) => {
            const scx = side * (tvBoxW / 2 + sideW / 2);
            // 내부 세로 선반 2단
            [0.34, 0.68].forEach((ry) => {
              this.addBox(grp, sideW - 0.04, 0.018, bodyD - 0.04, scx, tvBottom + tvBoxH * ry, bodyZ, innerMat, false, false);
            });
            // 좌측칸에 세로형 PS5/NAS/멀티탭 보관 연출
            if (side === -1) {
              this.addBox(grp, 0.1, 0.34, 0.2, scx, tvBottom + 0.18, bodyZ, psWhiteMat, false, false);
              this.addBox(grp, 0.055, 0.32, 0.21, scx, tvBottom + 0.18, bodyZ, matDark, false, false);
            }
            const isRightHinge = side === 1;
            const pw = sideW - 0.01;
            const pivot = new THREE.Group();
            const hingeX = side === -1 ? -w / 2 + 0.005 : w / 2 - 0.005;
            pivot.position.set(hingeX, tvBottom + tvBoxH / 2, frontDoorZ);
            const leafOffX = isRightHinge ? -pw / 2 : pw / 2;
            this.addBox(pivot, pw, tvBoxH - 0.01, doorT, leafOffX, 0, 0, matMain);
            const openRotY = (isRightHinge ? 1 : -1) * sign * 1.6;
            pivot.rotation.y = isOpen ? openRotY : 0;
            grp.add(pivot);
            panels.push({ pivot, openRotY });
          });
        }

        grp.traverse((o) => {
          o.userData.furnDoorId = item.id;
        });
        this.furnitureDoorControllers.push({
          id: item.id,
          name: item.label || "TV 반매립 히든수납",
          isOpen,
          progress: isOpen ? 1 : 0,
          panels,
          drawers: []
        });
        break;
      }
      case "floating_cab": {
        this.buildOpenableCabinet(grp, item, w, h, d, matMain, matDark, fz, matGlow);
        break;
      }
      case "appliance": {
        // 삼성 비스포크 4도어 냉장고 (4짝 개별 여닫이 도어 + 내부 선반 + 동선체크 시 90° 개폐 가이드!)
        if (h >= 1.4 && w >= 0.7) {
          const isOpen = this.furnitureOpenMap.has(item.id) ? this.furnitureOpenMap.get(item.id) : !!this.options.furnDoorsOpen;
          const doorT = 0.055;
          const bodyD = Math.max(0.25, d - doorT);
          const bodyCenterZ = -fz * (doorT / 2);
          const innerMat = new THREE.MeshStandardMaterial({ color: 0xf4f8fc, emissive: 0xdbeafe, emissiveIntensity: 0.25, roughness: 0.35 });
          const shelfMat = new THREE.MeshStandardMaterial({ color: 0xcbe2f5, roughness: 0.2, metalness: 0.1 });
          const seamMat = new THREE.MeshStandardMaterial({ color: 0x3b3835, roughness: 0.5 });

          // 냉장고 본체 쉘 (후면·좌·우·상·하 + 내부 냉장 선반)
          const t = 0.04;
          this.addBox(grp, w, h, t, 0, h / 2, bodyCenterZ - fz * (bodyD / 2 - t / 2), matMain);
          this.addBox(grp, t, h, bodyD, -w / 2 + t / 2, h / 2, bodyCenterZ, matMain);
          this.addBox(grp, t, h, bodyD, w / 2 - t / 2, h / 2, bodyCenterZ, matMain);
          this.addBox(grp, w, t, bodyD, 0, h - t / 2, bodyCenterZ, matMain);
          this.addBox(grp, w, t, bodyD, 0, t / 2, bodyCenterZ, matMain);
          this.addBox(grp, w - t * 2, h - t * 2, 0.02, 0, h / 2, bodyCenterZ - fz * (bodyD / 2 - t - 0.015), innerMat, false, false);
          [0.24, 0.44, 0.64, 0.8].forEach((ry) => {
            this.addBox(grp, w - t * 2 - 0.02, 0.022, bodyD - t * 2, 0, h * ry, bodyCenterZ, shelfMat, false, false);
          });

          // 4짝 힌지 도어 (상단 냉장 좌/우 + 하단 냉동 좌/우)
          const doorZ = fz * (d / 2 - doorT / 2);
          const splitY = h * 0.44;
          const halfW = w / 2 - 0.008;
          const panels = [];
          const specs = [
            { side: -1, y0: splitY + 0.014, dh: h - splitY - 0.024 },
            { side: 1, y0: splitY + 0.014, dh: h - splitY - 0.024 },
            { side: -1, y0: 0.05, dh: splitY - 0.064 },
            { side: 1, y0: 0.05, dh: splitY - 0.064 }
          ];
          for (const sp of specs) {
            const pivot = new THREE.Group();
            const hingeX = sp.side * (w / 2 - 0.01);
            pivot.position.set(hingeX, sp.y0 + sp.dh / 2, doorZ);
            const leaf = this.addBox(pivot, halfW, sp.dh, doorT, -sp.side * (halfW / 2), 0, 0, matMain);
            // 도어 안쪽 포켓 선반 디테일
            this.addBox(pivot, halfW * 0.86, 0.03, 0.04, -sp.side * (halfW / 2), -sp.dh * 0.2, -fz * (doorT / 2 + 0.02), shelfMat, false, false);
            // 매립 핸들 라인
            this.addBox(pivot, halfW * 0.92, 0.016, 0.01, -sp.side * (halfW / 2), sp.y0 > splitY ? -sp.dh / 2 + 0.012 : sp.dh / 2 - 0.012, fz * (doorT / 2 + 0.004), seamMat, false, false);
            const openRotY = sp.side * fz * 1.62; // 좌측 힌지(-1) → -fz*1.62, 우측 힌지(+1) → +fz*1.62 (항상 바깥으로 열림!)
            pivot.rotation.y = isOpen ? openRotY : 0;
            grp.add(pivot);
            panels.push({ pivot, openRotY });
          }

          grp.traverse((o) => {
            o.userData.furnDoorId = item.id;
          });
          this.furnitureDoorControllers.push({
            id: item.id,
            name: item.label || "냉장고",
            isOpen,
            progress: isOpen ? 1 : 0,
            panels,
            drawers: []
          });

          if (this.options.showFlowCheck) {
            const doorR = w * 0.48;
            const swingMat = new THREE.MeshBasicMaterial({ color: 0x2563eb, transparent: true, opacity: 0.24, side: THREE.DoubleSide });
            const swingEdgeMat = new THREE.MeshBasicMaterial({ color: 0x1d4ed8, transparent: true, opacity: 0.7, side: THREE.DoubleSide });
            const swingBox = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.06, doorR), swingMat);
            swingBox.rotation.x = -Math.PI / 2;
            swingBox.position.set(0, 0.032, fz * (d / 2 + doorR / 2));
            grp.add(swingBox);
            const frontLine = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.06, 0.03), swingEdgeMat);
            frontLine.rotation.x = -Math.PI / 2;
            frontLine.position.set(0, 0.035, fz * (d / 2 + doorR));
            grp.add(frontLine);
          }
        } else {
          this.addBox(grp, w, h, d, 0, h / 2, 0, matMain);
        }
        break;
      }
      case "washer": {
        // LG 트롬 오브제컬렉션 워시콤보(상단 여닫이 드럼 도어) + 하단 미니워시(서랍형 소형 통돌이 슬라이드 개폐!)
        const isOpen = this.furnitureOpenMap.has(item.id) ? this.furnitureOpenMap.get(item.id) : !!this.options.furnDoorsOpen;
        const miniH = h * 0.27;
        const mainH = h - miniH;
        const frontZ = -fz * (d / 2 + 0.008);
        const bezelMat = new THREE.MeshStandardMaterial({ color: 0xb9afa2, roughness: 0.35, metalness: 0.45 });
        const tubMat = new THREE.MeshStandardMaterial({ color: 0x9aa3ad, roughness: 0.28, metalness: 0.65 });

        // 하단 미니워시 외함 + 실제 앞으로 슬라이드되는 서랍형 소형 통돌이!
        this.addBox(grp, w, miniH - 0.012, d * 0.45, 0, (miniH - 0.012) / 2, fz * (d * 0.275), matMain);
        const drawerGrp = new THREE.Group();
        this.addBox(drawerGrp, w - 0.014, miniH - 0.018, d * 0.56, 0, (miniH - 0.012) / 2, -fz * (d * 0.22), matMain);
        this.addBox(drawerGrp, w * 0.42, 0.026, 0.022, 0, miniH - 0.055, frontZ, bezelMat, false, false);
        const miniTub = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.3, w * 0.28, miniH * 0.6, 20), tubMat);
        miniTub.position.set(0, miniH * 0.56, -fz * (d * 0.22));
        drawerGrp.add(miniTub);
        const slideZ = -fz * 0.44;
        drawerGrp.position.z = isOpen ? slideZ : 0;
        grp.add(drawerGrp);

        // 상단 워시콤보 본체 + 실제 105°로 열리는 원형 드럼 도어!
        this.addBox(grp, w * 0.98, 0.02, d + 0.006, 0, miniH, 0, matDark, false, false);
        this.addBox(grp, w, mainH - 0.01, d, 0, miniH + mainH / 2, 0, matMain);
        const dr = Math.min(w * 0.36, mainH * 0.32);
        const drumY = miniH + mainH * 0.46;
        // 드럼 내부 스테인리스 통(문 열면 보임!)
        const innerDrum = new THREE.Mesh(new THREE.CylinderGeometry(dr * 0.88, dr * 0.88, 0.04, 24), tubMat);
        innerDrum.rotation.x = Math.PI / 2;
        innerDrum.position.set(0, drumY, -fz * (d / 2 - 0.01));
        grp.add(innerDrum);
        // 좌측 힌지 드럼 도어 피벗
        const doorPivot = new THREE.Group();
        doorPivot.position.set(-dr - 0.02, drumY, frontZ);
        const ring = new THREE.Mesh(new THREE.CylinderGeometry(dr + 0.028, dr + 0.028, 0.032, 28), bezelMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.set(dr + 0.02, 0, 0);
        doorPivot.add(ring);
        const drum = new THREE.Mesh(new THREE.CylinderGeometry(dr, dr, 0.042, 28), matDark);
        drum.rotation.x = Math.PI / 2;
        drum.position.set(dr + 0.02, 0, -fz * 0.006);
        doorPivot.add(drum);
        const openRotY = fz * 1.78; // frontZ = -fz → left hinge opens toward -fz with +fz * angle!
        doorPivot.rotation.y = isOpen ? openRotY : 0;
        grp.add(doorPivot);

        // 상단 미니멀 LCD 디스플레이 바
        this.addBox(grp, w * 0.62, 0.055, 0.018, 0, h - 0.085, frontZ, matDark, false, false);

        grp.traverse((o) => {
          o.userData.furnDoorId = item.id;
        });
        this.furnitureDoorControllers.push({
          id: item.id,
          name: item.label || "LG 워시콤보+미니워시",
          isOpen,
          progress: isOpen ? 1 : 0,
          panels: [{ pivot: doorPivot, openRotY }],
          drawers: [{ group: drawerGrp, axis: "z", closedPos: 0, openPos: slideZ }]
        });

        if (this.options.showFlowCheck) {
          const openD = 0.5;
          const clr = new THREE.Mesh(
            new THREE.PlaneGeometry(w + 0.06, openD),
            new THREE.MeshBasicMaterial({ color: 0x2563eb, transparent: true, opacity: 0.22, side: THREE.DoubleSide })
          );
          clr.rotation.x = -Math.PI / 2;
          clr.position.set(0, 0.032, -fz * (d / 2 + openD / 2));
          grp.add(clr);
        }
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

        const fabGlassTex = this.getScaledTex("fabricGlass", 1.5, 2.5);
        const matFabricGlass = new THREE.MeshPhysicalMaterial({
          color: 0xf6f2ea,
          map: fabGlassTex || null,
          bumpMap: fabGlassTex || null,
          bumpScale: fabGlassTex ? 0.008 : 0,
          roughness: 0.38,
          metalness: 0.02,
          transparent: true,
          opacity: 0.68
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
      case "boiler": {
        // 남측 경계벽(침실2 벽) 밀착 벽걸이 가스보일러 (하부 수납장 X, 발코니 바닥 공간 100% 개방!)
        const boilerMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25, metalness: 0.08 });
        const coverMat = new THREE.MeshStandardMaterial({ color: 0xc9cfd6, roughness: 0.38, metalness: 0.35 });
        const flueMat = new THREE.MeshStandardMaterial({ color: 0xc2c8ce, roughness: 0.28, metalness: 0.78 });
        const lcdMat = new THREE.MeshStandardMaterial({ color: 0x262a2e, roughness: 0.3 });

        const bW = Math.min(0.44, Math.max(0.32, w));
        const bD = Math.min(0.26, Math.max(0.2, d));
        // 하부 배관 커버함 (82~114cm) + 하단 바닥 연결 배관 4가닥 (벽면 밀착)
        this.addBox(grp, bW - 0.02, 0.32, bD - 0.02, 0, 0.98, 0, coverMat, true, true);
        for (let p = -1.5; p <= 1.5; p += 1) {
          const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.82, 8), flueMat);
          pipe.position.set(p * 0.075, 0.41, fz * (bD * 0.22));
          grp.add(pipe);
        }
        // 보일러 본체 (114~184cm, 남측벽에 등 대고 북쪽 -fz 냉장고 방향 정면!)
        if (wallH >= 1.18) {
          const bh = Math.min(0.7, Math.max(0.2, wallH - 1.14));
          const bcy = 1.14 + bh / 2;
          this.addBox(grp, bW, bh, bD, 0, bcy, 0, boilerMat, true, true);
          this.addBox(grp, 0.12, 0.06, 0.012, 0, Math.min(bcy, wallH - 0.12), -fz * (bD / 2 + 0.004), lcdMat, false, false);
          if (wallH >= 1.92) {
            const flueV = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.28, 14), flueMat);
            flueV.position.set(0, 1.98, 0);
            grp.add(flueV);
            const flueH = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.24, 12), flueMat);
            flueH.rotation.z = Math.PI / 2;
            flueH.position.set(0.11, 2.1, 0);
            grp.add(flueH);
          }
        }
        break;
      }
      case "bathtub": {
        // 아크릴/SMC 욕조 + 600각 베이지 포세린 타일 에이프런 마감 (조적 느낌의 고급 호텔식 매립 욕조!)
        const rimX = Math.min(0.085, w * 0.14);
        const rimZ = Math.min(0.095, d * 0.09);
        const baseH = Math.min(0.11, h * 0.22);
        const innerW = Math.max(0.25, w - rimX * 2);
        const innerD = Math.max(0.4, d - rimZ * 2);
        const innerH = Math.max(0.2, h - baseH);

        const tubWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf9fbfc, roughness: 0.12, metalness: 0.06 });
        const tubInnerShade = new THREE.MeshStandardMaterial({ color: 0xf1f4f7, roughness: 0.16, metalness: 0.05 });
        const rimJollyMat = new THREE.MeshStandardMaterial({ color: 0xe6ddd0, roughness: 0.45 });
        const chromeTubMat = new THREE.MeshStandardMaterial({ color: 0xc2c9d0, roughness: 0.18, metalness: 0.88 });
        const trayWoodTex = this.options.texturesOn ? this.getScaledTex("woodGrain", 0.8, 0.3) : null;
        const trayWoodMat = new THREE.MeshStandardMaterial({
          color: 0xb68a5c,
          map: trayWoodTex || null,
          roughness: 0.55
        });

        // 1) 600각 포세린 타일 에이프런 외곽 4면 (앞면·뒷면·양끝) + 하단 2cm 미세 줄눈 섀도우 라인
        this.addBox(grp, w, baseH, d, 0, baseH / 2, 0, matMain, true, true);
        this.addBox(grp, rimX, innerH, d, -w / 2 + rimX / 2, baseH + innerH / 2, 0, matMain, true, true); // 서측 전면 에이프런
        this.addBox(grp, rimX, innerH, d, w / 2 - rimX / 2, baseH + innerH / 2, 0, matMain, true, true);  // 동측 벽면 테두리
        this.addBox(grp, innerW, innerH, rimZ, 0, baseH + innerH / 2, -d / 2 + rimZ / 2, matMain, true, true); // 북측 테두리
        this.addBox(grp, innerW, innerH, rimZ, 0, baseH + innerH / 2, d / 2 - rimZ / 2, matMain, true, true);  // 남측 테두리
        // 상단 졸리컷 포세린 엣지 프레임
        this.addBox(grp, rimX + 0.004, 0.012, d + 0.004, -w / 2 + rimX / 2, h + 0.004, 0, rimJollyMat, false, true);
        this.addBox(grp, rimX + 0.004, 0.012, d + 0.004, w / 2 - rimX / 2, h + 0.004, 0, rimJollyMat, false, true);
        this.addBox(grp, innerW, 0.012, rimZ + 0.004, 0, h + 0.004, -d / 2 + rimZ / 2, rimJollyMat, false, true);
        this.addBox(grp, innerW, 0.012, rimZ + 0.004, 0, h + 0.004, d / 2 - rimZ / 2, rimJollyMat, false, true);
        // 하단 실리콘/섀도우 라인
        this.addBox(grp, w + 0.004, 0.014, d + 0.004, 0, 0.007, 0, new THREE.MeshStandardMaterial({ color: 0xb8afa3, roughness: 0.8 }), false, false);

        // 2) 유광 화이트 아크릴/SMC 욕조 내부 바디 + 경사진 등받이 + 상단 플랜지 립
        const wallT = 0.024;
        this.addBox(grp, innerW, 0.025, innerD, 0, baseH + 0.012, 0, tubWhiteMat, false, true);
        this.addBox(grp, wallT, innerH, innerD, -innerW / 2 + wallT / 2, baseH + innerH / 2, 0, tubInnerShade, false, true);
        this.addBox(grp, wallT, innerH, innerD, innerW / 2 - wallT / 2, baseH + innerH / 2, 0, tubInnerShade, false, true);
        this.addBox(grp, innerW, innerH, wallT, 0, baseH + innerH / 2, -innerD / 2 + wallT / 2, tubInnerShade, false, true);
        this.addBox(grp, innerW, innerH, wallT, 0, baseH + innerH / 2, innerD / 2 - wallT / 2, tubInnerShade, false, true);
        // 인체공학적 경사 등받이 (남측 +Z 방향)
        const slopeH = Math.hypot(innerH * 0.92, 0.16);
        const slopeMesh = new THREE.Mesh(new THREE.BoxGeometry(innerW - 0.04, slopeH, 0.026), tubWhiteMat);
        slopeMesh.position.set(0, baseH + innerH * 0.48, fz * (innerD / 2 - 0.095));
        slopeMesh.rotation.x = -fz * 0.34;
        slopeMesh.receiveShadow = true;
        grp.add(slopeMesh);
        // 아크릴 욕조 상단 얇은 화이트 립 테두리 (타일 에이프런 위에 깔끔하게 얹힌 실물 디테일)
        const lipW = 0.028;
        this.addBox(grp, lipW, 0.012, innerD + lipW * 2, -innerW / 2 - lipW / 2 + 0.01, h + 0.012, 0, tubWhiteMat, false, true);
        this.addBox(grp, lipW, 0.012, innerD + lipW * 2, innerW / 2 + lipW / 2 - 0.01, h + 0.012, 0, tubWhiteMat, false, true);
        this.addBox(grp, innerW + lipW * 2, 0.012, lipW, 0, h + 0.012, -innerD / 2 - lipW / 2 + 0.01, tubWhiteMat, false, true);
        this.addBox(grp, innerW + lipW * 2, 0.012, lipW, 0, h + 0.012, innerD / 2 + lipW / 2 - 0.01, tubWhiteMat, false, true);

        // 3) 크롬 팝업 배수구 & 오버플로우 링 (북측 배관 방향)
        const drain = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.008, 20), chromeTubMat);
        drain.position.set(0, baseH + 0.026, -fz * (innerD * 0.34));
        grp.add(drain);
        const overflow = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.012, 16), chromeTubMat);
        overflow.rotation.x = Math.PI / 2;
        overflow.position.set(0, h - 0.09, -fz * (innerD / 2 - 0.022));
        grp.add(overflow);

        // 4) 스파 우드 배스 트레이 + 돌돌 만 크림 타월 포인트
        this.addBox(grp, w * 0.94, 0.02, 0.17, 0, h + 0.026, fz * (d * 0.08), trayWoodMat, true, true);
        const bathRoll = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.13, 14), new THREE.MeshStandardMaterial({ color: 0xf5f0e7, roughness: 0.88 }));
        bathRoll.rotation.z = Math.PI / 2;
        bathRoll.position.set(0.06, h + 0.068, fz * (d * 0.08));
        grp.add(bathRoll);
        break;
      }
      case "wall": {
        const isStorageWall = !item.structural && item.finish !== "glass" && (item.id === "it-partition" || /수납.*가벽|붙박이/.test(item.label || "")) && d >= 0.35;
        if (isStorageWall) {
          this.buildOpenableCabinet(grp, item, w, h, d, matMain, matDark, fz, null);
        } else {
          this.addBox(grp, w, h, d, 0, h / 2, 0, matMain, item.finish !== "glass", true);
          if (item.finish !== "glass") {
            const capCol = item.structural ? 0xc84b31 : item.id === "it-bath-part" ? 0xe6ddd0 : 0xc9bfb1;
            const capMat = new THREE.MeshStandardMaterial({ color: capCol, roughness: 0.58 });
            this.addBox(grp, w + 0.01, item.structural ? 0.036 : 0.02, d + 0.01, 0, h + (item.structural ? 0.018 : 0.01), 0, capMat, false, false);
          }
          if (item.structural) {
            const baseMat = new THREE.MeshBasicMaterial({ color: 0xc84b31, transparent: true, opacity: 0.3 });
            this.addBox(grp, w + 0.05, 0.014, d + 0.05, 0, 0.015, 0, baseMat, false, false);
          }
        }
        break;
      }
      default: {
        const isCabinet =
          !item.structural &&
          item.finish !== "glass" &&
          h >= 0.62 &&
          Math.min(w, d) >= 0.24 &&
          (item.id === "it-tv-side-cab" || !/벤치|바닥|보일러|기둥/.test(item.label || ""));
        if (isCabinet) {
          const effCabH = item.id === "it-tv-side-cab" ? Math.min(h, Math.max(1.25, this.getWallHeight())) : h;
          this.buildOpenableCabinet(grp, item, w, effCabH, d, matMain, matDark, fz, null);
        } else {
          this.addBox(grp, w, h, d, 0, h / 2, 0, matMain, item.finish !== "glass", true);
          if (item.structural) {
            const capMat = new THREE.MeshStandardMaterial({ color: 0xc84b31, roughness: 0.55 });
            this.addBox(grp, w + 0.01, 0.032, d + 0.01, 0, h + 0.016, 0, capMat, false, false);
          }
        }
        break;
      }
    }

    grp.position.set(item.x, yBase, item.z * fz);
    grp.rotation.y = THREE.MathUtils.degToRad((item.rotY || 0) * fz);
    return grp;
  }

  // 붙박이장·신발장·히든수납장·상부장·수납가벽: 벽 반대쪽(실내 방향) 자동 판별 + 내부 선반/옷봉 + 여닫이 도어!
  detectCabinetFrontFace(item, w, d, fz) {
    // 1) 기본 배치 304호 주요 가구 정밀 지정 (벽 반대쪽 100% 보장)
    if (item.id === "it-shoe") return { axis: "x", sign: -1 }; // 전실 동측벽 → 서쪽(전실) 열림
    if (item.id === "it-hall-closet" || item.id === "it-hidden1" || item.id === "it-tv-side-cab") return { axis: "z", sign: fz }; // 북측벽 → 남쪽(복도/거실) 열림
    if (item.id === "it-master-ward" || item.id === "it-hidden2" || item.id === "it-game-cab") return { axis: "z", sign: -fz }; // 남측벽 → 북쪽(방/거실) 열림
    if (item.id === "it-partition") return { axis: "z", sign: fz }; // 침실2 방향 열림

    // 2) 사용자 신규 추가 가구: 가장 가까운 벽의 반대편(열린 실내) 자동 감지
    const axis = w < d * 0.72 ? "x" : "z";
    const rotRad = THREE.MathUtils.degToRad((item.rotY || 0) * fz);
    const cosR = Math.cos(rotRad);
    const sinR = Math.sin(rotRad);
    const probeDist = (axis === "x" ? w : d) / 2 + 0.28;
    const scoreSide = (sign) => {
      const lx = axis === "x" ? sign * probeDist : 0;
      const lz = axis === "z" ? sign * probeDist : 0;
      const wx = item.x + lx * cosR + lz * sinR;
      const wz = item.z * fz - lx * sinR + lz * cosR;
      let blocked = 0;
      for (const wl of this.wallColliders) {
        if (wx > wl.minX - 0.12 && wx < wl.maxX + 0.12 && wz > wl.minZ - 0.12 && wz < wl.maxZ + 0.12) {
          blocked += 10;
        }
      }
      return blocked;
    };
    const posBlocked = scoreSide(1);
    const negBlocked = scoreSide(-1);
    if (posBlocked !== negBlocked) return { axis, sign: posBlocked < negBlocked ? 1 : -1 };
    return { axis, sign: axis === "x" ? -1 : fz };
  }

  buildOpenableCabinet(grp, item, w, h, d, matMain, matDark, fz, matGlow = null) {
    const isOpen = this.furnitureOpenMap.has(item.id) ? this.furnitureOpenMap.get(item.id) : !!this.options.furnDoorsOpen;
    const { axis, sign } = this.detectCabinetFrontFace(item, w, d, fz);
    const t = 0.025;
    const doorT = 0.022;
    const innerMat = new THREE.MeshStandardMaterial({ color: 0xe3d8c8, roughness: 0.8 });
    const handleMat = new THREE.MeshStandardMaterial({ color: 0x5c5349, roughness: 0.4, metalness: 0.45 });
    const panels = [];

    if (axis === "z") {
      const bodyD = Math.max(0.14, d - doorT);
      const bodyZ = -sign * (doorT / 2);
      // 후면·좌·우·상·하 몸통
      this.addBox(grp, w, h, t, 0, h / 2, bodyZ - sign * (bodyD / 2 - t / 2), matMain);
      this.addBox(grp, t, h, bodyD, -w / 2 + t / 2, h / 2, bodyZ, matMain);
      this.addBox(grp, t, h, bodyD, w / 2 - t / 2, h / 2, bodyZ, matMain);
      this.addBox(grp, w, t, bodyD, 0, h - t / 2, bodyZ, matMain);
      this.addBox(grp, w, t, bodyD, 0, t / 2, bodyZ, matMain);
      // 내부 선반 / 행거 봉 (깊이 48cm 미만 얕은 수납장은 옷봉 없이 깔끔한 다단 선반!)
      const hasRod = h >= 1.65 && d >= 0.48;
      const shelfCount = hasRod ? 3 : h >= 1.5 ? 4 : 2;
      for (let i = 1; i <= shelfCount; i++) {
        const sy = hasRod && i === 2 ? h * 0.78 : (h * i) / (shelfCount + 1);
        this.addBox(grp, Math.max(0.1, w - t * 2), 0.02, Math.max(0.1, bodyD - t * 1.5), 0, sy, bodyZ, innerMat, false, false);
      }
      if (hasRod) {
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, Math.max(0.15, w - t * 2 - 0.04), 10), handleMat);
        rod.rotation.z = Math.PI / 2;
        rod.position.set(0, h * 0.72, bodyZ);
        grp.add(rod);
      }
      // 여닫이 도어 분할 (폭 ~45~55cm 기준 1~6짝)
      const doorCount = Math.max(1, Math.min(6, Math.round(w / 0.5)));
      const slotW = w / doorCount;
      const doorZ = sign * (d / 2 - doorT / 2);
      for (let i = 0; i < doorCount; i++) {
        const isRightHinge = doorCount > 1 && i % 2 === 1;
        const leftEdge = -w / 2 + i * slotW;
        const pw = slotW - 0.008;
        const pivot = new THREE.Group();
        pivot.position.set(isRightHinge ? leftEdge + slotW - 0.004 : leftEdge + 0.004, h / 2, doorZ);
        const leafOffX = isRightHinge ? -pw / 2 : pw / 2;
        this.addBox(pivot, pw, h - 0.012, doorT, leafOffX, 0, 0, matMain);
        // 미니멀 세로 손잡이
        const hOffX = isRightHinge ? -pw + 0.04 : pw - 0.04;
        this.addBox(pivot, 0.014, Math.min(0.24, h * 0.2), 0.018, hOffX, Math.min(0.12, h * 0.08), sign * (doorT / 2 + 0.009), handleMat, false, false);
        const openRotY = (isRightHinge ? 1 : -1) * sign * 1.6;
        pivot.rotation.y = isOpen ? openRotY : 0;
        grp.add(pivot);
        panels.push({ pivot, openRotY });
      }
    } else {
      const bodyW = Math.max(0.14, w - doorT);
      const bodyX = -sign * (doorT / 2);
      // 후면·전·후·상·하 몸통 (X 방향 전면)
      this.addBox(grp, t, h, d, bodyX - sign * (bodyW / 2 - t / 2), h / 2, 0, matMain);
      this.addBox(grp, bodyW, h, t, bodyX, h / 2, -d / 2 + t / 2, matMain);
      this.addBox(grp, bodyW, h, t, bodyX, h / 2, d / 2 - t / 2, matMain);
      this.addBox(grp, bodyW, t, d, bodyX, h - t / 2, 0, matMain);
      this.addBox(grp, bodyW, t, d, bodyX, t / 2, 0, matMain);
      // 신발장·수납장 내부 이동식 다단 선반
      const shelfCount = h >= 1.4 ? 4 : 2;
      for (let i = 1; i <= shelfCount; i++) {
        this.addBox(grp, Math.max(0.1, bodyW - t * 1.5), 0.02, Math.max(0.1, d - t * 2), bodyX, (h * i) / (shelfCount + 1), 0, innerMat, false, false);
      }
      // 여닫이 도어 분할 (Z 길이 기준 1~6짝)
      const doorCount = Math.max(1, Math.min(6, Math.round(d / 0.5)));
      const slotD = d / doorCount;
      const doorX = sign * (w / 2 - doorT / 2);
      for (let i = 0; i < doorCount; i++) {
        const isPosZHinge = doorCount > 1 && i % 2 === 1;
        const negEdge = -d / 2 + i * slotD;
        const pd = slotD - 0.008;
        const pivot = new THREE.Group();
        pivot.position.set(doorX, h / 2, isPosZHinge ? negEdge + slotD - 0.004 : negEdge + 0.004);
        const leafOffZ = isPosZHinge ? -pd / 2 : pd / 2;
        this.addBox(pivot, doorT, h - 0.012, pd, 0, 0, leafOffZ, matMain);
        const hOffZ = isPosZHinge ? -pd + 0.04 : pd - 0.04;
        this.addBox(pivot, 0.018, Math.min(0.24, h * 0.2), 0.014, sign * (doorT / 2 + 0.009), Math.min(0.12, h * 0.08), hOffZ, handleMat, false, false);
        const openRotY = (isPosZHinge ? -1 : 1) * sign * 1.6;
        pivot.rotation.y = isOpen ? openRotY : 0;
        grp.add(pivot);
        panels.push({ pivot, openRotY });
      }
    }

    if (matGlow) {
      this.addBox(grp, w * 0.72, 0.03, d * 0.9, 0, -0.02, 0, matGlow, false, false);
    }

    grp.traverse((o) => {
      o.userData.furnDoorId = item.id;
    });
    this.furnitureDoorControllers.push({
      id: item.id,
      name: item.label || "수납장",
      isOpen,
      progress: isOpen ? 1 : 0,
      panels,
      drawers: []
    });
  }

  rebuildEditableItems() {
    this.disposeGroup(this.editableGroup);
    this.clearSelectionHelper();

    const g = new THREE.Group();
    this.editableGroup = g;
    this.itemMeshMap.clear();
    this.slidingDoorControllers = [];
    this.furnitureDoorControllers = [];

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

  toggleFurnitureDoorById(furnId) {
    const fc = this.furnitureDoorControllers.find((f) => f.id === furnId);
    if (!fc) return null;
    fc.isOpen = !fc.isOpen;
    this.furnitureOpenMap.set(fc.id, fc.isOpen);
    if (this.callbacks.onDoorToggle) {
      this.callbacks.onDoorToggle({ id: fc.id, name: fc.name, isOpen: fc.isOpen });
    }
    return fc;
  }

  toggleAllFurnitureDoors(openState) {
    const next = typeof openState === "boolean" ? openState : !this.options.furnDoorsOpen;
    this.options.furnDoorsOpen = next;
    for (const fc of this.furnitureDoorControllers) {
      fc.isOpen = next;
      this.furnitureOpenMap.set(fc.id, next);
    }
    return next;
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
    g.updateMatrixWorld(true);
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
    g.updateMatrixWorld(true);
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

  addItemAt(templateKey, worldX, worldZ, overrides = null) {
    const tpl = ITEM_TEMPLATES[templateKey] || ITEM_TEMPLATES.wall;
    const fz = this.options.flippedV ? -1 : 1;
    const step = this.options.snapStep || 0.05;
    const item = {
      id: `it-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      ...tpl,
      ...(overrides && typeof overrides === "object" ? overrides : {}),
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

  addItem(templateKey, overrides = null) {
    const tx = this.controls ? this.controls.target.x : -0.5;
    const tz = this.controls ? this.controls.target.z : 0;
    return this.addItemAt(templateKey, tx, tz, overrides);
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
    if (!this._projVec) this._projVec = new THREE.Vector3();
    this._projVec.set(vx, vy, vz).project(this.camera);
    if (this._projVec.z > 1) return null;
    return { x: (this._projVec.x * 0.5 + 0.5) * w, y: (-this._projVec.y * 0.5 + 0.5) * h };
  }

  updateLabels(force = false) {
    if (!this.labelLayer || !this.camera || !this.renderer) return;
    const w = this._viewW || this.renderer.domElement.clientWidth;
    const h = this._viewH || this.renderer.domElement.clientHeight;
    const hideAll = this.options.fpMode || this.tourActive;
    // 60FPS 최적화: 카메라·옵션 변화 없으면 DOM 프로젝션 완전 스킵!
    const cp = this.camera.position;
    const cq = this.camera.quaternion;
    const sig = `${w}|${h}|${hideAll ? 1 : 0}|${this.options.showLabels ? 1 : 0}|${this.options.showStructural ? 1 : 0}|${this.selectedId || ""}|${this.measurePtA ? 1 : 0}|${this.measurePtB ? 1 : 0}|${cp.x.toFixed(3)},${cp.y.toFixed(3)},${cp.z.toFixed(3)}|${cq.x.toFixed(3)},${cq.y.toFixed(3)},${cq.z.toFixed(3)},${cq.w.toFixed(3)}`;
    if (!force && sig === this._lastCamSig) return;
    this._lastCamSig = sig;

    // Room labels (1인칭·자동투어 모드에서는 시야 방해 없도록 자동 숨김)
    for (const { item, el } of this.labelEls) {
      if (!this.options.showLabels || hideAll) {
        if (el.style.opacity !== "0") el.style.opacity = "0";
        continue;
      }
      const pt = this.projectToScreen(this.wx(item.px), item.y, this.wz(item.py), w, h);
      if (!pt) {
        if (el.style.opacity !== "0") el.style.opacity = "0";
      } else {
        if (el.style.opacity !== "1") el.style.opacity = "1";
        el.style.transform = `translate3d(${pt.x.toFixed(1)}px, ${pt.y.toFixed(1)}px, 0) translate(-50%, -50%)`;
      }
    }

    // Structural load-bearing wall & protruding pillar labels
    for (const { item, el } of this.structLabelEls) {
      if (!this.options.showStructural || hideAll) {
        if (el.style.opacity !== "0") el.style.opacity = "0";
        continue;
      }
      const pt = this.projectToScreen(this.wx(item.px), item.y, this.wz(item.py), w, h);
      if (!pt) {
        if (el.style.opacity !== "0") el.style.opacity = "0";
      } else {
        if (el.style.opacity !== "1") el.style.opacity = "1";
        el.style.transform = `translate3d(${pt.x.toFixed(1)}px, ${pt.y.toFixed(1)}px, 0) translate(-50%, -50%)`;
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
    const prevTex = this.options.texturesOn;
    const prevTheme = this.options.materialTheme;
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

    if (
      prevFlip !== this.options.flippedV ||
      prevWall !== this.options.wallMode ||
      prevStruct !== this.options.showStructural ||
      prevTex !== this.options.texturesOn ||
      prevTheme !== this.options.materialTheme
    ) {
      this.rebuildShell();
      this.rebuildEditableItems();
    }
    if (prevBp !== this.options.blueprintOpacity || prevFlip !== this.options.flippedV) {
      this.syncBlueprintTransform();
    }
    if (prevFlip !== this.options.flippedV) {
      this.rebuildExterior();
      this.applySolarState();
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
    this._viewW = w;
    this._viewH = h;
    this._lastCamSig = "";
  }

  // 🎬 30초 시네마틱 자동 홈투어 (현관 → 복도 → 거실 → 주방·다이닝 → 공용욕실 → 안방 → 침실2 → 북측방)
  startTour(durationSec = 30) {
    if (!this.mounted) return false;
    if (this.tourActive) this.stopTour(false);

    this.tourPrevWallMode = this.options.wallMode;
    this.tourPrevDoorsOpen = this.options.doorsOpen;
    this.tourPrevFP = this.options.fpMode;
    this.tourPrevOrbitPos.copy(this.perspCamera.position);
    this.tourPrevOrbitTarget.copy(this.controls.target);

    if (this.options.ortho2D) {
      this.options.ortho2D = false;
      this.camera = this.perspCamera;
      this.controls.object = this.perspCamera;
      this.controls.enableRotate = true;
    }
    this.options.fpMode = false;
    this.options.wallMode = "full";
    this.options.doorsOpen = true;
    this.controls.enabled = false;
    this.animatingCamera = false;
    this.perspCamera.fov = 62;
    this.perspCamera.updateProjectionMatrix();
    this.rebuildShell();
    this.rebuildEditableItems();

    const eye = 1.54;
    const pt = (px, py, y = eye) => new THREE.Vector3(this.wx(px), y, this.wz(py));
    const keyframes = [
      { t: 0.0, pos: pt(572, 290), look: pt(548, 348, 1.25), room: "① 전실 · 현관 입구", desc: "현관 방화문 · 띄움 신발장 · 벤치 · 패브릭 원슬라이딩 중문" },
      { t: 0.12, pos: pt(542, 338), look: pt(470, 342, 1.38), room: "② 실내 복도", desc: "중문 통과 · 246cm 풀하이트 붙박이장 & 길쭉한 전신거울" },
      { t: 0.24, pos: pt(430, 355), look: pt(295, 355, 1.32), room: "③ 거실 진입", desc: "탁 트인 확장 거실 · 린넨 커튼 · 3층 정문 중앙 조망" },
      { t: 0.36, pos: pt(312, 398), look: pt(298, 304, 1.28), room: "③ 거실 · TV 아트월", desc: "기둥 사이 TV 반매립 히든수납 · 창가 수납장 · 올리브나무 화분" },
      { t: 0.48, pos: pt(360, 412), look: pt(505, 405, 1.22), room: "④ 주방 · 다이닝", desc: "상·하부장 · LG 식기세척기 · 뚱냉 · 4인 식탁 & 수납 가벽" },
      { t: 0.60, pos: pt(462, 428), look: pt(528, 392, 1.2), room: "④ 주방 공간감", desc: "동선 체크 완료 · 인덕션·식세기·언더싱크볼 일자 주방" },
      { t: 0.72, pos: pt(412, 305), look: pt(485, 266, 1.18), room: "⑧ 공용욕실", desc: "600각 포세린 타일 에이프런 욕조 · 전실 환기창 · 슬라이드 거울장" },
      { t: 0.82, pos: pt(396, 466), look: pt(302, 520, 1.12), room: "⑥ 안방 · 발코니", desc: "퀸 침대 · 붙박이장 · 린넨 커튼 · 세탁실 발코니 연결" },
      { t: 0.91, pos: pt(472, 488), look: pt(538, 545, 1.15), room: "⑦ 침실2 (확장방)", desc: "90cm 출입구 · 주방 수납 겸용 가벽으로 분리된 독립 방" },
      { t: 1.0, pos: pt(384, 274), look: pt(282, 234, 1.15), room: "⑤ 북측방", desc: "기존 붙박이 철거 · 리터로봇4 배치 · 서측 2분할 외창" }
    ];

    this.tourStops = keyframes;
    this.tourCurvePos = new THREE.CatmullRomCurve3(keyframes.map((k) => k.pos), false, "catmullrom", 0.4);
    this.tourCurveLook = new THREE.CatmullRomCurve3(keyframes.map((k) => k.look), false, "catmullrom", 0.4);
    this.tourDuration = Math.max(12, Number(durationSec) || 30);
    this.tourElapsed = 0;
    this.tourActive = true;
    this.tourLastEmitTime = 0;
    this._lastCamSig = "";

    if (this.callbacks.onTourUpdate) {
      this.callbacks.onTourUpdate({
        active: true,
        progress: 0,
        room: keyframes[0].room,
        desc: keyframes[0].desc,
        secLeft: Math.ceil(this.tourDuration)
      });
    }
    return true;
  }

  stopTour(restoreView = true) {
    if (!this.tourActive) return false;
    this.tourActive = false;
    this.perspCamera.fov = 42;
    this.perspCamera.updateProjectionMatrix();
    this.controls.enabled = true;
    if (restoreView) {
      this.options.wallMode = this.tourPrevWallMode || "cutaway";
      this.options.doorsOpen = this.tourPrevDoorsOpen;
      this.perspCamera.position.copy(this.tourPrevOrbitPos);
      this.controls.target.copy(this.tourPrevOrbitTarget);
      this.controls.update();
      this.rebuildShell();
      this.rebuildEditableItems();
    }
    this._lastCamSig = "";
    if (this.callbacks.onTourUpdate) {
      this.callbacks.onTourUpdate({ active: false, progress: 0, room: "", desc: "", secLeft: 0 });
    }
    return true;
  }

  startLoop() {
    const lookTarget = new THREE.Vector3();
    const tick = (now) => {
      this.rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTime) / 1000));
      this.lastFrameTime = now;

      if (this.tourActive && this.tourCurvePos && this.tourCurveLook) {
        this.tourElapsed += dt;
        const u = Math.min(1, this.tourElapsed / this.tourDuration);
        const pos = this.tourCurvePos.getPointAt(u);
        const lk = this.tourCurveLook.getPointAt(u);
        this.camera.position.copy(pos);
        this.camera.lookAt(lk);
        if (now - this.tourLastEmitTime > 120 || u >= 1) {
          this.tourLastEmitTime = now;
          let curStop = this.tourStops[0];
          for (const st of this.tourStops) {
            if (u >= st.t - 0.04) curStop = st;
          }
          if (this.callbacks.onTourUpdate) {
            this.callbacks.onTourUpdate({
              active: u < 1,
              progress: u,
              room: curStop.room,
              desc: curStop.desc,
              secLeft: Math.max(0, Math.ceil(this.tourDuration - this.tourElapsed))
            });
          }
        }
        if (u >= 1) {
          this.stopTour(true);
        }
      } else if (this.options.fpMode) {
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
        // 조감도 · 편집 · 2D직교 모드에서도 WASD (+ Shift 빠르게) 부드러운 카메라 시점 이동!
        const hasOrbitMove = this.fpMove.forward || this.fpMove.back || this.fpMove.left || this.fpMove.right;
        if (hasOrbitMove && this.controls) {
          this.animatingCamera = false;
          const camFwd = new THREE.Vector3();
          this.camera.getWorldDirection(camFwd);
          camFwd.y = 0;
          if (camFwd.lengthSq() < 1e-4) {
            camFwd.set(0, 1, 0).applyQuaternion(this.camera.quaternion);
            camFwd.y = 0;
          }
          camFwd.normalize();
          const camRight = new THREE.Vector3().crossVectors(camFwd, new THREE.Vector3(0, 1, 0)).normalize();

          let mx = 0;
          let mz = 0;
          if (this.fpMove.forward) {
            mx += camFwd.x;
            mz += camFwd.z;
          }
          if (this.fpMove.back) {
            mx -= camFwd.x;
            mz -= camFwd.z;
          }
          if (this.fpMove.right) {
            mx += camRight.x;
            mz += camRight.z;
          }
          if (this.fpMove.left) {
            mx -= camRight.x;
            mz -= camRight.z;
          }
          const mLen = Math.hypot(mx, mz);
          if (mLen > 0.001) {
            const dist = this.options.ortho2D ? 12 : this.camera.position.distanceTo(this.controls.target);
            const panSpeed = Math.max(4.0, Math.min(22.0, dist * 0.65)) * (this.fpMove.sprint ? 1.9 : 1.0) * dt;
            const stepX = (mx / mLen) * panSpeed;
            const stepZ = (mz / mLen) * panSpeed;
            const maxRange = this.options.showExterior ? 72 : 18;
            const nextTx = Math.max(-maxRange, Math.min(maxRange, this.controls.target.x + stepX));
            const nextTz = Math.max(-maxRange, Math.min(maxRange, this.controls.target.z + stepZ));
            const dx = nextTx - this.controls.target.x;
            const dz = nextTz - this.controls.target.z;
            this.controls.target.x = nextTx;
            this.controls.target.z = nextTz;
            this.camera.position.x += dx;
            this.camera.position.z += dz;
          }
        }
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
      for (const fc of this.furnitureDoorControllers) {
        const targetP = fc.isOpen ? 1 : 0;
        if (Math.abs(fc.progress - targetP) > 0.003) {
          fc.progress += (targetP - fc.progress) * Math.min(1, dt * 10);
          if (Math.abs(fc.progress - targetP) <= 0.003) fc.progress = targetP;
          for (const p of fc.panels) {
            if (p.axis === "x") p.pivot.rotation.x = p.openRotX * fc.progress;
            else p.pivot.rotation.y = p.openRotY * fc.progress;
          }
          for (const d of fc.drawers) {
            d.group.position[d.axis] = d.closedPos + (d.openPos - d.closedPos) * fc.progress;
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
  addItem: (tpl, overrides) => instance.addItem(tpl, overrides),
  addItemAt: (tpl, wx, wz, overrides) => instance.addItemAt(tpl, wx, wz, overrides),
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
  toggleAllFurnitureDoors: (openState) => instance.toggleAllFurnitureDoors(openState),
  toggleFurnitureDoorById: (id) => instance.toggleFurnitureDoorById(id),
  teleportFP: (spotKey) => instance.teleportFP(spotKey),
  setFPMove: (dir, active) => instance.setFPMove(dir, active),
  setFPEyeHeight: (m) => instance.setFPEyeHeight(m),
  startTour: (sec) => instance.startTour(sec),
  stopTour: (restore) => instance.stopTour(restore),
  isTourActive: () => !!instance.tourActive,
  requestFPLock: () => instance.requestFPLock(),
  exitFPLock: () => instance.exitFPLock(),
  isFPLocked: () => !!instance.fpPointerLocked,
  interactCenterDoor: () => instance.interactDoorAtNDC(0, 0, 3.6),
  createDefaultItems,
  ITEM_TEMPLATES,
  COLOR_PRESETS,
  resolveColorHex
};
