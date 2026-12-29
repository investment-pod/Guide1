/* 재무제표로 바로 평가 — 사진·PDF → AI가 숫자 읽기 → 사람이 확인 → 가치 범위
   - 관리자 모드(팀 사이트)에서만 동작. 올린 파일은 서버에서 읽기만 하고 저장하지 않음.
   - 결과는 계산기(PodCalc)와 '내 평가 기록'에 저장 */
(function () {
  "use strict";
  var ROWS = [["revenue", "매출액"], ["grossProfit", "매출총이익"], ["operatingIncome", "영업이익"], ["netIncome", "당기순이익"], ["totalAssets", "자산총계"], ["totalLiabilities", "부채총계"], ["totalEquity", "자본총계"], ["cash", "현금성자산"]];
  var KRW = { "원": 1e-8, "천원": 1e-5, "백만원": 1e-2, "억원": 1, "십억원": 10 };
  var st = null;
  var css = document.createElement("style");
  css.textContent = [
    ".va-ai{font:inherit;font-weight:700;border:0!important;background:#111114!important;color:#fff!important;border-radius:999px!important;padding:9px 16px!important;margin-right:8px;cursor:pointer;box-shadow:0 1px 2px rgba(16,24,40,.06),0 2px 6px rgba(16,24,40,.08)}.va-ai:active{transform:scale(.97);filter:brightness(.9)}body.so-viewer .va-ai{display:none!important}",
    ".va2{max-width:560px}.va2 .pfv-h h3{font-size:19px}.va2-steps{display:flex;gap:6px;margin:10px 0 12px}.va2-steps span{flex:1;text-align:center;padding:6px 0;border-radius:999px;background:#f4f4f5;color:var(--muted);font-size:12.5px}.va2-steps span.on{background:#111114;color:#fff;font-weight:600}",
    ".va2-lb{display:block;font-size:13px;font-weight:600;color:var(--muted);margin:0 0 4px}.va2-in{font:inherit;font-size:15px;height:42px;box-sizing:border-box;width:100%;border:1px solid var(--line);border-radius:12px;padding:0 12px;background:#fff;color:var(--ink)}",
    ".va2-sh{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;margin:14px 0 6px}.va2-sh b{font-size:14.5px}.va2-sh span{font-size:12.5px;color:var(--muted)}",
    ".va2-drop{border:1.5px dashed #d9d9df;border-radius:16px;background:#fafafb;padding:12px}.va2-row2{display:flex;gap:8px}.va2-row2 .va2-btn{flex:1}",
    ".va2-btn{display:inline-flex;align-items:center;justify-content:center;gap:4px;font:inherit;font-weight:600;font-size:14px;min-height:40px;padding:0 14px;border-radius:999px;border:1px solid var(--line);background:#fff;color:var(--ink);cursor:pointer;box-sizing:border-box;transition:transform .12s ease,filter .12s ease}.va2-btn:active{transform:scale(.97);filter:brightness(.94)}.va2-btn.pri{background:#111114;border-color:#111114;color:#fff}.va2-btn.sm{min-height:34px;font-size:13px;padding:0 12px;flex:none}.va2-btn.wide{flex:1}.va2-btn[disabled]{opacity:.6}",
    ".va2-files{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 10px}.va2-file{display:inline-flex;align-items:center;gap:6px;background:#fff;border:1px solid var(--line);border-radius:10px;padding:4px 4px 4px 4px;font-size:12px;max-width:100%}.va2-file img{width:28px;height:34px;object-fit:cover;border-radius:4px}.va2-file .pdf{font-size:10px;background:#fff4f2;color:#b42318;border-radius:4px;padding:8px 4px}.va2-file span{max-width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.va2-file button{border:0;background:none;font-size:16px;color:var(--muted);width:28px;height:28px;cursor:pointer}",
    ".va2-file.done{background:#f3faf5;border-color:#cdebd8}.va2-file em{display:block;font-style:normal;font-size:11px;color:#1f7a45}.va2-info{font-size:13px;color:#1f5bb5;background:#f3f6ff;border:1px solid #dbe5ff;border-radius:12px;padding:8px 12px;margin:8px 0}",
    ".va2-tip{font-size:12.5px;color:var(--muted);line-height:1.55;margin:8px 0 0}.va2-note{font-size:12px;color:var(--muted);margin:10px 0 0}.va2-err{font-size:13px;color:#b42318;background:#fff4f2;border:1px solid #f7d4cf;border-radius:12px;padding:8px 12px;margin:8px 0}",
    ".va2-opt{border:1px solid var(--line);border-radius:16px;overflow:hidden}.va2-optr{display:flex;align-items:flex-start;gap:10px;padding:10px 12px}.va2-optr+.va2-optr{border-top:1px solid #f0f0f3}.va2-optr>div{flex:1;min-width:0}.va2-optr b{font-size:13.5px}.va2-optr small{display:block;font-size:12px;color:var(--muted);margin:2px 0 6px}.va2-optr em{font-style:normal;font-weight:600;color:#3a3a40}",
    ".va2-comps{display:flex;flex-direction:column;gap:6px}.va2-mx{display:flex;align-items:center;gap:6px;font-size:13px}.va2-mx .va2-in{width:84px}",
    ".va2-foot{position:sticky;bottom:-1px;display:flex;gap:8px;background:var(--sheet,#fff);padding:12px 0 4px;margin-top:12px}",
    ".va2-tags{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:8px;font-size:12.5px}.va2-tags>*{padding:4px 10px;border-radius:999px;background:#f4f4f5}.va2-tags select{font:inherit;border:0;background:transparent}.va2-tags .warn{background:#fff7df;border:1px solid #f3dc9c;color:#8a5a00}",
    ".va2-tw{border:1px solid var(--line);border-radius:14px;overflow-x:auto;touch-action:pan-x pan-y}.va2-t{width:100%;border-collapse:collapse;font-size:13.5px}.va2-t th{background:#fafafb;color:var(--muted);font-size:12.5px;font-weight:600;padding:8px 8px;text-align:right}.va2-t th:first-child,.va2-t td:first-child{text-align:left;padding-left:12px;white-space:nowrap}.va2-t td{border-top:1px solid #f0f0f3;padding:2px 4px}.va2-t td input{width:100%;min-width:72px;box-sizing:border-box;font:inherit;font-size:14px;text-align:right;border:0;background:transparent;padding:7px 6px;border-radius:8px;color:var(--ink)}.va2-t td input:focus{background:#f4f6ff;outline:none}.va2-t td.unc{background:#fff7df}.va2-t td.unc input{text-decoration:underline dashed #c9971c}.va2-t tr.sum td{background:#fafafb;font-size:12.5px;padding:8px 12px;text-align:right}.va2-t tr.sum td:first-child{font-weight:600;text-align:left}",
    ".va2 .va2-t td input,.so-form.va2 .va2-t td input{border:0!important;box-shadow:none!important;background:transparent!important;height:auto!important;min-height:0!important;min-width:0!important;width:100%!important;padding:7px 4px!important;font-size:13.5px!important;border-radius:6px!important}.va2 .va2-t td input:focus{background:#f4f6ff!important}.va2 .va2-t td.unc input{background:transparent!important}.va2-t th,.va2-t td{padding-left:2px;padding-right:2px}.va2-t td:first-child,.va2-t th:first-child{font-size:12.5px;padding-left:10px!important;padding-right:4px!important;width:1%}.va2-t{table-layout:auto}",
    ".so-form.va2 .va2-tags select{all:unset;font:inherit;font-weight:600;cursor:pointer;padding:0 2px}.so-form.va2 .va2-tags label{display:inline-flex;align-items:center;gap:4px;font-size:12.5px;color:var(--ink);font-weight:500;margin:0}",
    ".va2-grid2{display:grid;grid-template-columns:1fr 1fr;gap:8px}.va2-grid2 label{font-size:12px;color:var(--muted);display:flex;flex-direction:column;gap:4px}",
    ".va2-card{border:1px solid var(--line);border-radius:16px;padding:12px 16px;box-shadow:0 1px 2px rgba(16,24,40,.04),0 6px 20px rgba(16,24,40,.05)}.va2-cap{font-size:12.5px;color:var(--muted)}.va2-big{font-size:25px;font-weight:800;letter-spacing:-.02em;margin:2px 0}.va2-big.sm{font-size:18px}.va2-cap2{font-size:12.5px;color:#3a3a40}",
    ".va2-bar{position:relative;height:30px;margin-top:10px}.va2-bar i{position:absolute;display:block}.va2-bar .base{left:0;right:0;top:12px;height:6px;border-radius:999px;background:#f1f1f3}.va2-bar .main{top:10px;height:10px;border-radius:999px;background:#111114}.va2-bar .nav{top:6px;width:2px;height:18px;background:#ea6a12}.va2-ax{display:flex;justify-content:space-between;font-size:11.5px;color:#8a8a93}",
    ".va2-h{font-size:15px;margin:24px 0 8px}.va2-ms{display:flex;flex-direction:column;gap:6px}.va2-m{display:flex;align-items:center;gap:8px;border:1px solid var(--line);border-radius:12px;padding:8px 12px}.va2-m .nm{flex:1;min-width:0}.va2-m small{color:var(--muted);font-size:12px}.va2-m b{font-weight:600;white-space:nowrap}.va2-m .rec{font-size:11.5px;font-weight:700;color:#1f7a45;background:#effaf3;border:1px solid #cdebd8;border-radius:999px;padding:1px 8px}.va2-m.nav{border-color:#f6d2b4;background:#fff7ef}.va2-m.nav small{color:#9a4a0c}",
    ".va2-h2{display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin-top:26px}.va2-h2 .va2-h{margin:0!important}.va2-sw{font-size:12px;color:var(--muted)}.va2-sw::after{content:\" ⇆\"}.va2-car{display:flex;align-items:flex-start;transition:height .2s;margin-top:8px;overflow-x:auto;scroll-snap-type:x mandatory;gap:12px;scrollbar-width:none;touch-action:pan-x pan-y;-webkit-overflow-scrolling:touch;overscroll-behavior-x:contain}.va2-car::-webkit-scrollbar{display:none}.va2-pg{flex:0 0 100%;scroll-snap-align:start;box-sizing:border-box;border:1px solid var(--line);border-radius:16px;padding:12px 14px;display:flex;flex-direction:column;gap:8px;background:#fff}.va2-pghd{display:flex;align-items:center;gap:6px;font-size:15px}.va2-pghd .rec{font-size:11px;font-weight:700;padding:2px 8px;border-radius:999px;background:#e8f7ee;color:#1f7a45}.va2-pghd em.est{font-style:normal;font-size:11px;padding:1px 6px;border-radius:999px;background:#fff4e5;color:#9a4a00}.va2-pgv{font-size:22px;font-weight:800;letter-spacing:-.02em}.va2-pgv.off{color:var(--muted)}.va2-pgs{font-size:12.5px;color:var(--muted);margin-top:-4px}.va2-dots{display:flex;justify-content:center;gap:6px;margin:10px 0 4px}.va2-dots button{width:8px;height:8px;min-height:0;padding:0;border-radius:999px;border:0;background:#d4d4d8;cursor:pointer}.va2-dots button.on{width:20px;background:var(--ink)}" +
    ".va2-mb{font:inherit;text-align:left;width:100%;background:#fff;cursor:pointer;flex-wrap:wrap}.va2-mb .car{flex-basis:100%;font-size:12px;color:#1f5bb5;margin-top:2px}.va2-dcf{margin:-2px 0 4px;padding:10px 12px;border-radius:12px;background:#fafafb;display:flex;flex-direction:column;gap:8px}.va2 .va2-dcfg{display:grid!important;grid-template-columns:repeat(auto-fill,minmax(110px,1fr))!important;gap:8px 10px}.va2 .va2-dcfg label{display:flex!important;flex-direction:column;align-items:stretch!important;text-align:left!important;gap:3px;margin:0!important;font-size:12px!important;font-weight:600;color:var(--muted)}.va2 .va2-dcfg .iw{display:flex;align-items:center;gap:4px;color:var(--ink);font-size:13px}.va2 .va2-dcfg .va2-in{height:34px!important;min-height:0!important;font-size:14px!important;width:100%!important;min-width:0!important;padding:0 10px!important}.va2-dt td,.va2-dt th{text-align:right;padding:6px 8px}.va2-dt td:first-child,.va2-dt th:first-child{text-align:left}" +
    ".va2-adj{display:flex;flex-direction:column;gap:2px;margin:-2px 0 4px;padding:8px 12px;border-radius:12px;background:#fafafb;font-size:12.5px;color:var(--muted)}.va2-adj span{display:flex;justify-content:space-between;gap:8px}.va2-adj b{color:var(--ink);font-weight:600}.va2-adj .tot{border-top:1px solid var(--line);margin-top:4px;padding-top:4px;color:var(--ink)}.va2-m.off{opacity:.6}.va2-m em.est{font-style:normal;font-size:11px;padding:1px 6px;border-radius:999px;background:#fff4e5;color:#9a4a00;margin-left:4px}" +
    ".va2-as{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:10px;font-size:13px;color:var(--muted)}.va2-as .va2-in{width:68px;height:34px;font-size:14px}",
    ".va2-need{margin-top:10px;border:1px dashed #d9d9df;border-radius:14px;padding:10px 12px;background:#fafafb}.va2-need>b{display:block;font-size:13px;margin-bottom:4px}.va2-need>div{display:flex;align-items:center;gap:8px;font-size:12.5px;padding:3px 0}.va2-need>div>span{flex:1}.va2-need small{color:var(--muted)}"
  ].join("");
  document.head.appendChild(css);

  function fresh() {
    return { step: 1, company: "", files: { fs: [], ir: [], round: [] }, busy: "", err: "",
      unit: "백만원", years: {}, unc: {}, notes: [], proj: {}, projUnit: "", round: { date: "", pricePerShare: "", sharesPost: "", postMoney: "" },
      comps: { names: "", lo: "", hi: "" }, mult: null, rate: 25 };
  }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function num(v) { if (v === null || v === undefined || v === "") return NaN; if (typeof v === "number") return v; var s = String(v).trim().replace(/,/g, "").replace(/\s/g, ""); var neg = /^\(.*\)$/.test(s) || /^[-−△▲]/.test(s); s = s.replace(/[()−△▲+-]/g, ""); var n = parseFloat(s); return isNaN(n) ? NaN : (neg ? -n : n); }
  function ok(n) { return typeof n === "number" && isFinite(n); }
  function fmt(n, d) { if (!ok(n)) return "—"; return n.toLocaleString("ko-KR", { maximumFractionDigits: d == null ? 0 : d, minimumFractionDigits: 0 }); }
  function flash(m) { if (window.DM_FLASH) window.DM_FLASH(m); else alert(m); }
  function auth() { return window.DM_AUTH ? window.DM_AUTH() : { apiMode: false }; }
  function fac() { return KRW[st.unit] != null ? KRW[st.unit] : 1; }
  function base() { return KRW[st.unit] != null ? "억원" : st.unit; }
  function bv(v) { return ok(v) ? v * fac() : NaN; } /* 문서 단위 → 억원 */
  function money(n) { if (!ok(n)) return "—"; var b = base(); if (b === "억원") { if (Math.abs(n) >= 10000) return fmt(n / 10000, 1) + "조"; return fmt(n, Math.abs(n) < 10 ? 1 : 0) + "억"; } return fmt(n, 1) + " " + b; }
  function yrs() { return Object.keys(st.years).filter(function (y) { return /^\d{4}$/.test(y); }).sort().slice(-3); }
  function val(y, k) { var r = st.years[y] || {}; return num(r[k]); }

  /* ---------- 파일 준비: 사진은 줄여서 JPEG로, PDF는 그대로 ---------- */
  function readFile(f) {
    return new Promise(function (resolve, reject) {
      if (f.type === "application/pdf") {
        if (f.size > 8e6) { reject(new Error(f.name + ": PDF가 너무 큽니다 (8MB 이하)")); return; }
        var r = new FileReader(); r.onload = function () { resolve({ name: f.name, type: "application/pdf", data: String(r.result).split(",")[1] }); }; r.onerror = function () { reject(new Error(f.name + ": 읽지 못했습니다")); }; r.readAsDataURL(f); return;
      }
      if (!/^image\//.test(f.type)) { reject(new Error(f.name + ": 사진 또는 PDF만 올릴 수 있습니다")); return; }
      var url = URL.createObjectURL(f), img = new Image();
      img.onload = function () {
        var max = 2200, w = img.naturalWidth, h = img.naturalHeight, k = Math.min(1, max / Math.max(w, h));
        var c = document.createElement("canvas"); c.width = Math.round(w * k); c.height = Math.round(h * k);
        var g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        resolve({ name: f.name, type: "image/jpeg", data: c.toDataURL("image/jpeg", 0.86).split(",")[1], thumb: c.toDataURL("image/jpeg", 0.4) });
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error(f.name + ": 사진을 열지 못했습니다 (아이폰 HEIC는 '가장 호환성 높은' 형식으로 찍거나 스크린샷으로 올려 주세요)")); };
      img.src = url;
    });
  }
  function callRead(kind) {
    var a = auth(), files = st.files[kind].filter(function (f) { return !f.done && f.data; });
    return fetch(a.api + "/val/read", { method: "POST", headers: { "Content-Type": "application/json", "X-Admin-Key": a.key }, body: JSON.stringify({ kind: kind, files: files.map(function (f) { return { type: f.type, data: f.data }; }) }) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.error || ("오류 " + r.status)); return j; }); });
  }

  /* ---------- 계산 ---------- */
  function calc() {
    var Y = yrs(), last = Y[Y.length - 1], first = Y[0];
    var rev = bv(val(last, "revenue")), oi = bv(val(last, "operatingIncome")), eq = bv(val(last, "totalEquity")), cash = bv(val(last, "cash"));
    var r0 = bv(val(first, "revenue")), n = Y.length - 1, cagr = NaN;
    if (n > 0 && ok(r0) && r0 > 0 && ok(rev) && rev > 0) cagr = Math.pow(rev / r0, 1 / n) - 1;
    var stage = !ok(rev) || rev <= 0 ? "pre" : (ok(oi) && oi < 0 ? "early" : "stable");
    var stageName = { pre: "매출 전", early: "초기 매출", stable: "안정 매출" }[stage];
    /* 매출 배수: 성장률로 기본 배수 → 매출총이익률·수익성·규모·비상장 할인으로 조정 → 순현금 더해 지분가치 */
    var gp = bv(val(last, "grossProfit")), gm = ok(gp) && ok(rev) && rev > 0 ? gp / rev : NaN, om = ok(oi) && ok(rev) && rev > 0 ? oi / rev : NaN;
    var g0 = ok(cagr) ? cagr : NaN;
    var baseM = [10, 15];
    var adj = [];
    adj.push(["기본 배수", "10~15배", 1]);
    var kG = !ok(g0) ? 1 : g0 >= 1 ? 1.2 : g0 >= 0.5 ? 1 : g0 >= 0.2 ? 0.8 : g0 >= 0 ? 0.6 : 0.4;
    adj.push(["성장률 " + (ok(g0) ? (g0 >= 0 ? "+" : "") + fmt(g0 * 100) + "%" : "확인 불가"), "×" + kG, kG]);
    var kGm = !ok(gm) ? 1 : gm >= 0.6 ? 1.2 : gm >= 0.4 ? 1 : gm >= 0.2 ? 0.75 : 0.5;
    adj.push(["매출총이익률 " + (ok(gm) ? fmt(gm * 100) + "%" : "자료 없음"), "×" + kGm, kGm]);
    var kOm = !ok(om) ? 1 : om < -0.5 ? 0.8 : om < 0 ? 0.9 : om >= 0.15 ? 1.1 : 1;
    adj.push(["영업이익률 " + (ok(om) ? fmt(om * 100) + "%" : "자료 없음"), "×" + kOm, kOm]);
    var kSz = ok(rev) && rev < 10 ? 0.8 : 1;
    adj.push(["매출 규모 " + money(rev) + (kSz < 1 ? " (10억 미만)" : ""), "×" + kSz, kSz]);
    adj.push(["비상장 할인", "×0.8", 0.8]);
    var kAll = kG * kGm * kOm * kSz * 0.8, r1 = function (x) { return Math.round(x * 10) / 10; };
    var autoM = [r1(baseM[0] * kAll), r1(baseM[1] * kAll)];
    var multM = st.mult || autoM, netCash = ok(cash) ? cash : 0;
    var M = [], skip = [];
    if (stage !== "pre") M.push({ k: "arr", name: "매출 배수", sub: money(rev) + " × " + multM[0] + "~" + multM[1] + "배" + (netCash ? " + 현금 " + money(netCash) : "") + (st.mult ? " · 직접 입력" : ""), lo: rev * multM[0] + netCash, hi: rev * multM[1] + netCash, rec: stage === "early", adj: st.mult ? null : adj });
    else skip.push(["매출 배수", "매출이 없어 계산할 수 없어요"]);
    /* DCF: 사업계획(IR)이 있으면 그 숫자로, 없으면 과거 실적으로 5년을 추정 */
    var PY = Object.keys(st.proj).filter(function (y) { return /^\d{4}$/.test(y) && (!last || +y > +last); }).sort();
    var pf = KRW[st.projUnit] != null ? KRW[st.projUnit] : fac();
    var pOi = PY.map(function (y) { return num((st.proj[y] || {}).operatingIncome) * pf; });
    /* DCF 가정 (결과 화면에서 조정 가능) */
    var A = st.dcf || (st.dcf = {});
    var tgt = (A.margin != null ? A.margin : 15) / 100, tg = (A.tg != null ? A.tg : 3) / 100, tax = (A.tax != null ? A.tax : 22) / 100, gEnd = (A.gEnd != null ? A.gEnd : 5) / 100, nYr = A.years || 5;
    var src = "", flows = [], rows = [], gStart = NaN;
    if (PY.length >= 2 && pOi.every(ok)) {
      flows = pOi; src = "사업계획 " + PY.length + "년";
      rows = PY.map(function (y, i) { return [y, num((st.proj[y] || {}).revenue) * pf, pOi[i]]; });
    } else if (ok(rev) && rev > 0) {
      gStart = A.g0 != null ? A.g0 / 100 : Math.min(Math.max(ok(cagr) ? cagr : 0.2, 0), 1);
      var m0 = ok(om) ? om : 0, mEnd = Math.max(tgt, ok(om) ? om : tgt), r = rev;
      for (var i = 1; i <= nYr; i++) { var gi = gStart + (gEnd - gStart) * (i - 1) / Math.max(1, nYr - 1); r = r * (1 + gi); var o = r * (m0 + (mEnd - m0) * i / nYr); flows.push(o); rows.push([String((+last || 0) + i), r, o, gi]); }
      src = "과거 실적 기반 " + nYr + "년 추정 · 목표 영업이익률 " + fmt(mEnd * 100) + "%";
    }
    if (flows.length) {
      var lastF = flows[flows.length - 1];
      if (lastF <= 0) skip.push(["DCF", "마지막 추정 연도도 적자라 계산하지 않았어요. 가정을 조정해 보세요", "dcf"]);
      else if (st.rate / 100 - 0.05 <= tg) skip.push(["DCF", "할인율이 영구성장률보다 높아야 해요", "dcf"]);
      else {
        var run = function (rt) {
          var sum = 0;
          flows.forEach(function (x, i) { var f = x > 0 ? x * (1 - tax) : x; sum += f / Math.pow(1 + rt, i + 1); });
          var tv = lastF * (1 - tax) * (1 + tg) / (rt - tg);
          return sum + tv / Math.pow(1 + rt, flows.length) + netCash;
        };
        var rr = st.rate / 100;
        M.push({ k: "dcf", name: "DCF", sub: src + " · 할인율 " + (st.rate + 5) + "~" + Math.max(10, st.rate - 5) + "%", lo: run(rr + 0.05), hi: run(Math.max(0.1, rr - 0.05)), rec: stage === "stable", est: !PY.length });
      }
    }
    var dcfInfo = { rows: rows, est: !(PY.length >= 2), gStart: gStart, tg: tg, tax: tax, gEnd: gEnd, tgt: tgt, nYr: nYr, cash: netCash };
    if (!flows.length) skip.push(["DCF", "매출이 없어 추정할 수 없어요"]);
    /* 순자산 (하한선) */
    var nav = ok(eq) ? eq : NaN;
    var main = M.filter(function (m) { return ok(m.lo) && ok(m.hi) && m.hi > 0; });
    var lo = NaN, hi = NaN;
    if (main.length) { lo = main.reduce(function (a, m) { return a + Math.min(m.lo, m.hi); }, 0) / main.length; hi = main.reduce(function (a, m) { return a + Math.max(m.lo, m.hi); }, 0) / main.length; }
    var need = [];
    /* 사진 평가는 매출 배수 · DCF 두 가지만. IR이 없으면 DCF는 추정치라 올리면 더 정확해진다는 안내만 */
    if (!PY.length) need.push(["DCF를 사업계획 기준으로", "IR 자료·사업계획", "ir"]);
    return { Y: Y, last: last, rev: rev, oi: oi, cagr: cagr, stage: stage, stageName: stageName, M: M, skip: skip, dcfInfo: dcfInfo, autoM: autoM, multM: multM, lo: lo, hi: hi, nav: nav, need: need, cash: cash };
  }

  /* ---------- 화면 ---------- */
  var back = null;
  function stepper() {
    return '<div class="va2-steps">' + ["1 자료 올리기", "2 숫자 확인", "3 가치 범위"].map(function (t, i) { return '<span class="' + (st.step === i + 1 ? "on" : "") + '">' + t + "</span>"; }).join("") + "</div>";
  }
  function fileChips(kind) {
    var fs = st.files[kind];
    return fs.length ? '<div class="va2-files">' + fs.map(function (f, i) { return '<span class="va2-file' + (f.done ? " done" : "") + '">' + (f.thumb ? '<img src="' + f.thumb + '" alt="">' : '<b class="pdf">' + (f.type === "application/pdf" ? "PDF" : "IMG") + "</b>") + '<span>' + esc(f.name) + (f.done ? '<em>읽기 완료</em>' : "") + '</span>' + '<button type="button" data-va-rm="' + kind + ":" + i + '" aria-label="' + esc(f.name) + ' 빼기">×</button>' + "</span>"; }).join("") + "</div>" : "";
  }
  function viewUpload() {
    var h = '<label class="va2-lb" for="va2-co">평가 대상 회사</label><input id="va2-co" class="va2-in" data-va-f="company" value="' + esc(st.company) + '" placeholder="예: ㈜OO">';
    h += '<div class="va2-sh"><b>필수 · 재무제표</b><span>최근 2개년 감사보고서를 올리면 3년치가 채워져요</span></div>';
    h += '<div class="va2-drop">' + fileChips("fs") + '<div class="va2-row2"><label class="va2-btn pri">사진 찍기<input type="file" accept="image/*" capture="environment" multiple data-va-file="fs" hidden></label><label class="va2-btn">파일 선택<input type="file" accept="image/*,application/pdf" multiple data-va-file="fs" hidden></label></div><p class="va2-tip">표가 화면에 꽉 차게, 기울지 않게 찍어 주세요. 여러 장·PDF도 됩니다.</p></div>';
    h += '<div class="va2-sh"><b>선택 · 추가 자료</b><span>있으면 DCF까지 계산돼요</span></div><div class="va2-opt">';
    h += '<div class="va2-optr"><div><b>IR 자료 · 사업계획</b><small>향후 매출·이익 추정 → <em>DCF</em></small>' + fileChips("ir") + '</div><label class="va2-btn sm">+ 올리기<input type="file" accept="image/*,application/pdf" multiple data-va-file="ir" hidden></label></div>';
    h += "</div>";
    h += '<p class="va2-note">관리자 전용 · 올린 사진·파일은 숫자를 읽은 뒤 바로 지우고 저장하지 않습니다.</p>';
    h += '<div class="va2-foot"><button type="button" class="va2-btn pri wide" data-va-go="read"' + (st.busy ? " disabled" : "") + ">" + (st.busy ? esc(st.busy) : "숫자 확인하러 가기") + "</button></div>";
    return h;
  }
  function viewCheck() {
    var Y = yrs(), h = "";
    h += '<div class="va2-tags"><span>' + esc(st.company || "회사명 미입력") + '</span><label>단위 <select data-va-f="unit">' + ["원", "천원", "백만원", "억원", "USD", "천USD", "백만USD"].map(function (u) { return "<option" + (u === st.unit ? " selected" : "") + ">" + u + "</option>"; }).join("") + "</select></label>" + (Y.length ? "<span>" + Y.length + "년</span>" : "");
    var nu = Object.keys(st.unc).filter(function (k) { return st.unc[k]; }).length;
    if (nu) h += '<span class="warn">확인 필요 ' + nu + "칸</span>";
    h += "</div>";
    if (!Y.length) h += '<p class="va2-err">재무제표에서 연도별 숫자를 찾지 못했습니다. 아래에 직접 입력하거나 다시 찍어 주세요.</p>';
    var cols = Y.length ? Y : [String(new Date().getFullYear() - 1)];
    h += '<div class="va2-tw"><table class="va2-t"><thead><tr><th>항목</th>' + cols.map(function (y) { return "<th>" + esc(y) + "</th>"; }).join("") + "</tr></thead><tbody>";
    ROWS.forEach(function (r) {
      h += "<tr><td>" + r[1] + "</td>" + cols.map(function (y) {
        var v = (st.years[y] || {})[r[0]], u = st.unc[y + "." + r[0]];
        return '<td class="' + (u ? "unc" : "") + '"><input inputmode="decimal" data-va-cell="' + y + "." + r[0] + '" value="' + esc(v == null ? "" : (ok(num(v)) ? fmt(num(v), 2) : v)) + '" aria-label="' + esc(y + " " + r[1]) + '"></td>';
      }).join("") + "</tr>";
    });
    var C = calc(), bad = [];
    cols.forEach(function (y) { var A = val(y, "totalAssets"), L = val(y, "totalLiabilities"), E = val(y, "totalEquity"); if (ok(A) && ok(L) && ok(E) && A > 0 && Math.abs(A - L - E) / A > 0.01) bad.push(y); });
    h += '<tr class="sum"><td>' + cols.length + '년 요약</td><td colspan="' + cols.length + '">' + (ok(C.cagr) ? "매출 연평균 " + (C.cagr >= 0 ? "+" : "") + fmt(C.cagr * 100) + "%" : "성장률 계산 불가") + " · " + C.stageName + "</td></tr>";
    h += "</tbody></table></div>";
    if (bad.length) h += '<p class="va2-err">' + bad.join(", ") + "년: 자산총계 ≠ 부채총계 + 자본총계. 숫자를 한 번 더 확인해 주세요.</p>";
    var PY = Object.keys(st.proj).sort();
    if (PY.length) {
      h += '<div class="va2-sh"><b>사업계획 (IR)</b><span>단위 ' + esc(st.projUnit || st.unit) + "</span></div>";
      h += '<div class="va2-tw"><table class="va2-t"><thead><tr><th>추정</th>' + PY.map(function (y) { return "<th>" + esc(y) + "</th>"; }).join("") + "</tr></thead><tbody>";
      [["revenue", "매출액"], ["operatingIncome", "영업이익"]].forEach(function (r) { h += "<tr><td>" + r[1] + "</td>" + PY.map(function (y) { var v = (st.proj[y] || {})[r[0]]; return '<td><input inputmode="decimal" data-va-proj="' + y + "." + r[0] + '" value="' + esc(v == null ? "" : (ok(num(v)) ? fmt(num(v), 2) : v)) + '"></td>'; }).join("") + "</tr>"; });
      h += "</tbody></table></div>";
    }
    var R = st.round;
    if (R.pricePerShare || R.sharesPost || R.postMoney || st.files.round.length) {
      h += '<div class="va2-sh"><b>직전 라운드</b></div><div class="va2-grid2">' +
        '<label>시점<input class="va2-in" data-va-f="round.date" value="' + esc(R.date) + '" placeholder="YYYY-MM"></label>' +
        '<label>주당 가격(원)<input class="va2-in" inputmode="decimal" data-va-f="round.pricePerShare" value="' + esc(R.pricePerShare) + '"></label>' +
        '<label>투자 후 주식수<input class="va2-in" inputmode="decimal" data-va-f="round.sharesPost" value="' + esc(R.sharesPost) + '"></label>' +
        '<label>Post-money(' + esc(R.unit || st.unit) + ')<input class="va2-in" inputmode="decimal" data-va-f="round.postMoney" value="' + esc(R.postMoney) + '"></label></div>';
    }
    if (st.notes.length) h += '<p class="va2-tip">' + st.notes.map(esc).join(" ") + "</p>";
    h += '<p class="va2-tip">노란 칸은 흐리거나 두 자료의 숫자가 달라 확인이 필요한 칸이에요. 눌러서 고치면 노란색이 사라져요.</p>';
    h += '<div class="va2-foot"><button type="button" class="va2-btn" data-va-go="1">다시 올리기</button><button type="button" class="va2-btn pri wide" data-va-go="3">이 숫자로 평가하기</button></div>';
    return h;
  }
  function dcfPanel(C) {
    var I = C.dcfInfo, A = st.dcf || {}, f = function (key, label, v, unit) { return '<label><span>' + label + '</span><span class="iw"><input class="va2-in" inputmode="decimal" data-va-dcf="' + key + '" value="' + v + '">' + unit + "</span></label>"; };
    var p = Math.round, h = '<div class="va2-dcf"><div class="va2-dcfg">';
    h += f("rate", "할인율 (중간값)", st.rate, "%") + f("tg", "영구성장률", p(I.tg * 1000) / 10, "%") + f("tax", "법인세율", p(I.tax * 1000) / 10, "%");
    if (I.est) h += f("g0", "첫해 매출 성장률", p(I.gStart * 1000) / 10, "%") + f("gEnd", "마지막 해 성장률", p(I.gEnd * 1000) / 10, "%") + f("margin", "목표 영업이익률", p(I.tgt * 1000) / 10, "%") + f("years", "추정 기간", I.nYr, "년");
    h += "</div>";
    if (I.rows.length) h += '<div class="va2-tw"><table class="va2-t va2-dt"><thead><tr><th>연도</th><th>매출</th><th>영업이익</th>' + (I.est ? "<th>성장률</th>" : "") + "</tr></thead><tbody>" + I.rows.map(function (r) { return "<tr><td>" + esc(r[0]) + (I.est ? "E" : "") + "</td><td>" + money(r[1]) + "</td><td>" + money(r[2]) + "</td>" + (I.est ? "<td>" + fmt(r[3] * 100) + "%</td>" : "") + "</tr>"; }).join("") + "</tbody></table></div>";
    h += '<p class="va2-tip">' + (I.est ? "IR 자료가 없어 과거 실적으로 추정했어요. 성장률은 첫해에서 마지막 해까지 고르게 줄고, 영업이익률은 지금 수준에서 목표까지 올라간다고 봤어요. " : "IR 사업계획의 영업이익을 그대로 썼어요. ") + "세후 영업이익을 현금흐름으로 보고, 할인율 ±5%p로 범위를 냈어요" + (I.cash ? ", 현금 " + money(I.cash) + "을 더했어요." : ".") + "</p>";
    h += '<div class="va2-row2"><button type="button" class="va2-btn sm" data-va-dcfreset>기본 가정으로</button></div></div>';
    return h;
  }
  function viewResult() {
    var C = calc(), h = "";
    var AX = [], all = C.M.reduce(function (a, m) { return a.concat([m.lo, m.hi]); }, []).filter(ok);
    if (ok(C.nav)) all.push(C.nav);
    var mn = all.length ? Math.min.apply(null, all.concat([0])) : 0, mx = all.length ? Math.max.apply(null, all) * 1.08 : 1, span = mx - mn || 1;
    var P = function (v) { return Math.max(0, Math.min(100, (v - mn) / span * 100)); };
    h += '<section class="va2-card"><div class="va2-cap">' + esc(st.company || "평가 대상") + " · " + C.stageName + " 단계 · 협상 참고 범위</div>";
    if (ok(C.lo)) {
      h += '<div class="va2-big">' + (Math.abs(C.hi - C.lo) < 1e-9 ? money(C.lo) : money(C.lo) + " ~ " + money(C.hi)) + (base() === "억원" ? " 원" : "") + "</div>";
      h += '<div class="va2-cap2">' + C.M.filter(function (m) { return ok(m.lo); }).length + "개 방법 평균 · 기업가치(지분가치) 기준" + (ok(C.nav) ? " · 하한선 " + money(C.nav) : "") + "</div>";
      h += '<div class="va2-bar"><i class="base"></i><i class="main" style="left:' + P(C.lo) + "%;width:" + Math.max(1, P(C.hi) - P(C.lo)) + '%"></i>' + (ok(C.nav) ? '<i class="nav" style="left:' + P(C.nav) + '%"></i>' : "") + "</div>";
      h += '<div class="va2-ax"><span>' + money(mn) + "</span><span>" + money(mn + span / 2) + "</span><span>" + money(mx) + "</span></div>";
    } else h += '<div class="va2-big sm">재무제표만으로는 범위를 낼 수 없어요</div><div class="va2-cap2">매출이 없거나 숫자가 부족합니다. 아래 자료를 더 넣어 주세요.' + (ok(C.nav) ? " · 하한선 " + money(C.nav) : "") + "</div>";
    h += "</section>";
    /* 방법별 결과: 좌우로 넘기는 카드 (1 매출 배수 · 2 DCF) */
    var rng = function (m) { return Math.abs(m.hi - m.lo) < 1e-9 ? money(m.lo) : money(Math.min(m.lo, m.hi)) + "~" + money(Math.max(m.lo, m.hi)); };
    var mA = C.M.filter(function (m) { return m.k === "arr"; })[0], mD = C.M.filter(function (m) { return m.k === "dcf"; })[0];
    var sA = C.skip.filter(function (x) { return x[0] === "매출 배수"; })[0], sD = C.skip.filter(function (x) { return x[0] === "DCF"; })[0];
    var pg = [];
    var p1 = '<div class="va2-pghd"><b>매출 배수</b>' + (mA && mA.rec ? '<span class="rec">추천</span>' : "") + "</div>";
    if (mA) {
      p1 += '<div class="va2-pgv">' + rng(mA) + '</div><div class="va2-pgs">' + esc(mA.sub) + "</div>";
      if (mA.adj) p1 += '<div class="va2-adj">' + mA.adj.map(function (a) { return "<span>" + esc(a[0]) + "<b>" + esc(a[1]) + "</b></span>"; }).join("") + '<span class="tot">적용 배수<b>' + C.autoM[0] + "~" + C.autoM[1] + "배</b></span></div>";
      p1 += '<div class="va2-as"><span>매출 배수</span><input class="va2-in" inputmode="decimal" data-va-mult="0" value="' + C.multM[0] + '">~<input class="va2-in" inputmode="decimal" data-va-mult="1" value="' + C.multM[1] + '">배' + (st.mult ? '<button type="button" class="va2-btn sm" data-va-mauto>자동 배수로</button>' : "") + "</div>";
    } else p1 += '<div class="va2-pgv off">—</div><div class="va2-pgs">' + esc(sA ? sA[1] : "계산할 수 없어요") + "</div>";
    pg.push(p1);
    var p2 = '<div class="va2-pghd"><b>DCF</b>' + (mD && mD.est ? '<em class="est">추정</em>' : "") + (mD && mD.rec ? '<span class="rec">추천</span>' : "") + "</div>";
    if (mD) p2 += '<div class="va2-pgv">' + rng(mD) + '</div><div class="va2-pgs">' + esc(mD.sub) + "</div>";
    else p2 += '<div class="va2-pgv off">—</div><div class="va2-pgs">' + esc(sD ? sD[1] : "계산할 수 없어요") + "</div>";
    if (C.dcfInfo.rows.length || sD) p2 += dcfPanel(C);
    pg.push(p2);
    h += '<div class="va2-h2"><h3 class="va2-h">방법별 결과</h3><span class="va2-sw">좌우로 넘겨 보기</span></div>';
    h += '<div class="va2-car" data-va-car>' + pg.map(function (x, i) { return '<section class="va2-pg" aria-label="' + (i + 1) + " / " + pg.length + '">' + x + "</section>"; }).join("") + "</div>";
    h += '<div class="va2-dots" role="tablist">' + pg.map(function (x, i) { return '<button type="button" role="tab" data-va-pg="' + i + '" class="' + ((st.pg || 0) === i ? "on" : "") + '" aria-label="' + (i === 0 ? "매출 배수" : "DCF") + '" aria-selected="' + ((st.pg || 0) === i) + '"></button>'; }).join("") + "</div>";
    if (ok(C.nav)) h += '<div class="va2-ms"><div class="va2-m nav"><span class="nm">순자산 가치 <small>하한선 · ' + esc(C.last) + " 자본총계</small></span><b>" + money(C.nav) + "</b></div></div>";
    if (C.need.length) {
      h += '<div class="va2-need"><b>자료를 더 넣으면 계산돼요</b>' + C.need.map(function (n) {
        return '<div><span>' + esc(n[0]) + " <small>← " + esc(n[1]) + '</small></span><button type="button" class="va2-btn sm" data-va-need="' + n[2] + '">' + (n[2] === "score" ? "평가하기" : n[2] === "comps" ? "+ 입력" : "+ 올리기") + "</button></div>";
      }).join("") + "</div>";
    }
    h += '<p class="va2-tip">초기기업은 재무 숫자만으로 값이 크게 달라질 수 있어 협상 참고 범위로만 쓰세요. 상세 근거는 각 계산기에서 조정할 수 있어요.</p>';
    h += '<div class="va2-foot"><button type="button" class="va2-btn" data-va-go="2">숫자 수정</button><button type="button" class="va2-btn pri wide" data-va-save>내 평가 기록에 저장</button></div>';
    return h;
  }
  function render() {
    if (!back) return;
    var sy = back.querySelector(".va2") ? back.querySelector(".va2").scrollTop : 0;
    var title = st.step === 1 ? "재무제표로 가치평가" : st.step === 2 ? "읽은 숫자 확인" : "가치 범위";
    back.innerHTML = '<div class="so-form va2" role="dialog" aria-modal="true" aria-label="' + title + '"><div class="pfv-h"><h3>' + title + '</h3><span class="sp"></span><button class="so-x2" data-va-close aria-label="닫기">×</button></div>' + stepper() +
      (st.err ? '<p class="va2-err" role="alert">' + esc(st.err) + "</p>" : "") + (st.info ? '<p class="va2-info">' + esc(st.info) + "</p>" : "") +
      (st.step === 1 ? viewUpload() : st.step === 2 ? viewCheck() : viewResult()) + "</div>";
    var f = back.querySelector(".va2"); if (f) f.scrollTop = sy;
    var car = back.querySelector("[data-va-car]");
    if (car) {
      var setDots = function (i) { back.querySelectorAll("[data-va-pg]").forEach(function (d, j) { d.classList.toggle("on", j === i); d.setAttribute("aria-selected", j === i); }); };
      var fit = function (i) { var p = car.children[i]; if (p) car.style.height = p.offsetHeight + "px"; };
      car.scrollLeft = (st.pg || 0) * car.clientWidth; fit(st.pg || 0);
      car.addEventListener("scroll", function () { var i = Math.round(car.scrollLeft / Math.max(1, car.clientWidth)); if (i !== st.pg) { st.pg = i; setDots(i); fit(i); } }, { passive: true });
    }
    persist();
  }
  /* 사진 찍기·파일 고르기로 앱을 잠깐 나갔다 와도(휴대폰이 앱을 다시 열어도) 이어서 할 수 있게 이 탭에 임시 저장 */
  var PKEY = "pod-va-state";
  function persist() {
    try {
      if (!st || !back) { sessionStorage.removeItem(PKEY); sessionStorage.removeItem("pod-busy"); return; }
      sessionStorage.setItem("pod-busy", "1");
      var copy = JSON.parse(JSON.stringify(st)); copy.busy = ""; copy.info = "";
      var txt = JSON.stringify({ at: Date.now(), st: copy });
      if (txt.length > 4e6) { ["fs", "ir", "round"].forEach(function (k) { copy.files[k] = copy.files[k].filter(function (x) { return x.done; }).map(function (x) { x.data = null; return x; }); }); txt = JSON.stringify({ at: Date.now(), st: copy, dropped: true }); }
      sessionStorage.setItem(PKEY, txt);
    } catch (e) { try { var c2 = JSON.parse(JSON.stringify(st)); ["fs", "ir", "round"].forEach(function (k) { c2.files[k] = c2.files[k].filter(function (x) { return x.done; }).map(function (x) { x.data = null; return x; }); }); sessionStorage.setItem(PKEY, JSON.stringify({ at: Date.now(), st: c2, dropped: true })); } catch (e2) {} }
  }
  function openUI(startStep) {
    var a = auth();
    if (!a.apiMode) { flash("이 기능은 팀 사이트(GitHub)에서 관리자로 로그인한 뒤 쓸 수 있습니다."); return; }
    if (!a.admin) { flash("재무제표 가치평가는 관리자 모드에서만 쓸 수 있습니다."); return; }
    if (!st) st = fresh();
    if (startStep) st.step = startStep;
    var old = document.querySelector("[data-va-sheet]"); if (old) old.remove();
    back = document.createElement("div"); back.className = "so-back"; back.setAttribute("data-va-sheet", "1");
    document.body.appendChild(back); render();
    back.addEventListener("click", onClick); back.addEventListener("input", onInput); back.addEventListener("change", onChange);
  }
  function close() { if (back) { back.remove(); back = null; } persist(); }

  /* ---------- 동작 ---------- */
  function setPath(obj, path, v) { var p = path.split("."); var o = obj; for (var i = 0; i < p.length - 1; i++) { o[p[i]] = o[p[i]] || {}; o = o[p[i]]; } o[p[p.length - 1]] = v; }
  function onInput(e) {
    var t = e.target, k;
    if ((k = t.getAttribute("data-va-f"))) { setPath(st, k, t.value); if (k === "unit") render(); return; }
    if ((k = t.getAttribute("data-va-cell"))) { var p = k.split("."); st.years[p[0]] = st.years[p[0]] || {}; st.years[p[0]][p[1]] = t.value; if (st.unc[k]) { st.unc[k] = false; t.parentNode.classList.remove("unc"); } return; }
    if ((k = t.getAttribute("data-va-proj"))) { var q = k.split("."); st.proj[q[0]] = st.proj[q[0]] || {}; st.proj[q[0]][q[1]] = t.value; return; }
    if ((k = t.getAttribute("data-va-mult")) != null) { var n = num(t.value); if (ok(n) && n > 0) { if (!st.mult) st.mult = calc().autoM.slice(); st.mult[+k] = n; } return; }
    if (t.hasAttribute("data-va-rate")) { var r = num(t.value); if (ok(r) && r > 5 && r < 80) st.rate = r; }
    if ((k = t.getAttribute("data-va-dcf")) != null) {
      var dv = num(t.value); st.dcf = st.dcf || {};
      if (k === "rate") { if (ok(dv) && dv > 5 && dv < 80) st.rate = dv; }
      else if (k === "years") { if (ok(dv) && dv >= 3 && dv <= 10) st.dcf.years = Math.round(dv); }
      else if (ok(dv) && dv > -50 && dv < 200) st.dcf[k] = dv;
    }
    if (t.hasAttribute("data-va-margin")) { var mg = num(t.value); if (ok(mg) && mg > 0 && mg < 80) st.margin = mg; }
  }
  function onChange(e) {
    var t = e.target, kind = t.getAttribute("data-va-file");
    if (t.getAttribute("data-va-mult") != null || t.hasAttribute("data-va-rate") || t.hasAttribute("data-va-margin") || t.hasAttribute("data-va-dcf")) { render(); return; }
    if (t.getAttribute("data-va-f") === "unit") return;
    if (!kind || !t.files || !t.files.length) return;
    var list = Array.prototype.slice.call(t.files, 0, 8);
    st.err = ""; st.busy = "사진 준비 중…"; render();
    Promise.all(list.map(readFile)).then(function (fs) { st.files[kind] = st.files[kind].concat(fs).slice(0, 8); st.busy = ""; render(); })
      .catch(function (er) { st.busy = ""; st.err = er.message; render(); });
  }
  /* 단위 맞추기: 원화 단위가 서로 다르면 더 큰 단위로 숫자를 바꿈 (예: 천원 + 백만원 → 백만원) */
  function nu(u) { return String(u || "").replace(/\s/g, ""); }
  function convRows(rows, from, to) {
    var k = KRW[from] / KRW[to];
    Object.keys(rows || {}).forEach(function (y) {
      var r = rows[y] || {};
      Object.keys(r).forEach(function (c) { var v = num(r[c]); if (ok(v)) r[c] = String(Math.round(v * k * 100) / 100); });
    });
  }
  function bigger(a, b) { return KRW[a] >= KRW[b] ? a : b; }
  function harmonize() {
    var fu = nu(st.unit), pu = nu(st.projUnit);
    if (!Object.keys(st.proj || {}).length || KRW[fu] == null || KRW[pu] == null || fu === pu) return;
    var to = bigger(fu, pu);
    if (to !== fu) { convRows(st.years, fu, to); st.unit = to; st.notes.push("재무제표 숫자(" + fu + ")를 IR 자료 단위(" + to + ")로 바꿔 맞췄어요."); }
    else { convRows(st.proj, pu, to); st.projUnit = to; st.notes.push("IR 자료 숫자(" + pu + ")를 재무제표 단위(" + to + ")로 바꿔 맞췄어요."); }
  }
  function mergeFs(j) {
    if (j.company && !st.company) st.company = j.company;
    var had = Object.keys(st.years).length, ju = nu(j.unit), cu = nu(st.unit);
    if (had && ju && KRW[ju] != null && KRW[cu] != null && ju !== cu) {
      /* 재무제표끼리 단위가 다를 때도 큰 단위로 */
      var to = bigger(ju, cu);
      if (to === ju) { convRows(st.years, cu, ju); st.unit = ju; } else convRows(j.years, ju, cu);
      st.notes.push("재무제표 단위가 서로 달라(" + cu + "·" + ju + ") " + to + "로 맞췄어요.");
    } else if (j.unit) st.unit = String(j.unit).trim();
    Object.keys(j.years || {}).forEach(function (y) { var yy = String(y).slice(0, 4); st.years[yy] = Object.assign({}, st.years[yy] || {}, j.years[y]); });
    (j.uncertain || []).forEach(function (k) { st.unc[String(k)] = true; });
    if (j.notes) st.notes.push(j.notes);
  }
  function mergeRound(lr, unit) {
    if (!lr) return;
    ["date", "pricePerShare", "sharesPost", "postMoney"].forEach(function (k) { if (lr[k] != null && lr[k] !== "") st.round[k] = String(lr[k]); });
    if (lr.unit || unit) st.round.unit = String(lr.unit || unit);
  }
  function doRead() {
    if (!String(st.company).trim()) { st.err = "평가 대상 회사 이름을 넣어 주세요."; render(); var i = back.querySelector("#va2-co"); if (i) i.focus(); return; }
    st.info = "";
    var newOf = function (k) { return st.files[k].filter(function (f) { return !f.done && f.data; }); };
    if (!newOf("fs").length && !Object.keys(st.years).length) { st.err = "재무제표 사진이나 PDF를 먼저 올려 주세요."; render(); return; }
    if (!newOf("fs").length && !newOf("ir").length && !newOf("round").length) { st.err = ""; st.step = 2; render(); return; }
    st.err = ""; st.busy = "AI가 숫자를 읽는 중… (보통 20~40초)"; render();
    var jobs = [];
    if (newOf("fs").length) jobs.push(callRead("fs").then(mergeFs));
    if (newOf("ir").length) jobs.push(callRead("ir").then(function (j) { st.proj = j.projections || {}; st.projUnit = j.unit || ""; mergeRound(j.lastRound, j.unit); (j.uncertain || []).forEach(function () {}); if (j.notes) st.notes.push(j.notes); }));
    if (newOf("round").length) jobs.push(callRead("round").then(function (j) { mergeRound(j.lastRound); if (j.notes) st.notes.push(j.notes); }));
    Promise.all(jobs).then(function () {
      /* 읽은 파일은 '읽기 완료'로 표시. 사진 데이터는 이 화면이 열려 있는 동안만 기기에 두었다가(일부를 빼면 남은 것으로 다시 읽기 위해) 창을 닫으면 지움 */
      ["fs", "ir", "round"].forEach(function (k) { st.files[k].forEach(function (f) { if (f.data) f.done = true; }); });
      harmonize();
      st.busy = ""; st.mult = null; st.step = 2; render();
    }).catch(function (er) { st.busy = ""; st.err = er.message + (/401|비밀번호/.test(er.message) ? " · 다시 로그인해 주세요" : ""); render(); });
  }
  function doSave() {
    var C = calc(), Y = C.Y; if (!Y.length) { st.err = "저장할 숫자가 없습니다."; render(); return; }
    var pad = function (a) { while (a.length < 3) a.unshift(""); return a.slice(-3); };
    var yrs3 = pad(Y.slice()), toB = function (k) { return pad(Y.map(function (y) { var v = bv(val(y, k)); return ok(v) ? String(Math.round(v * 100) / 100) : ""; })); };
    var data = { unit: base(), years: yrs3.map(function (y, i) { return y || String(+Y[0] - (3 - Y.length) + i); }), rev: toB("revenue"), arr: ["", "", ""], ebitda: ["", "", ""], fcf: ["", "", ""],
      netCash: ok(C.cash) ? String(Math.round(C.cash * 100) / 100) : "", shares: st.round.sharesPost || "" , m: {} };
    var res = {};
    if (ok(C.lo)) res.ai = Math.abs(C.hi - C.lo) < 1e-9 ? money(C.lo) : money(C.lo) + "~" + money(C.hi);
    C.M.forEach(function (m) { res[m.k] = Math.abs(m.hi - m.lo) < 1e-9 ? money(m.lo) : money(Math.min(m.lo, m.hi)) + "~" + money(Math.max(m.lo, m.hi)); });
    if (ok(C.nav)) res.nav = money(C.nav);
    var done = window.PodCalc && window.PodCalc.fill ? window.PodCalc.fill(String(st.company).trim(), data, res) : false;
    var found = false;
    try { found = (JSON.parse(localStorage.getItem("pod-calc-records-v1") || "[]") || []).some(function (r) { return r.company === String(st.company).trim(); }); } catch (e) {}
    if (done && found) { flash("내 평가 기록에 저장했습니다"); st = null; close(); if (window.PodCalc) window.PodCalc.open("records"); }
    else { st.err = "저장하지 못했습니다. 브라우저 저장 공간을 확인해 주세요."; render(); }
  }
  function onClick(e) {
    var t;
    if (e.target === back || e.target.closest("[data-va-close]")) { close(); return; }
    if ((t = e.target.closest("[data-va-rm]"))) {
      var p = t.getAttribute("data-va-rm").split(":"), K = p[0], gone = st.files[K][+p[1]];
      if (!gone) return;
      if (gone.done && !confirm("'" + gone.name + "'에서 읽은 숫자도 함께 지웁니다. 남은 파일이 있으면 다시 읽어요. 계속할까요?")) return;
      st.files[K].splice(+p[1], 1);
      if (gone.done) {
        /* 이 종류에서 읽은 숫자를 비우고, 남은 파일은 다시 읽도록 '새 파일'로 되돌림 */
        if (K === "fs") { st.years = {}; st.unc = {}; st.mult = null; } else if (K === "ir") { st.proj = {}; st.projUnit = ""; }
        st.notes = [];
        var left = st.files[K].filter(function (f) { return f.data; }), lost = st.files[K].filter(function (f) { return !f.data; });
        left.forEach(function (f) { f.done = false; });
        st.files[K] = left;
        st.step = 1;
        st.info = left.length ? "남은 파일로 숫자를 다시 읽어요. '숫자 확인하러 가기'를 눌러 주세요." : (lost.length ? "앱이 다시 열려 남은 파일을 다시 읽을 수 없어요. 필요한 파일을 다시 올려 주세요." : "읽은 숫자를 지웠어요. 파일을 다시 올려 주세요.");
      }
      render(); return;
    }
    if ((t = e.target.closest("[data-va-go]"))) {
      var g = t.getAttribute("data-va-go");
      if (g === "read") { doRead(); return; }
      st.err = ""; st.step = +g;
      if (st.step === 3) { var hasRev = yrs().some(function (y) { return ok(val(y, "revenue")) || ok(val(y, "totalEquity")); }); if (!hasRev) { st.step = 2; st.err = "매출이나 자본 숫자가 하나는 있어야 평가할 수 있어요."; } }
      render(); return;
    }
    if (e.target.closest("[data-va-save]")) { doSave(); return; }
    if ((t = e.target.closest("[data-va-need]"))) {
      var n = t.getAttribute("data-va-need");
      if (n === "score") { close(); if (window.PodCalc) window.PodCalc.open("score"); return; }
      st.step = 1; render();
      setTimeout(function () { var el = back && (n === "comps" ? back.querySelector('[data-va-f="comps.names"]') : back.querySelector('[data-va-file="' + n + '"]')); if (el) { (el.closest(".va2-optr") || el).scrollIntoView({ block: "center" }); if (n === "comps") el.focus(); } }, 30);
    }
  }
  document.addEventListener("click", function (e) { if (e.target.closest && e.target.closest("[data-va-ai]")) { e.preventDefault(); openUI(); } });
  document.addEventListener("click", function (e) { if (e.target.closest && e.target.closest("[data-va-mauto]") && st) { st.mult = null; render(); } });
  document.addEventListener("click", function (e) {
    if (!st || !e.target.closest) return;
    if (e.target.closest("[data-va-dcfopen]")) { st.dcfOpen = !st.dcfOpen; render(); }
    else if (e.target.closest("[data-va-dcfreset]")) { st.dcf = {}; st.rate = 25; render(); }
    else if (e.target.closest("[data-va-pg]") && back) { var i = +e.target.closest("[data-va-pg]").getAttribute("data-va-pg"), car = back.querySelector("[data-va-car]"); st.pg = i; if (car) car.scrollTo({ left: i * car.clientWidth, behavior: "smooth" }); back.querySelectorAll("[data-va-pg]").forEach(function (d, j) { d.classList.toggle("on", j === i); }); }
  });
  new MutationObserver(function () { if (back && !document.body.contains(back)) { back = null; persist(); } }).observe(document.body, { childList: true });
  /* 다시 열렸을 때: 하던 평가가 있으면 관리자 로그인 확인 후 이어서 열기 */
  (function () {
    var saved = null;
    try { saved = JSON.parse(sessionStorage.getItem(PKEY) || "null"); } catch (e) {}
    if (!saved || !saved.st || Date.now() - saved.at > 2 * 3600e3) { try { sessionStorage.removeItem(PKEY); sessionStorage.removeItem("pod-busy"); } catch (e) {} return; }
    var tries = 0, t = setInterval(function () {
      var a = auth(); tries++;
      if (a.apiMode && a.admin) {
        clearInterval(t); st = saved.st; st.busy = ""; st.err = "";
        st.info = "하던 평가를 이어서 열었어요." + (saved.dropped ? " 아직 읽지 않은 사진은 다시 올려 주세요." : "");
        openUI(); setTimeout(function () { if (st) st.info = ""; }, 8000);
      } else if (tries > 40) { clearInterval(t); try { sessionStorage.removeItem("pod-busy"); } catch (e) {} }
    }, 500);
  })();
  window.PodValAI = { open: openUI };
})();
