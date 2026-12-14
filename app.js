(() => {
  "use strict";

  const STORAGE_KEY = "trivien304_data_v1";
  const FB_CONFIG_KEY = "trivien304_fb_config_v1";
  const ROLE_KEY = "trivien304_role_v1";
  const PIN_SESSION_KEY = "trivien304_pin_ok_v1";
  const PRIVATE_SESSION_KEY = "trivien304_private_ok_v1";
  const PRIVATE_PASSWORDS = ["230204"];
  const CLIENT_ID = "cli_" + Math.random().toString(36).slice(2, 10);

  const ROOMS = [
    "전체",
    "전실·현관",
    "복도",
    "거실",
    "주방·보조주방",
    "안방",
    "북측방",
    "확장방(드레스룸)",
    "욕실",
    "발코니(세탁실)"
  ];

  // 304호 정밀 건축 감사 완료된 전용부 인터랙티브 구역 (원본 923x676 기준, 1m = 40px)
  // ※ 공용부(엘리베이터 x=378..489, 홀 x=489..618, 계단실 x=618..735, y=75..272)는 제외
  const PLAN_ZONES = [
    {
      id: "entryway",
      num: "①",
      label: "넓은 전실",
      room: "전실·현관",
      x: 502, y: 272, w: 116, h: 96,
      points: [[526, 272], [618, 272], [618, 368], [502, 368], [502, 307], [526, 307]],
      pinX: 564, pinY: 326,
      color: "#B67B52",
      spec: "약 228 × 161cm · 엘리베이터 홀 문(상단) 안쪽 단독 전실",
      expertTip: "신발장 표준 깊이 350~400mm · 하부 띄움 150~200mm + 간접센서등(3000K). 분리수거함 칸은 밑판 오픈형으로 짜면 넣고 빼기 편합니다. 현관↔복도 경계(좌측 x=502)에 상부 레일 슬라이드 중문 추천."
    },
    {
      id: "hallway",
      num: "②",
      label: "복도",
      room: "복도",
      x: 434, y: 312, w: 68, h: 56,
      pinX: 468, pinY: 342,
      color: "#335C67",
      spec: "현관 중문 통과 직후 실내 복도 · 상단 붙박이(기존) + 하단 주방뒷벽 거울",
      expertTip: "주 통로 최소 900mm 확보. 상단 붙박이장은 깊이가 얕아(외투 수납 불가) 생활잡화·가방·청소용품 선반형 수납장으로 구성하는 것이 실용적입니다. 반대쪽 길쭉한 전신거울 위 3000K 스팟/라인 조명을 더하면 복도가 넓어 보입니다."
    },
    {
      id: "living",
      num: "③",
      label: "거실 (확장)",
      room: "거실",
      x: 187, y: 297, w: 245, h: 147,
      pinX: 306, pinY: 338,
      color: "#2563AF",
      spec: "세로 377cm 확장 완료 · TV 반매립/게임기 수납장 · 곡선 우물천장·마그네틱 조명 · 시스템에어컨(실링팬 X)",
      expertTip: "IES 거실 권장 조도 150~300 lux: 우물천장 간접등(3000K, 휴식) + 마그네틱·다운라이트(3500~4000K, 주광) 레이어링 추천. TV↔게임기 수납장 매립 CD관(28~36mm) + PS5 발열 통풍 타공 필수 체크."
    },
    {
      id: "kitchen",
      num: "④",
      label: "주방·식당",
      room: "주방·보조주방",
      x: 435, y: 373, w: 182, h: 113,
      pinX: 500, pinY: 430,
      color: "#8A5430",
      spec: "주방 베란다 확장(냉장고 배치) · 싱크대 기존 벽 유지 · 식세기 3안(카운터탑/밀레 단올림/하부) 고민",
      expertTip: "IES 주방 조리대 권장 300~750 lux → 상부장 하부 LED 간접등(4000K) 필수! 베란다 확장 시 기존 가스보일러실 독립 단열 도어 구획 필수. 밀레 단올림 식세기는 싱크볼과 급배수 거리(1.5~2m 내)·600×600 가구 프레임·단독 220V 콘센트 확인."
    },
    {
      id: "north",
      num: "⑤",
      label: "북측방",
      room: "북측방",
      x: 207, y: 179, w: 168, h: 112,
      pinX: 294, pinY: 229,
      color: "#2563AF",
      spec: "기존 붙박이장 완전 철거 · 리터로봇4(고양이 자동화장실) 배치 + 상시전원 콘센트",
      expertTip: "기존 붙박이장 철거 후 바닥·벽면 평탄화 및 외벽 단열·샷시 점검. 리터로봇4(56×68×75cm) 배치 코너에 상시전원 콘센트 1구 지정 및 환기 동선 체크."
    },
    {
      id: "master",
      num: "⑥",
      label: "안방",
      room: "안방",
      x: 257, y: 450, w: 128, h: 142,
      pinX: 321, pinY: 486,
      color: "#8A5430",
      spec: "가로 321 × 세로 350cm · 기존 붙박이장 철거 후 재설치 · ㄱ자 간접등박스",
      expertTip: "IES 침실 권장 50~150 lux, 저녁 2700~3000K 전구색으로 숙면 유도. 침대 양옆 최소 600mm 동선 및 침대 프레임 폭 확정 후 사이드 콘센트/스위치 높이 맞춤 시공."
    },
    {
      id: "room2",
      num: "⑦",
      label: "침실2 (확장)",
      room: "확장방(드레스룸)",
      x: 452, y: 486, w: 165, h: 106,
      pinX: 526, pinY: 552,
      color: "#2563AF",
      spec: "주방↔침실2 미닫이 철거 · 수납 겸용 가벽(붙박이장 벽) · 드레스룸/건조기·스타일러 검토",
      expertTip: "수납장 겸용 가벽(깊이 600mm) 시공 시 주방 소음 차단을 위해 뒷판 차음/흡음 보강 필수! 주방 식탁 의자 뒤 900mm 통로 확보 기준선과 출입구 옆 스위치·식탁 콘센트 배선을 함께 계획하세요."
    },
    {
      id: "bath-main",
      num: "⑧",
      label: "공용욕실",
      room: "욕실",
      x: 428, y: 237, w: 97, h: 69,
      pinX: 476, pinY: 272,
      color: "#4B6E82",
      spec: "아크릴/SMC 욕조 + 600각 포세린 타일 에이프런 마감 · 젠다이 · 전동댐퍼 환풍기",
      expertTip: "조적 욕조의 냉기·누수 위험을 줄이기 위해 아크릴/SMC 욕조를 시공한 뒤 겉면(에이프런)을 벽과 동일한 600각 무광 포세린 타일로 감싸 마감합니다. 올철거 후 2차 도막 방수, 욕조 하부 배수구 점검구 확보, 일반 거름망 유가(타일유가 X) 체크가 핵심입니다."
    },
    {
      id: "bath-master",
      num: "⑨",
      label: "부부욕실",
      room: "욕실",
      x: 391, y: 503, w: 55, h: 89,
      pinX: 418, pinY: 546,
      color: "#4B6E82",
      spec: "안방 욕실 · 최근 재시공 상태 실측 후 부분 리폼 vs 전체 교체 결정",
      expertTip: "최근 재시공된 방수·타일 컨디션이 양호하면 도기·수전·거울/조명(CRI 90+, 3500~4000K)만 포인트 교체해도 큰 비용을 아낄 수 있습니다. 실측 시 배수구·누수 흔적 필수 점검!"
    },
    {
      id: "balcony-cat",
      num: "⑩",
      label: "발코니·세탁",
      room: "발코니(세탁실)",
      x: 207, y: 450, w: 45, h: 142,
      pinX: 230, pinY: 504,
      color: "#D27823",
      spec: "폭 127cm · LG 워시콤보+미니워시(70×83×135cm · 슬림수전·단독 콘센트) + 탄성코트 (펫도어 ❌)",
      expertTip: "LG 워시콤보 + 하단 미니워시(소형 통돌이) 일체형 확정! 높이 135cm로 창문 채광을 덜 가립니다. 벽 밀착용 '슬림(납작) 수전' 교체 + 단독 220V 콘센트 + 세라믹 탄성코트 필수."
    }
  ];

  // 클릭 가능한 특수 시공 포인트 (누르면 바로 설명 + 해당 요구사항 카드 + 레퍼런스 사진 표시)
  const ARCH_HOTSPOTS = [
    {
      id: "hs-partition",
      title: "🧱 수납 겸용 가벽 (주방 ↔ 침실2)",
      room: "확장방(드레스룸)",
      reqIds: ["req-7"],
      desc: "기존 미닫이문을 철거하고 일반 석고 가벽 대신 '붙박이 수납장 자체가 가벽 역할'을 하도록 짜는 구조입니다. 침실2 쪽은 수납장, 주방 쪽은 깔끔한 식탁 벽면으로 활용합니다.",
      expertTip: "주방 소음 차단을 위해 수납장 뒷판 차음/흡음 보강 필수! 주방 식탁 의자 뒤 900mm 통로 확보 기준선 + 새 출입구 옆 스위치·식탁 콘센트 배선 확인."
    },
    {
      id: "hs-hidden1",
      title: "🚪 히든도어 수납장 ① (북측방 ↔ 공용욕실 사이)",
      room: "거실",
      reqIds: ["req-living-hidden"],
      desc: "폭 120cm 기존 붙박이장 자리입니다. 거실 벽면과 같은 스톤 필름 + 손잡이 없는 푸시래치로 벽처럼 감쪽같은 히든 수납장으로 마감합니다.",
      expertTip: "내부에 콘센트 1구를 넣어두면 무선청소기 숨김 충전 스테이션으로 활용하기 좋습니다."
    },
    {
      id: "hs-hidden2",
      title: "🚪 히든도어 수납장 ② (부부욕실 앞 코너 · 검토)",
      room: "거실",
      reqIds: ["req-living-hidden"],
      desc: "폭 148cm, 세로 깊이 약 132cm 코너입니다. 안방 문이 안쪽으로 열려 문 간섭은 없으며, 깊이 30~40cm 슬림 히든 수납장(하부 로봇청소기장)으로 시공 가능 여부를 실측 체크합니다.",
      expertTip: "깊이 35~40cm로 짜면 앞 통로 약 92cm 확보 가능(권장 90cm 충족). 침실2 새 출입구 위치와 함께 현장에서 실측 조율하세요."
    },
    {
      id: "hs-tv",
      title: "📺 TV 반매립 & 옆 게임기 세로 수납장",
      room: "거실",
      reqIds: ["req-living-tv"],
      desc: "거실 아트월 TV 반매립 + 터닝도어 옆 코너 세로형 키큰 수납장(PS5 · 닌텐도 스위치 · 셋탑박스 · 공유기 매립) 구역입니다.",
      expertTip: "수납장↔TV 뒤 굵은 매립 CD관(28~36mm) + 내부 멀티 콘센트·랜선 + PS5 발열 대비 통풍 타공 필수 체크!"
    },
    {
      id: "hs-door",
      title: "🚪 현관쪽 슬라이드 중문 (패브릭 유리 선호)",
      room: "전실·현관",
      reqIds: ["req-1"],
      desc: "거실 쪽이 아닌 '현관 쪽(전실↔복도 경계)'에 설치하는 슬라이드 중문입니다. 패브릭 유리 선호 vs 간살 고민 중입니다.",
      expertTip: "고양이 발 걸림·청소 편의를 위해 하부 무레일(상부 연동 원슬라이딩) 시공 가능 여부를 확인하세요."
    },
    {
      id: "hs-mirror",
      title: "🪞 복도 벽면 거울 (주방 뒷벽)",
      room: "복도",
      reqIds: ["req-1c"],
      desc: "복도 상단 풀하이트 붙박이장 맞은편 벽면에 설치하는 길쭉한 프레임리스 전신거울입니다.",
      expertTip: "거울 상부에 3000K 슬림 스팟/라인 조명을 더하면 좁은 복도가 훨씬 넓고 고급스러워 보입니다."
    },
    {
      id: "hs-fridge",
      title: "🧊 주방 베란다 확장 · 냉장고 자리",
      room: "주방·보조주방",
      reqIds: ["req-4"],
      desc: "주방 베란다를 확장해 냉장고를 배치하는 위치입니다. 싱크대는 기존 벽면을 유지하고, 식기세척기 3안(카운터탑/밀레 단올림/하부)을 함께 검토합니다.",
      expertTip: "기존 가스보일러는 독립 단열 도어(보일러실)로 구획 필수! 기존 삼성 비스포크 뚱냉 RF85A91033Y(91.2×93×185.3cm) 그대로 사용 → 후면 방열 5cm 포함 깊이 98cm·좌우 도어 개폐 여유(각 5~6cm)를 반영해 냉장고장·동선을 설계하세요."
    },
    {
      id: "hs-litter-north",
      title: "🤖 리터로봇4 자리 (북측방 내부 배치)",
      room: "북측방",
      reqIds: ["req-6"],
      desc: "고양이 자동 화장실(리터로봇4, 56×68×75cm)을 발코니가 아닌 북측방 내부에 배치합니다. 거실↔발코니 터닝도어 펫도어 타공 없이 단열과 비용을 깔끔하게 챙깁니다.",
      expertTip: "배치할 코너 벽면에 상시전원 콘센트를 미리 잡아두면 전선 노출 없이 깔끔하게 사용할 수 있습니다."
    },
    {
      id: "hs-washer",
      title: "🧺 LG 워시콤보+미니워시 구역 (슬림수전 교체 · 폭 127cm)",
      room: "발코니(세탁실)",
      reqIds: ["req-9"],
      desc: "워시타워 대신 LG 워시콤보(올인원 세탁건조기) + 하단 소형 통돌이 미니워시 결합형(70×83×135cm)으로 확정했습니다! 안방 발코니 폭 127cm에 깔끔하게 들어가며, 벽에 바짝 붙이려면 기존 돌출 수전을 '슬림(납작) 수전'으로 교체해야 합니다.",
      expertTip: "워시콤보+미니워시는 높이 135cm라 창문 채광 간섭이 적고, 하단 미니워시 서랍 개폐(앞 50cm) + 단독 220V 콘센트·배수구·바닥 수평을 실측 때 체크하세요."
    }
  ];

  const PROCESS_GROUPS = [
    "전체",
    "철거·샷시",
    "목공·주방",
    "전기·설비",
    "욕실·타일",
    "마감·가구·청소"
  ];

  let state = null;
  let currentRole = localStorage.getItem(ROLE_KEY) || "husband";
  let currentRoomFilter = "전체";
  let currentProcessFilter = "전체";
  let currentPlanIndex = 0;
  let planZoom = 100;
  let showPins = true;
  let showArch = true;
  let showZoneTint = false;
  let selectedZoneId = "hallway";
  let selectedHotspotId = null;
  let privateUnlocked = sessionStorage.getItem(PRIVATE_SESSION_KEY) === "1";

  // Firebase runtime
  let fbApp = null;
  let fbDb = null;
  let fbUnsub = null;
  let isApplyingRemote = false;
  let saveTimer = null;
  let lastLocalWriteId = "";

  // Helpers
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));
  const uid = (prefix) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function esc(str) {
    if (str === null || str === undefined) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function showToast(msg) {
    const el = $("#toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.remove("show"), 2300);
  }

  function setSyncStatus(mode, text) {
    const dot = $("#syncDot");
    const label = $("#syncText");
    dot.className = "sync-dot" + (mode === "online" ? " online" : mode === "error" ? " error" : "");
    label.textContent = text;
  }

  function getUnifiedNote(req) {
    if (typeof req.note === "string") return req.note;
    const h = (req.husbandNote || "").trim();
    const w = (req.wifeNote || "").trim();
    if (h && w) return `${h}\n${w}`;
    return h || w || "";
  }

  function mergeWithDefaults(loaded) {
    const def = deepClone(window.DEFAULT_PROJECT_DATA);
    def.requirements.forEach((r) => {
      r.note = getUnifiedNote(r);
      if (!Array.isArray(r.images)) r.images = r.image ? [r.image] : [];
    });
    if (!loaded || typeof loaded !== "object") return def;

    const mergedReqs = Array.isArray(loaded.requirements) ? deepClone(loaded.requirements) : deepClone(def.requirements);
    mergedReqs.forEach((req) => {
      if (req.room === "현관·복도") {
        req.room = (req.title || "").includes("복도") && !(req.title || "").includes("전실") ? "복도" : "전실·현관";
      }
      if (req.room === "발코니(캣존)") {
        req.room = "발코니(세탁실)";
      }
      req.note = getUnifiedNote(req);
      if (!Array.isArray(req.images)) {
        req.images = req.image ? [req.image] : [];
      }
    });

    // Keep user-edited cards intact, auto-refresh unedited default cards & add new default cards/photos
    def.requirements.forEach((defReq) => {
      const idx = mergedReqs.findIndex((x) => x.id === defReq.id);
      if (idx === -1) {
        mergedReqs.push(deepClone(defReq));
      } else {
        const existing = mergedReqs[idx];
        if (!existing._userEdited) {
          existing.room = defReq.room;
          existing.title = defReq.title;
          existing.priority = defReq.priority;
          existing.status = defReq.status;
          existing.note = defReq.note;
        }
        if (Array.isArray(defReq.images) && defReq.images.length > 0) {
          const cur = Array.isArray(existing.images) ? existing.images : [];
          defReq.images.forEach((imgPath) => {
            if (!cur.includes(imgPath)) cur.push(imgPath);
          });
          existing.images = cur;
        }
      }
    });

    // Also add new default meeting questions if missing
    const mergedQs = Array.isArray(loaded.meetingQuestions) ? deepClone(loaded.meetingQuestions) : deepClone(def.meetingQuestions);
    def.meetingQuestions.forEach((dq) => {
      const ex = mergedQs.find((x) => x.id === dq.id);
      if (!ex) mergedQs.push(deepClone(dq));
    });

    // Upgrade legacy 4 default briefing cards (brief-1..4) to the latest 6 first-meeting cards while preserving custom/edited cards
    let mergedBriefs = Array.isArray(loaded.briefingCards) ? deepClone(loaded.briefingCards) : deepClone(def.briefingCards);
    const hasOnlyLegacyBriefs =
      mergedBriefs.length > 0 &&
      mergedBriefs.every((b) => ["brief-1", "brief-2", "brief-3", "brief-4"].includes(b.id) && !b._userEdited);
    if (hasOnlyLegacyBriefs) {
      mergedBriefs = deepClone(def.briefingCards);
    }

    // Merge 0-11 process checklists (keep checked state, add newly bundled items)
    const mergedProcess = Array.isArray(loaded.processChecklists)
      ? deepClone(loaded.processChecklists)
      : deepClone(def.processChecklists || []);
    (def.processChecklists || []).forEach((dp) => {
      if (!mergedProcess.find((x) => x.id === dp.id)) {
        mergedProcess.push(deepClone(dp));
      }
    });

    // Remove default consultation-date items (tl-1, tl-2) if untouched, and clean tl-3 title
    const mergedTimeline = (Array.isArray(loaded.timeline) ? deepClone(loaded.timeline) : deepClone(def.timeline))
      .filter((t) => !((t.id === "tl-1" || t.id === "tl-2") && !t.date && !t.done))
      .map((t) => {
        if (t.id === "tl-3" && (t.title || "").includes("견적 비교")) {
          return { ...t, title: "인테리어 계약 및 공정 확정" };
        }
        return t;
      });

    return {
      ...def,
      ...loaded,
      briefingCards: mergedBriefs,
      requirements: mergedReqs,
      meetingQuestions: mergedQs,
      processChecklists: mergedProcess,
      timeline: mergedTimeline,
      meta: { ...def.meta, ...(loaded.meta || {}) },
      companies: {
        A: { ...def.companies.A, ...((loaded.companies && loaded.companies.A) || {}) },
        B: { ...def.companies.B, ...((loaded.companies && loaded.companies.B) || {}) }
      },
      budget: {
        ...def.budget,
        ...(loaded.budget || {}),
        items: Array.isArray(loaded.budget && loaded.budget.items) ? loaded.budget.items : def.budget.items
      },
      floorplans: def.floorplans
    };
  }

  function loadLocalState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return mergeWithDefaults(JSON.parse(raw));
    } catch (e) {
      console.warn("로컬 데이터 파싱 실패:", e);
    }
    return deepClone(window.DEFAULT_PROJECT_DATA);
  }

  function saveState(immediate = false) {
    if (isApplyingRemote) return;
    state.meta.updatedAt = new Date().toISOString();
    state.meta.updatedBy = currentRole === "husband" ? "남편" : "아내";

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      showToast("⚠️ 저장 공간이 부족합니다. 사진을 일부 정리해 주세요.");
      return;
    }

    if (!fbDb) return;

    const pushToCloud = () => {
      const payload = deepClone(state);
      const writeId = uid("w");
      lastLocalWriteId = writeId;
      payload._clientId = CLIENT_ID;
      payload._writeId = writeId;

      const sizeBytes = new Blob([JSON.stringify(payload)]).size;
      if (sizeBytes > 950000) {
        showToast("⚠️ 데이터 용량이 1MB에 근접했습니다. 일부 사진을 삭제해 주세요.");
        return;
      }

      const { collection, docId } = window.FIREBASE_DOC_PATH;
      fbDb.collection(collection).doc(docId).set(payload)
        .then(() => {
          setSyncStatus("online", "실시간 동기화됨");
        })
        .catch((err) => {
          console.error("Firestore 저장 오류:", err);
          setSyncStatus("error", "동기화 오류 (규칙/네트워크 확인)");
        });
    };

    clearTimeout(saveTimer);
    if (immediate) {
      pushToCloud();
    } else {
      saveTimer = setTimeout(pushToCloud, 650);
    }
  }

  // Firebase Config Parsing (accepts JSON or JS object snippet from Firebase Console)
  function parseFirebaseConfigInput(rawText) {
    if (!rawText || !rawText.trim()) return null;
    let text = rawText.trim();
    const match = text.match(/\{[\s\S]*\}/);
    if (match) text = match[0];

    try {
      return JSON.parse(text);
    } catch (_) {
      // Convert JS object literal keys to valid JSON
      const jsonish = text
        .replace(/\/\/.*$/gm, "")
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .replace(/(['"])?([a-zA-Z0-9_]+)(['"])?\s*:/g, '"$2":')
        .replace(/'/g, '"')
        .replace(/,\s*}/g, "}");
      return JSON.parse(jsonish);
    }
  }

  function getActiveFirebaseConfig() {
    const defCfg = window.DEFAULT_FIREBASE_CONFIG;
    if (defCfg && defCfg.apiKey && defCfg.projectId) {
      return defCfg;
    }
    try {
      const saved = localStorage.getItem(FB_CONFIG_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.apiKey && parsed.projectId) return parsed;
      }
    } catch (_) {}
    return null;
  }

  function disconnectFirebase() {
    if (fbUnsub) {
      fbUnsub();
      fbUnsub = null;
    }
    fbDb = null;
    setSyncStatus("local", "로컬 저장 모드");
  }

  function initFirebase(cfg, showFeedback = false) {
    disconnectFirebase();
    if (!cfg || !cfg.apiKey || !cfg.projectId) {
      setSyncStatus("local", "로컬 저장 모드");
      return;
    }
    if (typeof firebase === "undefined") {
      setSyncStatus("error", "Firebase SDK 로드 실패");
      return;
    }

    try {
      const appName = "trivien-" + cfg.projectId;
      const existing = firebase.apps.find((a) => a.name === appName);
      fbApp = existing || firebase.initializeApp(cfg, appName);
      fbDb = fbApp.firestore();
      setSyncStatus("online", "Firebase 연결 중...");

      const { collection, docId } = window.FIREBASE_DOC_PATH;
      const docRef = fbDb.collection(collection).doc(docId);

      fbUnsub = docRef.onSnapshot(
        (snap) => {
          if (!snap.exists) {
            // Seed initial document
            saveState(true);
            setSyncStatus("online", "실시간 동기화 시작됨");
            if (showFeedback) showToast("🔥 Firebase 연결 완료! 초기 데이터를 업로드했습니다.");
            return;
          }

          const remote = snap.data();
          if (remote._clientId === CLIENT_ID && remote._writeId === lastLocalWriteId) {
            setSyncStatus("online", "실시간 동기화 중");
            return;
          }

          // Skip replacing while user actively typing in an input/textarea if remote came from self
          isApplyingRemote = true;
          state = mergeWithDefaults(remote);
          localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
          renderAll();
          checkPinOverlay();
          isApplyingRemote = false;

          setSyncStatus("online", "실시간 동기화 중");
        },
        (err) => {
          console.error("Firestore 구독 실패:", err);
          setSyncStatus("error", "연결 실패 (Firestore 규칙 확인)");
          if (showFeedback) showToast("❌ Firestore 권한 또는 설정을 확인해 주세요.");
        }
      );
    } catch (e) {
      console.error("Firebase 초기화 실패:", e);
      setSyncStatus("error", "Firebase 설정 오류");
      if (showFeedback) showToast("❌ Firebase 설정 형식이 올바르지 않습니다.");
    }
  }

  // Image Compressor (free-tier friendly Data URL)
  function compressImageFile(file, maxDim = 880, quality = 0.72) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = () => {
        const img = new Image();
        img.onerror = reject;
        img.onload = () => {
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            if (width >= height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL("image/jpeg", quality));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  // D-Day helper
  function calcDday(dateStr) {
    if (!dateStr) return { text: "미정", sub: "날짜 입력" };
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const target = new Date(dateStr + "T00:00:00");
    const diff = Math.round((target - today) / (1000 * 60 * 60 * 24));
    const text = diff === 0 ? "D-Day" : diff > 0 ? `D-${diff}` : `D+${Math.abs(diff)}`;
    return { text, sub: dateStr.slice(5).replace("-", "/") };
  }

  // Lightbox
  function openLightbox(src) {
    if (!src) return;
    $("#lightboxImg").src = src;
    $("#lightbox").classList.add("open");
  }

  // Generic Modal
  function openFormModal(title, bodyHtml, onMount) {
    $("#formModalTitle").textContent = title;
    $("#formModalBody").innerHTML = bodyHtml;
    $("#formModal").classList.add("open");
    if (onMount) onMount($("#formModalBody"));
  }

  function closeFormModal() {
    $("#formModal").classList.remove("open");
  }

  // PIN Lock
  function checkPinOverlay() {
    const pin = (state.meta.pinCode || "").trim();
    const unlocked = sessionStorage.getItem(PIN_SESSION_KEY) === pin;
    if (pin && !unlocked) {
      $("#pinOverlay").classList.add("open");
    } else {
      $("#pinOverlay").classList.remove("open");
    }
  }

  // ============================================================
  // RENDERERS
  // ============================================================

  // TAB 1: Briefing
  function renderBriefing() {
    $("#heroTitle").textContent = state.meta.homeTitle || "창원 트리비앙 221동 304호";
    const cleanSpec = (state.meta.homeSpec || "전용 59㎡ (25평)").replace(/\s*·\s*좌우\s*대칭\s*구조/g, "").trim();
    $("#heroSpec").textContent = cleanSpec || "전용 59㎡ (25평)";

    const dMoveOut = calcDday(state.meta.moveOutDate);
    const dMoveIn = calcDday(state.meta.moveInDate);

    $("#ddayGrid").innerHTML = `
      <div class="dday-box">
        <div class="dday-label">기존 세입자 퇴거</div>
        <div class="dday-value">${esc(dMoveOut.text)}</div>
        <div class="dday-date">${esc(dMoveOut.sub)}</div>
      </div>
      <div class="dday-box">
        <div class="dday-label">304호 입주 목표</div>
        <div class="dday-value">${esc(dMoveIn.text)}</div>
        <div class="dday-date">${esc(dMoveIn.sub)}</div>
      </div>
    `;

    // Floorplans (Interactive SVG + Base Plan)
    const plans = state.floorplans || [];
    $("#planTabs").innerHTML = plans
      .map(
        (p, idx) =>
          `<button class="chip ${idx === currentPlanIndex ? "active" : ""}" data-plan-idx="${idx}" type="button">${esc(p.label)}</button>`
      )
      .join("");

    const activePlan = plans[currentPlanIndex] || plans[0];
    if (activePlan) {
      const img = $("#planImage");
      const wrap = $("#planCanvasWrap");
      const svg = $("#planSvgOverlay");
      img.src = activePlan.src;
      wrap.style.width = planZoom + "%";
      $("#planDesc").textContent = activePlan.desc;
      $("#zoomResetBtn").textContent = planZoom + "%";

      if (activePlan.interactive) {
        svg.style.display = "block";
        $("#layerToggleRow").style.display = "flex";
        $("#togglePinsBtn").classList.toggle("active", showPins);
        $("#toggleArchBtn").classList.toggle("active", showArch);
        $("#toggleZoneTintBtn").classList.toggle("active", showZoneTint);
        renderInteractiveSvg(!!activePlan.mirrored, !!activePlan.flipY);
        renderPlanInspector();
      } else {
        svg.style.display = "none";
        $("#layerToggleRow").style.display = "none";
        $("#planInspector").style.display = "none";
      }
    }

    // Briefing Cards
    $("#briefingList").innerHTML = state.briefingCards
      .map(
        (c) => `
      <div class="brief-item">
        <div class="brief-item-top">
          <div class="brief-item-title">${esc(c.icon || "📌")} ${esc(c.title)}</div>
          <div style="display:flex;align-items:center;gap:4px;">
            <span class="badge badge-room">${esc(c.tag || "핵심")}</span>
            <button class="btn btn-sm" style="padding:2px 6px;color:var(--text-muted);" data-edit-brief="${esc(c.id)}" type="button">✏️</button>
          </div>
        </div>
        <p class="brief-item-body">${esc(c.summary)}</p>
      </div>
    `
      )
      .join("");
  }

  function getZoneRequirements(zone) {
    return state.requirements.filter((r) => r.room === zone.room);
  }

  function renderInteractiveSvg(flipX, flipY = false) {
    const svg = $("#planSvgOverlay");
    const mx = (x, w = 0) => (flipX ? 923 - (x + w) : x);
    const my = (y, h = 0) => (flipY ? 676 - (y + h) : y);
    const ptX = (x) => (flipX ? 923 - x : x);
    const ptY = (y) => (flipY ? 676 - y : y);

    // 1) Non-interactive base architectural outlines (common area + expansion dashed outlines)
    let archBaseSvg = "";
    let archHotspotSvg = "";
    if (showArch) {
      const evPts = [[526, 76], [618, 76], [618, 271], [526, 271], [526, 232], [489, 232], [489, 118], [526, 118]]
        .map(([px, py]) => `${ptX(px)},${ptY(py)}`)
        .join(" ");
      const evLabelX = ptX(568);
      const stLabelX = ptX(676);
      const commonLabelY = ptY(176);
      archBaseSvg += `
        <g pointer-events="none" opacity="0.7">
          <polygon points="${evPts}" fill="#94A3B8" fill-opacity="0.08" stroke="#94A3B8" stroke-width="1.2" stroke-dasharray="4 4"/>
          <text x="${evLabelX}" y="${commonLabelY}" text-anchor="middle" font-size="10" font-weight="700" fill="#64748B">공용부 (E/V 홀)</text>
          <text x="${stLabelX}" y="${commonLabelY}" text-anchor="middle" font-size="10" font-weight="700" fill="#64748B">공용 계단실</text>
        </g>
      `;

      [
        [207, 179, 168, 112],
        [187, 297, 245, 147],
        [452, 486, 165, 106]
      ].forEach(([x, y, w, h]) => {
        archBaseSvg += `<rect x="${mx(x, w)}" y="${my(y, h)}" width="${w}" height="${h}" fill="#2563AF" fill-opacity="0.05" stroke="#2563AF" stroke-width="1.8" stroke-dasharray="6 3" pointer-events="none"/>`;
      });

      // Clickable architectural hotspots (rendered ABOVE zone rects so every item is clearly readable & clickable!)
      const doorX = ptX(502);
      const doorY = my(315, 50);
      const doorTagY = my(302, 13);
      const mirX = mx(440, 56);
      const mirY = ptY(364);
      const cabX = mx(256, 20);
      const cabY = my(422, 20);
      const tvX = mx(282, 74);
      const tvLineY = ptY(439);
      const tvTagY = my(421, 14);
      const frX = mx(573, 44);
      const frY = my(373, 29);
      const pwX = mx(480, 88);
      const pwY = my(486, 22);
      const hc1X = mx(379, 48);
      const hc1Y = my(236, 20);
      const hc2X = mx(388, 60);
      const hc2Y = my(483, 19);
      const cdX = mx(208, 43);
      const cdY = my(443, 14);
      const wdX = mx(208, 42);
      const wdY = my(544, 44);

      const hsCls = (id) => `arch-hotspot ${selectedHotspotId === id ? "selected" : ""}`;
      const hsStroke = (id, defCol) => (selectedHotspotId === id ? "#C84B31" : defCol);
      const hsSW = (id, defW = 1.6) => (selectedHotspotId === id ? 3 : defW);

      archHotspotSvg = `
        <!-- 현관쪽 슬라이드 중문 -->
        <g class="${hsCls("hs-door")}" data-hotspot-id="hs-door" role="button" tabindex="0">
          <rect x="${doorX - 8}" y="${doorY - 2}" width="16" height="54" fill="transparent"/>
          <line x1="${doorX}" y1="${doorY}" x2="${doorX}" y2="${doorY + 50}" stroke="${hsStroke("hs-door", "#C84B31")}" stroke-width="${hsSW("hs-door", 5)}" stroke-linecap="round"/>
          <rect x="${doorX - 14}" y="${doorTagY}" width="28" height="13" rx="6" fill="#C84B31" stroke="#FFF" stroke-width="1"/>
          <text x="${doorX}" y="${doorTagY + 9.5}" text-anchor="middle" font-size="8" font-weight="800" fill="#FFF">중문</text>
        </g>

        <!-- 복도 벽면 거울 -->
        <g class="${hsCls("hs-mirror")}" data-hotspot-id="hs-mirror" role="button" tabindex="0">
          <rect x="${mirX}" y="${mirY - 7}" width="56" height="14" fill="transparent"/>
          <line x1="${mirX}" y1="${mirY}" x2="${mirX + 56}" y2="${mirY}" stroke="${hsStroke("hs-mirror", "#0284C7")}" stroke-width="${hsSW("hs-mirror", 4)}" stroke-linecap="round"/>
        </g>

        <!-- 거실 TV 반매립 + 옆 게임기 수납장 -->
        <g class="${hsCls("hs-tv")}" data-hotspot-id="hs-tv" role="button" tabindex="0">
          <rect x="${cabX}" y="${cabY}" width="20" height="20" rx="3" fill="#B67B52" fill-opacity="0.88" stroke="${hsStroke("hs-tv", "#FFF")}" stroke-width="${hsSW("hs-tv", 1.5)}"/>
          <line x1="${tvX}" y1="${tvLineY}" x2="${tvX + 74}" y2="${tvLineY}" stroke="${hsStroke("hs-tv", "#2F2A24")}" stroke-width="${hsSW("hs-tv", 4.5)}" stroke-linecap="round"/>
          <rect x="${tvX + 6}" y="${tvTagY}" width="62" height="14" rx="7" fill="#2F2A24" fill-opacity="0.92" stroke="#FFF" stroke-width="1"/>
          <text x="${tvX + 37}" y="${tvTagY + 10}" text-anchor="middle" font-size="8" font-weight="800" fill="#FFF">TV·수납장</text>
        </g>

        <!-- 냉장고 -->
        <g class="${hsCls("hs-fridge")}" data-hotspot-id="hs-fridge" role="button" tabindex="0">
          <rect x="${frX}" y="${frY}" width="44" height="29" rx="4" fill="#2F855A" fill-opacity="0.9" stroke="${hsStroke("hs-fridge", "#FFF")}" stroke-width="${hsSW("hs-fridge", 1.5)}"/>
          <text x="${frX + 22}" y="${frY + 18}" text-anchor="middle" font-size="9.5" font-weight="800" fill="#FFF">냉장고</text>
        </g>

        <!-- 주방↔침실2 수납 겸용 가벽 -->
        <g class="${hsCls("hs-partition")}" data-hotspot-id="hs-partition" role="button" tabindex="0">
          <rect x="${pwX}" y="${pwY}" width="88" height="22" rx="5" fill="#9C5A2C" fill-opacity="0.94" stroke="${hsStroke("hs-partition", "#FFF")}" stroke-width="${hsSW("hs-partition", 1.8)}"/>
          <text x="${pwX + 44}" y="${pwY + 14.5}" text-anchor="middle" font-size="9.5" font-weight="800" fill="#FFF">🧱 수납 가벽</text>
        </g>

        <!-- 히든장 1 (북측방 옆 기존장) -->
        <g class="${hsCls("hs-hidden1")}" data-hotspot-id="hs-hidden1" role="button" tabindex="0">
          <rect x="${hc1X}" y="${hc1Y}" width="48" height="20" rx="4" fill="#7A4E2D" fill-opacity="0.92" stroke="${hsStroke("hs-hidden1", "#FFF")}" stroke-width="${hsSW("hs-hidden1", 1.5)}"/>
          <text x="${hc1X + 24}" y="${hc1Y + 13.5}" text-anchor="middle" font-size="8.5" font-weight="800" fill="#FFF">히든장1</text>
        </g>

        <!-- 히든장 2 (부부욕실 앞 검토) -->
        <g class="${hsCls("hs-hidden2")}" data-hotspot-id="hs-hidden2" role="button" tabindex="0">
          <rect x="${hc2X}" y="${hc2Y}" width="60" height="19" rx="4" fill="#8A5430" fill-opacity="0.88" stroke="${hsStroke("hs-hidden2", "#FFF")}" stroke-width="${hsSW("hs-hidden2", 1.5)}" stroke-dasharray="3 2"/>
          <text x="${hc2X + 30}" y="${hc2Y + 12.5}" text-anchor="middle" font-size="8.5" font-weight="800" fill="#FFF">히든장2?</text>
        </g>

        <!-- 리터로봇4 (북측방 내부 배치) -->
        <g class="${hsCls("hs-litter-north")}" data-hotspot-id="hs-litter-north" role="button" tabindex="0">
          <rect x="${mx(212, 46)}" y="${my(185, 22)}" width="46" height="22" rx="4" fill="#D27823" fill-opacity="0.92" stroke="${hsStroke("hs-litter-north", "#FFF")}" stroke-width="${hsSW("hs-litter-north", 1.5)}"/>
          <text x="${mx(212, 46) + 23}" y="${my(185, 22) + 14}" text-anchor="middle" font-size="8" font-weight="800" fill="#FFF">리터로봇</text>
        </g>

        <!-- 세탁·건조기 -->
        <g class="${hsCls("hs-washer")}" data-hotspot-id="hs-washer" role="button" tabindex="0">
          <rect x="${wdX}" y="${wdY}" width="42" height="44" rx="4" fill="#2F855A" fill-opacity="0.9" stroke="${hsStroke("hs-washer", "#FFF")}" stroke-width="${hsSW("hs-washer", 1.5)}"/>
          <text x="${wdX + 21}" y="${wdY + 20}" text-anchor="middle" font-size="9" font-weight="800" fill="#FFF">세탁</text>
          <text x="${wdX + 21}" y="${wdY + 32}" text-anchor="middle" font-size="9" font-weight="800" fill="#FFF">건조</text>
        </g>
      `;
    }

    // 2) Interactive Room Zones + Clean Numbered Pins
    const zonesSvg = PLAN_ZONES.map((z) => {
      const zx = mx(z.x, z.w);
      const zy = my(z.y, z.h);
      const px = ptX(z.pinX);
      const py = ptY(z.pinY);
      const isSel = !selectedHotspotId && selectedZoneId === z.id;
      const reqs = getZoneRequirements(z);
      const photoCount = reqs.reduce((acc, r) => acc + (Array.isArray(r.images) ? r.images.length : r.image ? 1 : 0), 0);

      const baseFillOp = isSel ? 0.22 : showZoneTint ? 0.12 : 0.0;
      const baseStrokeOp = isSel ? 0.95 : showZoneTint ? 0.72 : 0.0;

      let pinSvg = "";
      if (showPins) {
        const tagW = Math.max(46, z.label.length * 8.5 + (photoCount > 0 ? 22 : 12));
        pinSvg = `
          <g class="zone-pin" pointer-events="none">
            <circle cx="${px}" cy="${py - 11}" r="11" fill="${isSel ? "#2F2A24" : z.color}" stroke="#FFFFFF" stroke-width="2"/>
            <text x="${px}" y="${py - 7}" text-anchor="middle" font-size="11.5" font-weight="800" fill="#FFFFFF">${esc(z.num)}</text>
            <rect x="${px - tagW / 2}" y="${py + 2}" width="${tagW}" height="17" rx="8.5"
              fill="${isSel ? "#2F2A24" : "rgba(47,42,36,0.84)"}" stroke="#FFFFFF" stroke-width="1"/>
            <text x="${px}" y="${py + 13.5}" text-anchor="middle" font-size="9.2" font-weight="700" fill="#FFFFFF">${esc(z.label)}${photoCount > 0 ? " 📷" : ""}</text>
          </g>
        `;
      }

      const shapeSvg = z.points
        ? `<polygon class="zone-rect" points="${z.points.map(([ptx, pty]) => `${ptX(ptx)},${ptY(pty)}`).join(" ")}"
            fill="${z.color}" fill-opacity="${baseFillOp}"
            stroke="${z.color}" stroke-opacity="${baseStrokeOp}" stroke-width="${isSel ? 3 : 1.8}" />`
        : `<rect class="zone-rect" x="${zx}" y="${zy}" width="${z.w}" height="${z.h}" rx="4"
            fill="${z.color}" fill-opacity="${baseFillOp}"
            stroke="${z.color}" stroke-opacity="${baseStrokeOp}" stroke-width="${isSel ? 3 : 1.8}" />`;

      return `
        <g class="plan-zone ${isSel ? "selected" : ""}" data-zone-id="${esc(z.id)}" role="button" tabindex="0">
          ${shapeSvg}
          ${pinSvg}
        </g>
      `;
    }).join("");

    svg.innerHTML = archBaseSvg + zonesSvg + archHotspotSvg;
  }

  function renderPlanInspector() {
    const box = $("#planInspector");

    // 1) If a specific architectural hotspot (수납 가벽, 히든장1/2, TV·수납장, 캣도어 등) is clicked:
    if (selectedHotspotId) {
      const hs = ARCH_HOTSPOTS.find((h) => h.id === selectedHotspotId);
      if (hs) {
        const reqs = state.requirements.filter((r) => hs.reqIds.includes(r.id) || (hs.reqIds.length === 0 && r.room === hs.room));
        box.style.display = "block";
        box.innerHTML = `
          <div class="inspector-head">
            <div>
              <h3 class="inspector-title">${esc(hs.title)} <span class="badge badge-room" style="vertical-align:middle;margin-left:4px;">${esc(hs.room)}</span></h3>
              <div class="inspector-spec" style="color:var(--text);font-size:13px;margin-top:4px;">${esc(hs.desc)}</div>
            </div>
            <div style="display:flex;gap:6px;flex-shrink:0;">
              <button class="btn btn-primary btn-sm" data-add-req-room="${esc(hs.room)}" type="button">+ 메모 추가</button>
              <button class="btn btn-soft btn-sm" id="closeInspectorBtn" type="button">닫기</button>
            </div>
          </div>
          ${
            hs.expertTip
              ? `<div class="expert-tip-box"><strong>✨ 시공·실측 핵심 체크:</strong> ${esc(hs.expertTip)}</div>`
              : ""
          }
          ${
            reqs.length
              ? reqs.map(renderRequirementCardHtml).join("")
              : `<div class="empty-state" style="padding:18px 10px;">연결된 메모가 없습니다. <strong>+ 메모 추가</strong>로 적어보세요!</div>`
          }
        `;
        return;
      }
    }

    // 2) Otherwise render selected room zone:
    const zone = PLAN_ZONES.find((z) => z.id === selectedZoneId);
    if (!zone) {
      box.style.display = "none";
      return;
    }

    const reqs = getZoneRequirements(zone);
    box.style.display = "block";
    box.innerHTML = `
      <div class="inspector-head">
        <div>
          <h3 class="inspector-title">${esc(zone.num)} ${esc(zone.label)} <span class="badge badge-room" style="vertical-align:middle;margin-left:4px;">${esc(zone.room)}</span></h3>
          <div class="inspector-spec">${esc(zone.spec)}</div>
        </div>
        <div style="display:flex;gap:6px;flex-shrink:0;">
          <button class="btn btn-primary btn-sm" data-add-req-room="${esc(zone.room)}" type="button">+ 메모 추가</button>
          <button class="btn btn-soft btn-sm" id="closeInspectorBtn" type="button">닫기</button>
        </div>
      </div>
      ${
        zone.expertTip
          ? `<div class="expert-tip-box"><strong>✨ 공간·조명·동선 전문가 체크:</strong> ${esc(zone.expertTip)}</div>`
          : ""
      }
      ${
        reqs.length
          ? reqs.map(renderRequirementCardHtml).join("")
          : `<div class="empty-state" style="padding:18px 10px;">아직 이 공간에 등록된 메모가 없습니다.<br/>우측 상단 <strong>+ 메모 추가</strong>를 눌러 의견이나 레퍼런스 사진을 넣어보세요!</div>`
      }
    `;
  }

  function renderRequirementCardHtml(req) {
    const prioMap = {
      must: { label: "필수 Must", cls: "badge-must" },
      nice: { label: "선택 Nice", cls: "badge-nice" },
      hold: { label: "보류 Hold", cls: "badge-hold" }
    };
    const statusMap = {
      discussing: { label: "💬 논의중", cls: "badge-discussing" },
      agreed: { label: "✅ 합의완료", cls: "badge-agreed" },
      excluded: { label: "제외", cls: "badge-excluded" }
    };
    const pr = prioMap[req.priority] || prioMap.nice;
    const st = statusMap[req.status] || statusMap.discussing;
    const imgs = Array.isArray(req.images) ? req.images : (req.image ? [req.image] : []);
    const noteText = getUnifiedNote(req);
    const lineCount = Math.max(3, Math.min(10, noteText.split("\n").length + 1));

    return `
      <article class="req-card status-${esc(req.status)}" data-req-id="${esc(req.id)}">
        <div class="req-top">
          <div class="req-badges">
            <span class="badge badge-room">${esc(req.room)}</span>
            <button class="badge ${pr.cls}" data-cycle-prio="${esc(req.id)}" title="클릭해서 우선순위 변경" type="button">${pr.label}</button>
            <button class="badge ${st.cls}" data-cycle-status="${esc(req.id)}" title="클릭해서 합의 상태 변경" type="button">${st.label}</button>
          </div>
          <div style="display:flex;gap:4px;">
            <button class="btn btn-soft btn-sm" data-edit-req="${esc(req.id)}" type="button">수정</button>
            <button class="btn btn-danger btn-sm" data-del-req="${esc(req.id)}" type="button">삭제</button>
          </div>
        </div>

        <h3 class="req-title">${esc(req.title)}</h3>

        <div class="note-box">
          <div class="note-label"><span>📝 메모</span></div>
          <textarea class="note-input" rows="${lineCount}" data-req-note="note" data-id="${esc(req.id)}" placeholder="아이디어, 치수, 고민 사항을 자유롭게 적어주세요...">${esc(noteText)}</textarea>
        </div>

        ${
          imgs.length
            ? `<div class="photo-strip" style="margin-top:10px;">
                ${imgs
                  .map(
                    (src, idx) => `
                  <div class="photo-chip" style="width:96px;height:96px;">
                    <img src="${src}" data-lightbox="1" alt="레퍼런스 사진 ${idx + 1}" />
                    <button class="photo-del" data-req-photo-del="${esc(req.id)}" data-idx="${idx}" type="button">×</button>
                  </div>`
                  )
                  .join("")}
               </div>`
            : ""
        }

        <div class="req-footer">
          <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
            ${
              privateUnlocked && req.refUrl
                ? `<a href="${esc(req.refUrl)}" target="_blank" rel="noopener" class="btn btn-soft btn-sm" style="text-decoration:none;">🔗 레퍼런스 링크</a>`
                : ""
            }
            <label class="btn btn-soft btn-sm" style="cursor:pointer;">
              📷 레퍼런스 사진 추가 (${imgs.length})
              <input type="file" accept="image/*" multiple data-req-photo="${esc(req.id)}" style="display:none;" />
            </label>
          </div>
        </div>
      </article>
    `;
  }

  // TAB 2: Room Consensus Board
  function renderRooms() {
    $("#roomFilterChips").innerHTML = ROOMS.map((r) => {
      const count = r === "전체" ? state.requirements.length : state.requirements.filter((x) => x.room === r).length;
      return `<button class="chip ${currentRoomFilter === r ? "active" : ""}" data-room="${esc(r)}" type="button">${esc(r)} (${count})</button>`;
    }).join("");

    const filtered =
      currentRoomFilter === "전체"
        ? state.requirements
        : state.requirements.filter((x) => x.room === currentRoomFilter);

    const agreedCount = filtered.filter((x) => x.status === "agreed").length;
    const mustCount = filtered.filter((x) => x.priority === "must").length;
    $("#reqStatsBar").innerHTML = `
      <span>표시 항목 <strong>${filtered.length}개</strong> (필수 ${mustCount}개)</span>
      <span>합의 완료 <strong style="color:var(--success);">${agreedCount}/${filtered.length}</strong></span>
    `;

    if (!filtered.length) {
      $("#requirementsList").innerHTML = `<div class="empty-state">이 공간에 등록된 요구사항이 없습니다. 우측 상단 <strong>+ 요구사항</strong>으로 추가해 보세요!</div>`;
      return;
    }

    $("#requirementsList").innerHTML = filtered.map(renderRequirementCardHtml).join("");
  }

  // TAB 3: Company Compare
  function renderStarRating(compKey, who, score) {
    let html = `<div class="stars">`;
    for (let i = 1; i <= 5; i++) {
      html += `<button class="star-btn ${i <= score ? "filled" : ""}" data-star-comp="${compKey}" data-star-who="${who}" data-star-val="${i}" type="button">★</button>`;
    }
    html += `</div>`;
    return html;
  }

  function renderCompare() {
    // 비공개 잠금 상태에서는 DOM에 업체명·견적 데이터를 단 1바이트도 렌더링하지 않음!
    if (!privateUnlocked) {
      ["#companyCards", "#questionsList", "#quoteSummary", "#quoteTableBody", "#quoteAuditWrap"].forEach((sel) => {
        const el = $(sel);
        if (el) el.innerHTML = "";
      });
      if ($("#thCompA")) $("#thCompA").textContent = "업체 A";
      if ($("#thCompB")) $("#thCompB").textContent = "업체 B";
      if ($("#syncQuoteABtn")) $("#syncQuoteABtn").textContent = "↳ 업체 A 총액을 예산에 반영";
      if ($("#syncQuoteBBtn")) $("#syncQuoteBBtn").textContent = "↳ 업체 B 총액을 예산에 반영";
      return;
    }
    const cA = state.companies.A;
    const cB = state.companies.B;
    const nameA = cA.name ? cA.name : cA.label;
    const nameB = cB.name ? cB.name : cB.label;

    // 1) Company Profile Cards
    $("#companyCards").innerHTML = ["A", "B"]
      .map((key) => {
        const c = state.companies[key];
        const photos = c.photos || [];
        return `
        <div class="company-card comp-${key.toLowerCase()}">
          <div class="card-header" style="margin-bottom:10px;">
            <h3 class="card-title">${key === "A" ? "🟦" : "🟧"} ${esc(c.label)}</h3>
            <span class="badge badge-room">${esc(c.visitTime || "")}</span>
          </div>
          <div class="field-row">
            <label class="field-label">업체명 (직접 입력)</label>
            <input class="input" data-comp="${key}" data-field="name" value="${esc(c.name)}" placeholder="상담 업체명 입력" />
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <div class="field-row">
              <label class="field-label">담당 실장님</label>
              <input class="input" data-comp="${key}" data-field="manager" value="${esc(c.manager)}" placeholder="이름" />
            </div>
            <div class="field-row">
              <label class="field-label">연락처</label>
              <input class="input" data-comp="${key}" data-field="phone" value="${esc(c.phone)}" placeholder="010-..." />
            </div>
          </div>
          <div class="field-row">
            <label class="field-label">방문 일시 / 위치</label>
            <input class="input" data-comp="${key}" data-field="visitTime" value="${esc(c.visitTime)}" placeholder="예: 수요일 오후 2시" />
          </div>
          <div class="field-row">
            <label class="field-label">상담 총평 / 장단점 메모</label>
            <textarea class="textarea" rows="3" data-comp="${key}" data-field="memo" placeholder="소통 스타일, 제안 아이디어, 자재 퀄리티 등 자유 메모">${esc(c.memo || "")}</textarea>
          </div>
          <div class="star-row">
            <span>⭐ 종합 만족도 별점</span>
            ${renderStarRating(key, "husbandScore", c.husbandScore || 0)}
          </div>
          <div style="margin-top:10px;">
            <label class="btn btn-soft btn-sm" style="cursor:pointer;">
              📷 현장/샘플 사진 추가
              <input type="file" accept="image/*" data-comp-photo="${key}" style="display:none;" />
            </label>
            ${
              photos.length
                ? `<div class="photo-strip">${photos
                    .map(
                      (src, idx) => `
                  <div class="photo-chip">
                    <img src="${src}" data-lightbox="1" alt="업체 사진" />
                    <button class="photo-del" data-comp-photo-del="${key}" data-idx="${idx}" type="button">×</button>
                  </div>`
                    )
                    .join("")}</div>`
                : ""
            }
          </div>
        </div>
      `;
      })
      .join("");

    // 2) Meeting Questions
    $("#questionsList").innerHTML = state.meetingQuestions
      .map(
        (q) => `
      <div class="q-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
          <span class="badge badge-room">${esc(q.category)}</span>
          <button class="btn btn-sm" style="color:var(--text-muted);padding:2px 6px;" data-del-q="${esc(q.id)}" type="button">삭제</button>
        </div>
        <div class="q-title">${esc(q.question)}</div>
        <div class="notes-split">
          <div class="note-box husband">
            <div class="note-label"><span>🟦 ${esc(nameA)} 답변</span></div>
            <textarea class="note-input" data-q-id="${esc(q.id)}" data-q-field="answerA" placeholder="수요일 업체 답변 기록...">${esc(q.answerA || "")}</textarea>
          </div>
          <div class="note-box" style="background:var(--accent-soft);">
            <div class="note-label" style="color:#8A5430;"><span>🟧 ${esc(nameB)} 답변</span></div>
            <textarea class="note-input" data-q-id="${esc(q.id)}" data-q-field="answerB" placeholder="목요일 업체 답변 기록...">${esc(q.answerB || "")}</textarea>
          </div>
        </div>
      </div>
    `
      )
      .join("");

    // 3) Quote Comparison Table
    $("#thCompA").textContent = nameA;
    $("#thCompB").textContent = nameB;
    $("#syncQuoteABtn").textContent = `↳ ${nameA} 총액을 예산에 반영`;
    $("#syncQuoteBBtn").textContent = `↳ ${nameB} 총액을 예산에 반영`;

    const sumA = state.quotes.reduce((acc, r) => acc + (Number(r.amountA) || 0), 0);
    const sumB = state.quotes.reduce((acc, r) => acc + (Number(r.amountB) || 0), 0);
    const pyA = sumA ? Math.round(sumA / 25) : 0;
    const pyB = sumB ? Math.round(sumB / 25) : 0;
    const diff = Math.abs(sumA - sumB);

    $("#quoteSummary").innerHTML = `
      <div class="quote-total-box ${sumA > 0 && (sumB === 0 || sumA <= sumB) ? "cheaper" : ""}">
        <div style="font-size:12px;color:var(--text-muted);">🟦 ${esc(nameA)}</div>
        <div class="quote-total-num">${sumA.toLocaleString()}만원</div>
        <div style="font-size:11px;color:var(--text-muted);">평당 약 ${pyA.toLocaleString()}만원 (25평)</div>
      </div>
      <div class="quote-total-box ${sumB > 0 && (sumA === 0 || sumB < sumA) ? "cheaper" : ""}">
        <div style="font-size:12px;color:var(--text-muted);">🟧 ${esc(nameB)}</div>
        <div class="quote-total-num">${sumB.toLocaleString()}만원</div>
        <div style="font-size:11px;color:var(--text-muted);">평당 약 ${pyB.toLocaleString()}만원 · 차액 ${diff.toLocaleString()}만</div>
      </div>
    `;

    $("#quoteTableBody").innerHTML = state.quotes
      .map((row) => {
        const a = Number(row.amountA) || 0;
        const b = Number(row.amountB) || 0;
        const styleA = a > 0 && b > 0 && a < b ? "border-color:#48BB78;background:#F0FFF4;" : "";
        const styleB = a > 0 && b > 0 && b < a ? "border-color:#48BB78;background:#F0FFF4;" : "";
        return `
        <tr>
          <td>
            <div style="font-weight:600;">${esc(row.category)}</div>
            ${row.note ? `<div class="quote-row-note">${esc(row.note)}</div>` : ""}
          </td>
          <td><input class="num-input" style="${styleA}" type="number" min="0" data-qt-id="${esc(row.id)}" data-qt-field="amountA" value="${a || ""}" placeholder="0" /></td>
          <td><input class="num-input" style="${styleB}" type="number" min="0" data-qt-id="${esc(row.id)}" data-qt-field="amountB" value="${b || ""}" placeholder="0" /></td>
          <td><button class="btn btn-sm" style="padding:2px 6px;color:var(--text-muted);" data-del-qt="${esc(row.id)}" type="button">×</button></td>
        </tr>
      `;
      })
      .join("");

    // 4) Private Quote Audit Report (Firestore quoteAudits -> 비공개 잠금 해제 시에만 표시)
    const auditWrap = $("#quoteAuditWrap");
    if (auditWrap) {
      const audits = state.quoteAudits || {};
      const entries = Object.entries(audits).filter(([, v]) => v && v.companyName);
      if (!entries.length) {
        auditWrap.innerHTML = "";
      } else {
        auditWrap.innerHTML = entries
          .map(
            ([key, au]) => `
          <div class="card" style="border:1.5px solid #F2D29B;">
            <div class="card-header" style="margin-bottom:6px;">
              <h2 class="card-title">🔍 업체 ${esc(key)} (${esc(au.companyName)}) 견적 정밀 감사</h2>
              <span class="badge badge-must">${esc(au.date || "")} · 비공개</span>
            </div>
            <p class="section-desc" style="margin-bottom:8px;">
              검산 합계: <strong>${Number(au.totalWon || 0).toLocaleString()}원</strong>
              (직접비 ${Number(au.directSumWon || 0).toLocaleString()}원 + 기업이윤 5% ${Number(au.profit5Won || 0).toLocaleString()}원)
              ${au.serviceNote ? `<br/>🎁 ${esc(au.serviceNote)}` : ""}
            </p>

            ${
              (au.redFlags || []).length
                ? `<div class="audit-section-title" style="color:#9B2C2C;">🚨 계약 전 반드시 짚고 넘어가야 할 핵심 이슈 (${au.redFlags.length}건)</div>
                   ${au.redFlags
                     .map(
                       (f) => `
                     <div class="audit-flag-item">
                       <div class="audit-flag-head">
                         <span class="audit-flag-tag">${esc(f.tag)}</span>
                         <span class="audit-flag-impact">${esc(f.impact)}</span>
                       </div>
                       <div class="audit-flag-text">${esc(f.text)}</div>
                     </div>`
                     )
                     .join("")}`
                : ""
            }

            ${
              (au.missingExtras || []).length
                ? `<div class="audit-section-title" style="color:#92400E;">💸 총액(공급가액)에서 빠진 공란·옵션·누락 항목</div>
                   <table class="audit-miss-table">
                     <tbody>
                       ${au.missingExtras
                         .map(
                           (m) => `
                         <tr>
                           <td><strong>${esc(m.item)}</strong><div class="quote-row-note">${esc(m.note)}</div></td>
                           <td class="audit-miss-est">${esc(m.est)}</td>
                         </tr>`
                         )
                         .join("")}
                     </tbody>
                   </table>`
                : ""
            }

            ${au.estRealSummary ? `<div class="audit-summary-banner">💡 ${esc(au.estRealSummary)}</div>` : ""}

            ${
              (au.specChecks || []).length
                ? `<div class="audit-section-title" style="color:#1E3A8A;">🛠️ 우리 체크리스트 대비 시공 스펙 수정·확인 포인트</div>
                   <ul class="audit-list">
                     ${au.specChecks.map((s) => `<li>${esc(s)}</li>`).join("")}
                   </ul>`
                : ""
            }

            ${
              (au.pros || []).length
                ? `<div class="audit-section-title" style="color:#166534;">✅ 잘 반영된 장점</div>
                   <ul class="audit-list">
                     ${au.pros.map((p) => `<li>${esc(p)}</li>`).join("")}
                   </ul>`
                : ""
            }
          </div>`
          )
          .join("");
      }
    }
  }

  // TAB 4: Budget & Materials
  function renderBudgetAndMaterials() {
    if (!privateUnlocked) {
      ["#budgetStats", "#budgetList", "#materialsList"].forEach((sel) => {
        const el = $(sel);
        if (el) el.innerHTML = "";
      });
      return;
    }
    const target = Number(state.budget.targetTotal) || 0;
    $("#targetBudgetInput").value = target;

    const plannedSum = state.budget.items.reduce((s, i) => s + (Number(i.planned) || 0), 0);
    const actualSum = state.budget.items.reduce((s, i) => s + (Number(i.actual) || 0), 0);
    const remain = target - plannedSum;
    const pct = target > 0 ? Math.min(100, Math.round((plannedSum / target) * 100)) : 0;

    const fill = $("#budgetProgressFill");
    fill.style.width = pct + "%";
    fill.classList.toggle("over", plannedSum > target && target > 0);

    $("#budgetStats").innerHTML = `
      <div class="stat-pill">
        <div class="label">예상 총지출</div>
        <div class="val">${plannedSum.toLocaleString()}만</div>
      </div>
      <div class="stat-pill">
        <div class="label">확정/지출액</div>
        <div class="val" style="color:var(--husband);">${actualSum.toLocaleString()}만</div>
      </div>
      <div class="stat-pill">
        <div class="label">${remain >= 0 ? "잔여 여유" : "예산 초과"}</div>
        <div class="val" style="color:${remain >= 0 ? "var(--success)" : "var(--danger)"};">${remain >= 0 ? "+" : ""}${remain.toLocaleString()}만</div>
      </div>
    `;

    $("#budgetItemsList").innerHTML = state.budget.items
      .map(
        (item) => `
      <div class="card" style="padding:13px;margin-bottom:10px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
          <div style="display:flex;align-items:center;gap:6px;min-width:0;">
            <span class="badge badge-room">${esc(item.group)}</span>
            <strong style="font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(item.name)}</strong>
          </div>
          <button class="btn btn-sm" style="color:var(--text-muted);padding:2px 6px;" data-del-bg="${esc(item.id)}" type="button">삭제</button>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr auto;gap:8px;align-items:center;">
          <div>
            <div style="font-size:11px;color:var(--text-muted);margin-bottom:2px;">예상 (만원)</div>
            <input class="input" type="number" min="0" data-bg-id="${esc(item.id)}" data-bg-field="planned" value="${Number(item.planned) || 0}" style="text-align:right;font-weight:700;" />
          </div>
          <div>
            <div style="font-size:11px;color:var(--text-muted);margin-bottom:2px;">실지출 (만원)</div>
            <input class="input" type="number" min="0" data-bg-id="${esc(item.id)}" data-bg-field="actual" value="${Number(item.actual) || 0}" style="text-align:right;font-weight:700;" />
          </div>
          <label style="display:flex;flex-direction:column;align-items:center;font-size:11px;color:var(--text-muted);cursor:pointer;">
            결제완료
            <input type="checkbox" class="check-box" data-bg-paid="${esc(item.id)}" ${item.paid ? "checked" : ""} />
          </label>
        </div>
      </div>
    `
      )
      .join("");

    // Materials Archive
    $("#materialsList").innerHTML = state.materials
      .map(
        (m) => `
      <div class="mat-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <strong style="font-size:15px;">🎨 ${esc(m.part)}</strong>
          <div style="display:flex;gap:4px;">
            <label class="btn btn-soft btn-sm" style="cursor:pointer;">
              📷 사진
              <input type="file" accept="image/*" data-mat-photo="${esc(m.id)}" style="display:none;" />
            </label>
            <button class="btn btn-danger btn-sm" data-del-mat="${esc(m.id)}" type="button">삭제</button>
          </div>
        </div>
        <div class="mat-grid">
          <div>
            <div class="field-label">브랜드</div>
            <input class="input" data-mat-id="${esc(m.id)}" data-mat-field="brand" value="${esc(m.brand || "")}" placeholder="예: LX하우시스, 동화" />
          </div>
          <div>
            <div class="field-label">모델명 / 품번</div>
            <input class="input" data-mat-id="${esc(m.id)}" data-mat-field="model" value="${esc(m.model || "")}" placeholder="예: 디아망 PR002" />
          </div>
          <div>
            <div class="field-label">컬러 / 톤</div>
            <input class="input" data-mat-id="${esc(m.id)}" data-mat-field="color" value="${esc(m.color || "")}" placeholder="컬러 특징" />
          </div>
          <div>
            <div class="field-label">적용 위치</div>
            <input class="input" data-mat-id="${esc(m.id)}" data-mat-field="location" value="${esc(m.location || "")}" placeholder="예: 거실·안방" />
          </div>
        </div>
        <div style="margin-top:8px;">
          <input class="input" data-mat-id="${esc(m.id)}" data-mat-field="note" value="${esc(m.note || "")}" placeholder="특이사항 / 시공 메모" />
        </div>
        ${
          m.image
            ? `<div style="position:relative;display:inline-block;margin-top:8px;">
                <img class="thumb-preview" src="${m.image}" data-lightbox="1" alt="자재 샘플" style="margin-top:0;" />
                <button class="photo-del" data-mat-photo-del="${esc(m.id)}" type="button">×</button>
               </div>`
            : ""
        }
      </div>
    `
      )
      .join("");
  }

  // TAB 5: Schedule & Checklist
  function renderSchedule() {
    // 0~11 Process Checklist
    const allProc = state.processChecklists || [];
    $("#processFilterChips").innerHTML = PROCESS_GROUPS.map((g) => {
      const cnt = g === "전체" ? allProc.length : allProc.filter((x) => x.group === g).length;
      return `<button class="chip ${currentProcessFilter === g ? "active" : ""}" data-proc-group="${esc(g)}" type="button">${esc(g)} (${cnt})</button>`;
    }).join("");

    const filteredProc =
      currentProcessFilter === "전체" ? allProc : allProc.filter((x) => x.group === currentProcessFilter);
    const doneProc = filteredProc.filter((x) => x.done).length;
    $("#processProgressBar").innerHTML = `
      <span>표시 항목 <strong>${filteredProc.length}개</strong></span>
      <span>확인 완료 <strong style="color:var(--success);">${doneProc}/${filteredProc.length}</strong></span>
    `;

    $("#processChecklistItems").innerHTML = filteredProc.length
      ? filteredProc
          .map(
            (p) => `
        <div class="check-item">
          <input type="checkbox" class="check-box" data-pc-done="${esc(p.id)}" ${p.done ? "checked" : ""} />
          <div style="flex:1;min-width:0;">
            <div>
              <span class="badge badge-room" style="margin-right:5px;vertical-align:1px;">${esc(p.step || p.group)}</span>
              <span class="${p.done ? "done-text" : ""}" style="font-size:13.5px;line-height:1.5;">${esc(p.text)}</span>
            </div>
            <input class="input" style="margin-top:6px;font-size:12px;padding:5px 8px;" data-pc-note="${esc(p.id)}" value="${esc(p.note || "")}" placeholder="확인 결과·메모 입력..." />
          </div>
          <button class="btn btn-sm" style="color:var(--text-muted);padding:2px 6px;" data-del-pc="${esc(p.id)}" type="button">×</button>
        </div>
      `
          )
          .join("")
      : `<div class="empty-state">등록된 공정 체크 항목이 없습니다.</div>`;

    $("#timelineList").innerHTML = state.timeline
      .map(
        (t) => `
      <div class="timeline-item">
        <input type="checkbox" class="check-box" data-tl-done="${esc(t.id)}" ${t.done ? "checked" : ""} />
        <div style="flex:1;min-width:0;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
            <strong class="${t.done ? "done-text" : ""}" style="font-size:14px;">${esc(t.title)}</strong>
            <input type="date" class="input" style="width:auto;padding:4px 8px;font-size:12px;" data-tl-date="${esc(t.id)}" value="${esc(t.date || "")}" />
          </div>
          <input class="input" style="margin-top:6px;font-size:12px;padding:5px 8px;" data-tl-note="${esc(t.id)}" value="${esc(t.note || "")}" placeholder="메모 입력..." />
        </div>
        <button class="btn btn-sm" style="color:var(--text-muted);padding:2px 6px;" data-del-tl="${esc(t.id)}" type="button">×</button>
      </div>
    `
      )
      .join("");

    $("#checklistItems").innerHTML = state.checklists
      .map(
        (c) => `
      <div class="check-item">
        <input type="checkbox" class="check-box" data-ck-done="${esc(c.id)}" ${c.done ? "checked" : ""} />
        <div style="flex:1;min-width:0;">
          <div class="${c.done ? "done-text" : ""}" style="font-size:14px;">${esc(c.text)}</div>
          <input class="input" style="margin-top:6px;font-size:12px;padding:5px 8px;" data-ck-note="${esc(c.id)}" value="${esc(c.note || "")}" placeholder="확인 결과·메모 입력..." />
        </div>
        <button class="btn btn-sm" style="color:var(--text-muted);padding:2px 6px;" data-del-ck="${esc(c.id)}" type="button">×</button>
      </div>
    `
      )
      .join("");
  }

  function renderPrivateMode() {
    const grid = $("#bottomNavGrid");
    const lockBtn = $("#lockPrivateBtn");
    const privateBtns = $$(".private-nav-btn");

    if (grid) {
      grid.classList.toggle("cols-4", !privateUnlocked);
      grid.classList.toggle("cols-6", privateUnlocked);
      grid.classList.remove("cols-3");
    }
    if (lockBtn) lockBtn.style.display = privateUnlocked ? "inline-flex" : "none";
    privateBtns.forEach((b) => (b.style.display = privateUnlocked ? "flex" : "none"));

    const unlockRow = $("#privateUnlockRow");
    const activeRow = $("#privateActiveRow");
    if (unlockRow) unlockRow.style.display = privateUnlocked ? "none" : "flex";
    if (activeRow) activeRow.style.display = privateUnlocked ? "flex" : "none";

    // If locked while viewing a private tab, return to briefing immediately
    if (!privateUnlocked) {
      const activePanel = $(".tab-panel.active");
      if (activePanel && (activePanel.id === "tab-compare" || activePanel.id === "tab-budget")) {
        $$(".nav-btn").forEach((b) => b.classList.toggle("active", b.dataset.tab === "briefing"));
        $$(".tab-panel").forEach((p) => p.classList.toggle("active", p.id === "tab-briefing"));
      }
    }
  }

  function unlockPrivate(pass) {
    const cleaned = (pass || "").trim().toLowerCase();
    if (PRIVATE_PASSWORDS.includes(cleaned)) {
      privateUnlocked = true;
      sessionStorage.setItem(PRIVATE_SESSION_KEY, "1");
      renderPrivateMode();
      renderBriefing();
      renderRooms();
      renderCompare();
      renderBudgetAndMaterials();
      showToast("🔓 비공개 메뉴와 견적 분석 리포트가 열렸습니다.");
      return true;
    }
    showToast("❌ 비밀번호가 올바르지 않습니다.");
    return false;
  }

  function lockPrivate() {
    privateUnlocked = false;
    sessionStorage.removeItem(PRIVATE_SESSION_KEY);
    renderPrivateMode();
    renderBriefing();
    renderRooms();
    renderCompare();
    renderBudgetAndMaterials();
    showToast("🔒 상담 모드: 비공개 메뉴와 견적 내용을 완전히 숨겼습니다.");
  }

  function renderAll() {
    renderPrivateMode();
    renderBriefing();
    renderRooms();
    renderCompare();
    renderBudgetAndMaterials();
    renderSchedule();
    render3DDraftsUI();
  }

  // ============================================================
  // 3D MULTI-DRAFT MANAGER & DIRECT EDITOR
  // ============================================================
  const v3dUndoMap = {};
  const v3dRedoMap = {};
  let v3dEditMode = false;
  let v3dSelectedItem = null;

  function ensureLayout3DState() {
    if (state.layout3d && Array.isArray(state.layout3d.drafts) && state.layout3d.drafts.length > 0) {
      if (!state.layout3d.drafts.find((d) => d.id === state.layout3d.activeDraftId)) {
        state.layout3d.activeDraftId = state.layout3d.drafts[0].id;
      }
      // 중문 기본값을 1장 통도어 원슬라이딩(공용욕실 외벽 전실면 x=3.05, 폭 146cm, 하부 무레일)으로 자동 보정
      const normalizeMidDoor = (it) => {
        if (!it || it.id !== "it-mid-door") return;
        if (it.kind === "door_swing") {
          it.kind = "door_sliding";
          it.label = "패브릭 원슬라이딩 중문";
        }
        // 구버전 기본 중문(x=2.42/2.43 또는 폭 130cm)을 공용욕실 외벽 연장선(x=3.05, z=-1.16, d=1.46)에 맞춰 원슬라이딩 포켓 적용
        if (
          it.kind === "door_sliding" &&
          (Math.abs((it.d || 1.3) - 1.3) < 0.02 || (Math.abs((it.x || 0) - 2.43) < 0.05 && Math.abs((it.d || 1.46) - 1.46) < 0.02))
        ) {
          it.label = "패브릭 원슬라이딩 중문";
          it.x = 3.05;
          it.z = -1.16;
          it.w = 0.1;
          it.d = 1.46;
          it.h = 2.08;
        }
      };
      state.layout3d.drafts.forEach((d) => {
        if (d.baseDoor === "swing") d.baseDoor = "sliding";
        (d.items || []).forEach(normalizeMidDoor);
        (d.savedSnapshot || []).forEach(normalizeMidDoor);
      });
      return state.layout3d;
    }
    if (!window.Trivien3DViewer) return null;
    const now = new Date().toISOString();
    const itemsA = window.Trivien3DViewer.createDefaultItems("A", "sliding");
    const itemsB = window.Trivien3DViewer.createDefaultItems("B", "sliding");
    state.layout3d = {
      activeDraftId: "draft-1",
      drafts: [
        {
          id: "draft-1",
          name: "가안 1 (안방벽 TV)",
          baseTemplate: "A",
          baseDoor: "sliding",
          items: deepClone(itemsA),
          savedSnapshot: deepClone(itemsA),
          savedAt: now,
          updatedAt: now
        },
        {
          id: "draft-2",
          name: "가안 2 (기둥사이 TV)",
          baseTemplate: "B",
          baseDoor: "sliding",
          items: deepClone(itemsB),
          savedSnapshot: deepClone(itemsB),
          savedAt: now,
          updatedAt: now
        }
      ]
    };
    return state.layout3d;
  }

  function getActive3DDraft() {
    const l3 = ensureLayout3DState();
    if (!l3) return null;
    return l3.drafts.find((d) => d.id === l3.activeDraftId) || l3.drafts[0];
  }

  function push3DUndo(draftId, prevItems, clearRedo = true) {
    if (!draftId || !Array.isArray(prevItems)) return;
    v3dUndoMap[draftId] = v3dUndoMap[draftId] || [];
    v3dUndoMap[draftId].push(deepClone(prevItems));
    if (v3dUndoMap[draftId].length > 25) v3dUndoMap[draftId].shift();
    if (clearRedo) v3dRedoMap[draftId] = [];
  }

  function formatShortTime(iso) {
    if (!iso) return "";
    try {
      const d = new Date(iso);
      const mm = String(d.getMonth() + 1).padStart(2, "0");
      const dd = String(d.getDate()).padStart(2, "0");
      const hh = String(d.getHours()).padStart(2, "0");
      const mi = String(d.getMinutes()).padStart(2, "0");
      return `${mm}/${dd} ${hh}:${mi}`;
    } catch (_) {
      return "";
    }
  }

  function render3DDraftsUI() {
    const chipsEl = $("#v3dDraftChips");
    const metaEl = $("#v3dDraftMeta");
    const delBtn = $("#v3dDelDraftBtn");
    const undoBtn = $("#v3dUndoBtn");
    const redoBtn = $("#v3dRedoBtn");
    const restoreBtn = $("#v3dRestoreSnapBtn");
    if (!chipsEl) return;

    const l3 = ensureLayout3DState();
    if (!l3) return;
    const active = getActive3DDraft();

    chipsEl.innerHTML = l3.drafts
      .map(
        (d) => `<button class="chip ${d.id === active.id ? "active" : ""}" data-draft-id="${esc(d.id)}" type="button">📐 ${esc(d.name)}</button>`
      )
      .join("");

    if (delBtn) delBtn.disabled = l3.drafts.length <= 1;
    const undoCount = (v3dUndoMap[active.id] || []).length;
    const redoCount = (v3dRedoMap[active.id] || []).length;
    if (undoBtn) undoBtn.disabled = undoCount === 0;
    if (redoBtn) redoBtn.disabled = redoCount === 0;
    if (restoreBtn) restoreBtn.disabled = !Array.isArray(active.savedSnapshot);

    if (metaEl && active) {
      const snapTxt = active.savedAt ? `마지막 시점 저장: ${formatShortTime(active.savedAt)}` : "시점 저장 전";
      metaEl.textContent = `현재 [${active.name}] · 요소 ${active.items.length}개 · ${snapTxt} · 실시간 자동 동기화`;
    }

    if (window.Trivien3DViewer && active && isApplyingRemote) {
      window.Trivien3DViewer.setItems(active.items, true);
    }
    render3DObjectList();
  }

  let v3dShowObjList = false;
  function render3DObjectList() {
    const panel = $("#v3dObjectListPanel");
    if (!panel) return;
    if (!v3dShowObjList) {
      panel.style.display = "none";
      return;
    }
    const draft = getActive3DDraft();
    if (!draft) return;
    const resolveHex = window.Trivien3DViewer ? window.Trivien3DViewer.resolveColorHex : () => "#C29B70";
    panel.style.display = "block";
    panel.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
        <strong style="font-size:13px;">📋 배치 요소 목록 (${draft.items.length}개) — 클릭해서 선택/수정</strong>
        <button id="v3dCloseObjListBtn" class="btn btn-soft btn-sm" type="button">닫기</button>
      </div>
      <div class="v3d-struct-shell-box">
        <strong>🏛️ 설계도 기본 내력벽 · 기둥 (고정 · 철거/이동 불가)</strong><br />
        • 거실 북측벽 돌출 <strong>기둥 ①</strong>(창가 쪽) & <strong>기둥 ②</strong>(복도 쪽)<br />
        • 세대 외벽 · 거실/안방 내력벽 · 욕실/전실 기본 벽체 *(상단 [🧱 내력·기둥표시]로 강조 On/Off)*
      </div>
      <div style="max-height:240px;overflow-y:auto;">
        ${draft.items
          .map((it) => {
            const wCm = Math.round((it.w || 0.6) * 100);
            const dCm = Math.round((it.d || 0.6) * 100);
            const hCm = Math.round((it.h || 0.8) * 100);
            const hex = resolveHex(it.color);
            const isSel = v3dSelectedItem && v3dSelectedItem.id === it.id;
            const isFrozen = !!(it.structural || it.locked);
            return `
            <div class="v3d-obj-row ${isSel ? "selected" : ""} ${it.hidden ? "hidden-item" : ""}" data-obj-row="${esc(it.id)}">
              <span class="v3d-obj-dot" style="background:${it.structural ? "#C84B31" : esc(hex)};"></span>
              <div class="v3d-obj-main" data-obj-select="${esc(it.id)}">
                <div class="v3d-obj-title">${it.structural ? `<span class="v3d-struct-badge">내력·기둥고정</span>` : it.locked ? "🔒 " : ""}${esc(it.label || "요소")}</div>
                <div class="v3d-obj-dim">${wCm}×${dCm}×${hCm}cm · 회전 ${Math.round(it.rotY || 0)}°</div>
              </div>
              <button class="btn btn-soft btn-sm" data-obj-struct="${esc(it.id)}" title="내력벽/기둥 고정 지정" type="button" style="${it.structural ? "background:#FCECE8;color:#C84B31;" : ""}">🏛️</button>
              <button class="btn btn-soft btn-sm" data-obj-hide="${esc(it.id)}" title="숨기기/보이기" type="button">${it.hidden ? "🙈" : "👁️"}</button>
              <button class="btn btn-soft btn-sm" data-obj-lock="${esc(it.id)}" title="잠금/해제" type="button">${isFrozen ? "🔒" : "🔓"}</button>
              <button class="btn btn-danger btn-sm" data-obj-del="${esc(it.id)}" title="삭제" type="button" ${isFrozen ? "disabled" : ""}>🗑️</button>
            </div>`;
          })
          .join("")}
      </div>
    `;
  }

  // 국내 상용 침대 매트리스 규격 (에이스·시몬스·한샘·지누스 표준 cm 기준)
  const BED_SIZE_PRESETS = [
    { code: "S", name: "싱글", wCm: 100, dCm: 200 },
    { code: "SS", name: "슈퍼싱글", wCm: 110, dCm: 200 },
    { code: "D", name: "더블", wCm: 140, dCm: 200 },
    { code: "Q", name: "퀸", wCm: 150, dCm: 200 },
    { code: "K", name: "킹", wCm: 160, dCm: 200 },
    { code: "LK", name: "라지킹", wCm: 170, dCm: 200 },
    { code: "KK", name: "킹오브킹", wCm: 180, dCm: 200 },
    { code: "GK", name: "그레이트킹", wCm: 190, dCm: 200 },
    { code: "FAM", name: "패밀리(SS+Q)", wCm: 260, dCm: 200 }
  ];
  let v3dBedWithFrame = false; // true: 프레임·헤드보드 여유 (+10cm 가로, +12cm 길이)

  function getBedPresetDims(preset, withFrame = v3dBedWithFrame) {
    const wCm = preset.wCm + (withFrame ? 10 : 0);
    const dCm = preset.dCm + (withFrame ? 12 : 0);
    return { wCm, dCm, w: Number((wCm / 100).toFixed(2)), d: Number((dCm / 100).toFixed(2)) };
  }

  function findMatchedBedPreset(wCm, dCm) {
    return (
      BED_SIZE_PRESETS.find((p) => {
        const m = getBedPresetDims(p, false);
        const f = getBedPresetDims(p, true);
        return (Math.abs(wCm - m.wCm) <= 2 && Math.abs(dCm - m.dCm) <= 6) || (Math.abs(wCm - f.wCm) <= 2 && Math.abs(dCm - f.dCm) <= 6);
      }) || null
    );
  }

  function formatBedLabel(currentLabel, preset, withFrame = v3dBedWithFrame) {
    const raw = (currentLabel || "").trim();
    const roomPrefixMatch = raw.match(/^(안방|북측방|침실2|작은방|서재|게스트룸)\s+/);
    const prefix = roomPrefixMatch ? `${roomPrefixMatch[1]} ` : "";
    const tag = preset.code === "FAM" ? "패밀리(SS+Q)" : `${preset.name}(${preset.code})`;
    return `${prefix}${tag} 침대${withFrame ? " (프레임)" : ""}`;
  }

  function renderBedAddPicker() {
    const el = $("#v3dBedAddPicker");
    if (!el) return;
    el.innerHTML = `
      <div class="v3d-bed-head">
        <span>🛏️ 추가할 침대 상용 사이즈 선택 (클릭 즉시 배치)</span>
        <div style="display:flex;align-items:center;gap:6px;">
          <label class="v3d-bed-frame-toggle" title="프레임·헤드보드 두께(+10×12cm)까지 반영해 실측">
            <input id="v3dBedAddFrameChk" type="checkbox" ${v3dBedWithFrame ? "checked" : ""} />
            <span>프레임 포함 (+10×12cm)</span>
          </label>
          <button id="v3dBedAddCloseBtn" class="btn btn-soft btn-sm" type="button" style="padding:2px 8px;">✕</button>
        </div>
      </div>
      <div class="v3d-bed-grid">
        ${BED_SIZE_PRESETS.map((p) => {
          const dims = getBedPresetDims(p, v3dBedWithFrame);
          return `<button class="v3d-bed-chip" data-add-bed="${p.code}" type="button">
            <strong>${p.name} (${p.code})</strong>
            <span>${dims.wCm} × ${dims.dCm}cm</span>
          </button>`;
        }).join("")}
      </div>
    `;
  }

  function render3DInspector(item) {
    const prevId = v3dSelectedItem ? v3dSelectedItem.id : null;
    v3dSelectedItem = item;
    render3DObjectList();
    const box = $("#v3dInspector");
    if (!box) return;
    if (!v3dEditMode || !item) {
      box.style.display = "none";
      box.innerHTML = "";
      return;
    }

    const hexColor = window.Trivien3DViewer ? window.Trivien3DViewer.resolveColorHex(item.color) : "#C29B70";
    const wCm = Math.round((item.w || 0.6) * 100);
    const dCm = Math.round((item.d || 0.6) * 100);
    const hCm = Math.round((item.h || 0.8) * 100);
    const xCm = Math.round((item.x || 0) * 100);
    const zCm = Math.round((item.z || 0) * 100);
    const yCm = Math.round((item.y || 0) * 100);
    const rot = Math.round(item.rotY || 0);

    // Keep active slider/color-picker/input smooth without rebuilding DOM mid-drag
    if (prevId === item.id && box.contains(document.activeElement) && ["INPUT"].includes(document.activeElement.tagName)) {
      const sync = (sel, val) => {
        const el = box.querySelector(sel);
        if (el && el !== document.activeElement) el.value = val;
      };
      sync("#v3dRangeW", Math.min(500, wCm));
      sync("#v3dDimW", wCm);
      sync("#v3dRangeD", Math.min(350, dCm));
      sync("#v3dDimD", dCm);
      sync("#v3dRangeH", Math.min(250, hCm));
      sync("#v3dDimH", hCm);
      sync("#v3dRotSlider", rot);
      sync("#v3dRotInput", rot);
      sync("#v3dPosX", xCm);
      sync("#v3dPosZ", zCm);
      sync("#v3dPosY", yCm);
      sync("#v3dColorPicker", hexColor);
      const hexLbl = box.querySelector("#v3dHexLabel");
      if (hexLbl) hexLbl.textContent = hexColor.toUpperCase();
      return;
    }

    const swatches = window.Trivien3DViewer
      ? window.Trivien3DViewer.COLOR_PRESETS
      : [
          { key: "white", hex: "#FFFFFF", label: "화이트" },
          { key: "ivory", hex: "#F4EFE7", label: "아이보리" },
          { key: "oak", hex: "#C29B70", label: "오크" },
          { key: "gray", hex: "#8D8A84", label: "그레이" }
        ];
    const finish = item.finish || "matte";
    const finishes = [
      { key: "matte", label: "무광" },
      { key: "satin", label: "반광" },
      { key: "gloss", label: "유광" },
      { key: "glass", label: "반투명 유리" }
    ];
    const curSnap = window.Trivien3DViewer ? window.Trivien3DViewer.getOptions().snapStep : 0.05;
    const stepCm = curSnap > 0 ? Math.round(curSnap * 100) : 5;

    const isFrozen = !!(item.structural || item.locked);
    const disAttr = isFrozen ? "disabled" : "";

    box.style.display = "block";
    box.innerHTML = `
      <div class="v3d-insp-head" style="flex-wrap:wrap;">
        <input id="v3dInspName" class="input v3d-insp-name" value="${esc(item.label || "")}" placeholder="요소 이름" />
        <button id="v3dInspStruct" class="btn btn-sm" style="${item.structural ? "background:#C84B31;color:#fff;" : "background:#FCECE8;color:#C84B31;"}" type="button" title="내력벽·기둥으로 지정해 이동·수정·삭제 완전 잠금">${item.structural ? "🏛️ 내력·기둥 해제" : "🏛️ 내력·기둥 지정"}</button>
        <button id="v3dInspLock" class="btn btn-soft btn-sm" type="button" title="일반 위치 잠금" ${item.structural ? "disabled" : ""}>${isFrozen ? "🔒 잠김" : "🔓 잠금"}</button>
        <button id="v3dInspHide" class="btn btn-soft btn-sm" type="button" title="숨기기">${item.hidden ? "👁️ 보이기" : "🙈 숨김"}</button>
        <button id="v3dInspDup" class="btn btn-soft btn-sm" type="button">📋 복제</button>
        <button id="v3dInspDel" class="btn btn-danger btn-sm" type="button" ${disAttr}>🗑️ 삭제</button>
        <button id="v3dInspClose" class="btn btn-soft btn-sm" type="button">✕</button>
      </div>
      ${
        item.structural
          ? `<div class="v3d-struct-banner">🏛️ 내력벽·기둥(구조체)으로 지정되어 드래그·이동·회전·크기변경·삭제가 완전히 잠겨 있습니다. 수정하려면 위 [🏛️ 내력·기둥 해제]를 눌러주세요.</div>`
          : item.locked
          ? `<div class="v3d-struct-banner" style="background:#F3F4F6;border-color:#D1D5DB;color:#374151;">🔒 위치가 잠겨 있습니다. 이동·삭제하려면 [🔒 잠김]을 해제하세요.</div>`
          : ""
      }
      ${
        item.kind === "bed"
          ? (() => {
              const matched = findMatchedBedPreset(wCm, dCm);
              return `
          <div class="v3d-insp-bed-box" style="${isFrozen ? "opacity:0.6;" : ""}">
            <div class="v3d-bed-head">
              <span>🛏️ 상용 침대 사이즈 바로 변경 ${matched ? `<em style="font-style:normal;color:var(--accent);">(현재: ${matched.name} ${matched.code})</em>` : ""}</span>
              <label class="v3d-bed-frame-toggle" title="프레임·헤드보드 여유(+10×12cm) 포함">
                <input id="v3dInspBedFrameChk" type="checkbox" ${v3dBedWithFrame ? "checked" : ""} ${disAttr} />
                <span>프레임 포함 (+10×12cm)</span>
              </label>
            </div>
            <div class="v3d-bed-grid">
              ${BED_SIZE_PRESETS.map((p) => {
                const dims = getBedPresetDims(p, v3dBedWithFrame);
                const isAct = matched && matched.code === p.code;
                return `<button class="v3d-bed-chip ${isAct ? "active" : ""}" data-bed-size="${p.code}" type="button" ${disAttr}>
                  <strong>${p.name} (${p.code})</strong>
                  <span>${dims.wCm} × ${dims.dCm}cm</span>
                </button>`;
              }).join("")}
            </div>
          </div>`;
            })()
          : ""
      }
      <div class="v3d-insp-grid" style="${isFrozen ? "opacity:0.6;" : ""}">
        <div class="v3d-insp-section">
          <div class="v3d-insp-label">📍 정밀 위치 (${stepCm}cm 이동) & 회전 (${rot}°)</div>
          <div class="v3d-nudge-pad">
            <div></div>
            <button class="v3d-nudge-btn" data-nudge="0,-1" type="button" title="위로 ${stepCm}cm" ${disAttr}>↑</button>
            <div></div>
            <button class="v3d-nudge-btn" data-nudge="-1,0" type="button" title="왼쪽 ${stepCm}cm" ${disAttr}>←</button>
            <button class="v3d-nudge-btn" data-nudge="0,1" type="button" title="아래로 ${stepCm}cm" ${disAttr}>↓</button>
            <button class="v3d-nudge-btn" data-nudge="1,0" type="button" title="오른쪽 ${stepCm}cm" ${disAttr}>→</button>
          </div>
          <div style="display:flex;align-items:center;gap:6px;margin-bottom:6px;">
            <span style="font-size:11.5px;font-weight:700;white-space:nowrap;">각도</span>
            <input id="v3dRotSlider" type="range" min="0" max="359" step="1" value="${rot}" style="flex:1;accent-color:var(--accent);" ${disAttr} />
            <input id="v3dRotInput" class="input" type="number" min="0" max="359" value="${rot}" style="width:54px;padding:3px 4px;text-align:center;font-size:12px;font-weight:700;" ${disAttr} />
          </div>
          <div class="v3d-rot-row" style="flex-wrap:wrap;">
            <button class="btn btn-soft btn-sm" data-rot="-90" type="button" ${disAttr}>-90°</button>
            <button class="btn btn-soft btn-sm" data-rot="-15" type="button" ${disAttr}>-15°</button>
            <button class="btn btn-soft btn-sm" data-rot="-5" type="button" ${disAttr}>-5°</button>
            <button class="btn btn-soft btn-sm" data-rot="5" type="button" ${disAttr}>+5°</button>
            <button class="btn btn-soft btn-sm" data-rot="15" type="button" ${disAttr}>+15°</button>
            <button class="btn btn-primary btn-sm" data-rot="90" type="button" ${disAttr}>+90°</button>
          </div>
          <div class="v3d-coord-row">
            <label class="v3d-dim-field">X 좌표(cm)
              <input id="v3dPosX" class="input" type="number" step="5" value="${xCm}" ${disAttr} />
            </label>
            <label class="v3d-dim-field">Z 좌표(cm)
              <input id="v3dPosZ" class="input" type="number" step="5" value="${zCm}" ${disAttr} />
            </label>
            <label class="v3d-dim-field">바닥높이 Y(cm)
              <input id="v3dPosY" class="input" type="number" min="0" max="220" step="5" value="${yCm}" ${disAttr} />
            </label>
          </div>
        </div>

        <div class="v3d-insp-section">
          <div class="v3d-insp-label">📐 길이·두께·높이 (cm) · 점유 ${(((item.w || 0.6) * (item.d || 0.6))).toFixed(2)}㎡ (${(((item.w || 0.6) * (item.d || 0.6)) / 3.3058).toFixed(2)}평)</div>
          <div class="v3d-dim-slider-row">
            <span>가로·길이 W</span>
            <input id="v3dRangeW" type="range" min="4" max="500" step="1" value="${Math.min(500, wCm)}" ${disAttr} />
            <button class="v3d-step-btn" data-dim-step="w,-5" type="button" ${disAttr}>－</button>
            <input id="v3dDimW" class="input" type="number" min="2" max="800" step="1" value="${wCm}" ${disAttr} />
            <button class="v3d-step-btn" data-dim-step="w,5" type="button" ${disAttr}>＋</button>
          </div>
          <div class="v3d-dim-slider-row">
            <span>두께·깊이 D</span>
            <input id="v3dRangeD" type="range" min="2" max="350" step="1" value="${Math.min(350, dCm)}" ${disAttr} />
            <button class="v3d-step-btn" data-dim-step="d,-5" type="button" ${disAttr}>－</button>
            <input id="v3dDimD" class="input" type="number" min="2" max="600" step="1" value="${dCm}" ${disAttr} />
            <button class="v3d-step-btn" data-dim-step="d,5" type="button" ${disAttr}>＋</button>
          </div>
          <div class="v3d-dim-slider-row">
            <span>높이 H</span>
            <input id="v3dRangeH" type="range" min="5" max="250" step="1" value="${Math.min(250, hCm)}" ${disAttr} />
            <button class="v3d-step-btn" data-dim-step="h,-5" type="button" ${disAttr}>－</button>
            <input id="v3dDimH" class="input" type="number" min="5" max="260" step="1" value="${hCm}" ${disAttr} />
            <button class="v3d-step-btn" data-dim-step="h,5" type="button" ${disAttr}>＋</button>
          </div>
          <div class="v3d-quick-cad-row">
            <button class="btn btn-soft btn-sm" data-cad-act="snap-wall" type="button" ${disAttr}>🧲 가까운 벽 밀착</button>
            <button class="btn btn-soft btn-sm" data-cad-act="swap-wd" type="button" ${disAttr}>↔️ W↔D 교체</button>
            <button class="btn btn-soft btn-sm" data-cad-act="full-h" type="button" ${disAttr}>⬆️ 천장맞춤(230)</button>
            <button class="btn btn-soft btn-sm" data-cad-act="floor-y" type="button" ${disAttr}>⬇️ 바닥(Y=0)</button>
          </div>

          <div class="v3d-insp-label" style="margin-top:8px;">🎨 자유 색상 & 표면 재질</div>
          <div class="v3d-color-picker-wrap">
            <input id="v3dColorPicker" class="v3d-color-input" type="color" value="${esc(hexColor)}" title="자유 색상 선택" />
            <code id="v3dHexLabel" style="font-size:11.5px;color:var(--text-muted);">${esc(hexColor.toUpperCase())}</code>
            <div class="v3d-seg" style="margin-left:auto;">
              ${finishes
                .map((f) => `<button class="v3d-seg-btn ${finish === f.key ? "active" : ""}" data-finish="${f.key}" type="button">${f.label}</button>`)
                .join("")}
            </div>
          </div>
          <div class="v3d-color-row">
            ${swatches
              .map(
                (s) =>
                  `<button class="v3d-swatch ${hexColor.toUpperCase() === s.hex.toUpperCase() ? "active" : ""}" data-swatch="${s.hex}" title="${s.label}" style="background:${s.hex};" type="button"></button>`
              )
              .join("")}
          </div>
        </div>
      </div>
    `;
  }

  // ============================================================
  // EVENTS
  // ============================================================

  function bindEvents() {
    // Bottom Navigation
    $$(".nav-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.dataset.tab;
        $$(".nav-btn").forEach((b) => b.classList.toggle("active", b === btn));
        $$(".tab-panel").forEach((p) => p.classList.toggle("active", p.id === `tab-${target}`));
        if (target === "3d") {
          ensure3DViewerMounted();
        }
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    });

    // 3D Viewer & Multi-Draft Direct Editor Events
    function syncActiveDraftToViewer(keepSel = false) {
      const draft = getActive3DDraft();
      if (!draft || !window.Trivien3DViewer) return;
      window.Trivien3DViewer.setItems(draft.items, keepSel);
      render3DDraftsUI();
    }

    let v3dWalkMode = false;
    function set3DStudioMode(mode) {
      v3dEditMode = mode === "edit";
      v3dWalkMode = mode === "walk";
      const isMeasure = mode === "measure";
      $$("#v3dModeSeg .v3d-mode-btn").forEach((b) => b.classList.toggle("active", b.dataset.mode === mode));
      const pal = $("#v3dEditPalette");
      const hint = $("#v3dEditHintPill");
      const mbar = $("#v3dMeasureBar");
      const wbar = $("#v3dWalkBar");
      const wpad = $("#v3dWalkPad");
      const whint = $("#v3dWalkHintPill");
      if (pal) pal.style.display = v3dEditMode ? "block" : "none";
      if (hint) hint.style.display = v3dEditMode ? "block" : "none";
      if (mbar) mbar.style.display = isMeasure ? "flex" : "none";
      if (wbar) wbar.style.display = v3dWalkMode ? "flex" : "none";
      if (wpad) wpad.style.display = v3dWalkMode ? "grid" : "none";
      if (whint) whint.style.display = v3dWalkMode ? "block" : "none";
      $$("#v3dFsModeBar [data-fs-mode]").forEach((b) => b.classList.toggle("active", b.dataset.fsMode === mode));
      const fsWalkSub = $("#v3dFsWalkSub");
      if (fsWalkSub) fsWalkSub.style.display = v3dWalkMode ? "inline-flex" : "none";
      if (window.Trivien3DViewer) {
        window.Trivien3DViewer.setOptions({ editMode: v3dEditMode, measureMode: isMeasure, fpMode: v3dWalkMode });
      }
      if (v3dWalkMode && !$("#v3dStageWrap")?.classList.contains("pure-fullscreen")) {
        setTimeout(() => $("#v3dCanvasHost")?.scrollIntoView({ behavior: "smooth", block: "center" }), 60);
      }
      if (!v3dEditMode) render3DInspector(null);
    }

    function render3DFlowBar(st) {
      const bar = $("#v3dFlowBar");
      if (!bar) return;
      if (!st || !st.showFlowCheck) {
        bar.style.display = "none";
        return;
      }
      const hits = st.interferences || [];
      bar.style.display = "flex";
      if (hits.length === 0) {
        bar.className = "v3d-flow-bar ok";
        bar.innerHTML = `
          <span>✅ 모든 문(7개소) 회전반경 간섭 없음! 문 열고 닫기·주요 동선 양호</span>
          <span class="v3d-flow-legend">
            <span><i class="v3d-flow-dot ok"></i>여유</span>
            <span><i class="v3d-flow-dot warn"></i>간섭</span>
            <span><i class="v3d-flow-dot path"></i>생활동선</span>
          </span>
        `;
      } else {
        const detail = hits.map((h) => `${esc(h.doorName)}(${esc(h.blockedBy.join(", "))})`).join(" · ");
        bar.className = "v3d-flow-bar warn";
        bar.innerHTML = `
          <span>⚠️ 문 간섭 ${hits.length}건 감지: ${detail}</span>
          <span class="v3d-flow-legend">
            <span><i class="v3d-flow-dot warn"></i>빨간 부채꼴 위치 가구 이동 권장</span>
          </span>
        `;
      }
    }

    function ensure3DViewerMounted() {
      const host = $("#v3dCanvasHost");
      const labelLayer = $("#v3dLabelLayer");
      if (!host) return;
      const tryMount = (attempt = 0) => {
        if (window.Trivien3DViewer) {
          ensureLayout3DState();
          window.Trivien3DViewer.mount(host, labelLayer, {
            onSelect: (item) => render3DInspector(item),
            onTourUpdate: (info) => {
              const cap = $("#v3dTourCaption");
              const tBtn = $("#v3dTourBtn");
              const fsTBtn = $("#v3dFsTourBtn");
              if (tBtn) {
                tBtn.classList.toggle("active", !!info.active);
                tBtn.textContent = info.active ? "⏹ 투어 중지" : "🎬 30초 투어";
              }
              if (fsTBtn) {
                fsTBtn.classList.toggle("active", !!info.active);
                fsTBtn.textContent = info.active ? "⏹ 중지" : "🎬 투어";
              }
              if (!cap) return;
              cap.style.display = info.active ? "flex" : "none";
              if (info.active) {
                const rEl = $("#v3dTourRoom");
                const dEl = $("#v3dTourDesc");
                const sEl = $("#v3dTourSec");
                const fEl = $("#v3dTourProgFill");
                if (rEl) rEl.textContent = info.room || "";
                if (dEl) dEl.textContent = info.desc || "";
                if (sEl) sEl.textContent = `${info.secLeft || 0}s`;
                if (fEl) fEl.style.width = `${Math.round((info.progress || 0) * 100)}%`;
              }
            },
            onChange: (nextItems, pushUndo) => {
              const draft = getActive3DDraft();
              if (!draft) return;
              if (pushUndo) push3DUndo(draft.id, draft.items);
              draft.items = nextItems;
              draft.updatedAt = new Date().toISOString();
              render3DDraftsUI();
              saveState(false);
            },
            onMeasure: (res) => {
              const txt = $("#v3dMeasureText");
              if (!txt) return;
              if (!res) txt.textContent = "📏 바닥의 두 지점을 차례로 클릭하면 실제 거리(cm)를 측정합니다.";
              else if (res.state === "first") txt.textContent = "📏 시작점 지정됨! 두 번째 지점을 클릭하세요.";
              else txt.textContent = `📏 측정 거리: ${res.distCm} cm (${(res.distCm / 100).toFixed(2)}m) — 다시 클릭하면 새로 측정`;
            },
            onFlowStatus: (st) => render3DFlowBar(st),
            onDoorToggle: (d) => showToast(`🚪 ${d.name} ${d.isOpen ? "열림" : "닫힘"}`),
            onFPLockChange: (locked) => {
              const ch = $("#v3dFpsCrosshair");
              const hint = $("#v3dWalkHintPill");
              if (ch) ch.style.display = locked ? "block" : "none";
              if (hint && v3dWalkMode) {
                hint.textContent = locked
                  ? "🎮 FPS 시점 ON · 마우스: 둘러보기 · WASD: 이동 · Shift: 빠르게 · 클릭/E: 방문·붙박이·신발장·냉장고 개폐 · ESC: 커서 해제"
                  : "🎮 3D 화면 클릭 → FPS 자유시점 (마우스 회전 · WASD 이동 · E/클릭: 방문·붙박이·신발장·냉장고 문열기 · ESC 해제)";
              }
            },
            onSunUpdate: (sun) => {
              const out = $("#v3dSunReadout");
              const sld = $("#v3dSunSlider");
              const fsSld = $("#v3dFsSunSlider");
              const fsTime = $("#v3dFsSunTime");
              const fsSeason = $("#v3dFsSeasonBtn");
              const fsShade = $("#v3dFsSunShade");
              const badge = $("#v3dSunShadeBadge");
              const summary = $("#v3dSunDailySummary");
              const tlBar = $("#v3dSunTimelineBar");

              if (sld && document.activeElement !== sld) sld.value = String(sun.hour);
              if (fsSld && document.activeElement !== fsSld) fsSld.value = String(sun.hour);
              const icon = sun.isNight ? "🌙" : sun.shadeStatus === "shaded" ? "🏢" : sun.isGolden ? "🌇" : "☀️";
              if (out) {
                out.textContent = sun.isNight
                  ? `${icon} ${sun.timeLabel} · 야간(실내 무드등)`
                  : `${icon} ${sun.timeLabel} · 고도 ${sun.altDeg}° · ${sun.compassKR}(${sun.azDeg}°)`;
              }
              if (fsTime) {
                fsTime.textContent = `${icon} ${sun.timeLabel}`;
              }
              if (fsSeason) {
                fsSeason.textContent = sun.season === "summer" ? "☀️ 여름" : sun.season === "winter" ? "❄️ 겨울" : "🌸 봄·가을";
              }
              const st = sun.shadeStatus || "direct";
              const stText =
                st === "direct"
                  ? "☀️ 직사광선 유입 (정문 트임)"
                  : st === "shaded"
                  ? `🏢 ${sun.shadeBlocker || "인접동"} 가림 (3층 그늘)`
                  : st === "back"
                  ? "🌤️ 후면 채광 (주방·동측)"
                  : "🌙 야간";
              if (badge) {
                badge.className = `v3d-sun-badge ${st}`;
                badge.textContent = stText;
              }
              if (fsShade) {
                fsShade.className = `v3d-fs-sun-shade ${st}`;
                fsShade.textContent =
                  st === "direct"
                    ? "직사광선"
                    : st === "shaded"
                    ? `${(sun.shadeBlocker || "인접동").split(" ")[0]} 그늘`
                    : st === "back"
                    ? "후면채광"
                    : "야간";
              }
              if (sun.dailyProfile) {
                const dp = sun.dailyProfile;
                if (summary) {
                  summary.textContent = `3층 거실 직사광선 약 ${dp.directHours.toFixed(1)}시간 (${dp.directWindow}) · 인접동 그늘 ${dp.shadedHours.toFixed(1)}시간`;
                }
                if (tlBar) {
                  const key = `${dp.season}-${sun.livingBearing}`;
                  if (tlBar.dataset.profileKey !== key) {
                    tlBar.dataset.profileKey = key;
                    tlBar.innerHTML = dp.slots
                      .map((sl) => {
                        const hh = String(Math.floor(sl.hour)).padStart(2, "0");
                        const mm = sl.hour % 1 === 0 ? "00" : "30";
                        return `<button type="button" class="v3d-sun-slot ${sl.status}" data-sun-hour="${sl.hour}" title="${hh}:${mm} · ${esc(sl.label)}"></button>`;
                      })
                      .join("");
                  }
                  const nearSlot = Math.round(sun.hour * 2) / 2;
                  tlBar.querySelectorAll(".v3d-sun-slot").forEach((el) => {
                    el.classList.toggle("current", Number(el.dataset.sunHour) === nearSlot);
                  });
                }
              }
            },
            onContextMenu: (ctx) => open3DContextMenu(ctx)
          });
          syncActiveDraftToViewer(false);
          setTimeout(() => window.Trivien3DViewer.resize(), 80);
        } else if (attempt < 25) {
          setTimeout(() => tryMount(attempt + 1), 120);
        } else {
          host.innerHTML = `<div class="v3d-loading" style="padding:20px;text-align:center;">3D 엔진을 불러오지 못했습니다. 네트워크 연결을 확인 후 새로고침해 주세요.</div>`;
        }
      };
      requestAnimationFrame(() => tryMount(0));
    }

    // 3D Right-Click Context Menu (바닥 우클릭 → 이 위치에 바로 추가 / 요소 우클릭 → 즉시 회전·복제·고정·삭제)
    let v3dCtxState = null;

    function close3DContextMenu() {
      const m = $("#v3dContextMenu");
      if (m) m.style.display = "none";
      v3dCtxState = null;
    }

    function open3DContextMenu(ctx) {
      const m = $("#v3dContextMenu");
      if (!m || !ctx) return;
      v3dCtxState = ctx;

      if (ctx.type === "item" && ctx.item) {
        const it = ctx.item;
        const wCm = Math.round((it.w || 0.6) * 100);
        const dCm = Math.round((it.d || 0.6) * 100);
        const hCm = Math.round((it.h || 0.8) * 100);
        const isFrozen = !!(it.structural || it.locked);
        const matchedBed = it.kind === "bed" ? findMatchedBedPreset(wCm, dCm) : null;
        const bedQuickHtml =
          it.kind === "bed"
            ? `<div class="v3d-ctx-bed-wrap">
                <div class="v3d-ctx-bed-title">🛏️ 침대 사이즈 바로 변경 (${v3dBedWithFrame ? "프레임 포함" : "매트리스 기준"})</div>
                <div class="v3d-ctx-bed-grid">
                  ${BED_SIZE_PRESETS.map((p) => {
                    const dims = getBedPresetDims(p, v3dBedWithFrame);
                    return `<button class="v3d-ctx-bed-chip ${matchedBed?.code === p.code ? "active" : ""}" data-ctx-bed-resize="${p.code}" title="${p.name} ${dims.wCm}×${dims.dCm}cm" type="button" ${isFrozen ? "disabled" : ""}>${p.code} ${dims.wCm}</button>`;
                  }).join("")}
                </div>
              </div>`
            : "";
        m.innerHTML = `
          <div class="v3d-ctx-head">
            <div class="v3d-ctx-title">${it.structural ? "🏛️ " : ""}${esc(it.label || "요소")}</div>
            <div class="v3d-ctx-sub">${wCm}×${dCm}×${hCm}cm · 회전 ${Math.round(it.rotY || 0)}°</div>
          </div>
          ${bedQuickHtml}
          <div class="v3d-ctx-row">
            <button data-ctx-rot="-90" type="button" ${isFrozen ? "disabled" : ""}>↺ -90°</button>
            <button data-ctx-rot="15" type="button" ${isFrozen ? "disabled" : ""}>↻ +15°</button>
            <button data-ctx-rot="90" type="button" ${isFrozen ? "disabled" : ""}>↻ 90°</button>
          </div>
          <button class="v3d-ctx-item" data-ctx-act="edit" type="button">✏️ 선택해서 치수·색상 편집</button>
          <button class="v3d-ctx-item" data-ctx-act="snap" type="button" ${isFrozen ? "disabled" : ""}>🧲 가까운 벽에 밀착</button>
          <button class="v3d-ctx-item" data-ctx-act="dup" type="button">📋 바로 복제</button>
          <button class="v3d-ctx-item" data-ctx-act="struct" type="button">${it.structural ? "🔓 내력·기둥 고정 해제" : "🏛️ 내력벽·기둥 고정"}</button>
          <button class="v3d-ctx-item" data-ctx-act="hide" type="button">🙈 숨기기</button>
          <button class="v3d-ctx-item danger" data-ctx-act="del" type="button" ${isFrozen ? "disabled" : ""}>🗑️ 바로 삭제</button>
        `;
      } else if (ctx.subMenu === "bed") {
        m.innerHTML = `
          <div class="v3d-ctx-head" style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
            <div>
              <div class="v3d-ctx-title">🛏️ 침대 사이즈 선택</div>
              <div class="v3d-ctx-sub">${v3dBedWithFrame ? "프레임 포함 (+10×12cm)" : "매트리스 정사이즈 기준"}</div>
            </div>
            <button class="btn btn-soft btn-sm" data-ctx-back="1" type="button" style="padding:3px 7px;font-size:11px;">← 뒤로</button>
          </div>
          <label class="v3d-bed-frame-toggle" style="width:100%;justify-content:center;margin-bottom:6px;">
            <input id="v3dCtxBedFrameChk" type="checkbox" ${v3dBedWithFrame ? "checked" : ""} />
            <span>프레임 포함 (+10×12cm)</span>
          </label>
          <div class="v3d-ctx-grid">
            ${BED_SIZE_PRESETS.map((p) => {
              const dims = getBedPresetDims(p, v3dBedWithFrame);
              return `<button class="v3d-ctx-add" data-ctx-add-bed="${p.code}" type="button"><strong>${p.name}(${p.code})</strong> ${dims.wCm}×${dims.dCm}</button>`;
            }).join("")}
          </div>
        `;
      } else {
        const quickList = [
          ["wall", "🧱 일반 가벽"],
          ["glass_wall", "🪟 유리 파티션"],
          ["wall_cab", "🚪 붙박이·수납장"],
          ["upper_cab", "🗄️ 상부장"],
          ["door_room", "🚪 여닫이 방문"],
          ["door_sliding", "🪟 슬라이드 중문"],
          ["door_swing", "🚪 양개형 중문"],
          ["pillar", "🏛️ 기둥"],
          ["bathtub", "🛁 욕조 (타일마감)"],
          ["sofa", "🛋️ 소파"],
          ["tv", "📺 벽걸이 TV"],
          ["dining_round", "🍽️ 원형 식탁"],
          ["dining_rect", "🍽️ 사각 식탁"],
          ["island", "🏝️ 아일랜드"],
          ["dishwasher", "🍽️ LG 식세기(단올림)"],
          ["bed", "🛏️ 침대 (사이즈 ▸)"],
          ["desk", "🖥️ 책상"],
          ["cat_tower", "🐱 캣타워"],
          ["litter", "🤖 자동 화장실"],
          ["appliance", "🧊 냉장고·가전"]
        ];
        m.innerHTML = `
          <div class="v3d-ctx-head">
            <div class="v3d-ctx-title">➕ 이 위치에 바로 추가</div>
            <div class="v3d-ctx-sub">클릭하면 우클릭한 바닥 지점에 즉시 배치됩니다</div>
          </div>
          <div class="v3d-ctx-grid">
            ${quickList.map(([k, lbl]) => `<button class="v3d-ctx-add" data-ctx-add="${k}" type="button">${lbl}</button>`).join("")}
          </div>
        `;
      }

      m.style.display = "block";
      const mw = m.offsetWidth || 250;
      const mh = m.offsetHeight || 260;
      const left = Math.max(8, Math.min(window.innerWidth - mw - 8, ctx.clientX));
      const top = Math.max(8, Math.min(window.innerHeight - mh - 8, ctx.clientY));
      m.style.left = `${left}px`;
      m.style.top = `${top}px`;
    }

    $("#v3dContextMenu")?.addEventListener("change", (e) => {
      if (e.target.id === "v3dCtxBedFrameChk" && v3dCtxState) {
        v3dBedWithFrame = !!e.target.checked;
        open3DContextMenu({ ...v3dCtxState, subMenu: "bed" });
      }
    });

    $("#v3dContextMenu")?.addEventListener("click", (e) => {
      if (!v3dCtxState || !window.Trivien3DViewer) return;

      if (e.target.closest("[data-ctx-back]")) {
        open3DContextMenu({ ...v3dCtxState, subMenu: null });
        return;
      }

      const addBedBtn = e.target.closest("[data-ctx-add-bed]");
      if (addBedBtn && v3dCtxState.type === "floor") {
        const preset = BED_SIZE_PRESETS.find((p) => p.code === addBedBtn.dataset.ctxAddBed);
        if (preset) {
          if (!v3dEditMode) set3DStudioMode("edit");
          const dims = getBedPresetDims(preset, v3dBedWithFrame);
          const added = window.Trivien3DViewer.addItemAt("bed", v3dCtxState.worldX, v3dCtxState.worldZ, {
            label: formatBedLabel("", preset, v3dBedWithFrame),
            w: dims.w,
            d: dims.d
          });
          close3DContextMenu();
          if (added) showToast(`🛏️ '${added.label}' (${dims.wCm}×${dims.dCm}cm) 배치 완료!`);
        }
        return;
      }

      const addBtn = e.target.closest("[data-ctx-add]");
      if (addBtn && v3dCtxState.type === "floor") {
        if (addBtn.dataset.ctxAdd === "bed") {
          open3DContextMenu({ ...v3dCtxState, subMenu: "bed" });
          return;
        }
        if (!v3dEditMode) set3DStudioMode("edit");
        const added = window.Trivien3DViewer.addItemAt(addBtn.dataset.ctxAdd, v3dCtxState.worldX, v3dCtxState.worldZ);
        close3DContextMenu();
        if (added) showToast(`➕ '${added.label}' 우클릭 위치에 배치 완료!`);
        return;
      }

      if (v3dCtxState.type === "item" && v3dCtxState.item) {
        const id = v3dCtxState.item.id;
        const bedResizeBtn = e.target.closest("[data-ctx-bed-resize]");
        if (bedResizeBtn) {
          const preset = BED_SIZE_PRESETS.find((p) => p.code === bedResizeBtn.dataset.ctxBedResize);
          if (preset) {
            if (!v3dEditMode) set3DStudioMode("edit");
            const dims = getBedPresetDims(preset, v3dBedWithFrame);
            window.Trivien3DViewer.selectItem(id);
            window.Trivien3DViewer.updateItemById(
              id,
              {
                w: dims.w,
                d: dims.d,
                label: formatBedLabel(v3dCtxState.item.label, preset, v3dBedWithFrame)
              },
              true
            );
            showToast(`🛏️ ${preset.name}(${preset.code}) ${dims.wCm}×${dims.dCm}cm로 변경했습니다!`);
          }
          close3DContextMenu();
          return;
        }
        const rotBtn = e.target.closest("[data-ctx-rot]");
        if (rotBtn) {
          if (!v3dEditMode) set3DStudioMode("edit");
          window.Trivien3DViewer.selectItem(id);
          window.Trivien3DViewer.rotateSelected(Number(rotBtn.dataset.ctxRot));
          close3DContextMenu();
          return;
        }
        const actBtn = e.target.closest("[data-ctx-act]");
        if (actBtn) {
          const act = actBtn.dataset.ctxAct;
          if (act === "edit") {
            if (!v3dEditMode) set3DStudioMode("edit");
            window.Trivien3DViewer.selectItem(id);
            $("#v3dInspector")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
          } else if (act === "snap") {
            if (!v3dEditMode) set3DStudioMode("edit");
            window.Trivien3DViewer.selectItem(id);
            const ok = window.Trivien3DViewer.snapSelectedToNearestWall();
            showToast(ok ? "🧲 가장 가까운 벽에 밀착시켰습니다!" : "🔒 잠겨 있거나 밀착할 수 없습니다.");
          } else if (act === "dup") {
            if (!v3dEditMode) set3DStudioMode("edit");
            window.Trivien3DViewer.selectItem(id);
            window.Trivien3DViewer.duplicateSelected();
            showToast("📋 요소를 바로 복제했습니다.");
          } else if (act === "struct") {
            const nextSt = !v3dCtxState.item.structural;
            window.Trivien3DViewer.updateItemById(id, { structural: nextSt, locked: nextSt ? true : false }, true);
            showToast(nextSt ? "🏛️ 내력벽·기둥으로 고정했습니다." : "🔓 내력벽·기둥 고정을 해제했습니다.");
          } else if (act === "hide") {
            window.Trivien3DViewer.updateItemById(id, { hidden: true }, true);
            showToast("🙈 요소를 숨겼습니다. (📋 목록에서 다시 표시 가능)");
          } else if (act === "del") {
            const ok = window.Trivien3DViewer.deleteItemById(id);
            showToast(ok ? "🗑️ 요소를 바로 삭제했습니다." : "🔒 내력벽·기둥 또는 잠긴 요소는 삭제할 수 없습니다.");
          }
          close3DContextMenu();
        }
      }
    });

    document.addEventListener("pointerdown", (e) => {
      const m = $("#v3dContextMenu");
      if (m && m.style.display !== "none" && !m.contains(e.target)) {
        close3DContextMenu();
      }
    });
    window.addEventListener("scroll", close3DContextMenu, true);

    // Mode switch (👀 조감도 / 🚶 사람시점 / ✏️ 편집 / 📏 실측자)
    $("#v3dModeSeg")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-mode]");
      if (!btn) return;
      set3DStudioMode(btn.dataset.mode);
      const msgs = {
        view: "👀 조감도 모드: 마우스 드래그 회전 · 휠 확대 · WASD 시점 이동 (Shift 빠르게)",
        walk: "🎮 FPS 사람시점: 3D 화면을 한 번 클릭하면 클릭 없이 마우스로 둘러보고 WASD로 걸을 수 있어요! (ESC 커서 해제)",
        edit: "✏️ 편집 모드: 3D 요소나 📋 목록을 눌러 이동·회전·치수·색상을 수정하세요! (WASD 시점 이동)",
        measure: "📏 실측 자 모드: 바닥의 두 지점을 클릭하면 실제 거리(cm)가 표시됩니다. (WASD 시점 이동)"
      };
      showToast(msgs[btn.dataset.mode] || "");
    });

    // 1인칭 눈높이 변경 (사이즈코리아 인체치수조사 기준: 눈높이 = 신장 - 11.5cm)
    $("#v3dEyeHeightSeg")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-eye]");
      if (!btn) return;
      $$("#v3dEyeHeightSeg .v3d-seg-btn").forEach((b) => b.classList.toggle("active", b === btn));
      const eyeM = Number(btn.dataset.eye);
      window.Trivien3DViewer?.setFPEyeHeight(eyeM);
      const inp = $("#v3dMyHeightInput");
      if (inp && eyeM >= 1.3) inp.value = Math.round(eyeM * 100 + 11.5);
    });

    // 본인 실제 키(cm) 직접 입력 → 눈높이(키 - 11.5cm) 자동 적용
    $("#v3dMyHeightInput")?.addEventListener("change", (e) => {
      const stature = Math.max(140, Math.min(198, Number(e.target.value) || 173));
      e.target.value = stature;
      const eyeCm = Math.round((stature - 11.5) * 10) / 10;
      $$("#v3dEyeHeightSeg .v3d-seg-btn").forEach((b) => b.classList.remove("active"));
      window.Trivien3DViewer?.setFPEyeHeight(eyeCm / 100);
      showToast(`👁️ 키 ${stature}cm → 실제 눈높이 ${eyeCm}cm로 시선을 맞췄습니다 (천장고 228cm 기준)`);
    });

    // ❄️ 시스템에어컨 3대(거실·안방·침실2) + 단내림(228cm → 212cm) 실시간 비교 토글
    function toggleSystemAC() {
      if (!window.Trivien3DViewer) return;
      const next = !window.Trivien3DViewer.getOptions().dropCeilingOn;
      ["#v3dAcBtn", "#v3dDropCeilBtn", "#v3dFsDropCeilBtn"].forEach((sel) => $(sel)?.classList.toggle("active", next));
      window.Trivien3DViewer.setOptions({ dropCeilingOn: next });
      showToast(
        next
          ? "❄️ 시스템에어컨 3대 ON (거실·안방·침실2 창가 단내림 212cm 적용)"
          : "시스템에어컨 3대 OFF (기본 천장고 228cm)"
      );
    }
    $("#v3dAcBtn")?.addEventListener("click", toggleSystemAC);
    $("#v3dDropCeilBtn")?.addEventListener("click", toggleSystemAC);
    $("#v3dFsDropCeilBtn")?.addEventListener("click", toggleSystemAC);

    // 🌀 거실 우물천장 48인치 슬림 실링팬 실시간 비교 토글
    function toggleCeilingFan() {
      if (!window.Trivien3DViewer) return;
      const next = !window.Trivien3DViewer.getOptions().showCeilingFan;
      ["#v3dFanBtn", "#v3dWalkFanBtn", "#v3dFsFanBtn"].forEach((sel) => $(sel)?.classList.toggle("active", next));
      window.Trivien3DViewer.setOptions({ showCeilingFan: next });
      showToast(
        next
          ? "🌀 거실 실링팬 ON (48인치 화이트 3엽 · 천장 228cm 기준 날개 끝 약 204cm)"
          : "거실 실링팬 OFF (우물천장·간접조명만 표시)"
      );
    }
    $("#v3dFanBtn")?.addEventListener("click", toggleCeilingFan);
    $("#v3dWalkFanBtn")?.addEventListener("click", toggleCeilingFan);
    $("#v3dFsFanBtn")?.addEventListener("click", toggleCeilingFan);

    // 1인칭 공간별 바로 서기
    $("#v3dWalkSpots")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-fp-spot]");
      if (!btn) return;
      window.Trivien3DViewer?.teleportFP(btn.dataset.fpSpot);
    });

    // 1인칭 모바일/마우스 걷기 패드 (누르고 있는 동안 이동)
    $$("#v3dWalkPad [data-fp-dir]").forEach((btn) => {
      const dir = btn.dataset.fpDir;
      const startMove = (ev) => {
        ev.preventDefault();
        window.Trivien3DViewer?.setFPMove(dir, true);
      };
      const stopMove = () => window.Trivien3DViewer?.setFPMove(dir, false);
      btn.addEventListener("pointerdown", startMove);
      btn.addEventListener("pointerup", stopMove);
      btn.addEventListener("pointerleave", stopMove);
      btn.addEventListener("pointercancel", stopMove);
    });

    // Pure 100% 3D Viewport Fullscreen toggle (모바일 자동 HUD 최소화 + 펼치기 토글!)
    let v3dFsHudCollapsed = false;
    function setFsHudCollapsed(collapsed) {
      v3dFsHudCollapsed = !!collapsed;
      const hud = $("#v3dPureFsHud");
      const body = $("#v3dFsHudBody");
      const tgl = $("#v3dFsHudToggleBtn");
      if (hud) hud.classList.toggle("collapsed", v3dFsHudCollapsed);
      if (body) body.style.display = v3dFsHudCollapsed ? "none" : "flex";
      if (tgl) {
        tgl.classList.toggle("active", !v3dFsHudCollapsed);
        tgl.textContent = v3dFsHudCollapsed ? "☰ 메뉴 펼치기" : "▴ 메뉴 접기";
      }
    }

    function setPure3DFullscreen(on) {
      const stage = $("#v3dStageWrap");
      const hud = $("#v3dPureFsHud");
      const btn = $("#v3dFullscreenBtn");
      if (!stage) return;
      stage.classList.toggle("pure-fullscreen", !!on);
      document.body.classList.toggle("v3d-pure-fs", !!on);
      if (hud) hud.style.display = on ? "flex" : "none";
      if (btn) btn.textContent = on ? "✕ 전체화면 닫기" : "⛶ 입체 전체화면";
      document.body.style.overflow = on ? "hidden" : "";
      // 모바일(<=820px)에서는 전체화면 진입 시 메뉴 자동 최소화 → 3D 화면 92%+ 탁 트이게!
      if (on) setFsHudCollapsed(window.innerWidth <= 820);
      setTimeout(() => window.Trivien3DViewer?.resize(), 60);
    }

    $("#v3dFsHudToggleBtn")?.addEventListener("click", () => setFsHudCollapsed(!v3dFsHudCollapsed));

    // 🎬 30초 시네마틱 자동 홈투어 버튼 (툴바 · 전체화면 · 하단 중지 버튼)
    const toggle3DHomeTour = () => {
      if (!window.Trivien3DViewer) return;
      if (window.Trivien3DViewer.isTourActive?.()) {
        window.Trivien3DViewer.stopTour(true);
        showToast("⏹ 자동 홈투어를 종료했습니다.");
      } else {
        // 모바일 전체화면이라면 메뉴 자동 접어서 영화처럼 감상!
        if ($("#v3dStageWrap")?.classList.contains("pure-fullscreen")) setFsHudCollapsed(true);
        window.Trivien3DViewer.startTour(30);
        showToast("🎬 30초 자동 홈투어 시작! (현관 → 복도 → 거실 → 주방 → 욕실 → 각 방)");
      }
    };
    $("#v3dTourBtn")?.addEventListener("click", toggle3DHomeTour);
    $("#v3dFsTourBtn")?.addEventListener("click", toggle3DHomeTour);
    $("#v3dTourStopBtn")?.addEventListener("click", () => window.Trivien3DViewer?.stopTour(true));

    $("#v3dFullscreenBtn")?.addEventListener("click", () => {
      const isOn = $("#v3dStageWrap")?.classList.contains("pure-fullscreen");
      setPure3DFullscreen(!isOn);
    });
    $("#v3dStageExpandBtn")?.addEventListener("click", () => setPure3DFullscreen(true));
    $("#v3dPureFsCloseBtn")?.addEventListener("click", () => setPure3DFullscreen(false));

    // Pure Fullscreen Mini HUD controls
    $("#v3dFsModeBar")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-fs-mode]");
      if (btn) set3DStudioMode(btn.dataset.fsMode);
    });
    $("#v3dFsCollisionBtn")?.addEventListener("click", () => $("#v3dCollisionBtn")?.click());
    $("#v3dFsDoorsBtn")?.addEventListener("click", () => $("#v3dDoorsBtn")?.click());
    $("#v3dFsFlowBtn")?.addEventListener("click", () => $("#v3dFlowBtn")?.click());
    $("#v3dFsOrthoBtn")?.addEventListener("click", () => {
      $("#v3dOrthoBtn")?.click();
      $("#v3dFsOrthoBtn")?.classList.toggle("active", $("#v3dOrthoBtn")?.classList.contains("active"));
    });
    $("#v3dFsNightBtn")?.addEventListener("click", () => {
      const isNight = window.Trivien3DViewer?.getOptions()?.lighting === "night";
      const target = isNight ? "day" : "night";
      $(`#v3dLightSeg [data-light="${target}"]`)?.click();
      $("#v3dFsNightBtn")?.classList.toggle("active", target === "night");
    });
    $("#v3dFsListBtn")?.addEventListener("click", () => {
      $("#v3dListToggleBtn")?.click();
      $("#v3dFsListBtn")?.classList.toggle("active", v3dShowObjList);
    });
    $("#v3dFsUndoBtn")?.addEventListener("click", () => $("#v3dUndoBtn")?.click());
    $("#v3dFsSaveBtn")?.addEventListener("click", () => $("#v3dSaveSnapBtn")?.click());
    $("#v3dFsCapBtn")?.addEventListener("click", () => $("#v3dCaptureBtn")?.click());
    $("#v3dFsWalkSub")?.addEventListener("click", (e) => {
      const eyeBtn = e.target.closest("[data-fs-eye]");
      if (eyeBtn) {
        window.Trivien3DViewer?.setFPEyeHeight(Number(eyeBtn.dataset.fsEye));
        return;
      }
      const spotBtn = e.target.closest("[data-fs-spot]");
      if (spotBtn) window.Trivien3DViewer?.teleportFP(spotBtn.dataset.fsSpot);
    });

    $("#v3dClearMeasureBtn")?.addEventListener("click", () => {
      window.Trivien3DViewer?.clearMeasure();
    });

    // Snap grid selector (1cm / 5cm / 10cm / 자유)
    $("#v3dSnapSeg")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-snap]");
      if (!btn) return;
      $$("#v3dSnapSeg .v3d-seg-btn").forEach((b) => b.classList.toggle("active", b === btn));
      const snapStep = Number(btn.dataset.snap);
      window.Trivien3DViewer?.setOptions({ snapStep });
      if (v3dSelectedItem) render3DInspector(v3dSelectedItem);
    });

    // ☀️ 창원 트리비앙 221동 304호(3층) 실시간 태양 채광 · 바깥전망 컨트롤
    let v3dSunTimer = null;
    function stopSunPlay() {
      if (v3dSunTimer) {
        clearInterval(v3dSunTimer);
        v3dSunTimer = null;
      }
      const btn = $("#v3dSunPlayBtn");
      const fsBtn = $("#v3dFsSunPlayBtn");
      if (btn) btn.textContent = "▶ 하루 채광 재생";
      if (fsBtn) {
        fsBtn.classList.remove("active");
        fsBtn.textContent = "▶ 재생";
      }
    }

    $("#v3dSunPanelBtn")?.addEventListener("click", () => {
      const bar = $("#v3dSunBar");
      const btn = $("#v3dSunPanelBtn");
      if (!bar || !btn) return;
      const show = bar.style.display === "none";
      bar.style.display = show ? "flex" : "none";
      btn.classList.toggle("active", show);
    });

    $("#v3dSeasonSeg")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-season]");
      if (!btn || !window.Trivien3DViewer) return;
      $$("#v3dSeasonSeg .v3d-seg-btn").forEach((b) => b.classList.toggle("active", b === btn));
      window.Trivien3DViewer.setOptions({ sunSeason: btn.dataset.season });
    });

    $("#v3dBearingSelect")?.addEventListener("change", (e) => {
      const deg = Number(e.target.value) || 215;
      window.Trivien3DViewer?.setOptions({ livingBearing: deg });
      showToast(`🧭 221동 거실 기준 방향을 ${e.target.selectedOptions[0]?.textContent || deg + "°"}로 맞췄습니다.`);
    });

    $("#v3dSunSlider")?.addEventListener("input", (e) => {
      stopSunPlay();
      window.Trivien3DViewer?.setOptions({ sunHour: Number(e.target.value) });
    });

    $("#v3dSunTimelineBar")?.addEventListener("click", (e) => {
      const slot = e.target.closest("[data-sun-hour]");
      if (!slot || !window.Trivien3DViewer) return;
      stopSunPlay();
      window.Trivien3DViewer.setOptions({ sunHour: Number(slot.dataset.sunHour) });
    });

    $("#v3dFsSunSlider")?.addEventListener("input", (e) => {
      stopSunPlay();
      window.Trivien3DViewer?.setOptions({ sunHour: Number(e.target.value) });
    });

    $("#v3dFsSeasonBtn")?.addEventListener("click", () => {
      const order = ["spring", "summer", "winter"];
      const activeBtn = $("#v3dSeasonSeg .v3d-seg-btn.active");
      const cur = activeBtn?.dataset.season || "spring";
      const next = order[(order.indexOf(cur) + 1) % order.length];
      const targetBtn = $(`#v3dSeasonSeg [data-season="${next}"]`);
      if (targetBtn) targetBtn.click();
      else window.Trivien3DViewer?.setOptions({ sunSeason: next });
    });

    $("#v3dSunPlayBtn")?.addEventListener("click", () => {
      if (!window.Trivien3DViewer) return;
      if (v3dSunTimer) {
        stopSunPlay();
        return;
      }
      const btn = $("#v3dSunPlayBtn");
      const fsBtn = $("#v3dFsSunPlayBtn");
      if (btn) btn.textContent = "⏸ 일시정지";
      if (fsBtn) {
        fsBtn.classList.add("active");
        fsBtn.textContent = "⏸ 정지";
      }
      let curH = Number($("#v3dSunSlider")?.value || 6.5);
      if (curH >= 20.5) curH = 6.25;
      v3dSunTimer = setInterval(() => {
        curH += 0.15;
        if (curH > 20.5) curH = 6.25;
        window.Trivien3DViewer?.setOptions({ sunHour: Number(curH.toFixed(2)) });
      }, 95);
    });
    $("#v3dFsSunPlayBtn")?.addEventListener("click", () => $("#v3dSunPlayBtn")?.click());

    $("#v3dExteriorBtn")?.addEventListener("click", () => {
      if (!window.Trivien3DViewer) return;
      const btn = $("#v3dExteriorBtn");
      const next = !btn.classList.contains("active");
      btn.classList.toggle("active", next);
      $("#v3dFsExteriorBtn")?.classList.toggle("active", next);
      window.Trivien3DViewer.setOptions({ showExterior: next });
      showToast(
        next
          ? "🌳 트리비앙 221동 3층 바깥전망 ON (단지 조경수 · 인접동 · 창원 산 능선)"
          : "바깥전망 OFF (깔끔한 CAD 스튜디오 배경)"
      );
    });
    $("#v3dFsExteriorBtn")?.addEventListener("click", () => $("#v3dExteriorBtn")?.click());

    // 🎨 레퍼런스 기반 실사 PBR 질감 (웜스톤 월패널·600각 타일·오크 강마루·우드결·패브릭) ON/OFF
    $("#v3dTextureBtn")?.addEventListener("click", () => {
      if (!window.Trivien3DViewer) return;
      const btn = $("#v3dTextureBtn");
      const next = !btn.classList.contains("active");
      btn.classList.toggle("active", next);
      $("#v3dFsTextureBtn")?.classList.toggle("active", next);
      window.Trivien3DViewer.setOptions({ texturesOn: next });
      showToast(
        next
          ? "🎨 실사 마감재 질감 ON (웜스톤 월패널 · 600각 타일 · 오크 마루 · 우드결 · 패브릭)"
          : "📐 깔끔한 단색 CAD 모드로 전환했습니다."
      );
    });
    $("#v3dFsTextureBtn")?.addEventListener("click", () => $("#v3dTextureBtn")?.click());

    // 🪵 3가지 인테리어 스타일 실시간 전환 (기본 웜스톤 ↔ 밤부 우드&화이트 ↔ 모던 럭셔리) + 2초 대형 페이드 배너!
    let v3dStyleBannerTimer = null;
    let v3dCurrentTheme = "default";
    const STYLE_THEME_META = {
      default: {
        shortBtn: "🪨 기본",
        title: "🪨 기본 · 웜스톤 & 오크",
        sub: "웜 스톤 세로 음각 월패널 · 600각 스톤 · 그레이 전실 · 오크 마루",
        barHtml: ""
      },
      bamboo: {
        shortBtn: "🪵 밤부",
        title: "🪵 밤부 · 우드 & 화이트",
        sub: "디아망 크림화이트 · 마뷸러스엘 900각 젠틀판타지 · 한솔 메종라이트오크 · 포그그레이",
        barTitle: "🪵 밤부하우스 우드&화이트 자재 조합 적용 중",
        barHtml: [
          ["#F4F0E8", "도배: 디아망 내추럴 회벽 크림화이트"],
          ["#DDD5C9", "바닥: 마뷸러스 엘 900각 젠틀판타지"],
          ["#C2AC90", "주방·중문·가벽: 한솔 메종라이트오크"],
          ["#CEB492", "침실우드: 한솔 조슈아라이트"],
          ["#EFECE6", "방문·몰딩: 영림 PS170"],
          ["#E1DDD6", "붙박이·수납: 한솔 포그그레이"],
          ["#E6E0D5", "현관·홈바: 벨라세라믹 아이보리"],
          ["#E6DED2", "식탁·벤치: 트래버틴 스톤"]
        ]
          .map(([c, t]) => `<span class="v3d-swatch-chip"><i style="background:${c};"></i>${t}</span>`)
          .join("")
      },
      luxury: {
        shortBtn: "🖤 럭셔리",
        title: "🖤 모던 럭셔리 · 월넛 & 브라스",
        sub: "아메리칸 딥 월넛 · 칼라카타 & 네로 마퀴나 대리석 · 브러시드 브라스(황동)",
        barTitle: "🖤 모던 럭셔리 자재 조합 적용 중",
        barHtml: [
          ["#4D3626", "주방·가벽·중문: 아메리칸 딥 월넛"],
          ["#ECE9E3", "바닥·욕실: 칼라카타 화이트 골드 마블"],
          ["#2B2928", "아트월·식탁·현관: 네로 마퀴나 다크 마블"],
          ["#CBA65B", "수전·식탁다리·포인트: 브러시드 브라스(황동)"],
          ["#4A4642", "소파: 딥 차콜 벨벳 부클레"],
          ["#5A5550", "수납장: 웜 스모크 매트 도장"]
        ]
          .map(([c, t]) => `<span class="v3d-swatch-chip"><i style="background:${c};"></i>${t}</span>`)
          .join("")
      }
    };

    const showStyleFadeBanner = (theme) => {
      const meta = STYLE_THEME_META[theme] || STYLE_THEME_META.default;
      const banner = $("#v3dStyleBanner");
      const tEl = $("#v3dStyleBannerTitle");
      const sEl = $("#v3dStyleBannerSub");
      if (!banner) return;
      if (tEl) tEl.textContent = meta.title;
      if (sEl) sEl.textContent = meta.sub;
      banner.classList.remove("show");
      void banner.offsetWidth;
      banner.classList.add("show");
      if (v3dStyleBannerTimer) clearTimeout(v3dStyleBannerTimer);
      v3dStyleBannerTimer = setTimeout(() => banner.classList.remove("show"), 2000);
    };

    const applyV3dMaterialTheme = (theme) => {
      if (!window.Trivien3DViewer) return;
      v3dCurrentTheme = theme;
      const meta = STYLE_THEME_META[theme] || STYLE_THEME_META.default;
      $$("#v3dThemeSeg .v3d-seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.theme === theme));
      const fsBtn = $("#v3dFsThemeBtn");
      if (fsBtn) {
        fsBtn.classList.toggle("active", theme !== "default");
        fsBtn.textContent = meta.shortBtn;
      }
      const themeBar = $("#v3dThemeBar");
      if (themeBar) {
        if (meta.barHtml) {
          const bt = $("#v3dThemeBarTitle");
          const bs = $("#v3dThemeBarSwatches");
          if (bt) bt.textContent = meta.barTitle;
          if (bs) bs.innerHTML = meta.barHtml;
          themeBar.style.display = "flex";
        } else {
          themeBar.style.display = "none";
        }
      }
      if (theme !== "default" && !$("#v3dTextureBtn")?.classList.contains("active")) {
        $("#v3dTextureBtn")?.classList.add("active");
        $("#v3dFsTextureBtn")?.classList.add("active");
        window.Trivien3DViewer.setOptions({ texturesOn: true, materialTheme: theme });
      } else {
        window.Trivien3DViewer.setOptions({ materialTheme: theme });
      }
      showStyleFadeBanner(theme);
    };
    $("#v3dThemeSeg")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-theme]");
      if (!btn) return;
      applyV3dMaterialTheme(btn.dataset.theme);
    });
    $("#v3dFsThemeBtn")?.addEventListener("click", () => {
      const order = ["default", "bamboo", "luxury"];
      const next = order[(order.indexOf(v3dCurrentTheme) + 1) % order.length];
      applyV3dMaterialTheme(next);
    });

    // ☀️ 채광·시간대 조명 시뮬레이션
    $("#v3dLightSeg")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-light]");
      if (!btn) return;
      $$("#v3dLightSeg .v3d-seg-btn").forEach((b) => b.classList.toggle("active", b === btn));
      window.Trivien3DViewer?.setOptions({ lighting: btn.dataset.light });
    });

    // 🛡️ 스마트 벽·가구 충돌방지 토글 (벽 앞 멈춤 / 반 이상 밀면 옆방 이동)
    $("#v3dCollisionBtn")?.addEventListener("click", () => {
      if (!window.Trivien3DViewer) return;
      const btn = $("#v3dCollisionBtn");
      const next = !btn.classList.contains("active");
      btn.classList.toggle("active", next);
      $("#v3dFsCollisionBtn")?.classList.toggle("active", next);
      window.Trivien3DViewer.setOptions({ collisionOn: next });
      showToast(
        next
          ? "🛡️ 충돌방지 ON: 벽·가구 앞에서 딱 멈추고, 벽을 반 이상 밀면 옆방으로 넘어갑니다."
          : "충돌방지 OFF: 자유롭게 벽·가구를 겹쳐 배치할 수 있습니다."
      );
    });

    // 🗄️ 붙박이장·신발장·냉장고·워시콤보 가구 문 전체 열기/닫기 (개별 가구는 사람시점에서 E/클릭으로 바로 개폐!)
    $("#v3dFurnDoorsBtn")?.addEventListener("click", () => {
      if (!window.Trivien3DViewer) return;
      const opened = window.Trivien3DViewer.toggleAllFurnitureDoors();
      const b1 = $("#v3dFurnDoorsBtn");
      const b2 = $("#v3dFsFurnDoorsBtn");
      if (b1) {
        b1.classList.toggle("active", opened);
        b1.textContent = opened ? "🗄️ 가구문 전체열림" : "🗄️ 가구문 전체열기";
      }
      if (b2) {
        b2.classList.toggle("active", opened);
        b2.textContent = opened ? "🗄️가구열림" : "🗄️가구문";
      }
      showToast(
        opened
          ? "🗄️ 붙박이장·신발장·냉장고·워시콤보 문을 모두 열었습니다! (사람시점에서 E/클릭으로 개별 개폐 가능)"
          : "🗄️ 모든 가구 문을 닫았습니다."
      );
    });
    $("#v3dFsFurnDoorsBtn")?.addEventListener("click", () => $("#v3dFurnDoorsBtn")?.click());

    // 🚪 전체 문 열기/닫기 (개별 문은 조감도·사람시점에서 직접 클릭해도 여닫힘!)
    $("#v3dDoorsBtn")?.addEventListener("click", () => {
      if (!window.Trivien3DViewer) return;
      const isOpen = window.Trivien3DViewer.toggleAllDoors();
      const btn = $("#v3dDoorsBtn");
      const fsBtn = $("#v3dFsDoorsBtn");
      if (btn) {
        btn.classList.toggle("active", isOpen);
        btn.textContent = isOpen ? "🚪 문 열림" : "🚪 문 닫힘";
      }
      if (fsBtn) {
        fsBtn.classList.toggle("active", isOpen);
        fsBtn.textContent = isOpen ? "🚪 문열림" : "🚪 문닫힘";
      }
      showToast(isOpen ? "🚪 전체 방문·중문을 열었습니다. (개별 문 클릭으로도 여닫기 가능)" : "🚪 전체 방문·중문을 닫았습니다.");
    });

    // 🧭 문 회전반경 간섭 & 생활 동선 체크 토글
    $("#v3dFlowBtn")?.addEventListener("click", () => {
      if (!window.Trivien3DViewer) return;
      const btn = $("#v3dFlowBtn");
      const next = !btn.classList.contains("active");
      btn.classList.toggle("active", next);
      $("#v3dFsFlowBtn")?.classList.toggle("active", next);
      window.Trivien3DViewer.setOptions({ showFlowCheck: next });
      showToast(
        next
          ? "🧭 동선체크 ON: 초록/빨강 부채꼴로 문 간섭을, 파란선으로 주요 생활동선을 확인하세요!"
          : "동선체크 오버레이를 껐습니다."
      );
    });

    // 📐 2D CAD 직교 투영 모드 토글 (왜곡 없는 평면 설계 뷰)
    $("#v3dOrthoBtn")?.addEventListener("click", () => {
      if (!window.Trivien3DViewer) return;
      const btn = $("#v3dOrthoBtn");
      const next = !btn.classList.contains("active");
      btn.classList.toggle("active", next);
      if (next && v3dWalkMode) set3DStudioMode("view");
      window.Trivien3DViewer.setOptions({ ortho2D: next });
      showToast(next ? "📐 2D 직교 설계도 모드: 왜곡 없이 평면 정렬하기 좋습니다." : "🧊 3D 투시 모드로 복귀했습니다.");
    });

    // 🧱 내력벽·거실 기둥 강조 토글
    $("#v3dStructBtn")?.addEventListener("click", () => {
      const btn = $("#v3dStructBtn");
      const next = !btn.classList.contains("active");
      btn.classList.toggle("active", next);
      window.Trivien3DViewer?.setOptions({ showStructural: next });
      showToast(next ? "🧱 내력벽·기둥 강조 표시 ON" : "내력벽·기둥 강조 표시 OFF");
    });

    // 2D Blueprint floor underlay cycle (0 -> 55% -> 92% -> 0)
    $("#v3dBlueprintBtn")?.addEventListener("click", () => {
      if (!window.Trivien3DViewer) return;
      const btn = $("#v3dBlueprintBtn");
      const cur = window.Trivien3DViewer.getOptions().blueprintOpacity || 0;
      const next = cur < 0.1 ? 0.55 : cur < 0.8 ? 0.92 : 0;
      window.Trivien3DViewer.setOptions({ blueprintOpacity: next });
      btn.classList.toggle("active", next > 0);
      btn.textContent = next === 0 ? "🗺️ 2D도면" : `🗺️ 도면 ${Math.round(next * 100)}%`;
    });

    // Object Layer List toggle & interactions
    $("#v3dListToggleBtn")?.addEventListener("click", () => {
      v3dShowObjList = !v3dShowObjList;
      $("#v3dListToggleBtn").classList.toggle("active", v3dShowObjList);
      render3DObjectList();
    });

    $("#v3dObjectListPanel")?.addEventListener("click", (e) => {
      if (e.target.closest("#v3dCloseObjListBtn")) {
        v3dShowObjList = false;
        $("#v3dListToggleBtn")?.classList.remove("active");
        render3DObjectList();
        return;
      }
      const selEl = e.target.closest("[data-obj-select]");
      if (selEl && window.Trivien3DViewer) {
        if (!v3dEditMode) set3DStudioMode("edit");
        window.Trivien3DViewer.selectItem(selEl.dataset.objSelect);
        return;
      }
      const structBtn = e.target.closest("[data-obj-struct]");
      if (structBtn && window.Trivien3DViewer) {
        const draft = getActive3DDraft();
        const it = draft?.items.find((x) => x.id === structBtn.dataset.objStruct);
        if (it) {
          const nextSt = !it.structural;
          window.Trivien3DViewer.updateItemById(it.id, { structural: nextSt, locked: nextSt ? true : false }, true);
          showToast(nextSt ? `🏛️ '${it.label}'을(를) 내력벽·기둥으로 고정했습니다.` : `🔓 '${it.label}' 내력벽·기둥 고정을 해제했습니다.`);
        }
        return;
      }
      const hideBtn = e.target.closest("[data-obj-hide]");
      if (hideBtn && window.Trivien3DViewer) {
        const draft = getActive3DDraft();
        const it = draft?.items.find((x) => x.id === hideBtn.dataset.objHide);
        if (it) window.Trivien3DViewer.updateItemById(it.id, { hidden: !it.hidden }, true);
        return;
      }
      const lockBtn = e.target.closest("[data-obj-lock]");
      if (lockBtn && window.Trivien3DViewer) {
        const draft = getActive3DDraft();
        const it = draft?.items.find((x) => x.id === lockBtn.dataset.objLock);
        if (it) {
          if (it.structural) return showToast("🏛️ 내력벽·기둥으로 고정된 요소입니다. 먼저 🏛️ 버튼을 눌러 해제하세요.");
          window.Trivien3DViewer.updateItemById(it.id, { locked: !it.locked }, true);
        }
        return;
      }
      const delBtn = e.target.closest("[data-obj-del]");
      if (delBtn && window.Trivien3DViewer) {
        const ok = window.Trivien3DViewer.deleteItemById(delBtn.dataset.objDel);
        showToast(ok ? "🗑️ 요소를 삭제했습니다." : "🔒 내력벽·기둥 또는 잠긴 요소는 삭제할 수 없습니다.");
      }
    });

    // Palette category tabs (🧱 벽·문 / 🚪 수납·주방 / 🛋️ 가구·펫존)
    $("#v3dPalCatSeg")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-cat]");
      if (!btn) return;
      const cat = btn.dataset.cat;
      $$("#v3dPalCatSeg .v3d-seg-btn").forEach((b) => b.classList.toggle("active", b === btn));
      $$("#v3dAddPaletteBtns .v3d-add-btn").forEach((b) => {
        b.style.display = b.dataset.cat === cat ? "" : "none";
      });
      const bedPicker = $("#v3dBedAddPicker");
      if (bedPicker && cat !== "furniture") bedPicker.style.display = "none";
    });

    // Draft switching
    $("#v3dDraftChips")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-draft-id]");
      if (!btn) return;
      const l3 = ensureLayout3DState();
      if (!l3) return;
      l3.activeDraftId = btn.dataset.draftId;
      render3DInspector(null);
      syncActiveDraftToViewer(false);
      saveState(true);
    });

    // + 새 가안
    $("#v3dAddDraftBtn")?.addEventListener("click", () => {
      const l3 = ensureLayout3DState();
      if (!l3 || !window.Trivien3DViewer) return;
      const nextNum = l3.drafts.length + 1;
      openFormModal(
        "📐 새 3D 배치 가안 만들기",
        `
        <div class="field-row">
          <label class="field-label">가안 이름</label>
          <input id="ndName" class="input" value="가안 ${nextNum}" placeholder="예: 가안 3 (아일랜드 주방)" />
        </div>
        <div class="field-row">
          <label class="field-label">시작 구성 선택</label>
          <select id="ndBase" class="select">
            <option value="clone">현재 가안 그대로 복사해서 시작</option>
            <option value="B">★ 메인 · 기둥사이 TV 반매립 (주방 확장)</option>
            <option value="C">C안 · 기둥사이 TV 반매립 (주방 베란다 유지 · RF85)</option>
            <option value="A">비교안 · 안방벽 TV (주방 확장)</option>
            <option value="empty">빈 집 (고정 벽체만 두고 직접 배치)</option>
          </select>
        </div>
        <button id="ndCreate" class="btn btn-primary" style="width:100%;margin-top:6px;" type="button">가안 생성</button>
      `,
        (box) => {
          box.querySelector("#ndCreate").addEventListener("click", () => {
            const name = box.querySelector("#ndName").value.trim() || `가안 ${nextNum}`;
            const base = box.querySelector("#ndBase").value;
            const cur = getActive3DDraft();
            let items = [];
            let baseTemplate = "A";
            let baseDoor = "sliding";
            if (base === "clone" && cur) {
              items = deepClone(cur.items);
              baseTemplate = cur.baseTemplate || "A";
              baseDoor = cur.baseDoor || "sliding";
            } else if (base === "A") {
              items = window.Trivien3DViewer.createDefaultItems("A", "sliding");
            } else if (base === "B") {
              items = window.Trivien3DViewer.createDefaultItems("B", "sliding");
              baseTemplate = "B";
              baseDoor = "sliding";
            } else if (base === "C") {
              items = window.Trivien3DViewer.createDefaultItems("C", "sliding");
              baseTemplate = "C";
              baseDoor = "sliding";
            }
            const now = new Date().toISOString();
            const newDraft = {
              id: uid("draft"),
              name,
              baseTemplate,
              baseDoor,
              items: deepClone(items),
              savedSnapshot: deepClone(items),
              savedAt: now,
              updatedAt: now
            };
            l3.drafts.push(newDraft);
            l3.activeDraftId = newDraft.id;
            render3DInspector(null);
            syncActiveDraftToViewer(false);
            saveState(true);
            closeFormModal();
            showToast(`📐 '${name}' 가안이 생성되었습니다!`);
          });
        }
      );
    });

    // ✏️ 이름 수정
    $("#v3dRenameDraftBtn")?.addEventListener("click", () => {
      const draft = getActive3DDraft();
      if (!draft) return;
      openFormModal(
        "✏️ 가안 이름 수정",
        `
        <div class="field-row">
          <label class="field-label">새 가안 이름</label>
          <input id="rnDraftName" class="input" value="${esc(draft.name)}" />
        </div>
        <button id="rnDraftSave" class="btn btn-primary" style="width:100%;margin-top:6px;" type="button">이름 저장</button>
      `,
        (box) => {
          const inp = box.querySelector("#rnDraftName");
          setTimeout(() => inp.focus(), 50);
          const commit = () => {
            const val = inp.value.trim();
            if (!val) return showToast("이름을 입력해 주세요.");
            draft.name = val;
            draft.updatedAt = new Date().toISOString();
            render3DDraftsUI();
            saveState(true);
            closeFormModal();
            showToast(`✏️ 이름이 '${val}'(으)로 변경되었습니다.`);
          };
          box.querySelector("#rnDraftSave").addEventListener("click", commit);
          inp.addEventListener("keydown", (ev) => {
            if (ev.key === "Enter") commit();
          });
        }
      );
    });

    // 📋 현재 가안 복제
    $("#v3dDupDraftBtn")?.addEventListener("click", () => {
      const l3 = ensureLayout3DState();
      const cur = getActive3DDraft();
      if (!l3 || !cur) return;
      const now = new Date().toISOString();
      const copy = {
        ...deepClone(cur),
        id: uid("draft"),
        name: `${cur.name} (복사)`,
        savedSnapshot: deepClone(cur.items),
        savedAt: now,
        updatedAt: now
      };
      l3.drafts.push(copy);
      l3.activeDraftId = copy.id;
      syncActiveDraftToViewer(false);
      saveState(true);
      showToast(`📋 '${copy.name}' 가안으로 복제했습니다.`);
    });

    // 💾 시점 저장 (복구용 스냅샷 저장)
    $("#v3dSaveSnapBtn")?.addEventListener("click", () => {
      const draft = getActive3DDraft();
      if (!draft) return;
      draft.savedSnapshot = deepClone(draft.items);
      draft.savedAt = new Date().toISOString();
      draft.updatedAt = draft.savedAt;
      render3DDraftsUI();
      saveState(true);
      showToast(`💾 '${draft.name}' 현재 배치를 복구 시점으로 저장했습니다!`);
    });

    // ⏪ 마지막 저장 시점으로 복구
    $("#v3dRestoreSnapBtn")?.addEventListener("click", () => {
      const draft = getActive3DDraft();
      if (!draft || !Array.isArray(draft.savedSnapshot)) return showToast("저장된 복구 시점이 없습니다.");
      if (!confirm(`'${draft.name}'을(를) 마지막 저장 시점(${formatShortTime(draft.savedAt)})으로 복구할까요?`)) return;
      push3DUndo(draft.id, draft.items);
      draft.items = deepClone(draft.savedSnapshot);
      draft.updatedAt = new Date().toISOString();
      render3DInspector(null);
      syncActiveDraftToViewer(false);
      saveState(true);
      showToast("⏪ 마지막 저장 시점으로 복구했습니다.");
    });

    // ↩️ 되돌리기 (Undo)
    $("#v3dUndoBtn")?.addEventListener("click", () => {
      const draft = getActive3DDraft();
      if (!draft) return;
      const stack = v3dUndoMap[draft.id] || [];
      if (stack.length === 0) return showToast("더 이상 되돌릴 내역이 없습니다.");
      v3dRedoMap[draft.id] = v3dRedoMap[draft.id] || [];
      v3dRedoMap[draft.id].push(deepClone(draft.items));
      draft.items = stack.pop();
      draft.updatedAt = new Date().toISOString();
      render3DInspector(null);
      syncActiveDraftToViewer(false);
      saveState(true);
      showToast("↩️ 이전 단계로 되돌렸습니다.");
    });

    // ↪️ 다시실행 (Redo)
    $("#v3dRedoBtn")?.addEventListener("click", () => {
      const draft = getActive3DDraft();
      if (!draft) return;
      const rstack = v3dRedoMap[draft.id] || [];
      if (rstack.length === 0) return showToast("다시 실행할 내역이 없습니다.");
      push3DUndo(draft.id, draft.items, false);
      draft.items = rstack.pop();
      draft.updatedAt = new Date().toISOString();
      render3DInspector(null);
      syncActiveDraftToViewer(false);
      saveState(true);
      showToast("↪️ 다시 실행했습니다.");
    });

    // 📷 현재 3D 시점 고화질 PNG 캡처 저장 (실장님·부부 카톡 공유용)
    $("#v3dCaptureBtn")?.addEventListener("click", () => {
      if (!window.Trivien3DViewer) return;
      const dataUrl = window.Trivien3DViewer.captureSnapshotDataUrl();
      if (!dataUrl) return showToast("캡처할 3D 화면이 준비되지 않았습니다.");
      const draft = getActive3DDraft();
      const safeName = (draft?.name || "가안").replace(/[^\w가-힣-]+/g, "_");
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `트리비앙304_${safeName}_${new Date().toISOString().slice(0, 10)}.png`;
      a.click();
      showToast("📷 현재 3D 화면을 PNG 이미지로 저장했습니다!");
    });

    // ⚖️ 저장된 가안 전체 스펙 한눈에 비교
    $("#v3dCompareDraftBtn")?.addEventListener("click", () => {
      const l3 = ensureLayout3DState();
      if (!l3) return;
      const keyLabels = [
        ["TV", (it) => it.kind === "tv"],
        ["소파", (it) => it.kind === "sofa"],
        ["식탁·아일랜드", (it) => it.kind === "dining_round" || it.kind === "dining_rect" || it.kind === "island"],
        ["중문", (it) => it.kind === "door_sliding" || it.kind === "door_swing"],
        ["가벽·파티션", (it) => it.kind === "wall"]
      ];
      const fmtList = (items, pred) => {
        const found = (items || []).filter((x) => !x.hidden && pred(x));
        if (!found.length) return `<span style="color:var(--text-muted);">없음</span>`;
        return found
          .map((f) => `${esc(f.label)} <small>(${Math.round(f.w * 100)}×${Math.round(f.d * 100)}cm)</small>`)
          .join("<br/>");
      };
      const rows = l3.drafts
        .map(
          (d) => `
          <tr>
            <td><strong>${esc(d.name)}</strong><br/><small style="color:var(--text-muted);">총 ${(d.items || []).length}개 요소</small></td>
            ${keyLabels.map(([, pred]) => `<td>${fmtList(d.items, pred)}</td>`).join("")}
          </tr>`
        )
        .join("");

      openFormModal(
        "⚖️ 저장된 3D 가안 치수·구성 비교",
        `
        <div style="overflow-x:auto;">
          <table class="v3d-cmp-table">
            <thead>
              <tr>
                <th>가안</th>
                ${keyLabels.map(([title]) => `<th>${title}</th>`).join("")}
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
        <p style="font-size:11.5px;color:var(--text-muted);margin:10px 0 0;">각 가안의 주요 가구·가벽 치수를 비교하고, 원하는 가안을 열어 📷 캡처저장으로 실장님께 바로 공유해 보세요.</p>
      `
      );
    });

    // 🏠 304호 초기 기본 배치 언제든 불러오기 (현재 가안 덮어쓰기 또는 새 가안으로 불러오기)
    $("#v3dResetDraftBtn")?.addEventListener("click", () => {
      const l3 = ensureLayout3DState();
      const draft = getActive3DDraft();
      if (!l3 || !draft || !window.Trivien3DViewer) return;

      openFormModal(
        "🏠 304호 초기 기본 배치 불러오기",
        `
        <p style="font-size:13px;color:var(--text-muted);margin:0 0 12px;line-height:1.5;">
          처음 세팅해 둔 304호 원본 배치는 언제든 깨끗하게 다시 불러올 수 있습니다.
          (덮어쓰기를 눌러도 <strong>↩️ 되돌리기</strong>로 직전 작업으로 돌아갈 수 있어요!)
        </p>
        <div class="field-row">
          <label class="field-label">1) 불러올 초기 304호 기준안</label>
          <select id="rsPresetType" class="select">
            <option value="B" ${(draft.baseTemplate || "B") === "B" ? "selected" : ""}>★ 메인 · 북측 양기둥 사이 TV 반매립 (주방 확장)</option>
            <option value="C" ${draft.baseTemplate === "C" ? "selected" : ""}>C안 · 양기둥 사이 TV 반매립 (주방 베란다 유지 · RF85)</option>
            <option value="A" ${draft.baseTemplate === "A" ? "selected" : ""}>비교안 · 안방벽 TV 반매립 (주방 확장)</option>
          </select>
        </div>
        <div style="display:flex;flex-direction:column;gap:8px;margin-top:10px;">
          <button id="rsOverwriteBtn" class="btn btn-primary" type="button">🔄 현재 가안 [${esc(draft.name)}]을(를) 초기 배치로 복구</button>
          <button id="rsNewDraftBtn" class="btn btn-accent" type="button">➕ 현재 작업은 유지하고, 초기 배치를 '새 가안'으로 불러오기</button>
        </div>
      `,
        (box) => {
          const getPresetItems = () => {
            const type = box.querySelector("#rsPresetType").value;
            const door = "sliding";
            return { type, door, items: window.Trivien3DViewer.createDefaultItems(type, door) };
          };

          box.querySelector("#rsOverwriteBtn").addEventListener("click", () => {
            const { type, door, items } = getPresetItems();
            push3DUndo(draft.id, draft.items);
            draft.baseTemplate = type;
            draft.baseDoor = door;
            draft.items = deepClone(items);
            draft.updatedAt = new Date().toISOString();
            render3DInspector(null);
            syncActiveDraftToViewer(false);
            saveState(true);
            closeFormModal();
            showToast(`🏠 [${draft.name}]을(를) 304호 초기 ${type}안으로 깨끗하게 복구했습니다!`);
          });

          box.querySelector("#rsNewDraftBtn").addEventListener("click", () => {
            const { type, door, items } = getPresetItems();
            const now = new Date().toISOString();
            const label = type === "B" ? `초기 원본 B안 (기둥사이 TV)` : `초기 원본 A안 (안방벽 TV)`;
            const fresh = {
              id: uid("draft"),
              name: label,
              baseTemplate: type,
              baseDoor: door,
              items: deepClone(items),
              savedSnapshot: deepClone(items),
              savedAt: now,
              updatedAt: now
            };
            l3.drafts.push(fresh);
            l3.activeDraftId = fresh.id;
            render3DInspector(null);
            syncActiveDraftToViewer(false);
            saveState(true);
            closeFormModal();
            showToast(`➕ '${label}'을(를) 새 가안으로 불러왔습니다!`);
          });
        }
      );
    });

    // 🗑️ 가안 삭제
    $("#v3dDelDraftBtn")?.addEventListener("click", () => {
      const l3 = ensureLayout3DState();
      const draft = getActive3DDraft();
      if (!l3 || !draft) return;
      if (l3.drafts.length <= 1) return showToast("최소 1개의 가안은 남겨야 합니다.");
      if (!confirm(`'${draft.name}' 가안을 삭제할까요?`)) return;
      l3.drafts = l3.drafts.filter((d) => d.id !== draft.id);
      l3.activeDraftId = l3.drafts[0].id;
      render3DInspector(null);
      syncActiveDraftToViewer(false);
      saveState(true);
      showToast("🗑️ 가안을 삭제했습니다.");
    });

    // + 가벽·가구 추가 팔레트
    $("#v3dAddPaletteBtns")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-add-item]");
      if (!btn || !window.Trivien3DViewer) return;
      if (btn.dataset.addItem === "bed") {
        const picker = $("#v3dBedAddPicker");
        if (picker) {
          const opening = picker.style.display === "none";
          if (opening) renderBedAddPicker();
          picker.style.display = opening ? "block" : "none";
          return;
        }
      }
      if (!v3dEditMode) set3DStudioMode("edit");
      const added = window.Trivien3DViewer.addItem(btn.dataset.addItem);
      if (added) showToast(`➕ '${added.label}' 추가됨! 드래그하거나 아래 인스펙터에서 크기·색상을 조절하세요.`);
    });

    $("#v3dBedAddPicker")?.addEventListener("change", (e) => {
      if (e.target.id === "v3dBedAddFrameChk") {
        v3dBedWithFrame = !!e.target.checked;
        renderBedAddPicker();
        if (v3dSelectedItem?.kind === "bed") render3DInspector(v3dSelectedItem);
      }
    });

    $("#v3dBedAddPicker")?.addEventListener("click", (e) => {
      if (e.target.closest("#v3dBedAddCloseBtn")) {
        $("#v3dBedAddPicker").style.display = "none";
        return;
      }
      const bedBtn = e.target.closest("[data-add-bed]");
      if (!bedBtn || !window.Trivien3DViewer) return;
      const preset = BED_SIZE_PRESETS.find((p) => p.code === bedBtn.dataset.addBed);
      if (!preset) return;
      if (!v3dEditMode) set3DStudioMode("edit");
      const dims = getBedPresetDims(preset, v3dBedWithFrame);
      const added = window.Trivien3DViewer.addItem("bed", {
        label: formatBedLabel("", preset, v3dBedWithFrame),
        w: dims.w,
        d: dims.d
      });
      $("#v3dBedAddPicker").style.display = "none";
      if (added) showToast(`🛏️ '${added.label}' (${dims.wCm}×${dims.dCm}cm) 추가 완료!`);
    });

    // CAD Inspector live events (lock, hide, dup, del, nudge, rotate, dim steppers, bed presets, finish, color swatch)
    $("#v3dInspector")?.addEventListener("change", (e) => {
      if (e.target.id === "v3dInspBedFrameChk" && v3dSelectedItem?.kind === "bed") {
        v3dBedWithFrame = !!e.target.checked;
        const wCm = Math.round((v3dSelectedItem.w || 1.5) * 100);
        const dCm = Math.round((v3dSelectedItem.d || 2.0) * 100);
        const matched = findMatchedBedPreset(wCm, dCm);
        if (matched && !v3dSelectedItem.locked && !v3dSelectedItem.structural) {
          const dims = getBedPresetDims(matched, v3dBedWithFrame);
          window.Trivien3DViewer?.updateSelected(
            {
              w: dims.w,
              d: dims.d,
              label: formatBedLabel(v3dSelectedItem.label, matched, v3dBedWithFrame)
            },
            true
          );
          showToast(`🛏️ ${matched.name}(${matched.code}) ${v3dBedWithFrame ? "프레임 포함" : "매트리스 기준"} (${dims.wCm}×${dims.dCm}cm) 적용`);
        } else {
          render3DInspector(v3dSelectedItem);
        }
      }
    });

    $("#v3dInspector")?.addEventListener("click", (e) => {
      if (!window.Trivien3DViewer) return;
      const bedSizeBtn = e.target.closest("[data-bed-size]");
      if (bedSizeBtn && v3dSelectedItem && !v3dSelectedItem.locked && !v3dSelectedItem.structural) {
        const preset = BED_SIZE_PRESETS.find((p) => p.code === bedSizeBtn.dataset.bedSize);
        if (preset) {
          const dims = getBedPresetDims(preset, v3dBedWithFrame);
          window.Trivien3DViewer.updateSelected(
            {
              w: dims.w,
              d: dims.d,
              label: formatBedLabel(v3dSelectedItem.label, preset, v3dBedWithFrame)
            },
            true
          );
          showToast(`🛏️ ${preset.name}(${preset.code}) ${dims.wCm}×${dims.dCm}cm로 변경했습니다!`);
        }
        return;
      }
      if (e.target.closest("#v3dInspClose")) {
        window.Trivien3DViewer.selectItem(null);
        return;
      }
      if (e.target.closest("#v3dInspStruct") && v3dSelectedItem) {
        const nextSt = !v3dSelectedItem.structural;
        window.Trivien3DViewer.updateSelected({ structural: nextSt, locked: nextSt ? true : false }, true);
        showToast(nextSt ? `🏛️ '${v3dSelectedItem.label}' 내력벽·기둥 고정 완료! (이동·삭제 불가)` : `🔓 내력벽·기둥 고정을 해제했습니다.`);
        return;
      }
      if (e.target.closest("#v3dInspLock") && v3dSelectedItem) {
        if (v3dSelectedItem.structural) return;
        window.Trivien3DViewer.updateSelected({ locked: !v3dSelectedItem.locked }, true);
        return;
      }
      if (e.target.closest("#v3dInspHide") && v3dSelectedItem) {
        window.Trivien3DViewer.updateSelected({ hidden: !v3dSelectedItem.hidden }, true);
        return;
      }
      if (e.target.closest("#v3dInspDup")) {
        window.Trivien3DViewer.duplicateSelected();
        showToast("📋 요소를 복제했습니다.");
        return;
      }
      if (e.target.closest("#v3dInspDel")) {
        const ok = window.Trivien3DViewer.deleteSelected();
        showToast(ok ? "🗑️ 요소를 삭제했습니다." : "🔒 내력벽·기둥 또는 잠긴 요소는 삭제할 수 없습니다.");
        return;
      }
      const nudgeBtn = e.target.closest("[data-nudge]");
      if (nudgeBtn) {
        const [ux, uz] = nudgeBtn.dataset.nudge.split(",").map(Number);
        const curSnap = window.Trivien3DViewer.getOptions().snapStep;
        const step = curSnap > 0 ? curSnap : 0.05;
        window.Trivien3DViewer.nudgeSelected(ux * step, uz * step);
        return;
      }
      const rotBtn = e.target.closest("[data-rot]");
      if (rotBtn) {
        window.Trivien3DViewer.rotateSelected(Number(rotBtn.dataset.rot));
        return;
      }
      const dimStepBtn = e.target.closest("[data-dim-step]");
      if (dimStepBtn && v3dSelectedItem) {
        const [axis, deltaCm] = dimStepBtn.dataset.dimStep.split(",");
        const nextCm = Math.max(2, Math.min(800, Math.round((v3dSelectedItem[axis] || 0.6) * 100) + Number(deltaCm)));
        window.Trivien3DViewer.updateSelected({ [axis]: nextCm / 100 }, true);
        return;
      }
      const cadActBtn = e.target.closest("[data-cad-act]");
      if (cadActBtn && v3dSelectedItem) {
        const act = cadActBtn.dataset.cadAct;
        if (act === "snap-wall") {
          const ok = window.Trivien3DViewer.snapSelectedToNearestWall();
          showToast(ok ? "🧲 가장 가까운 벽에 밀착시켰습니다!" : "🔒 밀착할 수 없습니다.");
        } else if (act === "swap-wd") {
          window.Trivien3DViewer.updateSelected({ w: v3dSelectedItem.d, d: v3dSelectedItem.w }, true);
        } else if (act === "full-h") {
          window.Trivien3DViewer.updateSelected({ y: 0, h: 2.3 }, true);
          showToast("⬆️ 천장 높이(230cm)에 맞췄습니다.");
        } else if (act === "floor-y") {
          window.Trivien3DViewer.updateSelected({ y: 0 }, true);
        }
        return;
      }
      const finBtn = e.target.closest("[data-finish]");
      if (finBtn) {
        window.Trivien3DViewer.updateSelected({ finish: finBtn.dataset.finish }, true);
        return;
      }
      const swBtn = e.target.closest("[data-swatch]");
      if (swBtn) {
        window.Trivien3DViewer.updateSelected({ color: swBtn.dataset.swatch }, true);
      }
    });

    $("#v3dInspector")?.addEventListener("input", (e) => {
      if (!window.Trivien3DViewer || !v3dSelectedItem) return;
      const t = e.target;
      if (t.id === "v3dRangeW") {
        window.Trivien3DViewer.updateSelected({ w: Number(t.value) / 100 }, false);
      } else if (t.id === "v3dRangeD") {
        window.Trivien3DViewer.updateSelected({ d: Number(t.value) / 100 }, false);
      } else if (t.id === "v3dRangeH") {
        window.Trivien3DViewer.updateSelected({ h: Number(t.value) / 100 }, false);
      } else if (t.id === "v3dRotSlider") {
        window.Trivien3DViewer.updateSelected({ rotY: Number(t.value) }, false);
      } else if (t.id === "v3dColorPicker") {
        window.Trivien3DViewer.updateSelected({ color: t.value }, false);
      }
    });

    $("#v3dInspector")?.addEventListener("change", (e) => {
      if (!window.Trivien3DViewer) return;
      const t = e.target;
      if (t.id === "v3dInspName") {
        window.Trivien3DViewer.updateSelected({ label: t.value.trim() || "요소" }, false);
      } else if (t.id === "v3dDimW" || t.id === "v3dDimD" || t.id === "v3dDimH") {
        const w = Math.max(2, Math.min(800, Number($("#v3dDimW").value) || 60)) / 100;
        const d = Math.max(2, Math.min(600, Number($("#v3dDimD").value) || 60)) / 100;
        const h = Math.max(5, Math.min(260, Number($("#v3dDimH").value) || 80)) / 100;
        window.Trivien3DViewer.updateSelected({ w, d, h }, true);
      } else if (t.id === "v3dPosX" || t.id === "v3dPosZ" || t.id === "v3dPosY") {
        const x = Math.max(-640, Math.min(660, Number($("#v3dPosX").value) || 0)) / 100;
        const z = Math.max(-600, Math.min(600, Number($("#v3dPosZ").value) || 0)) / 100;
        const y = Math.max(0, Math.min(220, Number($("#v3dPosY").value) || 0)) / 100;
        window.Trivien3DViewer.updateSelected({ x, z, y }, true);
      } else if (t.id === "v3dRotInput") {
        const rotY = ((Number(t.value) || 0) % 360 + 360) % 360;
        window.Trivien3DViewer.updateSelected({ rotY }, true);
      } else if (t.id === "v3dColorPicker") {
        window.Trivien3DViewer.updateSelected({ color: t.value }, true);
      }
    });

    // PC Keyboard controls for 3D 조감도 & 1인칭 FPS (e.code 기준 → 한글 키보드 상태에서도 WASD 완벽 작동!)
    const wasdCodeMap = {
      KeyW: "forward",
      KeyS: "back",
      KeyA: "left",
      KeyD: "right"
    };
    const arrowCodeMap = {
      ArrowUp: "forward",
      ArrowDown: "back",
      ArrowLeft: "left",
      ArrowRight: "right"
    };

    window.addEventListener("blur", () => {
      if (!window.Trivien3DViewer) return;
      ["forward", "back", "left", "right", "sprint"].forEach((k) => window.Trivien3DViewer.setFPMove(k, false));
    });

    document.addEventListener("keyup", (e) => {
      if (!window.Trivien3DViewer) return;
      if (e.key === "Shift" || e.code === "ShiftLeft" || e.code === "ShiftRight") {
        window.Trivien3DViewer.setFPMove("sprint", false);
        return;
      }
      const dir = wasdCodeMap[e.code] || arrowCodeMap[e.code];
      if (dir) window.Trivien3DViewer.setFPMove(dir, false);
    });

    document.addEventListener("keydown", (e) => {
      const tab3d = $("#tab-3d");
      if (!tab3d || !tab3d.classList.contains("active")) return;
      if (["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) return;

      if (window.Trivien3DViewer && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (e.key === "Shift" || e.code === "ShiftLeft" || e.code === "ShiftRight") {
          window.Trivien3DViewer.setFPMove("sprint", true);
          return;
        }
        if (v3dWalkMode && (e.code === "KeyE" || e.code === "KeyF")) {
          e.preventDefault();
          window.Trivien3DViewer.interactCenterDoor();
          return;
        }
        // WASD는 조감도 · 편집 · 실측 · 사람시점 모든 3D 모드에서 카메라/시점 이동!
        const wasdDir = wasdCodeMap[e.code];
        if (wasdDir) {
          e.preventDefault();
          window.Trivien3DViewer.setFPMove(wasdDir, true);
          return;
        }
        // 방향키: 사람시점 또는 선택된 가구가 없을 때는 카메라 이동 (편집 중 가구 선택 시 아래에서 가구 미세이동)
        const arrowDir = arrowCodeMap[e.code];
        if (arrowDir && (v3dWalkMode || !v3dEditMode || !v3dSelectedItem)) {
          e.preventDefault();
          window.Trivien3DViewer.setFPMove(arrowDir, true);
          return;
        }
      }

      if (e.key === "Escape") {
        if (window.Trivien3DViewer?.isTourActive?.()) {
          window.Trivien3DViewer.stopTour(true);
        } else if (window.Trivien3DViewer?.isFPLocked()) {
          window.Trivien3DViewer.exitFPLock();
        } else if ($("#v3dStageWrap")?.classList.contains("pure-fullscreen")) {
          setPure3DFullscreen(false);
        } else {
          window.Trivien3DViewer?.selectItem(null);
        }
        return;
      }

      if (!v3dEditMode || !window.Trivien3DViewer) return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        $("#v3dUndoBtn")?.click();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        $("#v3dRedoBtn")?.click();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "d" && v3dSelectedItem) {
        e.preventDefault();
        window.Trivien3DViewer.duplicateSelected();
        showToast("📋 요소를 복제했습니다.");
        return;
      }
      if (!v3dSelectedItem) return;

      const curSnap = window.Trivien3DViewer.getOptions().snapStep;
      const step = curSnap > 0 ? curSnap : 0.05;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        window.Trivien3DViewer.nudgeSelected(-step, 0);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        window.Trivien3DViewer.nudgeSelected(step, 0);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        window.Trivien3DViewer.nudgeSelected(0, -step);
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        window.Trivien3DViewer.nudgeSelected(0, step);
      } else if (e.key.toLowerCase() === "r") {
        e.preventDefault();
        window.Trivien3DViewer.rotateSelected(e.shiftKey ? 15 : 90);
      } else if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        const ok = window.Trivien3DViewer.deleteSelected();
        showToast(ok ? "🗑️ 요소를 삭제했습니다." : "🔒 내력벽·기둥 또는 잠긴 요소는 삭제할 수 없습니다.");
      }
    });

    $("#v3dWallSeg")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-wall]");
      if (!btn) return;
      $$("#v3dWallSeg .v3d-seg-btn").forEach((b) => b.classList.toggle("active", b === btn));
      if (window.Trivien3DViewer) {
        window.Trivien3DViewer.setOptions({ wallMode: btn.dataset.wall });
      }
    });

    $("#v3dFlipVBtn")?.addEventListener("click", () => {
      const btn = $("#v3dFlipVBtn");
      const next = !btn.classList.contains("active");
      btn.classList.toggle("active", next);
      if (window.Trivien3DViewer) {
        window.Trivien3DViewer.setOptions({ flippedV: next });
      }
    });

    $("#v3dLabelBtn")?.addEventListener("click", () => {
      const btn = $("#v3dLabelBtn");
      const next = !btn.classList.contains("active");
      btn.classList.toggle("active", next);
      if (window.Trivien3DViewer) {
        window.Trivien3DViewer.setOptions({ showLabels: next });
      }
    });

    $("#v3dPresetBar")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-preset]");
      if (!btn) return;
      $$("#v3dPresetBar .chip").forEach((c) => c.classList.toggle("active", c === btn));
      $("#v3dOrthoBtn")?.classList.remove("active");
      if (v3dWalkMode) set3DStudioMode("view");
      if (window.Trivien3DViewer) {
        window.Trivien3DViewer.setPreset(btn.dataset.preset);
      }
    });

    // Subtabs: Compare & Budget
    $("#compareSubtabs").addEventListener("click", (e) => {
      const btn = e.target.closest(".subtab-btn");
      if (!btn) return;
      $$("#compareSubtabs .subtab-btn").forEach((b) => b.classList.toggle("active", b === btn));
      $$(".compare-sub").forEach((el) => (el.style.display = el.id === `compare-sub-${btn.dataset.sub}` ? "" : "none"));
    });
    $("#budgetSubtabs").addEventListener("click", (e) => {
      const btn = e.target.closest(".subtab-btn");
      if (!btn) return;
      $$("#budgetSubtabs .subtab-btn").forEach((b) => b.classList.toggle("active", b === btn));
      $$(".budget-sub").forEach((el) => (el.style.display = el.id === `budget-sub-${btn.dataset.sub}` ? "" : "none"));
    });

    // Plan Tabs, Interactive Zones & Zoom
    $("#planTabs").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-plan-idx]");
      if (!btn) return;
      currentPlanIndex = Number(btn.dataset.planIdx);
      planZoom = 100;
      renderBriefing();
    });
    $("#togglePinsBtn").addEventListener("click", () => {
      showPins = !showPins;
      renderBriefing();
    });
    $("#toggleArchBtn").addEventListener("click", () => {
      showArch = !showArch;
      renderBriefing();
    });
    $("#toggleZoneTintBtn").addEventListener("click", () => {
      showZoneTint = !showZoneTint;
      renderBriefing();
    });
    $("#planSvgOverlay").addEventListener("click", (e) => {
      const hsEl = e.target.closest("[data-hotspot-id]");
      if (hsEl) {
        selectedHotspotId = hsEl.dataset.hotspotId;
        renderBriefing();
        const insp = $("#planInspector");
        if (insp && insp.style.display !== "none") {
          insp.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
        return;
      }
      const zoneEl = e.target.closest("[data-zone-id]");
      if (!zoneEl) return;
      selectedHotspotId = null;
      selectedZoneId = zoneEl.dataset.zoneId;
      renderBriefing();
      const insp = $("#planInspector");
      if (insp && insp.style.display !== "none") {
        insp.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    });
    $("#zoomInBtn").addEventListener("click", () => {
      planZoom = Math.min(240, planZoom + 30);
      $("#planCanvasWrap").style.width = planZoom + "%";
      $("#zoomResetBtn").textContent = planZoom + "%";
    });
    $("#zoomOutBtn").addEventListener("click", () => {
      planZoom = Math.max(100, planZoom - 30);
      $("#planCanvasWrap").style.width = planZoom + "%";
      $("#zoomResetBtn").textContent = planZoom + "%";
    });
    $("#zoomResetBtn").addEventListener("click", () => {
      planZoom = 100;
      $("#planCanvasWrap").style.width = "100%";
      $("#zoomResetBtn").textContent = "100%";
    });
    $("#planFullscreenBtn").addEventListener("click", () => openLightbox($("#planImage").src));

    // Edit D-Day Dates Modal
    $("#editDatesBtn").addEventListener("click", () => {
      openFormModal(
        "📅 핵심 일정(D-Day) 설정",
        `
        <div class="field-row">
          <label class="field-label">기존 세입자 퇴거일</label>
          <input id="mMoveOutDate" class="input" type="date" value="${esc(state.meta.moveOutDate || "")}" />
        </div>
        <div class="field-row">
          <label class="field-label">304호 입주 목표일</label>
          <input id="mMoveInDate" class="input" type="date" value="${esc(state.meta.moveInDate || "")}" />
        </div>
        <button id="mSaveDates" class="btn btn-primary" style="width:100%;margin-top:8px;" type="button">저장</button>
      `,
        (box) => {
          box.querySelector("#mSaveDates").addEventListener("click", () => {
            state.meta.moveOutDate = box.querySelector("#mMoveOutDate").value;
            state.meta.moveInDate = box.querySelector("#mMoveInDate").value;
            renderBriefing();
            saveState(true);
            closeFormModal();
            showToast("📅 일정이 저장되었습니다.");
          });
        }
      );
    });

    // Add / Edit Briefing Card
    $("#addBriefBtn").addEventListener("click", () => openBriefModal(null));
    $("#briefingList").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-edit-brief]");
      if (!btn) return;
      const item = state.briefingCards.find((x) => x.id === btn.dataset.editBrief);
      if (item) openBriefModal(item);
    });

    function openBriefModal(item) {
      openFormModal(
        item ? "✏️ 브리핑 카드 수정" : "📌 새 브리핑 카드 추가",
        `
        <div style="display:grid;grid-template-columns:70px 1fr;gap:8px;">
          <div class="field-row">
            <label class="field-label">아이콘</label>
            <input id="bIcon" class="input" value="${esc(item ? item.icon : "📌")}" />
          </div>
          <div class="field-row">
            <label class="field-label">태그</label>
            <input id="bTag" class="input" value="${esc(item ? item.tag : "핵심")}" placeholder="예: 필수 포인트" />
          </div>
        </div>
        <div class="field-row">
          <label class="field-label">제목</label>
          <input id="bTitle" class="input" value="${esc(item ? item.title : "")}" placeholder="예: 거실 콘센트/조명 위치" />
        </div>
        <div class="field-row">
          <label class="field-label">내용</label>
          <textarea id="bSummary" class="textarea" rows="4" placeholder="실장님께 설명할 핵심 내용을 적어주세요.">${esc(item ? item.summary : "")}</textarea>
        </div>
        <div style="display:flex;gap:8px;margin-top:8px;">
          <button id="bSave" class="btn btn-primary" style="flex:1;" type="button">저장</button>
          ${item ? `<button id="bDelete" class="btn btn-danger" type="button">삭제</button>` : ""}
        </div>
      `,
        (box) => {
          box.querySelector("#bSave").addEventListener("click", () => {
            const title = box.querySelector("#bTitle").value.trim();
            if (!title) return showToast("제목을 입력해 주세요.");
            const payload = {
              id: item ? item.id : uid("brief"),
              icon: box.querySelector("#bIcon").value.trim() || "📌",
              tag: box.querySelector("#bTag").value.trim() || "핵심",
              title,
              summary: box.querySelector("#bSummary").value.trim(),
              _userEdited: true
            };
            if (item) {
              Object.assign(item, payload);
            } else {
              state.briefingCards.push(payload);
            }
            renderBriefing();
            saveState(true);
            closeFormModal();
            showToast("브리핑 카드가 저장되었습니다.");
          });
          const del = box.querySelector("#bDelete");
          if (del) {
            del.addEventListener("click", () => {
              state.briefingCards = state.briefingCards.filter((x) => x.id !== item.id);
              renderBriefing();
              saveState(true);
              closeFormModal();
              showToast("삭제되었습니다.");
            });
          }
        }
      );
    }

    // Room Filters & Requirements Events
    $("#roomFilterChips").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-room]");
      if (!btn) return;
      currentRoomFilter = btn.dataset.room;
      renderRooms();
    });

    $("#addReqBtn").addEventListener("click", () => openReqModal(null, currentRoomFilter === "전체" ? "전실·현관" : currentRoomFilter));

    function openReqModal(item, defaultRoom) {
      const initRoom = item ? item.room : (defaultRoom && defaultRoom !== "전체" ? defaultRoom : "전실·현관");
      const roomOpts = ROOMS.filter((r) => r !== "전체")
        .map((r) => `<option value="${esc(r)}" ${initRoom === r ? "selected" : ""}>${esc(r)}</option>`)
        .join("");

      openFormModal(
        item ? "✏️ 요구사항 수정" : "💬 새 요구사항 추가",
        `
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <div class="field-row">
            <label class="field-label">공간</label>
            <select id="rRoom" class="select">${roomOpts}</select>
          </div>
          <div class="field-row">
            <label class="field-label">우선순위</label>
            <select id="rPrio" class="select">
              <option value="must" ${item?.priority === "must" ? "selected" : ""}>필수 Must</option>
              <option value="nice" ${!item || item.priority === "nice" ? "selected" : ""}>선택 Nice</option>
              <option value="hold" ${item?.priority === "hold" ? "selected" : ""}>보류 Hold</option>
            </select>
          </div>
        </div>
        <div class="field-row">
          <label class="field-label">요구사항 제목</label>
          <input id="rTitle" class="input" value="${esc(item ? item.title : "")}" placeholder="예: 주방 아일랜드 식탁 / 간살 중문" />
        </div>
        <div class="field-row">
          <label class="field-label">레퍼런스 링크 (선택)</label>
          <input id="rUrl" class="input" value="${esc(item ? item.refUrl : "")}" placeholder="https://..." />
        </div>
        <div class="field-row">
          <label class="field-label">📝 메모</label>
          <textarea id="rNote" class="textarea" rows="4" placeholder="치수, 배치, 고민 사항을 자유롭게 적어주세요.">${esc(item ? getUnifiedNote(item) : "")}</textarea>
        </div>
        <button id="rSave" class="btn btn-primary" style="width:100%;margin-top:6px;" type="button">저장</button>
      `,
        (box) => {
          box.querySelector("#rSave").addEventListener("click", () => {
            const title = box.querySelector("#rTitle").value.trim();
            if (!title) return showToast("요구사항 제목을 입력해 주세요.");
            const data = {
              room: box.querySelector("#rRoom").value,
              priority: box.querySelector("#rPrio").value,
              title,
              refUrl: box.querySelector("#rUrl").value.trim(),
              note: box.querySelector("#rNote").value.trim(),
              _userEdited: true
            };
            if (item) {
              Object.assign(item, data);
            } else {
              state.requirements.unshift({
                id: uid("req"),
                status: "discussing",
                images: [],
                ...data
              });
            }
            renderRooms();
            renderBriefing();
            saveState(true);
            closeFormModal();
            showToast("요구사항이 저장되었습니다.");
          });
        }
      );
    }

    function bindRequirementContainer(container) {
      container.addEventListener("click", (e) => {
        if (e.target.closest("#closeInspectorBtn")) {
          selectedZoneId = null;
          selectedHotspotId = null;
          renderBriefing();
          return;
        }
        const addRoomBtn = e.target.closest("[data-add-req-room]");
        if (addRoomBtn) {
          openReqModal(null, addRoomBtn.dataset.addReqRoom);
          return;
        }

        const prioBtn = e.target.closest("[data-cycle-prio]");
        if (prioBtn) {
          const req = state.requirements.find((x) => x.id === prioBtn.dataset.cyclePrio);
          if (!req) return;
          const order = ["must", "nice", "hold"];
          req.priority = order[(order.indexOf(req.priority) + 1) % order.length];
          renderRooms();
          renderBriefing();
          saveState(true);
          return;
        }

        const stBtn = e.target.closest("[data-cycle-status]");
        if (stBtn) {
          const req = state.requirements.find((x) => x.id === stBtn.dataset.cycleStatus);
          if (!req) return;
          const order = ["discussing", "agreed", "excluded"];
          req.status = order[(order.indexOf(req.status) + 1) % order.length];
          renderRooms();
          renderBriefing();
          saveState(true);
          return;
        }

        const editBtn = e.target.closest("[data-edit-req]");
        if (editBtn) {
          const req = state.requirements.find((x) => x.id === editBtn.dataset.editReq);
          if (req) openReqModal(req);
          return;
        }

        const delBtn = e.target.closest("[data-del-req]");
        if (delBtn) {
          if (!confirm("이 요구사항을 삭제할까요?")) return;
          state.requirements = state.requirements.filter((x) => x.id !== delBtn.dataset.delReq);
          renderRooms();
          renderBriefing();
          saveState(true);
          return;
        }

        const delPhotoBtn = e.target.closest("[data-req-photo-del]");
        if (delPhotoBtn) {
          const req = state.requirements.find((x) => x.id === delPhotoBtn.dataset.reqPhotoDel);
          if (req) {
            const imgs = Array.isArray(req.images) ? req.images : (req.image ? [req.image] : []);
            const idx = Number(delPhotoBtn.dataset.idx);
            imgs.splice(idx, 1);
            req.images = imgs;
            delete req.image;
            renderRooms();
            renderBriefing();
            saveState(true);
          }
        }
      });

      container.addEventListener("input", (e) => {
        const ta = e.target.closest("[data-req-note]");
        if (!ta) return;
        const req = state.requirements.find((x) => x.id === ta.dataset.id);
        if (!req) return;
        req.note = ta.value;
        req._userEdited = true;
        saveState(false);
      });

      container.addEventListener("change", async (e) => {
        const input = e.target.closest("[data-req-photo]");
        if (!input || !input.files.length) return;
        const req = state.requirements.find((x) => x.id === input.dataset.reqPhoto);
        if (!req) return;
        try {
          const imgs = Array.isArray(req.images) ? req.images : (req.image ? [req.image] : []);
          for (const file of Array.from(input.files)) {
            imgs.push(await compressImageFile(file, 820, 0.7));
          }
          req.images = imgs;
          delete req.image;
          renderRooms();
          renderBriefing();
          saveState(true);
          showToast(`📷 레퍼런스 사진 ${input.files.length}장이 추가되었습니다.`);
        } catch (_) {
          showToast("사진 처리에 실패했습니다.");
        }
      });
    }

    bindRequirementContainer($("#requirementsList"));
    bindRequirementContainer($("#planInspector"));

    // Compare: Companies Profile
    $("#companyCards").addEventListener("input", (e) => {
      const el = e.target.closest("[data-comp]");
      if (!el) return;
      state.companies[el.dataset.comp][el.dataset.field] = el.value;
      saveState(false);
    });

    $("#companyCards").addEventListener("click", (e) => {
      const star = e.target.closest("[data-star-comp]");
      if (star) {
        state.companies[star.dataset.starComp][star.dataset.starWho] = Number(star.dataset.starVal);
        renderCompare();
        saveState(true);
        return;
      }
      const delP = e.target.closest("[data-comp-photo-del]");
      if (delP) {
        const key = delP.dataset.compPhotoDel;
        const idx = Number(delP.dataset.idx);
        state.companies[key].photos.splice(idx, 1);
        renderCompare();
        saveState(true);
      }
    });

    $("#companyCards").addEventListener("change", async (e) => {
      const input = e.target.closest("[data-comp-photo]");
      if (!input || !input.files[0]) return;
      const key = input.dataset.compPhoto;
      try {
        const dataUrl = await compressImageFile(input.files[0], 780, 0.68);
        state.companies[key].photos = state.companies[key].photos || [];
        state.companies[key].photos.push(dataUrl);
        renderCompare();
        saveState(true);
        showToast("📷 현장 사진이 추가되었습니다.");
      } catch (_) {
        showToast("사진 처리 실패");
      }
    });

    // Compare: Questions
    $("#addQuestionBtn").addEventListener("click", () => {
      openFormModal(
        "❓ 미팅 질문 추가",
        `
        <div class="field-row">
          <label class="field-label">분류</label>
          <input id="qCat" class="input" placeholder="예: 샷시 / 전기 / 비용" />
        </div>
        <div class="field-row">
          <label class="field-label">질문 내용</label>
          <textarea id="qText" class="textarea" rows="3" placeholder="업체에 물어볼 질문을 적어주세요."></textarea>
        </div>
        <button id="qSave" class="btn btn-primary" style="width:100%;" type="button">추가</button>
      `,
        (box) => {
          box.querySelector("#qSave").addEventListener("click", () => {
            const question = box.querySelector("#qText").value.trim();
            if (!question) return showToast("질문 내용을 입력해 주세요.");
            state.meetingQuestions.push({
              id: uid("q"),
              category: box.querySelector("#qCat").value.trim() || "기타",
              question,
              answerA: "",
              answerB: ""
            });
            renderCompare();
            saveState(true);
            closeFormModal();
            showToast("질문이 추가되었습니다.");
          });
        }
      );
    });

    $("#questionsList").addEventListener("input", (e) => {
      const ta = e.target.closest("[data-q-id]");
      if (!ta) return;
      const q = state.meetingQuestions.find((x) => x.id === ta.dataset.qId);
      if (q) {
        q[ta.dataset.qField] = ta.value;
        saveState(false);
      }
    });

    $("#questionsList").addEventListener("click", (e) => {
      const del = e.target.closest("[data-del-q]");
      if (!del) return;
      state.meetingQuestions = state.meetingQuestions.filter((x) => x.id !== del.dataset.delQ);
      renderCompare();
      saveState(true);
    });

    // Compare: Quotes
    $("#quoteTableBody").addEventListener("input", (e) => {
      const inp = e.target.closest("[data-qt-id]");
      if (!inp) return;
      const row = state.quotes.find((x) => x.id === inp.dataset.qtId);
      if (!row) return;
      row[inp.dataset.qtField] = Number(inp.value) || 0;
      // Update summary only without destroying input focus
      const sumA = state.quotes.reduce((acc, r) => acc + (Number(r.amountA) || 0), 0);
      const sumB = state.quotes.reduce((acc, r) => acc + (Number(r.amountB) || 0), 0);
      const cA = state.companies.A;
      const cB = state.companies.B;
      const nameA = cA.name || cA.label;
      const nameB = cB.name || cB.label;
      const diff = Math.abs(sumA - sumB);
      $("#quoteSummary").innerHTML = `
        <div class="quote-total-box ${sumA > 0 && (sumB === 0 || sumA <= sumB) ? "cheaper" : ""}">
          <div style="font-size:12px;color:var(--text-muted);">🟦 ${esc(nameA)}</div>
          <div class="quote-total-num">${sumA.toLocaleString()}만원</div>
          <div style="font-size:11px;color:var(--text-muted);">평당 약 ${sumA ? Math.round(sumA / 25).toLocaleString() : 0}만원 (25평)</div>
        </div>
        <div class="quote-total-box ${sumB > 0 && (sumA === 0 || sumB < sumA) ? "cheaper" : ""}">
          <div style="font-size:12px;color:var(--text-muted);">🟧 ${esc(nameB)}</div>
          <div class="quote-total-num">${sumB.toLocaleString()}만원</div>
          <div style="font-size:11px;color:var(--text-muted);">평당 약 ${sumB ? Math.round(sumB / 25).toLocaleString() : 0}만원 · 차액 ${diff.toLocaleString()}만</div>
        </div>
      `;
      saveState(false);
    });

    $("#quoteTableBody").addEventListener("click", (e) => {
      const del = e.target.closest("[data-del-qt]");
      if (!del) return;
      state.quotes = state.quotes.filter((x) => x.id !== del.dataset.delQt);
      renderCompare();
      saveState(true);
    });

    $("#addQuoteRowBtn").addEventListener("click", () => {
      const name = prompt("추가할 공정명을 입력하세요 (예: 중문 / 커튼·블라인드)");
      if (!name || !name.trim()) return;
      state.quotes.push({ id: uid("qt"), category: name.trim(), amountA: 0, amountB: 0, note: "" });
      renderCompare();
      saveState(true);
    });

    function syncQuoteToBudget(which) {
      const field = which === "A" ? "amountA" : "amountB";
      const sum = state.quotes.reduce((acc, r) => acc + (Number(r[field]) || 0), 0);
      if (sum <= 0) return showToast("먼저 공정별 견적 금액을 입력해 주세요.");
      const mainItem = state.budget.items.find((i) => i.group === "인테리어") || state.budget.items[0];
      const compName = state.companies[which].name || state.companies[which].label;
      if (mainItem) {
        mainItem.name = `인테리어 본공사 (${compName} 견적)`;
        mainItem.planned = sum;
      }
      renderBudgetAndMaterials();
      saveState(true);
      showToast(`💰 ${compName} 총액(${sum.toLocaleString()}만원)을 예산에 반영했습니다!`);
    }
    $("#syncQuoteABtn").addEventListener("click", () => syncQuoteToBudget("A"));
    $("#syncQuoteBBtn").addEventListener("click", () => syncQuoteToBudget("B"));

    // Budget Events
    $("#targetBudgetInput").addEventListener("input", (e) => {
      state.budget.targetTotal = Number(e.target.value) || 0;
      renderBudgetAndMaterials();
      saveState(false);
    });

    $("#addBudgetBtn").addEventListener("click", () => {
      openFormModal(
        "💰 예산 항목 추가",
        `
        <div class="field-row">
          <label class="field-label">분류</label>
          <select id="bgGroup" class="select">
            <option value="인테리어">인테리어</option>
            <option value="가전·가구">가전·가구</option>
            <option value="부대비용">부대비용</option>
          </select>
        </div>
        <div class="field-row">
          <label class="field-label">항목명</label>
          <input id="bgName" class="input" placeholder="예: 커튼/블라인드, 소파 구매" />
        </div>
        <div class="field-row">
          <label class="field-label">예상 금액 (만원)</label>
          <input id="bgPlanned" class="input" type="number" min="0" value="100" />
        </div>
        <button id="bgSave" class="btn btn-primary" style="width:100%;" type="button">추가</button>
      `,
        (box) => {
          box.querySelector("#bgSave").addEventListener("click", () => {
            const name = box.querySelector("#bgName").value.trim();
            if (!name) return showToast("항목명을 입력해 주세요.");
            state.budget.items.push({
              id: uid("bg"),
              group: box.querySelector("#bgGroup").value,
              name,
              planned: Number(box.querySelector("#bgPlanned").value) || 0,
              actual: 0,
              paid: false
            });
            renderBudgetAndMaterials();
            saveState(true);
            closeFormModal();
          });
        }
      );
    });

    $("#budgetItemsList").addEventListener("input", (e) => {
      const inp = e.target.closest("[data-bg-id]");
      if (!inp) return;
      const item = state.budget.items.find((x) => x.id === inp.dataset.bgId);
      if (!item) return;
      item[inp.dataset.bgField] = Number(inp.value) || 0;
      // Refresh top stats cleanly
      const target = Number(state.budget.targetTotal) || 0;
      const plannedSum = state.budget.items.reduce((s, i) => s + (Number(i.planned) || 0), 0);
      const actualSum = state.budget.items.reduce((s, i) => s + (Number(i.actual) || 0), 0);
      const remain = target - plannedSum;
      const pct = target > 0 ? Math.min(100, Math.round((plannedSum / target) * 100)) : 0;
      $("#budgetProgressFill").style.width = pct + "%";
      $("#budgetProgressFill").classList.toggle("over", plannedSum > target && target > 0);
      $("#budgetStats").innerHTML = `
        <div class="stat-pill"><div class="label">예상 총지출</div><div class="val">${plannedSum.toLocaleString()}만</div></div>
        <div class="stat-pill"><div class="label">확정/지출액</div><div class="val" style="color:var(--husband);">${actualSum.toLocaleString()}만</div></div>
        <div class="stat-pill"><div class="label">${remain >= 0 ? "잔여 여유" : "예산 초과"}</div><div class="val" style="color:${remain >= 0 ? "var(--success)" : "var(--danger)"};">${remain >= 0 ? "+" : ""}${remain.toLocaleString()}만</div></div>
      `;
      saveState(false);
    });

    $("#budgetItemsList").addEventListener("change", (e) => {
      const cb = e.target.closest("[data-bg-paid]");
      if (!cb) return;
      const item = state.budget.items.find((x) => x.id === cb.dataset.bgPaid);
      if (item) {
        item.paid = cb.checked;
        saveState(true);
      }
    });

    $("#budgetItemsList").addEventListener("click", (e) => {
      const del = e.target.closest("[data-del-bg]");
      if (!del) return;
      state.budget.items = state.budget.items.filter((x) => x.id !== del.dataset.delBg);
      renderBudgetAndMaterials();
      saveState(true);
    });

    // Materials Archive Events
    $("#addMaterialBtn").addEventListener("click", () => {
      const part = prompt("자재 부위를 입력하세요 (예: 조명, 수전/도기, 중문, 실링팬)");
      if (!part || !part.trim()) return;
      state.materials.unshift({
        id: uid("mat"),
        part: part.trim(),
        brand: "",
        model: "",
        color: "",
        location: "",
        note: "",
        image: ""
      });
      renderBudgetAndMaterials();
      saveState(true);
    });

    $("#materialsList").addEventListener("input", (e) => {
      const inp = e.target.closest("[data-mat-id]");
      if (!inp) return;
      const m = state.materials.find((x) => x.id === inp.dataset.matId);
      if (m) {
        m[inp.dataset.matField] = inp.value;
        saveState(false);
      }
    });

    $("#materialsList").addEventListener("click", (e) => {
      const del = e.target.closest("[data-del-mat]");
      if (del) {
        state.materials = state.materials.filter((x) => x.id !== del.dataset.delMat);
        renderBudgetAndMaterials();
        saveState(true);
        return;
      }
      const delP = e.target.closest("[data-mat-photo-del]");
      if (delP) {
        const m = state.materials.find((x) => x.id === delP.dataset.matPhotoDel);
        if (m) {
          m.image = "";
          renderBudgetAndMaterials();
          saveState(true);
        }
      }
    });

    $("#materialsList").addEventListener("change", async (e) => {
      const inp = e.target.closest("[data-mat-photo]");
      if (!inp || !inp.files[0]) return;
      const m = state.materials.find((x) => x.id === inp.dataset.matPhoto);
      if (!m) return;
      try {
        m.image = await compressImageFile(inp.files[0], 780, 0.7);
        renderBudgetAndMaterials();
        saveState(true);
        showToast("📷 자재 샘플 사진이 등록되었습니다.");
      } catch (_) {
        showToast("사진 처리 실패");
      }
    });

    // Timeline & Checklist Events
    $("#addTimelineBtn").addEventListener("click", () => {
      const title = prompt("일정 제목을 입력하세요 (예: 샷시 실측 / 목공 시작)");
      if (!title || !title.trim()) return;
      state.timeline.push({ id: uid("tl"), title: title.trim(), date: "", done: false, note: "" });
      renderSchedule();
      saveState(true);
    });

    $("#timelineList").addEventListener("change", (e) => {
      const cb = e.target.closest("[data-tl-done]");
      if (cb) {
        const t = state.timeline.find((x) => x.id === cb.dataset.tlDone);
        if (t) {
          t.done = cb.checked;
          renderSchedule();
          saveState(true);
        }
        return;
      }
      const dt = e.target.closest("[data-tl-date]");
      if (dt) {
        const t = state.timeline.find((x) => x.id === dt.dataset.tlDate);
        if (t) {
          t.date = dt.value;
          saveState(true);
        }
      }
    });

    $("#timelineList").addEventListener("input", (e) => {
      const nt = e.target.closest("[data-tl-note]");
      if (!nt) return;
      const t = state.timeline.find((x) => x.id === nt.dataset.tlNote);
      if (t) {
        t.note = nt.value;
        saveState(false);
      }
    });

    $("#timelineList").addEventListener("click", (e) => {
      const del = e.target.closest("[data-del-tl]");
      if (!del) return;
      state.timeline = state.timeline.filter((x) => x.id !== del.dataset.delTl);
      renderSchedule();
      saveState(true);
    });

    // 0~11 Process Checklists Events
    $("#processFilterChips").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-proc-group]");
      if (!btn) return;
      currentProcessFilter = btn.dataset.procGroup;
      renderSchedule();
    });

    $("#addProcessCheckBtn").addEventListener("click", () => {
      const grpOpts = PROCESS_GROUPS.filter((g) => g !== "전체")
        .map((g) => `<option value="${esc(g)}" ${currentProcessFilter === g ? "selected" : ""}>${esc(g)}</option>`)
        .join("");
      openFormModal(
        "🛠️ 공정 체크 항목 추가",
        `
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <div class="field-row">
            <label class="field-label">분류</label>
            <select id="pcGroup" class="select">${grpOpts}</select>
          </div>
          <div class="field-row">
            <label class="field-label">공정 태그</label>
            <input id="pcStep" class="input" placeholder="예: 2.목공, 5.욕실" />
          </div>
        </div>
        <div class="field-row">
          <label class="field-label">체크 내용</label>
          <textarea id="pcText" class="textarea" rows="3" placeholder="시공·감리 시 확인할 내용을 입력하세요."></textarea>
        </div>
        <button id="pcSave" class="btn btn-primary" style="width:100%;" type="button">추가</button>
      `,
        (box) => {
          box.querySelector("#pcSave").addEventListener("click", () => {
            const text = box.querySelector("#pcText").value.trim();
            if (!text) return showToast("체크 내용을 입력해 주세요.");
            const group = box.querySelector("#pcGroup").value;
            const step = box.querySelector("#pcStep").value.trim() || group;
            state.processChecklists = state.processChecklists || [];
            state.processChecklists.unshift({ id: uid("pc"), step, group, text, done: false });
            renderSchedule();
            saveState(true);
            closeFormModal();
            showToast("공정 체크 항목이 추가되었습니다.");
          });
        }
      );
    });

    $("#processChecklistItems").addEventListener("change", (e) => {
      const cb = e.target.closest("[data-pc-done]");
      if (!cb) return;
      const item = (state.processChecklists || []).find((x) => x.id === cb.dataset.pcDone);
      if (item) {
        item.done = cb.checked;
        renderSchedule();
        saveState(true);
      }
    });

    $("#processChecklistItems").addEventListener("input", (e) => {
      const inp = e.target.closest("[data-pc-note]");
      if (!inp) return;
      const item = (state.processChecklists || []).find((x) => x.id === inp.dataset.pcNote);
      if (item) {
        item.note = inp.value;
        saveState(false);
      }
    });

    $("#processChecklistItems").addEventListener("click", (e) => {
      const del = e.target.closest("[data-del-pc]");
      if (!del) return;
      state.processChecklists = (state.processChecklists || []).filter((x) => x.id !== del.dataset.delPc);
      renderSchedule();
      saveState(true);
    });

    $("#addChecklistBtn").addEventListener("click", () => {
      const text = prompt("체크리스트 항목을 입력하세요");
      if (!text || !text.trim()) return;
      state.checklists.push({ id: uid("ck"), text: text.trim(), note: "", done: false });
      renderSchedule();
      saveState(true);
    });

    $("#checklistItems").addEventListener("change", (e) => {
      const cb = e.target.closest("[data-ck-done]");
      if (!cb) return;
      const c = state.checklists.find((x) => x.id === cb.dataset.ckDone);
      if (c) {
        c.done = cb.checked;
        renderSchedule();
        saveState(true);
      }
    });

    $("#checklistItems").addEventListener("input", (e) => {
      const inp = e.target.closest("[data-ck-note]");
      if (!inp) return;
      const c = state.checklists.find((x) => x.id === inp.dataset.ckNote);
      if (c) {
        c.note = inp.value;
        saveState(false);
      }
    });

    $("#checklistItems").addEventListener("click", (e) => {
      const del = e.target.closest("[data-del-ck]");
      if (!del) return;
      state.checklists = state.checklists.filter((x) => x.id !== del.dataset.delCk);
      renderSchedule();
      saveState(true);
    });

    // Global Lightbox delegation
    document.body.addEventListener("click", (e) => {
      const img = e.target.closest("img[data-lightbox]");
      if (img) openLightbox(img.src);
    });
    $("#closeLightboxBtn").addEventListener("click", () => $("#lightbox").classList.remove("open"));
    $("#lightbox").addEventListener("click", (e) => {
      if (e.target === $("#lightbox")) $("#lightbox").classList.remove("open");
    });

    // Modals close
    $("#closeFormModal").addEventListener("click", closeFormModal);
    $("#formModal").addEventListener("click", (e) => {
      if (e.target === $("#formModal")) closeFormModal();
    });

    // Private Mode (업체비교 · 예산·자재 숨김/열기)
    $("#brandSecretTrigger").addEventListener("click", () => {
      if (privateUnlocked) {
        lockPrivate();
        return;
      }
      openFormModal(
        "🔐 비공개 메뉴 열기",
        `
        <div class="field-row">
          <label class="field-label">비밀번호를 입력하면 [업체비교] · [예산·자재] 탭이 나타납니다.</label>
          <input id="quickPrivatePass" class="input" type="password" inputmode="numeric" autocomplete="off" placeholder="비밀번호 6자리 입력" />
        </div>
        <button id="quickPrivateSubmit" class="btn btn-primary" style="width:100%;margin-top:6px;" type="button">열기</button>
      `,
        (box) => {
          const inp = box.querySelector("#quickPrivatePass");
          setTimeout(() => inp.focus(), 60);
          const go = () => {
            if (unlockPrivate(inp.value)) closeFormModal();
          };
          box.querySelector("#quickPrivateSubmit").addEventListener("click", go);
          inp.addEventListener("keydown", (ev) => {
            if (ev.key === "Enter") go();
          });
        }
      );
    });

    $("#lockPrivateBtn").addEventListener("click", lockPrivate);
    $("#privateLockInModalBtn").addEventListener("click", () => {
      lockPrivate();
      $("#settingsModal").classList.remove("open");
    });
    $("#privateUnlockBtn").addEventListener("click", () => {
      const inp = $("#privatePassInput");
      if (unlockPrivate(inp.value)) {
        inp.value = "";
        $("#settingsModal").classList.remove("open");
      }
    });
    $("#privatePassInput").addEventListener("keydown", (e) => {
      if (e.key === "Enter") $("#privateUnlockBtn").click();
    });

    // Settings Modal
    $("#openSettingsBtn").addEventListener("click", () => {
      const cfg = getActiveFirebaseConfig();
      $("#firebaseConfigInput").value = cfg ? JSON.stringify(cfg, null, 2) : "";
      $("#pinSettingInput").value = state.meta.pinCode || "";
      $("#privatePassInput").value = "";
      renderPrivateMode();
      $("#settingsModal").classList.add("open");
    });
    $("#closeSettingsModal").addEventListener("click", () => $("#settingsModal").classList.remove("open"));
    $("#settingsModal").addEventListener("click", (e) => {
      if (e.target === $("#settingsModal")) $("#settingsModal").classList.remove("open");
    });

    $("#saveFirebaseBtn").addEventListener("click", () => {
      try {
        const parsed = parseFirebaseConfigInput($("#firebaseConfigInput").value);
        if (!parsed || !parsed.apiKey || !parsed.projectId) {
          return showToast("❌ apiKey와 projectId가 포함된 설정을 붙여넣어 주세요.");
        }
        localStorage.setItem(FB_CONFIG_KEY, JSON.stringify(parsed));
        initFirebase(parsed, true);
        $("#settingsModal").classList.remove("open");
      } catch (err) {
        showToast("❌ 설정 파싱 실패: firebaseConfig 중괄호 전체를 붙여넣어 주세요.");
      }
    });

    $("#clearFirebaseBtn").addEventListener("click", () => {
      localStorage.removeItem(FB_CONFIG_KEY);
      disconnectFirebase();
      $("#firebaseConfigInput").value = "";
      showToast("로컬 저장 모드로 전환했습니다.");
    });

    $("#savePinBtn").addEventListener("click", () => {
      const pin = $("#pinSettingInput").value.trim();
      state.meta.pinCode = pin;
      if (pin) sessionStorage.setItem(PIN_SESSION_KEY, pin);
      saveState(true);
      showToast(pin ? "🔒 가족 입장 PIN이 설정되었습니다." : "🔓 PIN 잠금이 해제되었습니다.");
    });

    $("#pinUnlockBtn").addEventListener("click", verifyPin);
    $("#pinVerifyInput").addEventListener("keydown", (e) => {
      if (e.key === "Enter") verifyPin();
    });

    function verifyPin() {
      const entered = $("#pinVerifyInput").value.trim();
      if (entered === (state.meta.pinCode || "").trim()) {
        sessionStorage.setItem(PIN_SESSION_KEY, entered);
        $("#pinOverlay").classList.remove("open");
        $("#pinErrorMsg").textContent = "";
      } else {
        $("#pinErrorMsg").textContent = "PIN 번호가 일치하지 않습니다.";
      }
    }

    // Export / Import / Reset
    $("#exportJsonBtn").addEventListener("click", () => {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `trivien-304-interior-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      showToast("📤 백업 JSON 파일을 저장했습니다.");
    });

    $("#importJsonInput").addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result);
          state = mergeWithDefaults(parsed);
          renderAll();
          saveState(true);
          $("#settingsModal").classList.remove("open");
          showToast("📥 백업 데이터를 복원했습니다!");
        } catch (_) {
          showToast("❌ 올바른 JSON 파일이 아닙니다.");
        }
      };
      reader.readAsText(file);
    });

    $("#resetDefaultBtn").addEventListener("click", () => {
      if (!confirm("모든 수정 내역을 304호 초기 기본값으로 되돌릴까요?")) return;
      state = deepClone(window.DEFAULT_PROJECT_DATA);
      renderAll();
      saveState(true);
      $("#settingsModal").classList.remove("open");
      showToast("초기값으로 복원했습니다.");
    });
  }

  // Boot
  function init() {
    state = loadLocalState();
    renderAll();
    bindEvents();
    checkPinOverlay();

    const cfg = getActiveFirebaseConfig();
    if (cfg) {
      initFirebase(cfg, false);
    } else {
      setSyncStatus("local", "로컬 저장 모드 (⚙️에서 Firebase 연결)");
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
