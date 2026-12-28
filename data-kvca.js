window.GUIDE = window.GUIDE || {};
/* 본계약 확장 – 보통주·전환우선주(CPS)·신주인수권부사채(BW) + KVCA 기준 한글 계약서(분리형·직접투자용) 연결 */
(function () {
  var G = window.GUIDE;
  if (!G.contracts || G.contracts.some(function (c) { return c.id === "common"; })) return;
  function k(l, ko, en, def, must, flag) { return { l: l, ko: ko, en: en, def: def, must: must, flag: flag }; }
  function t(ko, en) { return { ko: ko, en: en }; }

  var LINK = k("R", "주주간계약서와의 연결", "Link to the Shareholders' Agreement",
    t("분리형이라 투자자 권리는 주주간계약서에 따로 둡니다.", "Split form: investor rights sit in a separate shareholders' agreement."),
    t("투자계약서에는 발행·선행조건·진술보장·거래완결만 있고, 투자금 용도, 동의권·협의권, 보고, 임원 지명, 우선매수권·공동매도권, 주식매수청구권, 위약벌은 주주간계약서에 있습니다. 두 계약을 같은 날 체결하고, 주주간계약서 체결을 투자계약서의 선행조건에 넣습니다.", "The subscription agreement covers issuance, conditions, reps and closing only. Use of proceeds, consent rights, reporting, board nomination, ROFR/co-sale, put and penalties sit in the shareholders' agreement. Sign both on the same day and make signing the SHA a condition precedent."),
    t("투자계약서만 서명하고 주주간계약서는 나중에 맺기로 한 경우입니다. 돈을 넣은 뒤에는 동의권·풋 같은 보호 장치를 협상할 힘이 거의 없습니다.", "SSA signed with the SHA left for later"));
  var CP = function (what) {
    return k("R", "투자의 선행조건", "Conditions Precedent",
      t("납입 전에 갖춰져야 할 조건.", "Conditions to be met before payment."),
      t("의무 이행, 진술보장의 정확성, " + what + " 발행을 막는 소송·절차 없음, 인허가·제3자 동의, 상법 제418조 등 법령 절차와 정관·주주총회·이사회 절차, 투자자 동의 없는 정관 변경 금지, 체결 후 중대한 부정적 변동 없음.", "Covenants performed, reps true, no proceedings blocking the issue, approvals and consents, statutory steps (Commercial Act Art. 418) and corporate approvals, no charter changes without consent, no material adverse change."),
      t("선행조건이 충족되지 않아도 납입 의무가 그대로 남는 구조입니다. 회사 사정이 나빠져도 빠져나올 수 없습니다.", "Payment obligation survives unmet conditions"));
  };
  var RW = k("R", "진술과 보장", "Representations and Warranties",
    t("회사·이해관계인이 사실임을 약속하는 사항(별지 2).", "Facts the company and interested persons warrant (Schedule 2)."),
    t("자본(주주명부·주식연계증권·주식매수선택권), 자산, 부채(우발채무 포함), 재무제표, 관계회사, 법령 위반·소송, 세금·보험, 기타. 체결일부터 거래완결일까지 진실해야 하며, 예외는 공개목록으로 따로 받습니다.", "Capital (register, convertibles, options), assets, liabilities incl. contingent, financial statements, affiliates, compliance and litigation, tax and insurance, other. True from signing to closing; exceptions go in a disclosure schedule."),
    t("‘아는 한도에서’ 같은 한정 문구가 많거나 공개목록 없이 포괄 예외를 둔 경우입니다. 나중에 문제가 생겨도 손해배상을 청구하기 어렵습니다.", "Heavy knowledge qualifiers or blanket exceptions"));
  var CLOSE = function (what) {
    return k("R", "납입 및 거래완결", "Closing and Payment",
      t("납입일, 서류 교부, 등기.", "Payment, deliverables and registration."),
      t("납입기일 3영업일 전 별단예금 계좌 통지, 전액 납입일이 거래완결일. 다음날 " + what + ", 납입영수증, 변동된 주주명부(사채는 사채원부) 사본 교부. 2주 내 등기 후 등기부등본 제출.", "Escrow account notified 3 business days ahead; closing on full payment. Next day: certificates, receipt and updated register; registration within 2 weeks with the extract delivered."),
      t("등기·명부 반영을 확인하는 서류 교부 의무가 없는 경우입니다. 우리가 권리자라는 공식 증빙이 늦어지거나 빠질 수 있습니다.", "No delivery of register or registry extract"));
  };
  var TERM = k("C", "거래완결일 전 해제", "Termination before Closing",
    t("납입 전에 계약을 끝낼 수 있는 사유.", "Grounds to terminate before closing."),
    t("상대방의 의무 위반·진술보장 위반, 정해진 날짜(롱스톱 데이트)까지 거래완결이 안 되거나 선행조건 충족이 불가능해진 경우. 귀책 당사자는 손해를 배상합니다.", "Breach of covenants or reps, or no closing by the long-stop date or conditions becoming impossible; the party at fault compensates the loss."),
    t("롱스톱 데이트가 비어 있는 경우입니다. 조건이 안 갖춰져도 계약에서 빠져나오기 어렵습니다.", "No long-stop date"));
  var LAW = k("O", "통지·비밀유지·준거법", "Notices, Confidentiality, Governing Law",
    t("일반 조항.", "Boilerplate."),
    t("서면 통지처, 비밀유지(법률자문·법원·정부기관 요구 예외), 세금 각자 부담, 일부 무효, 대한민국 법과 제1심 관할법원, 특약사항 우선 적용.", "Notice addresses, confidentiality with carve-outs for advisers, courts and regulators, own taxes, severability, Korean law and first-instance court, special terms prevail."),
    t("특약사항이 본문보다 우선한다는 조항을 확인하지 않은 경우입니다. 협상한 특약이 일반 조항에 묻힐 수 있습니다.", "Special terms not given priority"));

  var common = {
    id: "common", deal: "kr", code: "4-1",
    title: t("SSA – 신주인수계약 (보통주)", "SSA – Share Subscription Agreement (Common Shares)"),
    when: t("우선주 없이 단순하게 들어가는 초기 투자, 다른 투자자와 같은 조건으로 참여하는 소액 지분 투자", "Simple early-stage rounds without preferred terms, or small stakes on the same terms as others"),
    parties: t("투자자 – 회사(발행회사) – 이해관계인(대표이사·최대주주)", "Investor, company (issuer) and interested persons (CEO, major shareholder)"),
    law: t("한국: 상법 제416조~제418조(신주발행·제3자 배정) / KVCA 기준투자계약서 참고", "Korea: Commercial Act Arts. 416–418 (new shares, third-party allotment) / KVCA standard form (reference)"),
    summary: t("보통주를 새로 받는 계약입니다. 우선배당·잔여재산 우선분배·리픽싱 같은 우선주 권리가 없어서, 하방 보호는 전부 주주간계약서(동의권, 주식매수청구권, 위약벌)로 확보해야 합니다. KVCA 분리형 양식이라 투자계약서와 주주간계약서를 함께 체결합니다.", "We subscribe for new common shares. There are no preferred rights (dividend or liquidation preference, refixing), so all downside protection comes from the shareholders' agreement (consents, put, penalties). The KVCA split form is signed together with the SHA."),
    clauses: [
      k("R", "발행 주식의 내용", "Issuance of Common Shares",
        t("종류·수량·액면가·발행가·총액·납입기일.", "Class, number, par, price, total and payment date."),
        t("보통주, 발행 총수, 1주당 액면가·발행가, 총 인수가액, 납입기일, 투자자별 배정 수량. 정관상 발행예정주식총수와 제3자 배정 근거(상법 제418조 제2항)를 확인합니다.", "Common shares, number, par and issue price, total, payment date and allocation per investor. Check authorised shares and the charter basis for third-party allotment (Commercial Act Art. 418(2))."),
        t("정관에 제3자 배정 근거가 없거나 경영상 목적이 불분명한 경우입니다. 기존 주주가 신주발행무효의 소를 낼 수 있습니다.", "No charter basis for third-party allotment")),
      CP("본건 신주"), RW, CLOSE("주권(미발행 시 생략)"), TERM, LINK,
      k("C", "보통주 투자의 하방 보호", "Downside Protection for Common Shares",
        t("우선주 권리가 없는 만큼 계약으로 보완할 사항.", "What the contract must add since there are no preferred rights."),
        t("주주간계약서의 주식매수청구권(풋)·위약벌·동의권을 꼼꼼히 봅니다. 다음 라운드가 낮은 가격이면 보통주는 희석을 그대로 맞으므로, 필요하면 후속 투자 참여권이나 최혜대우 조항을 특약으로 넣습니다.", "Review the put, penalties and consent rights in the SHA closely. A down round dilutes common holders fully, so add a pro-rata or most-favoured-nation term if needed."),
        t("보통주라는 이유로 주식매수청구권까지 빼자고 하는 경우입니다. 문제가 생겨도 회수 수단이 남지 않습니다.", "Put dropped because shares are common")),
      LAW
    ]
  };

  var cps = {
    id: "cps", deal: "kr", code: "4-2",
    title: t("SSA – 신주인수계약 (CPS · 전환우선주)", "SSA – Share Subscription Agreement (CPS · Convertible Preferred)"),
    when: t("상환권 없이 우선배당·우선분배·전환가 조정만 필요한 투자, 회사가 회계상 부채 분류를 피하고 싶을 때", "When we need preferences and refixing but no redemption, or the company wants to avoid liability classification"),
    parties: t("투자자 – 회사(발행회사) – 이해관계인(대표이사·최대주주)", "Investor, company (issuer) and interested persons (CEO, major shareholder)"),
    law: t("한국: 상법 제344조(종류주식), 제346조(전환주식), 제418조 / KVCA 기준투자계약서 참고", "Korea: Commercial Act Arts. 344 (class shares), 346 (convertible shares), 418 / KVCA standard form (reference)"),
    summary: t("RCPS에서 상환권을 뺀 우선주입니다. 우선배당, 잔여재산 우선분배, 보통주 전환권과 전환가액 조정(리픽싱)은 그대로 있습니다. 상환이 없어 배당가능이익 제약이 없고 회사 재무제표에서 자본으로 잡히기 쉽지만, 원금 회수는 주주간계약서의 주식매수청구권에 기대야 합니다.", "Preferred shares like RCPS but without redemption. Dividend and liquidation preferences, conversion and refixing remain. With no redemption there is no distributable-profit limit and the shares are more likely to be equity on the company's books, but recovering principal relies on the put in the SHA."),
    clauses: [
      k("R", "발행 주식의 내용", "Issuance of Shares",
        t("종류·수량·가격, 종류주식 내용은 별지 1.", "Class, number and price; terms in Schedule 1."),
        t("전환우선주식, 발행 총수, 액면가·발행가, 총액, 납입기일, 배정 수량. 정관에 종류주식의 내용(배당·분배·전환 조건)이 있어야 합니다.", "Convertible preferred, number, par and price, total, payment date and allocation. The charter must describe the class (dividend, liquidation, conversion)."),
        t("정관에 종류주식 내용이 없는 상태로 발행하는 경우입니다. 우선주 권리 자체가 다퉈질 수 있습니다.", "Class rights missing from the charter")),
      k("R", "의결권·종류주주총회", "Voting and Class Meetings",
        t("1주 1의결권, 불리한 결의는 종류주주총회.", "One vote per share; class vote on adverse resolutions."),
        t("의결권은 1주마다 1개. 종류주식에 불리한 결의는 전체 주주총회와 별도로 종류주주총회 결의를 거쳐야 합니다.", "One vote per share. Resolutions adverse to the class also need a class meeting."),
        t("무의결권으로 바꾸자는 요구입니다. 주주총회에서 목소리가 사라지고 동의권만 남습니다.", "Non-voting preferred")),
      k("R", "우선배당", "Dividend Preference",
        t("발행가 기준 연 [ ]% 누적적·참가적 우선배당.", "Cumulative, participating preference at [ ]% of issue price."),
        t("참가적·누적적으로 1주당 발행가 기준 연 [ ]% 우선배당 후 남은 이익에 보통주와 같은 비율로 참가. 전환 전 결의된 미지급 배당은 전환 후에도 지급.", "Cumulative and participating: [ ]% of issue price first, then pro rata with common. Declared but unpaid dividends survive conversion."),
        t("비누적·비참가로 바뀐 경우입니다. 배당을 안 한 해의 우선배당이 사라집니다.", "Non-cumulative, non-participating")),
      k("R", "잔여재산 우선분배", "Liquidation Preference",
        t("청산 시 발행가 + 연 [ ]% 우선 분배.", "Issue price plus [ ]% first on liquidation."),
        t("청산 시 1주당 발행가와 연 [ ]% 금액(미지급 배당 포함)을 보통주보다 먼저 받고, 보통주 주당 분배액이 더 크면 초과분에 참가. M&A·영업양도를 청산으로 보는 간주청산 조항은 주주간계약서 특약으로 검토합니다.", "On liquidation, issue price plus [ ]% (and unpaid dividends) ahead of common, then participation if common gets more per share. Consider a deemed-liquidation clause for M&A in the SHA."),
        t("우선분배가 청산에만 적용되고 매각(M&A)에는 적용되지 않는 경우입니다. 실제 회수 장면에서 우선권이 작동하지 않습니다.", "Preference applies only on formal liquidation")),
      k("R", "전환권", "Conversion Right",
        t("언제든 보통주로 전환, 전환비율 1:1.", "Convert to common at any time, 1:1."),
        t("발행일 다음날부터 존속기간 만료 전일까지 언제든 전환청구. 전환청구서와 주권 제출 시 효력, 회사는 즉시 주권 교부·명부 반영.", "Convertible from the day after issue until the day before the term ends; effective on delivery of notice and certificates; company issues shares and updates the register promptly."),
        t("전환청구 후 회사가 처리할 기한이 없는 경우입니다. IPO나 매각 직전에 전환이 늦어질 수 있습니다.", "No deadline for the company to process conversion")),
      k("R", "전환가액 조정 (리픽싱)", "Conversion Price Adjustment (Refixing)",
        t("낮은 가격의 후속 발행·IPO·무상증자 시 조정.", "Adjust for down rounds, IPO and bonus issues."),
        t("후속 신주·CB·BW가 더 낮은 가격이면 가중평균 산식(조정후 = 조정전 × (A+B)/(A+C))으로 조정, 스톡옵션·기존 전환증권 행사·M&A는 예외. IPO 공모가의 70%가 전환가보다 낮으면 그 금액으로, 무상증자·주식배당·분할은 비율대로 조정.", "Weighted-average adjustment for lower-priced issues (new = old × (A+B)/(A+C)), excluding options, existing convertibles and M&A. IPO at 70% of offer price if lower; pro rata for bonus issues, stock dividends and splits."),
        t("IPO 70% 조정이나 후속 저가 발행 조정이 빠진 경우입니다. 다운라운드에서 지분 가치가 그대로 깎입니다.", "No IPO or down-round adjustment")),
      k("R", "존속기간·자동전환", "Term and Automatic Conversion",
        t("존속기간 만료 시 보통주로 자동 전환.", "Automatic conversion at the end of the term."),
        t("존속기간(효력발생일부터 [ ]년)을 정하고, 그때까지 전환하지 않으면 다음날 자동 전환. 기간은 예상 회수 시점보다 길게 잡습니다.", "Term of [ ] years; unconverted shares convert automatically the next day. Set the term beyond the expected exit."),
        t("존속기간이 짧은 경우입니다. 회수 전에 보통주가 되어 우선권이 사라집니다.", "Short term ends preferences before exit")),
      CP("본건 신주"), RW, CLOSE("주권(미발행 시 생략)"), TERM, LINK, LAW
    ]
  };

  var bw = {
    id: "bw", deal: "kr", code: "4-5",
    title: t("SSA – 신주인수계약 (BW · 신주인수권부사채)", "SSA – Bond with Warrant Subscription Agreement (BW)"),
    when: t("원금 회수 장치(만기 상환·풋)를 유지하면서 신주를 살 권리도 따로 갖고 싶을 때, 신주인수권만 분리해 넘길 가능성이 있을 때", "When we want principal protection plus a separate right to buy shares, possibly transferring the warrant on its own"),
    parties: t("투자자(사채권자) – 회사(발행회사) – 이해관계인(대표이사·최대주주)", "Investor (bondholder), company (issuer) and interested persons (CEO, major shareholder)"),
    law: t("한국: 상법 제516조의2~제516조의11(신주인수권부사채), 자본시장법 제165조의10(상장사 사모 분리형 발행 제한) / KVCA 기준투자계약서 참고", "Korea: Commercial Act Arts. 516-2 to 516-11 (bonds with warrants), Capital Markets Act Art. 165-10 (no private detachable BW for listed issuers) / KVCA standard form (reference)"),
    summary: t("사채(빚)로 돈을 넣고, 별도로 정해진 가격에 신주를 살 수 있는 권리(신주인수권)를 받는 계약입니다. CB는 사채가 주식으로 바뀌지만, BW는 사채가 남은 채로 신주인수권을 행사하고 대금은 현금이나 사채로 대신 냅니다(대용납입). 이 양식은 분리형이라 신주인수권만 따로 양도할 수 있습니다. 주주간계약서 없이 투자금 용도·동의권·보고·기한이익 상실이 이 계약서 안에 들어 있습니다.", "We lend to the company and separately receive warrants to subscribe for new shares at a set price. Unlike a CB, the bond survives; the exercise price is paid in cash or by surrendering bonds. This detachable form lets the warrant be transferred alone. There is no separate SHA: use of proceeds, consents, reporting and acceleration are in this agreement."),
    clauses: [
      k("R", "사채의 발행 조건", "Terms of the Bonds",
        t("명칭·종류·권면총액·발행가·이율·만기(별지 1).", "Name, type, face, price, coupon and maturity (Schedule 1)."),
        t("제[ ]회 기명식 무보증 사모 신주인수권부사채(분리형), 권면총액, 권종수, 발행가 권면의 100%, 표면이율·만기보장수익률, 납입일·발행일·만기일. 정관에 BW 발행 근거와 제3자 배정 요건이 있는지 확인합니다.", "Registered unsecured private BW (detachable), face amount and denominations, issue at 100%, coupon and yield to maturity, payment, issue and maturity dates. Check the charter basis for BW and third-party allotment."),
        t("정관에 신주인수권부사채 발행 근거가 없는 경우입니다. 발행 자체가 다퉈질 수 있습니다.", "No charter basis for BW")),
      k("R", "신주인수권", "Warrants",
        t("행사기간·행사비율·행사가격.", "Exercise period, ratio and price."),
        t("발행일부터 [ ]개월 후 만기 전일까지 보통주 인수 권리. 행사비율 권면의 100%, 1주당 행사가격 [ ]원, 단주는 현금 지급. 대금 전액 납입 시 주주가 됩니다.", "Exercisable from [ ] months after issue until the day before maturity for common shares; ratio 100% of face, price [ ] per share, fractions in cash; shareholder upon full payment."),
        t("행사가격이 정해지지 않고 ‘이사회가 정한다’로 남은 경우입니다. 신주인수권의 가치가 회사 결정에 달리게 됩니다.", "Exercise price left to the board")),
      k("R", "행사가격 조정 (리픽싱)", "Exercise Price Adjustment (Refixing)",
        t("저가 발행·IPO·우회상장·무상증자 시 조정.", "Adjust for down rounds, IPO, backdoor listing and bonus issues."),
        t("IPO 공모가 70%가 행사가보다 낮으면 그 금액으로, 우회상장 시 시가 70%와 이후 3년간 6개월마다 조정. 후속 저가 발행은 가중평균 산식으로 조정(스톡옵션·기존 전환증권·M&A 예외), 무상증자·주식배당·합병·분할은 비율대로.", "IPO at 70% of offer price if lower; backdoor listing at 70% of market, then every 6 months for 3 years. Weighted-average for lower-priced issues (options, existing convertibles, M&A excluded); pro rata for bonus issues, dividends, mergers and splits."),
        t("우회상장 조정이 빠진 경우입니다. 상장사와 합병해 곧바로 상장되면 행사가격을 시가에 맞출 수 없습니다.", "No backdoor-listing adjustment")),
      k("R", "신주인수권 분리 양도", "Detachable Warrants",
        t("사채와 신주인수권을 따로 양도.", "Bond and warrant transferable separately."),
        t("분리형이라 신주인수권증권만 따로 팔거나 넘길 수 있습니다. 비상장회사는 사모 분리형 발행이 가능하지만, 상장 후 추가 발행은 자본시장법상 제한되므로 상장 전 발행분의 권리 승계를 확인합니다.", "Warrants can be sold separately. Private detachable BW is allowed for unlisted companies but restricted after listing under the Capital Markets Act, so confirm rights carry over."),
        t("분리 양도를 금지하는 특약이 붙은 경우입니다. 사채만 상환받고 신주인수권을 따로 활용하는 회수 전략이 막힙니다.", "Warrant transfer prohibited")),
      k("C", "대용납입", "Payment by Surrendering Bonds",
        t("행사대금을 사채로 대신 납입.", "Pay the exercise price with bonds."),
        t("행사대금은 현금 또는 사채권으로 대용납입. 대용납입 시 회사는 발행일부터 청구일까지 만기보장수익률로 계산한 미지급이자를 지급합니다.", "Pay in cash or by surrendering bonds; on surrender the company pays accrued interest at the yield to maturity."),
        t("대용납입이 허용되지 않는 경우입니다. 행사할 때마다 현금을 새로 넣어야 합니다.", "Cash-only exercise")),
      k("R", "원리금 상환·조기상환청구권(풋)", "Repayment and Put Option",
        t("만기 일시상환과 투자자 조기상환청구.", "Bullet repayment and investor put."),
        t("만기에 원금과 만기보장수익률·표면이율 차이를 복리로 더해 일시상환, 이자는 연 [ ]회. 발행일부터 [ ]년 후 매 [ ]개월마다 조기상환 청구 가능, 조기상환수익률 연 [ ]%.", "At maturity, principal plus the compounded difference between YTM and coupon; interest [ ] times a year. Put from year [ ], every [ ] months, at [ ]% yield."),
        t("풋 행사 시점이 만기와 거의 같은 경우입니다. 문제가 생겨도 만기까지 기다려야 합니다.", "Put date close to maturity")),
      k("R", "기한이익의 상실", "Events of Default (Acceleration)",
        t("사유 발생 시 즉시 상환 청구.", "Immediate repayment on default."),
        t("원리금 미지급, 계약 위반, 진술보장 위반, 부도·회생·파산, 중요 자산 처분, 감사의견 거절 등이 생기면 기한이익을 잃고 원리금과 지연배상금을 즉시 갚습니다.", "Non-payment, breach, false reps, insolvency, major asset disposals or a qualified audit opinion accelerate principal, interest and default interest."),
        t("사유 발생 후 회사에 긴 치유 기간을 주는 경우입니다. 그 사이 자산이 빠져나갈 수 있습니다.", "Long cure periods")),
      CP("본건 신주인수권부사채"), RW, CLOSE("사채권·신주인수권증권"),
      k("R", "투자금 용도·동의권·보고", "Use of Proceeds, Consents and Reporting",
        t("주주간계약서 대신 이 계약서에 포함.", "Included here instead of a separate SHA."),
        t("투자금 용도 제한, 기술 이전·겸업·신회사 설립 제한, 경영사항 동의권·협의권, 정기 보고·자료 제출, 회계·업무감사, 임원 지명, IPO·M&A 협조, 우선매수권·공동매도참여권, 위약벌·지연배상금, 이해관계인 책임.", "Use of proceeds, limits on IP transfer and side businesses, consent and consultation rights, reporting, audits, board nomination, IPO and M&A cooperation, ROFR and co-sale, penalties and default interest, interested persons' liability."),
        t("사채권자라는 이유로 동의권·보고 조항을 줄인 경우입니다. 주주가 아닌 동안에는 계약 외에 정보를 받을 길이 없습니다.", "Consents and reporting cut for a bondholder")),
      TERM, LAW
    ]
  };

  /* 순서: 보통주 → CPS → RCPS → CB → BW */
  var ids = G.contracts.map(function (c) { return c.id; });
  var at = ids.indexOf("rcps"); if (at < 0) at = G.contracts.length;
  G.contracts.splice(at, 0, common, cps);
  var cbAt = G.contracts.map(function (c) { return c.id; }).indexOf("cb");
  G.contracts.splice(cbAt < 0 ? G.contracts.length : cbAt + 1, 0, bw);
  G.contracts.forEach(function (c) { if (c.id === "rcps") c.code = "4-3"; if (c.id === "cb") c.code = "4-4"; });
  ["common", "cps", "bw"].forEach(function (id) { if (G.jurOf) G.jurOf[id] = ["ALL"]; if (G.groupOf) G.groupOf[id] = "doc"; });

  if (G.flow) {
    var fi = function (id) { return G.flow.map(function (f) { return f.id; }).indexOf(id); };
    var row = function (id, ko, en) { return { id: id, stage: t(ko, en), bind: t("전체 구속", "Fully binding"), who: t("리드 투자자 자문사", "Lead investor's counsel") }; };
    var r = fi("rcps"); if (r < 0) r = G.flow.length;
    G.flow.splice(r, 0, row("common", "4. 본계약 (신주·보통주)", "4. Definitive (primary · common)"), row("cps", "4. 본계약 (신주·전환우선주)", "4. Definitive (primary · CPS)"));
    var c = fi("cb");
    G.flow.splice(c < 0 ? G.flow.length : c + 1, 0, row("bw", "4. 본계약 (신주·BW)", "4. Definitive (primary · BW)"));
  }

  /* KVCA 기준 한글 계약서 (원본 파일) */
  var N = {
    "forms/ssa-common.docx": "2._보통주식투자계약서분리형_직접투자용.docx",
    "forms/sha-common.docx": "2._주주간계약서보통주식분리형_직접투자용.docx",
    "forms/ssa-cps.docx": "1.1._전환우선주식투자계약서분리형_직접투자용.docx",
    "forms/sha-cps.docx": "1.1._주주간계약서전환우선주분리형_직접투자용.docx",
    "forms/ssa-rcps.docx": "1.2._상환전환우선주식투자계약서분리형_직접투자용.docx",
    "forms/sha-rcps.docx": "1.2._주주간계약서상환전환우선주분리형_직접투자용.docx",
    "forms/ssa-cb.docx": "3._전환사채_투자계약서_직접투자용.docx",
    "forms/ssa-bw.docx": "4._신주인수권부사채_투자계약서_직접투자용.docx"
  };
  G.formNames = N;
  G.forms = {
    common: [["forms/ssa-common.docx", "투자계약서"], ["forms/sha-common.docx", "주주간계약서"]],
    cps: [["forms/ssa-cps.docx", "투자계약서"], ["forms/sha-cps.docx", "주주간계약서"]],
    rcps: [["forms/ssa-rcps.docx", "투자계약서"], ["forms/sha-rcps.docx", "주주간계약서"]],
    cb: [["forms/ssa-cb.docx", "투자계약서"]],
    bw: [["forms/ssa-bw.docx", "투자계약서"]],
    sha: [["forms/sha-common.docx", "보통주용"], ["forms/sha-cps.docx", "전환우선주용"], ["forms/sha-rcps.docx", "RCPS용"]]
  };
  /* 영문(싱가포르법) 예시 – 브라우저에서 생성 */
  if (G.files) { G.files.common = { en: "en-common.docx" }; G.files.cps = { en: "en-cps.docx" }; G.files.bw = { en: "en-bw.docx" }; }
  if (G.fileNames) {
    G.fileNames["en-common.docx"] = "SSA_Ordinary_Shares_Singapore_Sample.docx";
    G.fileNames["en-cps.docx"] = "SSA_Convertible_Preference_Shares_Singapore_Sample.docx";
    G.fileNames["en-bw.docx"] = "Bond_and_Warrant_Subscription_Agreement_Singapore_Sample.docx";
  }

  /* 싱가포르 관할 메모 */
  if (G.jn) {
    var SG = function (key, ko, en) { G.jn[key] = G.jn[key] || {}; G.jn[key].SG = t(ko, en); };
    SG("k~common~issuance-of-common-shares", "싱가포르 주식은 액면가가 없어(회사법 s.62A) 발행가만 정합니다. 신주 발행에는 주주총회 승인(s.161)과 정관·주주간계약상 선매권 포기가 필요합니다.", "No par value (Companies Act s.62A): set the issue price only. Issue needs s.161 shareholder approval and pre-emption waivers.");
    SG("k~common~conditions-precedent", "s.161 승인, 선매권 포기, 증권선물법(SFA) 사모 면제(기관·적격투자자 또는 s.272B 소액 사모) 확인, 한국 측 해외직접투자 신고를 선행조건에 넣습니다.", "Add s.161 approval, pre-emption waivers, an SFA offer exemption (institutional/accredited investor or s.272B) and the Korean overseas investment report.");
    SG("k~common~closing-and-payment", "배정 후 14일 안에 ACRA에 배정 신고(s.63)를 하고, 주주명부는 ACRA 전자명부(BizFile+)로 확인합니다. 신주 발행에는 인지세가 없습니다.", "Lodge the return of allotment with ACRA within 14 days (s.63); check the electronic register on BizFile+. No stamp duty on new shares.");
    SG("k~common~representations-and-warranties", "개인정보보호법(PDPA), 실질지배자 명부(RORC), MAS 인허가(결제서비스법 등), CPF 납부 진술을 추가합니다.", "Add PDPA, register of registrable controllers, MAS licensing (e.g. Payment Services Act) and CPF warranties.");
    SG("k~cps~issuance-of-shares", "우선주 권리는 정관에 기재해야 합니다(s.75). 전환 절차도 s.74A에 따라 정관에 둡니다.", "Preference rights must be in the constitution (s.75); put conversion mechanics there under s.74A.");
    SG("k~cps~voting-and-class-meetings", "종류주식 권리 변경은 해당 종류주주의 75% 동의 등 s.74 요건을 따릅니다.", "Variation of class rights follows s.74 (e.g. 75% of the class).");
    SG("k~cps~dividend-preference", "배당은 이익에서만 할 수 있습니다(s.403). 누적 배당이 쌓여도 이익이 없으면 지급되지 않습니다.", "Dividends only out of profits (s.403); cumulative amounts wait for profits.");
    SG("k~cps~liquidation-preference", "M&A·자산매각·지배권 변경을 청산으로 보는 간주청산 조항을 정관에 함께 넣는 것이 일반적입니다.", "Include a deemed-liquidation clause (M&A, asset sale, change of control) in the constitution.");
    SG("k~cps~conversion-price-adjustment-refixing", "액면가가 없어 액면가 하한이 적용되지 않습니다. 필요하면 최저 전환가를 따로 정합니다.", "No par value, so no par floor; agree a minimum conversion price if needed.");
    SG("k~cps~conditions-precedent", "정관 변경 특별결의, s.161 승인, 선매권 포기, SFA 사모 면제 확인.", "Special resolution amending the constitution, s.161 approval, pre-emption waivers, SFA exemption.");
    SG("k~cps~closing-and-payment", "배정 후 14일 안에 ACRA 배정 신고(s.63), 변경 정관도 ACRA에 제출합니다.", "Return of allotment within 14 days (s.63); lodge the amended constitution with ACRA.");
    SG("k~bw~terms-of-the-bonds", "신주인수권과 행사 시 발행할 주식에 대해 s.161 주주 승인을 미리 받습니다. 사채권자·신주인수권자 명부를 따로 둡니다.", "Get s.161 approval up front for the warrants and exercise shares; keep registers of bondholders and warrantholders.");
    SG("k~bw~warrants", "행사로 신주를 배정하면 14일 안에 ACRA 배정 신고(s.63)를 합니다.", "Lodge a return of allotment within 14 days of each exercise (s.63).");
    SG("k~bw~exercise-price-adjustment-refixing", "액면가 하한이 없습니다. 상장은 IPO 또는 역합병(RTO)으로 이뤄지므로 RTO 조정 문구를 유지합니다.", "No par floor; keep the reverse-takeover (RTO) adjustment.");
    SG("k~bw~detachable-warrants", "분리 양도는 가능하지만, SFA 면제로 취득한 증권은 6개월간 재매도 제한(s.276)이 있을 수 있습니다.", "Detachable, but SFA resale restrictions (s.276) may apply for 6 months.");
    SG("k~bw~repayment-and-put-option", "비거주자에게 주는 이자는 싱가포르 원천징수 대상이며, 한-싱 조세조약으로 줄일 수 있습니다.", "Interest to non-residents bears withholding tax, reducible under the Korea–Singapore treaty.");
    SG("k~bw~events-of-default-acceleration", "도산 사유는 IRDA 2018(청산·사법관리·채무조정 스킴) 기준으로 적습니다.", "Define insolvency events by reference to IRDA 2018 (winding-up, judicial management, schemes).");
  }
})();

/* LOC – 투자확약서 */
(function () {
  var G = window.GUIDE;
  if (!G.contracts || G.contracts.some(function (c) { return c.id === "loc"; })) return;
  function t(ko, en) { return { ko: ko, en: en }; }
  function k(l, ko, en, def, must, flag) { return { l: l, ko: ko, en: en, def: t(def[0], def[1]), must: t(must[0], must[1]), flag: t(flag[0], flag[1]) }; }
  var loc = {
    id: "loc", deal: "common", code: "3-1",
    title: t("투자확약서 (LOC)", "Letter of Commitment (LOC)"),
    when: t("투자심의위원회 승인 후, 회사가 정부 지원사업·은행 대출·공동투자자 모집 등에 우리 투자 확정을 증빙해야 할 때", "After investment committee approval, when the company must evidence our commitment to a government programme, lender or co-investors"),
    parties: t("투자자 발신, 회사 수신·확인 서명", "Issued by the investor, acknowledged by the company"),
    law: t("본계약과 같은 준거법 / 공식 표준양식은 없음(사내 양식으로 운영)", "Same governing law as the main deal / no official standard form (use a house form)"),
    summary: t("LOI가 ‘투자를 검토하고 있다’는 의향이라면, LOC는 ‘조건이 갖춰지면 이 금액을 투자하겠다’는 확약입니다. 회사는 이 서류로 지원사업 매칭, 대출, 다른 투자자 유치를 진행하므로 구속력이 생길 수 있습니다. 그래서 반드시 내부 승인(투심위·결재)을 마친 뒤 발행하고, 확약의 조건, 유효기간, 사용처를 좁게 적어야 합니다.", "Where an LOI signals interest, an LOC commits us to invest a stated amount if conditions are met. The company relies on it for matching grants, loans or other investors, so it can bind us. Issue it only after internal approval and keep the conditions, expiry and permitted use narrow."),
    clauses: [
      k("R", "내부 승인 후 발행", "Internal Approval before Issuance",
        ["발행 전에 끝내야 할 사내 절차.", "Internal steps to finish before issuing."],
        ["투자심의위원회 승인과 전결 규정상 결재를 마친 뒤, 권한 있는 임원 명의로 발행합니다. 발행 사실과 사본을 투자 기록(딜 히스토리)에 남깁니다.", "Issue only after IC approval and sign-off under the delegation of authority, signed by an authorised officer; record the issue and copy in the deal file."],
        ["투심 전에 ‘형식적인 서류’라며 먼저 발행하는 경우입니다. 회사나 제3자가 이를 믿고 움직이면 우리가 투자를 거절할 때 신뢰이익 배상 문제가 생길 수 있습니다.", "Issued before IC approval as a formality"]),
      k("R", "확약 대상과 금액", "Committed Investment",
        ["투자 형태·금액·기업가치.", "Instrument, amount and valuation."],
        ["증권 종류(보통주·CPS·RCPS·CB·BW), 확약 금액(상한), 투자 전 기업가치 또는 주당 가격, 다른 투자자와의 라운드 구성. 금액은 ‘최대 [●]원’처럼 상한으로 적습니다.", "Instrument, committed amount as a cap, pre-money valuation or price per share, and round composition. State the amount as ‘up to’."],
        ["‘[●]원을 투자한다’로 확정 금액만 적은 경우입니다. 라운드 규모가 줄어도 우리 금액은 줄일 수 없습니다.", "Fixed amount with no cap or scaling"]),
      k("R", "확약의 조건", "Conditions to the Commitment",
        ["투자를 실행하기 위한 전제 조건.", "Conditions to funding."],
        ["본계약(투자계약·주주간계약) 체결, 실사 결과 중대한 문제 없음, 중대한 부정적 변동 없음, 법령상 승인·신고(금산법·외국환거래법), Term sheet 조건 유지, [최소 라운드 규모 달성·리드 투자자 확정].", "Signing of the definitive agreements, satisfactory diligence, no material adverse change, regulatory approvals and filings, term sheet terms unchanged, [minimum round size or lead investor confirmed]."],
        ["조건 없이 ‘투자를 확약한다’고만 쓴 경우입니다. 실사에서 문제가 나와도 빠져나올 근거가 없습니다.", "Unconditional commitment"]),
      k("R", "구속력의 범위", "Binding Effect",
        ["어디까지 법적으로 묶이는지.", "What is legally binding."],
        ["조건 충족 시 본계약을 체결할 의무만 지고, 구체적 권리·의무는 본계약에 따른다고 적습니다. 조건 불충족이나 유효기간 경과 시 자동 실효.", "We are bound only to enter the definitive agreements once conditions are met; detailed rights follow those agreements. Lapses automatically if conditions fail or the letter expires."],
        ["구속력 범위를 적지 않은 경우입니다. 확약서 자체로 투자금 지급 의무가 생긴다고 다퉈질 수 있습니다.", "Binding scope left open"]),
      k("R", "유효기간", "Validity Period",
        ["확약이 살아 있는 기간.", "How long the commitment lasts."],
        ["발행일부터 [3~6]개월 또는 특정일까지. 그때까지 본계약을 체결하지 못하면 별도 통지 없이 효력을 잃습니다. 연장은 서면으로만.", "[3–6] months or a fixed date; lapses without notice if no definitive agreement is signed; extensions only in writing."],
        ["유효기간이 없는 경우입니다. 1년 뒤 시장이 바뀐 뒤에도 같은 조건으로 투자하라는 요구를 받을 수 있습니다.", "No expiry"]),
      k("R", "사용 목적·제출처 제한", "Permitted Use",
        ["회사가 이 서류를 쓸 수 있는 곳.", "Where the company may use the letter."],
        ["제출처를 [정부 지원사업명 / 금융기관명 / 공동투자자]로 한정하고, 그 외 공개·보도·홍보 사용은 우리의 사전 서면 동의를 받도록 합니다.", "Limit use to [named programme, lender or co-investors]; any other disclosure, press or marketing needs our prior written consent."],
        ["사용처 제한이 없는 경우입니다. 회사가 보도자료나 다른 투자자 유치에 ‘한화투자증권 투자 확정’으로 쓸 수 있습니다.", "No restriction on use or publicity"]),
      k("C", "양도 금지", "No Assignment",
        ["확약상 지위를 넘길 수 없음.", "No transfer of the letter."],
        ["회사는 확약서상 권리를 제3자에게 양도하거나 담보로 제공할 수 없습니다. 우리는 계열사나 우리가 지정하는 법인이 투자하도록 할 수 있게 둡니다.", "The company may not assign or pledge the letter; we may designate an affiliate to invest."],
        ["회사가 확약서를 담보처럼 쓰는 경우입니다. 대출 기관이 우리에게 직접 이행을 요구할 수 있습니다.", "Letter used as security"]),
      k("C", "책임 제한", "Limitation of Liability",
        ["확약 위반 시 책임 범위.", "Liability if the commitment is not honoured."],
        ["간접·특별손해와 일실이익은 배상하지 않고, 책임 한도는 [확약 금액의 [●]%]로 둡니다.", "Exclude indirect, special and lost-profit damages; cap liability at [[●]% of the committed amount]."],
        ["책임 한도가 없는 경우입니다. 회사가 지원사업 탈락이나 대출 실패 손해까지 청구할 수 있습니다.", "Unlimited liability"]),
      k("O", "비밀유지·준거법", "Confidentiality and Governing Law",
        ["일반 조항.", "Boilerplate."],
        ["확약서 내용은 제출처 외에는 비밀. 대한민국 법, 서울중앙지방법원 관할(해외 회사는 본계약 준거법·중재지와 맞춤).", "Confidential except to permitted recipients; Korean law and Seoul Central District Court (align with the main deal for overseas companies)."],
        ["—", "—"])
    ]
  };
  var at = G.contracts.map(function (c) { return c.id; }).indexOf("ts");
  G.contracts.splice(at < 0 ? 2 : at + 1, 0, loc);
  if (G.jurOf) G.jurOf.loc = ["ALL"]; if (G.groupOf) G.groupOf.loc = "doc";
  if (G.flow) {
    var fi = G.flow.map(function (f) { return f.id; }).indexOf("ts");
    G.flow.splice(fi < 0 ? G.flow.length : fi + 1, 0, { id: "loc", stage: t("3. 투자 확약 (LOC)", "3. Commitment (LOC)"), bind: t("조건부 구속 (조건 충족 시 본계약 체결)", "Conditionally binding (sign definitives once conditions are met)"), who: t("투자자 (투심 승인 후)", "Investor (after IC approval)") });
  }
  if (G.files) G.files.loc = { ko: "ko-loc.docx", en: "en-loc.docx" };
  if (G.fileNames) { G.fileNames["ko-loc.docx"] = "LOC_투자확약서_예시.docx"; G.fileNames["en-loc.docx"] = "LOC_Letter_of_Commitment_Sample.docx"; }
})();
