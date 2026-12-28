window.GUIDE = window.GUIDE || {};
/* English sample forms under Singapore law for the KVCA-based additions: common shares, CPS and BW.
   Singapore points: no par value (Companies Act s.62A), s.161 approval to issue shares and convertibles,
   s.75 preference rights in the constitution, s.74 class rights, s.74A conversion, s.63 return of allotment (14 days),
   s.403 dividends only out of profits, SFA private placement exemptions, interest withholding tax. [●] = to be completed. */
(function () {
  var T = GUIDE.TPL = GUIDE.TPL || {}; T.en = T.en || {};
  var parties = [["Company", "[Company Name] Pte. Ltd.", "Name: [●]  Title: [●]"], ["Founders", "[●]", ""], ["Investor", "[Investor Name] Securities Co., Ltd.", "Name: [●]  Title: [●]"]];
  var closing = "IN WITNESS WHEREOF, the parties have executed this Agreement on the date first written above.";
  var intro = function (name) { return ["This " + name + " (this “Agreement”) is made on [date] among (1) [Company Name] Pte. Ltd., a private company limited by shares incorporated in Singapore (UEN [●]) (the “Company”); (2) the persons listed in Schedule 1 (the “Founders”); and (3) [Investor Name] Securities Co., Ltd., a company incorporated in the Republic of Korea (the “Investor”)."]; };
  var approvals = "The Company confirms that (a) its shareholders have approved the issue under section 161 of the Companies Act 1967 (the “Companies Act”), (b) all pre-emption rights under its constitution or any agreement have been waived in writing, and (c) the issue is made under an exemption from prospectus requirements under the Securities and Futures Act 2001 (offer to the Investor as an institutional or accredited investor, or a private placement under section 272B).";
  var conditions = function (extra) {
    return ["Completion is conditional on: (a) the Warranties being true and accurate at signing and Completion; (b) board and shareholder resolutions approving the issue (including approval under section 161 of the Companies Act)" + (extra || "") + "; (c) written waivers of pre-emption rights; (d) execution of the Shareholders’ Agreement; (e) the pre-Completion actions in Schedule 3 having been completed; (f) the Investor’s investment committee approval and completion of Korean regulatory approvals and filings, including the overseas direct investment report under the Foreign Exchange Transactions Act; and (g) no material adverse change. The Investor may waive any condition in writing.",
      "If the conditions are not satisfied or waived by [long-stop date], either the Investor or the Company may terminate this Agreement by notice."];
  };
  var completion = function (what) {
    return ["4.1 At Completion the Investor shall pay the Subscription Price to the Company’s designated bank account, and the Company shall allot and issue the " + what + " credited as fully paid and deliver: certified resolutions; " + (what === "Subscription Shares" ? "" : "the amended constitution; ") + "the updated electronic register of members as shown on ACRA BizFile+; share certificates; and an officer’s certificate confirming the conditions.",
      "4.2 The Company shall lodge the return of allotment with ACRA within fourteen (14) days after allotment (Companies Act section 63) and deliver to the Investor a business profile showing the Investor as a member. [Note: Singapore shares have no par value (section 62A); the issue price is credited to share capital. No stamp duty is payable on a new issue of shares.]"];
  };
  var warranties = {
    h: "6. Warranties and Indemnity",
    p: ["6.1 The Company and the Founders jointly and severally warrant to the Investor that each statement in Schedule 4 (the “Warranties”) is true, accurate and not misleading at signing and at Completion, except as fairly disclosed in the Disclosure Letter.",
      "6.2 The Company shall indemnify the Investor against losses arising from any breach of the Warranties. Each Founder is liable for breaches caused by his or her fraud, wilful misconduct or gross negligence, up to [the Subscription Price]. Claims must be notified within [three] years after Completion."]
  };
  var reg = { h: "7. Regulatory Cap", p: ["The Investor may, by notice, elect to receive non-voting shares or defer conversion or exercise to the extent that holding voting shares would cause it to exceed any ownership limit under applicable law without regulatory approval."] };
  var law = function (n) { return { h: n + ". Governing Law and Disputes", p: ["This Agreement is governed by the laws of Singapore. Any dispute shall be finally resolved by arbitration administered by the Singapore International Arbitration Centre (SIAC) under its rules in force at the time, seated in Singapore, before [one / three] arbitrator(s), in English."] }; };
  var term = function (n) { return { h: n + ". Termination", p: ["The Investor may terminate this Agreement before Completion if any Warranty is materially untrue or the Company or a Founder materially breaches this Agreement and does not cure within fifteen (15) days of notice. Clauses on confidentiality, costs and governing law survive termination."] }; };
  var schWarr = { h: "Schedule 4 – Warranties", p: [
    "1. Capacity and authority; due incorporation and live status on ACRA; constitution and registers complete and up to date.",
    "2. Capitalisation table complete and accurate, matching the electronic register of members; no other options, warrants or convertible rights.",
    "3. Accounts prepared under Singapore Financial Reporting Standards; no undisclosed liabilities; dividends paid only out of profits (Companies Act section 403).",
    "4. No litigation, investigations, winding-up, judicial management or schemes under the Insolvency, Restructuring and Dissolution Act 2018.",
    "5. Taxes, CPF contributions and GST filed and paid.",
    "6. All intellectual property owned by or licensed to the Company; employees and founders have assigned inventions.",
    "7. Compliance with the Personal Data Protection Act 2012, the Employment Act 1968 and, where relevant, MAS licensing under the Payment Services Act 2019 or the Securities and Futures Act 2001.",
    "8. Register of registrable controllers maintained and lodged with ACRA.",
    "9. No change-of-control or termination rights triggered by the Transaction; related-party arrangements fully disclosed.",
    "10. Compliance with anti-bribery (Prevention of Corruption Act 1960), anti-money laundering and sanctions laws."] };
  var sch1 = { h: "Schedule 1 – Founders", p: ["[Name, NRIC/passport, address, shareholding]"] };
  var sch3 = { h: "Schedule 3 – Pre-Completion Actions", p: ["[Insert diligence findings to be cured]"] };
  var sch5 = { h: "Schedule 5 – Use of Proceeds", p: ["[Budget by category]"] };
  var proceeds = { h: "5. Use of Proceeds", p: ["The Company shall use the Subscription Price only for the purposes in Schedule 5 and not to repay loans from Founders or to lend to related parties."] };

  T.en.common = {
    title: "Share Subscription Agreement (Ordinary Shares)",
    intro: intro("Share Subscription Agreement"),
    articles: [
      { h: "1. Definitions", p: ["“Shareholders’ Agreement” means the shareholders’ agreement among the Company, the Founders and the Investor dated the date of this Agreement. “Disclosure Letter” means the letter from the Company and the Founders to the Investor dated the date of this Agreement. Other terms are defined in Schedule 4."] },
      { h: "2. Subscription", p: ["2.1 The Investor subscribes for [●] ordinary shares in the capital of the Company (the “Subscription Shares”) at [S$/US$][●] per share, for an aggregate subscription price of [●] (the “Subscription Price”).", "2.2 The Subscription Shares rank equally with the existing ordinary shares. The Investor’s rights as a shareholder (consents, information, board nomination, pre-emption, tag-along and put option) are set out in the Shareholders’ Agreement, which shall be signed on the date of this Agreement.", "2.3 " + approvals] },
      { h: "3. Conditions", p: conditions("") },
      { h: "4. Completion", p: completion("Subscription Shares") },
      proceeds, warranties, reg, term(8), law(9)
    ],
    annex: [sch1, { h: "Schedule 2 – [Reserved]", p: ["[Ordinary shares carry the rights in the constitution; no preferences apply.]"] }, sch3, schWarr, sch5],
    closing: closing, date: "", parties: parties
  };

  T.en.cps = {
    title: "Share Subscription Agreement (Convertible Preference Shares)",
    intro: intro("Share Subscription Agreement"),
    articles: [
      { h: "1. Definitions", p: ["“CPS” means the Series [●] convertible preference shares in the capital of the Company with the rights in Schedule 2. “Shareholders’ Agreement” means the shareholders’ agreement dated the date of this Agreement. Other terms are defined in Schedule 4."] },
      { h: "2. Subscription", p: ["2.1 The Investor subscribes for [●] CPS (the “Subscription Shares”) at [S$/US$][●] per share, for an aggregate subscription price of [●] (the “Subscription Price”).", "2.2 Before Completion the Company shall adopt an amended constitution setting out the rights attaching to the CPS as summarised in Schedule 2, as required by section 75 of the Companies Act for preference shares, including the conversion mechanics permitted by section 74A.", "2.3 " + approvals] },
      { h: "3. Conditions", p: conditions(" and a special resolution adopting the amended constitution") },
      { h: "4. Completion", p: completion("CPS") },
      proceeds, warranties, reg, term(8), law(9)
    ],
    annex: [sch1,
      { h: "Schedule 2 – Rights of the CPS", p: [
        "(a) Voting: one vote per CPS on an as-converted basis. Any variation of CPS rights requires the consent of holders of at least [75]% of the CPS (Companies Act section 74).",
        "(b) Dividends: cumulative preferential dividend of [●]% per annum of the issue price, payable only out of profits (Companies Act section 403); thereafter participating pari passu with ordinary shares. Declared but unpaid dividends survive conversion.",
        "(c) Liquidation: on a winding-up or deemed liquidation event (merger, sale of all or substantially all assets or change of control), the issue price plus [●]% per annum and unpaid dividends in priority to ordinary shares; thereafter participating pro rata if ordinary shares would receive more per share.",
        "(d) Conversion: at any time into ordinary shares at 1:1, subject to adjustment; automatic on a Qualified IPO or at the end of [●] years from issue.",
        "(e) Anti-dilution: broad-based weighted average adjustment (new price = old price × (A + B) / (A + C)) for issues below the conversion price, excluding approved ESOP grants, existing convertibles and M&A issues; adjustment to [70]% of the IPO offer price if lower; proportional adjustment for bonus issues, share splits and consolidations. As Singapore shares have no par value, no par-value floor applies; the parties may agree a minimum conversion price of [●].",
        "(f) No redemption. [Note: the Investor’s exit protection is the put option in the Shareholders’ Agreement.]"] },
      sch3, schWarr, sch5],
    closing: closing, date: "", parties: parties
  };

  T.en.bw = {
    title: "Bond and Warrant Subscription Agreement",
    intro: intro("Bond and Warrant Subscription Agreement"),
    articles: [
      { h: "1. Definitions", p: ["“Bonds” means the [●]% secured / unsecured bonds due [date] issued under clause 2. “Warrants” means the detachable warrants to subscribe for ordinary shares issued with the Bonds. “Exercise Price” means [●] per ordinary share, subject to adjustment. Other terms are defined in Schedule 2."] },
      { h: "2. Subscription", p: ["2.1 The Company shall issue, and the Investor shall subscribe for, registered Bonds with an aggregate principal amount of [●] at 100% of their principal amount, together with Warrants entitling the holder to subscribe for ordinary shares with an aggregate Exercise Price equal to [100]% of the principal amount.", "2.2 The Bonds bear interest at [●]% per annum, payable [quarterly] in arrear, and mature on [date] (the “Maturity Date”), when the Company shall repay the principal together with a premium giving a yield of [●]% per annum (compounded [annually]), less interest paid.", "2.3 The Company confirms that its shareholders have approved, under section 161 of the Companies Act, the issue of the Warrants and of the shares issuable on their exercise, and that the offer is made under an exemption under the Securities and Futures Act 2001. The Company shall keep a register of Bondholders and a register of Warrantholders."] },
      { h: "3. Conditions", p: conditions(" and approval of the issue of the Warrants and the shares issuable on exercise") },
      { h: "4. Completion", p: ["4.1 On Completion the Investor shall pay the subscription amount to the Company’s designated account.", "4.2 The Company shall deliver the Bond certificate, the Warrant certificate, extracts of the registers of Bondholders and Warrantholders and certified copies of the approving resolutions."] },
      { h: "5. Warrants", p: ["5.1 The Warrants may be exercised at any time from [●] months after issue until the day before the Maturity Date by delivering an exercise notice and the Warrant certificate.", "5.2 The Exercise Price may be paid in cash or by surrender of Bonds of an equal principal amount, in which case the Company shall pay accrued interest on the surrendered Bonds at the yield to maturity up to the exercise date.", "5.3 The Company shall allot the shares within [ten] business days after exercise and lodge the return of allotment with ACRA within fourteen (14) days. On exercise the Investor shall accede to the Shareholders’ Agreement or hold equivalent rights.", "5.4 The Warrants are detachable and may be transferred separately from the Bonds, subject to the Securities and Futures Act 2001."] },
      { h: "6. Adjustment of the Exercise Price", p: ["The Exercise Price shall be adjusted (a) on any issue of shares or equity-linked securities below the Exercise Price, on a broad-based weighted average basis, excluding approved ESOP grants, existing convertibles and M&A issues; (b) proportionally on any bonus issue, share dividend, subdivision, consolidation, merger or demerger; and (c) on an IPO or reverse takeover, to [70]% of the offer price or market price if lower. As Singapore shares have no par value, no par-value floor applies; the parties may agree a minimum Exercise Price of [●]."] },
      { h: "7. Early Redemption", p: ["The Investor may require early redemption of all or part of the Bonds on [each [●]-month date from the [●] anniversary of issue] at the principal amount plus [●]% per annum (compounded annually), less interest paid, within [60] days of the request. Exercise or transfer of the Warrants does not affect this right."] },
      { h: "8. Events of Default", p: ["If (a) any amount due is not paid when due; (b) the Company becomes insolvent or subject to winding-up, judicial management or a scheme under the Insolvency, Restructuring and Dissolution Act 2018, or ceases business; (c) the Company disposes of all or a material part of its business or assets; (d) the auditors issue a disclaimer or adverse opinion; (e) the Company or a Founder materially breaches this Agreement and fails to cure within [15] days of notice; or (f) any other indebtedness of the Company is accelerated, the Investor may by notice declare the Bonds immediately due at the amount payable at maturity together with default interest at [●]% per annum."] },
      { h: "9. Undertakings, Information and Consents", p: ["9.1 Until the Bonds are repaid and the Warrants exercised or expired, the Company shall not without the Investor’s prior written consent incur indebtedness or grant security outside the ordinary course, merge, sell all or a material part of its business, amend its constitution, issue shares below the Exercise Price, or transfer key intellectual property.", "9.2 The Company shall use the proceeds only as set out in Schedule 4 and deliver quarterly management accounts within [45] days and audited annual accounts within [90] days after each financial year.", "9.3 The Investor may nominate [one] board observer. The Founders shall not transfer their shares without the Investor’s consent, and the Investor has a right of first refusal and tag-along right on any permitted transfer."] },
      { h: "10. Taxes", p: ["All payments shall be made without deduction unless required by law. Interest paid to the Investor may be subject to Singapore withholding tax, which may be reduced under the Korea–Singapore tax treaty; the Company shall provide receipts and cooperate in claiming treaty relief."] },
      { h: "11. Warranties and Indemnity", p: ["11.1 The Company and the Founders warrant that the statements in Schedule 5 are true and accurate at signing and Completion.", "11.2 The Company shall indemnify the Investor against losses arising from any breach. Each Founder is liable for breaches caused by his or her fraud, wilful misconduct or gross negligence. Claims must be notified within [three] years after Completion."] },
      { h: "12. Regulatory Cap", p: ["The Investor may defer exercise of the Warrants to the extent that holding voting shares would cause it to exceed any ownership limit under applicable law without regulatory approval."] },
      term(13), law(14)
    ],
    annex: [sch1,
      { h: "Schedule 2 – Terms of the Bonds and Warrants", p: ["[Coupon, yield to maturity, interest dates, maturity, denominations, transfer restrictions, Exercise Price and exercise period]"] },
      sch3, { h: "Schedule 4 – Use of Proceeds", p: ["[Budget by category]"] },
      { h: "Schedule 5 – Warranties", p: schWarr.p }],
    closing: closing, date: "", parties: parties
  };

  /* Singapore fixes to the existing CB and RCPS English forms */
  var cb = T.en.cb;
  if (cb && cb.articles) cb.articles.forEach(function (a) {
    a.p = a.p.map(function (x) {
      return x.replace("The Conversion Price shall not fall below the par value of the shares.", "[Korea: the Conversion Price shall not fall below the par value of the shares. Singapore: shares have no par value (Companies Act section 62A), so the parties may agree a minimum Conversion Price of [●].]")
        .replace("authorise the issue of the Bonds and the shares issuable on conversion.", "authorise the issue of the Bonds and the shares issuable on conversion. [Note: Singapore — shareholders’ approval under Companies Act section 161 is required for convertible securities, and the offer must fall within an exemption under the Securities and Futures Act 2001.]")
        .replace("payable [quarterly] in arrear, and mature", "payable [quarterly] in arrear [Note: Singapore — interest paid to a non-resident may be subject to withholding tax, reducible under the Korea–Singapore tax treaty], and mature");
    });
  });
  var ssa = T.en.ssa;
  if (ssa && ssa.annex) ssa.annex.forEach(function (a) {
    a.p = a.p.map(function (x) {
      return x.replace("out of funds lawfully available.", "out of funds lawfully available [Note: Singapore — redemption must satisfy Companies Act section 70: fully paid shares, out of profits, the proceeds of a fresh issue or capital with a solvency statement].")
        .replace("(f) Anti-dilution: broad-based weighted average adjustment for issues below the conversion price, with customary exceptions.", "(f) Anti-dilution: broad-based weighted average adjustment for issues below the conversion price, with customary exceptions. [Singapore: no par value, so no par-value floor applies.]");
    });
  });
})();

/* LOC – 투자확약서 sample (ko / en) */
(function () {
  var T = GUIDE.TPL;
  T.ko.loc = {
    title: "투자확약서 (Letter of Commitment)",
    intro: ["수신: [●] 주식회사 대표이사 [●] 귀하", "발신: [●]증권 주식회사 [●]", "", "[●]증권 주식회사(이하 “당사”)는 [20[●]년 [●]월 [●]일 투자심의위원회 승인에 따라] 귀사(이하 “회사”)에 대한 투자를 아래 조건으로 확약합니다."],
    articles: [
      { h: "1. 확약 내용", p: ["가. 투자 형태: [보통주 / 전환우선주 / 상환전환우선주 / 전환사채 / 신주인수권부사채] 신주 인수", "나. 확약 금액: 최대 금 [●]원", "다. 투자 전 기업가치: 금 [●]원 (1주당 인수가액 금 [●]원)", "라. 주요 조건: 20[●]년 [●]월 [●]일 투자조건합의서(Term sheet)에 따름"] },
      { h: "2. 확약의 조건", p: ["당사의 투자 실행은 다음 조건이 모두 충족되는 것을 조건으로 합니다.", "가. 당사와 회사 간 투자계약 및 주주간계약(이하 “본계약”) 체결", "나. 실사 결과 중대한 문제가 없을 것", "다. 본 확약서 발행일 이후 회사에 중대한 부정적 변동이 없을 것", "라. 관련 법령(금융산업의 구조개선에 관한 법률, 외국환거래법 등)에 따른 승인·신고 완료", "마. [본 라운드 총 [●]원 이상 모집 / 리드 투자자 확정]"] },
      { h: "3. 구속력", p: ["당사는 제2조의 조건이 충족되면 본계약을 체결할 의무를 부담하며, 투자에 관한 구체적인 권리와 의무는 본계약에 따릅니다. 조건이 충족되지 않거나 유효기간이 지나면 본 확약서는 별도 통지 없이 효력을 잃습니다."] },
      { h: "4. 유효기간", p: ["본 확약서는 발행일부터 20[●]년 [●]월 [●]일까지 유효합니다. 연장은 당사의 서면 동의로만 할 수 있습니다."] },
      { h: "5. 사용 목적 및 제출처", p: ["회사는 본 확약서를 [정부 지원사업명 / 금융기관명 / 공동투자자] 제출 목적으로만 사용할 수 있으며, 그 밖의 공개, 보도, 홍보에 사용하려면 당사의 사전 서면 동의를 받아야 합니다."] },
      { h: "6. 양도 금지", p: ["회사는 본 확약서상의 권리를 제3자에게 양도하거나 담보로 제공할 수 없습니다. 당사는 당사의 계열회사 또는 당사가 지정하는 자로 하여금 투자하게 할 수 있습니다."] },
      { h: "7. 책임 제한", p: ["당사는 본 확약서와 관련하여 간접손해, 특별손해 및 일실이익에 대하여 책임지지 않으며, 당사의 책임은 [확약 금액의 [●]%]를 한도로 합니다."] },
      { h: "8. 비밀유지 및 준거법", p: ["본 확약서의 내용은 제5조의 제출처 외에는 비밀로 유지합니다. 본 확약서는 대한민국 법에 따르며, 분쟁은 서울중앙지방법원을 제1심 관할법원으로 합니다."] }
    ],
    date: "20[●]년 [●]월 [●]일",
    parties: [["발신", "[●]증권 주식회사", "[직위] [●]"], ["확인 (회사)", "[●] 주식회사", "대표이사 [●]"]]
  };
  T.en.loc = {
    title: "Letter of Commitment",
    intro: ["To: [Company Name] (the “Company”), Attn: [CEO]", "From: [Investor Name] Securities Co., Ltd. (the “Investor”)", "", "Following the approval of our investment committee on [date], the Investor commits to invest in the Company on the terms below."],
    articles: [
      { h: "1. Commitment", p: ["(a) Instrument: [ordinary shares / convertible preference shares / RCPS / convertible bonds / bonds with warrants].", "(b) Committed amount: up to [●].", "(c) Pre-money valuation: [●] (price per share [●]).", "(d) Other terms: as set out in the term sheet dated [date]."] },
      { h: "2. Conditions", p: ["Funding is conditional on: (a) signing of the subscription agreement and shareholders’ agreement (the “Definitive Agreements”); (b) satisfactory due diligence; (c) no material adverse change since the date of this letter; (d) all required regulatory approvals and filings, including Korean foreign exchange filings; and (e) [a minimum round size of [●] / confirmation of the lead investor]."] },
      { h: "3. Binding Effect", p: ["Once the conditions are met, the Investor is bound to enter into the Definitive Agreements, which will govern the investment. If the conditions are not met or this letter expires, it lapses without notice."] },
      { h: "4. Validity", p: ["This letter is valid until [date]. Any extension must be in writing signed by the Investor."] },
      { h: "5. Permitted Use", p: ["The Company may use this letter only for submission to [named programme, lender or co-investors]. Any other disclosure, press release or marketing use requires the Investor’s prior written consent."] },
      { h: "6. No Assignment", p: ["The Company may not assign or charge its rights under this letter. The Investor may designate an affiliate to make the investment."] },
      { h: "7. Limitation of Liability", p: ["The Investor is not liable for indirect, special or consequential loss or loss of profit, and its aggregate liability is capped at [[●]% of the committed amount]."] },
      { h: "8. Confidentiality and Governing Law", p: ["This letter is confidential except to the permitted recipients. It is governed by the laws of [the Republic of Korea / Singapore], and disputes are subject to [the Seoul Central District Court / SIAC arbitration in Singapore]."] }
    ],
    date: "[date]",
    parties: [["Investor", "[Investor Name] Securities Co., Ltd.", "Name: [●]  Title: [●]"], ["Acknowledged (Company)", "[Company Name]", "Name: [●]  Title: [●]"]]
  };
})();
