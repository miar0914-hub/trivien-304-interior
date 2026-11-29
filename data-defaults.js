// 창원 트리비앙 221동 304호 (25평 / 전용 59㎡) 초기 기본 데이터
window.DEFAULT_PROJECT_DATA = {
  meta: {
    homeTitle: "창원 트리비앙 221동 304호",
    homeSpec: "전용 59㎡ (25평) · 좌우 대칭 구조",
    moveOutDate: "",
    wedMeetingDate: "",
    thuMeetingDate: "",
    moveInDate: "",
    pinCode: "",
    updatedAt: null,
    updatedBy: "초기 세팅"
  },

  briefingCards: [
    {
      id: "brief-1",
      icon: "🚪",
      title: "전실·복도 & 수납 가벽 핵심 구조",
      tag: "확정 방향",
      summary: "넓은 전실(띄움신발장·벤치·분리수거·우산함) → 현관쪽 패브릭 슬라이드 중문 → 복도(풀하이트 외투 붙박이 + 벽면 거울) / 주방↔침실2 미닫이 철거 후 수납 겸용 가벽."
    },
    {
      id: "brief-2",
      icon: "🧺",
      title: "안방 발코니 (폭 127cm) 세탁·건조기 솔루션",
      tag: "미팅 협의",
      summary: "통돌이(67)+건조기(67)=134cm로 병렬 불가. [대안1] 통돌이 전용 앵글 직렬 스태킹 vs [대안2] 건조기만 확장방(드레스룸) 가구 매립."
    },
    {
      id: "brief-3",
      icon: "🐱",
      title: "고양이 화장실 존 & 캣도어 타공",
      tag: "필수 포인트",
      summary: "안방 발코니 잔여 70% 공간을 고양이 화장실 사막화 방지 존으로 활용. 거실↔안방 발코니 터닝도어 하단 캣도어(Pet Door) 타공 가능 여부 확인 필수."
    },
    {
      id: "brief-4",
      icon: "⚖️",
      title: "싱크대 음식물 처리기 검토",
      tag: "관리실 확인",
      summary: "분쇄기는 환경부 인증(80% 수거)만 합법이며 저층/공용배관 역류 위험으로 아파트 금지 여부 관리사무소 사전 확인 필요 (미생물/열풍 건조기 대안)."
    }
  ],

  floorplans: [
    {
      id: "interactive",
      label: "🗺️ 인터랙티브 (원본)",
      src: "assets/clean-orig-304.png?v=12",
      interactive: true,
      mirrored: false,
      flipY: false,
      desc: "각 공간 핀이나 특수 시공 포인트를 누르면 메모와 레퍼런스 사진이 바로 열립니다."
    },
    {
      id: "interactive-mirror",
      label: "↔️ 좌우대칭",
      src: "assets/clean-mirror-304.png?v=12",
      interactive: true,
      mirrored: true,
      flipY: false,
      desc: "좌우반전 구조 + 정방향 치수 · 모든 공간 및 특수 포인트 클릭 가능"
    },
    {
      id: "interactive-flip-v",
      label: "↕️ 상하반전",
      src: "assets/clean-flip-v-304.png?v=12",
      interactive: true,
      mirrored: false,
      flipY: true,
      desc: "상하반전 구조 + 정방향 치수 · 모든 공간 및 특수 포인트 클릭 가능"
    }
  ],

  // 공간별 부부 합의 보드 (도면 클릭 시 실시간 연동)
  requirements: [
    {
      id: "req-1",
      room: "전실·현관",
      title: "넓은 전실 · 슬라이드 중문 (위치: 현관 쪽 / 패브릭 유리 선호 vs 간살)",
      priority: "must",
      status: "discussing",
      husbandNote: "중문 위치는 거실 쪽이 아닌 '현관 쪽(복도 앞)'으로 구상 중. 슬라이드 중문으로 패브릭 유리 vs 간살 고민 중 (현재 패브릭 선호). 고양이 고려해 상부 레일(하부 무레일) 여부 및 샘플 확인 필요.",
      wifeNote: "",
      refUrl: "https://m.blog.naver.com/tterya/223659121990",
      images: []
    },
    {
      id: "req-1b",
      room: "전실·현관",
      title: "전실 맞춤 수납장 (띄움시공·분리수거함·우산함·높이조절 선반) + 현관 벤치",
      priority: "must",
      status: "agreed",
      husbandNote: "1) 신발장 하부 띄움시공 (+ 하부 간접센서등 검토)\n2) 분리수거함 외부 노출 없이 수납장 내부 매립\n3) 장우산 보관함 공간 확보\n4) 수납장 내부 높이 조절 가능한 이동식 선반(다보)\n5) 앉아서 신발 신을 수 있는 벤치형 구성 필수",
      wifeNote: "",
      refUrl: "",
      images: []
    },
    {
      id: "req-1c",
      room: "복도",
      title: "복도 구성 · 한쪽 풀하이트 붙박이(외투장) + 반대쪽 벽 거울",
      priority: "must",
      status: "agreed",
      husbandNote: "중문이 현관 쪽에 있어 복도를 실내처럼 활용 가능.\n- 복도 한쪽 수납장: 기존 구조대로 천장까지 꽉 차는 풀하이트 붙박이장 (반장 X, 매립선반 X, 외투 보관 가능하게 길게!)\n- 복도 반대쪽 벽면: 벽부착 거울 (레퍼런스 2종: 타원형 대형 거울 vs 프레임리스 매립 풀하이트 거울)\n- 스타일러는 깊이(약 65cm) 때문에 복도 불가 가능성 높음 → 실측 후 안 되면 드레스룸/작은방 배치",
      wifeNote: "",
      refUrl: "",
      images: [
        "assets/ref-hallway-overall.jpg",
        "assets/ref-hallway-mirror.jpg"
      ]
    },
    {
      id: "req-living-tv",
      room: "거실",
      title: "TV 반매립 + 옆 세로 수납장(플스·스위치·셋탑 매립) + 터닝도어 펫도어",
      priority: "must",
      status: "agreed",
      husbandNote: "레퍼런스 사진처럼 거실장 없이 깔끔하게:\n1) 아트월 TV 반매립 시공\n2) 터닝도어 옆 코너에 세로형 키큰 수납장 제작 → PS5·닌텐도 스위치·셋탑박스·공유기 수납\n   *상담 체크: 수납장↔TV 뒤 굵은 CD관(HDMI 통과용) 매립 + 내부 콘센트·랜선 + PS5 발열 대비 통풍 타공\n3) 옆 베란다(세탁실/캣존) 터닝도어 하단에 고양이 펫도어(캣도어) 타공 필수 (하부 패널 분할 or 유리 공장 타공 확인)",
      wifeNote: "",
      refUrl: "",
      images: [
        "assets/ref-living-tv-console.jpg"
      ]
    },
    {
      id: "req-2",
      room: "거실",
      title: "거실 벽면 디자인 · 웜 스톤 질감 세로 음각 라인 월패널(필름) & 3무/라운드",
      priority: "nice",
      status: "discussing",
      husbandNote: "레퍼런스 사진 2종처럼 웜 베이지·아이보리 스톤 질감 벽면 + 세로 음각 포인트 라인 + 코너 라운드 + 3무 인테리어 희망.\n*장점: 필름/월패널 마감은 고양이 스크래치 방어에도 유리! 예산 대비 시공 범위(거실 전체 vs 아트월 중심) 견적 비교 필요.",
      wifeNote: "",
      refUrl: "",
      images: [
        "assets/ref-living-wall-1.jpg",
        "assets/ref-living-wall-2.jpg"
      ]
    },
    {
      id: "req-3",
      room: "거실",
      title: "곡선 우물천장 간접조명 + 매립 마그네틱 조명 + 시스템에어컨 (실링팬 X)",
      priority: "must",
      status: "discussing",
      husbandNote: "- 천장 디자인: 레퍼런스처럼 곡선(라운드) 우물천장 + 간접등 + 매립 마그네틱 레일조명 + 다운라이트\n- 실링팬: ❌ 안 함\n- 시스템에어컨: ⭕ 설치 확정 (위치 및 대수 고민 중)\n  *상담 체크: 3대(거실·안방·북측방) vs 4대(+침실2) 견적/실외기 용량/천장 단내림 및 드레인 가능 여부 확인",
      wifeNote: "",
      refUrl: "",
      images: [
        "assets/ref-living-ceiling.jpg"
      ]
    },
    {
      id: "req-living-hidden",
      room: "거실",
      title: "거실 코너 2곳 히든도어 수납장 (북측방 옆 기존장 + 부부욕실 앞 슬림장 검토)",
      priority: "nice",
      status: "discussing",
      husbandNote: "1) 북측방↔공용욕실 사이 (폭 120cm, 기존 붙박이 자리): ⭕ 100% 가능!\n   - 레퍼런스처럼 거실 벽과 동일 스톤 필름 + 손잡이 없는 푸시래치 히든도어 마감\n   - 내부 콘센트 1구 인입 시 무선청소기 충전장으로 활용 최고\n2) 부부욕실 앞 코너 (폭 148cm, 깊이 약 132cm): ⭕ 깊이 30~40cm 슬림 히든장 가능!\n   - 안방 문이 안쪽으로 열려 문 간섭은 없으나, 주 동선 90cm 확보 & 침실2 새 출입구 위치 고려해 실측 시 깊이(30~40cm) 최종 체크 (하부 로봇청소기장 검토)",
      wifeNote: "",
      refUrl: "",
      images: [
        "assets/ref-hidden-closet.jpg"
      ]
    },
    {
      id: "req-4",
      room: "주방·보조주방",
      title: "주방 베란다 확장(냉장고 배치) + 싱크대 기존위치 유지 + 식세기 3안 고민",
      priority: "must",
      status: "discussing",
      husbandNote: "1) 주방 베란다: 확장 희망 (확장 공간에 냉장고 배치, 단 싱크대 위치까지 창가로 옮기지는 않고 기존 벽면 유지)\n   *상담 체크: 기존 보일러실 독립 도어 구획(소음·안전·법규) + 외벽 단열/이중창/난방 배관 연장\n2) 식기세척기 3가지 고민 중:\n   - ① 현재 사용 중인 카운터탑 식세기 유지 (상판 급배수 타공 위치)\n   - ② 밀레 식세기 구매 후 '단올림' 시공 (키큰장/미들장 매립, 싱크볼과 급배수 거리·전용콘센트 확인)\n   - ③ 일반 싱크대 하부 빌트인 (상판 높이·걸레받이 스펙 확인)\n3) 톤앤매너: 레퍼런스처럼 웜 화이트/우드 하부장·라운드 마감·상부장 하부 간접등 참고",
      wifeNote: "",
      refUrl: "",
      images: [
        "assets/ref-kitchen-1.jpg",
        "assets/ref-kitchen-2.jpg",
        "assets/ref-kitchen-3.jpg",
        "assets/ref-room2-closet-wall.jpg"
      ]
    },
    {
      id: "req-5",
      room: "안방",
      title: "안방 기존 붙박이장 철거 후 재설치 + ㄱ자 간접등박스 + 침대 맞춤 콘센트",
      priority: "must",
      status: "agreed",
      husbandNote: "1) 기존 안방 붙박이장 철거 후 신규 붙박이장 재설치 (슬림 서라운딩/무몰딩 톤 통일)\n2) 천장 간접등박스는 붙박이장 깊이(600~650mm) 고려해 ㄱ자 시공\n3) 침대 프레임 사이즈 확정 후 양쪽 사이드 스위치·콘센트 높이 맞춤 지정",
      wifeNote: "",
      refUrl: "",
      images: []
    },
    {
      id: "req-6",
      room: "북측방",
      title: "북측방 기존 붙박이장 완전 철거",
      priority: "must",
      status: "agreed",
      husbandNote: "현재 있는 북측방 기존 붙박이장 완전 철거 후 바닥·벽면 깔끔하게 마감 (확장부 단열·샷시·조명·콘센트 확인).",
      wifeNote: "",
      refUrl: "",
      images: []
    },
    {
      id: "req-7",
      room: "확장방(드레스룸)",
      title: "주방↔침실2 미닫이 철거 → 수납 겸용 가벽(붙박이장 벽) + 드레스룸 구성",
      priority: "must",
      status: "agreed",
      husbandNote: "1) 주방과 침실2 사이 기존 미닫이문을 철거하고 가벽 시공 시, 레퍼런스처럼 '가벽 자체를 수납장(붙박이장)'으로 짜서 공간 분리 + 수납 동시 해결!\n   *상담 체크: 가구 뒷판 방음 보강(차음/흡음재), 주방 식탁 의자 통로(900mm+) 확보 기준선, 출입구(포켓/여닫이) 문틀 옆 스위치 & 주방쪽 식탁 콘센트 배선\n2) 건조기 매립(안방 발코니 스태킹 vs 침실2 분리) & 스타일러 배치 함께 검토",
      wifeNote: "",
      refUrl: "",
      images: [
        "assets/ref-room2-closet-wall.jpg"
      ]
    },
    {
      id: "req-8",
      room: "욕실",
      title: "공용욕실: 욕조 철거 → 좌식+입식 겸용 샤워존(파티션 구분) / 부부욕실: 컨디션 확인",
      priority: "must",
      status: "discussing",
      husbandNote: "1) 공용욕실: 기존 욕조 ❌ 철거!\n   - 레퍼런스처럼 앉아서도(좌식), 서서도(입식) 씻을 수 있는 샤워 공간 구성 (조적 벤치 + 높이조절 슬라이드바 수전 + 샤워부스 내 원형 거울)\n   - 샤워공간 ↔ 세면대 구획 필수 (유리 파티션 vs 조적벽/하프조적 중 고민 중)\n   *상담 체크: 조적 벤치(높이 40~45cm, 물빠짐 미세구배, 2차 방수 철저), 샤워 단차·트렌치 유가, 600각 타일·졸리컷\n2) 안방 부부욕실: 최근에 없앴다가 다시 새로 만들었다고 함 → 퇴거 후 실측 시 실제 컨디션(방수·타일·도기 상태) 확인 후 부분 리폼(예산 절감) vs 전체 통일 결정",
      wifeNote: "",
      refUrl: "",
      images: [
        "assets/ref-bath-sit-shower.jpg"
      ]
    },
    {
      id: "req-9",
      room: "발코니(캣존)",
      title: "안방 발코니 캣존 + 터닝도어 하단 펫도어 타공 + 단열/탄성코트",
      priority: "must",
      status: "agreed",
      husbandNote: "거실↔안방 발코니(세탁실) 터닝도어 하단 고양이 펫도어(캣도어) 타공 필수.\n- 전체 유리 터닝도어는 현장 타공 불가하므로 하부 패널 분할 제작 또는 강화유리 공장 타공 가능 여부 상담 필요\n- 단열 유지 및 냄새 차단, 탄성코트 마감 체크",
      wifeNote: "",
      refUrl: "",
      images: [
        "assets/ref-living-tv-console.jpg"
      ]
    }
  ],

  // 수·목 인테리어 업체 2곳 비교 (중립 표기, 사용자가 미팅 후 직접 이름 입력)
  companies: {
    A: {
      label: "업체 A (수요일)",
      name: "",
      manager: "",
      phone: "",
      visitTime: "이번 주 수요일",
      summary: "",
      husbandScore: 0,
      wifeScore: 0,
      memo: "",
      photos: []
    },
    B: {
      label: "업체 B (목요일)",
      name: "",
      manager: "",
      phone: "",
      visitTime: "이번 주 목요일",
      summary: "",
      husbandScore: 0,
      wifeScore: 0,
      memo: "",
      photos: []
    }
  },

  // 미팅 필수 질문지
  meetingQuestions: [
    {
      id: "q-1",
      category: "구조/창호",
      question: "샷시 교체 추천 범위(전체 vs 외창) 및 추천 브랜드·유리 스펙(로이유리 등)은?",
      answerA: "",
      answerB: ""
    },
    {
      id: "q-2",
      category: "캣존/도어",
      question: "거실↔안방 발코니 터닝도어 하단에 고양이 캣도어(Pet Door) 타공 시공이 가능한가요?",
      answerA: "",
      answerB: ""
    },
    {
      id: "q-3",
      category: "발코니/세탁",
      question: "안방 발코니(폭 127cm) 통돌이+건조기 직렬 랙 vs 확장방 건조기 매립 중 추천 및 배수·전기 작업은?",
      answerA: "",
      answerB: ""
    },
    {
      id: "q-4",
      category: "마감/목공",
      question: "3무 인테리어(무몰딩·무걸레받이·무문선) 및 라운드 목공 추가 시 예상 비용 증가 폭은?",
      answerA: "",
      answerB: ""
    },
    {
      id: "q-5",
      category: "단열/설비",
      question: "확장 구간 난방 배관 연결 및 결로 방지 단열 공법(아이소핑크 두께 등)은 어떻게 진행하나요?",
      answerA: "",
      answerB: ""
    },
    {
      id: "q-6",
      category: "주방/식세기",
      question: "주방 베란다 확장(보일러실 독립 구획·단열·냉장고 배치) 및 밀레 식세기 '단올림' 급배수 시공 가능 여부는?",
      answerA: "",
      answerB: ""
    },
    {
      id: "q-6b",
      category: "욕실",
      question: "공용욕실 욕조 철거 후 좌식+입식 겸용 샤워존(조적 벤치·방수·유리 vs 조적 파티션) 시공 및 600각 졸리컷 견적은?",
      answerA: "",
      answerB: ""
    },
    {
      id: "q-7",
      category: "냉난방/전기",
      question: "트리비앙 25평 기준 시스템에어컨(몇 대 가능?) + 실링팬 보강 및 북측방 콘센트 증설 가능 여부는?",
      answerA: "",
      answerB: ""
    },
    {
      id: "q-8",
      category: "비용/포함범위",
      question: "철거·폐기물·양중·승강기 보양·입주청소·관리실 동의서 대행이 견적에 포함인가요, 별도인가요?",
      answerA: "",
      answerB: ""
    },
    {
      id: "q-9",
      category: "일정/AS",
      question: "예상 총 공사 기간, 계약금/중도금/잔금 비율, 실내건축면허 보유 및 하자보수(A/S) 기간·방식은?",
      answerA: "",
      answerB: ""
    }
  ],

  // 공정별 견적 비교 (단위: 만원)
  quotes: [
    { id: "qt-1", category: "철거 / 폐기물 / 보양", amountA: 0, amountB: 0, note: "" },
    { id: "qt-2", category: "샷시 / 창호 / 터닝도어", amountA: 0, amountB: 0, note: "" },
    { id: "qt-3", category: "설비 / 방수 / 단열 / 확장", amountA: 0, amountB: 0, note: "" },
    { id: "qt-4", category: "목공 (3무·천장·라운드·중문)", amountA: 0, amountB: 0, note: "" },
    { id: "qt-5", category: "전기 / 조명 / 실링팬", amountA: 0, amountB: 0, note: "" },
    { id: "qt-6", category: "시스템에어컨 (별도/포함)", amountA: 0, amountB: 0, note: "" },
    { id: "qt-7", category: "타일 / 욕실 (2개소)", amountA: 0, amountB: 0, note: "" },
    { id: "qt-8", category: "도배 / 바닥(강마루·장판)", amountA: 0, amountB: 0, note: "" },
    { id: "qt-9", category: "필름 / 탄성코트 / 도장", amountA: 0, amountB: 0, note: "" },
    { id: "qt-10", category: "주방 싱크대 / 붙박이·가구", amountA: 0, amountB: 0, note: "" },
    { id: "qt-11", category: "기타 (감리·청소·부대비용)", amountA: 0, amountB: 0, note: "" }
  ],

  // 2단계: 예산 트래커 (단위: 만원)
  budget: {
    targetTotal: 5000,
    items: [
      { id: "bg-1", group: "인테리어", name: "인테리어 본공사 (견적 확정 후 연동)", planned: 3800, actual: 0, paid: false },
      { id: "bg-2", group: "인테리어", name: "시스템에어컨 (별도 발주 시)", planned: 350, actual: 0, paid: false },
      { id: "bg-3", group: "가전·가구", name: "가전 (식세기·건조기·냉장고 등 추가분)", planned: 400, actual: 0, paid: false },
      { id: "bg-4", group: "가전·가구", name: "가구 (거실·침실 등 추가 가구)", planned: 250, actual: 0, paid: false },
      { id: "bg-5", group: "부대비용", name: "포장이사 + 입주청소 + 관리실 예치금", planned: 200, actual: 0, paid: false }
    ]
  },

  // 2단계: 자재 품번 아카이브
  materials: [
    { id: "mat-1", part: "벽지 (거실/방)", brand: "", model: "", color: "웜 화이트/베이지 스톤 톤", location: "전체", note: "실크벽지 품번 기록 예정", image: "" },
    { id: "mat-2", part: "바닥재 (강마루)", brand: "", model: "", color: "내추럴 라이트 우드 / 그레이지", location: "거실·방 전체", note: "광폭 강마루 여부", image: "" },
    { id: "mat-3", part: "인테리어 필름", brand: "", model: "", color: "매트 화이트 / 우드 포인트", location: "문·문틀·수납장", note: "", image: "" },
    { id: "mat-4", part: "주방 상판 & 도어", brand: "", model: "", color: "아이보리 상판 + 우드 하부장", location: "주방", note: "인조대리석 vs 칸스톤", image: "" },
    { id: "mat-5", part: "욕실/현관 타일", brand: "", model: "", color: "600각 베이지 포세린", location: "현관·공용/안방 욕실", note: "졸리컷 & 줄눈 색상 기록", image: "" },
    { id: "mat-6", part: "샷시 / 창호", brand: "", model: "", color: "화이트 / 내부 필름", location: "외창·내창·터닝도어", note: "유리 두께(24T/26T) 및 로이 여부", image: "" }
  ],

  // 일정 타임라인
  timeline: [
    { id: "tl-1", title: "인테리어 업체 A 방문 상담", date: "", done: false, note: "수요일 방문 예정" },
    { id: "tl-2", title: "인테리어 업체 B 방문 상담", date: "", done: false, note: "목요일 방문 예정" },
    { id: "tl-3", title: "견적 비교 및 최종 업체 계약", date: "", done: false, note: "공정표·자재 스펙 계약서 명시" },
    { id: "tl-4", title: "기존 입주자 퇴거 & 현장 정밀 실측", date: "", done: false, note: "퇴거일 확정 시 날짜 입력" },
    { id: "tl-5", title: "관리사무소 공사 신고 & 주민 동의서", date: "", done: false, note: "보양비·소음 시간 확인" },
    { id: "tl-6", title: "철거 및 인테리어 착공", date: "", done: false, note: "" },
    { id: "tl-7", title: "준공 점검(하자 체크) & 입주청소", date: "", done: false, note: "" },
    { id: "tl-8", title: "304호 이사 및 입주 🎉", date: "", done: false, note: "" }
  ],

  // 사전/관리사무소 체크리스트
  checklists: [
    { id: "ck-1", text: "관리사무소: 음식물 분쇄기 설치 허용/금지 규정 확인", done: false },
    { id: "ck-2", text: "관리사무소: 인테리어 공사 신고서·주민동의서·승강기 보양비 확인", done: false },
    { id: "ck-3", text: "관리사무소: 소음 공사 가능 요일 및 시간대 확인", done: false },
    { id: "ck-4", text: "실측 시 체크: 안방 발코니 실제 유효 폭(127cm)·수도꼭지/배수구 위치", done: false },
    { id: "ck-5", text: "실측 시 체크: 천장 속 공간(시스템에어컨 배관·드레인 높이)", done: false },
    { id: "ck-6", text: "기존 가전 사이즈 정리: 통돌이 세탁기·건조기·냉장고·식세기 모델명", done: false }
  ]
};
