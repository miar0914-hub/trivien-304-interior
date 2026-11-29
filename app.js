(() => {
  "use strict";

  const STORAGE_KEY = "trivien304_data_v1";
  const FB_CONFIG_KEY = "trivien304_fb_config_v1";
  const ROLE_KEY = "trivien304_role_v1";
  const PIN_SESSION_KEY = "trivien304_pin_ok_v1";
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
    "발코니(캣존)"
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
      expertTip: "주 통로 최소 900mm 확보. 상단 붙박이장 깊이가 450mm 미만이면 일반 옷걸이 대신 인출식 세로 옷봉으로 외투 수납! 반대쪽 벽면 거울 위 3000K 스팟/라인 액센트 조명을 더하면 복도가 넓어 보입니다."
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
      pinX: 486, pinY: 468,
      color: "#8A5430",
      spec: "주방 베란다 확장(냉장고 배치) · 싱크대 기존 벽 유지 · 식세기 3안(카운터탑/밀레 단올림/하부) 고민",
      expertTip: "IES 주방 조리대 권장 300~750 lux → 상부장 하부 LED 간접등(4000K) 필수! 베란다 확장 시 기존 가스보일러실 독립 단열 도어 구획 필수. 밀레 단올림 식세기는 싱크볼과 급배수 거리(1.5~2m 내)·600×600 가구 프레임·단독 220V 콘센트 확인."
    },
    {
      id: "north",
      num: "⑤",
      label: "북측방 (확장)",
      room: "북측방",
      x: 207, y: 179, w: 168, h: 112,
      pinX: 294, pinY: 229,
      color: "#2563AF",
      spec: "기존 붙박이장 완전 철거 · 내부 294 × 287cm + 발코니 127cm 확장",
      expertTip: "기존 붙박이장 철거 후 바닥 단차/마루 마감 및 외벽 결로 방지 단열(아이소핑크)·이중창 스펙 확인. 시스템에어컨 추가 시 창가 쪽 위치 및 천장 단내림 여부 체크."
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
      pinX: 526, pinY: 516,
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
      spec: "욕조 철거 → 좌식+입식 겸용 샤워존(조적 벤치) · 유리 vs 조적 파티션 고민",
      expertTip: "조적 벤치는 앉기 편한 높이 400~450mm · 깊이 350~400mm에 상판 미세 구배(물고임 방지) + 2차 도막 방수 필수! 조적 하프벽(두께 ~100mm)은 물때 관리가 유리보다 편하며, 좌식 샤워 시 물튐 방지를 위해 샤워부스 단차·선형 배수구 체크."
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
      label: "캣존·세탁",
      room: "발코니(캣존)",
      x: 207, y: 450, w: 45, h: 142,
      pinX: 230, pinY: 504,
      color: "#D27823",
      spec: "폭 127cm 비확장 · 상단 터닝도어 캣도어 + 고양이 존 + 하단 세탁·건조기",
      expertTip: "폭 1270mm로 통돌이(670)+건조기(670) 병렬 불가 → 직렬 앵글 스태킹 또는 건조기 확장방 분리 필수. 터닝도어 하부 패널 분할 캣도어 타공 + 결로 방지 탄성코트/단열 확인."
    }
  ];

  let state = null;
  let currentRole = localStorage.getItem(ROLE_KEY) || "husband";
  let currentRoomFilter = "전체";
  let currentPlanIndex = 0;
  let planZoom = 100;
  let showPins = true;
  let showArch = true;
  let showZoneTint = false;
  let selectedZoneId = "hallway";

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

    // Replace outdated north-room desk/bed briefing card if untouched
    const mergedBriefs = Array.isArray(loaded.briefingCards) ? deepClone(loaded.briefingCards) : deepClone(def.briefingCards);
    mergedBriefs.forEach((b, i) => {
      if (b.id === "brief-1" && (b.title || "").includes("북측 방")) {
        mergedBriefs[i] = deepClone(def.briefingCards[0]);
      }
    });

    return {
      ...def,
      ...loaded,
      briefingCards: mergedBriefs,
      requirements: mergedReqs,
      meetingQuestions: mergedQs,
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
          setSyncStatus("online", `실시간 동기화됨 · ${state.meta.updatedBy}`);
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
            setSyncStatus("online", `실시간 동기화 중 (${remote.meta?.updatedBy || "동기화"})`);
            return;
          }

          // Skip replacing while user actively typing in an input/textarea if remote came from self
          isApplyingRemote = true;
          state = mergeWithDefaults(remote);
          localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
          renderAll();
          checkPinOverlay();
          isApplyingRemote = false;

          const who = state.meta.updatedBy || "가족";
          setSyncStatus("online", `실시간 동기화 · 최근 수정: ${who}`);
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
    $("#heroSpec").textContent = state.meta.homeSpec || "전용 59㎡ (25평)";

    const dMoveOut = calcDday(state.meta.moveOutDate);
    const dWed = calcDday(state.meta.wedMeetingDate);
    const dMoveIn = calcDday(state.meta.moveInDate);

    $("#ddayGrid").innerHTML = `
      <div class="dday-box">
        <div class="dday-label">수·목 상담</div>
        <div class="dday-value">${esc(dWed.text)}</div>
        <div class="dday-date">${esc(dWed.sub)}</div>
      </div>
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
        renderInteractiveSvg(!!activePlan.mirrored);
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

  function renderInteractiveSvg(mirrored) {
    const svg = $("#planSvgOverlay");
    const mx = (x, w = 0) => (mirrored ? 923 - (x + w) : x);

    // 1) Architectural Layer (expansion dashed outlines + true-scale top-down furniture symbols)
    let archSvg = "";
    if (showArch) {
      // Common area exact wall-matched polygon (DO NOT annotate as interior room!)
      const evPts = [[526, 76], [618, 76], [618, 271], [526, 271], [526, 232], [489, 232], [489, 118], [526, 118]]
        .map(([px, py]) => `${mirrored ? 923 - px : px},${py}`)
        .join(" ");
      const evLabelX = mirrored ? 923 - 568 : 568;
      const stLabelX = mirrored ? 923 - 676 : 676;
      archSvg += `
        <g pointer-events="none" opacity="0.7">
          <polygon points="${evPts}" fill="#94A3B8" fill-opacity="0.08" stroke="#94A3B8" stroke-width="1.2" stroke-dasharray="4 4"/>
          <text x="${evLabelX}" y="176" text-anchor="middle" font-size="10" font-weight="700" fill="#64748B">공용부 (E/V 홀)</text>
          <text x="${stLabelX}" y="176" text-anchor="middle" font-size="10" font-weight="700" fill="#64748B">공용 계단실</text>
        </g>
      `;

      // Expansion 3 zones (thin crisp dashed architectural border, no heavy box)
      [
        [207, 179, 168, 112],
        [187, 297, 245, 147],
        [452, 486, 165, 106]
      ].forEach(([x, y, w, h]) => {
        const rx = mx(x, w);
        archSvg += `<rect x="${rx}" y="${y}" width="${w}" height="${h}" fill="#2563AF" fill-opacity="0.05" stroke="#2563AF" stroke-width="1.8" stroke-dasharray="6 3" pointer-events="none"/>`;
      });

      // Sliding middle door at entryway-to-hallway boundary (x=502, y=314..366)
      const doorX = mirrored ? 923 - 502 : 502;
      // Hallway wall mirror line on bottom wall (y=364, x=440..496)
      const mirX = mx(440, 56);
      // Living room TV semi-recessed + console cabinet beside turning door (y=434..443)
      const cabX = mx(256, 18);
      const tvX = mx(284, 72);
      // Kitchen Fridge (x=573, y=373, w=44, h=29)
      const frX = mx(573, 44);
      // Kitchen <-> Room2 storage partition wall (replaces sliding door: x=482..568, y=486, h=20)
      const pwX = mx(482, 86);
      // Hidden closets: (1) north-bath corner x=379..427, y=236..256  (2) master-bath front x=389..448, y=486..501
      const hc1X = mx(379, 48);
      const hc2X = mx(389, 59);
      // Master balcony cat door (y=445) & washer/dryer (y=544)
      const cdX = mx(210, 39);
      const wdX = mx(209, 40);

      archSvg += `
        <g pointer-events="none">
          <!-- 현관쪽 슬라이드 중문선 -->
          <line x1="${doorX}" y1="315" x2="${doorX}" y2="365" stroke="#C84B31" stroke-width="4.5" stroke-linecap="round"/>
          <!-- 복도 하단 벽면 거울 라인 -->
          <line x1="${mirX}" y1="364" x2="${mirX + 56}" y2="364" stroke="#0EA5E9" stroke-width="3.5" stroke-linecap="round"/>
          <!-- 거실 TV 반매립 + 옆 게임기 수납장 -->
          <rect x="${cabX}" y="424" width="18" height="18" rx="2" fill="#B67B52" fill-opacity="0.35" stroke="#7A4E2D" stroke-width="1.3"/>
          <line x1="${tvX}" y1="440" x2="${tvX + 72}" y2="440" stroke="#2F2A24" stroke-width="4" stroke-linecap="round"/>
          <!-- 냉장고 -->
          <rect x="${frX}" y="373" width="44" height="29" rx="2" fill="#3E7B5B" fill-opacity="0.25" stroke="#28593F" stroke-width="1.4"/>
          <text x="${frX + 22}" y="391" text-anchor="middle" font-size="9" font-weight="700" fill="#1F4A33">냉장고</text>
          <!-- 주방↔침실2 수납 겸용 가벽 -->
          <rect x="${pwX}" y="486" width="86" height="20" rx="2" fill="#B67B52" fill-opacity="0.32" stroke="#7A4E2D" stroke-width="1.4"/>
          <text x="${pwX + 43}" y="499" text-anchor="middle" font-size="8.5" font-weight="700" fill="#5A361C">수납 가벽</text>
          <!-- 히든도어 수납장 2곳 (북측방 옆 기존장 + 부부욕실 앞 슬림장 검토) -->
          <rect x="${hc1X}" y="236" width="48" height="20" rx="2" fill="#8A5430" fill-opacity="0.32" stroke="#5A361C" stroke-width="1.3"/>
          <text x="${hc1X + 24}" y="249" text-anchor="middle" font-size="7.5" font-weight="700" fill="#3E2513">히든장1</text>
          <rect x="${hc2X}" y="486" width="59" height="15" rx="2" fill="#8A5430" fill-opacity="0.22" stroke="#5A361C" stroke-width="1.2" stroke-dasharray="3 2"/>
          <text x="${hc2X + 29.5}" y="496.5" text-anchor="middle" font-size="7.5" font-weight="700" fill="#3E2513">히든장2?</text>
          <!-- 터닝도어 캣도어 & 세탁/건조기 -->
          <rect x="${cdX}" y="445" width="39" height="8" rx="2" fill="#D27823" stroke="#7A3E0A" stroke-width="1.1"/>
          <rect x="${wdX}" y="544" width="40" height="44" rx="3" fill="#3E7B5B" fill-opacity="0.25" stroke="#28593F" stroke-width="1.4"/>
          <text x="${wdX + 20}" y="564" text-anchor="middle" font-size="8.5" font-weight="700" fill="#1F4A33">세탁</text>
          <text x="${wdX + 20}" y="575" text-anchor="middle" font-size="8.5" font-weight="700" fill="#1F4A33">건조</text>
        </g>
      `;
    }

    // 2) Interactive Click Zones + Clean Numbered Pins
    const zonesSvg = PLAN_ZONES.map((z) => {
      const zx = mx(z.x, z.w);
      const zy = z.y;
      const px = mirrored ? 923 - z.pinX : z.pinX;
      const py = z.pinY;
      const isSel = selectedZoneId === z.id;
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
        ? `<polygon class="zone-rect" points="${z.points.map(([ptx, pty]) => `${mirrored ? 923 - ptx : ptx},${pty}`).join(" ")}"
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

    svg.innerHTML = archSvg + zonesSvg;
  }

  function renderPlanInspector() {
    const box = $("#planInspector");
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
              req.refUrl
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
          </td>
          <td><input class="num-input" style="${styleA}" type="number" min="0" data-qt-id="${esc(row.id)}" data-qt-field="amountA" value="${a || ""}" placeholder="0" /></td>
          <td><input class="num-input" style="${styleB}" type="number" min="0" data-qt-id="${esc(row.id)}" data-qt-field="amountB" value="${b || ""}" placeholder="0" /></td>
          <td><button class="btn btn-sm" style="padding:2px 6px;color:var(--text-muted);" data-del-qt="${esc(row.id)}" type="button">×</button></td>
        </tr>
      `;
      })
      .join("");
  }

  // TAB 4: Budget & Materials
  function renderBudgetAndMaterials() {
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
        <span class="${c.done ? "done-text" : ""}" style="flex:1;font-size:14px;">${esc(c.text)}</span>
        <button class="btn btn-sm" style="color:var(--text-muted);padding:2px 6px;" data-del-ck="${esc(c.id)}" type="button">×</button>
      </div>
    `
      )
      .join("");
  }

  function renderRoleButtons() {}

  function renderAll() {
    renderBriefing();
    renderRooms();
    renderCompare();
    renderBudgetAndMaterials();
    renderSchedule();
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
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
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
      const zoneEl = e.target.closest("[data-zone-id]");
      if (!zoneEl) return;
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
          <label class="field-label">수요일 업체 상담일</label>
          <input id="mWedDate" class="input" type="date" value="${esc(state.meta.wedMeetingDate || "")}" />
        </div>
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
            state.meta.wedMeetingDate = box.querySelector("#mWedDate").value;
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
              summary: box.querySelector("#bSummary").value.trim()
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

    $("#addChecklistBtn").addEventListener("click", () => {
      const text = prompt("체크리스트 항목을 입력하세요");
      if (!text || !text.trim()) return;
      state.checklists.push({ id: uid("ck"), text: text.trim(), done: false });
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

    // Settings Modal
    $("#openSettingsBtn").addEventListener("click", () => {
      const cfg = getActiveFirebaseConfig();
      $("#firebaseConfigInput").value = cfg ? JSON.stringify(cfg, null, 2) : "";
      $("#pinSettingInput").value = state.meta.pinCode || "";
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
