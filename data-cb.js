window.GUIDE = window.GUIDE || {};
/* CB – 전환사채 인수계약 (Convertible Bond Subscription Agreement). Placed after the SSA. */
(function () {
  var G = window.GUIDE;
  if (!G.contracts || G.contracts.some(function (c) { return c.id === "cb"; })) return;

  var cb = {
    id: "cb", deal: "common", code: "4-2",
    title: { ko: "SSA – 신주인수계약 (CB · 전환사채)", en: "SSA – Convertible Bond Subscription Agreement (CB)" },
    when: { ko: "기업가치를 확정하기 어렵거나, 원금 회수 장치(만기 상환·풋)가 필요한 투자, 다음 라운드 전 브릿지 투자", en: "When valuation is hard to fix, when downside protection (maturity, put) is needed, or for a bridge before the next round" },
    parties: { ko: "투자자(사채권자) – 회사(발행회사) – 이해관계인(대표이사·최대주주)", en: "Investor (bondholder), company (issuer) and interested persons (CEO, major shareholder)" },
    law: { ko: "한국: 상법 제513조~제516조(전환사채), 자본시장법·증권의 발행 및 공시 등에 관한 규정(사모 발행, 상장 후 전환가액 조정) / 해외: 설립지 법 (미국은 Convertible Note, 싱가포르는 Convertible Loan Note)", en: "Korea: Commercial Act Arts. 513–516 (convertible bonds), Capital Markets Act and the Regulation on Securities Issuance and Disclosure (private placement, post-listing refixing) / Overseas: law of incorporation (US convertible notes, Singapore convertible loan notes)" },
    summary: { ko: "사채(빚)로 돈을 넣고, 나중에 정해진 가격으로 주식으로 바꿀 수 있는 권리를 받는 계약입니다. 전환 전에는 주주가 아니라 채권자라서 의결권·배당이 없고, 대신 이자·만기 상환·조기상환청구권(풋)으로 원금을 보호받습니다. 정관에 제3자 배정 전환사채 근거가 있는지와, 전환하는 시점의 지분 규제(금산법·공정거래법)를 함께 검토합니다. 주주가 아닌 기간의 정보권·동의권은 계약으로만 확보할 수 있으므로 약정 조항이 RCPS 방식보다 중요합니다.", en: "We lend to the company and receive the right to convert the debt into shares at a set price. Until conversion we are a creditor, not a shareholder: no votes or dividends, but interest, repayment at maturity and a put protect the principal. Check the charter basis for issuing CBs to third parties and the holding limits that bite at conversion. Information and consent rights before conversion exist only by contract, so covenants matter more than with RCPS." },
    clauses: [
      { l: "R", ko: "사채의 발행 조건", en: "Terms of the Bonds",
        def: { ko: "권면총액, 발행가액, 이자율, 만기, 상환 방법.", en: "Face amount, issue price, interest, maturity and repayment." },
        must: { ko: "권면총액·발행가액(통상 권면의 100%)·표면이자율·만기보장수익률·만기일·만기 일시상환 여부. 정관에 제3자 배정 전환사채 근거(사채 총액·전환 조건·전환으로 발행할 주식의 내용·전환청구기간)가 있는지 확인하고, 없으면 주주총회 특별결의와 신기술 도입·재무구조 개선 같은 경영상 목적이 필요함(상법 제513조 제3항).", en: "Face amount, issue price (usually 100% of face), coupon, yield to maturity, maturity date and bullet repayment. Confirm the charter authorises CBs to third parties (amount, conversion terms, class of shares, conversion period); otherwise a special shareholders' resolution and a business purpose such as new technology or a better capital structure are required (Commercial Act Art. 513(3))." },
        flag: { ko: "정관에 ‘전환사채를 발행할 수 있다’만 있고 제3자 배정 근거가 없는 경우입니다. 기존 주주가 발행무효의 소를 내면 사채 발행 자체가 다툼 대상이 됩니다.", en: "Charter only says CBs may be issued, with no basis for third-party allotment" } },
      { l: "R", ko: "납입 및 거래종결", en: "Closing, Payment and Registration",
        def: { ko: "납입일, 사채권 교부 또는 전자등록, 사채원부 기재.", en: "Payment date, delivery or electronic registration of the bonds, and entry in the bond register." },
        must: { ko: "납입과 동시에 사채권(또는 전자등록 증명)·사채원부 사본·이사회(주총) 의사록 교부. 회사는 납입 후 전환사채 등기를 마치고 등기부등본을 제출하도록 후속 의무로 명시.", en: "On payment, deliver the bond certificate (or registration proof), a copy of the bond register and the board (shareholder) minutes. Require the company to register the CB in the corporate registry after payment and send us the extract." },
        flag: { ko: "전환사채 등기와 사채원부 기재를 확인하지 않은 경우입니다. 나중에 전환을 청구할 때 회사가 사채권자 지위를 다투면 증빙이 부족해집니다.", en: "No check on registration and the bond register" } },
      { l: "R", ko: "선행조건", en: "Conditions Precedent",
        def: { ko: "납입 의무가 생기기 위한 조건.", en: "Conditions to our funding obligation." },
        must: { ko: "진술·보장의 진실성, 이사회(필요 시 주총) 결의, 정관 정비, 실사 지적사항 치유, 당사 투자심의위원회 승인, 규제 승인, 중대한 부정적 변경(MAC) 없음.", en: "Accuracy of reps, board (and if needed shareholder) resolutions, charter amendment, cure of DD findings, our IC approval, regulatory approvals and no MAC." },
        flag: { ko: "우리 투자심의위원회 승인이 조건에 없는 경우입니다. 승인 전에 계약하면 승인이 거절돼도 납입해야 하는 상황이 생깁니다.", en: "Our IC approval missing" } },
      { l: "R", ko: "투자금의 용도", en: "Use of Proceeds",
        def: { ko: "납입금을 어디에 쓰는지.", en: "What the money is spent on." },
        must: { ko: "운영자금·연구개발 등 용도 특정, 기존 차입금 상환이나 특수관계인 거래에 쓰지 못하게 제한, 위반 시 기한의 이익 상실 사유로 연결.", en: "Specify purposes such as working capital or R&D, bar repayment of existing debt or related-party payments, and link breach to an event of default." },
        flag: { ko: "용도가 ‘운영자금’ 한 줄뿐인 경우입니다. 기존 빚을 갚는 데 쓰여도 막을 수 없습니다.", en: "Use of proceeds stated only as ‘working capital’" } },
      { l: "R", ko: "회사·이해관계인의 진술·보장", en: "Representations and Warranties",
        def: { ko: "회사 상태가 실사 내용과 같다는 확인.", en: "Confirmation that the company is as diligenced." },
        must: { ko: "설립·권한, 자본구조(기존 CB·옵션 포함), 재무제표, 우발채무, 소송, 세무, 지식재산, 노무, 인허가. 이해관계인은 회사 진술·보장 위반에 대해 연대책임.", en: "Organisation and authority, capitalisation (existing CBs and options), financials, contingent liabilities, litigation, tax, IP, labour and licences. Interested persons jointly liable for breach." },
        flag: { ko: "기존에 발행된 CB·BW·주식매수선택권을 자본구조에 빠뜨린 경우입니다. 전환 후 실제 지분율이 예상보다 낮아집니다.", en: "Existing CBs, BWs or options left out of the capitalisation" } },
      { l: "R", ko: "전환권", en: "Conversion Right",
        def: { ko: "사채를 주식으로 바꿀 수 있는 권리의 내용.", en: "What we can convert into, when and how." },
        must: { ko: "전환청구기간(예: 발행 1년 후부터 만기 1개월 전까지), 전환으로 발행할 주식의 종류(보통주 또는 우선주), 전환가액, 전환비율(권면의 100%), 전환 효력 발생 시점, 전환 청구 절차와 주권(전자등록) 교부 기한. 사모 발행은 전매제한 조치로 일정 기간 전환을 금지하는 경우가 많으므로 회수 일정에 반영.", en: "Conversion period (e.g. from one year after issue to one month before maturity), class of shares (common or preferred), conversion price, ratio (100% of face), when conversion takes effect, the request procedure and the deadline for delivering the shares. Private placements often bar conversion for a period as a resale restriction; build that into the exit timeline." },
        flag: { ko: "전환으로 받을 주식의 종류가 불분명한 경우입니다. 다른 투자자는 우선주인데 우리만 보통주로 전환되면 우선권이 없어집니다.", en: "Class of conversion shares unclear" } },
      { l: "R", ko: "전환가액 조정 (리픽싱)", en: "Conversion Price Adjustment (Refixing)",
        def: { ko: "희석이나 가격 하락이 있을 때 전환가액을 바꾸는 규칙.", en: "How the conversion price moves on dilution or price falls." },
        must: { ko: "저가 유상증자·주식배당·무상증자·액면분할 시 조정 산식, 후속 라운드가 전환가액보다 낮으면 그 가격으로 조정, IPO 공모가 연동 조정(예: 공모가의 70%). 상장 후에는 증권발행공시규정이 적용되어 시가 하락 리픽싱은 최초 전환가액의 70%가 하한이고, 70% 미만 조정은 발행할 때마다 주주총회 특별결의가 필요함. 2024.12.1 시행 개정으로 증자·주식배당에 따른 하향 조정은 희석 효과를 반영한 가액 이상으로만 가능.", en: "Adjustment formulas for discounted issues, stock dividends, bonus issues and splits; reset to a lower next-round price; IPO-linked reset (e.g. 70% of the offer price). After listing the Regulation on Securities Issuance and Disclosure applies: market-price refixing is floored at 70% of the initial price, going below needs a special shareholders' resolution at each issue, and since 1 Dec 2024 dilution-based reductions cannot go below the dilution-adjusted price." },
        flag: { ko: "비상장 단계 리픽싱만 있고 IPO·상장 후 처리가 없는 경우입니다. 상장 후 규정과 충돌해 기대한 만큼 조정되지 않을 수 있습니다.", en: "No IPO or post-listing refixing terms" } },
      { l: "R", ko: "이자와 만기 상환", en: "Interest and Repayment at Maturity",
        def: { ko: "표면이자, 만기보장수익률, 만기에 갚는 금액.", en: "Coupon, yield to maturity and the amount due at maturity." },
        must: { ko: "표면이자율과 지급 시기, 만기보장수익률(연 복리)로 계산한 만기 상환금액, 지급 지연 시 지연이자. 이자에는 법인세 원천징수가 붙으므로 세후 수익률로 검토.", en: "Coupon and payment dates, maturity redemption amount at the guaranteed yield (annual compounding), default interest. Interest is subject to withholding, so review the after-tax yield." },
        flag: { ko: "표면이자와 만기보장수익률을 모두 0%로 둔 경우입니다. 전환을 못 하면 원금만 돌려받아 사실상 무이자 대출이 됩니다.", en: "Coupon and YTM both at 0%" } },
      { l: "R", ko: "조기상환청구권 (풋옵션)", en: "Put Option (Early Redemption)",
        def: { ko: "만기 전에 투자자가 원금과 수익을 돌려달라고 할 수 있는 권리.", en: "Our right to demand early repayment." },
        must: { ko: "행사 시작 시점(예: 발행 2년 후부터 3개월마다), 상환금액(원금 + 조기상환수익률), 통지·지급 기한. 정기 풋 외에 IPO 기한 미달성, 핵심인력 이탈, 진술·보장 중대 위반, 최대주주 변경 때 수시 행사 가능하도록 명시.", en: "First exercise date (e.g. every quarter from year two), redemption amount (principal plus early-redemption yield), notice and payment deadlines. Add event-driven puts for a missed IPO deadline, key-person departure, material breach of reps and change of control." },
        flag: { ko: "풋 행사 시작이 만기 직전인 경우입니다. 회사가 어려워진 뒤에야 행사할 수 있어 보호 효과가 거의 없습니다.", en: "Put only exercisable just before maturity" } },
      { l: "O", ko: "매도청구권 (콜옵션)", en: "Call Option",
        def: { ko: "회사나 회사가 지정한 자가 우리 사채 일부를 사 갈 수 있는 권리.", en: "Right of the company or its designee to buy part of our bonds." },
        must: { ko: "대상 비율 한도(예: 권면의 30~50%), 행사가격(원금 + 연 복리 수익률), 행사기간, 행사자를 계약에 특정. 피투자사가 상장한 뒤에는 행사자 지정·제3자 양도를 주요사항보고서로 공시해야 함(2024.12.1 시행).", en: "Cap the portion (e.g. 30–50% of face), set the price (principal plus compounded yield), the window and name the exerciser. After the company lists, designating or transferring the call must be disclosed in a material-event report (from 1 Dec 2024)." },
        flag: { ko: "행사자가 ‘회사가 지정하는 자’로 무제한인 경우입니다. 주가가 오르면 우리 몫의 이익이 최대주주 쪽으로 넘어갑니다.", en: "Call exercisable by anyone the company designates" } },
      { l: "R", ko: "기한의 이익 상실", en: "Events of Default",
        def: { ko: "만기 전이라도 즉시 갚아야 하는 사유.", en: "Events making the bonds immediately due." },
        must: { ko: "원리금 미지급, 파산·회생 신청, 휴업·영업정지, 중요 자산 처분, 감사의견 거절, 약정·진술·보장 중대 위반, 다른 채무의 연쇄 부도(크로스 디폴트). 상환금액은 만기보장수익률 기준 금액 + 지연이자.", en: "Non-payment, insolvency filings, suspension of business, disposal of key assets, a disclaimer of audit opinion, material breach of covenants or reps, and cross-default. The amount due is the YTM-based amount plus default interest." },
        flag: { ko: "통지 후 치유기간이 60일 이상으로 긴 경우입니다. 그 사이 회사 자산이 빠져나갈 수 있습니다.", en: "Cure period of 60 days or more" } },
      { l: "R", ko: "투자자 보호 약정 (정보권·동의권)", en: "Covenants (Information and Consent Rights)",
        def: { ko: "전환 전에도 회사 운영을 확인하고 견제할 권리.", en: "Rights to monitor and check the company before conversion." },
        must: { ko: "사채권자는 주주가 아니므로 계약으로 확보: 분기 재무제표·연간 감사보고서 제출, 추가 사채 발행·담보 제공·주요 자산 처분·합병·정관 변경 시 사전 동의, 우리보다 앞서는 채무 금지. 전환 후에는 주주간계약의 권리가 자동으로 적용된다는 조항.", en: "As bondholders we are not shareholders, so contract for: quarterly accounts and audited annual reports; prior consent to new debt, security, asset sales, mergers and charter changes; no debt ranking ahead of us; and automatic accession to the SHA rights on conversion." },
        flag: { ko: "전환 전 기간에 정보권·동의권이 없는 경우입니다. 의결권도 없어 회사가 추가 차입을 해도 알 수 없습니다.", en: "No information or consent rights before conversion" } },
      { l: "C", ko: "담보와 이해관계인 책임", en: "Security and Interested-Person Liability",
        def: { ko: "회사가 못 갚을 때를 대비한 신용 보강.", en: "Credit support if the company cannot repay." },
        must: { ko: "초기기업은 상환 여력이 약하므로 지식재산·예금 담보, 이해관계인의 상환 연대책임 또는 주식 매수 의무를 협상. 받기 어렵다면 최소한 다른 채권자보다 후순위가 되지 않도록 약정.", en: "Early-stage companies have little repayment capacity: negotiate security over IP or deposits, interested-person liability or a share-purchase obligation. If not available, at least ensure we do not rank behind other creditors." },
        flag: { ko: "—", en: "—" } },
      { l: "R", ko: "양도 제한과 전매제한", en: "Transfer and Resale Restrictions",
        def: { ko: "사채를 넘길 수 있는지, 사모 요건을 지키는지.", en: "Whether we can transfer, and keeping the private-placement exemption." },
        must: { ko: "50인 미만 사모 발행이면 증권신고서가 면제되지만, 1년 안에 50인 이상에게 팔릴 수 있으면 모집으로 볼 수 있어 권면분할 금지·일정 기간 전환 금지 등 전매제한 조치를 둠. 투자자는 계열사·후속 펀드로의 양도는 동의 없이 가능하도록 예외 확보.", en: "A placement to fewer than 50 offerees is exempt from a registration statement, but if the bonds could reach 50 or more within a year it may be treated as a public offering, so resale restrictions are used (no splitting of denominations, a period without conversion). Keep a carve-out letting us transfer to affiliates without consent." },
        flag: { ko: "전매제한 조치가 없는 경우입니다. 공모 규제 위반 문제가 생기면 발행 자체가 흔들립니다.", en: "No resale restriction" } },
      { l: "R", ko: "당사 규제·회계 점검", en: "Our Regulatory and Accounting Checks",
        def: { ko: "증권사가 CB를 보유·전환할 때 따로 볼 사항.", en: "Points specific to a securities firm holding and converting a CB." },
        must: { ko: "전환하는 시점의 지분율로 금산법 제24조 한도와 공정거래법상 계열편입을 다시 판단하고, 승인이 필요하면 전환을 승인 조건부로 설계. 회사가 대주주·특수관계인과 관련되면 자본시장법 제34조 확인. 회계상 CB 보유분은 전체를 당기손익-공정가치(FVPL)로 분류하는 것이 일반적이므로 매 분기 평가 방법을 회계팀과 미리 정함.", en: "Re-test Art. 24 holding limits and MRFTA affiliation at the post-conversion stake, and make conversion conditional on approval if needed. Check Capital Markets Act Art. 34 if the issuer is related to a major shareholder. A CB held is usually classified in full at FVPL, so agree the quarterly valuation method with accounting in advance." },
        flag: { ko: "전환 후 지분율을 따져 보지 않은 경우입니다. 전환 순간 승인 대상 한도를 넘어 전환을 못 하거나 사후 제재를 받을 수 있습니다.", en: "Post-conversion stake never tested" } },
      { l: "O", ko: "해외 기업: Convertible Note", en: "Overseas: Convertible Notes",
        def: { ko: "미국·싱가포르 초기기업에서 쓰는 전환형 채권.", en: "Convertible instruments used by US and Singapore start-ups." },
        must: { ko: "한국식 CB와 달리 다음 가격 확정 라운드(적격 투자)에 할인율(통상 15~25%)과 기업가치 상한(밸류에이션 캡)으로 자동 전환되는 구조가 기본. 만기까지 적격 투자가 없을 때 상환할지, 정한 가격으로 전환할지 선택권을 우리에게 둘 것. SAFE와 달리 이자·만기가 있음.", en: "Unlike a Korean CB, the default is automatic conversion at the next priced round at a discount (typically 15–25%) and a valuation cap. If no qualified financing occurs by maturity, give us the choice between repayment and conversion at a set price. Unlike a SAFE, a note has interest and maturity." },
        flag: { ko: "만기 때 처리 방법이 없는 경우입니다. 다음 라운드가 없으면 상환도 전환도 못 하는 상태가 됩니다.", en: "Nothing on what happens at maturity" } },
      { l: "R", ko: "계약의 해제", en: "Termination",
        def: { ko: "납입 전 계약을 끝낼 수 있는 사유.", en: "Grounds to terminate before closing." },
        must: { ko: "선행조건 미충족, 진술·보장 중대 위반, 납입기한 도과 시 해제. 해제 후에도 비밀유지·비용·준거법은 존속.", en: "Unmet conditions, material breach of reps or a missed long-stop date. Confidentiality, costs and governing law survive." },
        flag: { ko: "납입 기한(롱스톱 데이트)이 없는 경우입니다. 조건이 안 갖춰져도 계약에서 빠져나오기 어렵습니다.", en: "No long-stop date" } }
    ]
  };

  var i = G.contracts.map(function (c) { return c.id; }).indexOf("rcps");
  G.contracts.splice(i < 0 ? G.contracts.length : i + 1, 0, cb);
  G.contracts.forEach(function (c) {
    if (c.id === "rcps") { c.code = "4-1"; c.title = { ko: "SSA – 신주인수계약 (RCPS)", en: "SSA – Share Subscription Agreement (RCPS)" }; }
  });
  if (G.files) G.files.cb = { ko: "ko-cb.docx", en: "en-cb.docx" };
  if (G.fileNames) { G.fileNames["ko-cb.docx"] = "SSA_CB_전환사채인수계약서_예시.docx"; G.fileNames["en-cb.docx"] = "SSA_CB_Convertible_Bond_Subscription_Agreement_Sample.docx"; }
  if (G.jurOf) G.jurOf.cb = ["ALL"];
  if (G.groupOf) G.groupOf.cb = "doc";
  if (G.flow) {
    var j = G.flow.map(function (f) { return f.id; }).indexOf("rcps");
    if (j >= 0) G.flow[j].stage = { ko: "4. 본계약 (신주·RCPS)", en: "4. Definitive (primary · RCPS)" };
    G.flow.splice(j < 0 ? G.flow.length : j + 1, 0, {
      id: "cb",
      stage: { ko: "4. 본계약 (신주·CB)", en: "4. Definitive (primary · CB)" },
      bind: { ko: "전체 구속", en: "Fully binding" },
      who: { ko: "리드 투자자 자문사 또는 회사", en: "Lead investor's counsel or the company" }
    });
  }
})();
