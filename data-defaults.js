// 창원 트리비앙 221동 304호 (25평 / 전용 59㎡) 초기 기본 데이터
window.DEFAULT_PROJECT_DATA = {
  meta: {
    homeTitle: "창원 트리비앙 221동 304호",
    homeSpec: "전용 59㎡ (25평)",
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
      id: "brief-v2-1",
      icon: "🚪",
      title: "전실 · 복도 핵심 구조",
      tag: "확정 방향",
      summary: "넓은 전실(띄움 신발장·벤치·분리수거·우산함·현관 콘센트) → 현관쪽 패브릭 슬라이드 중문 → 복도(풀하이트 외투 붙박이 + 벽면 거울, 깊이 따라 매립선반 검토)."
    },
    {
      id: "brief-v2-2",
      icon: "🛋️",
      title: "거실 · 천장 · 바닥 & 에어컨",
      tag: "상담 핵심",
      summary: "TV 반매립(안방벽+옆 게임기 수납장 vs 북측방 기둥 사이 검토) / 곡선 우물천장·마그네틱 조명 / 실링팬 ❌ · 시스템에어컨(2·3·4대 비교) / 바닥 3.2T+ 장판 vs 마루 · 코너 히든장 2곳."
    },
    {
      id: "brief-v2-3",
      icon: "🍳",
      title: "주방 확장 & 침실2 수납 가벽",
      tag: "확정 방향",
      summary: "주방 베란다 확장(냉장고 배치·싱크대 기존 벽 유지·보일러실 독립 구획) / 식세기 3안(카운터탑 vs 밀레 단올림 vs 하부) / 주방↔침실2 미닫이 철거 후 수납 겸용 가벽."
    },
    {
      id: "brief-v2-4",
      icon: "🛁",
      title: "욕실(욕조 타일마감) & 방 붙박이",
      tag: "상담 핵심",
      summary: "공용욕실: 아크릴/SMC 욕조 + 600각 포세린 타일 에이프런 마감(조적 느낌·작은 모자이크 타일 X) + 전동댐퍼 환풍기 / 부부욕실: 퇴거 후 컨디션 확인 / 안방 붙박이 철거 후 재설치, 북측방 붙박이 완전 철거."
    },
    {
      id: "brief-v2-5",
      icon: "🧺",
      title: "안방 발코니(세탁실) & 북측방 리터로봇4",
      tag: "확정 방향",
      summary: "안방 발코니: LG 워시콤보+미니워시(하단 소형 통돌이 일체형 · 70×83×135cm · 슬림수전 교체·단독 콘센트) + 세라믹 탄성코트 (터닝도어 펫도어 ❌ 미시공!). 리터로봇4는 북측방 내부 배치."
    },
    {
      id: "brief-v2-6",
      icon: "🪟",
      title: "샷시 · 설비 · 1차 가견적 확인",
      tag: "실측/견적",
      summary: "샷시는 1/27 퇴거 후 상태 보고 교체 vs 보수 최종 결정(포함/제외 2버전 가견적 요청) / 화장실 바닥 난방 · 스마트 스위치 중성선 · 각방 난방제어 가능 여부 확인."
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
      label: "↔️ 좌우반전",
      src: "assets/clean-mirror-304.png?v=12",
      interactive: true,
      mirrored: true,
      flipY: false,
      desc: "좌우반전 도면 + 정방향 치수 · 모든 공간 및 특수 포인트 클릭 가능"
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
      title: "전실 맞춤 수납장 (띄움시공·분리수거함·우산함·이동식 선반) + 현관 벤치",
      priority: "must",
      status: "agreed",
      husbandNote: "1) 신발장 하부 띄움시공 + 하부 간접센서등 + 현관 콘센트 설치\n2) 분리수거함 외부 노출 없이 수납장 내부 매립 + 장우산 보관함 + 높이조절 선반(다보)\n3) 앉아서 신발 신는 벤치형 구성 필수\n4) 디딤석 넓이 최소 45cm 이상 확보 / 현관 벽체는 도배 대신 필름이나 타일 마감(청소 유리)",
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
      title: "TV 반매립 + 옆 세로 수납장(플스·스위치·셋탑 매립)",
      priority: "must",
      status: "agreed",
      husbandNote: "레퍼런스 사진처럼 거실장 없이 깔끔하게:\n1) 아트월 TV 반매립 시공\n2) 터닝도어 옆 코너에 세로형 키큰 수납장 제작 → PS5·닌텐도 스위치·셋탑박스·공유기 수납\n   *상담 체크: 수납장↔TV 뒤 굵은 CD관(HDMI 통과용) 매립 + 내부 콘센트·랜선 + PS5 발열 대비 통풍 타공\n3) 발코니 터닝도어는 펫도어 없이 일반 단열 터닝도어로 깔끔하게 시공!",
      wifeNote: "",
      refUrl: "",
      images: [
        "assets/ref-living-tv-console.jpg"
      ]
    },
    {
      id: "req-living-tv-alt",
      room: "거실",
      title: "[배치 대안] 거실 TV 방향 반전 · 북측방 벽 기둥 사이 TV 반매립 검토",
      priority: "nice",
      status: "discussing",
      husbandNote: "안방 벽 대신 맞은편(북측방 쪽) 뽈록 튀어나온 양쪽 기둥 사이 공간에 TV 반매립 + 셋탑·게임기 매립하는 배치 대안 고민 중!\n- 장점: ① 기존 기둥 깊이(약 15~25cm)를 그대로 활용해 거실 면적 손실 없이 반매립·기기 매립 가능 (기존 콘센트·인터넷 단자도 이 벽면에 있음!) ② 맞은편 안방 벽(321cm)에 대형 소파 배치 가능\n- 실측·상담 체크: ① 양쪽 기둥 사이 실제 유효 폭(약 230~260cm 예상, 65~85인치 TV 크기 매칭) ② PS5 발열 대비 통풍 매립 공간(하부 슬림 플랩장 or 측면장) ③ 소파를 안방 벽에 둘 때 좌측 발코니 터닝도어 열림 반경 간섭 여부 체크",
      wifeNote: "",
      refUrl: "",
      images: [
        "assets/ref-living-tv-pillar.png"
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
      title: "주방 베란다 확장(냉장고 배치) + 싱크대 스펙 + 식세기 3안 고민",
      priority: "must",
      status: "discussing",
      husbandNote: "1) 주방 베란다: 확장 희망 (냉장고 배치, 싱크대는 기존 벽면 유지, 기존 보일러실 독립 구획 + 단열/이중창/난방 연장)\n2) 식기세척기 3안 고민: ① 기존 카운터탑 유지 vs ② 밀레 단올림 시공 vs ③ 하부 빌트인 (가구 크기·급배수·전용콘센트 사전 설계)\n3) 주방 핵심 스펙:\n   - 싱크볼: 언더싱크볼 ⭕ (인셋 ❌), 코팅 + 프레스 R값 제품 / 수전: 누수 방지 고급 수전\n   - 상판: 12T 세라믹 선택 시 깨짐 방지 하부 합판 보강대 필수\n   - 후드: 흡입력 좋은 제품 + 아파트 피트 배관 옆 유지(무리한 이동 X)\n   - 인덕션: 쇼트(Schott) 유리 적용 제품(디트리쉬 or 국내 브랜드)",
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
      title: "북측방 기존 붙박이장 철거 + 리터로봇4(고양이 화장실) 배치",
      priority: "must",
      status: "agreed",
      husbandNote: "1) 현재 있는 북측방 기존 붙박이장 완전 철거 후 바닥·벽면 깔끔하게 마감 (확장부 단열·샷시·조명·콘센트 확인)\n2) 고양이 자동 화장실(리터로봇4, 56×68×75cm)을 발코니가 아닌 북측방 내부에 배치하기로 확정!\n   - 터닝도어 펫도어 타공 ❌ 불필요 (단열 유지 + 타공 비용 절감)\n   - 리터로봇4 자리 상시전원 콘센트 미리 지정!",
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
      title: "공용욕실: 욕조 설치 + 600각 포세린 타일 마감(에이프런) / 부부욕실: 컨디션 확인",
      priority: "must",
      status: "discussing",
      husbandNote: "1) 공용욕실: 욕조 설치 방향으로 변경!\n   - 누수·냉기 위험이 있는 풀 조적 욕조 대신 아크릴/SMC 욕조를 넣고, 겉면(에이프런)을 벽과 동일한 600각 무광 베이지 포세린 타일로 감싸 마감\n   - 작은 정사각 모자이크 타일 ❌ (첨부 레퍼런스 사진은 욕실 레이아웃·구조 참고용! 마감은 600각 대형 포세린 타일로 통일)\n   - 파티션은 좁고 관리가 불편할 수 있어 생략(또는 필요 시 슬림 유리 파티션 실측 검토)\n   *상담 체크: 올철거 후 2차 도막방수, 욕조 배수구 점검구 확보, 젠다이 600각 졸리컷, 일반 거름망 유가, 바닥 난방 연장 검토\n2) 안방 부부욕실: 최근에 없앴다가 다시 새로 만들었다고 함 → 퇴거 후 실측 시 실제 컨디션(방수·타일·도기 상태) 확인 후 부분 리폼(예산 절감) vs 전체 통일 결정",
      wifeNote: "",
      refUrl: "",
      images: [
        "assets/ref-bath-sit-shower.jpg"
      ]
    },
    {
      id: "req-bath-fan",
      room: "욕실",
      title: "공용욕실 환풍기 설치 (전동댐퍼 프리미엄 환풍기)",
      priority: "must",
      status: "agreed",
      husbandNote: "공용욕실에 전동댐퍼 내장 프리미엄 환풍기 설치 (힘펠 제로크프라임 등 흡입력 강한 1대 or 일반 환풍기 2대 — 휴젠뜨 복합환풍기는 잔고장·프리필터 곰팡이 관리 이슈 주의).",
      wifeNote: "",
      refUrl: "",
      images: []
    },
    {
      id: "req-9",
      room: "발코니(세탁실)",
      title: "안방 발코니 · LG 워시콤보+미니워시(슬림수전) + 결로방지 탄성코트 (펫도어 X)",
      priority: "must",
      status: "agreed",
      husbandNote: "1) 세탁건조기: 워시타워 대신 LG 워시콤보(올인원) + 하단 소형 통돌이 미니워시 결합형(70×83×135cm) 확정 → 벽 밀착용 '슬림(납작) 수전' 교체 + 단독 220V 콘센트·배수구·하단 미니워시 서랍 개폐 확인\n2) 터닝도어 펫도어(캣도어) 타공 ❌ 미시공 (고양이 리터로봇4는 북측방에 배치 → 터닝도어는 일반 단열형으로 시공해 단열·비용 모두 절감!)\n3) 외벽 결로·곰팡이 방지 '세라믹 탄성코트' 또는 '에어로겔' 기능성 도장",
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
      id: "q-1b",
      category: "구조/창호",
      question: "샷시 교체 vs 보수(모헤어·롤러·실리콘 재코킹) 여부는 기존 세입자 퇴거 후 현장 점검(유리 두께·구동 상태 확인) 뒤에 최종 결정해도 공사 일정에 무리 없나요?",
      answerA: "",
      answerB: ""
    },
    {
      id: "q-2",
      category: "발코니/도어",
      question: "거실↔안방 발코니 터닝도어(일반 단열형, 펫도어 미시공) 교체 단가 및 단열 스펙은?",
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
      question: "공용욕실 아크릴/SMC 욕조 + 600각 포세린 타일 에이프런 마감(올철거·2차 방수·졸리컷·점검구) 및 바닥 난방 견적은?",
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
    },
    {
      id: "q-10",
      category: "설비/난방",
      question: "방별 난방 제어(싱크대 하부 보일러 분배기 교체 + 각 방 통신선 배선) 시공 가능 여부 및 추가 비용은?",
      answerA: "",
      answerB: ""
    },
    {
      id: "q-11",
      category: "욕실/난방",
      question: "욕실 올철거 시 '화장실 바닥 난방'(기존 보일러 엑셀 배관 연장 조인) 가능 여부 및 비용(보통 30~50만원)은?",
      answerA: "",
      answerB: ""
    },
    {
      id: "q-12",
      category: "전기/IoT",
      question: "스마트 스위치용 '중성선(Neutral Wire)'을 철거 직후 까대기 작업 시 모든 스위치 박스에 입선해 주실 수 있나요?",
      answerA: "",
      answerB: ""
    },
    {
      id: "q-13",
      category: "보일러/연동",
      question: "보일러 연식(8~10년+) 확인 후 친환경 콘덴싱 교체(배수구 3m 내·지자체 지원금) 및 트리비앙 로비폰 호환 비디오폰 + 도어락 무선연동 모듈 가능 여부는?",
      answerA: "",
      answerB: ""
    },
    {
      id: "q-14",
      category: "마감/품질",
      question: "① 미닫이 레일 철거 후 미장/샌딩 평탄화 ② 도배 천장 부직포 띄움시공 ③ 가구 E0·블룸/헤펠레 ④ 무걸레받이 X(슬림 걸레받이·문선) ⑤ 마그네틱 레일 목공 보강비 포함 여부는?",
      answerA: "",
      answerB: ""
    },
    {
      id: "q-15",
      category: "가구/3D",
      question: "도배·바닥 최종 결정 시 가구 매장 비교용 '마감재 샘플 조각' 제공 및 공사 전 3D 렌더링(가구 톤 매칭 컨펌) 지원이 가능한가요?",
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
    { id: "tl-3", title: "인테리어 계약 및 공정 확정", date: "", done: false, note: "공정표·자재 스펙 계약서 명시" },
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
  ],

  // 0~11 공정별 인테리어 감리·시공 체크리스트
  processChecklists: [
    // 0. 철거 & 1. 샷시
    { id: "pc-01", step: "0.철거", group: "철거·샷시", text: "기존 누수 탐지 필수 — 인테리어 전은 매도인 책임, 인테리어 중은 업체 책임 계약서 명시", done: false },
    { id: "pc-02", step: "1.샷시", group: "철거·샷시", text: "유리 모서리 마크(제조년월·두께 16mm vs 24/26mm) & 창문 롤러·수평·모헤어 상태 점검", done: false },
    { id: "pc-03", step: "1.샷시", group: "철거·샷시", text: "샷시 미교체 시 보수 패키지: 모헤어 전체 + 롤러 + 외부 실리콘 기존 완전제거 후 재코킹 (덧칠 X)", done: false },
    { id: "pc-04", step: "1.샷시", group: "철거·샷시", text: "방충망은 알루미늄 대신 튼튼한 스테인리스(또는 미세) 방충망으로 교체", done: false },

    // 2. 목공 (단열·현관·주방·가벽)
    { id: "pc-05", step: "2.목공", group: "목공·주방", text: "단열 공사(특히 창호 주변 단열) 필수 체크 & 천장 층고 실측 후 시스템에어컨 단내림 결정 (실링팬 X)", done: false },
    { id: "pc-06", step: "2.현관", group: "목공·주방", text: "현관 디딤석 넓이 최소 45cm+ / 현관 벽체는 도배 대신 필름·타일 마감 / 하부 띄움등 + 현관 콘센트", done: false },
    { id: "pc-07", step: "2.주방", group: "목공·주방", text: "주방: 고급 수전 + 언더싱크볼(인셋 X, 프레스 R값·코팅) + 12T 세라믹 시 하부 합판 보강대 필수", done: false },
    { id: "pc-08", step: "2.주방", group: "목공·주방", text: "후드는 피트 배관 옆 유지 / 인덕션은 쇼트(Schott) 유리 / 밀레 단올림 식세기·로봇청소기장 사전 설계", done: false },
    { id: "pc-09", step: "2.가벽", group: "목공·주방", text: "주방↔침실2 가벽 내부 '글라스울 등 흡음·단열재' 꽉 채우기 + 문 개폐 방향 간섭 체크", done: false },
    { id: "pc-10", step: "2.가벽", group: "목공·주방", text: "기존 미닫이 하부 레일 철거 후 바닥 홈 시멘트 미장 + 평탄화(샌딩) 작업 확인", done: false },

    // 3. 전기 & 설비/보일러/IoT
    { id: "pc-11", step: "3.전기", group: "전기·설비", text: "철거 직후(까대기 전) 콘센트 확정: 소파·침대 양끝, 식탁 옆, 현관, TV 뒤(PS5·스위치·셋탑), 자동 고양이화장실", done: false },
    { id: "pc-12", step: "3.전기", group: "전기·설비", text: "스마트 스위치용 '중성선(Neutral Wire)' 모든 스위치 박스 입선 필수 요청", done: false },
    { id: "pc-13", step: "3.통신", group: "전기·설비", text: "트리비앙 로비폰·경비실 호환 비디오폰 확인 + 도어락 무선연동 모듈 전기 작업 시 포함", done: false },
    { id: "pc-14", step: "설비", group: "전기·설비", text: "각방 난방제어(보일러 분배기 교체 + 통신선) 철거 단계부터 사전 요청 여부 결정", done: false },
    { id: "pc-15", step: "설비", group: "전기·설비", text: "보일러 제조년월 명판 확인(8~10년+ 시 친환경 콘덴싱 교체, 배수구 3m 내 & 지자체 지원금 확인)", done: false },

    // 4. 타일 & 5. 욕실
    { id: "pc-16", step: "5.욕실", group: "욕실·타일", text: "구축 덧방 금지! 벽·바닥 올철거 후 방수 + '화장실 바닥 난방(엑셀 배관 연장, 약 30~50만원)' 적극 검토", done: false },
    { id: "pc-17", step: "5.욕실", group: "욕실·타일", text: "전동댐퍼 프리미엄 환풍기(힘펠 제로크프라임 등 1대 or 일반 2대 — 휴젠뜨 잔고장·필터 주의)", done: false },
    { id: "pc-18", step: "5.욕실", group: "욕실·타일", text: "벽면 600각(비용·미관 유리) / 바닥은 구배(물빠짐) 위해 600각보다 작은 타일 + 일반 거름망 유가(타일유가 X)", done: false },
    { id: "pc-19", step: "5.욕실", group: "욕실·타일", text: "수압 고려 '투피스 변기'(일체형 X) / '언더볼 세면기'(탑볼 X) / '슬라이드장'(플랩장 X) / 고급 수전", done: false },

    // 6~11. 필름·바닥·도배·조명·가구·청소
    { id: "pc-20", step: "6.도장", group: "마감·가구·청소", text: "베란다 결로방지 '세라믹 탄성코트/에어로겔' + 세탁기 벽 밀착용 '슬림(납작) 수전' 교체", done: false },
    { id: "pc-21", step: "6.필름", group: "마감·가구·청소", text: "무걸레받이 X · 문선 적용(9mm 슬림) + 샷시·방문·문틀·걸레받이 필름 색상 톤 통일", done: false },
    { id: "pc-22", step: "7.바닥", group: "마감·가구·청소", text: "3.2T~4.5T 소리잠 장판(기존 철거비·바닥 습기·샌딩 평탄화 필수) vs 논슬립 펫마루 비교", done: false },
    { id: "pc-23", step: "8.도배", group: "마감·가구·청소", text: "실크벽지 시공 시 '천장 부직포 띄움시공(네바리 자국 방지) + 바탕면 정리 + 퍼티·샌딩' 견적 포함 확인", done: false },
    { id: "pc-24", step: "9.조명", group: "마감·가구·청소", text: "마그네틱 매립 레일조명은 천장 목공 타공·보강 비용이 크므로 예산 배분 확인", done: false },
    { id: "pc-25", step: "10.가구", group: "마감·가구·청소", text: "맞춤가구 E0 목재·하드웨어(블룸/헤펠레) 확인 + 도배·마루 샘플 조각 챙기기 & 3D/단톡 가구 톤 컨펌", done: false },
    { id: "pc-26", step: "11.청소", group: "마감·가구·청소", text: "입주청소는 공사 분진 제거에 특화된 '인테리어 전문 청소 업체'로 선정", done: false }
  ]
};
