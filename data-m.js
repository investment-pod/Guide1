/* 가치평가 — 초기기업 가치평가 방법 개요 */
window.GUIDE = window.GUIDE || {};
GUIDE.abbr = (GUIDE.abbr || []).concat([
  ["DCF", "Discounted Cash Flow, 현금흐름할인법"],
  ["ARR", "Annual Recurring Revenue, 연간 반복매출"],
  ["MRR", "Monthly Recurring Revenue, 월간 반복매출"],
  ["NRR", "Net Revenue Retention, 순매출유지율"],
  ["WACC", "Weighted Average Cost of Capital, 가중평균자본비용"],
  ["OPM", "Option Pricing Model, 옵션가격결정모형"],
  ["PWERM", "Probability-Weighted Expected Return Method, 확률가중 기대수익법"],
  ["IPEV", "International Private Equity and Venture Capital Valuation Guidelines, 국제 PE·VC 가치평가 가이드라인"],
  ["GMV", "Gross Merchandise Value, 총거래액"],
  ["TVL", "Total Value Locked, 예치자산 총액"]
]);
GUIDE.valuation = {
  stageNote: "초기기업은 이익과 현금흐름이 없거나 불안정해 한 가지 방법만으로 값을 정하기 어렵습니다. 2~3개 방법으로 범위를 구한 뒤 협상 가격(Pre-money)의 근거로 씁니다. 방법별 '간이 계산기'에 3년 실적을 넣으면 대략적인 값을 볼 수 있고, 평가 대상 회사명을 넣으면 기록이 이 PC에 자동 저장됩니다.",
  stages: [
    ["매출 전 (Pre-revenue, Seed)", "VC Method, Scorecard·Berkus, 최근 라운드 가격", "팀·기술·시장 크기와 Exit 가정이 가치를 좌우"],
    ["초기 매출 (Series A~B)", "ARR·매출 배수(유사기업), VC Method, 최근 라운드 가격", "성장률·유지율·마진에 따라 배수를 조정"],
    ["매출 안정 (Series C 이후)", "유사기업 배수 + DCF 교차 검증", "현금흐름 예측이 가능해지면 DCF 비중을 높임"]
  ],
  methods: [
    {
      id: "recent", name: "최근 라운드 가격", en: "Recent Transaction Price",
      what: "같은 회사의 최근 투자 라운드(제3자 투자자 참여) 주당 가격을 기준으로 삼는 방법입니다.",
      how: "기업가치(Post-money) = 라운드 주당 발행가 × 완전희석 주식수",
      use: "신규 라운드 참여 시 가장 먼저 보는 기준이고, 투자 후 공정가치평가에서도 1년 안팎은 출발점으로 많이 씁니다.",
      watch: "주당 가격에는 청산우선권 같은 우선주 권리 값이 들어 있어 보통주 가치보다 높습니다. 라운드 이후 실적이나 시장이 바뀌었으면 조정이 필요합니다."
    },
    {
      id: "arr", name: "ARR·매출 배수", en: "ARR / Revenue Multiple",
      what: "구독형(SaaS)·플랫폼 기업처럼 반복 매출이 있는 회사를, 비슷한 상장사·거래 사례의 매출 배수로 평가하는 방법입니다.",
      how: "기업가치(EV) = ARR(또는 향후 12개월 매출) × 유사기업 EV/ARR 배수 → 순현금 가감 후 지분가치",
      use: "매출은 있지만 이익이 없는 Series A~B 단계 핀테크·SaaS에 가장 흔히 씁니다. 거래액 기반 사업은 GMV·수수료율, 블록체인 인프라는 TVL·수수료 매출 등 업종에 맞는 지표로 바꿔 씁니다.",
      watch: "ARR은 계약된 반복 매출만 포함합니다(일회성 매출·파일럿 제외). 성장률, NRR, 매출총이익률, 고객 집중도에 따라 배수를 할인·할증하고, 상장사 배수를 쓸 때는 비상장·규모 할인을 반영합니다."
    },
    {
      id: "vc", name: "VC Method", en: "Venture Capital Method",
      what: "Exit 시점의 기업가치를 먼저 추정하고, 투자자가 요구하는 목표 수익률로 현재가치를 역산하는 방법입니다.",
      how: "① Exit 가치 = Exit 연도 예상 매출(또는 이익) × Exit 배수 → ② Post-money = Exit 가치 ÷ (1 + 목표수익률)^보유기간 → ③ 이후 라운드 희석률 반영 → ④ Pre-money = Post-money − 투자금",
      use: "매출 전·초기 매출 단계에서 '이 가격에 들어가면 Exit 때 몇 배가 나오는가'를 확인하는 데 씁니다. 투자 검토 보고서의 Exit 시나리오와 바로 연결됩니다.",
      watch: "목표수익률(할인율)이 매우 높아(초기 단계는 연 40~60% 수준을 흔히 사용) 실패 확률을 함께 반영하는 구조입니다. Exit 배수와 희석 가정에 결과가 크게 흔들리므로 시나리오별로 제시합니다."
    },
    {
      id: "dcf", name: "DCF", en: "Discounted Cash Flow",
      what: "회사가 앞으로 벌어들일 잉여현금흐름을 예측해 할인율로 현재가치를 구하는 방법입니다.",
      how: "기업가치 = Σ 연도별 잉여현금흐름 ÷ (1 + 할인율)^t + 잔존가치(영구성장 또는 Exit 배수) 현재가치",
      use: "현금흐름 예측이 어느 정도 가능한 후기 단계, 또는 다른 방법으로 구한 값을 교차 검증할 때 씁니다.",
      watch: "초기기업은 5년 뒤 현금흐름 추정이 불확실하고 잔존가치가 전체의 대부분을 차지해, 가정 하나로 값이 몇 배씩 바뀝니다. 할인율은 WACC가 아니라 VC 요구수익률 수준으로 높게 잡는 경우가 많고, 단독 근거로 쓰기보다 민감도 표와 함께 제시합니다."
    },
    {
      id: "score", name: "Scorecard·Berkus", en: "Scorecard / Berkus Method",
      what: "매출이 없는 회사를 정성 요소 점수로 평가하는 방법입니다.",
      how: "Scorecard: 같은 지역·단계 스타트업의 평균 Pre-money에 팀, 시장 규모, 제품·기술, 경쟁, 파트너십 등 항목별 가중치·점수를 곱해 조정 / Berkus: 아이디어, 시제품, 경영진, 전략적 관계, 출시·매출 5개 항목에 각각 상한 금액을 정해 합산",
      use: "Pre-revenue Seed 단계에서 협상 범위를 잡는 보조 지표로 씁니다.",
      watch: "주관적이어서 내부 보고의 주된 근거로 쓰기 어렵습니다. 비교 기준(지역·단계별 평균 밸류)을 무엇으로 잡았는지 함께 적습니다."
    },
    {
      id: "comps", name: "유사거래 사례", en: "Precedent Transactions",
      what: "비슷한 업종·단계 비상장사의 최근 투자·인수 거래 가격과 배수를 비교하는 방법입니다.",
      how: "유사 거래의 Post-money ÷ ARR(또는 매출, 사용자 수, 거래액) → 대상회사 지표에 적용",
      use: "VC 시장에서 실제로 형성된 가격을 확인할 때 씁니다. 블록체인 등 상장 비교기업이 적은 업종에서 특히 유용합니다.",
      watch: "공개된 거래 정보가 제한적이고(우선주 조건·SAFE 캡 등 비공개), 시장 과열기 거래는 배수가 높게 나옵니다. 거래 시점과 조건 차이를 조정합니다."
    }
  ],
  notes: [
    ["우선주 권리 반영", "RCPS·CPS는 청산우선권·상환권 때문에 보통주보다 가치가 높습니다. 라운드 가격을 지분 전체에 그대로 곱하지 말고, 필요하면 OPM·PWERM으로 종류주식별 가치를 나눕니다."],
    ["투자 후 공정가치평가", "보유 지분은 분기마다 공정가치로 평가합니다(K-IFRS 1113, IPEV 참고). 회계팀과 평가 방법·근거 자료를 미리 맞추고, 후속 라운드·실적 변화가 있으면 조정합니다."],
    ["블록체인 기업", "회사가 보유한 토큰, 토큰 워런트·토큰 배분 약정은 지분가치와 별도로 평가하거나 차감 요소로 봅니다. 토큰 매출은 일회성 여부를 구분해 ARR에서 제외할지 판단합니다."],
    ["세무·외환 기준", "특수관계자 거래나 세무상 시가 판단이 필요한 경우 상증세법상 평가와 차이가 날 수 있으니, 계약 가격의 근거(외부평가 등)를 남깁니다."]
  ]
};
