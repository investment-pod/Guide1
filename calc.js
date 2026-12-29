/* 가치평가 간이 계산기 (v1)
   - 각 평가 방법 카드의 [간이 계산기] 버튼으로 열림
   - 공통 입력: 최근 3년 실적 (매출, ARR, EBITDA, 잉여현금흐름) + 순현금·주식수
   - 방법별 가정은 METHODS[id].fields 에서, 계산은 METHODS[id].calc 에서 관리 (추후 업데이트 시 여기만 수정)
   - 입력값은 이 브라우저에만 저장(localStorage), 공유되지 않음 */
(function () {
  var KEY = "pod-calc-v1";
  var Y = new Date().getFullYear();
  var DEF = {
    unit: "억원",
    years: [String(Y - 3), String(Y - 2), String(Y - 1)],
    rev: ["", "", ""], arr: ["", "", ""], ebitda: ["", "", ""], fcf: ["", "", ""],
    netCash: "", shares: "",
    m: {}
  };
  var S = load();
  function load() {
    try { var x = JSON.parse(localStorage.getItem(KEY) || "null"); if (x && x.years) return Object.assign(JSON.parse(JSON.stringify(DEF)), x); } catch (e) {}
    return JSON.parse(JSON.stringify(DEF));
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  /* 음수 입력: "-100", "−100", "△100"(재무제표 표기), "(100)" 모두 음수로 읽음 */
  function num(v) {
    if (v === "" || v == null) return NaN;
    var t = String(v).replace(/,/g, "").replace(/\s/g, "").replace(/[−–]/g, "-"), neg = false;
    if (/^\(.*\)$/.test(t)) { neg = true; t = t.slice(1, -1); }
    if (/^[△▵]/.test(t)) { neg = true; t = t.slice(1); }
    var n = parseFloat(t); if (!isFinite(n)) return NaN;
    return neg ? -Math.abs(n) : n;
  }
  function ok(n) { return typeof n === "number" && isFinite(n); }
  function fmt(n, d) {
    if (!ok(n)) return "–";
    d = d == null ? (Math.abs(n) >= 100 ? 0 : 1) : d;
    return n.toLocaleString("ko-KR", { minimumFractionDigits: d, maximumFractionDigits: d });
  }
  function pct(n, d) { return ok(n) ? fmt(n * 100, d == null ? 1 : d) + "%" : "–"; }
  function U() { return esc(S.unit || ""); }

  /* ---------- shared metrics from the 3-year inputs ---------- */
  function fin() {
    var rev = S.rev.map(num), arr = S.arr.map(num), eb = S.ebitda.map(num), fcf = S.fcf.map(num);
    var last = function (a) { for (var i = 2; i >= 0; i--) if (ok(a[i])) return a[i]; return NaN; };
    var cagr = NaN;
    if (ok(rev[0]) && ok(rev[2]) && rev[0] > 0 && rev[2] > 0) cagr = Math.pow(rev[2] / rev[0], 1 / 2) - 1;
    else if (ok(rev[1]) && ok(rev[2]) && rev[1] > 0) cagr = rev[2] / rev[1] - 1;
    var yoy = ok(rev[1]) && ok(rev[2]) && rev[1] > 0 ? rev[2] / rev[1] - 1 : NaN;
    var arrLast = last(arr), revLast = last(rev);
    return {
      rev: rev, arr: arr, ebitda: eb, fcf: fcf,
      revLast: revLast, arrLast: arrLast, metric: ok(arrLast) ? arrLast : revLast, metricName: ok(arrLast) ? "ARR" : "매출",
      ebitdaLast: last(eb), fcfLast: last(fcf),
      cagr: cagr, yoy: yoy,
      fcfMargin: ok(last(fcf)) && ok(revLast) && revLast > 0 ? last(fcf) / revLast : NaN,
      netCash: ok(num(S.netCash)) ? num(S.netCash) : 0, shares: num(S.shares)
    };
  }
  function clampG(g, def) { if (!ok(g)) return def; return Math.max(-0.3, Math.min(g, 1.0)); }

  /* ---------- result helpers ---------- */
  function big(label, v, sub) {
    return '<div class="cx-big"><span>' + esc(label) + "</span><b>" + fmt(v) + " <small>" + U() + "</small></b>" + (sub ? "<em>" + sub + "</em>" : "") + "</div>";
  }
  function rows(list) {
    return '<dl class="cx-rows">' + list.map(function (r) { return "<div><dt>" + esc(r[0]) + "</dt><dd>" + r[1] + "</dd></div>"; }).join("") + "</dl>";
  }
  function warn(t) { return '<p class="cx-warn">' + esc(t) + "</p>"; }
  function perShare(eq, f) { return ok(f.shares) && f.shares > 0 ? fmt(eq / f.shares * (S.unit === "억원" ? 1e8 : S.unit === "백만원" ? 1e6 : 1), 0) + (S.unit === "억원" || S.unit === "백만원" ? " 원" : " " + U()) : "–"; }

  /* ---------- methods: fields (assumptions) + calc ---------- */
  var METHODS = {
    recent: {
      title: "최근 라운드 가격",
      uses3y: false,
      fields: [
        ["price", "최근 라운드 주당 발행가", "원 (또는 해당 통화)", ""],
        ["roundShares", "라운드 후 완전희석 주식수", "주 (비우면 공통 입력의 주식수)", ""],
        ["adj", "라운드 이후 조정", "% (실적·시장 변화 반영, 예: -20)", "0"]
      ],
      calc: function (a, f) {
        var price = num(a.price), sh = ok(num(a.roundShares)) ? num(a.roundShares) : f.shares, adj = (num(a.adj) || 0) / 100;
        if (!ok(price) || !ok(sh)) return warn("주당 발행가와 주식수를 입력하세요.");
        var div = S.unit === "억원" ? 1e8 : S.unit === "백만원" ? 1e6 : 1;
        var post = price * sh / div, val = post * (1 + adj);
        return big("추정 기업가치 (지분가치)", val, "라운드 Post-money " + fmt(post) + " " + U() + (adj ? " × (1 " + (adj > 0 ? "+ " : "− ") + pct(Math.abs(adj), 0) + ")" : "")) +
          rows([
            ["최근 매출 대비", ok(f.revLast) && f.revLast > 0 ? fmt(val / f.revLast, 1) + "배" : "–"],
            ["최근 ARR 대비", ok(f.arrLast) && f.arrLast > 0 ? fmt(val / f.arrLast, 1) + "배" : "–"],
            ["매출 성장률 (CAGR)", pct(f.cagr)]
          ]) + '<p class="cx-note">주당 가격에는 우선주 권리 가치가 포함돼 있어 보통주 가치보다 높게 나옵니다. 위 배수를 유사기업과 비교해 가격이 과한지 확인하세요.</p>';
      }
    },
    arr: {
      title: "ARR·매출 배수",
      uses3y: true,
      fields: [
        ["mult", "적용 배수 (EV/ARR 또는 EV/매출)", "배 · 유사 상장사·거래 사례 기준으로 입력", "12.5"],
        ["disc", "비상장·규모 할인", "%", "20"],
        ["spread", "범위 (배수 ±)", "%", "20"]
      ],
      calc: function (a, f) {
        if (!ok(f.metric)) return warn("최근 연도 ARR 또는 매출을 입력하세요.");
        var m = num(a.mult), d = (num(a.disc) || 0) / 100, sp = (num(a.spread) || 0) / 100;
        if (!ok(m)) return warn("적용 배수를 입력하세요.");
        var ev = function (mm) { return f.metric * mm * (1 - d); };
        var base = ev(m) + f.netCash;
        return big("추정 지분가치 (기준)", base, f.metricName + " " + fmt(f.metric) + " × " + fmt(m, 1) + "배 × (1 − " + pct(d, 0) + ") + 순현금 " + fmt(f.netCash)) +
          rows([
            ["범위 (낮음 ~ 높음)", fmt(ev(m * (1 - sp)) + f.netCash) + " ~ " + fmt(ev(m * (1 + sp)) + f.netCash) + " " + U()],
            ["기업가치 (EV)", fmt(ev(m)) + " " + U()],
            ["매출 성장률 (CAGR / 최근 YoY)", pct(f.cagr) + " / " + pct(f.yoy)],
            ["주당 가치", perShare(base, f)]
          ]) + '<p class="cx-note">성장률이 높고 NRR·매출총이익률이 좋을수록 배수를 높게, 고객 집중도가 높거나 일회성 매출 비중이 크면 낮게 잡습니다.</p>';
      }
    },
    vc: {
      title: "VC Method",
      uses3y: true,
      fields: [
        ["years", "보유 기간 (Exit까지)", "년", "5"],
        ["g", "Exit까지 연 매출 성장률", "% (비우면 3년 CAGR, 최대 100%)", ""],
        ["exitMult", "Exit 배수 (EV/매출)", "배", "4"],
        ["r", "목표 수익률 (할인율)", "% / 년", "50"],
        ["dil", "Exit까지 추가 희석", "%", "30"],
        ["inv", "이번 투자금액", U, ""]
      ],
      calc: function (a, f) {
        if (!ok(f.revLast) || f.revLast <= 0) return warn("최근 연도 매출을 입력하세요. 매출 전 단계라면 Scorecard 계산기를 쓰세요.");
        var n = num(a.years) || 5, g = ok(num(a.g)) ? num(a.g) / 100 : clampG(f.cagr, 0.3), em = num(a.exitMult), r = (num(a.r) || 0) / 100, dil = (num(a.dil) || 0) / 100, inv = num(a.inv);
        if (!ok(em)) return warn("Exit 배수를 입력하세요.");
        var exitRev = f.revLast * Math.pow(1 + g, n), exitVal = exitRev * em;
        var post = exitVal / Math.pow(1 + r, n) * (1 - dil);
        var out = big("현재 Post-money 상한", post, "Exit 가치 " + fmt(exitVal) + " ÷ (1 + " + pct(r, 0) + ")^" + n + " × (1 − 희석 " + pct(dil, 0) + ")");
        var list = [
          ["적용 성장률", pct(g) + (ok(num(a.g)) ? "" : " (3년 CAGR 기준)")],
          ["Exit 연도 매출", fmt(exitRev) + " " + U()],
          ["Exit 기업가치", fmt(exitVal) + " " + U()],
          ["요구 회수 배수", fmt(Math.pow(1 + r, n), 1) + "배"]
        ];
        if (ok(inv) && inv > 0) {
          list.push(["Pre-money 상한", fmt(post - inv) + " " + U()]);
          list.push(["필요 지분율", pct(inv / post)]);
        }
        return out + rows(list) + '<p class="cx-note">이 값보다 높은 가격에 투자하면 목표 수익률에 못 미칩니다. 성장률·Exit 배수를 바꿔 가며 시나리오별로 확인하세요.</p>';
      }
    },
    dcf: {
      title: "DCF",
      uses3y: true,
      fields: [
        ["g1", "1년차 매출 성장률", "% (비우면 3년 CAGR, 최대 100%)", ""],
        ["m5", "5년차 목표 FCF 마진", "%", "15"],
        ["r", "할인율", "% (초기기업은 VC 요구수익률 수준)", "35"],
        ["tg", "영구 성장률", "%", "3"]
      ],
      calc: function (a, f) {
        if (!ok(f.revLast) || f.revLast <= 0) return warn("최근 연도 매출을 입력하세요.");
        var g1 = ok(num(a.g1)) ? num(a.g1) / 100 : clampG(f.cagr, 0.3), m5 = (num(a.m5) || 0) / 100, r = (num(a.r) || 0) / 100, tg = (num(a.tg) || 0) / 100;
        if (r <= tg) return warn("할인율은 영구 성장률보다 커야 합니다.");
        var m0 = ok(f.fcfMargin) ? f.fcfMargin : (ok(f.ebitdaLast) ? f.ebitdaLast / f.revLast : -0.2);
        var rev = f.revLast, pv = 0, tbl = [], fcf = 0;
        for (var t = 1; t <= 5; t++) {
          var g = g1 + (tg - g1) * (t - 1) / 4, mg = m0 + (m5 - m0) * t / 5;
          rev = rev * (1 + g); fcf = rev * mg;
          var d = fcf / Math.pow(1 + r, t); pv += d;
          tbl.push([String(Number(S.years[2] || Y - 1) + t), rev, g, mg, fcf, d]);
        }
        var tv = fcf > 0 ? fcf * (1 + tg) / (r - tg) : 0, pvtv = tv / Math.pow(1 + r, 5), ev = pv + pvtv, eq = ev + f.netCash;
        var t1 = '<div class="cx-tblw"><table class="cx-tbl"><thead><tr><th>연도</th><th>매출</th><th>성장률</th><th>FCF 마진</th><th>FCF</th><th>현재가치</th></tr></thead><tbody>' +
          tbl.map(function (x) { return "<tr><td>" + x[0] + "</td><td>" + fmt(x[1]) + "</td><td>" + pct(x[2], 0) + "</td><td>" + pct(x[3], 0) + "</td><td>" + fmt(x[4]) + "</td><td>" + fmt(x[5]) + "</td></tr>"; }).join("") + "</tbody></table></div>";
        return big("추정 지분가치", eq, "EV " + fmt(ev) + " + 순현금 " + fmt(f.netCash)) + t1 +
          rows([
            ["5년 FCF 현재가치 합", fmt(pv) + " " + U()],
            ["잔존가치 현재가치", fmt(pvtv) + " " + U() + (ev > 0 ? " (EV의 " + pct(pvtv / ev, 0) + ")" : "")],
            ["시작 FCF 마진", pct(m0) + (ok(f.fcfMargin) ? "" : ok(f.ebitdaLast) ? " (EBITDA 마진으로 대체)" : " (가정)")],
            ["주당 가치", perShare(eq, f)]
          ]) + (fcf <= 0 ? warn("5년차 FCF가 음수라 잔존가치를 0으로 두었습니다. 목표 마진을 확인하세요.") : "") +
          '<p class="cx-note">성장률은 1년차 값에서 5년차에 영구 성장률까지 직선으로 낮아지고, FCF 마진은 현재 수준에서 목표치까지 직선으로 개선된다고 가정했습니다.</p>';
      }
    },
    score: {
      title: "Scorecard",
      uses3y: false,
      fields: [
        ["avg", "비교 기준 평균 Pre-money", U, ""],
        ["w_team", "경영진·팀 (가중치 30%)", "% 평가 (100 = 평균)", "100"],
        ["w_mkt", "시장 규모 (25%)", "%", "100"],
        ["w_prod", "제품·기술 (15%)", "%", "100"],
        ["w_comp", "경쟁 환경 (10%)", "%", "100"],
        ["w_part", "영업·파트너십 (10%)", "%", "100"],
        ["w_fund", "추가 투자 필요성 (5%)", "%", "100"],
        ["w_etc", "기타 (5%)", "%", "100"]
      ],
      calc: function (a) {
        var avg = num(a.avg);
        if (!ok(avg)) return warn("같은 지역·단계 스타트업의 평균 Pre-money를 입력하세요.");
        var W = [["w_team", .30], ["w_mkt", .25], ["w_prod", .15], ["w_comp", .10], ["w_part", .10], ["w_fund", .05], ["w_etc", .05]];
        var mult = W.reduce(function (s, w) { var v = num(a[w[0]]); return s + w[1] * (ok(v) ? v : 100) / 100; }, 0);
        return big("추정 Pre-money", avg * mult, "평균 " + fmt(avg) + " × 조정계수 " + fmt(mult, 2)) +
          '<p class="cx-note">항목별로 평균 대비 몇 %인지 입력합니다 (예: 팀이 평균보다 훨씬 강하면 150, 약하면 70). 3년 실적은 쓰지 않습니다.</p>';
      }
    },
    comps: {
      title: "유사거래 사례",
      uses3y: true,
      fields: (function () {
        var f = [];
        for (var i = 1; i <= 5; i++) { f.push(["c" + i + "n", "사례 " + i + " 회사명", "", ""]); f.push(["c" + i + "v", "사례 " + i + " 기업가치", U, ""]); f.push(["c" + i + "m", "사례 " + i + " ARR 또는 매출", U, ""]); }
        return f;
      })(),
      calc: function (a, f) {
        if (!ok(f.metric)) return warn("대상회사의 최근 연도 ARR 또는 매출을 입력하세요.");
        var ms = [], names = [];
        for (var i = 1; i <= 5; i++) { var v = num(a["c" + i + "v"]), m = num(a["c" + i + "m"]); if (ok(v) && ok(m) && m > 0) { ms.push(v / m); names.push((a["c" + i + "n"] || "사례 " + i) + " " + fmt(v / m, 1) + "배"); } }
        if (!ms.length) return warn("유사 거래를 1건 이상 입력하세요 (기업가치와 ARR 또는 매출).");
        var s = ms.slice().sort(function (x, y) { return x - y; }), mid = s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
        var mean = s.reduce(function (x, y) { return x + y; }, 0) / s.length;
        return big("추정 기업가치 (중앙값 배수)", f.metric * mid, f.metricName + " " + fmt(f.metric) + " × " + fmt(mid, 1) + "배") +
          rows([
            ["범위 (최저 ~ 최고 배수)", fmt(f.metric * s[0]) + " ~ " + fmt(f.metric * s[s.length - 1]) + " " + U()],
            ["평균 배수 적용", fmt(f.metric * mean) + " " + U()],
            ["사례별 배수", esc(names.join(" · "))]
          ]) + '<p class="cx-note">거래 시점(시장 과열기 여부), 단계, 우선주 조건 차이를 감안해 배수를 해석하세요.</p>';
      }
    }
  };

  /* ---------- 상세평가 (DCF) ---------- */
  var DX_DEF = { n: "5", ebmT: "20", da: "3", capex: "5", nwc: "10", tax: "22", rf: "3", mrp: "6", beta: "1.2", sp: "8", kd: "6", dw: "0", wacc: "",
    tv: "gordon", tg: "3", exitMult: "10", mid: "1", nonop: "", pref: "", minority: "", g: [], ebm: [] };
  function dxA() { var A = S.m.dcfx || (S.m.dcfx = {}); Object.keys(DX_DEF).forEach(function (k) { if (A[k] == null) A[k] = JSON.parse(JSON.stringify(DX_DEF[k])); }); return A; }
  function dxRun(A, f, override) {
    override = override || {};
    var n = Math.max(3, Math.min(10, Math.round(num(A.n) || 5)));
    var tax = (num(A.tax) || 0) / 100, da = (num(A.da) || 0) / 100, cx = (num(A.capex) || 0) / 100, nwc = (num(A.nwc) || 0) / 100;
    var tg = override.tg != null ? override.tg : (num(A.tg) || 0) / 100;
    var ke = (num(A.rf) || 0) / 100 + (num(A.beta) || 0) * (num(A.mrp) || 0) / 100 + (num(A.sp) || 0) / 100;
    var dw = Math.max(0, Math.min(1, (num(A.dw) || 0) / 100));
    var waccCalc = (1 - dw) * ke + dw * (num(A.kd) || 0) / 100 * (1 - tax);
    var w = override.w != null ? override.w : (ok(num(A.wacc)) ? num(A.wacc) / 100 : waccCalc);
    var exitM = override.em != null ? override.em : num(A.exitMult);
    var g0 = clampG(f.cagr, 0.3), m0 = ok(f.ebitdaLast) && f.revLast > 0 ? f.ebitdaLast / f.revLast : 0, mT = (num(A.ebmT) || 0) / 100;
    var rev = f.revLast, rows = [], pv = 0, last = null;
    for (var t = 1; t <= n; t++) {
      var gAuto = g0 + (tg - g0) * (t - 1) / (n - 1), mAuto = m0 + (mT - m0) * t / n;
      var g = ok(num(A.g[t - 1])) ? num(A.g[t - 1]) / 100 : gAuto, mg = ok(num(A.ebm[t - 1])) ? num(A.ebm[t - 1]) / 100 : mAuto;
      var prev = rev; rev = rev * (1 + g);
      var ebitda = rev * mg, dna = rev * da, ebit = ebitda - dna, taxes = ebit > 0 ? ebit * tax : 0;
      var fcf = ebit - taxes + dna - rev * cx - nwc * (rev - prev);
      var df = Math.pow(1 + w, A.mid === "1" ? t - 0.5 : t), p = fcf / df; pv += p;
      last = { rev: rev, ebitda: ebitda, fcf: fcf };
      rows.push({ t: t, g: g, gAuto: gAuto, mg: mg, mAuto: mAuto, rev: rev, ebitda: ebitda, ebit: ebit, taxes: taxes, dna: dna, capex: rev * cx, dnwc: nwc * (rev - prev), fcf: fcf, df: df, pv: p });
    }
    var tv = A.tv === "exit" ? last.ebitda * exitM : (w > tg ? last.fcf * (1 + tg) / (w - tg) : NaN);
    var pvtv = tv / Math.pow(1 + w, n), ev = pv + pvtv;
    var eq = ev + f.netCash + (num(A.nonop) || 0) - (num(A.pref) || 0) - (num(A.minority) || 0);
    return { n: n, rows: rows, ke: ke, waccCalc: waccCalc, w: w, tg: tg, tv: tv, pvtv: pvtv, pv: pv, ev: ev, eq: eq, last: last,
      impliedMult: last.ebitda > 0 ? tv / last.ebitda : NaN, impliedG: A.tv === "exit" && ok(tv) ? (tv * w - last.fcf) / (tv + last.fcf) : NaN };
  }
  var DX_GUIDE = [
    ["자료 받기", "최근 3년 감사보고서와 월별 관리손익, 회사 사업계획(5년), Cap table, 차입·리스 내역, 주요 고객·공급 계약을 데이터룸으로 요청합니다."],
    ["실적 정상화", "일회성 손익(보조금, 일시 비용), 대표이사 보수 등 비정상 항목을 조정하고, 블록체인 기업은 토큰 매출·토큰 평가손익을 영업 실적과 분리합니다."],
    ["매출·비용 드라이버", "매출을 고객 수 × ARPU, 거래액 × 수수료율 같은 드라이버로 쪼개 예측합니다. 회사 계획을 그대로 쓰지 말고 과거 달성률을 보고 할인(haircut)합니다."],
    ["투자·운전자본", "Capex, 감가상각, 순운전자본을 매출 대비 비율로 잡되 사업 모델(플랫폼·하드웨어 등)에 맞게 조정합니다. 개발비 자본화 여부도 확인합니다."],
    ["할인율", "CAPM(무위험이자율 + 베타 × 시장위험프리미엄)에 규모·기업고유 위험 프리미엄을 더합니다. 베타는 유사 상장사 기준이며, 초기기업은 VC 요구수익률과 비교해 너무 낮지 않은지 봅니다."],
    ["잔존가치", "영구성장법과 Exit 배수법을 둘 다 계산해 서로의 내재 배수·내재 성장률이 상식적인지 확인합니다. 잔존가치 비중이 지나치게 높으면 예측기간을 늘리거나 다른 방법 비중을 높입니다."],
    ["지분가치 조정", "기업가치에서 순차입금, 비영업자산, 우선주 청산우선권, 스톡옵션·워런트 희석을 반영해 보통주(또는 해당 종류주식) 가치를 구합니다."],
    ["민감도·시나리오", "할인율·영구성장률(또는 Exit 배수)·마진의 민감도와 Base/Bull/Bear 시나리오를 함께 제시합니다."],
    ["문서화·외부평가", "가정마다 근거 자료를 남깁니다. 이사회 부의, 특수관계자 거래, 회계상 공정가치 등에는 외부평가기관 의견이 필요한지 법무·회계팀과 확인합니다."]
  ];
  function dxNum(k, label, hint, A) { return '<div class="cx-f"><span>' + esc(label) + hb("dcfx." + k) + '</span><input inputmode="decimal" aria-label="' + esc(label) + '" data-a="' + k + '" value="' + esc(A[k]) + '">' + (hint ? "<small>" + esc(hint) + "</small>" : "") + "</div>"; }
  function viewDcfx() {
    var A = dxA(), f = fin(), n = Math.max(3, Math.min(10, Math.round(num(A.n) || 5)));
    var r = ok(f.revLast) && f.revLast > 0 ? dxRun(A, f) : null;
    var yrs = []; for (var t = 1; t <= n; t++) yrs.push(t);
    var base = Number(S.years[2]) || (Y - 1);
    var grid = '<div class="cx-tblw"><table class="cx-tbl dx-in"><thead><tr><th></th>' + yrs.map(function (t) { return "<th>" + (base + t) + "</th>"; }).join("") + "</tr></thead><tbody>" +
      [["g", "매출 성장률 (%)", "g", "gAuto"], ["ebm", "EBITDA 마진 (%)", "mg", "mAuto"]].map(function (row) {
        return "<tr><th>" + row[1] + hb("dcfx." + row[0]) + "</th>" + yrs.map(function (t) {
          var auto = r ? r.rows[t - 1][row[3]] : NaN;
          return '<td><input inputmode="decimal" data-xa="' + row[0] + "." + (t - 1) + '" value="' + esc(A[row[0]][t - 1] == null ? "" : A[row[0]][t - 1]) + '" placeholder="' + (ok(auto) ? fmt(auto * 100, 1) : "") + '"></td>';
        }).join("") + "</tr>";
      }).join("") + "</tbody></table></div><small class=\"dx-hint\">빈칸은 자동값(회색): 성장률은 3년 CAGR에서 영구성장률까지 줄어들고, 마진은 현재 EBITDA 마진에서 목표 마진까지 개선됩니다.</small>";
    var left = "<h4>최근 3년 실적</h4>" + finTable() +
      '<div class="cx-f2"><div class="cx-l"><span>순현금 (현금 − 차입금)' + hb("netCash") + '</span><input inputmode="decimal" data-c="netCash" value="' + esc(S.netCash) + '" aria-label="순현금"></div><div class="cx-l"><span>완전희석 주식수 (주)' + hb("shares") + '</span><input inputmode="decimal" data-c="shares" value="' + esc(S.shares) + '" aria-label="완전희석 주식수"></div></div>' +
      "<h4>① 영업 가정</h4>" + dxNum("n", "예측기간", "년 (3~10)", A) + grid + dxNum("ebmT", "목표 EBITDA 마진 (마지막 해)", "%", A) + dxNum("da", "감가상각비", "매출 대비 %", A) + dxNum("capex", "자본적지출 (Capex)", "매출 대비 %", A) + dxNum("nwc", "순운전자본", "매출 증가분 대비 %", A) + dxNum("tax", "법인세율", "%", A) +
      "<h4>② 할인율 (WACC)</h4>" + dxNum("rf", "무위험이자율", "% (국고채 10년 등)", A) + dxNum("mrp", "시장위험프리미엄", "%", A) + dxNum("beta", "베타", "유사 상장사 기준", A) + dxNum("sp", "규모·기업고유 위험 프리미엄", "%", A) + dxNum("kd", "세전 타인자본비용", "%", A) + dxNum("dw", "목표 부채비중 D/(D+E)", "% (초기기업은 보통 0)", A) + dxNum("wacc", "할인율 직접 입력", "% · 입력 시 위 계산보다 우선", A) +
      "<h4>③ 잔존가치</h4>" + '<div class="cx-f"><span>방식' + hb("dcfx.tv") + '</span><select data-a="tv"><option value="gordon"' + (A.tv !== "exit" ? " selected" : "") + '>영구성장법</option><option value="exit"' + (A.tv === "exit" ? " selected" : "") + '>Exit 배수법 (EV/EBITDA)</option></select></div>' +
      dxNum("tg", "영구성장률", "%", A) + dxNum("exitMult", "Exit 배수 (EV/EBITDA)", "배", A) +
      '<div class="cx-f"><span>기중 할인 (mid-year)' + hb("dcfx.mid") + '</span><select data-a="mid"><option value="1"' + (A.mid === "1" ? " selected" : "") + '>적용</option><option value="0"' + (A.mid !== "1" ? " selected" : "") + ">미적용</option></select></div>" +
      "<h4>④ 지분가치 조정</h4>" + dxNum("nonop", "비영업자산 (+)", "투자자산·유휴자산 등", A) + dxNum("pref", "우선주 청산우선권 등 (−)", "보통주 가치를 볼 때", A) + dxNum("minority", "비지배지분 (−)", "", A);
    var guide = '<details class="dx-guide"><summary>상세평가 진행 순서 (9단계)</summary><ol>' + DX_GUIDE.map(function (g) { return "<li><b>" + esc(g[0]) + "</b> " + esc(g[1]) + "</li>"; }).join("") + "</ol></details>";
    return '<div class="cx cx-wide" role="dialog" aria-modal="true" aria-label="DCF 상세평가"><div class="cx-h"><h3>DCF · 상세평가</h3><button class="cx-x" data-cx="close" aria-label="닫기">×</button></div>' + subLine() + guide +
      '<div class="cx-grid"><div>' + left + '</div><div class="cx-out" id="cx-out"></div></div>' +
      '<div class="cx-foot"><span>연도별 FCF = EBIT × (1 − 세율) + 감가상각 − Capex − 순운전자본 증가. 이월결손금 효과는 반영하지 않았습니다.</span><span><button data-cx="csv">CSV 내보내기</button> <button data-cx="reset">가정 초기화</button></span></div></div>';
  }
  function computeDcfx() {
    var A = dxA(), f = fin();
    if (!ok(f.revLast) || f.revLast <= 0) return warn("최근 연도 매출을 입력하세요.");
    var r = dxRun(A, f);
    if (!ok(r.ev)) return warn(A.tv === "exit" ? "Exit 배수를 입력하세요." : "할인율이 영구성장률보다 커야 합니다.");
    var tb = '<div class="cx-tblw"><table class="cx-tbl"><thead><tr><th></th>' + r.rows.map(function (x) { return "<th>" + ((Number(S.years[2]) || Y - 1) + x.t) + "</th>"; }).join("") + "</tr></thead><tbody>" +
      [["매출", "rev"], ["성장률", "g", 1], ["EBITDA", "ebitda"], ["마진", "mg", 1], ["EBIT", "ebit"], ["법인세", "taxes"], ["+ 감가상각", "dna"], ["− Capex", "capex"], ["− 운전자본 증가", "dnwc"], ["FCF", "fcf"], ["현재가치", "pv"]].map(function (k) {
        return "<tr" + (k[1] === "fcf" ? ' class="dx-b"' : "") + "><th>" + k[0] + "</th>" + r.rows.map(function (x) { return "<td>" + (k[2] ? pct(x[k[1]], 0) : fmt(x[k[1]])) + "</td>"; }).join("") + "</tr>";
      }).join("") + "</tbody></table></div>";
    var ws = [r.w - 0.02, r.w, r.w + 0.02], sens;
    if (A.tv === "exit") {
      var em = num(A.exitMult), es = [em - 2, em, em + 2];
      sens = '<table class="cx-tbl"><thead><tr><th>WACC \\ Exit 배수</th>' + es.map(function (e) { return "<th>" + fmt(e, 1) + "배</th>"; }).join("") + "</tr></thead><tbody>" + ws.map(function (w) {
        return "<tr><th>" + pct(w) + "</th>" + es.map(function (e) { return "<td>" + fmt(dxRun(A, f, { w: w, em: e }).eq) + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table>";
    } else {
      var gs = [r.tg - 0.01, r.tg, r.tg + 0.01];
      sens = '<table class="cx-tbl"><thead><tr><th>WACC \\ 영구성장률</th>' + gs.map(function (g) { return "<th>" + pct(g) + "</th>"; }).join("") + "</tr></thead><tbody>" + ws.map(function (w) {
        return "<tr><th>" + pct(w) + "</th>" + gs.map(function (g) { return "<td>" + (w > g ? fmt(dxRun(A, f, { w: w, tg: g }).eq) : "–") + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table>";
    }
    var tvShare = r.pvtv / r.ev, warns = "";
    if (tvShare > 0.75) warns += warn("기업가치의 " + pct(tvShare, 0) + "가 잔존가치입니다. 예측기간을 늘리거나 다른 방법과 함께 보세요.");
    if (r.last.fcf <= 0 && A.tv !== "exit") warns += warn("마지막 해 FCF가 음수라 영구성장법 잔존가치가 음수입니다. 목표 마진·Capex를 확인하세요.");
    return big("보통주 지분가치", r.eq, "EV " + fmt(r.ev) + " + 순현금 " + fmt(f.netCash) + (num(A.nonop) ? " + 비영업자산 " + fmt(num(A.nonop)) : "") + (num(A.pref) ? " − 우선주 " + fmt(num(A.pref)) : "") + (num(A.minority) ? " − 비지배 " + fmt(num(A.minority)) : "")) + warns +
      rows([
        ["할인율 (WACC)", pct(r.w) + (ok(num(A.wacc)) ? " (직접 입력)" : " · 자기자본비용 " + pct(r.ke))],
        ["예측기간 FCF 현재가치", fmt(r.pv) + " " + U()],
        ["잔존가치 현재가치", fmt(r.pvtv) + " " + U() + " (EV의 " + pct(tvShare, 0) + ")"],
        [A.tv === "exit" ? "내재 영구성장률" : "내재 Exit 배수 (EV/EBITDA)", A.tv === "exit" ? pct(r.impliedG) : (ok(r.impliedMult) ? fmt(r.impliedMult, 1) + "배" : "–")],
        ["주당 가치", perShare(r.eq, f)]
      ]) + "<h4 style=\"margin-top:14px\">연도별 추정 (" + U() + ")</h4>" + tb + "<h4>민감도: 보통주 지분가치 (" + U() + ")</h4>" + sens;
  }
  function dxCsv() {
    var A = dxA(), f = fin(); if (!ok(f.revLast)) return;
    var r = dxRun(A, f), by = Number(S.years[2]) || Y - 1;
    var L = [["회사", S.company || ""], ["단위", S.unit], [], ["항목"].concat(r.rows.map(function (x) { return by + x.t; }))];
    [["매출", "rev"], ["성장률(%)", "g", 1], ["EBITDA", "ebitda"], ["EBITDA 마진(%)", "mg", 1], ["EBIT", "ebit"], ["법인세", "taxes"], ["감가상각", "dna"], ["Capex", "capex"], ["운전자본 증가", "dnwc"], ["FCF", "fcf"], ["할인계수", "df"], ["현재가치", "pv"]].forEach(function (k) {
      L.push([k[0]].concat(r.rows.map(function (x) { var v = x[k[1]]; return k[2] ? (v * 100).toFixed(2) : k[1] === "df" ? v.toFixed(4) : v.toFixed(2); })));
    });
    L.push([], ["WACC(%)", (r.w * 100).toFixed(2)], ["잔존가치 방식", A.tv === "exit" ? "Exit 배수" : "영구성장"], ["잔존가치 현재가치", r.pvtv.toFixed(2)], ["기업가치(EV)", r.ev.toFixed(2)], ["순현금", f.netCash], ["보통주 지분가치", r.eq.toFixed(2)]);
    var csv = "\ufeff" + L.map(function (row) { return row.map(function (c) { c = String(c == null ? "" : c); return /[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(","); }).join("\r\n");
    saveFile((S.company ? S.company + "_" : "") + "DCF_상세평가.csv", new Blob([csv], { type: "text/csv;charset=utf-8" }));
  }

  /* ---------- 평가 기록 (이 브라우저에 자동 저장) ---------- */
  var RKEY = "pod-calc-records-v1";
  function recLoad() { try { var x = JSON.parse(localStorage.getItem(RKEY) || "[]"); return Array.isArray(x) ? x : []; } catch (e) { return []; } }
  function recSave(list) { try { localStorage.setItem(RKEY, JSON.stringify(list)); return true; } catch (e) { return false; } }
  function snapshot() { return JSON.parse(JSON.stringify({ unit: S.unit, years: S.years, rev: S.rev, arr: S.arr, ebitda: S.ebitda, fcf: S.fcf, netCash: S.netCash, shares: S.shares, m: S.m, res: S.res || {} })); }
  var MNAME = { ai: "재무제표 평가 범위", recent: "최근 라운드", arr: "ARR·매출 배수", vc: "VC Method", dcf: "DCF 간이", dcfx: "DCF 상세", score: "Scorecard", comps: "유사거래", nav: "순자산(하한선)" };
  var saveTimer = null, savedAt = "";
  function autosave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      var name = String(S.company || "").trim(); if (!name) { stamp(); return; }
      var list = recLoad(), rec = null;
      for (var i = 0; i < list.length; i++) if (list[i].id === S.recId) rec = list[i];
      if (!rec) { rec = { id: "r" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), results: {} }; S.recId = rec.id; list.unshift(rec); save(); }
      rec.company = name; rec.updatedAt = new Date().toISOString(); rec.data = snapshot();
      rec.results = JSON.parse(JSON.stringify(S.res || {}));
      if (recSave(list)) { var d = new Date(); savedAt = ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2); }
      stamp();
    }, 400);
  }
  function stamp() {
    var el = document.getElementById("cx-saved"); if (!el) return;
    el.textContent = String(S.company || "").trim() ? (savedAt ? "자동 저장됨 " + savedAt : "자동 저장 대기") : "회사명을 넣으면 자동 저장됩니다";
  }
  function subLine() {
    return '<div class="cx-rec"><label>평가 대상 회사' + hb("company") + ' <input data-c="company" value="' + esc(S.company || "") + '" placeholder="예: ㈜OO"></label><span id="cx-saved" class="cx-saved"></span><button data-cx="records">내 평가 기록 (' + recLoad().length + ')</button><button data-cx="helpall" class="cx-helpall">입력 항목 안내</button></div>' +
      '<p class="cx-sub">단위 직접 입력(예시: 억원, USD 등)' + hb("unit") + ' <input data-c="unit" value="' + esc(S.unit) + '" style="width:80px;display:inline-block;padding:2px 6px"> · 입력값과 평가 기록은 이 PC의 이 브라우저에만 저장되고 다른 사람과 공유되지 않습니다. 기본값은 예시이니 딜에 맞게 바꾸세요.</p>';
  }
  function viewRecords() {
    var list = recLoad();
    var body = list.length ? '<div class="cx-tblw"><table class="cx-tbl rec-t"><thead><tr><th>회사</th><th>마지막 수정</th><th>방법별 결과</th><th></th></tr></thead><tbody>' + list.map(function (r) {
      var d = new Date(r.updatedAt), ds = isNaN(d) ? "" : d.getFullYear() + "." + (d.getMonth() + 1) + "." + d.getDate() + " " + ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2);
      var res = Object.keys(r.results || {}).map(function (k) { return "<span>" + esc(MNAME[k] || k) + " <b>" + esc(r.results[k]) + "</b></span>"; }).join("");
      return "<tr><td><b>" + esc(r.company) + "</b></td><td>" + ds + '</td><td class="rec-res">' + (res || "–") + '</td><td class="rec-act"><button data-rec-open="' + esc(r.id) + '">열기</button> <button data-rec-del="' + esc(r.id) + '">삭제</button></td></tr>';
    }).join("") + "</tbody></table></div>" : '<p class="cx-note">아직 저장된 기록이 없습니다. 계산기에서 \'평가 대상 회사\'를 입력하면 입력할 때마다 자동 저장됩니다.</p>';
    return '<div class="cx" role="dialog" aria-modal="true" aria-label="내 평가 기록"><div class="cx-h"><h3>내 평가 기록</h3><button class="cx-x" data-cx="close" aria-label="닫기">×</button></div>' +
      '<p class="cx-sub">이 PC의 이 브라우저에만 저장됩니다. 브라우저 기록·쿠키를 지우거나 다른 PC·브라우저에서 열면 보이지 않으니, 중요한 기록은 엑셀로 내려받아 두세요. 내려받은 엑셀 파일은 \'백업 불러오기\'로 다시 불러올 수 있습니다.</p>' +
      '<div class="rec-bar"><button data-cx="new">+ 새 평가 시작</button><button data-cx="export">다운로드 (.xlsx)</button><label class="rec-imp">백업 불러오기<input type="file" accept=".xlsx,.json,application/json,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" data-cx-import hidden></label></div>' + body +
      '<div class="cx-foot"><span>회사명이 같아도 \'새 평가 시작\'을 누르면 별도 기록으로 저장됩니다.</span><button data-cx="back">계산기로 돌아가기</button></div></div>';
  }
  function saveFile(name, blob) {
    var p = window.claude && typeof window.claude.use === "function" ? window.claude.use("downloads") : Promise.resolve(null);
    Promise.resolve(p).then(function (ns) { if (ns) return ns.save({ filename: name, data: blob }); throw 0; }).catch(function () {
      var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    });
  }

  /* ---------- UI ---------- */
  var css = [
    ".va-calc{margin-top:12px;display:inline-flex;align-items:center;gap:6px;font:inherit;font-size:13px;font-weight:600;color:var(--accent);background:var(--accent-soft);border:1px solid transparent;border-radius:99px;padding:6px 12px;cursor:pointer}",
    ".va-calc:hover{border-color:var(--accent)}",
    ".cx-back{position:fixed;inset:0;background:rgba(15,20,30,.45);z-index:200;display:flex;align-items:flex-start;justify-content:center;padding:4vh 16px;overflow:auto}",
    ".cx{background:var(--sheet,#fff);color:var(--ink);border-radius:14px;max-width:880px;width:100%;box-shadow:0 20px 60px rgba(0,0,0,.25);padding:20px 22px 22px}",
    ".cx-h{display:flex;align-items:center;gap:10px;margin:0 0 4px}.cx-h h3{margin:0;font-size:18px;flex:1}",
    ".cx-x{font:inherit;font-size:20px;line-height:1;background:none;border:0;color:var(--muted);cursor:pointer;padding:4px 8px}",
    ".cx-sub{margin:0 0 14px;color:var(--muted);font-size:12.5px}",
    ".cx-grid{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:18px}",
    ".cx h4{font-size:13.5px;margin:0 0 8px}",
    ".cx-fin{width:100%;border-collapse:collapse;font-size:13px;margin-bottom:10px}.cx-fin th,.cx-fin td{padding:3px 4px;text-align:left}.cx-fin th{font-weight:600;color:var(--muted);font-size:12px}",
    ".cx input{width:100%;box-sizing:border-box;font:inherit;font-size:13.5px;padding:6px 8px;border:1px solid var(--line);border-radius:6px;background:var(--bg,#fff);color:var(--ink)}",
    ".cx input:focus{outline:2px solid var(--accent);outline-offset:-1px}",
    ".cx-num{display:flex;align-items:center;gap:3px;width:100%}.cx-num input{flex:1;min-width:0}.cx-neg{flex:none;width:24px;height:24px;padding:0;border-radius:999px;border:1px solid var(--line);background:var(--sheet,#fff);color:var(--muted);font:inherit;font-size:13px;font-weight:700;line-height:1;cursor:pointer}.cx-neg:hover{color:var(--ink);border-color:var(--ink)}@media (max-width:720px){.cx-num .cx-neg{display:none;width:28px;height:28px}.cx-num:focus-within .cx-neg{display:inline-block}}",
    ".cx-f{display:grid;grid-template-columns:minmax(0,1fr) 110px;gap:4px 10px;align-items:center;margin-bottom:6px;font-size:13px}.cx-f small{grid-column:1;color:var(--muted);font-size:11.5px;margin-top:-4px}",
    ".cx-f2{display:grid;grid-template-columns:1fr 1fr;gap:8px;font-size:12.5px;margin-bottom:10px}.cx-f2 label{display:grid;gap:3px;color:var(--muted)}",
    ".cx-out{background:var(--bg,#f6f7f9);border:1px solid var(--line);border-radius:10px;padding:14px;align-self:start;position:sticky;top:0}",
    ".cx-big{display:grid;gap:2px;margin-bottom:10px}.cx-big span{font-size:12.5px;color:var(--muted);font-weight:600}.cx-big b{font-size:26px;color:var(--accent)}.cx-big small{font-size:14px;color:var(--ink)}.cx-big em{font-style:normal;font-size:12px;color:var(--muted)}",
    ".cx-rows{margin:0;display:grid;gap:5px;font-size:13px}.cx-rows div{display:flex;justify-content:space-between;gap:10px;border-top:1px dashed var(--line);padding-top:5px}.cx-rows dt{color:var(--muted)}.cx-rows dd{margin:0;text-align:right;font-weight:600}",
    ".cx-note{font-size:12px;color:var(--muted);margin:10px 0 0;line-height:1.55}.cx-warn{font-size:13px;color:#b3261e;margin:0 0 8px}",
    ".cx-tblw{overflow-x:auto;margin-bottom:8px}.cx-tbl{border-collapse:collapse;width:100%;font-size:12px}.cx-tbl th,.cx-tbl td{padding:3px 5px;text-align:right;border-bottom:1px solid var(--line);white-space:nowrap}.cx-tbl th:first-child,.cx-tbl td:first-child{text-align:left}",
    ".cx-foot{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:14px;font-size:11.5px;color:var(--muted)}.cx-foot button{font:inherit;font-size:12px;background:none;border:1px solid var(--line);border-radius:6px;padding:4px 10px;color:var(--muted);cursor:pointer}",
    "@media (max-width:720px){.cx-back{padding:0}.cx{border-radius:0;min-height:100%;padding:16px}.cx-grid{grid-template-columns:minmax(0,1fr)}.cx-out{position:static}}",
    ".cx-i{display:inline-grid;place-items:center;width:16px;height:16px;margin-left:5px;border-radius:50%;border:1px solid var(--line);background:var(--bg,#fff);color:var(--muted);font:italic 700 11px/1 Georgia,'Times New Roman',serif;cursor:pointer;padding:0;vertical-align:1px}.cx-i:hover,.cx-i:focus-visible,.cx-i.on{border-color:var(--accent);color:var(--accent);background:var(--accent-soft,#fff3e8)}",
    ".cx-tip{position:fixed;z-index:300;max-width:320px;max-height:min(52vh,420px);overflow:auto;background:#1d1d22;color:#f4f4f5;border-radius:12px;padding:12px 14px;box-shadow:0 12px 32px rgba(0,0,0,.28);font-size:12.5px;line-height:1.6;text-align:left;font-weight:400}.cx-tip[hidden]{display:none}.cx-tip h4{margin:0 0 4px!important;font-size:13.5px;font-weight:700;color:#fff}.cx-tip h5{margin:8px 0 2px!important;font-size:11.5px;font-weight:700;color:#f6b37a!important}.cx-tip p{margin:0}",
    ".cx .cx-i{padding:0!important;width:16px!important;height:16px!important;border-radius:50%!important;font-size:11px!important;line-height:1!important;font-family:Georgia,'Times New Roman',serif!important;font-style:italic!important;font-weight:700!important;flex:0 0 auto}",
    ".cx-l{display:grid;gap:3px;color:var(--muted)}.cx-l span{display:flex;align-items:center}",
    ".cx-help{position:fixed;inset:0;z-index:260;background:rgba(15,20,30,.35);display:flex;align-items:center;justify-content:center;padding:16px}",
    ".cx-help-in{background:var(--sheet,#fff);color:var(--ink);border-radius:12px;max-width:560px;width:100%;max-height:80vh;display:flex;flex-direction:column;box-shadow:0 16px 48px rgba(0,0,0,.25)}",
    ".cx-help-h{display:flex;justify-content:space-between;align-items:center;padding:12px 16px;border-bottom:1px solid var(--line);font-size:15px}.cx-help-b{overflow:auto;padding:4px 16px 14px}",
    ".cx-hitem{padding:10px 0;border-bottom:1px dashed var(--line)}.cx-hitem:last-child{border-bottom:0}.cx-hitem h4{margin:4px 0 6px;font-size:14.5px}.cx-hitem h5{margin:8px 0 2px;font-size:12px;color:var(--accent)}.cx-hitem p{margin:0;font-size:13.5px;line-height:1.6}",
    ".cx-rec .cx-helpall{border-color:var(--accent);color:var(--accent)}",
    ".cx-wide{max-width:1120px}.dx-in input{min-width:56px;text-align:right;padding:4px 6px}.dx-in input::placeholder{color:#9aa3b2}.dx-hint{display:block;color:var(--muted);font-size:11.5px;margin:-2px 0 10px}",
    ".cx select{width:100%;box-sizing:border-box;font:inherit;font-size:13.5px;padding:6px 8px;border:1px solid var(--line);border-radius:6px;background:var(--bg,#fff);color:var(--ink)}",
    ".cx-tbl tr.dx-b td,.cx-tbl tr.dx-b th{font-weight:700}",
    ".dx-guide{margin:0 0 14px;border:1px solid var(--line);border-radius:10px;padding:10px 14px;background:var(--bg,#f6f7f9);font-size:13px}.dx-guide summary{cursor:pointer;font-weight:700}.dx-guide ol{margin:8px 0 2px;padding-left:20px;line-height:1.6}.dx-guide li{margin-bottom:4px}",
    ".cx-rec{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;margin:2px 0 8px;font-size:13px}.cx-rec label{display:flex;align-items:center;gap:6px;font-weight:600}.cx-rec input{width:200px}",
    ".cx-saved{color:var(--muted);font-size:12px}.cx-rec button,.rec-bar button,.rec-imp,.rec-act button,.cx-foot button{font:inherit;font-size:12.5px;border:1px solid var(--line);background:var(--bg,#fff);color:var(--ink);border-radius:6px;padding:4px 10px;cursor:pointer}",
    ".rec-bar{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 12px}.rec-bar button:first-child{border-color:var(--accent);color:var(--accent);font-weight:600}",
    ".rec-t td,.rec-t th{text-align:left!important;vertical-align:top}.rec-res span{display:inline-block;margin:0 10px 2px 0;color:var(--muted)}.rec-res b{color:var(--ink)}.rec-act{white-space:nowrap}",
    ".va-btns{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}.va-btns .va-calc{margin-top:0}.va-calc.va-x{background:var(--accent);color:#fff}",
    "@media (max-width:720px){.cx-rec input{width:150px}}"
  ].join("\n");
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  var cur = null, back = null;
  function hb(key) {
    var H = (window.GUIDE && GUIDE.calcHelp) || {};
    if (!H[key]) { var k2 = key.replace(/^comps\.c\d([nvm])$/, "comps.c$1"); if (H[k2]) key = k2; else return ""; }
    return '<button type="button" class="cx-i" data-help="' + esc(key) + '" aria-label="항목 설명" aria-describedby="cx-tip">i</button>';
  }
  function helpBody(key) {
    var h = ((window.GUIDE && GUIDE.calcHelp) || {})[key]; if (!h) return "";
    return '<div class="cx-hitem" data-hk="' + esc(key) + '"><h4>' + esc(h[0]) + "</h4><p>" + esc(h[1]) + "</p>" + (h[2] ? "<h5>어디서 구하나 · 어떻게 넣나</h5><p>" + esc(h[2]) + "</p>" : "") + (h[3] ? "<h5>입력 팁</h5><p>" + esc(h[3]) + "</p>" : "") + "</div>";
  }
  function showHelp(keys, title, focusKey) {
    var host = back && back.querySelector(".cx"); if (!host) return;
    var old = back.querySelector(".cx-help"); if (old) old.remove();
    var seen = {}, uniq = keys.filter(function (k) { if (seen[k]) return false; seen[k] = 1; return true; });
    var el = document.createElement("div"); el.className = "cx-help"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", title || "항목 설명");
    el.innerHTML = '<div class="cx-help-in"><div class="cx-help-h"><b>' + esc(title || "항목 설명") + '</b><button type="button" class="cx-x" data-help-close aria-label="닫기">×</button></div><div class="cx-help-b">' + uniq.map(helpBody).join("") + "</div></div>";
    back.appendChild(el);
    if (focusKey) { var t = el.querySelector('[data-hk="' + focusKey + '"]'); if (t && t.scrollIntoView) t.scrollIntoView({ block: "start" }); }
    var x = el.querySelector("[data-help-close]"); if (x) x.focus();
  }
  /* ⓘ 툴팁: 마우스를 올리면 보이고, 누르면 고정 / 다시 누르거나 바깥을 누르면 닫힘 */
  var tip = null, tipBtn = null, tipPinned = false, tipT = null;
  function tipEl() {
    if (!tip) { tip = document.createElement("div"); tip.id = "cx-tip"; tip.className = "cx-tip"; tip.setAttribute("role", "tooltip"); tip.hidden = true; document.body.appendChild(tip);
      tip.addEventListener("mouseenter", function () { clearTimeout(tipT); }); tip.addEventListener("mouseleave", function () { if (!tipPinned) tipHideSoon(); }); }
    return tip;
  }
  function tipShow(btn, pin) {
    var key = btn.getAttribute("data-help"), src = btn.getAttribute("data-tip-src"), html = "";
    if (src) { var se = document.getElementById(src); var tx = se ? se.textContent.trim() : ""; html = tx ? "<p>" + esc(tx) + "</p>" : ""; } else html = helpBody(key);
    if (!html) return;
    clearTimeout(tipT); var t = tipEl();
    if (tipBtn && tipBtn !== btn) tipBtn.classList.remove("on");
    tipBtn = btn; tipPinned = !!pin; btn.classList.toggle("on", tipPinned);
    t.innerHTML = html; t.hidden = false; t.scrollTop = 0;
    var r = btn.getBoundingClientRect(), vw = window.innerWidth, vh = window.innerHeight, w = Math.min(320, vw - 16);
    t.style.maxWidth = w + "px"; t.style.left = "0px"; t.style.top = "0px";
    var tw = t.offsetWidth, th = t.offsetHeight;
    var left = Math.max(8, Math.min(r.left + r.width / 2 - tw / 2, vw - tw - 8));
    var top = r.bottom + 8; if (top + th > vh - 8 && r.top - th - 8 > 8) top = r.top - th - 8; top = Math.max(8, Math.min(top, vh - th - 8));
    t.style.left = left + "px"; t.style.top = top + "px";
  }
  function tipHide() { clearTimeout(tipT); if (tip) tip.hidden = true; if (tipBtn) tipBtn.classList.remove("on"); tipBtn = null; tipPinned = false; }
  function tipHideSoon() { clearTimeout(tipT); tipT = setTimeout(tipHide, 180); }
  var canHover = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  document.addEventListener("mouseover", function (e) { if (!canHover) return; var b = e.target.closest && e.target.closest(".cx [data-help], [data-tip-src]"); if (b && !tipPinned) tipShow(b, false); });
  document.addEventListener("mouseout", function (e) { if (!canHover || tipPinned) return; var b = e.target.closest && e.target.closest(".cx [data-help], [data-tip-src]"); if (b && !(e.relatedTarget && (b.contains(e.relatedTarget) || (tip && tip.contains(e.relatedTarget))))) tipHideSoon(); });
  document.addEventListener("focusin", function (e) { var b = e.target.closest && e.target.closest(".cx [data-help], [data-tip-src]"); if (b && !tipPinned) tipShow(b, false); else if (!(tip && tip.contains(e.target)) && !tipPinned) tipHide(); });
  document.addEventListener("click", function (e) { if (tip && !tip.hidden && !(tip.contains(e.target) || (e.target.closest && e.target.closest("[data-help], [data-tip-src]")))) tipHide(); }, true);
  /* 페이지 공통 ⓘ (data-tip-src = 설명 문단 id) */
  document.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest("[data-tip-src]"); if (!b) return; e.preventDefault(); if (tipBtn === b && tipPinned) tipHide(); else tipShow(b, true); });
  window.addEventListener("resize", tipHide);
  document.addEventListener("scroll", function (e) { if (tip && !tip.hidden && !tip.contains(e.target)) tipHide(); }, true);
  function finTable() {
    var R = [["rev", "매출"], ["arr", "ARR (연말 기준)"], ["ebitda", "EBITDA·영업이익"], ["fcf", "잉여현금흐름 (FCF)"]];
    return '<table class="cx-fin"><thead><tr><th>연도' + hb("fin.years") + "</th>" + S.years.map(function (y, i) { return '<th><input data-y="' + i + '" value="' + esc(y) + '" placeholder="연도" aria-label="연도"></th>'; }).join("") + "</tr></thead><tbody>" +
      R.map(function (r) { return "<tr><th>" + r[1] + hb("fin." + r[0]) + "</th>" + [0, 1, 2].map(function (i) { return '<td><input inputmode="decimal" data-fin="' + r[0] + '" data-i="' + i + '" value="' + esc(S[r[0]][i]) + '"></td>'; }).join("") + "</tr>"; }).join("") + "</tbody></table>";
  }
  function view(id) {
    var M = METHODS[id], A = S.m[id] || (S.m[id] = {});
    M.fields.forEach(function (fd) { if (A[fd[0]] == null) A[fd[0]] = fd[3]; });
    var left = "";
    if (M.uses3y) {
      left += "<h4>최근 3년 실적</h4>" + finTable() +
        '<div class="cx-f2"><div class="cx-l"><span>순현금 (현금 − 차입금)' + hb("netCash") + '</span><input inputmode="decimal" data-c="netCash" value="' + esc(S.netCash) + '" aria-label="순현금"></div><div class="cx-l"><span>완전희석 주식수 (주)' + hb("shares") + '</span><input inputmode="decimal" data-c="shares" value="' + esc(S.shares) + '" aria-label="완전희석 주식수"></div></div>';
    }
    left += "<h4>" + (M.uses3y ? "평가 가정" : "입력") + "</h4>" + M.fields.map(function (fd) {
      var hint = typeof fd[2] === "function" ? S.unit : fd[2];
      return '<div class="cx-f"><span>' + esc(fd[1]) + hb(id + "." + fd[0]) + '</span><input aria-label="' + esc(fd[1]) + '" data-a="' + fd[0] + '" ' + (/n$/.test(fd[0]) && id === "comps" ? "" : 'inputmode="decimal"') + ' value="' + esc(A[fd[0]]) + '">' + (hint ? "<small>" + esc(hint) + "</small>" : "") + "</div>";
    }).join("");
    return '<div class="cx" role="dialog" aria-modal="true" aria-label="' + esc(M.title) + ' 간이 계산기"><div class="cx-h"><h3>' + esc(M.title) + ' · 간이 계산기</h3><button class="cx-x" data-cx="close" aria-label="닫기">×</button></div>' +
      subLine() +
      '<div class="cx-grid"><div>' + left + '</div><div class="cx-out" id="cx-out"></div></div>' +
      '<div class="cx-foot"><span>간이 추정치입니다. 투자 검토 보고서에는 상세 모델과 근거 자료를 별도로 첨부하세요.</span><button data-cx="reset">이 방법 가정 초기화</button></div></div>';
  }
  function compute() {
    var out = document.getElementById("cx-out"); if (!out || !cur) return;
    var html;
    try { html = cur === "dcfx" ? computeDcfx() : METHODS[cur].calc(S.m[cur] || {}, fin()); } catch (e) { html = warn("계산 중 오류: " + e.message); }
    out.innerHTML = html;
    if (cur === "dcfx" && back) {
      try {
        var f0 = fin();
        if (ok(f0.revLast) && f0.revLast > 0) {
          var rr = dxRun(dxA(), f0);
          back.querySelectorAll("[data-xa]").forEach(function (el) {
            var q = el.getAttribute("data-xa").split("."), row = rr.rows[+q[1]];
            if (row) el.placeholder = fmt((q[0] === "g" ? row.gAuto : row.mAuto) * 100, 1);
          });
        }
      } catch (e) {}
    }
    var hb = out.querySelector(".cx-big b");
    S.res = S.res || {};
    if (hb) S.res[cur] = hb.textContent.replace(/\s+/g, " ").trim(); else delete S.res[cur];
    stamp();
  }
  var lastMethod = "arr";
  function open(id) {
    if (id !== "records" && id !== "dcfx" && !METHODS[id]) return;
    if (id !== "records") lastMethod = id;
    cur = id === "records" ? null : id;
    var keepScroll = back && back.parentNode ? back.scrollTop : 0, same = back && back.getAttribute("data-view") === id;
    close(true);
    back = document.createElement("div"); back.className = "cx-back"; back.setAttribute("data-view", id);
    back.innerHTML = id === "records" ? viewRecords() : id === "dcfx" ? viewDcfx() : view(id);
    /* 휴대폰 숫자 키패드에 '-'가 없는 경우를 위해 칸마다 ± 버튼 */
    back.querySelectorAll('input[inputmode="decimal"]').forEach(function (inp) {
      if (inp.parentNode.classList.contains("cx-num")) return;
      var w = document.createElement("span"); w.className = "cx-num"; inp.parentNode.insertBefore(w, inp); w.appendChild(inp);
      var b = document.createElement("button"); b.type = "button"; b.className = "cx-neg"; b.setAttribute("data-neg", ""); b.setAttribute("aria-label", "음수/양수 바꾸기"); b.title = "음수/양수 바꾸기"; b.textContent = "±"; w.appendChild(b);
    });
    document.body.appendChild(back);
    document.body.style.overflow = "hidden";
    if (same) back.scrollTop = keepScroll;
    if (cur) { compute(); if (String(S.company || "").trim()) autosave(); }
    if (!same) { var first = back.querySelector("input[data-c=company], input[data-fin], input[data-a]"); if (first && window.innerWidth > 720 && id !== "records") first.focus(); }
    back.addEventListener("input", function (e) {
      var t = e.target;
      if (t.hasAttribute("data-cx-import")) return;
      if (t.hasAttribute("data-fin")) S[t.getAttribute("data-fin")][+t.getAttribute("data-i")] = t.value;
      else if (t.hasAttribute("data-y")) S.years[+t.getAttribute("data-y")] = t.value;
      else if (t.hasAttribute("data-c")) S[t.getAttribute("data-c")] = t.value;
      else if (t.hasAttribute("data-xa")) { var q = t.getAttribute("data-xa").split("."); dxA()[q[0]][+q[1]] = t.value; }
      else if (t.hasAttribute("data-a")) (S.m[cur] || (S.m[cur] = {}))[t.getAttribute("data-a")] = t.value;
      else return;
      save(); compute(); autosave();
    });
    back.addEventListener("change", function (e) {
      var t = e.target;
      if (t.hasAttribute("data-cx-import")) { importFile(t.files && t.files[0]); return; }
      /* detailed DCF: refresh the year grid (columns, auto placeholders) after an edit is committed */
      if (cur === "dcfx" && t.getAttribute("data-a") === "n") open("dcfx");
    });
    function flipSign(nb) {
      var ni = nb.parentNode.querySelector("input"); if (!ni) return;
      var nv = ni.value.trim().replace(/^[−–]/, "-");
      if (/^\(.*\)$/.test(nv)) nv = nv.slice(1, -1); else if (/^[△▵]/.test(nv)) nv = nv.slice(1); else nv = nv.charAt(0) === "-" ? nv.slice(1) : "-" + nv;
      ni.value = nv; ni.dispatchEvent(new Event("input", { bubbles: true })); ni.focus();
    }
    /* 휴대폰: 터치로 누르면 입력칸 포커스(키패드)를 유지한 채 부호만 바꿈 */
    back.addEventListener("touchstart", function (e) { var nb = e.target.closest && e.target.closest("[data-neg]"); if (nb) { e.preventDefault(); flipSign(nb); } }, { passive: false });
    back.addEventListener("click", function (e) {
      var nb = e.target.closest("[data-neg]");
      if (nb) { flipSign(nb); return; }
      var hbtn = e.target.closest("[data-help]");
      if (hbtn) { e.preventDefault(); e.stopPropagation(); if (tipBtn === hbtn && tipPinned) tipHide(); else tipShow(hbtn, true); return; }
      if (e.target.closest("[data-help-close]") || e.target.classList.contains("cx-help")) { var hp = back.querySelector(".cx-help"); if (hp) hp.remove(); return; }
      if (e.target.closest(".cx-help")) return;
      var b = e.target.closest("[data-cx]"), act = b && b.getAttribute("data-cx");
      if (act === "helpall") {
        var ks = []; back.querySelectorAll(".cx [data-help]").forEach(function (x) { ks.push(x.getAttribute("data-help")); });
        showHelp(ks, "입력 항목 안내"); return;
      }
      if (e.target === back || act === "close") { close(); return; }
      if (act === "reset") { if (cur === "dcfx") S.m.dcfx = {}; else S.m[cur] = {}; save(); open(cur); return; }
      if (act === "records") { open("records"); return; }
      if (act === "back") { open(lastMethod); return; }
      if (act === "csv") { dxCsv(); return; }
      if (act === "new") {
        var keepUnit = S.unit; S = JSON.parse(JSON.stringify(DEF)); S.unit = keepUnit; S.company = ""; S.recId = null; savedAt = ""; save(); open(lastMethod); return;
      }
      if (act === "export") {
        if (window.JSZip && GUIDE.recToXlsx) {
          var recs = recLoad();
          if (!recs.length) { window.alert("저장된 평가 기록이 없습니다."); return; }
          GUIDE.recToXlsx(recs, { methodNames: MNAME, methodOrder: ["recent", "arr", "vc", "dcf", "dcfx", "score", "comps"], fieldLabel: fieldLabel })
            .then(function (blob) { saveFile("투자가이드_평가기록_" + new Date().toISOString().slice(0, 10) + ".xlsx", blob); })
            .catch(function () { window.alert("엑셀 파일을 만들지 못했습니다."); });
          return;
        }
        saveFile("투자가이드_평가기록_" + new Date().toISOString().slice(0, 10) + ".json", new Blob([JSON.stringify({ app: "investment-pod-valuation", v: 1, exportedAt: new Date().toISOString(), records: recLoad() }, null, 2)], { type: "application/json" }));
        return;
      }
      var o = e.target.closest("[data-rec-open]");
      if (o) {
        var r = recLoad().filter(function (x) { return x.id === o.getAttribute("data-rec-open"); })[0];
        if (r) { S = Object.assign(JSON.parse(JSON.stringify(DEF)), JSON.parse(JSON.stringify(r.data || {}))); S.company = r.company; S.recId = r.id; savedAt = ""; save(); open(lastMethod); }
        return;
      }
      var d = e.target.closest("[data-rec-del]");
      if (d) {
        var rid = d.getAttribute("data-rec-del"), list = recLoad(), rr = list.filter(function (x) { return x.id === rid; })[0];
        if (rr && d.getAttribute("data-armed") !== "1") { var dOld = d.innerHTML; d.setAttribute("data-armed", "1"); d.textContent = "한 번 더 누르면 삭제"; d.style.cssText += ";background:#b3261e;color:#fff;border-color:#b3261e"; setTimeout(function () { if (d.isConnected) { d.removeAttribute("data-armed"); d.innerHTML = dOld; d.style.background = d.style.color = d.style.borderColor = ""; } }, 4000); }
        else if (rr) { recSave(list.filter(function (x) { return x.id !== rid; })); if (S.recId === rid) { S.recId = null; save(); } open("records"); }
      }
    });
  }
  function fieldLabel(m, k) {
    var H = (window.GUIDE && GUIDE.calcHelp) || {};
    if (m === "dcfx") return (H["dcfx." + k] || [k])[0];
    var M = METHODS[m];
    if (M) { var f = M.fields.filter(function (x) { return x[0] === k; })[0]; if (f) return f[1]; }
    return (H[m + "." + k] || [k])[0];
  }
  function mergeImported(inc) {
    if (!Array.isArray(inc)) throw 0;
    var list = recLoad(), byId = {}; list.forEach(function (r) { byId[r.id] = r; });
    var n = 0;
    inc.forEach(function (r) { if (r && r.id && r.data) { if (!byId[r.id] || String(r.updatedAt) > String(byId[r.id].updatedAt)) { byId[r.id] = r; n++; } } });
    var merged = Object.keys(byId).map(function (k) { return byId[k]; }).sort(function (a, b) { return String(b.updatedAt).localeCompare(String(a.updatedAt)); });
    recSave(merged); open("records");
    window.alert(n + "건을 불러왔습니다.");
  }
  function importFile(file) {
    if (!file) return;
    if (/\.xlsx$/i.test(file.name || "")) {
      var fx = new FileReader();
      fx.onload = function () {
        GUIDE.recFromXlsx(fx.result).then(function (o) { mergeImported(Array.isArray(o) ? o : o.records); })
          .catch(function () { window.alert("이 엑셀 파일에서 평가 기록을 찾지 못했습니다. 이 페이지에서 내려받은 엑셀 파일을 선택하세요."); });
      };
      fx.readAsArrayBuffer(file);
      return;
    }
    var fr = new FileReader();
    fr.onload = function () {
      try {
        var x = JSON.parse(fr.result), inc = Array.isArray(x) ? x : x.records;
        if (!Array.isArray(inc)) throw 0;
        var list = recLoad(), byId = {}; list.forEach(function (r) { byId[r.id] = r; });
        var n = 0;
        inc.forEach(function (r) { if (r && r.id && r.data) { if (!byId[r.id] || String(r.updatedAt) > String(byId[r.id].updatedAt)) { byId[r.id] = r; n++; } } });
        var merged = Object.keys(byId).map(function (k) { return byId[k]; }).sort(function (a, b) { return String(b.updatedAt).localeCompare(String(a.updatedAt)); });
        recSave(merged); open("records");
        window.alert(n + "건을 불러왔습니다.");
      } catch (e) { window.alert("백업 파일 형식이 맞지 않습니다."); }
    };
    fr.readAsText(file);
  }
  function close(silent) {
    if (back && back.parentNode) back.parentNode.removeChild(back);
    back = null; document.body.style.overflow = ""; tipHide();
  }
  document.addEventListener("keydown", function (e) { if (e.key !== "Escape" || !back) return; if (tip && !tip.hidden) { tipHide(); return; } var hp = back.querySelector(".cx-help"); if (hp) { hp.remove(); return; } close(); });
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-calc]");
    if (b) { e.preventDefault(); open(b.getAttribute("data-calc")); }
  });
  /* 재무제표 가치평가 결과를 계산기·내 평가 기록에 넣기 */
  function fillFrom(company, data, results) {
    S = Object.assign(JSON.parse(JSON.stringify(DEF)), JSON.parse(JSON.stringify(data || {})));
    S.company = company || ""; S.recId = null; S.res = Object.assign({}, results || {});
    var list = recLoad(), rec = { id: "r" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), company: S.company, updatedAt: new Date().toISOString(), data: snapshot(), results: JSON.parse(JSON.stringify(S.res)) };
    S.recId = rec.id; list.unshift(rec); save();
    return recSave(list);
  }
  window.PodCalc = { open: open, methods: METHODS, fill: fillFrom };
})();
