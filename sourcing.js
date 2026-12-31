/* 딜소싱 — ① 투자 맵 ② 딜 파이프라인 ③ 1차 스크리닝 ④ 포트폴리오 네트워크 ⑤ 시그널.
   Data lives in the shared db collection "sourcing" (read/write: Editors and the owner only),
   so the public link and the GitHub copy never show it. Nothing about companies is hard-coded here. */
(function () {
  var AREAS = [
    { id: "infra", name: "디지털자산 인프라", subs: [["exchange", "거래소"], ["custody", "커스터디·지갑"], ["tokenize", "토큰화 플랫폼"], ["chain", "네트워크·보안"]] },
    { id: "product", name: "디지털상품", subs: [["sto", "토큰증권·조각투자"], ["sec", "증권상품 (디지털 펀드·MMF)"], ["rwa", "RWA (실물자산 토큰)"], ["stable", "스테이블코인"]] },
    { id: "bank", name: "디지털 뱅킹·결제", subs: [["neobank", "인터넷은행"], ["lending", "대출"], ["xborder", "해외송금·크로스보더 결제"], ["b2b", "B2B 결제·정산"]] },
    { id: "ai", name: "금융 AI", subs: [["research", "AI 리서치·투자분석"], ["wealth", "AI 자산관리·자문"], ["risk", "AI 리스크·컴플라이언스"], ["sec_ai", "AI 보안·인증"]] },
    { id: "etc", name: "기타", subs: [["content", "콘텐츠"], ["other", "기타"]] }
  ];
  /* 기본 명칭 보관 → 팀이 고친 명칭(sourcing/cfg-areas)을 덮어씀 */
  AREAS.forEach(function (a) { a.base = a.name; a.subs.forEach(function (s) { s[2] = s[1]; }); });
  var SUB = {}, NM_ID = "cfg-areas", nmEdit = false;
  /* 분야 명칭 편집은 상단 '편집' 버튼을 따라감 (편집 중이면 칸이 열리고, 고친 칸은 바로 저장) */
  function syncNmEdit() {
    var on = document.body.classList.contains("editing") || document.body.classList.contains("so-editing");
    if (on !== nmEdit) { nmEdit = on; if (typeof render === "function") render(); }
  }
  new MutationObserver(syncNmEdit).observe(document.body, { attributes: true, attributeFilter: ["class"] });
  (function () { var te = document.getElementById("toggle-edit"); if (te) new MutationObserver(function () { if (box && state === "ok") render(); }).observe(te, { attributes: true, attributeFilter: ["hidden", "aria-pressed"] }); })();
  function saveNames() {
    var nmMap = {};
    box.querySelectorAll("[data-nm]").forEach(function (inp) {
      var id = inp.getAttribute("data-nm"), v = inp.value.trim(), def = (AREAS.filter(function (a) { return a.id === id; })[0] || {}).base;
      if (!def) AREAS.forEach(function (a) { a.subs.forEach(function (x) { if (x[0] === id) def = x[2]; }); });
      if (v && v !== def) nmMap[id] = v.slice(0, 40);
    });
    write(NM_ID, { kind: "cfg", names: nmMap }); flash("명칭을 저장했습니다");
  }
  function applyNames(map) {
    map = map || {}; SUB = {};
    AREAS.forEach(function (a) { a.name = map[a.id] || a.base; a.subs.forEach(function (s) { s[1] = map[s[0]] || s[2]; SUB[s[0]] = { name: s[1], area: a.name }; }); });
  }
  applyNames();
  var STATUS = [["interest", "관심"], ["contact", "접촉"], ["nda", "NDA"], ["first", "초도 보고"], ["review", "심사"], ["hold", "보류"], ["drop", "드롭"]];
  var STN = {}; STATUS.forEach(function (s) { STN[s[0]] = s[1]; });
  var COUNTRIES = ["한국", "미국", "일본", "싱가포르", "UAE", "태국", "기타"];
  var FIELDS = [
    ["name", "회사명", "text"], ["country", "국가", "country"], ["area", "분야", "area"]
  ];

  var pending = false;
  document.addEventListener("focusout", function () { if (pending) setTimeout(function () { var a = document.activeElement; if (!(a && box && box.contains(a) && a.tagName !== "BUTTON")) { pending = false; render(); } }, 0); });
  /* ---------- 포트폴리오 소식 (중요 5점·참고 4점만, 관리자·일반 모두) ---------- */
  var news = [], newsOk = false, newsErr = "", newsRun0 = null, newsAt = 0, newsAll = false, nSeen = {};
  try { nSeen = JSON.parse(localStorage.getItem("pod-news-seen") || "{}") || {}; } catch (e) { nSeen = {}; }
  function newsSeenSave() { try { var cut = Date.now() - 40 * 86400e3, o = {}; Object.keys(nSeen).forEach(function (k) { if (nSeen[k] > cut) o[k] = nSeen[k]; }); nSeen = o; localStorage.setItem("pod-news-seen", JSON.stringify(o)); } catch (e) {} }
  function newsOf(id) { return news.filter(function (n) { return n.co === id; }); }
  function newsUnseen(id) { var m = 0; newsOf(id).forEach(function (n) { if (!nSeen[n.id] && n.score > m) m = n.score; }); return m; }
  function nwLabel(sc) { return sc >= 5 ? "중요" : "참고"; }
  function nwWhen(iso) {
    var t = Date.parse(iso); if (!t) return "";
    var kd = function (x) { return new Date(x + 9 * 3600e3).toISOString().slice(0, 10); }, today = kd(Date.now()), d = kd(t);
    if (d === today) return "오늘 " + new Date(t + 9 * 3600e3).toISOString().slice(11, 16);
    var days = Math.round((Date.parse(today) - Date.parse(d)) / 86400e3);
    return days === 1 ? "어제" : days < 7 ? days + "일 전" : (+d.slice(5, 7)) + "월 " + (+d.slice(8, 10)) + "일";
  }
  function newsHead() { return { "X-Team-Key": apiKey, "X-Admin-Key": adminKey, "Content-Type": "application/json" }; }
  function loadNews(force) {
    if (!apiMode || !roleReady()) return;
    if (!force && Date.now() - newsAt < 2 * 60e3) return;
    newsAt = Date.now();
    fetch(API + "/news", { headers: newsHead() }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (j) {
      news = j.items || []; newsOk = true; newsErr = ""; newsRun0 = j.lastRun || null; render(); if (document.querySelector("[data-pfv]")) pfvRender(); pushOpenPending();
    }).catch(function (e) { newsOk = false; newsErr = String(e && e.message || e); render(); });
  }
  function newsCardHtml() {
    if (!newsOk) {
      if (!apiMode) return '<section class="nws" aria-label="주요 소식"><div class="nws-h"><h4>주요 소식</h4></div><p class="nws-empty">포트폴리오 소식은 Cloudflare 서버와 연결된 팀 사이트(GitHub 웹·홈 화면 앱)에서만 보입니다. 이 claude.ai 화면은 서버와 연결되지 않습니다.</p></section>';
      if (!newsErr) return "";
      return isAdmin ? '<section class="nws" aria-label="주요 소식"><div class="nws-h"><h4>주요 소식</h4></div><p class="nws-empty"><b style="color:#b42318">소식 서버에 연결하지 못했습니다 (' + esc(newsErr) + ').</b> Cloudflare에 새 worker.js를 붙여넣고 배포했는지 확인해 주세요. 배포 후 이 화면을 새로고침하면 됩니다.</p></section>' : "";
    }
    var wk = Date.now() - 7 * 86400e3, items = news.filter(function (n) { return Date.parse(n.at) >= wk; });
    var shown = newsAll ? items : items.slice(0, 3);
    return '<section class="nws" aria-label="주요 소식"><div class="nws-h"><h4>주요 소식</h4><span class="m">최근 7일</span><span class="sp"></span>' +
      (items.length > 3 ? '<button class="nws-more" data-nws-all aria-expanded="' + newsAll + '">' + (newsAll ? "접기" : "더보기 (" + (items.length - 3) + "건)") + "</button>" : "") +
      (isAdmin && apiMode ? '<button class="nws-rf ' + (pushOn() ? "on" : "off") + '" data-push-open aria-label="소식 알림 설정" title="소식 알림 설정"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/></svg>' + (pushOn() ? '<i class="bd"></i>' : "") + "</button>" : "") +
      (isAdmin ? '<button class="nws-rf" data-nws-run aria-label="지금 뉴스 새로 수집" title="지금 뉴스 새로 수집"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/></svg></button>' : "") +
"</div>" +
      (pushAskShow() ? '<div class="nws-ask"><span>중요 소식이 생기면 이 휴대폰으로 알림을 받으시겠어요?</span><button class="so-mini pri" data-push-on="both">알림 켜기</button><button class="so-mini" data-push-later>나중에</button></div>' : "") +
      (!newsRun0 && !news.length ? '<p class="nws-empty">아직 뉴스를 한 번도 수집하지 않았습니다. ' + (isAdmin ? "오른쪽 위 새로고침(↻) 버튼을 2번 눌러 주세요 (한 번에 9개 회사씩 확인합니다)." : "관리자가 수집을 시작하면 보입니다.") + "</p>" : "") +
      (shown.length ? shown.map(function (n) {
        return '<button class="nws-r' + (nSeen[n.id] ? "" : " unseen") + '" data-nws-open="' + esc(n.co) + '" data-nws-id="' + esc(n.id) + '"><span class="nwb s' + n.score + '">' + nwLabel(n.score) + "</span><b>" + esc((rows[n.co] || {}).name || n.coName) + '</b><span class="nws-t">' + esc(n.title) + '</span><span class="nws-d">' + esc(nwWhen(n.at)) + "</span></button>";
      }).join("") : (newsRun0 || news.length ? '<p class="nws-empty">최근 7일간 중요·참고 소식이 없습니다.</p>' : "")) +
"</section>";
  }
  /* ---------- 휴대폰 알림 (2단계, 관리자 기기만) ---------- */
  var pushSt = {}; try { pushSt = JSON.parse(localStorage.getItem("pod-push") || "{}") || {}; } catch (e) { pushSt = {}; }
  function pushSave() { try { localStorage.setItem("pod-push", JSON.stringify(pushSt)); } catch (e) {} }
  function pushOk() { return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window; }
  function pushIOS() { return /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1); }
  function pushOn() { return !!(pushSt.ep && pushSt.mode && pushSt.mode !== "off" && pushOk() && Notification.permission === "granted"); }
  function pushAskShow() { return apiMode && isAdmin && pushOk() && Notification.permission === "default" && !pushOn() && !pushSt.later; }
  function b64ToBytes(s) { s = s.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; var r = atob(s), o = new Uint8Array(r.length); for (var i = 0; i < r.length; i++) o[i] = r.charCodeAt(i); return o; }
  function pushApi(path, body) {
    return fetch(API + path, { method: body ? "POST" : "GET", headers: newsHead(), body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.error || ("오류 " + r.status)); return j; }); });
  }
  function pushReg() { return navigator.serviceWorker.register("sw.js").then(function () { return navigator.serviceWorker.ready; }); }
  function pushEnable(mode) {
    if (!pushOk()) { flash(pushIOS() ? "아이폰은 Safari에서 '홈 화면에 추가'로 설치한 딜메이트 앱에서만 알림을 켤 수 있습니다 (iOS 16.4 이상)." : "이 브라우저는 알림을 지원하지 않습니다. 크롬이나 홈 화면 앱에서 열어 주세요."); return Promise.resolve(false); }
    return Notification.requestPermission().then(function (perm) {
      if (perm !== "granted") { flash("알림이 차단되어 있습니다. 휴대폰 설정 → 앱(또는 브라우저) → 알림에서 딜메이트 알림을 허용해 주세요."); return false; }
      return Promise.all([pushReg(), pushApi("/push/key")]).then(function (r) {
        var reg = r[0], key = r[1].key;
        return reg.pushManager.getSubscription().then(function (old) {
          if (old && pushSt.key && pushSt.key !== key) return old.unsubscribe().then(function () { return null; });
          return old;
        }).then(function (old) { return old || reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(key) }); })
          .then(function (sub) {
            var js = sub.toJSON();
            return pushApi("/push/subscribe", { sub: js, mode: mode, ua: navigator.userAgent }).then(function () {
              pushSt = { ep: js.endpoint, mode: mode, key: key }; pushSave(); flash(mode === "digest" ? "알림을 켰습니다 · 모든 소식을 아침 8:00 요약으로 받습니다" : "알림을 켰습니다 · 낮에는 바로, 밤사이 소식은 아침 8:00에 받습니다"); return true;
            });
          });
      });
    }).catch(function (e) { flash("알림을 켜지 못했습니다: " + e.message); return false; });
  }
  function pushDisable(quiet) {
    var ep = pushSt.ep; pushSt = { mode: "off", later: true }; pushSave();
    var p1 = ep ? pushApi("/push/unsubscribe", { endpoint: ep }).catch(function () {}) : Promise.resolve();
    var p2 = pushOk() ? navigator.serviceWorker.getRegistration().then(function (reg) { return reg && reg.pushManager.getSubscription(); }).then(function (s) { return s && s.unsubscribe(); }).catch(function () {}) : Promise.resolve();
    return Promise.all([p1, p2]).then(function () { if (!quiet) flash("이 기기의 알림을 껐습니다"); });
  }
  function pushSheet() {
    var old = document.querySelector("[data-push-sheet]"); if (old) old.remove();
    var back = document.createElement("div"); back.className = "so-back"; back.setAttribute("data-push-sheet", "1");
    var cur = pushOn() ? pushSt.mode : "off", perm = pushOk() ? Notification.permission : "unsupported";
    var st = !pushOk() ? (pushIOS() ? "이 화면에서는 알림을 켤 수 없습니다. 아이폰은 Safari에서 공유 → '홈 화면에 추가'로 설치한 딜메이트 앱에서 켜 주세요 (iOS 16.4 이상)." : "이 브라우저는 알림을 지원하지 않습니다. 크롬 또는 홈 화면 앱에서 열어 주세요.")
      : perm === "denied" ? "알림이 차단되어 있습니다. 휴대폰 설정 → 앱(또는 브라우저) → 알림에서 허용한 뒤 다시 켜 주세요."
      : pushOn() ? "<b>이 기기에서 알림을 받고 있습니다.</b>" : "이 기기는 알림이 꺼져 있습니다.";
    var opt = function (v, t) { return '<button type="button" role="radio" aria-checked="' + (cur === v) + '" data-push-mode="' + v + '">' + t + "</button>"; };
    back.innerHTML = '<div class="so-form" role="dialog" aria-modal="true" aria-label="소식 알림 설정"><div class="pfv-h"><h3>소식 알림 설정</h3><span class="sp"></span><button class="so-x2" data-push-close aria-label="닫기">×</button></div>' +
      '<p class="pu-st">' + st + '</p><div class="pu-seg" role="radiogroup" aria-label="알림 방식">' + opt("both", "즉시+요약") + opt("digest", "아침 요약만") + opt("off", "끄기") + "</div>" +
      '<ul class="pu-rules"><li>중요(5점)·참고(4점): 아침 8시~밤 10시에는 바로 알림</li><li>밤 10시~아침 8시에 나온 소식은 아침 8:00에 한 번 모아서 알림</li><li>같은 회사라도 새로운 소식이면 각각 알림 (같은 사건을 다룬 여러 기사는 한 번만), 하루 최대 10번</li><li>늦게 찾은 기사는 중요(5점)만 이틀 안이면 \"(어제 기사)\"로 알림</li><li>관리자로 로그인한 기기만 받습니다 (로그아웃하면 꺼짐)</li></ul>' +
      '<div class="pu-diag" data-push-diag><b>알림 상태 점검</b><p class="m">확인 중…</p></div>' +
      '<div class="acts"><span></span><span>' + (pushOn() ? '<button class="so-btn ghost" data-push-test>테스트 알림 보내기</button>' : "") + '<button class="so-btn" data-push-close>닫기</button></span></div></div>';
    document.body.appendChild(back);
    pushDiag(back);
    back.addEventListener("click", function (e) {
      var t;
      if (e.target === back || e.target.closest("[data-push-close]")) { back.remove(); return; }
      if ((t = e.target.closest("[data-push-mode]"))) {
        var m = t.getAttribute("data-push-mode"); if (m === cur) return;
        back.querySelectorAll("[data-push-mode]").forEach(function (b) { b.disabled = true; });
        (m === "off" ? pushDisable() : pushEnable(m)).then(function () { render(); if (document.body.contains(back)) pushSheet(); });
        return;
      }
      if ((t = e.target.closest("[data-push-test]"))) {
        t.disabled = true; pushApi("/push/test", { endpoint: pushSt.ep }).then(function () { flash("테스트 알림을 보냈습니다. 몇 초 안에 도착합니다."); t.disabled = false; })
          .catch(function (er) { flash(er.message); t.disabled = false; if (/만료/.test(er.message)) { pushSt = {}; pushSave(); render(); } });
      }
    });
    back.addEventListener("keydown", function (e) { if (e.key === "Escape") back.remove(); });
  }
  function ago(iso) { var t = Date.parse(iso); if (!t) return ""; var m = Math.round((Date.now() - t) / 60000); return m < 1 ? "방금" : m < 60 ? m + "분 전" : m < 1440 ? Math.round(m / 60) + "시간 전" : Math.round(m / 1440) + "일 전"; }
  function pushDiag(back) {
    var box = back.querySelector("[data-push-diag]"); if (!box) return;
    var perm = pushOk() ? Notification.permission : "unsupported";
    fetch(API + "/push/status?ep=" + encodeURIComponent(pushSt.ep || ""), { headers: newsHead() }).then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || r.status); return j; }); }).then(function (j) {
      var L = [], bad = function (t) { return '<li class="bad">' + t + "</li>"; }, good = function (t) { return '<li class="good">' + t + "</li>"; };
      L.push(perm === "granted" ? good("이 휴대폰: 알림 허용됨") : perm === "denied" ? bad("이 휴대폰: 알림이 차단됨 → 휴대폰 설정에서 딜메이트 알림 허용") : perm === "default" ? bad("이 휴대폰: 아직 알림을 켜지 않음 → 위에서 '즉시+요약' 선택") : bad("이 화면은 알림을 지원하지 않음 (아이폰은 홈 화면 앱에서)"));
      L.push(j.registered ? good("서버 등록: 됨 (" + (j.mode === "digest" ? "아침 요약만" : "즉시+요약") + ")") : bad("서버 등록: 안 됨 → 위에서 알림 방식을 다시 선택해 주세요"));
      L.push((j.lastCron && Date.now() - Date.parse(j.lastCron) < 45 * 60e3) ? good("15분 자동 수집: 정상 (마지막 " + ago(j.lastCron) + ")") : bad("15분 자동 수집: " + (j.lastCron ? ago(j.lastCron) + " 이후 멈춤" : "기록 없음") + " → Cloudflare Cron 트리거 확인 (아침 요약은 이게 있어야 갑니다)"));
      L.push('<li>등록된 관리자 기기 ' + j.devices + "대 · 마지막 아침 요약 " + (j.digestDay || "아직 없음") + " · 대기 중인 소식 " + j.queue + "건</li>");
      /* 같은 알림을 여러 기기에 보낸 기록은 한 줄로 묶음 */
      var grp = [];
      (j.log || []).forEach(function (x) {
        var k = [x.kind, x.title, x.body, x.ok, x.status].join("|"), g = grp[grp.length - 1];
        if (g && g.k === k && Math.abs(Date.parse(g.x.at) - Date.parse(x.at)) < 5 * 60e3) g.n++; else grp.push({ k: k, x: x, n: 1 });
      });
      var log = grp.map(function (g) { var x = g.x; return "<li" + (x.ok ? "" : ' class="bad"') + ">" + esc(ago(x.at)) + " · " + esc(x.kind) + " · " + esc(x.title) + (x.kind === "즉시" && x.body ? " — " + esc(x.body) : "") + (x.ok ? "" : " (실패 " + esc(x.status) + ")") + "</li>"; }).join("");
      box.innerHTML = "<b>알림 상태 점검</b><ul>" + L.join("") + "</ul>" + (log ? '<b class="sub">최근 보낸 알림</b><ul>' + log + "</ul>" : '<p class="m">아직 보낸 알림이 없습니다. 중요·참고 소식은 기사가 나온 지 하루 안에·아침 8시~밤 10시에 바로 가고, 밤사이 나온 소식은 아침 8시에 모아서 갑니다.</p>');
    }).catch(function (er) { box.innerHTML = '<b>알림 상태 점검</b><p class="m">서버에서 상태를 받지 못했습니다 (' + esc(er.message) + "). Cloudflare에 최신 worker.js가 배포됐는지 확인해 주세요.</p>"; });
  }
  /* 알림을 누르면 해당 기업 팝업의 '소식' 탭 열기 */
  var pushOpenCo = null;
  try { pushOpenCo = new URLSearchParams(location.search).get("news"); } catch (e) {}
  function pushOpenPending() {
    if (!pushOpenCo || state !== "ok") return;
    var co = pushOpenCo; pushOpenCo = null;
    try { var u = new URL(location.href); u.searchParams.delete("news"); history.replaceState(history.state, "", u.pathname + u.search + u.hash); } catch (e) {}
    if (rows[co] && rows[co].kind === "pf") { if (tab !== "map") switchTab("map"); setTimeout(function () { pfView(co, "news"); }, 50); }
  }
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.addEventListener("message", function (e) {
      var d = e.data || {}; if (d.type !== "open-news") return;
      try { pushOpenCo = new URL(d.url).searchParams.get("news"); } catch (x) { pushOpenCo = null; }
      loadNews(true); pushOpenPending();
    });
  }
  function newsTabHtml(id) {
    var list = newsOf(id);
    if (!newsOk) return '<p class="m">' + (!apiMode ? "소식은 Cloudflare 서버와 연결된 팀 사이트(GitHub 웹·홈 화면 앱)에서만 보입니다." : "소식 서버에 연결하지 못했습니다. Cloudflare에 새 worker.js를 배포했는지 확인해 주세요.") + "</p>";
    if (!list.length) return '<p class="m">최근 30일간 중요·참고 소식이 없습니다. 1·2등급 언론사 기사 중 중요도 4~5점만 보여 드립니다.</p>';
    return list.map(function (n) {
      var oth = n.others || [];
      return '<article class="nwi s' + n.score + '"><div class="nwi-top"><span class="nwb s' + n.score + '">' + nwLabel(n.score) + " · " + n.score + "점</span>" + (n.cat ? "<span>" + esc(n.cat) + "</span>" : "") + '<span class="sp"></span>' + (nSeen[n.id] ? "" : '<span class="nwi-new">NEW</span>') + "</div>" +
        "<h5>" + esc(n.title) + "</h5>" + (n.summary ? "<p><b>AI 요약</b> " + esc(n.summary) + "</p>" : "") +
        (n.impact ? '<p class="nwi-imp t-' + esc(n.tone || "flat") + '"><b>' + ({ up: "▲ 우리에게", down: "▼ 우리에게" }[n.tone] || "● 우리에게") + "</b> " + esc(n.impact) + "</p>" : "") +
        '<div class="nwi-ft"><span>' + esc(n.source || "") + " · " + esc(nwWhen(n.at)) + (oth.length ? " · 외 " + oth.length + "곳 보도" : "") + '</span><span class="sp"></span>' + link(n.url, "원문 보기 ↗") + "</div>" +
        (oth.length ? '<ul class="nwi-oth">' + oth.map(function (o) { return "<li>" + link(o.url, o.source || "기사") + "</li>"; }).join("") + "</ul>" : "") +
        (isAdmin ? '<div class="nwi-adm"><div class="nwa-l"><span class="so-sc go">관리자</span><span>점수가 맞지 않으면</span></div><div class="nwa-b"><button type="button" class="so-mini nwa" data-nws-adj="' + esc(n.id) + '" data-d="-1">' + (n.score >= 5 ? "참고(4점)로 낮춤" : "목록에서 빼기(3점)") + "</button>" + (n.score >= 5 ? '<span class="nwa-max">이미 최고 점수</span>' : '<button type="button" class="so-mini nwa" data-nws-adj="' + esc(n.id) + '" data-d="1">중요(5점)로 높임</button>') + '<button type="button" class="so-mini nwa" data-nws-adj="' + esc(n.id) + '" data-d="drop">오래된 기사로 빼기</button>' + "</div></div>" : "") + "</article>";
    }).join("");
  }
  function newsMarkSeen(id) {
    var ch = false; newsOf(id).forEach(function (n) { if (!nSeen[n.id]) { nSeen[n.id] = Date.now(); ch = true; } });
    if (ch) { newsSeenSave(); setTimeout(render, 0); }
  }
  var box, db = null, rows = {}, state = "init", apiMode = false, filter = { country: "", q: "" }, mapOpen = true;

  function esc(s) { return String(s == null ? "" : s).replace(/<\/?cite\b[^>]*>/gi, "").replace(/&lt;\/?cite\b.*?&gt;/gi, "").replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function list(kind) { return Object.keys(rows).map(function (id) { var r = rows[id]; r._id = id; return r; }).filter(function (r) { return r.kind === kind; }); }

  var css = [
    ".so-note{background:var(--sheet);border:1px dashed var(--line);border-radius:10px;padding:16px 18px;color:var(--muted);font-size:var(--fs-md);line-height:1.6}",
    ".so-tabs{display:flex;gap:6px;margin:0 0 14px;flex-wrap:wrap}.so-tabs button{font:inherit;font-size:var(--fs-md);border:1px solid var(--line);background:var(--sheet);color:var(--muted);border-radius:99px;padding:6px 14px;cursor:pointer}.so-tabs button.on{color:var(--accent);border-color:var(--accent);background:var(--accent-soft);font-weight:600}",
    ".so-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 12px}.so-bar input,.so-bar select{font:inherit;font-size:var(--fs-md);border:1px solid var(--line);border-radius:8px;padding:6px 10px;background:var(--sheet);color:var(--ink)}.so-bar .sp{flex:1}",
    ".so-btn{font:inherit;font-size:var(--fs-sm);font-weight:600;border:1px solid var(--accent);color:var(--accent);background:var(--accent-soft);border-radius:8px;padding:6px 12px;cursor:pointer}.so-btn.off{opacity:.45;cursor:not-allowed}.so-btn.solid{background:var(--accent);color:#fff;border-color:var(--accent)}.so-btn.solid:hover{filter:brightness(.95)}.so-btn.ghost{border-color:var(--line);color:var(--ink);background:var(--sheet);font-weight:500}",
    ".so-legend{display:flex;flex-wrap:wrap;gap:12px;font-size:var(--fs-sm);color:var(--muted);margin:0 0 10px}.so-legend i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:4px;vertical-align:-1px}",
    ".so-map{display:grid;gap:10px}.so-row{display:grid;grid-template-columns:150px minmax(0,1fr);gap:10px;align-items:stretch}.so-rh{background:var(--accent-soft);border-radius:10px;padding:12px;font-weight:700;font-size:var(--fs-md);display:flex;flex-direction:column;gap:4px}.so-rh small{font-weight:500;color:var(--muted);font-size:var(--fs-xs)}",
    ".so-cells{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:8px}.so-cell{background:var(--sheet);border:1px solid var(--line);border-radius:10px;padding:10px;min-height:74px}.so-cell.gap{border:1.5px dashed #c2410c;background:color-mix(in srgb,#c2410c 5%,var(--sheet))}",
    ".pfv{max-width:780px;position:relative}.pfv .pfv-h{padding-right:40px}.pfv .so-x2[data-pfv-close]{position:absolute;top:10px;right:10px;width:36px;height:36px;border-radius:9px;background:var(--paper);display:flex;align-items:center;justify-content:center;line-height:1}" +
    ".so-rh{border-left:4px solid var(--ar-c,var(--accent));background:var(--ar-bg,var(--accent-soft))!important}" +
    ".ar-infra{--ar-c:#b04a08;--ar-bg:#fdf0e6}.ar-product{--ar-c:#9a6206;--ar-bg:#fcf5e3}.ar-bank{--ar-c:#5a7536;--ar-bg:#f1f4ea}.ar-ai{--ar-c:#3a6888;--ar-bg:#ebf2f7}.ar-etc{--ar-c:#736a62;--ar-bg:#f4f2ef}" +
    ".pfv-inv th{text-align:center!important;vertical-align:middle!important}" +
    ".pfv-acct-b{font:inherit;font-size:inherit;border:0;background:none;padding:0;cursor:pointer;color:var(--ink);text-align:left;display:inline-flex;flex-direction:column;gap:2px}.pfv-acct-b:hover{color:var(--accent)}.pfv-acct-t{font-size:var(--fs-xs);color:var(--accent);border-bottom:1px dashed var(--accent);align-self:flex-start;line-height:1.3}.pfv-acct-b.on .pfv-acct-t{font-weight:700}" +
    ".pfv-acct-row td{background:#f6f8fb;font-size:var(--fs-sm);line-height:1.6;color:var(--ink)}.pfv-inv-tip{margin:6px 0 4px}.pfv-inv-notes{margin:6px 0 10px;padding-left:18px;font-size:var(--fs-sm);color:var(--muted);line-height:1.6}" +
    ".pfv-price{display:flex;flex-wrap:wrap;align-items:center;gap:8px;background:#f6f8fb;border:1px solid var(--line);border-radius:10px;padding:10px 12px;margin:0 0 12px;font-size:var(--fs-sm)}.pfv-price span{display:flex;flex-wrap:wrap;gap:6px;margin-left:auto}.pfv-price a{text-decoration:none}" +
    "@media (max-width:760px){.pft{display:none!important}}" +
    ".pfv-inv{overflow-x:auto;-webkit-overflow-scrolling:touch;max-width:100%}" +
    "@media (max-width:760px){.so-bar .sp{display:none}.so-bar [data-so-new=pf]{order:1}.so-bar [data-so-new=deal]{order:2}.so-bar [data-xl-save]{order:3}.so-bar [data-nm-reset]{order:4}.so-back{padding:12px 8px}.so-form.pfv{padding:16px 14px}.pfv-inv th,.pfv-inv td{padding:5px 6px;font-size:var(--fs-xs)}.pfv-inv th{white-space:normal!important}.pfv-inv table{min-width:0}.so-cells{grid-template-columns:repeat(2,minmax(0,1fr))!important}.so-cell{min-width:0;padding:8px}.xl-load{display:none!important}.pfv-tabs{gap:14px;overflow-x:auto}}" +
    ".pfv-meta{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:8px 0 12px}.pfv-meta>*{display:inline-flex!important;align-items:center;box-sizing:border-box;height:30px!important;min-height:0!important;padding:0 12px!important;margin:0!important;font-size:13px!important;line-height:1!important;border-radius:999px!important;vertical-align:middle}.pfv-meta .so-mini{font-weight:600}.pfv-h{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.pfv-h h3{margin:0!important}.pfv-h .sp,.pfv-sec .sp{flex:1}.so-x2{border:0;background:none;font-size:22px;line-height:1;cursor:pointer;color:var(--muted);padding:0 4px}",
    ".pfv-sum{margin:6px 0 12px;font-size:var(--fs-md);color:var(--muted)}.pfv .m{color:var(--muted);font-size:var(--fs-sm)}.so-pen{border:0;background:none;cursor:pointer;color:var(--muted);font-size:var(--fs-md);padding:0 4px;border-radius:5px}.so-pen:hover{background:var(--accent-soft);color:var(--accent)}",
    ".rl{max-width:560px;margin:8px 0 4px}.rl-t{font-weight:700;font-size:var(--fs-lg);margin:0 0 12px;letter-spacing:-.02em}.rl-pick{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:14px}.rl-b{display:flex;flex-direction:column;align-items:flex-start;gap:4px;min-height:92px;padding:16px 18px;border-radius:16px;border:1.5px solid var(--line);background:var(--sheet);color:var(--ink);text-align:left;cursor:pointer;box-shadow:0 1px 2px rgba(16,24,40,.05)}.rl-b b{font-size:20px;letter-spacing:-.02em}.rl-b span{font-size:var(--fs-sm);color:var(--muted)}.rl-b.on{border-color:#111114;box-shadow:0 0 0 3px rgba(17,17,20,.08)}.rl-in{display:flex;flex-direction:column;gap:10px;margin-bottom:10px;max-width:420px}.rl-in .so-btn{width:100%;justify-content:center}.rl-in input{flex:1;min-width:0;width:100%;min-height:48px;padding:0 14px;box-sizing:border-box}.rl-in .so-btn{min-height:48px;padding:0 22px;font-size:var(--fs-base)}.rl-err{color:#b3261e;font-weight:600;margin:4px 0 8px}@media (max-width:760px){.rl{max-width:none}.rl-in{flex-direction:column;gap:10px}.rl-in input,.rl-in .so-btn{width:100%;min-height:52px}.rl-in .so-btn{justify-content:center;font-size:16px}.rl-pick{gap:8px}.rl-b{min-height:84px;padding:14px}}",
    "body.so-viewer .so-bar,body.so-viewer .so-add,body.so-viewer .pft,body.so-viewer .so-legend span:nth-child(2),body.so-viewer .ctl-edit,body.so-viewer [data-nm-reset],body.so-viewer .nw-ct,body.so-viewer .nw-log,body.so-viewer [data-co-del],body.so-viewer [data-co-deal],body.so-viewer [data-nw-del]{display:none!important}.pfv-pub{margin-top:12px}",
    ".nws{background:var(--sheet,#fff);border:1px solid var(--line);border-radius:16px;padding:14px 16px 6px;margin:0 0 14px;box-shadow:0 1px 2px rgba(16,24,40,.04),0 6px 20px rgba(16,24,40,.05)}.nws-h{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px}.nws-h h4{margin:0;font-size:var(--fs-md);font-weight:700}.nws-h .m{font-size:var(--fs-xs);color:var(--muted)}.nws-h .sp{flex:1}.nws-rf{flex:none;width:36px;height:36px;display:inline-flex;align-items:center;justify-content:center;border:0!important;border-radius:8px;background:transparent!important;box-shadow:none!important;color:var(--ink);cursor:pointer;padding:0}.nws-rf:hover{background:var(--accent-soft)!important}.nws-rf.off{color:var(--muted)}.nws-rf.on{color:var(--ink)}.nws-rf .bd{position:absolute;top:7px;right:8px;width:7px;height:7px;border-radius:50%;background:#ea6a12;box-shadow:0 0 0 2px var(--sheet,#fff)}.nws-rf{position:relative}",
    ".nws-ask{display:flex;align-items:center;gap:8px;flex-wrap:wrap;background:#fff7ef;border:1px solid #f6d2b4;border-radius:12px;padding:10px 12px;margin:6px 0 8px;font-size:var(--fs-sm)}.nws-ask span{flex:1 1 180px}",
    ".pu-seg{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;background:var(--accent-soft,#f4f4f5);border-radius:12px;padding:4px;margin:6px 0 10px}.pu-seg button{font:inherit;font-size:var(--fs-sm);height:40px;border:0;border-radius:9px;background:transparent;color:var(--ink);cursor:pointer}.pu-seg button[aria-checked=true]{background:var(--sheet,#fff);font-weight:700;box-shadow:0 1px 3px rgba(16,24,40,.12)}.pu-st{font-size:var(--fs-sm);margin:4px 0 10px}.pu-st b{font-weight:700}.pu-diag{margin:4px 0 12px;padding:10px 12px;border:1px solid var(--line);border-radius:12px;background:#fafafb;font-size:var(--fs-sm)}.pu-diag ul{margin:6px 0 4px;padding-left:18px;line-height:1.7}.pu-diag li.good{color:#1f7a45}.pu-diag li.bad{color:#b42318}.pu-diag .sub{display:block;margin-top:6px}.pu-diag .m{margin:6px 0 0;color:var(--muted)}.pu-rules{margin:8px 0 12px;padding-left:18px;font-size:var(--fs-sm);color:var(--muted);line-height:1.7}.nws-rf.busy svg{animation:nwspin .9s linear infinite}@keyframes nwspin{to{transform:rotate(360deg)}}@media (prefers-reduced-motion:reduce){.nws-rf.busy svg{animation:none}}.nws-more{font:inherit;font-size:var(--fs-sm);font-weight:600;color:#2f66f6;background:none;border:0;cursor:pointer;padding:6px 0}",
    ".nws-r>*{min-width:0}.nws-r{display:grid;grid-template-columns:auto minmax(90px,150px) minmax(0,1fr) auto;align-items:center;gap:10px;width:100%;text-align:left;font:inherit;font-size:var(--fs-sm);color:var(--ink);background:none;border:0;border-top:1px solid var(--line);padding:10px 2px;cursor:pointer}.nws-r:first-of-type{border-top:0}.nws-r:hover .nws-t{text-decoration:underline}.nws-r b{font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.nws-t{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.nws-d{font-size:var(--fs-xs);color:var(--muted);white-space:nowrap}.nws-r.unseen .nws-t{font-weight:600}.nws-r.unseen .nws-d::before{content:'';display:inline-block;width:7px;height:7px;border-radius:50%;background:#d92d20;margin-right:6px;vertical-align:1px}.nws-empty{font-size:var(--fs-sm);color:var(--muted);padding:8px 0 10px;margin:0}",
    ".nwb{display:inline-block;font-size:var(--fs-xs);font-weight:700;border-radius:999px;padding:1px 9px;white-space:nowrap;border:1px solid}.nwb.s5{color:#b42318;background:#fdecea;border-color:#f7c6c0}.nwb.s4{color:#c2540c;background:#fff3e8;border-color:#f6d2b4}",
    ".so-chip.pf.has-nw{position:relative;overflow:visible}.so-chip.has-nw .nm{display:block;overflow:hidden;text-overflow:ellipsis}.nw-dot{position:absolute;top:-4px;right:-4px;width:10px;height:10px;border-radius:50%;box-shadow:0 0 0 2px #fff}.nw-dot.s5{background:#d92d20}.nw-dot.s4{background:#f08a2c}.pfv-tabs .nw-tdot{display:inline-block;width:7px;height:7px;border-radius:50%;background:#d92d20;margin-left:5px;vertical-align:2px}",
    ".nwi{border:1px solid var(--line);border-radius:14px;padding:13px 14px;margin-bottom:10px}.nwi.s5{border-color:#f7c6c0;background:#fffafa}.nwi-top{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:var(--fs-xs);color:var(--muted)}.nwi-top .sp{flex:1}.nwi-new{font-weight:700;color:#d92d20}.nwi h5{margin:8px 0 6px;font-size:var(--fs-md);font-weight:700;line-height:1.45}.nwi p{margin:0;font-size:var(--fs-sm);line-height:1.6;color:var(--ink)}.nwi p b{font-weight:600}.nwi-ft{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:10px;font-size:var(--fs-xs);color:var(--muted)}.nwi-ft .sp{flex:1}.nwi-ft a{font-weight:600}.nwi-oth{margin:8px 0 0;padding:0;list-style:none;font-size:var(--fs-xs)}.nwi-oth li{margin-top:3px}.nwi .nwi-imp{margin-top:8px;padding:8px 11px;border-radius:10px;border:1px solid var(--line);background:#fafafb}.nwi .nwi-imp b{margin-right:4px;font-weight:700}.nwi-imp.t-up{background:#effaf3;border-color:#cdebd8}.nwi-imp.t-up b{color:#1f7a45}.nwi-imp.t-down{background:#fff4f2;border-color:#f7d4cf}.nwi-imp.t-down b{color:#b42318}.nwi-imp.t-flat b{color:var(--muted)}.nwi-adm{display:flex;flex-direction:column;align-items:flex-start;gap:8px;margin-top:12px;padding-top:10px;border-top:1px solid var(--line);font-size:var(--fs-xs);color:var(--muted)}.nwa-l,.nwa-b{display:flex;gap:6px;align-items:center;flex-wrap:wrap}.nwi-adm .nwa{min-height:36px;padding:0 12px;touch-action:manipulation;cursor:pointer}.nwi-adm .nwa[disabled]{opacity:.55}.nwa-max{font-size:var(--fs-xs);color:var(--muted);padding:0 4px}",
    "@media (max-width:760px){.nws{padding:12px 12px 4px}.nws-r{grid-template-columns:auto minmax(0,1fr);grid-template-areas:'b c' 'b t' 'b d';row-gap:2px;align-items:start}.nws-r .nwb{grid-area:b;margin-top:2px}.nws-r b{grid-area:c}.nws-r .nws-t{grid-area:t;white-space:normal}.nws-r .nws-d{grid-area:d}}",
    "body.so-viewer .nwi-adm,body.so-viewer [data-nws-run]{display:none!important}",
    ".pfv-ed{display:flex;gap:6px;margin:6px 0 12px}.pfv-ed input{flex:1}.pfv-tabs{display:flex;gap:18px;border-bottom:1px solid var(--line);margin-bottom:14px}.pfv-tabs button{font:inherit;font-size:var(--fs-md);border:0;background:none;padding:6px 0;cursor:pointer;color:var(--muted);border-bottom:2px solid transparent;margin-bottom:-1px}.pfv-tabs button.on{color:var(--ink);font-weight:600;border-bottom-color:var(--accent)}",
    ".pc-wrap{margin:4px 0 12px}.pc-h{display:block;font-weight:700;font-size:var(--fs-md);margin-bottom:6px}.pc-tb th,.pc-tb td{background:none!important;border:0!important}.pc-tb{width:100%;border-collapse:collapse;margin-bottom:6px}.pc-tb th{font-size:var(--fs-xs);font-weight:600;text-align:left;padding:2px 4px;color:var(--muted,#667085)}.pc-tb td{padding:2px 3px}.pc-tb td:last-child{width:26px}.pc-tb input{width:100%;box-sizing:border-box;font-size:var(--fs-sm);padding:6px 7px;margin:0}.pc-tb th:nth-child(1){width:18%}.pc-tb th:nth-child(2){width:18%}.pc-tb th:nth-child(3){width:24%}" +
    ".pfv-inv{margin-bottom:14px}.pfv-inv table{width:100%;border-collapse:collapse;font-size:var(--fs-sm)}.pfv-inv th,.pfv-inv td{padding:6px 8px;border-top:1px solid var(--line);text-align:left}.pfv-inv th{background:var(--accent-soft);font-weight:600;border-top:0}.pfv-inv .num{text-align:right;white-space:nowrap}.pfv-inv .m{margin:6px 0 0}.pfv-note{margin:0 0 14px}",
    ".pfv-sec{border:1px solid var(--line);border-radius:9px;padding:10px 12px;margin-bottom:10px}.pfv-sec .t{display:flex;align-items:center;gap:2px}.pfv-sec ul{margin:6px 0 0;padding-left:18px;font-size:var(--fs-md);line-height:1.65}.pfv-sec.ed{display:grid;gap:8px}.pfv-sec.ed .acts{margin:0}",
    ".pfv-notes li .x{white-space:pre-wrap;line-height:1.6}.pfv-notes li{align-items:flex-start!important}.pfv-notes li.ed{flex-wrap:wrap}.pfv-notes li.ed textarea{flex:1 1 100%;font:inherit;font-size:var(--fs-md);border:1px solid var(--line);border-radius:8px;padding:6px 8px}.pfv-add textarea{font:inherit;font-size:var(--fs-md);border:1px solid var(--line);border-radius:8px;padding:6px 8px;resize:vertical}",
    ".co-facts.nw-pf{grid-template-columns:minmax(0,3fr) minmax(0,2fr)}.co-facts.nw-pf dd{overflow-wrap:anywhere}@media (max-width:760px){.co-facts.nw-pf{grid-template-columns:1fr}}.pfn-lk{font-size:var(--fs-xs);opacity:.7;padding:0 2px}.pfv-notes li .dt{display:contents}",
    "@media (max-width:760px){.pfv-notes li .dt{display:flex;flex-direction:column;align-items:flex-start;gap:3px;flex:none}.pfv-notes li .d{min-width:0}}",
    ".pfv-add{margin-bottom:10px}.pfv-notes{list-style:none;margin:0;padding:0;font-size:var(--fs-md)}.pfv-notes li{display:flex;gap:8px;align-items:center;padding:7px 0;border-top:1px solid var(--line)}.pfv-notes li .d{color:var(--muted);min-width:86px;white-space:nowrap}.pfv-notes li .x{flex:1}.pfv-notes li.ed input[data-pfn-etext]{flex:1}",
    ".pft{margin-top:22px;background:var(--sheet);border:1px solid var(--line);border-radius:10px;padding:14px 16px}.pft-h{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px}.pft-h h4{margin:0;font-size:var(--fs-base)}.pft-h .sp{flex:1}",
    ".pft-t{width:100%;border-collapse:collapse;font-size:var(--fs-sm)}.pft-t th,.pft-t td{border-top:1px solid var(--line);padding:7px 8px;text-align:left;vertical-align:top}.pft-t th{background:var(--accent-soft);font-weight:600;white-space:nowrap;border-top:0}.pft-t td.num{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}.pft-t th.num{text-align:right}",
    ".pft-n{margin:10px 0 0;padding-left:18px;font-size:var(--fs-xs);color:var(--muted);line-height:1.6}",
    ".pft-t a.pft-px{color:var(--accent);font-weight:700;text-decoration:underline;text-underline-offset:3px}.pft-tag{display:inline-block;margin-left:6px;padding:1px 7px;border-radius:999px;font-size:var(--fs-xs);font-weight:700;white-space:nowrap;background:var(--accent-soft);color:var(--accent);text-decoration:none;vertical-align:1px}.pft-sort{all:unset;cursor:pointer;font-weight:600;white-space:nowrap;border-radius:4px;padding:2px 4px;margin:-2px -4px}.pft-sort span{color:var(--muted);font-size:var(--fs-xs)}.pft-sort.on,.pft-sort.on span{color:var(--accent)}.pft-sort:hover{background:var(--sheet)}.pft-sort:focus-visible{outline:2px solid var(--accent)}.pft-tag.g{background:transparent;border:1px solid var(--line);color:var(--muted);font-weight:500}",
    ".so-nm{font:inherit;font-size:var(--fs-sm);font-weight:600;width:100%;min-width:0;border:1px solid var(--accent);border-radius:6px;padding:3px 6px;background:var(--sheet);color:var(--ink)}.so-rh .so-nm{font-size:var(--fs-sm);margin-bottom:4px}",
    ".so-cell h5{margin:0 0 6px;font-size:var(--fs-sm);display:flex;justify-content:space-between;gap:6px;align-items:center}.so-gap{font-size:var(--fs-xs);color:#c2410c;border:1px solid #c2410c;border-radius:99px;padding:0 6px;white-space:nowrap}",
    ".so-chip{display:inline-block;font-size:var(--fs-xs);border-radius:6px;padding:2px 7px;margin:0 4px 4px 0;cursor:pointer;border:1px solid transparent;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;vertical-align:top}",
    ".so-chip.pf{background:var(--accent);color:#fff}.so-chip.deal{border-color:var(--accent);color:var(--accent);background:var(--bg,#fff)}.so-add{font-size:var(--fs-xs);color:var(--muted);background:none;border:0;cursor:pointer;padding:2px 0}",
    ".so-board{display:grid;grid-template-columns:repeat(7,minmax(170px,1fr));gap:8px;overflow-x:auto;padding-bottom:6px}.so-col{background:var(--sheet);border:1px solid var(--line);border-radius:10px;padding:8px;min-height:120px}",
    ".so-col h5{margin:2px 4px 8px;font-size:var(--fs-sm);display:flex;justify-content:space-between}.so-col h5 span{color:var(--muted);font-weight:500}.so-col.drop-on{outline:2px solid var(--accent)}",
    ".so-card{background:var(--bg,#fff);border:1px solid var(--line);border-radius:8px;padding:8px 9px;margin-bottom:6px;cursor:pointer;font-size:var(--fs-sm);line-height:1.45}.so-card b{display:block;font-size:var(--fs-md);margin-bottom:2px}.so-card .m{color:var(--muted)}.so-card .nx{margin-top:4px;color:var(--ink)}",
    ".so-card .mv{display:flex;justify-content:space-between;margin-top:6px}.so-card .mv button{font:inherit;font-size:var(--fs-xs);border:1px solid var(--line);background:none;border-radius:5px;padding:0 6px;cursor:pointer;color:var(--muted)}",
    ".so-back{position:fixed;inset:0;background:rgba(15,20,30,.45);z-index:210;display:flex;align-items:flex-start;justify-content:center;padding:5vh 16px;overflow:auto}",
    ".so-form{background:var(--sheet,#fff);color:var(--ink);border-radius:14px;max-width:640px;width:100%;padding:20px 22px;box-shadow:0 20px 60px rgba(0,0,0,.25)}.so-form h3{margin:0 0 12px;font-size:var(--fs-lg)}",
    ".so-form label{display:grid;grid-template-columns:120px minmax(0,1fr);gap:10px;align-items:center;margin-bottom:8px;font-size:var(--fs-sm);font-weight:600}.so-form input,.so-form select,.so-form textarea{font:inherit;font-size:var(--fs-md);font-weight:400;border:1px solid var(--line);border-radius:6px;padding:6px 8px;background:var(--bg,#fff);color:var(--ink);width:100%;box-sizing:border-box}",
    ".so-form textarea{min-height:70px;resize:vertical}.so-form .acts{display:flex;justify-content:space-between;gap:8px;margin-top:14px}.so-form .acts .del{color:#b3261e;border-color:#e6b4b0;background:none}",
    ".nw-ct-f{display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end}.nw-ct-f label{display:flex;flex-direction:column;gap:4px;font-size:var(--fs-sm);color:var(--muted);flex:1 1 180px}.nw-ct-f input{font:inherit;font-size:var(--fs-md);color:var(--ink);padding:8px 10px;border:1px solid var(--line);border-radius:8px;background:var(--sheet)}" +
    ".nw-pv{border:1.5px solid var(--accent);margin:4px 0 14px}.nw-pv-h{font-size:var(--fs-sm);font-weight:600;color:var(--accent);margin-bottom:8px}.nw-pv-acts{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px;padding-top:12px;border-top:1px solid var(--line)}" +
    ".co-ask.nw-ask{display:flex;flex-wrap:wrap;align-items:stretch}.nw-ask input{flex:1 1 200px;min-width:0}.nw-ask input[data-co-hint]{flex:1.3 1 240px}.nw-ask .so-btn{flex:none}.nw-seg{display:inline-flex;flex:none;border:1px solid var(--line);border-radius:10px;overflow:hidden;background:var(--sheet)}.nw-seg button{border:0;background:transparent;font:inherit;font-size:var(--fs-sm);padding:0 16px;min-height:40px;cursor:pointer;color:var(--muted)}.nw-seg button+button{border-left:1px solid var(--line)}.nw-seg button[aria-checked=true]{background:var(--accent);color:#fff;font-weight:600}" +
    "@media (max-width:760px){.nw-seg{width:100%}.nw-seg button{flex:1}}" +
    ".adm-in{display:inline-flex;gap:6px;align-items:center}.adm-in input{font:inherit;font-size:var(--fs-sm);padding:3px 8px;border:1px solid var(--line);border-radius:7px;width:150px}" +
    ".nw-edu{margin:0;padding-left:18px}.nw-edu li{margin:3px 0}" +
    ".so-sc.nw-pt.nw-ot{background:#e8f3ec;color:#1f7a4d;border-color:#cbe5d5}.so-sc.nw-pt{margin-right:6px;background:#eaf2fe;color:#175cd3;border-color:#c9dcfb}.nw-career{list-style:none;margin:0;padding:0}.nw-career li{display:flex;gap:14px;padding:8px 0;border-top:1px solid var(--line)}.nw-career li:first-child{border-top:0}.nw-per{flex:none;width:120px;font-size:var(--fs-sm);color:var(--muted);padding-top:2px}" +
    ".so-kpi{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 14px}.so-kpi div{background:var(--sheet);border:1px solid var(--line);border-radius:10px;padding:8px 14px;font-size:var(--fs-sm);color:var(--muted)}.so-kpi b{display:block;font-size:var(--fs-lg);color:var(--ink)}",
    ".so-spin{display:inline-block;width:12px;height:12px;border:2px solid var(--line);border-top-color:var(--accent);border-radius:50%;margin-right:8px;vertical-align:-1px;animation:sospin .8s linear infinite}@keyframes sospin{to{transform:rotate(360deg)}}",
    ".tr-card{background:var(--sheet,#fff);border:1px solid var(--line);border-radius:18px;padding:14px 16px;margin:0 0 14px}.tr-hd{display:flex;align-items:baseline;justify-content:space-between;gap:8px}.tr-hd b{font-size:var(--fs-md,16px)}.tr-hd small{font-size:var(--fs-xs);color:var(--muted)}.tr-empty{margin:8px 0 0;font-size:var(--fs-sm);color:var(--muted)}.tr-chips{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 2px}.tr-chips button{font-size:12.5px;padding:5px 12px;min-height:0;border-radius:999px;border:0;background:#f4f4f5;color:#52525b;cursor:pointer}.tr-chips button.on{background:var(--ink);color:#fff}.tr-it{padding:12px 0;border-top:1px solid #f0f0f2}.tr-chips+.tr-it{border-top:0}.tr-mt{display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:11.5px;color:var(--muted);margin-bottom:5px}.tr-rg{padding:2px 8px;border-radius:999px;background:#eef2ff;color:#3730a3;font-weight:600}.tr-ct{padding:2px 8px;border-radius:999px;background:#f4f4f5;color:#52525b}.tr-tt{font-size:15px;font-weight:600;line-height:1.4;margin:0 0 4px}.tr-sm{font-size:13.5px;line-height:1.55;color:#3f3f46;margin:0}.tr-pt{margin-top:8px;padding:8px 10px;border-radius:10px;background:#fff7ed;font-size:12.5px;line-height:1.5;color:#7c2d12}.tr-pt b{color:#c2410c;margin-right:6px}.tr-ft{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-top:8px;font-size:12px;color:var(--muted)}.tr-ft a{color:#1d4ed8}.tr-bt{font-size:12.5px;padding:6px 12px;min-height:0;border-radius:999px;border:1px solid var(--ink);background:#fff;color:var(--ink);cursor:pointer}.tr-more{display:block;width:100%;margin-top:2px;padding:10px 0 0;border:0;border-top:1px solid #f0f0f2;background:none;color:#1d4ed8;font-size:13px;cursor:pointer}" +
    ".co-ask.co-one{display:flex;flex-wrap:nowrap}.co-ask.co-one input{flex:1 1 auto;min-width:0}.co-parse{margin:0 0 6px;font-size:var(--fs-sm);color:var(--muted)}.co-parse b{color:var(--ink);font-weight:600}" +
    ".co-ask{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.3fr) auto;gap:8px;margin:0 0 6px}.co-ask input{font:inherit;font-size:var(--fs-md);border:1px solid var(--line);border-radius:8px;padding:8px 12px;background:var(--sheet);color:var(--ink)}",
    ".co-deals{width:100%;border-collapse:collapse;font-size:var(--fs-sm)}.co-deals th{text-align:left;font-size:var(--fs-xs);color:var(--muted);font-weight:600;border-bottom:1px solid var(--line);padding:4px 8px 4px 0}.co-deals td{border-bottom:1px dashed var(--line);padding:6px 8px 6px 0;vertical-align:top}.co-deals td:first-child{white-space:nowrap;color:var(--muted)}",
    ".co-next{display:block;margin-top:3px;font-style:normal;font-size:var(--fs-sm);color:var(--accent)}.co-syn div>span:last-child{line-height:1.6}",
    ".nw-add{display:grid;grid-template-columns:140px 110px minmax(0,1fr) auto;gap:6px;align-items:start;margin:4px 0 10px}.nw-add input,.nw-add select,.nw-add textarea{font:inherit;font-size:var(--fs-sm);border:1px solid var(--line);border-radius:6px;padding:6px 8px;background:var(--bg,#fff);color:var(--ink);box-sizing:border-box;width:100%}.nw-add textarea{min-height:38px;resize:vertical}",
    ".nw-list{list-style:none;padding:0!important;margin:0}.nw-list li{border-left:2px solid var(--accent);padding:4px 0 8px 10px;margin-bottom:6px}.nw-meta{display:flex;gap:8px;align-items:center;font-size:var(--fs-sm)}.nw-meta .so-mini{margin-left:auto}.nw-list p{margin:3px 0 0;font-size:var(--fs-md);white-space:pre-wrap}",
    "@media (max-width:700px){.nw-add{grid-template-columns:1fr 1fr}.nw-add textarea,.nw-add button{grid-column:1/-1}}",
    ".co-person+.co-person{margin-top:8px;padding-top:8px;border-top:1px dashed var(--line)}.co-person .so-sc{vertical-align:1px}",
    ".co-facts{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:6px;margin:4px 0 10px}.co-facts div{background:var(--bg,#fff);border:1px solid var(--line);border-radius:8px;padding:6px 10px}.co-facts dt{font-size:var(--fs-xs);color:var(--muted)}.co-facts dd{margin:0;font-size:var(--fs-md)}",
    ".co-sec{border-top:1px solid var(--line);padding:10px 0 4px}.co-sec h5{margin:0 0 6px;font-size:var(--fs-md)}.co-sec p{margin:0 0 6px;font-size:var(--fs-md);line-height:1.6}.co-sec ul,.co-sec ol{margin:0;padding-left:18px;font-size:var(--fs-md);line-height:1.6}",
    ".co-news{list-style:none;padding:0!important}.co-news li{border-left:2px solid var(--accent-soft);padding:2px 0 6px 10px}.co-news li div{color:var(--muted);font-size:var(--fs-sm)}.co-news a,.co-src a{color:var(--accent)}",
    ".co-syn{display:grid;gap:6px}.co-syn div{display:grid;grid-template-columns:auto 160px minmax(0,1fr);gap:8px;align-items:baseline;font-size:var(--fs-md)}.co-src{font-size:var(--fs-sm)}",
    "@media (max-width:700px){.co-ask{grid-template-columns:minmax(0,1fr)}.co-syn div{grid-template-columns:auto minmax(0,1fr)}.co-syn div span:last-child{grid-column:1/-1}}",
    ".so-more{font:inherit;font-size:var(--fs-sm);border:1px dashed var(--line);background:none;color:var(--muted);border-radius:8px;padding:7px;cursor:pointer}",
    ".so-two{display:grid;grid-template-columns:260px minmax(0,1fr);gap:12px;align-items:start}.so-list{display:grid;gap:4px;height:calc(100vh - 170px);min-height:560px;max-height:1100px;overflow:auto;position:sticky;top:150px;align-content:start;padding-right:2px}.so-lw{position:relative}.so-lw .so-li{width:100%;padding-right:26px}.so-x{position:absolute;top:3px;right:3px;width:20px;height:20px;border:0;border-radius:5px;background:none;color:var(--muted);font-size:var(--fs-base);line-height:1;cursor:pointer;opacity:.55}.so-lw:hover .so-x,.so-x:focus-visible{opacity:1}.so-x:hover{background:#fde2e2;color:#b3261e}.so-x.armed{width:auto;padding:0 7px;font-size:var(--fs-xs);font-weight:600;opacity:1;background:#b3261e;color:#fff}button.armed:not(.so-x){background:#b3261e!important;color:#fff!important;border-color:#b3261e!important}",
    ".nw-table{border:1px solid var(--line);border-radius:10px;overflow:hidden;background:var(--sheet)}.nw-th,.nw-li{display:grid;grid-template-columns:minmax(150px,1.1fr) 90px minmax(0,3fr) 56px 18px;gap:10px;align-items:center;padding:9px 12px}.nw-th{font-size:var(--fs-xs);color:var(--muted);background:var(--accent-soft);font-weight:600}.nw-row{border-top:1px solid var(--line)}.nw-li{font:inherit;font-size:var(--fs-sm);width:100%;text-align:left;border:0;background:none;color:var(--ink);cursor:pointer}.nw-li:hover{background:var(--accent-soft)}.nw-row.on>.nw-li{background:var(--accent-soft)}.nw-li b{font-weight:600}.nw-li .m{font-size:var(--fs-sm);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.nw-n{font-size:var(--fs-xs);color:var(--muted)}.nw-car{color:var(--muted)}.nw-detail{margin:0;border:0;border-top:1px dashed var(--line);border-radius:0}.nw-cty{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}@media(max-width:700px){.nw-th{display:none}.nw-cty{max-width:96px;text-align:right}.nw-li{grid-template-columns:minmax(0,1fr) auto 18px}.nw-li .m{grid-column:1/-1;grid-row:2;white-space:normal}.nw-n{display:none}}",
    ".so-li{font:inherit;text-align:left;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:0 6px;border:1px solid var(--line);background:var(--sheet);color:var(--ink);border-radius:8px;padding:8px 10px;cursor:pointer;font-size:var(--fs-sm)}.so-li b{font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.so-li .m{grid-column:1;font-size:var(--fs-xs)}.so-li .so-sc{grid-row:1/3;grid-column:2;align-self:center}.so-li.on{border-color:var(--accent);background:var(--accent-soft)}",
    ".m{color:var(--muted)}.so-panel{background:var(--sheet);border:1px solid var(--line);border-radius:10px;padding:14px 16px}.so-panel h4{margin:0 0 4px;font-size:var(--fs-lg)}.so-ph{display:flex;justify-content:space-between;gap:12px;align-items:flex-start;margin-bottom:10px}",
    ".so-total{text-align:right;min-width:110px}.so-total b{font-size:28px}.so-total span{color:var(--muted);font-size:var(--fs-sm);margin-left:2px}.so-total em{display:block;font-style:normal;font-size:var(--fs-sm);font-weight:700;color:var(--muted)}.so-total.go b,.so-total.go em{color:#15803d}.so-total.mid b,.so-total.mid em{color:#b45309}.so-total.no b,.so-total.no em{color:#b3261e}",
    ".so-sc{display:inline-block;font-size:var(--fs-xs);font-weight:600;border-radius:99px;padding:1px 7px;background:var(--accent-soft);color:var(--muted);white-space:nowrap;vertical-align:1px}.so-sc.go{background:#dcfce7;color:#15803d}.so-sc.mid{background:#fef3c7;color:#b45309}.so-sc.no{background:#fde2e1;color:#b3261e}",
    ".so-crit{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:12px;align-items:center;border-top:1px dashed var(--line);padding:9px 0}.so-crit b{font-size:var(--fs-md);display:block}.so-crit small{color:var(--muted);font-weight:500}.so-crit .m{font-size:var(--fs-xs)}",
    ".so-seg{display:inline-flex;border:1px solid var(--line);border-radius:8px;overflow:hidden}.so-seg button{font:inherit;font-size:var(--fs-sm);border:0;border-left:1px solid var(--line);background:var(--bg,#fff);color:var(--ink);padding:5px 11px;cursor:pointer}.so-seg button:first-child{border-left:0}.so-seg button.on{background:var(--accent);color:#fff;font-weight:700}",
    ".so-memo{display:grid;gap:4px;font-size:var(--fs-sm);font-weight:600;margin-top:8px}.so-memo textarea,.so-netadd input,.so-netadd select{font:inherit;font-size:var(--fs-md);font-weight:400;border:1px solid var(--line);border-radius:6px;padding:6px 8px;background:var(--bg,#fff);color:var(--ink);box-sizing:border-box}.so-memo textarea{min-height:64px;width:100%}",
    ".so-acts{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:10px}.so-small{font-size:var(--fs-xs);color:var(--muted);margin:8px 0 0;line-height:1.55}",
    ".so-netadd{display:grid;grid-template-columns:120px 1fr 1.4fr auto;gap:6px;margin:8px 0 12px}.so-relg h5{margin:10px 0 4px;font-size:var(--fs-sm)}.so-nrow{display:flex;justify-content:space-between;gap:10px;align-items:center;border-top:1px dashed var(--line);padding:6px 0;font-size:var(--fs-sm)}",
    ".so-foot{display:flex;flex-wrap:wrap;align-items:stretch;gap:8px}.so-foot .so-sc{display:inline-flex;align-items:center;padding:0 16px;font-size:inherit;font-weight:600;vertical-align:0}.so-foot-t{flex:1 1 100%;color:var(--muted)}",
    ".so-mini{font:inherit;font-size:var(--fs-xs);border:1px solid var(--line);background:var(--bg,#fff);color:var(--ink);border-radius:6px;padding:2px 8px;cursor:pointer;text-decoration:none;white-space:nowrap}.so-mini.pri{border-color:var(--accent);color:var(--accent)}",
    ".so-hub{background:var(--accent-soft);border-radius:8px;padding:8px 10px;margin-bottom:12px;font-size:var(--fs-sm)}.so-hub .so-chip{cursor:default;margin-top:4px}",
    ".so-sigs{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:10px}.so-sig{background:var(--sheet);border:1px solid var(--line);border-radius:10px;padding:12px 14px;font-size:var(--fs-md)}.so-sigh b{display:block;font-size:var(--fs-base)}.so-sigh .m{font-size:var(--fs-xs)}.so-sig p{margin:6px 0 0;line-height:1.55}.so-fit{color:var(--accent)}",
    ".so-paste{display:grid!important;grid-template-columns:minmax(0,1fr)!important;gap:4px!important}.so-paste textarea{min-height:110px}",
    ".so-flash{position:fixed;left:50%;bottom:calc(28px + var(--tabbar-h, 0px));transform:translateX(-50%);max-width:calc(100vw - 32px);box-sizing:border-box;width:max-content;text-align:center;white-space:normal;background:var(--ink);color:var(--bg,#fff);padding:8px 16px;border-radius:99px;font-size:var(--fs-sm);z-index:300}",
    "@media (max-width:860px){.so-two{grid-template-columns:minmax(0,1fr)}.so-list{height:auto;max-height:none;min-height:0;position:static;grid-auto-flow:column;grid-auto-columns:200px;overflow-x:auto}.so-netadd{grid-template-columns:1fr 1fr}.so-crit{grid-template-columns:minmax(0,1fr)}}",
    "@media (max-width:700px){.so-row{grid-template-columns:minmax(0,1fr)}.so-form label{grid-template-columns:minmax(0,1fr);gap:3px}.so-board{grid-template-columns:repeat(7,78vw)}}"
  ].join("\n");
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  var tab = "map";
  var TABS = [["map", "투자 맵"], ["co", "기업 발굴"], ["nw", "네트워크"]];
  function render() {
    applyNames(rows[NM_ID] && rows[NM_ID].names);
    try { document.dispatchEvent(new CustomEvent("so-data")); } catch (e) {}
    var sh = document.getElementById("t-sourcing"); if (sh && !document.body.classList.contains("editing")) sh.textContent = ({ map: "투자 맵", co: "기업 발굴", nw: "네트워크" })[tab] || "딜소싱";
    box = box || document.getElementById("sourcing-body");
    if (!box) return;
    if (apiMode && (!roleReady() || state !== "ok")) { box.innerHTML = renderApi(); return; }
    if (state !== "ok") {
      var msg = state === "init" ? "불러오는 중…" :
        "딜소싱 자료(포트폴리오 배치, 후보 기업, 파이프라인)는 대외비라 <b>claude.ai에서 편집 권한이 있는 팀원에게만</b> 보입니다. 공개 링크로 보는 사람과 GitHub 사이트에는 표시되지 않습니다.";
      box.innerHTML = '<div class="so-note">' + msg + "</div>";
      return;
    }
    var deals = list("deal"), pfs = list("pf");
    var active = deals.filter(function (d) { return d.status !== "drop" && d.status !== "hold"; });
    var gaps = 0; AREAS.forEach(function (a) { if (a.id === "etc") return; a.subs.forEach(function (s) { if (!pfs.some(function (p) { return p.area === s[0]; })) gaps++; }); });
    var h = "";
    h += '<div class="so-tabs">' + TABS.map(function (t) { return '<button data-so-tab="' + t[0] + '" class="' + (tab === t[0] ? "on" : "") + '">' + t[1] + "</button>"; }).join("") + "</div>";
    var teBtn = document.getElementById("toggle-edit"), ep = teBtn && !teBtn.hidden ? '<button class="so-mini so-ep" data-edit-proxy aria-pressed="' + (teBtn.getAttribute("aria-pressed") === "true") + '">' + esc(teBtn.textContent || "편집") + "</button> " : "";
    var foot = apiMode ? (role === "viewer"
        ? '<p class="so-small so-foot" style="margin-top:16px"><span class="so-sc">일반</span><button class="so-mini" data-role-switch>관리자로 로그인</button><span class="so-foot-t">제한된 정보만 보입니다 (투자 내역·히스토리·연락처·팀 기록은 관리자 전용).</span></p>'
        : '<p class="so-small so-foot" style="margin-top:16px">' + ep + '<span class="so-sc go">관리자</span><button class="so-mini" data-role-switch>로그아웃</button></p>')
      : ep ? '<p class="so-small so-epf" style="margin-top:16px">' + ep + "</p>" : "";
    if (topNote) h = '<div class="so-note" style="margin-bottom:10px">' + esc(topNote) + ' <button class="so-mini" data-topnote-x>닫기</button></div>' + h;
    if (tab === "co" || tab === "nw") { LK = tab; box.innerHTML = h + renderCo() + foot; return; }
    if (tab === "scr") { box.innerHTML = h + renderScr(deals); return; }
    if (tab === "net") { box.innerHTML = h + renderNet(pfs); return; }
    if (tab === "sig") { box.innerHTML = h + renderSig(); return; }
    var cf = function (d) {
      if (filter.country && d.country !== filter.country) return false;
      if (filter.q) { var q = filter.q.toLowerCase(); return [d.name, d.memo, d.link, d.source, d.owner].join(" ").toLowerCase().indexOf(q) >= 0; }
      return true;
    };
    filter.country = ""; filter.q = "";
    var barAt = h.length;
    h += '<div class="so-bar"><span class="sp"></span>' +
      (tab === "map" ? '<button class="so-btn ghost" data-xl-save title="보유 기업의 기본 정보·투자 내역·히스토리와 후보 기업을 엑셀로 저장">다운로드</button>' + (apiMode ? '<label class="so-btn ghost xl-load" style="cursor:pointer" title="claude.ai에서 내려받은 엑셀(기본정보·컨택포인트·히스토리)을 이 사이트에 합칩니다">엑셀 불러오기<input type="file" accept=".xlsx" data-xl-load hidden></label>' : "") + '' + (nmEdit ? '<button class="so-btn ghost" data-nm-reset title="분야 명칭을 처음 이름으로 되돌립니다">명칭 기본값으로</button>' : "") + '<button class="so-btn solid" data-so-new="pf">+ 보유 기업</button>' : "") + '<button class="so-btn" data-so-new="deal">+ 후보 기업</button></div>';
    if (tab === "map") {
      /* 주요 소식을 먼저, 그 아래에 + 보유 기업 · + 후보 기업 버튼 */
      h = h.slice(0, barAt) + newsCardHtml() + h.slice(barAt);
      h += '<div class="so-map">';
      AREAS.forEach(function (a) {
        var cnt = 0;
        var cells = a.subs.map(function (s) {
          var p = pfs.filter(function (x) { return x.area === s[0]; }), d = active.filter(function (x) { return x.area === s[0] && cf(x); });
          cnt += p.length;
          if (!nmEdit && a.id === "etc" && s[0] === "other" && !p.length && !d.length) return "";
          var gap = a.id !== "etc" && !p.length;
          return '<div class="so-cell' + (gap ? " gap" : "") + '"><h5>' + (nmEdit ? '<input class="so-nm" data-nm="' + s[0] + '" value="' + esc(s[1]) + '" placeholder="' + esc(s[2]) + '">' : esc(s[1])) + "" + "</h5>" +
            p.map(function (x) { var nu = newsUnseen(x._id); return '<span class="so-chip pf' + (nu ? " has-nw" : "") + '" data-so-open="' + esc(x._id) + '" title="' + esc(x.memo || "") + '">' + (nu ? '<span class="nm">' + esc(x.name) + "</span>" : esc(x.name)) + (nu ? '<i class="nw-dot s' + nu + '" aria-label="새 ' + nwLabel(nu) + ' 소식"></i>' : "") + "</span>"; }).join("") +
            d.map(function (x) { return '<span class="so-chip deal" data-so-open="' + esc(x._id) + '" title="' + esc(STN[x.status] || "") + '">' + esc(x.name) + (STN[x.status] ? " · " + esc(STN[x.status]) : "") + "</span>"; }).join("") +
            '<div><button class="so-add" data-so-new="deal" data-so-area="' + s[0] + '">+ 후보</button></div></div>';
        }).join("");
        if (!cells) return;
        h += '<div class="so-row ar-' + a.id + '"><div class="so-rh">' + (nmEdit ? '<input class="so-nm" data-nm="' + a.id + '" value="' + esc(a.name) + '" placeholder="' + esc(a.base) + '">' : esc(a.name)) + "<small>보유 " + cnt + "개사</small></div><div class=\"so-cells\">" + cells + "</div></div>";
      });
      h += "</div>" + pfTableHtml();
    } else {
      h += '<div class="so-board">' + STATUS.map(function (s, si) {
        var ds = deals.filter(function (d) { return (d.status || "interest") === s[0] && cf(d); }).sort(function (a, b) { return String(b.updatedAt || "").localeCompare(String(a.updatedAt || "")); });
        return '<div class="so-col" data-so-col="' + s[0] + '"><h5>' + s[1] + "<span>" + ds.length + "</span></h5>" + ds.map(function (d) {
          var sc = scoreOf(d);
          return '<div class="so-card" draggable="true" data-so-open="' + esc(d._id) + '"><b>' + esc(d.name) + (sc.done ? ' <span class="so-sc ' + sc.cls + '">' + sc.total + "점 · " + sc.verdict + "</span>" : "") + '</b><div class="m">' + esc([d.country, SUB[d.area] ? SUB[d.area].name : "", d.stage].filter(Boolean).join(" · ")) + "</div>" +
            (d.link ? '<div class="m">↳ ' + esc(d.link) + "</div>" : "") + (d.next ? '<div class="nx">▸ ' + esc(d.next) + "</div>" : "") +
            '<div class="mv"><button data-so-mv="-1" data-so-id="' + esc(d._id) + '"' + (si === 0 ? " disabled" : "") + '>◀</button><span class="m">' + esc(d.owner || "") + '</span><button data-so-mv="1" data-so-id="' + esc(d._id) + '"' + (si === STATUS.length - 1 ? " disabled" : "") + ">▶</button></div></div>";
        }).join("") + "</div>";
      }).join("") + "</div>";
    }
    box.innerHTML = h + foot;
  }

  function form(kind, id, preset) {
    var r = id ? rows[id] : Object.assign({ kind: kind, status: "interest", area: "" }, preset || {});
    kind = r.kind;
    var flds = kind === "pf" ? [["name", "회사명", "text"], ["area", "분야", "area"], ["country", "국가", "country"], ["memo", "메모", "area-text", "투자 시기, 지분, 협업 현황 등"]] : FIELDS;
    var areaOpts = '<option value="">선택</option>' + AREAS.map(function (a) { return '<optgroup label="' + esc(a.name) + '">' + a.subs.map(function (s) { return '<option value="' + s[0] + '"' + (r.area === s[0] ? " selected" : "") + ">" + esc(s[1]) + "</option>"; }).join("") + "</optgroup>"; }).join("");
    var html = '<div class="so-form" role="dialog" aria-modal="true"><h3>' + (kind === "pf" ? (id ? "보유 기업 수정" : "보유 기업 추가") : (id ? "후보 기업 수정" : "후보 기업 추가")) + "</h3>" + flds.map(function (f) {
      var v = r[f[0]] == null ? "" : r[f[0]], inp;
      if (f[2] === "area") inp = '<select name="area">' + areaOpts + "</select>";
      else if (f[2] === "country") inp = '<select name="country"><option value="">선택</option>' + COUNTRIES.map(function (c) { return "<option" + (v === c ? " selected" : "") + ">" + c + "</option>"; }).join("") + "</select>";
      else if (f[2] === "status") inp = '<select name="status">' + STATUS.map(function (s) { return '<option value="' + s[0] + '"' + (v === s[0] ? " selected" : "") + ">" + s[1] + "</option>"; }).join("") + "</select>";
      else if (f[2] === "area-text") inp = '<textarea name="' + f[0] + '" placeholder="' + esc(f[3] || "") + '">' + esc(v) + "</textarea>";
      else inp = '<input name="' + f[0] + '" value="' + esc(v) + '" placeholder="' + esc(f[3] || "") + '">';
      return "<label>" + esc(f[1]) + inp + "</label>";
    }).join("") + '<div class="acts"><span>' + (id ? '<button class="so-btn ghost del" data-so-del="' + esc(id) + '">삭제</button>' : "") + '</span><span><button class="so-btn ghost" data-so-close>취소</button> <button class="so-btn" data-so-save>저장</button></span></div></div>';
    var back = document.createElement("div"); back.className = "so-back"; back.innerHTML = html; document.body.appendChild(back);
    var first = back.querySelector("input,select"); if (first) first.focus();
    back.addEventListener("click", function (e) {
      if (e.target === back || e.target.closest("[data-so-close]")) { back.remove(); return; }
      var del = e.target.closest("[data-so-del]");
      if (del) { if (id && rows[id] && (rows[id].notes || []).length) { flash("히스토리가 있는 기업은 삭제할 수 없습니다. 히스토리를 먼저 모두 지워야 합니다."); return; } if (armed(del)) { remove(id); back.remove(); } return; }
      if (e.target.closest("[data-so-save]")) {
        var o = { kind: kind };
        back.querySelectorAll("[name]").forEach(function (el) { o[el.name] = el.value.trim(); });
        if (!o.name) { flash("회사명을 입력하세요."); return; }
        write(id, o); back.remove();
      }
    });
    back.addEventListener("keydown", function (e) { if (e.key === "Escape") back.remove(); });
  }

  /* ---------- 기업 조회: 회사명 → CEO, 최근 1년 기사 요약, 포트폴리오 시너지 ----------
     The page queues a request (kind "co", status "queued"); a scheduled Claude run researches it on the web
     and writes doc.result. Schema of result:
     { asOf, oneLiner, hq, founded, website, stage, funding, ceo:{name,title,bio}, newsSummary,
       news:[{date,title,source,url,summary}], synergy:[{pf,level,how}], synergySummary, watch:[..], sources:[{title,url}] } */
  var coSel = null, coMore = false, LK = "co", SELS = {}, MORES = {};
  window.GUIDE = window.GUIDE || {};
  GUIDE.soTab = function (t) { if (t !== tab) switchTab(t); };
  GUIDE.soCur = function () { return tab; };
  /* 협업 부서 담당자: 공개 파일에 두지 않고 팀 전용 저장소(cfg-owners)에만 보관 */
  GUIDE.ownerReady = function () { return state === "ok" && !!db && (!apiMode || isAdmin); };
  GUIDE.ownerAll = function () { return ((rows["cfg-owners"] || {}).owners) || {}; };
  GUIDE.ownerSet = function (key, val) {
    if (!GUIDE.ownerReady()) return false;
    var d = stripLocal(rows["cfg-owners"] || {}); d.kind = "cfg"; d.owners = Object.assign({}, d.owners || {});
    if (val) d.owners[key] = val; else delete d.owners[key];
    write("cfg-owners", d); return true;
  };
  GUIDE.flash = function (m) { flash(m); };
  function switchTab(nt) {
    SELS[LK] = coSel; MORES[LK] = coMore;
    tab = nt;
    if (nt === "co" || nt === "nw") { LK = nt; coSel = SELS[nt] || null; coMore = !!MORES[nt]; }
    render();
    try { document.dispatchEvent(new CustomEvent("so-tab", { detail: tab })); } catch (e) {}
  }
  var LKT = {
    co: { ph: "회사명 (예: Securitize, 두나무)", hint: "구분용 메모 (선택): 국가, 홈페이지, 업종 등", noun: "기업",
      intro: "CEO·창업자 정보, 최근 1년 주요 기사, 당사 사업 연계성, 보유 기업과의 시너지" },
    nw: { ph: "기관명 또는 인물 이름 (예: a16z crypto, Liberty City Ventures)", hint: "구분용 메모 (선택): 국가, 소속·직함, 홈페이지", noun: "기관",
      intro: "기관 개요, 핵심 파트너, 주요 딜, 당사 포트폴리오와 겹치는 투자, 당사와의 협력 포인트" },
  };
  /* 예전에 반말로 저장된 조회 결과도 존댓말로 보여 줌 */
  function politeKo(s) {
    if (typeof s !== "string" || /^https?:\/\//.test(s) || !/[가-힣]다/.test(s)) return s;
    var E = "(?=[.!?。]|\\s*$|\\s*[)\\]」])";
    return s
      .replace(new RegExp("(었|았|였|했|됐|졌|웠|겼|켰|쳤|렸|섰|냈|났|봤|왔|갔|줬|혔|썼|랐|됬)다" + E, "g"), "$1습니다")
      .replace(new RegExp("(있|없|같|맡|받|많|높|낮|좋|넓|좁|깊|얻|찾|겪|읽|밝|늘|갖|남|놓|넣)는다" + E, "g"), "$1습니다")
      .replace(new RegExp("(있|없|같|많|높|낮|좋|넓|좁|깊|밝|갖|남)다" + E, "g"), "$1습니다")
      .replace(new RegExp("한다" + E, "g"), "합니다")
      .replace(new RegExp("된다" + E, "g"), "됩니다")
      .replace(new RegExp("보인다" + E, "g"), "보입니다")
      .replace(new RegExp("진다" + E, "g"), "집니다")
      .replace(new RegExp("인다" + E, "g"), "입니다")
      .replace(new RegExp("([가-힣])이다" + E, "g"), "$1입니다")
      ;
  }
  function politeDeep(o) {
    if (typeof o === "string") return politeKo(o);
    if (Array.isArray(o)) return o.map(politeDeep);
    if (o && typeof o === "object") { var r = {}; Object.keys(o).forEach(function (k) { r[k] = (k === "url" || k === "website" || k === "name") ? o[k] : politeDeep(o[k]); }); return r; }
    return o;
  }
  function politeRec(rec) { if (rec && rec.result) rec.result = politeDeep(rec.result); return rec; }
  /* 국가 칸은 짧게: '미국(캘리포니아 …)' → '미국' */
  function shortCty(c) { var t = String(c || "").split(/[(（,，·/;]/)[0].trim(); return t.length > 12 ? t.slice(0, 12) + "…" : t; }
  function isPerson(c) {
    if (!c) return false; var r = c.result || {};
    if (r.entity === "org") return false;
    return c.sub === "person" || r.entity === "person" || /^nwp-/.test(String(c._id || c.id || "")) || !!(r.currentTitle || (r.career && r.career.length) || r.profile && !r.deals);
  }
  var COST = { queued: ["대기", ""], working: ["조사 중", "mid"], done: ["완료", "go"], error: ["실패", "no"] };
  function link(url, text) { return /^https:\/\//.test(url || "") ? '<a href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + esc(text || url) + "</a>" : esc(text || ""); }
  /* 네트워크: 등록해 두고 계속 관리하는 기관 목록 (클릭하면 아래에 상세가 펼쳐짐) */
  var nwPrev = null, nwSub = "org"; /* 조회만 하고 아직 등록하지 않은 결과 */
  function nwPreviewHtml() {
    var p = nwPrev; if (!p) return "";
    var body;
    if (p.status === "working") body = '<div class="so-note"><span class="so-spin"></span>' + esc(p.name) + " 조사 중입니다. 보통 30초~1분 걸립니다.</div>";
    else if (p.status === "error") body = '<div class="so-note">조사하지 못했습니다: ' + esc(p.error || "") + '</div><div class="so-acts"><button class="so-mini" data-nw-relook>다시 조회</button><button class="so-mini" data-nw-cancel>닫기</button></div>';
    else body = nwDetail({ _id: "preview", _preview: true, name: p.rec.name || p.name, hint: p.hint, sub: p.rec.sub, status: "done", result: p.rec.result || {}, updatedAt: p.rec.updatedAt }) +
      '<div class="co-sec nw-ct"><h5>연락처 <small class="m" style="font-weight:500">등록할 때 함께 저장됩니다 (선택)</small></h5><div class="nw-ct-f">' + contactFields(p.ct, isPerson({ sub: p.rec.sub, result: p.rec.result || {} })) + "</div></div>" +
      '<div class="nw-pv-acts"><button class="so-btn solid" data-nw-reg>네트워크에 등록</button><button class="so-btn ghost" data-nw-relook>다시 조회</button>' + '<button class="so-btn ghost" data-nw-cancel>등록하지 않고 닫기</button></div>';
    return '<div class="so-panel nw-detail nw-pv"><div class="nw-pv-h">조회 결과 · 아직 등록 전</div>' + body + "</div>";
  }
  function nwLook(force, as) {
    var inp = box.querySelector("[data-co-name]"), hint = box.querySelector("[data-co-hint]");
    var name = (force && nwPrev ? nwPrev.name : inp.value.trim()), hv = force && nwPrev ? nwPrev.hint : hint.value.trim();
    if (!name) { inp.focus(); return; }
    var dup = apiList().filter(function (c) { return c.kind === "nw" && c.name.replace(/\s+/g, "").toLowerCase() === name.replace(/\s+/g, "").toLowerCase(); })[0];
    if (dup && !force) { nwPrev = null; coSel = dup._id; render(); flash("이미 네트워크에 등록된 이름입니다"); return; }
    var p = nwPrev = { name: name, hint: hv, status: "working" }; render();
    apiFetch("/lookup", { method: "POST", body: { name: name, hint: hv, force: !!force, kind: "nw", preview: true, as: as || nwSub } }).then(function (rec) {
      if (nwPrev !== p) return; p.status = "done"; p.rec = rec; render();
    }).catch(function (e) { if (nwPrev !== p) return; p.status = "error"; p.error = e.message === "auth" ? "팀 비밀번호 확인 필요" : e.message; render(); });
  }
  function nwRegister() {
    var p = nwPrev; if (!p || !p.rec) return;
    var pv = box.querySelector(".nw-pv"), ct = pv ? readContact(pv) : {};
    apiFetch("/lookup", { method: "POST", body: { name: p.name, hint: p.hint, kind: "nw" } }).then(function (rec) {
      apiRecs[rec.id] = politeRec(rec);
      apiIdx = [{ id: rec.id, kind: "nw", sub: rec.sub || "", name: rec.name, hint: rec.hint, requestedAt: rec.requestedAt, oneLiner: (rec.result || {}).oneLiner || "" }].concat(apiIdx.filter(function (x) { return x.id !== rec.id; }));
      if (ct.name || ct.email || ct.phone) saveContact(rec.id, ct);
      nwPrev = null; coSel = rec.id; render(); flash(rec.name + "을(를) 네트워크에 등록했습니다");
    }).catch(function (e) { flash("등록하지 못했습니다: " + e.message); });
  }
  document.addEventListener("input", function (e) {
    var el = e.target; if (!nwPrev || !el.closest || !el.closest(".nw-pv")) return;
    var k = el.getAttribute("data-nwc"); if (k) { nwPrev.ct = nwPrev.ct || {}; nwPrev.ct[k] = el.value; }
  });
  function renderNw() {
    var isApi = apiMode, T = LKT.nw;
    var cos = (isApi ? apiList().filter(function (c) { return c.kind === "nw"; }) : list("nw")).sort(function (a, b) { return String(b.requestedAt || "").localeCompare(String(a.requestedAt || "")); });
    var isP = nwSub === "person";
    var h = '<div class="co-ask nw-ask"><div class="nw-seg" role="radiogroup" aria-label="조회 대상"><button type="button" role="radio" data-nw-sub="org" aria-checked="' + !isP + '">기관</button><button type="button" role="radio" data-nw-sub="person" aria-checked="' + isP + '">인물</button></div><input data-co-name placeholder="' + (isP ? "인물 이름 (예: 홍길동, Jane Doe)" : "기관명 (예: a16z crypto, Liberty City Ventures)") + '" value="' + esc(nwPrev ? nwPrev.name : "") + '"><input data-co-hint placeholder="' + (isP ? "구분용 메모 (권장): 소속 회사·직함, 국가" : "구분용 메모 (선택): 국가, 홈페이지") + '" value="' + esc(nwPrev ? nwPrev.hint : "") + '"><button class="so-btn" ' + (isApi ? "data-nw-look>조회" : "data-co-req>등록") + "</button></div>" +
      (isApi ? nwPreviewHtml() : "") +
      '<p class="so-small">' + (isApi ? "기관·인물 중 하나를 고르고 조회한 뒤, 내용이 맞으면 '네트워크에 등록'을 누르세요. " : "") + '인물은 공개된 직업 정보(프로필·경력·관련 회사)만 모으며, 동명이인이 많으면 메모에 소속·직함을 적어 주세요.</p>' +
      (apiErr ? '<p class="so-small"><b style="color:#b3261e">' + esc(apiErr) + "</b></p>" : "");
    var SMP = window.GUIDE && GUIDE.nwSample;
    if (!isApi && SMP && !cos.some(function (c) { return pkey(c.name) === pkey(SMP.name); }))
      h += '<p class="so-small"><button class="so-mini pri" data-nw-sample>샘플 불러오기: ' + esc(SMP.name) + "</button> 공개 자료로 미리 조사해 둔 예시입니다.</p>";
    var nOrg = cos.filter(function (c) { return !isPerson(c); }).length, nPer = cos.length - nOrg;
    cos = cos.filter(function (c) { return isPerson(c) === isP; });
    if (!cos.length) return h + '<div class="so-note">아직 등록한 ' + (isP ? "인물" : "기관") + '이 없습니다. 위에 이름을 넣고 조회한 뒤 \'네트워크에 등록\'을 누르세요.' + ((isP ? nOrg : nPer) ? " (" + (isP ? "기관 " + nOrg + "곳" : "인물 " + nPer + "명") + "은 '" + (isP ? "기관" : "인물") + "' 탭에 있습니다.)" : "") + "</div>";
    if (coSel && !cos.some(function (c) { return c._id === coSel; })) coSel = null;
    var rowsH = cos.map(function (c) {
      var r = c.result || {}, st = COST[c.status] || COST.queued, on = c._id === coSel, nN = (c.notes || []).length;
      if (on && isApi && c.loading) apiGet(c._id);
      return '<div class="nw-row' + (on ? " on" : "") + '"><button class="nw-li" data-nw-open="' + esc(c._id) + '" aria-expanded="' + on + '">' +
        '<b>' + (isPerson(c) ? '<span class="so-sc nw-pt">인물</span>' : '<span class="so-sc nw-pt nw-ot">기관</span>') + esc(c.name) + "</b><span class=\"nw-cty\">" + esc(shortCty(r.country) || "—") + '</span><span class="m">' + esc(r.oneLiner || c.hint || "") +
        (c.status !== "done" ? ' <span class="so-sc ' + st[1] + '">' + st[0] + "</span>" : "") + "</span>" +
        '<span class="nw-n">' + (nN ? "기록 " + nN : "") + '</span><span class="nw-car">' + (on ? "▴" : "▾") + "</span></button>" +
        (on ? '<div class="so-panel nw-detail">' + nwDetail(c) + "</div>" : "") + "</div>";
    }).join("");
    return h + '<div class="nw-table"><div class="nw-th"><span>' + (isP ? "인물" : "기관명") + '</span><span>국가</span><span>설명</span><span></span><span></span></div>' + rowsH + "</div>" +
      '<p class="so-small">' + (isP ? nPer + "명" : nOrg + "개 기관") + (viewer() ? " · 이름을 누르면 상세가 열립니다." : " · 이름을 누르면 상세와 팀 기록이 열립니다.") + ((isP ? nOrg : nPer) ? " (" + (isP ? "기관 " + nOrg + "곳" : "인물 " + nPer + "명") + "은 '" + (isP ? "기관" : "인물") + "' 탭에서 볼 수 있습니다.)" : "") + "</p>";
  }
  /* ───── 오늘의 투자 동향 (기업발굴 맨 위) ───── */
  var TR = { data: null, at: 0, loading: false, rg: "", more: false };
  var RGN = { KR: "한국", US: "미국", SG: "싱가포르", JP: "일본", AE: "UAE" }, LANGN = { ko: "국문", en: "영문", ja: "일문" };
  function trendsLoad(force) {
    if (TR.loading || (!force && TR.data && Date.now() - TR.at < 10 * 60e3)) return;
    TR.loading = true;
    apiFetch("/trends").then(function (j) { TR.data = j; TR.at = Date.now(); TR.loading = false; render(); if (j.building) setTimeout(function () { trendsLoad(true); }, 40000); })
      .catch(function () { TR.loading = false; TR.at = Date.now(); if (!TR.data) TR.data = { items: [], failed: true }; render(); });
  }
  function trendsHtml() {
    trendsLoad();
    var d = TR.data, items = (d && d.items) || [];
    var when = d && d.at ? (function () { var t = new Date(Date.parse(d.at) + 9 * 3600e3); return (t.getUTCMonth() + 1) + "월 " + t.getUTCDate() + "일 " + String(t.getUTCHours()).padStart(2, "0") + ":" + String(t.getUTCMinutes()).padStart(2, "0") + " 업데이트"; })() : "매일 아침 8:00 업데이트";
    var h = '<section class="tr-card" aria-label="오늘의 투자 동향"><div class="tr-hd"><b>오늘의 투자 동향</b><small>' + esc(when) + "</small></div>";
    if (!d) return h + '<p class="tr-empty">불러오는 중…</p></section>';
    if (!items.length) return h + '<p class="tr-empty">' + (d.building ? "오늘의 동향을 정리하고 있어요. 1분쯤 뒤 다시 확인해 주세요." : d.failed ? "동향을 불러오지 못했어요. 잠시 뒤 다시 열어 주세요." : "아침 8시에 오늘의 동향이 올라와요.") + "</p></section>";
    var cnt = {}; items.forEach(function (x) { cnt[x.rg] = (cnt[x.rg] || 0) + 1; });
    h += '<div class="tr-chips" role="tablist"><button type="button" data-tr-rg="" class="' + (TR.rg ? "" : "on") + '">전체 ' + items.length + "</button>" +
      ["KR", "US", "SG", "JP", "AE"].filter(function (r) { return cnt[r]; }).map(function (r) { return '<button type="button" data-tr-rg="' + r + '" class="' + (TR.rg === r ? "on" : "") + '">' + RGN[r] + " " + cnt[r] + "</button>"; }).join("") + "</div>";
    var list = items.filter(function (x) { return !TR.rg || x.rg === TR.rg; }), show = TR.more ? list : list.slice(0, 2);
    h += show.map(function (x) {
      return '<article class="tr-it"><div class="tr-mt"><span class="tr-rg">' + esc(RGN[x.rg] || x.rg) + "</span>" + (x.cat ? '<span class="tr-ct">' + esc(x.cat) + "</span>" : "") + (x.tag ? "<span>" + esc(x.tag) + "</span>" : "") + "</div>" +
        '<p class="tr-tt">' + esc(x.title) + "</p>" + (x.summary ? '<p class="tr-sm">' + esc(x.summary) + "</p>" : "") +
        (x.point ? '<div class="tr-pt"><b>딜 소싱 포인트</b>' + esc(x.point) + "</div>" : "") +
        '<div class="tr-ft"><span>원문: ' + esc(LANGN[x.lang] || "") + " · " + esc(x.source || "") + " · " + esc(ago(x.at)) + ' <a href="' + esc(x.url) + '" target="_blank" rel="noopener">원문 보기</a></span>' +
        (x.company ? '<button type="button" class="tr-bt" data-tr-co="' + esc(x.company) + '" data-tr-hint="' + esc((RGN[x.rg] || "") + " " + (x.tag || "")) + '">이 회사 조회</button>' : "") + "</div></article>";
    }).join("");
    if (list.length > 2) h += '<button type="button" class="tr-more" data-tr-more>' + (TR.more ? "접기 ▴" : "더보기 (" + (list.length - 2) + "건) ▾") + "</button>";
    return h + "</section>";
  }
  function renderCo() {
    if (LK === "nw") return renderNw();
    var isApi = apiMode;
    var T = LKT[LK];
    var cos = (isApi ? apiList().filter(function (c) { return (c.kind || "co") === LK; }) : list(LK)).sort(function (a, b) { return String(b.requestedAt || "").localeCompare(String(a.requestedAt || "")); });
    var h = (LK === "co" && isApi ? trendsHtml() : "") + '<div class="co-ask nw-ask co-one"><input data-co-name enterkeyhint="search" placeholder="' + (LK === "co" ? (window.matchMedia && matchMedia("(max-width:700px)").matches ? "예: 미국에 있는 Securitize" : "예: 미국에 있는 Securitize, 블록체인 업체 람다256") : T.ph) + '">' + (LK === "co" ? "" : '<input data-co-hint placeholder="' + T.hint + '">') + '<button class="so-btn" data-co-req>조회</button></div>' + (LK === "co" ? '<p class="co-parse" data-co-parse hidden></p>' : "") +
      (isApi ? '<p class="so-small">‘조회’를 누르면 ' + T.intro + '를 보여줍니다(보통 30초~1분).' + (apiErr ? ' <b style="color:#b3261e">' + esc(apiErr) + "</b>" : "") + "</p>" :
      '<p class="so-small">' + T.intro + '가 표시됩니다.</p>');
    var SMP = window.GUIDE && GUIDE.nwSample;
    if (LK === "nw" && !isApi && SMP && !cos.some(function (c) { return pkey(c.name) === pkey(SMP.name); }))
      h += '<p class="so-small"><button class="so-mini pri" data-nw-sample>샘플 불러오기: ' + esc(SMP.name) + "</button> 공개 자료로 미리 조사해 둔 예시입니다.</p>";
    if (!cos.length) return h + '<div class="so-note">아직 조회한 ' + T.noun + '이 없습니다. 위에 ' + (LK === "nw" ? "기관명" : "회사명") + '을 넣고 \'조회 요청\'을 누르세요.</div>';
    if (!coSel || !cos.some(function (c) { return c._id === coSel; })) coSel = cos[0]._id;
    var selIdx = cos.map(function (c) { return c._id; }).indexOf(coSel);
    var shownCos = cos;
    var left = '<div class="so-list">' + shownCos.map(function (c) {
      var st = COST[c.status] || COST.queued;
      return '<div class="so-lw"><button class="so-li' + (c._id === coSel ? " on" : "") + '" data-co-sel="' + esc(c._id) + '"><b>' + esc(c.name) + '</b><span class="m">' + esc((c.result && c.result.country ? c.result.country + " · " : "") + ((c.result && c.result.oneLiner) || c.hint || "")) + '</span><span class="so-sc ' + st[1] + '">' + st[0] + "</span></button>" +
        (c.status === "working" ? "" : '<button class="so-x" data-co-del="' + esc(c._id) + '" title="삭제" aria-label="' + esc(c.name) + ' 삭제">×</button>') + "</div>";
    }).join("") + "" + "</div>";
    var selC = cos.filter(function (c) { return c._id === coSel; })[0];
    if (isApi && selC && selC.loading) apiGet(selC._id);
    return h + '<div class="so-two">' + left + '<div class="so-panel">' + coDetail(selC) + "</div></div>";
  }
  /* ---------- 네트워크 (VC·PE·금융기관) 상세 ----------
     result: { asOf, type, country, oneLiner, hq, founded, website, aum, focus, stages, regions,
       people:[{name,title,bio,isFounder}], deals:[{date,company,round,amount,role,note}],
       overlap:[{pf,note}], relation, watch:[..], sources:[{title,url}] } */
  /* 팀 기록: 미팅·연락·공동투자 논의 등을 날짜별로 계속 쌓아 두는 메모 (다시 조회해도 유지) */
  function notesOf(c) { return apiMode ? ((rows["nn-" + c._id] || {}).notes || []) : (c.notes || []); }
  function contactOf(c) { return (apiMode ? (rows["nn-" + c._id] || {}).contact : c.contact) || {}; }
  function saveContact(id, ct) {
    if (apiMode) { var d = stripLocal(rows["nn-" + id] || { kind: "nwnotes", ref: id, notes: [] }); d.kind = "nwnotes"; d.ref = id; d.contact = ct; write("nn-" + id, d); return; }
    var o = stripLocal(rows[id]); o.contact = ct; write(id, o);
  }
  function contactFields(ct, person) {
    ct = ct || {};
    return (person ? "" : '<label>담당자<input data-nwc="name" value="' + esc(ct.name || "") + '" placeholder="이름 · 직함"></label>') +
      '<label>이메일<input type="email" data-nwc="email" value="' + esc(ct.email || "") + '" placeholder="name@example.com"></label>' +
      '<label>연락처<input type="tel" data-nwc="phone" value="' + esc(ct.phone || "") + '" placeholder="전화번호"></label>';
  }
  function readContact(scope) { var o = {}; scope.querySelectorAll("[data-nwc]").forEach(function (el) { o[el.getAttribute("data-nwc")] = el.value.trim(); }); return o; }
  function nwContactHtml(c) {
    if (c.loading || c._preview || String(c._id).charAt(0) === "p" && apiPending[c._id]) return "";
    var ct = contactOf(c), person = isPerson(c);
    return '<div class="co-sec nw-ct"><h5>연락처 <small class="m" style="font-weight:500">팀 전용 · 정보를 업데이트해도 유지됩니다</small></h5><div class="nw-ct-f">' + contactFields(ct, person) +
      '<button class="so-btn" data-nwc-save="' + esc(c._id) + '">저장</button></div></div>';
  }
  function saveNotes(id, notes) {
    if (apiMode) { var d0 = stripLocal(rows["nn-" + id] || {}); d0.kind = "nwnotes"; d0.ref = id; d0.notes = notes; write("nn-" + id, d0); return; }
    var o = stripLocal(rows[id]); o.notes = notes; write(id, o);
  }
  function nwNotes(c) {
    if (c.loading || String(c._id).charAt(0) === "p" && apiPending[c._id]) return "";
    var notes = notesOf(c).slice().sort(function (a, b) { return String(b.date || "").localeCompare(String(a.date || "")) || String(b.at || "").localeCompare(String(a.at || "")); });
    var today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    return '<div class="co-sec nw-log"><h5>팀 기록 <small class="m" style="font-weight:500">미팅·연락·공동투자 논의 등 · 정보를 업데이트해도 유지됩니다</small></h5>' +
      '<div class="nw-add"><input type="date" data-nw-date value="' + today + '"><select data-nw-type><option>미팅</option><option>연락</option><option>공동투자</option><option>소개</option><option>메모</option></select>' +
      '<textarea data-nw-text placeholder="예: 파트너 OOO와 첫 미팅, 아시아 RWA 딜 공동투자 관심 표명"></textarea><button class="so-btn" data-nw-add="' + esc(c._id) + '">기록 추가</button></div>' +
      (notes.length ? '<ul class="nw-list">' + notes.map(function (n) {
        return '<li><div class="nw-meta"><b>' + esc(n.date || "") + '</b> <span class="so-sc">' + esc(n.type || "메모") + '</span><button class="so-mini" data-nw-del="' + esc(c._id) + '" data-nw-nid="' + esc(n.id) + '">삭제</button></div><p>' + esc(n.text) + "</p></li>";
      }).join("") + "</ul>" : '<p class="m">아직 기록이 없습니다.</p>') + "</div>";
  }
  function personDetail(c, head, acts) {
    var r = c.result || {};
    var pfNames = list("pf").map(function (p) { return pkey(p.name).replace(/(inc|llc|ltd|pte|corp|주식회사|주)$/g, ""); }).filter(function (n) { return n.length > 2; });
    function isPf(name) { var k = pkey(name); return pfNames.some(function (n) { return k.indexOf(n) >= 0 || n.indexOf(k) >= 0 && k.length > 2; }); }
    var edu = (r.education || []).filter(function (e) { return e && e.school; });
    var facts = [["현재 직함", [r.currentTitle, r.currentOrg].filter(Boolean).join(" · ")], ["국가", r.country], ["관련 사이트", r.website ? link(r.website, r.website.replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/$/, "")) : ""]].filter(function (x) { return x[1]; });
    var career = (r.career || []).filter(function (x) { return x && (x.org || x.title); });
    var cos = (r.companies || []).filter(function (x) { return x && x.name; });
    return head +
      (facts.length ? '<dl class="co-facts nw-pf">' + facts.map(function (x) { return "<div><dt>" + x[0] + "</dt><dd>" + (x[0] === "관련 사이트" ? x[1] : esc(x[1])) + "</dd></div>"; }).join("") + "</dl>" : "") +
      '<div class="co-sec"><h5>프로필</h5>' + (r.profile ? "<p>" + esc(r.profile) + "</p>" : '<p class="m">확인된 정보 없음</p>') + "</div>" +
      '<div class="co-sec"><h5>출신 학교</h5>' + (edu.length ? '<ul class="nw-edu">' + edu.map(function (e) { return "<li><b>" + esc(e.school) + "</b>" + (e.degree || e.year ? ' <span class="m">' + esc([e.degree, e.year].filter(Boolean).join(" · ")) + "</span>" : "") + "</li>"; }).join("") + "</ul>" : '<p class="m">공개된 학력 정보 없음</p>') + "</div>" +
      '<div class="co-sec"><h5>경력</h5>' + (career.length ? '<ol class="nw-career">' + career.map(function (x) { return '<li><span class="nw-per">' + esc(x.period || "") + "</span><div><b>" + esc(x.org || "") + "</b>" + (x.title ? ' <span class="m">' + esc(x.title) + "</span>" : "") + (x.note ? '<div class="m">' + esc(x.note) + "</div>" : "") + "</div></li>"; }).join("") + "</ol>" : '<p class="m">확인된 경력 없음</p>') + "</div>" +
      '<div class="co-sec"><h5>관련 회사</h5>' + (cos.length ? '<div class="tbl-wrap"><table class="co-deals"><thead><tr><th>회사</th><th>관계</th><th>시기</th><th>내용</th></tr></thead><tbody>' +
        cos.map(function (x) { return "<tr><td><b>" + esc(x.name) + "</b>" + (isPf(x.name) ? ' <span class="so-sc go">보유사</span>' : "") + "</td><td>" + esc(x.relation || "") + "</td><td>" + esc(x.period || "") + "</td><td>" + esc(x.note || "") + "</td></tr>"; }).join("") +
        "</tbody></table></div>" : '<p class="m">확인된 회사 없음</p>') + "</div>" +
      ((r.overlap || []).length ? '<div class="co-sec"><h5>당사 포트폴리오와의 접점</h5><div class="co-syn">' + r.overlap.map(function (o) { return '<div><span class="so-sc go">보유사</span><b>' + esc(o.pf) + "</b><span>" + esc(o.note || "") + "</span></div>"; }).join("") + "</div></div>" : "") +
      (r.relation ? '<div class="co-sec"><h5>당사와의 접점</h5><p>' + esc(r.relation) + "</p></div>" : "") +
      ((r.watch || []).length ? '<div class="co-sec"><h5>확인할 점</h5><ul>' + r.watch.map(function (w) { return "<li>" + esc(w) + "</li>"; }).join("") + "</ul></div>" : "") +
      ((r.sources || []).length ? '<div class="co-sec co-src"><h5>출처</h5><ol>' + r.sources.map(function (x) { return "<li>" + link(x.url, x.title || x.url) + "</li>"; }).join("") + "</ol></div>" : "") +
      '<p class="so-small">조사 시점 ' + esc(r.asOf || (c.updatedAt || "").slice(0, 10)) + " · 웹에 공개된 직업 정보만 모았습니다. 동명이인이 섞였을 수 있으니 출처를 확인하세요.</p>" + (c._preview ? "" : nwContactHtml(c) + nwNotes(c) + acts);
  }
  function nwDetail(c) {
    var st = COST[c.status] || COST.queued, r = c.result || {}, isApi = apiMode;
    if (c.loading) return '<div class="so-note">불러오는 중…</div>';
    var acts = c.status === "working" ? "" : '<div class="so-acts"><button class="so-mini" data-co-rerun="' + esc(c._id) + '">정보 업데이트</button>' + (apiMode ? '<button class="so-mini" data-nw-as="' + (isPerson(c) ? "org" : "person") + '" data-id="' + esc(c._id) + '">' + (isPerson(c) ? "기관으로 다시 조회" : "인물로 다시 조회") + "</button>" : "") + '<button class="so-mini" data-co-del="' + esc(c._id) + '">목록에서 삭제</button></div>';
    var head = '<div class="so-ph"><div><h4>' + (isPerson(c) ? '<span class="so-sc nw-pt">인물</span>' : '<span class="so-sc nw-pt nw-ot">기관</span>') + esc(c.name) + (!isPerson(c) && r.type ? ' <span class="so-sc">' + esc(r.type) + "</span>" : "") + "</h4>" + (r.oneLiner ? '<span class="m">' + esc(r.oneLiner) + "</span>" : "") + '</div><span class="so-sc ' + st[1] + '">' + st[0] + "</span></div>";
    if (c.status !== "done") {
      var msg = c.status === "error" ? "조사하지 못했습니다" + (c.error ? ": " + esc(c.error) : "") + ". 정보 업데이트 버튼을 누르면 대부분 해결됩니다. 이름이 같은 다른 대상이 섞이면 구분용 메모(국가·소속·홈페이지)를 보강하세요." :
        c.status === "working" ? (isApi ? '<span class="so-spin"></span>Claude가 웹에서 조사하고 있습니다. 보통 30초~1분 걸립니다.' : "Claude가 조사하고 있습니다.") :
        "조사 대기 중입니다. 다음 처리 시간(매시 정각 전후)에 채워집니다.";
      return head + '<div class="so-note">' + msg + (c.hint ? "<br>메모: " + esc(c.hint) : "") + "</div>" + (c._preview ? "" : nwContactHtml(c) + nwNotes(c) + acts);
    }
    if (isPerson(c)) return personDetail(c, head, acts);
    var facts = [["국가", r.country], ["본사", r.hq], ["투자 분야", r.focus], ["투자 지역", r.regions], ["홈페이지", r.website ? link(r.website, r.website.replace(/^https:\/\//, "")) : ""]].filter(function (x) { return x[1]; });
    var pfNames = list("pf").map(function (p) { return pkey(p.name).replace(/(inc|llc|ltd|pte|corp|주식회사|주)$/g, ""); }).filter(function (n) { return n.length > 2; });
    function isPf(name) { var k = pkey(name); return pfNames.some(function (n) { return k.indexOf(n) >= 0 || n.indexOf(k) >= 0 && k.length > 2; }); }
    var people = (r.people || []).filter(function (p) { return p && p.name; });
    return head +
      (facts.length ? '<dl class="co-facts">' + facts.map(function (x) { return "<div><dt>" + x[0] + "</dt><dd>" + (x[0] === "홈페이지" ? x[1] : esc(x[1])) + "</dd></div>"; }).join("") + "</dl>" : "") +
      '<div class="co-sec"><h5>핵심 파트너</h5>' + (people.length ? people.map(function (p) { return person(p, "Partner"); }).join("") : '<p class="m">확인된 정보 없음</p>') + "</div>" +
      '<div class="co-sec"><h5>주요 딜</h5>' + ((r.deals || []).length ? '<div class="tbl-wrap"><table class="co-deals"><thead><tr><th>시기</th><th>투자 기업</th><th>라운드</th><th>규모</th><th>역할</th></tr></thead><tbody>' +
        r.deals.map(function (d) { return "<tr><td>" + esc(d.date || "") + "</td><td><b>" + esc(d.company || "") + "</b>" + (isPf(d.company) ? ' <span class="so-sc go">보유사</span>' : "") + (d.note ? '<div class="m">' + esc(d.note) + "</div>" : "") + "</td><td>" + esc(d.round || "") + "</td><td>" + esc(d.amount || "") + "</td><td>" + esc(d.role || "") + "</td></tr>"; }).join("") +
        "</tbody></table></div>" : '<p class="m">확인된 딜 없음</p>') + "</div>" +
      ((r.overlap || []).length ? '<div class="co-sec"><h5>당사 포트폴리오와 겹치는 투자</h5><div class="co-syn">' + r.overlap.map(function (o) { return '<div><span class="so-sc go">보유사</span><b>' + esc(o.pf) + "</b><span>" + esc(o.note || "") + "</span></div>"; }).join("") + "</div></div>" : "") +
      (r.relation ? '<div class="co-sec"><h5>당사와의 협력 포인트</h5><p>' + esc(r.relation) + "</p></div>" : "") +
      ((r.watch || []).length ? '<div class="co-sec"><h5>확인할 점</h5><ul>' + r.watch.map(function (w) { return "<li>" + esc(w) + "</li>"; }).join("") + "</ul></div>" : "") +
      ((r.sources || []).length ? '<div class="co-sec co-src"><h5>출처</h5><ol>' + r.sources.map(function (x) { return "<li>" + link(x.url, x.title || x.url) + "</li>"; }).join("") + "</ol></div>" : "") +
      '<p class="so-small">조사 시점 ' + esc(r.asOf || (c.updatedAt || "").slice(0, 10)) + " · 웹 공개 자료 기준이며, 투자 DB마다 딜 금액·역할 표기가 다를 수 있습니다.</p>" + (c._preview ? "" : nwContactHtml(c) + nwNotes(c) + acts);
  }
  /* CEO와 창업자가 같은 사람이면 한 번만, 다르면 Founder를 따로 표기 */
  function pkey(n) { return String(n || "").toLowerCase().replace(/[\s.()·,]/g, ""); }
  function person(p, tag) {
    return '<div class="co-person"><p><span class="so-sc">' + tag + "</span> <b>" + esc(p.name) + "</b>" + (p.title ? ' <span class="m">' + esc(p.title) + "</span>" : "") + "</p>" + (p.bio ? "<p>" + esc(p.bio) + "</p>" : "") + "</div>";
  }
  function people(ceo, founders) {
    ceo = ceo || {}; founders = (founders || []).filter(function (f) { return f && f.name; });
    var ck = pkey(ceo.name), out = "";
    var ceoIsFounder = !!ck && founders.some(function (f) { return pkey(f.name) === ck || f.isCeo; });
    if (ceo.name) out += person(ceo, ceoIsFounder ? "CEO · Founder" : "CEO");
    founders.filter(function (f) { return pkey(f.name) !== ck && !(f.isCeo && ceo.name); }).forEach(function (f) { out += person(f, "Founder"); });
    return out || '<p class="m">확인된 정보 없음</p>';
  }
  /* 당사 사업 연계성: 신사업(디지털 자산·AI·블록체인·Web3) + 고유 증권 비즈니스 */
  var BF_ORDER = ["디지털 자산", "AI", "블록체인", "Web3", "증권 비즈니스"];
  function bizFitHtml(r) {
    var bf = r.bizFit, LV = { "높음": "go", "중간": "mid", "낮음": "", "없음": "no" };
    if (!bf || (!bf.summary && !(bf.items || []).length)) return '<div class="co-sec"><h5>당사 사업 연계성</h5><p class="m">이 조회에는 아직 없습니다. \'다시 조회\'를 누르면 다음 처리 때 채워집니다.</p></div>';
    var items = (bf.items || []).slice().sort(function (a, b) { var ia = BF_ORDER.indexOf(a.area), ib = BF_ORDER.indexOf(b.area); return (ia < 0 ? 9 : ia) - (ib < 0 ? 9 : ib); });
    return '<div class="co-sec"><h5>당사 사업 연계성</h5>' + (bf.summary ? "<p>" + esc(bf.summary) + "</p>" : "") +
      (items.length ? '<div class="co-syn co-fit">' + items.map(function (x) { return '<div><span class="so-sc ' + (LV[x.level] || "") + '">' + esc(x.level || "") + "</span><b>" + esc(x.area) + "</b><span>" + esc(x.how || "") + (x.next ? '<em class="co-next">다음 단계: ' + esc(x.next) + "</em>" : "") + "</span></div>"; }).join("") + "</div>" : "") + "</div>";
  }
  function coDetail(c) {
    if (LK === "nw") return nwDetail(c);
    var st = COST[c.status] || COST.queued, r = c.result || {};
    var isApi = apiMode;
    var acts = c.status === "working" ? "" : '<div class="so-acts"><button class="so-mini" data-co-rerun="' + esc(c._id) + '">다시 조회</button>' + (c.loading ? "" : '<button class="so-mini pri" data-co-deal="' + esc(c._id) + '">투자 맵에 후보로 추가</button>') + '<button class="so-mini" data-co-del="' + esc(c._id) + '">삭제</button></div>';
    if (c.loading) return '<div class="so-note">불러오는 중…</div>';
    var head = '<div class="so-ph"><div><h4>' + esc(c.name) + "</h4>" + (r.oneLiner ? '<span class="m">' + esc(r.oneLiner) + "</span>" : "") + '</div><span class="so-sc ' + st[1] + '">' + st[0] + "</span></div>";
    if (c.status !== "done") {
      var msg = c.status === "error" ? "조사하지 못했습니다" + (c.error ? ": " + esc(c.error) : "") + ". 다시 조회 버튼을 누르면 대부분 해결됩니다. 이름이 같은 다른 회사가 섞이면 구분용 메모(국가·홈페이지)를 보강하세요." :
        c.status === "working" ? (isApi ? '<span class="so-spin"></span>Claude가 웹에서 조사하고 있습니다. 보통 1~2분 걸립니다. 화면이 꺼지거나 다른 앱에 다녀와도 서버가 조사를 마치면 자동으로 불러옵니다.' + (c.note ? '<br>' + esc(c.note) : '') : "Claude가 조사하고 있습니다.") : "조사 대기 중입니다. 다음 처리 시간(매시 정각 전후)에 채워집니다.";
      return head + '<div class="so-note">' + msg + (c.hint ? "<br>메모: " + esc(c.hint) : "") + "</div>" + acts;
    }
    var facts = [["본사", r.hq], ["설립", r.founded], ["단계", r.stage], ["누적 투자·밸류", r.funding], ["홈페이지", r.website ? link(r.website, r.website.replace(/^https:\/\//, "")) : ""]].filter(function (x) { return x[1]; });
    var ceo = r.ceo || {};
    var LV = { "높음": "go", "중간": "mid", "낮음": "" };
    return head +
      (facts.length ? '<dl class="co-facts">' + facts.map(function (x) { return "<div><dt>" + x[0] + "</dt><dd>" + (x[0] === "홈페이지" ? x[1] : esc(x[1])) + "</dd></div>"; }).join("") + "</dl>" : "") +
      '<div class="co-sec"><h5>CEO / Founder</h5>' + people(ceo, r.founders) + "</div>" +
      '<div class="co-sec"><h5>최근 1년 기사 요약</h5>' + (r.newsSummary ? "<p>" + esc(r.newsSummary) + "</p>" : ((r.news || []).length ? '<p class="m">아래 기사 출처를 확인하세요.</p>' : '<p class="m">최근 1년 내 확인된 기사 없음</p>')) + "</div>" +
      bizFitHtml(r) +
      '<div class="co-sec"><h5>보유 기업과의 시너지 <small class="m" style="font-weight:500">피투자사 × 조회 기업 × 한화투자증권</small></h5>' + (r.synergySummary ? "<p>" + esc(r.synergySummary) + "</p>" : "") +
        ((r.synergy || []).length ? '<div class="co-syn">' + r.synergy.map(function (x) { return '<div><span class="so-sc ' + (LV[x.level] || "") + '">' + esc(x.level || "") + "</span><b>" + esc(x.pf) + "</b><span>" + esc(x.how || "") + (x.next ? '<em class="co-next">다음 단계: ' + esc(x.next) + "</em>" : "") + "</span></div>"; }).join("") + "</div>" : "") + "</div>" +
      ((r.watch || []).length ? '<div class="co-sec"><h5>확인할 점</h5><ul>' + r.watch.map(function (w) { return "<li>" + esc(w) + "</li>"; }).join("") + "</ul></div>" : "") +
      ((r.news || []).length ? '<div class="co-sec co-src"><h5>기사 출처</h5><ol>' + r.news.map(function (n) { return "<li>" + link(n.url, n.title) + ' <span class="m">' + esc([n.source, n.date].filter(Boolean).join(" · ")) + "</span></li>"; }).join("") + "</ol></div>" : "") +
      ((r.sources || []).length ? '<div class="co-sec co-src"><h5>출처</h5><ol>' + r.sources.map(function (x) { return "<li>" + link(x.url, x.title || x.url) + "</li>"; }).join("") + "</ol></div>" : "") +
      '<p class="so-small">조사 시점 ' + esc(r.asOf || (c.updatedAt || "").slice(0, 10)) + " · 웹 공개 자료 기준이며 비상장사 정보는 틀리거나 빠질 수 있습니다. 투자 검토에는 원문과 회사 자료로 확인하세요.</p>" + acts;
  }

  /* ---------- ③ 1차 스크리닝 ---------- */
  var CRIT = [
    ["strat", "전략 적합성", 30, "당사 신사업(디지털자산, Web3, 금융 AI 등)과 어떻게 연결되는지 설명할 수 있는가"],
    ["team", "팀", 20, "창업자·핵심 인력의 실행력, 업계 경험, 기술력"],
    ["market", "시장·성장성", 20, "시장 크기, 성장률, 경쟁 구도에서의 위치"],
    ["reg", "규제·실행 리스크", 15, "5 = 리스크 낮음. 금산법·외국환·가상자산 인허가, 지배구조 이슈"],
    ["collab", "협업 가능성", 15, "포트폴리오·당사 사업과 실제 협업(채널, 상품, 기술)이 가능한가"]
  ];
  function scoreOf(d) {
    var s = d.score || {}, done = CRIT.every(function (c) { return +s[c[0]] >= 1; });
    var total = Math.round(CRIT.reduce(function (a, c) { return a + c[2] * (+s[c[0]] || 0) / 5; }, 0));
    var verdict = total >= 70 ? "Go" : total >= 55 ? "추가 검토" : "No-go", cls = total >= 70 ? "go" : total >= 55 ? "mid" : "no";
    return { done: done, total: total, verdict: verdict, cls: cls, any: CRIT.some(function (c) { return +s[c[0]] >= 1; }) };
  }
  var scrSel = null;
  function renderScr(deals) {
    var ds = deals.filter(function (d) { return d.status !== "drop"; }).sort(function (a, b) { return String(a.name).localeCompare(String(b.name)); });
    if (!ds.length) return '<div class="so-note">스크리닝할 후보가 없습니다. ② 딜 파이프라인이나 ① 투자 맵에서 후보 기업을 먼저 추가하세요.</div>';
    if (!scrSel || !rows[scrSel] || rows[scrSel].kind !== "deal") scrSel = ds[0]._id;
    var d = rows[scrSel], s = d.score || {}, sc = scoreOf(d);
    var left = '<div class="so-list">' + ds.map(function (x) {
      var k = scoreOf(x);
      return '<button class="so-li' + (x._id === scrSel ? " on" : "") + '" data-so-scr="' + esc(x._id) + '"><b>' + esc(x.name) + '</b><span class="m">' + esc(STN[x.status] || "") + "</span>" + (k.done ? '<span class="so-sc ' + k.cls + '">' + k.total + "점</span>" : k.any ? '<span class="so-sc">작성 중</span>' : "") + "</button>";
    }).join("") + "</div>";
    var right = '<div class="so-panel"><div class="so-ph"><div><h4>' + esc(d.name) + '</h4><span class="m">' + esc([d.country, SUB[d.area] ? SUB[d.area].name : "", d.stage, STN[d.status]].filter(Boolean).join(" · ")) + "</span></div>" +
      '<div class="so-total ' + (sc.done ? sc.cls : "") + '"><b>' + (sc.any ? sc.total : "–") + '</b><span>/ 100</span><em>' + (sc.done ? sc.verdict : "모든 항목을 매기면 판정") + "</em></div></div>" +
      CRIT.map(function (c) {
        return '<div class="so-crit"><div><b>' + esc(c[1]) + ' <small>가중치 ' + c[2] + "%</small></b><span class=\"m\">" + esc(c[3]) + '</span></div><div class="so-seg">' + [1, 2, 3, 4, 5].map(function (v) {
          return '<button data-so-sv="' + c[0] + '" data-v="' + v + '" class="' + (+s[c[0]] === v ? "on" : "") + '">' + v + "</button>";
        }).join("") + "</div></div>";
      }).join("") +
      '<label class="so-memo">판단 근거·메모<textarea data-so-scnote placeholder="점수의 근거, 확인이 더 필요한 사항">' + esc(d.scoreNote || "") + "</textarea></label>" +
      '<div class="so-acts"><button class="so-btn ghost" data-so-memo-copy>초도 검토 메모 복사</button>' + (sc.done && sc.verdict === "Go" && d.status !== "first" && d.status !== "review" ? '<button class="so-btn" data-so-promote>진행 상태를 \'초도 보고\'로</button>' : "") + '<button class="so-btn ghost" data-so-open="' + esc(d._id) + '">후보 정보 수정</button></div>' +
      '<p class="so-small">판정 기준: 70점 이상 Go · 55~69점 추가 검토 · 55점 미만 No-go. 점수는 내부 논의용 초안이며, 최종 판단은 초도 보고에서 합니다.</p></div>';
    return '<div class="so-two">' + left + right + "</div>";
  }
  function memoText(d) {
    var sc = scoreOf(d), s = d.score || {};
    return ["[초도 검토 메모] " + d.name, "",
      "1. 회사 개요 및 소싱 경로", "- 국가/분야/단계: " + [d.country, SUB[d.area] ? SUB[d.area].name : "", d.stage].filter(Boolean).join(" / "), "- 소싱 경로: " + (d.source || "-"), "",
      "2. 연계 신사업 및 전략적 근거", "- " + (d.link || "-"), "",
      "3. 투자 조건 개요", "- 최근 라운드·밸류: " + (d.round || "-"), "",
      "4. 1차 스크리닝", CRIT.map(function (c) { return "- " + c[1] + " (" + c[2] + "%): " + (s[c[0]] ? s[c[0]] + "/5" : "미평가"); }).join("\n"),
      "- 합계: " + (sc.any ? sc.total + "점" : "-") + (sc.done ? " → " + sc.verdict : ""), "- 근거: " + (d.scoreNote || "-"), "",
      "5. 결론 및 다음 단계", "- " + (sc.done ? sc.verdict : "판정 전") + (d.next ? " / 다음 할 일: " + d.next : "") + (d.owner ? " / 담당: " + d.owner : "")].join("\n");
  }
  function copyText(t) {
    var done = function () { flash("복사했습니다"); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, fallback); else fallback();
    function fallback() { var ta = document.createElement("textarea"); ta.value = t; document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); done(); } catch (e) { window.prompt("복사하세요", t); } ta.remove(); }
  }
  function flash(msg) { var old = document.querySelector(".so-flash"); if (old) old.remove(); var f = document.createElement("div"); f.className = "so-flash"; f.textContent = msg; document.body.appendChild(f); setTimeout(function () { f.remove(); }, 1600); }

  /* ---------- ④ 포트폴리오 네트워크 ---------- */
  var REL = ["공동투자자", "파트너", "고객사", "생태계 참여사", "기타"];
  var netSel = null;
  function norm(n) { return String(n || "").toLowerCase().replace(/[\s.,()㈜]|inc|llc|ltd|pte|주식회사/g, ""); }
  function renderNet(pfs) {
    if (!pfs.length) return '<div class="so-note">보유 기업이 없습니다. ① 투자 맵에서 먼저 등록하세요.</div>';
    var nets = list("net");
    var sorted = pfs.slice().sort(function (a, b) { return String(a.name).localeCompare(String(b.name)); });
    if (!netSel || !rows[netSel]) netSel = sorted[0]._id;
    /* entities linked to 2+ portfolio companies */
    var by = {}; nets.forEach(function (n) { var k = norm(n.name); if (!k) return; (by[k] = by[k] || { name: n.name, pfs: {} }).pfs[n.pf] = 1; });
    var hubs = Object.keys(by).map(function (k) { return by[k]; }).filter(function (x) { return Object.keys(x.pfs).length >= 2; })
      .sort(function (a, b) { return Object.keys(b.pfs).length - Object.keys(a.pfs).length; });
    var dealNames = {}; list("deal").forEach(function (d) { dealNames[norm(d.name)] = 1; });
    var left = '<div class="so-list">' + sorted.map(function (p) {
      var c = nets.filter(function (n) { return n.pf === p._id; }).length;
      return '<button class="so-li' + (p._id === netSel ? " on" : "") + '" data-so-net="' + esc(p._id) + '"><b>' + esc(p.name) + '</b><span class="m">' + esc(SUB[p.area] ? SUB[p.area].name : "") + "</span>" + (c ? '<span class="so-sc">' + c + "</span>" : "") + "</button>";
    }).join("") + "</div>";
    var mine = nets.filter(function (n) { return n.pf === netSel; });
    var right = '<div class="so-panel">' +
      (hubs.length ? '<div class="so-hub"><b>여러 보유사와 연결된 곳</b> ' + hubs.slice(0, 12).map(function (x) { return '<span class="so-chip deal">' + esc(x.name) + " · " + Object.keys(x.pfs).length + "개사</span>"; }).join("") + "</div>" : "") +
      "<h4>" + esc(rows[netSel].name) + ' <small class="m">의 네트워크</small></h4>' +
      '<p class="so-small">보유사의 공동투자자, 파트너, 고객사, 생태계 참여사를 적어 두면 검증된 네트워크에서 후보를 찾을 수 있습니다. 여러 보유사와 겹치는 곳은 위에 따로 모입니다.</p>' +
      '<div class="so-netadd"><select data-so-nrel>' + REL.map(function (r) { return "<option>" + r + "</option>"; }).join("") + '</select><input data-so-nname placeholder="회사·기관명"><input data-so-nmemo placeholder="메모 (예: 시리즈B 리드, 토큰화 파트너)"><button class="so-btn" data-so-nadd>추가</button></div>' +
      (mine.length ? REL.map(function (r) {
        var items = mine.filter(function (n) { return (n.rel || "기타") === r; }); if (!items.length) return "";
        return '<div class="so-relg"><h5>' + r + " <span class=\"m\">" + items.length + "</span></h5>" + items.map(function (n) {
          var isDeal = dealNames[norm(n.name)];
          return '<div class="so-nrow"><div><b>' + esc(n.name) + "</b>" + (n.memo ? ' <span class="m">' + esc(n.memo) + "</span>" : "") + "</div><div>" +
            (isDeal ? '<span class="so-sc go">후보 등록됨</span>' : '<button class="so-mini" data-so-n2d="' + esc(n._id) + '">후보로 올리기</button>') + ' <button class="so-mini" data-so-ndel="' + esc(n._id) + '">삭제</button></div></div>';
        }).join("") + "</div>";
      }).join("") : '<p class="so-small">아직 등록된 네트워크가 없습니다.</p>') + "</div>";
    return '<div class="so-two">' + left + right + "</div>";
  }

  /* ---------- ⑤ 시그널 ---------- */
  var SIGST = [["new", "새 시그널"], ["seen", "검토함"], ["promoted", "후보 전환"], ["pass", "넘김"]];
  var sigFilter = "new", sampleNs = null;
  function renderSig() {
    var sigs = list("sig").sort(function (a, b) { return String(b.updatedAt || "").localeCompare(String(a.updatedAt || "")); });
    var cnt = {}; sigs.forEach(function (x) { cnt[x.status || "new"] = (cnt[x.status || "new"] || 0) + 1; });
    var shown = sigs.filter(function (x) { return (x.status || "new") === sigFilter; });
    var h = '<div class="so-bar"><div class="so-seg">' + SIGST.map(function (s) { return '<button data-so-sigf="' + s[0] + '" class="' + (sigFilter === s[0] ? "on" : "") + '">' + s[1] + " " + (cnt[s[0]] || 0) + "</button>"; }).join("") +
      '</div><span class="sp"></span><button class="so-btn" data-so-sigadd>+ 시그널 추가</button></div>' +
      '<p class="so-small">투자유치 뉴스, 데모데이·액셀러레이터 발표, 규제 샌드박스 지정 소식 등을 붙여넣으면 AI가 회사·국가·분야·단계를 정리합니다. 쓸 만한 건 \'후보로 올리기\'로 파이프라인에 넘깁니다.</p>';
    if (!shown.length) return h + '<div class="so-note">' + (sigs.length ? "이 상태의 시그널이 없습니다." : "아직 시그널이 없습니다. '+ 시그널 추가'로 뉴스나 발표 자료를 붙여넣어 보세요.") + "</div>";
    return h + '<div class="so-sigs">' + shown.map(function (x) {
      var url = /^https:\/\//.test(x.url || "") ? x.url : "";
      return '<div class="so-sig"><div class="so-sigh"><b>' + esc(x.company || x.title || "(제목 없음)") + "</b><span class=\"m\">" + esc([x.country, SUB[x.area] ? SUB[x.area].name : "", x.stage, x.date].filter(Boolean).join(" · ")) + "</span></div>" +
        (x.title && x.company ? '<div class="m">' + esc(x.title) + "</div>" : "") + (x.summary ? "<p>" + esc(x.summary) + "</p>" : "") + (x.fit ? '<p class="so-fit">↳ ' + esc(x.fit) + "</p>" : "") +
        '<div class="so-acts">' + (url ? '<a class="so-mini" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">원문</a>' : "") +
        (x.status !== "promoted" ? '<button class="so-mini pri" data-so-s2d="' + esc(x._id) + '">후보로 올리기</button>' : "") +
        (x.status === "new" ? '<button class="so-mini" data-so-sst="seen" data-so-id="' + esc(x._id) + '">검토함</button>' : "") +
        (x.status !== "pass" ? '<button class="so-mini" data-so-sst="pass" data-so-id="' + esc(x._id) + '">넘김</button>' : '<button class="so-mini" data-so-sst="new" data-so-id="' + esc(x._id) + '">되돌리기</button>') +
        '<button class="so-mini" data-so-sdel="' + esc(x._id) + '">삭제</button></div></div>';
    }).join("") + "</div>";
  }
  function sigForm() {
    var back = document.createElement("div"); back.className = "so-back";
    var F = [["company", "회사명"], ["title", "제목"], ["url", "원문 링크 (https://)"], ["date", "날짜"], ["country", "국가", "country"], ["area", "분야", "area"], ["stage", "단계·라운드"], ["summary", "요약", "ta"], ["fit", "당사 연계 포인트", "ta"]];
    var areaOpts = '<option value="">선택</option>' + AREAS.map(function (a) { return '<optgroup label="' + esc(a.name) + '">' + a.subs.map(function (s) { return '<option value="' + s[0] + '">' + esc(s[1]) + "</option>"; }).join("") + "</optgroup>"; }).join("");
    back.innerHTML = '<div class="so-form" role="dialog" aria-modal="true"><h3>시그널 추가</h3>' +
      '<label class="so-paste">뉴스·발표 붙여넣기<textarea data-so-raw placeholder="기사 제목, 링크, 본문 일부를 그대로 붙여넣으세요"></textarea></label>' +
      '<div class="so-acts" style="margin:0 0 12px"><button class="so-btn" data-so-ai>AI로 정리</button><span class="so-small" data-so-aimsg></span></div>' +
      F.map(function (f) {
        var inp = f[2] === "country" ? '<select name="country"><option value="">선택</option>' + COUNTRIES.map(function (c) { return "<option>" + c + "</option>"; }).join("") + "</select>" :
          f[2] === "area" ? '<select name="area">' + areaOpts + "</select>" : f[2] === "ta" ? '<textarea name="' + f[0] + '"></textarea>' : '<input name="' + f[0] + '">';
        return "<label>" + esc(f[1]) + inp + "</label>";
      }).join("") +
      '<div class="acts"><span></span><span><button class="so-btn ghost" data-so-close>취소</button> <button class="so-btn" data-so-sigsave>저장</button></span></div></div>';
    document.body.appendChild(back);
    back.querySelector("[data-so-raw]").focus();
    var ctl = null;
    back.addEventListener("click", function (e) {
      if (e.target === back || e.target.closest("[data-so-close]")) { if (ctl) ctl.abort(); back.remove(); return; }
      if (e.target.closest("[data-so-ai]")) {
        var raw = back.querySelector("[data-so-raw]").value.trim(), msg = back.querySelector("[data-so-aimsg]");
        if (!raw) { msg.textContent = "먼저 내용을 붙여넣으세요."; return; }
        msg.textContent = "정리 중…";
        var getS = sampleNs ? Promise.resolve(sampleNs) : window.claude.use("sample");
        Promise.resolve(getS).then(function (sm) {
          if (!sm) throw { code: "not_granted" };
          sampleNs = sm; ctl = new AbortController();
          var keys = Object.keys(SUB).map(function (k) { return k + "=" + SUB[k].area + " > " + SUB[k].name; }).join("; ");
          var prompt = "You extract a startup deal-sourcing signal from pasted news for a Korean securities firm's strategic investment team (focus: digital assets, tokenization, digital banking/payments, financial AI).\n" +
            "Use ONLY facts stated in the text; leave a field empty if not stated. Write summary and fit in Korean (1-2 sentences each). fit = how this company could connect to a securities firm's digital-asset / tokenized-securities / financial-AI business; say '판단 근거 부족' if unclear.\n" +
            "area must be one key from: " + keys + "; use other if none fits.\ncountry must be one of: " + COUNTRIES.join(", ") + ".\n" +
            'Return ONLY JSON: {"company":"","title":"","url":"","date":"YYYY-MM-DD or empty","country":"","area":"","stage":"","summary":"","fit":""}\n\nTEXT:\n' + raw.slice(0, 8000);
          return sm(prompt, { signal: ctl.signal, modelTier: "quick" });
        }).then(function (res) {
          var t = res && res.text ? res.text : "", m = t.match(/\{[\s\S]*\}/), o = m ? JSON.parse(m[0]) : null;
          if (!o) throw { message: "결과를 읽지 못했습니다" };
          F.forEach(function (f) { var el = back.querySelector('[name="' + f[0] + '"]'); if (el && o[f[0]] != null && o[f[0]] !== "") el.value = String(o[f[0]]); });
          msg.textContent = "정리했습니다. 내용을 확인하고 저장하세요.";
        }).catch(function (err) {
          msg.textContent = err && err.code === "not_granted" ? "AI 정리를 쓸 수 없습니다. 칸을 직접 채워 주세요." : err && err.code === "rate_limited" ? "잠시 후 다시 시도하세요." : "정리하지 못했습니다. 칸을 직접 채워 주세요.";
        });
        return;
      }
      if (e.target.closest("[data-so-sigsave]")) {
        var o = { kind: "sig", status: "new" };
        back.querySelectorAll("[name]").forEach(function (el) { o[el.name] = el.value.trim(); });
        if (!o.company && !o.title) { flash("회사명이나 제목을 입력하세요."); return; }
        if (o.url && !/^https:\/\//.test(o.url)) o.url = "";
        write(null, o); back.remove();
      }
    });
  }

  /* ---------- 실시간 조회 모드 (GitHub 사이트 + 중계 서버) ---------- */
  var API = String(window.GUIDE_LOOKUP_API || "").replace(/\/+$/, ""), apiIdx = [], apiRecs = {}, apiPending = {}, apiErr = "", apiKey = "";
  try { apiKey = localStorage.getItem("pod-team-key") || ""; } catch (e) {}
  /* 관리자(본인) 비밀번호: 잠금 기록·담당자·회계 반영 표·명칭은 관리자만 고침 */
  var adminKey = "", isAdmin = false, adminAsk = false;
  /* 다른 화면(재무제표 가치평가 등)에서 로그인 상태를 확인할 때 씀 — 비밀번호 값은 서버 호출에만 쓰고 화면에 보이지 않음 */
  window.DM_AUTH = function () { return { api: API, apiMode: apiMode, admin: isAdmin, key: adminKey }; };
  window.DM_FLASH = function (m) { flash(m); };
  try { adminKey = localStorage.getItem("pod-admin-key") || ""; } catch (e) {}
  function adminCheck() {
    if (!apiMode || !adminKey) { isAdmin = false; return; }
    apiFetch("/whoami").then(function (j) { var was = isAdmin; isAdmin = !!(j && j.admin); if (!isAdmin && adminKey) { adminKey = ""; try { localStorage.removeItem("pod-admin-key"); } catch (e) {} flash("관리자 비밀번호가 맞지 않습니다"); } if (was !== isAdmin) render(); }).catch(function () {});
  }
  function needAdmin() { if (apiMode && !isAdmin) { flash("관리자만 할 수 있습니다. 맨 아래 '관리자 로그인'을 먼저 해 주세요."); return true; } return false; }
  /* 들어가기 전 권한 선택: 관리자 / 일반 — 두 비밀번호 모두 서버(Cloudflare)가 확인. 일반은 보유 기업 이름·분야·국가만 받음 */
  var role = "", roleSel = "admin";
  try { role = localStorage.getItem("pod-role") || ""; } catch (e) {}
  function roleReady() { return (role === "viewer" && !!apiKey) || (role === "admin" && !!adminKey); }
  function viewer() { return apiMode && role === "viewer"; }
  function renderApi() {
    if (roleReady() && !apiErr) return '<div class="so-note">불러오는 중…</div>';
    var adm = roleSel !== "viewer";
    return '<div class="rl"><p class="rl-t">어떤 권한으로 들어갈까요?</p><div class="rl-pick" role="radiogroup">' +
      '<button class="rl-b' + (adm ? " on" : "") + '" role="radio" aria-checked="' + adm + '" data-role-pick="admin"><b>관리자</b><span>모든 정보 보기·편집</span></button>' +
      '<button class="rl-b' + (!adm ? " on" : "") + '" role="radio" aria-checked="' + !adm + '" data-role-pick="viewer"><b>일반</b><span>제한된 정보 보기</span></button></div>' +
      (adm ? '<div class="rl-in"><input type="password" data-admin-login placeholder="관리자 비밀번호" autocomplete="current-password"><button class="so-btn" data-role-go="admin">들어가기</button></div>'
        : '<div class="rl-in"><input type="password" data-team-login placeholder="일반 비밀번호" autocomplete="current-password"><button class="so-btn" data-role-go="viewer">들어가기</button></div>') +
      (apiErr ? '<p class="rl-err">' + esc(apiErr) + "</p>" : "") +
      '<p class="so-small">한 번 들어가면 이 브라우저에 기억됩니다. 바꾸려면 화면 맨 아래 버튼을 누르세요.</p></div>';
  }
  function apiList() {
    var out = Object.keys(apiPending).map(function (k) { return apiPending[k]; });
    apiIdx.forEach(function (x) {
      if (apiPending[x.id]) return;
      var rec = apiRecs[x.id];
      out.push(rec ? { _id: x.id, kind: rec.kind || x.kind || "co", sub: rec.sub || x.sub, name: rec.name, hint: rec.hint, requestedAt: rec.requestedAt, status: rec.status || "done", result: rec.result || {}, error: rec.error } :
        { _id: x.id, kind: x.kind || "co", sub: x.sub, name: x.name, hint: x.hint, requestedAt: x.requestedAt, status: "done", result: { oneLiner: x.oneLiner, country: x.country }, loading: true });
    });
    return out;
  }
  function apiFetch(path, opts) {
    opts = opts || {};
    return fetch(API + path, { method: opts.method || "GET", headers: { "X-Team-Key": apiKey, "X-Admin-Key": adminKey, "Content-Type": "application/json" }, body: opts.body ? JSON.stringify(opts.body) : undefined })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) {
          if (r.status === 401) { var wasV = role === "viewer"; adminKey = ""; apiKey = wasV ? "" : apiKey; role = ""; roleSel = wasV ? "viewer" : "admin"; isAdmin = false; state = "init"; document.body.classList.remove("so-viewer"); try { localStorage.removeItem("pod-admin-key"); localStorage.removeItem("pod-role"); if (wasV) localStorage.removeItem("pod-team-key"); } catch (e) {} apiErr = (wasV ? "일반" : "관리자") + " 비밀번호가 맞지 않습니다. 다시 입력해 주세요."; render(); throw new Error("auth"); }
          if (r.status === 403 && j.code === "admin") { flash("관리자만 할 수 있는 작업입니다."); throw new Error("admin"); }
          if (!r.ok) throw new Error(j.error || ("오류 " + r.status));
          return j;
        });
      });
  }
  function apiLoad() {
    if (role === "viewer") {
      fetch(API + "/public", { headers: { "X-Team-Key": apiKey } }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (r.status === 401) { var ae = new Error("auth"); throw ae; } if (!r.ok) throw new Error(j.error || ("오류 " + r.status)); return j; }); }).then(function (j) {
        var o = {}; (j.items || []).forEach(function (x) { o[x.id] = { kind: "pf", name: x.name, area: x.area, country: x.country }; });
        if (j.areas) o[NM_ID] = j.areas;
        rows = o; apiErr = ""; db = null; isAdmin = false; state = "ok";
        document.body.classList.add("so-viewer"); render(); loadNews(true);
        apiFetch("/lookups").then(function (l) { apiIdx = l.items || []; render(); }).catch(function () {});
      }).catch(function (e) { apiErr = e.message === "auth" ? "일반 비밀번호가 맞지 않습니다. 다시 입력해 주세요." : "조회 서버에 연결하지 못했습니다: " + e.message + " (Cloudflare에 새 worker.js를 배포했는지 확인하세요.)"; role = ""; roleSel = "viewer"; apiKey = ""; state = "init"; try { localStorage.removeItem("pod-role"); localStorage.removeItem("pod-team-key"); } catch (x) {} render(); });
      render(); return;
    }
    document.body.classList.remove("so-viewer");
    if (!roleReady()) { render(); return; }
    Promise.all([apiFetch("/lookups"), apiFetch("/docs").catch(function (e) { if (e.message === "auth") throw e; throw new Error("조회 서버가 예전 버전입니다. Cloudflare에 새 worker.js를 붙여넣고 배포하세요."); })]).then(function (r) {
      apiIdx = r[0].items || []; rows = r[1].docs || {}; apiErr = ""; state = "ok"; db = apiDb; isAdmin = true; adminCheck(); render(); loadNews(true); var teB = document.getElementById("toggle-edit"); if (teB) teB.hidden = false;
    }).catch(function (e) { if (e.message !== "auth") { apiErr = "조회 서버에 연결하지 못했습니다: " + e.message; } state = "init"; render(); });
    render();
  }
  /* 서버 저장소를 claude.ai 저장소와 같은 방식으로 쓰기 위한 연결부 */
  var apiDb = { collection: function () { return { doc: function (id) {
    id = id || ("d" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7));
    return { id: id,
      set: function (o) { return apiFetch("/doc?id=" + encodeURIComponent(id), { method: "POST", body: { data: o } }); },
      "delete": function () { return apiFetch("/doc?id=" + encodeURIComponent(id), { method: "DELETE" }); } };
  } }; } };
  function apiRefresh() {
    if (!apiMode || !roleReady() || state !== "ok" || document.hidden) return;
    loadNews();
    if (document.querySelector(".so-back")) return;
    if (role === "viewer") { apiFetch("/lookups").then(function (l) { apiIdx = l.items || []; render(); }).catch(function () {}); return; }
    var a = document.activeElement; if (a && box && box.contains(a) && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) return;
    Promise.all([apiFetch("/lookups"), apiFetch("/docs")]).then(function (r) { apiIdx = r[0].items || []; rows = r[1].docs || {}; render(); }).catch(function () {});
  }
  setInterval(apiRefresh, 60000);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) apiRefresh(); });
  var apiGetting = {};
  function apiGet(id) {
    if (apiGetting[id]) return; apiGetting[id] = 1;
    apiFetch("/lookup?id=" + encodeURIComponent(id)).then(function (rec) { apiRecs[id] = politeRec(rec); delete apiGetting[id]; render(); }).catch(function () { delete apiGetting[id]; });
  }
  /* 한 줄 검색: "미국에 있는 Securitize", "블록체인 업체 람다256" → 회사명 + 구분용 메모 */
  var CTRY = /^(미국|한국|국내|싱가포르|일본|중국|홍콩|대만|태국|베트남|인도네시아|인도|영국|독일|프랑스|스위스|캐나다|호주|이스라엘|두바이|아부다비|UAE|아랍에미리트|유럽|해외|글로벌)(에|의|에서|에\s*있는)?$/i;
  var DESC = /(에\s*있는|에서|소재|기반|있는|하는|만드는|관련|업체|회사|기업|스타트업|플랫폼사|분야|쪽)$/;
  function splitAsk(q) {
    q = String(q || "").replace(/\s+/g, " ").trim();
    var parts = q.split(/\s*[,，]\s*/); if (parts.length > 1 && parts[0]) return { name: parts[0], hint: parts.slice(1).join(", ") };
    var tk = q.split(" "), keep = [], desc = [];
    for (var i = 0; i < tk.length; i++) {
      var w = tk[i], nx = tk[i + 1] || "";
      if (CTRY.test(w) || DESC.test(w) || (nx && /^(에|에서|에\s*있는|있는|업체|회사|기업|스타트업|관련|분야|기반)$/.test(nx))) desc.push(w); else keep.push(w);
    }
    if (!keep.length) return { name: q, hint: "" };
    return { name: keep.join(" "), hint: desc.join(" ") };
  }
  window.DM_SPLIT_ASK = splitAsk;
  document.addEventListener("input", function (e) {
    var t = e.target; if (!t || !t.matches || !t.matches(".co-one [data-co-name]")) return;
    var box = t.closest(".co-one").parentNode, pv = box && box.querySelector("[data-co-parse]"); if (!pv) return;
    var p = splitAsk(t.value);
    if (!p.name || !p.hint) { pv.hidden = true; return; }
    pv.hidden = false; pv.innerHTML = "찾는 회사 <b>" + esc(p.name) + "</b> · 참고 정보 <b>" + esc(p.hint) + "</b>";
  });
  function readAsk() {
    var inp = box.querySelector("[data-co-name]"), hint = box.querySelector("[data-co-hint]");
    if (hint) return { inp: inp, name: inp.value.trim(), hint: hint.value.trim() };
    var p = splitAsk(inp.value); return { inp: inp, name: p.name, hint: p.hint };
  }
  function apiRequestFromForm() {
    var a = readAsk(), inp = a.inp, name = a.name; if (!name) { inp.focus(); return; }
    var dup = apiList().filter(function (c) { return (c.kind || "co") === LK && c.name.replace(/\s+/g, "").toLowerCase() === name.replace(/\s+/g, "").toLowerCase(); })[0];
    if (dup) { coSel = dup._id; render(); flash(LK === "nw" ? "이미 등록된 이름입니다." : "이미 조회한 기업입니다. 새로 조사하려면 '다시 조회'를 누르세요."); return; }
    apiRun(name, a.hint, false, LK);
  }
  function apiRun(name, hint, force, kind, sub) {
    kind = kind || "co";
    var tmp = "p" + Date.now();
    apiPending[tmp] = { _id: tmp, kind: kind, sub: sub || "", name: name, hint: hint, requestedAt: new Date().toISOString(), status: "working", result: {} };
    coSel = tmp; apiErr = ""; render();
    var since = new Date(Date.now() - 5000).toISOString(), sid = (kind === "nw" ? "nw-" : "") + lkId(name);
    lkBusy(1);
    var req = apiFetch("/lookup", { method: "POST", body: { name: name, hint: hint, force: !!force, kind: kind, sub: sub || "", as: sub || "" } }).catch(function (e) {
      /* 화면이 꺼지거나 앱을 잠깐 나가 연결이 끊긴 경우: 서버는 계속 조사하므로 결과가 저장될 때까지 기다렸다 가져옴 */
      if (e.message === "auth" || !/fetch|network|load failed|abort|timeout|오류 5\d\d|연결/i.test(e.message || "")) throw e;
      if (apiPending[tmp]) { apiPending[tmp].note = "연결이 잠시 끊겼어요. 서버 조사가 끝나면 자동으로 불러옵니다."; render(); }
      return lkWait(sid, since, 0);
    });
    req.then(function (rec) { lkBusy(-1); return rec; }, function (e) { lkBusy(-1); throw e; }).then(function (rec) {
      delete apiPending[tmp];
      apiRecs[rec.id] = politeRec(rec);
      apiIdx = [{ id: rec.id, kind: rec.kind || kind, sub: rec.sub || sub || "", name: rec.name, hint: rec.hint, requestedAt: rec.requestedAt, oneLiner: (rec.result || {}).oneLiner || "" }].concat(apiIdx.filter(function (x) { return x.id !== rec.id; }));
      if (coSel === tmp) coSel = rec.id;
      render(); if (rec.cached) flash("팀원이 이미 조회한 결과를 불러왔습니다");
    }).catch(function (e) {
      apiPending[tmp].status = "error"; apiPending[tmp].error = e.message === "auth" ? "팀 비밀번호 확인 필요" : e.message;
      var p = apiPending[tmp]; setTimeout(function () { if (apiPending[tmp] === p && coSel !== tmp) { delete apiPending[tmp]; render(); } }, 60000);
      render();
    });
  }
  function lkId(name) { return String(name).toLowerCase().replace(/[\s.,()㈜·]/g, "").replace(/(inc|llc|ltd|pte|corp|주식회사)$/g, "").slice(0, 80) || "x"; }
  function lkWait(id, since, n) {
    return new Promise(function (res) { setTimeout(res, n ? 5000 : 3000); }).then(function () {
      return apiFetch("/lookup/status?id=" + encodeURIComponent(id) + "&since=" + encodeURIComponent(since)).then(function (j) {
        if (j.status === "done" && j.rec) return j.rec;
        if (j.status === "error") throw new Error(j.error || "조사하지 못했습니다");
        if (n > 48) throw new Error("조사가 오래 걸리고 있어요. 잠시 뒤 목록을 새로고침해 보세요");
        return lkWait(id, since, n + 1);
      }, function (e) { if (n > 48 || e.message === "auth") throw e; return lkWait(id, since, n + 1); });
    });
  }
  /* 조회 중에는 화면이 꺼지지 않게 하고(지원 기기), 자동 업데이트로 새로고침되지 않게 표시 */
  var lkN = 0, lkLock = null;
  function lkBusy(d) {
    lkN = Math.max(0, lkN + d);
    try { if (lkN) sessionStorage.setItem("pod-busy", "lk"); else if (sessionStorage.getItem("pod-busy") === "lk") sessionStorage.removeItem("pod-busy"); } catch (e) {}
    try {
      if (lkN && !lkLock && navigator.wakeLock) navigator.wakeLock.request("screen").then(function (l) { lkLock = l; if (!lkN) { l.release(); lkLock = null; } }).catch(function () {});
      if (!lkN && lkLock) { lkLock.release(); lkLock = null; }
    } catch (e) {}
  }
  document.addEventListener("click", function (e) {
    var t = e.target.closest && e.target.closest("[data-tr-rg], [data-tr-more], [data-tr-co]"); if (!t) return;
    if (t.hasAttribute("data-tr-rg")) { TR.rg = t.getAttribute("data-tr-rg"); TR.more = false; render(); }
    else if (t.hasAttribute("data-tr-more")) { TR.more = !TR.more; render(); }
    else { var nm = t.getAttribute("data-tr-co"), hn = (t.getAttribute("data-tr-hint") || "").trim(); if (apiMode) { apiRun(nm, hn, false, "co"); try { var f = document.querySelector(".co-one"); if (f) f.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (x) {} } }
  });
  function apiDelete(id) {
    if (apiPending[id]) { delete apiPending[id]; coSel = null; render(); return; }
    apiFetch("/lookup?id=" + encodeURIComponent(id), { method: "DELETE" }).then(function () { apiIdx = apiIdx.filter(function (x) { return x.id !== id; }); delete apiRecs[id]; coSel = null; render(); }).catch(function (e) { flash(e.message); });
  }

  function coRequest() {
    var a = readAsk(), inp = a.inp, name = a.name; if (!name) { inp.focus(); return; }
    var dup = list(LK).filter(function (c) { return c.name.replace(/\s+/g, "").toLowerCase() === name.replace(/\s+/g, "").toLowerCase(); })[0];
    if (dup) { coSel = dup._id; render(); flash(LK === "nw" ? "이미 등록된 이름입니다." : "이미 조회한 기업입니다. 새로 조사하려면 '다시 조회'를 누르세요."); return; }
    var ref = db.collection("sourcing").doc();
    var o = { kind: LK, name: name, hint: a.hint, status: "queued", requestedAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
    if (me) o.by = me;
    if (LK === "nw" && nwSub === "person") o.sub = "person";
    rows[ref.id] = o; coSel = ref.id; render();
    Promise.resolve(ref.set(o)).catch(function (err) { console.warn(err); flash("요청하지 못했습니다. 편집 권한을 확인하세요."); });
  }

  function findArea(txt) {
    txt = String(txt || "").replace(/\s+/g, "").toLowerCase(); if (!txt) return "other";
    for (var k in SUB) { if (k === txt) return k; var nm = SUB[k].name.replace(/\s+/g, "").toLowerCase(); if (nm.indexOf(txt) >= 0 || txt.indexOf(nm.split("(")[0]) >= 0) return k; }
    return "other";
  }
  function bulk() {
    var back = document.createElement("div"); back.className = "so-back";
    back.innerHTML = '<div class="so-form" role="dialog" aria-modal="true"><h3>보유 기업 여러 개 등록</h3>' +
      '<p style="margin:0 0 10px;font-size:var(--fs-sm);color:var(--muted)">한 줄에 한 회사씩 넣습니다. 분야를 함께 적으려면 <b>회사명 / 분야</b> 형식으로 씁니다 (예: 두나무(주) / 거래소). 분야를 비우거나 못 찾으면 \'기타·미분류\'로 들어가고, 나중에 회사를 눌러 바꿀 수 있습니다.</p>' +
      '<textarea name="lines" style="min-height:220px" placeholder="회사명 / 분야"></textarea>' +
      '<p style="margin:8px 0 0;font-size:var(--fs-xs);color:var(--muted)">분야: ' + Object.keys(SUB).map(function (k) { return esc(SUB[k].name); }).join(", ") + '</p>' +
      '<div class="acts"><span></span><span><button class="so-btn ghost" data-so-close>취소</button> <button class="so-btn" data-so-bulk-save>등록</button></span></div></div>';
    document.body.appendChild(back);
    back.querySelector("textarea").focus();
    back.addEventListener("click", function (e) {
      if (e.target === back || e.target.closest("[data-so-close]")) { back.remove(); return; }
      if (e.target.closest("[data-so-bulk-save]")) {
        var lines = back.querySelector("textarea").value.split(/\n+/).map(function (l) { return l.trim(); }).filter(Boolean);
        var have = {}; list("pf").forEach(function (p) { have[p.name] = 1; });
        var n = 0;
        lines.forEach(function (l, i) {
          var parts = l.split(/\s*[\/\t|]\s*/), name = parts[0].trim(); if (!name || have[name]) return; have[name] = 1;
          setTimeout(function () { write(null, { kind: "pf", name: name, area: findArea(parts[1]), country: "", memo: "" }); }, i * 120); n++;
        });
        back.remove();
        if (n < lines.length) flash(n + "건 등록 (이미 있는 회사는 건너뜀)");
      }
    });
  }

  /* 확인 창(window.confirm)은 claude.ai 화면에서 막히므로, 버튼을 한 번 더 누르면 실행하는 방식으로 확인합니다 */
  function armed(btn, label) {
    if (!btn) return false;
    if (btn.getAttribute("data-armed") === "1") return true;
    var old = btn.innerHTML; btn.setAttribute("data-armed", "1"); btn.classList.add("armed");
    btn.textContent = label || (btn.classList.contains("so-x") ? "삭제" : "한 번 더 누르면 삭제");
    setTimeout(function () { if (btn.isConnected) { btn.removeAttribute("data-armed"); btn.classList.remove("armed"); btn.innerHTML = old; } }, 4000);
    return false;
  }
  var me = "";
  function write(id, o) {
    if (!db) { if (viewer()) flash("일반 모드에서는 저장할 수 없습니다. 관리자로 로그인하세요."); return; }
    o.updatedAt = new Date().toISOString(); if (me) o.by = me;
    var ref = id ? db.collection("sourcing").doc(id) : db.collection("sourcing").doc();
    rows[ref.id] = Object.assign({}, rows[id] || {}, o); render();
    Promise.resolve(ref.set(Object.assign({}, id ? stripLocal(rows[ref.id]) : o))).catch(function (err) { console.warn(err); saveFail(err); });
  }
  /* ---------- 보유 포트폴리오 상세: 기본 정보 / 히스토리 / 팀 기록 (모두 팀 전용 저장소, 직접 수정 가능) ---------- */
  function nkey(n) { return String(n || "").toLowerCase().replace(/\(주\)|㈜|주식회사|\b(inc|llc|ltd|pte|co|corp|limited|holdings?)\b/g, "").replace(/[\s.()·,'’\-]/g, ""); }
  /* 계정분류 설명 (투자형태를 누르면 펼쳐짐) */
  var ACCT = {
    "FV-PL": "당기손익-공정가치(FVPL) 측정 금융자산 · 매 분기 공정가치 변동을 당기손익에 반영합니다. 우선주·RCPS·SAFE처럼 계약상 현금흐름이 원리금만이 아닌 투자는 대부분 여기에 해당합니다.",
    "FV-OCI(지분)": "기타포괄손익-공정가치(FVOCI) 지분상품 · 공정가치 변동은 기타포괄손익(자본)에 쌓이고, 처분해도 당기손익으로 넘어가지 않고 이익잉여금으로 대체됩니다. 최초 인식 때 선택하며 이후 바꿀 수 없습니다.",
    "파생상품자산": "파생상품자산 · 풋옵션 등 계약 자체를 공정가치로 측정하고 변동을 당기손익에 반영합니다. 별도 원금 없이 인식될 수 있습니다.",
    "관계기업": "관계기업 투자 · 유의적 영향력(통상 지분 20% 이상, 또는 이사 선임 등)이 있어 지분법을 적용합니다. 피투자회사 순손익 중 당사 몫을 장부가액에 반영합니다."
  };
  function acctInfo(a) { a = String(a || "").trim(); if (ACCT[a]) return ACCT[a]; for (var k in ACCT) if (a.replace(/\s/g, "").indexOf(k.replace(/\s/g, "")) >= 0) return ACCT[k]; return ""; }
  /* 비상장·상장 시세 바로가기 (해당 회사만) */
  var PRICE_LINKS = [
    { re: /두나무/, label: "두나무 비상장 주가", links: [["증권플러스 비상장", "https://www.ustockplus.com/"], ["네이버 검색", "https://search.naver.com/search.naver?query=" + encodeURIComponent("두나무 비상장 주가")]] },
    { re: /securitize/i, label: "Securitize 주가 (2026.7 SPAC 상장 · NYSE: SECZ)", links: [["Yahoo Finance", "https://finance.yahoo.com/quote/SECZ/"], ["Google Finance", "https://www.google.com/finance/quote/SECZ:NYSE"]] }
  ];
  function priceHtml(name) {
    var p = PRICE_LINKS.filter(function (x) { return x.re.test(name || ""); })[0]; if (!p) return "";
    return '<div class="pfv-price"><b>' + esc(p.label) + '</b><span>' + p.links.map(function (l) { return '<a class="so-mini" href="' + esc(l[1]) + '" target="_blank" rel="noopener noreferrer">' + esc(l[0]) + " ↗</a>"; }).join("") + "</span></div>";
  }
  function pfInvHtml(r, inv) {
    var cols = inv.cols, unit = inv.unit;
    var head = cols.map(function (c) { return '<th class="' + (c[1] !== "시기" && c[1] !== "투자형태" ? "num" : "") + '">' + c[1] + ((c[1] === "원금" || c[1] === "장부가액") && unit ? " (" + esc(unit) + ")" : "") + "</th>"; }).join("");
    var body = inv.rows.map(function (row, ri) {
      var acct = inv.acct >= 0 ? row[inv.acct] : "", open = pfvAcctOpen === ri;
      var tds = cols.map(function (c) {
        var v = row[c[0]]; if (v == null) v = "";
        if (c[1] === "지분율") return '<td class="num">' + (typeof v === "number" ? (v * 100).toFixed(2) + "%" : esc(v)) + "</td>";
        if (c[1] === "원금" || c[1] === "장부가액") return '<td class="num">' + (v === "" ? "" : pfNum(v, 1)) + "</td>";
        if (c[1] === "투자형태" && acct) return '<td><button class="pfv-acct-b' + (open ? " on" : "") + '" data-pfv-acct="' + ri + '" aria-expanded="' + open + '">' + esc(v) + '<span class="pfv-acct-t">' + esc(acct) + "</span></button></td>";
        return "<td>" + esc(v) + "</td>";
      }).join("");
      var info = open ? '<tr class="pfv-acct-row"><td colspan="' + cols.length + '"><b>계정분류 · ' + esc(acct) + "</b><br>" + esc(acctInfo(acct) || "계정 설명이 등록되지 않은 분류입니다.") + "</td></tr>" : "";
      return "<tr>" + tds + "</tr>" + info;
    }).join("");
    var notes = (inv.notes || []).map(function (n) { return "<li>" + esc(String(n).replace(/^※\s*/, "")) + "</li>"; }).join("");
    return '<div class="pfv-inv"><table><thead><tr>' + head + "</tr></thead><tbody>" + body + "</tbody></table></div>" +
      '<p class="m pfv-inv-tip">투자형태를 누르면 계정분류(FVPL·FVOCI 등) 설명이 열립니다.</p>' +
      (notes ? '<ul class="pfv-inv-notes">' + notes + "</ul>" : "") +
      '<p class="m">투자 포트폴리오 회계 반영' + (inv.sub ? " · " + esc(String(inv.sub).trim()) : inv.asof ? " · " + esc(inv.asof) + " 기준" : "") + "</p>";
  }
  var pfvAcctOpen = -1;
  function pfInvRows(name) {
    var t = rows[PFT_ID]; if (!t || !t.rows) return null;
    var hd = t.header || [], k = nkey(name);
    var ci = function (re) { for (var i = 0; i < hd.length; i++) if (re.test(String(hd[i]))) return i; return -1; };
    var cName = ci(/회사명/), cols = [[ci(/시기/), "시기"], [ci(/투자형태/), "투자형태"], [ci(/비중|지분율/), "지분율"], [ci(/원금/), "원금"], [ci(/장부/), "장부가액"]].filter(function (c) { return c[0] >= 0; });
    if (cName < 0 || !k) return null;
    var hit = t.rows.filter(function (r) { var rk = nkey(r[cName]); return rk && (rk === k || rk.indexOf(k) === 0 || k.indexOf(rk) === 0); });
    var unit = (String(t.title || "").match(/단위[:：]?\s*([^)）]+)/) || [])[1] || "";
    var asof = (String(t.sub || "").match(/기준일[:：]?\s*([0-9.]+)/) || [])[1] || "";
    var cAcct = ci(/계정/);
    var short = String(name || "").replace(/\(주\)|㈜|주식회사|,?\s*(Inc|LLC|Ltd|Pte|Corp|Holdings?)\.?/gi, "").replace(/[.,]/g, " ").trim().split(/\s+/)[0] || "";
    var notes = (t.notes || []).filter(function (n) { return short.length > 1 && String(n).indexOf(short) >= 0; });
    return { cols: cols, rows: hit, unit: unit, asof: asof, acct: cAcct, notes: notes, sub: t.sub || "" };
  }
  var topNote = "";
  var PFN_TYPES = ["딜소싱", "투자구조", "사업현황", "사후관리", "협업", "이슈"];
  var PC_KEYS = [["name", "이름"], ["title", "직책"], ["phone", "연락처"], ["email", "이메일"]];
  function pcList(r) {
    if (Array.isArray(r.contacts)) return r.contacts;
    return String(r.contact || "").split("\n").map(function (l) { return l.trim(); }).filter(Boolean).map(function (l) {
      var p = l.split(/\s*\/\s*/), o = { name: p[0] || "", title: p[1] || "", phone: "", email: "" };
      p.slice(2).forEach(function (x) { if (/@/.test(x)) o.email = o.email ? o.email + ", " + x : x; else o.phone = o.phone ? o.phone + ", " + x : x; });
      return o;
    });
  }
  function pcRow(c) { return '<tr data-pc-row>' + PC_KEYS.map(function (k) { return '<td><input data-pc="' + k[0] + '" value="' + esc((c && c[k[0]]) || "") + '" placeholder="' + k[1] + '"' + (k[0] === "email" ? ' type="email"' : "") + "></td>"; }).join("") + '<td><button class="so-pen" data-pc-x aria-label="이 줄 비우기">×</button></td></tr>'; }
  function tLabel(t) { return t || ""; }
  /* 잠금 기록: 엑셀로 올린 히스토리는 올린 사람만 수정·삭제 (다른 사람 화면에서는 버튼이 없음) */
  function canTouch(n) { return !n.lock || (apiMode ? isAdmin : !!(me && n.by === me)); }
  var pfvId = null, pfvTab = "hist", pfvEdit = null;
  function pfView(id, tab0) {
    pfvAcctOpen = -1;
    var r = rows[id]; if (!r) return;
    pfvId = id; pfvTab = tab0 || (newsUnseen(id) ? "news" : "info"); pfvEdit = null;
    var back = document.createElement("div"); back.className = "so-back"; back.setAttribute("data-pfv", "1");
    document.body.appendChild(back); pfvRender();
    back.addEventListener("click", pfvClick);
    back.addEventListener("keydown", function (e) { if (e.key === "Escape" && !pfvEdit) back.remove(); });
  }
  function pfvRender() {
    var back = document.querySelector('[data-pfv]'), r = rows[pfvId]; if (!back) return;
    if (!r) { back.remove(); return; }
    var area = SUB[r.area] ? SUB[r.area].name : "", notes = (r.notes || []).slice().sort(function (a, b) { return String(b.date || "0").localeCompare(String(a.date || "0")); });
    if (viewer()) {
      back.innerHTML = '<div class="so-form pfv" role="dialog" aria-modal="true" aria-label="' + esc(r.name) + '"><div class="pfv-h"><h3>' + esc(r.name) + '</h3><span class="sp"></span><button class="so-x2" data-pfv-close aria-label="닫기">×</button></div><div class="pfv-meta"><span class="so-sc go">보유 기업</span></div>' +
        priceHtml(r.name) + '<dl class="co-facts pfv-pub"><div><dt>회사명</dt><dd>' + esc(r.name) + '</dd></div><div><dt>분야</dt><dd>' + esc(area || "—") + '</dd></div><div><dt>국가</dt><dd>' + esc(r.country || "—") + "</dd></div></dl>" +
        (true ? '<div class="co-sec"><h5>소식' + (newsUnseen(pfvId) ? '<span class="nw-tdot" aria-label="안 읽은 소식 있음"></span>' : "") + "</h5>" + newsTabHtml(pfvId) + "</div>" : "") + "</div>";
      newsMarkSeen(pfvId);
      return;
    }
    var tabs = [["info", "기본 정보"]].concat([["news", "소식"]], [["hist", "투자 내역"], ["notes", "히스토리" + (notes.length ? " " + notes.length : "")]]);
    var nUn = newsUnseen(pfvId);
    var h = '<div class="so-form pfv" role="dialog" aria-modal="true" aria-label="' + esc(r.name) + '"><div class="pfv-h"><h3>' + esc(r.name) + '</h3><span class="sp"></span><button class="so-x2" data-pfv-close aria-label="닫기">×</button></div><div class="pfv-meta"><span class="so-sc go">보유 기업</span>' + ([r.country, area].filter(Boolean).length ? '<span class="so-sc">' + esc([r.country, area].filter(Boolean).join(" · ")) + "</span>" : "") + '<button class="so-mini" data-pfv-co>기업 정보 조회</button></div>';
    h += pfvEdit === "summary" ? '<div class="pfv-ed"><input data-pfv-sum value="' + esc(r.summary || "") + '" placeholder="한 줄 요약"><button class="so-mini pri" data-pfv-sum-save>저장</button><button class="so-mini" data-pfv-cancel>취소</button></div>'
      : (r.summary ? '<p class="pfv-sum">' + esc(r.summary) + ' <button class="so-pen" data-pfv-sum-edit aria-label="요약 수정">✎</button></p>' : "");
    h += '<div class="pfv-tabs">' + tabs.map(function (t) { return '<button data-pfv-tab="' + t[0] + '" class="' + (pfvTab === t[0] ? "on" : "") + '">' + esc(t[1]) + (t[0] === "news" && nUn && pfvTab !== "news" ? '<span class="nw-tdot" aria-label="안 읽은 소식 있음"></span>' : "") + "</button>"; }).join("") + "</div>";
    if (pfvTab === "news") { h += newsTabHtml(pfvId); newsMarkSeen(pfvId); }
    else if (pfvTab === "info") {
      var areaOpts = '<option value="">선택</option>' + AREAS.map(function (a) { return '<optgroup label="' + esc(a.name) + '">' + a.subs.map(function (x) { return '<option value="' + x[0] + '"' + (r.area === x[0] ? " selected" : "") + ">" + esc(x[1]) + "</option>"; }).join("") + "</optgroup>"; }).join("");
      h += priceHtml(r.name) + '<label>회사명<input data-pfi="name" value="' + esc(r.name) + '"></label><label>분야<select data-pfi="area">' + areaOpts + '</select></label><label>국가<select data-pfi="country"><option value="">선택</option>' + COUNTRIES.map(function (c) { return "<option" + (r.country === c ? " selected" : "") + ">" + c + "</option>"; }).join("") + '</select></label><div class="pc-wrap"><span class="pc-h">컨택포인트</span><table class="pc-tb"><thead><tr><th>이름</th><th>직책</th><th>연락처</th><th>이메일</th><th></th></tr></thead><tbody>' + (function () { var cs = pcList(r).slice(); while (cs.length < 3) cs.push(null); return cs.map(pcRow).join(""); })() + '</tbody></table><button class="so-mini" data-pc-add>+ 줄 추가</button></div><label>메모<textarea data-pfi="memo">' + esc(r.memo || "") + '</textarea></label><div class="acts"><span>' + ((r.notes || []).length ? '<button class="so-btn ghost del off" data-pfv-del title="히스토리가 있어 삭제할 수 없습니다">삭제 불가 · 히스토리 ' + r.notes.length + '건</button>' : '<button class="so-btn ghost del" data-pfv-del>삭제</button>') + '</span><span><button class="so-btn" data-pfv-info-save>저장</button></span></div>';
    } else if (pfvTab === "hist") {
      var inv = pfInvRows(r.name);
      if (inv && inv.rows.length) h += pfInvHtml(r, inv);
      else h += '<p class="m pfv-note">투자 맵 아래 포트폴리오 현황표에 이 회사가 없어 투자 정보 표를 표시하지 않습니다. 현황표의 회사명과 이름이 같은지 확인하세요.</p>';
      (r.hist || []).forEach(function (sec, i) {
        if (pfvEdit === "s" + i) h += '<div class="pfv-sec ed"><input data-pfh-h value="' + esc(sec.h || "") + '" placeholder="주제 (예: 투자 경위)"><textarea data-pfh-t rows="7" placeholder="한 줄에 한 항목씩">' + esc(sec.text || "") + '</textarea><div class="acts"><span><button class="so-mini" data-pfh-del="' + i + '">이 주제 삭제</button></span><span><button class="so-mini" data-pfv-cancel>취소</button> <button class="so-mini pri" data-pfh-save="' + i + '">저장</button></span></div></div>';
        else h += '<div class="pfv-sec"><div class="t"><b>' + esc(sec.h || "(제목 없음)") + '</b><span class="sp"></span>' + (i ? '<button class="so-pen" data-pfh-up="' + i + '" aria-label="위로">↑</button>' : "") + '<button class="so-pen" data-pfh-edit="' + i + '" aria-label="수정">✎</button></div><ul>' + String(sec.text || "").split("\n").map(function (x) { return x.replace(/^\s*[-•·]\s*/, "").trim(); }).filter(Boolean).map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul></div>";
      });
      h += pfvEdit === "new" ? '<div class="pfv-sec ed"><input data-pfh-h placeholder="주제 (예: 투자 경위)"><textarea data-pfh-t rows="6" placeholder="한 줄에 한 항목씩"></textarea><div class="acts"><span></span><span><button class="so-mini" data-pfv-cancel>취소</button> <button class="so-mini pri" data-pfh-save="new">추가</button></span></div></div>' : "";
    } else {
      h += '<div class="nw-add pfv-add"><input type="date" data-pfn-date value="' + new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10) + '"><select data-pfn-type>' + PFN_TYPES.map(function (x) { return '<option value="' + x + '">' + tLabel(x) + "</option>"; }).join("") + '</select><textarea data-pfn-text rows="2" placeholder="내용 (여러 줄 가능)"></textarea><button class="so-btn" data-pfn-add>추가</button></div>';
      h += notes.length ? '<ul class="pfv-notes">' + notes.map(function (n) {
        if (pfvEdit === "n" + n.id) return '<li class="ed"><input type="date" data-pfn-edate value="' + esc(n.date || "") + '"><select data-pfn-etype>' + (PFN_TYPES.indexOf(n.type) < 0 && n.type ? [n.type] : []).concat(PFN_TYPES).map(function (x) { return '<option value="' + esc(x) + '"' + (x === n.type ? " selected" : "") + ">" + esc(tLabel(x)) + "</option>"; }).join("") + '</select><textarea data-pfn-etext rows="6">' + esc(n.text || "") + '</textarea><button class="so-mini pri" data-pfn-save="' + esc(n.id) + '">저장</button><button class="so-mini" data-pfv-cancel>취소</button></li>';
        return '<li><span class="dt"><span class="d">' + esc(n.date || "날짜 없음") + '</span><span class="so-sc">' + esc(tLabel(n.type)) + '</span></span><span class="x">' + esc(n.text || "") + '</span>' + (canTouch(n) ? (n.lock ? '<span class="pfn-lk" title="잠금 기록: 올린 사람만 수정·삭제">🔒</span>' : "") + '<button class="so-pen" data-pfn-edit="' + esc(n.id) + '" aria-label="수정">✎</button><button class="so-pen" data-pfn-del="' + esc(n.id) + '" aria-label="삭제">×</button>' : '<span class="pfn-lk" title="잠금 기록: 올린 사람만 수정·삭제할 수 있습니다">🔒</span>') + "</li>";
      }).join("") + "</ul>" : '<p class="m">아직 히스토리가 없습니다. 딜소싱·사후관리·협업·이슈 내용을 날짜와 함께 남겨 두세요.</p>';
    }
    back.innerHTML = h + "</div>";
  }
  function pfvSave(o) { write(pfvId, o); pfvEdit = null; pfvRender(); }
  function pfvClick(e) {
    var back = e.currentTarget, r = rows[pfvId], t;
    if (e.target === back || e.target.closest("[data-pfv-close]")) { back.remove(); pfvAcctOpen = -1; return; }
    if ((t = e.target.closest("[data-nws-adj]"))) {
      if (t.disabled) return; t.disabled = true; t.textContent = "바꾸는 중…";
      fetch(API + "/news/adjust", { method: "POST", headers: newsHead(), body: JSON.stringify(t.getAttribute("data-d") === "drop" ? { id: t.getAttribute("data-nws-adj"), drop: true } : { id: t.getAttribute("data-nws-adj"), delta: +t.getAttribute("data-d") }) })
        .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || r.status); return j; }); })
        .then(function (j) { var was = news.length; news = j.items || []; flash(t.getAttribute("data-d") === "drop" ? "오래된 기사로 빼서 다시 보이지 않습니다" : news.length < was ? "목록에서 뺐습니다 (3점)" : (+t.getAttribute("data-d") > 0 ? "중요(5점)로 높였습니다" : "참고(4점)로 낮췄습니다")); pfvRender(); render(); })
        .catch(function (er) { t.disabled = false; pfvRender(); flash("바꾸지 못했습니다: " + er.message + (/401|비밀번호/.test(er.message) ? " · 다시 로그인해 주세요" : "")); });
      return;
    }
    if ((t = e.target.closest("[data-pfv-acct]"))) { var ai = +t.getAttribute("data-pfv-acct"); pfvAcctOpen = pfvAcctOpen === ai ? -1 : ai; pfvRender(); return; }
    if (!r) return;
    if ((t = e.target.closest("[data-pfv-tab]"))) { pfvTab = t.getAttribute("data-pfv-tab"); pfvEdit = null; pfvRender(); return; }
    if (e.target.closest("[data-pfv-cancel]")) { pfvEdit = null; pfvRender(); return; }
    if (e.target.closest("[data-pfv-co]")) { back.remove(); switchTab("co"); var ci = box.querySelector("[data-co-name]"); if (ci) { ci.value = r.name; ci.focus(); } return; }
    if (e.target.closest("[data-pfv-sum-edit]")) { pfvEdit = "summary"; pfvRender(); var si = back.querySelector("[data-pfv-sum]"); if (si) si.focus(); return; }
    if (e.target.closest("[data-pfv-sum-save]")) { pfvSave({ summary: back.querySelector("[data-pfv-sum]").value.trim() }); return; }
    if (e.target.closest("[data-pc-add]")) { var tb = back.querySelector(".pc-tb tbody"); tb.insertAdjacentHTML("beforeend", pcRow(null)); tb.lastElementChild.querySelector("input").focus(); return; }
    if ((t = e.target.closest("[data-pc-x]"))) { var tr = t.closest("[data-pc-row]"), tb2 = tr.parentNode; if (tb2.children.length > 3) tr.remove(); else tr.querySelectorAll("input").forEach(function (el) { el.value = ""; }); return; }
    if (e.target.closest("[data-pfv-info-save]")) {
      var o = {}; back.querySelectorAll("[data-pfi]").forEach(function (el) { o[el.getAttribute("data-pfi")] = el.value.trim(); });
      o.contacts = [].map.call(back.querySelectorAll("[data-pc-row]"), function (tr) { var c = {}; tr.querySelectorAll("[data-pc]").forEach(function (el) { c[el.getAttribute("data-pc")] = el.value.trim(); }); return c; }).filter(function (c) { return c.name || c.title || c.phone || c.email; });
      o.contact = o.contacts.map(function (c) { return [c.name, c.title, c.phone, c.email].filter(Boolean).join(" / "); }).join("\n");
      if (!o.name) { flash("회사명을 입력하세요."); return; }
      pfvSave(o); flash("저장했습니다"); return;
    }
    if ((t = e.target.closest("[data-pfv-del]"))) { if ((r.notes || []).length) { flash("히스토리가 있는 기업은 삭제할 수 없습니다. 히스토리를 먼저 모두 지워야 합니다."); return; } if (armed(t)) { remove(pfvId); back.remove(); } return; }
    if (e.target.closest("[data-pfh-add]")) { pfvEdit = "new"; pfvRender(); var nh = back.querySelector("[data-pfh-h]"); if (nh) nh.focus(); return; }
    if ((t = e.target.closest("[data-pfh-edit]"))) { pfvEdit = "s" + t.getAttribute("data-pfh-edit"); pfvRender(); var et = back.querySelector("[data-pfh-t]"); if (et) et.focus(); return; }
    if ((t = e.target.closest("[data-pfh-up]"))) { var hu = (r.hist || []).slice(), ui = +t.getAttribute("data-pfh-up"); var tmp = hu[ui - 1]; hu[ui - 1] = hu[ui]; hu[ui] = tmp; pfvSave({ hist: hu }); return; }
    if ((t = e.target.closest("[data-pfh-save]"))) {
      var w = t.closest(".pfv-sec"), sec = { h: w.querySelector("[data-pfh-h]").value.trim(), text: w.querySelector("[data-pfh-t]").value.replace(/\s+$/, "") };
      if (!sec.h && !sec.text) { flash("주제나 내용을 입력하세요."); return; }
      var hs = (r.hist || []).slice(), si2 = t.getAttribute("data-pfh-save"); if (si2 === "new") hs.push(sec); else hs[+si2] = sec;
      pfvSave({ hist: hs }); return;
    }
    if ((t = e.target.closest("[data-pfh-del]"))) { if (armed(t)) { var hd = (r.hist || []).slice(); hd.splice(+t.getAttribute("data-pfh-del"), 1); pfvSave({ hist: hd }); } return; }
    if (e.target.closest("[data-pfn-add]")) {
      var tx = back.querySelector("[data-pfn-text]").value.trim(); if (!tx) { back.querySelector("[data-pfn-text]").focus(); return; }
      pfvSave({ notes: (r.notes || []).concat([{ id: "n" + Date.now().toString(36), date: back.querySelector("[data-pfn-date]").value, type: back.querySelector("[data-pfn-type]").value, text: tx, at: new Date().toISOString(), by: me || (isAdmin ? "admin" : ""), lock: !!(apiMode && isAdmin) }]) }); flash("기록을 추가했습니다"); return;
    }
    if ((t = e.target.closest("[data-pfn-edit]"))) { var en = (r.notes || []).filter(function (n) { return n.id === t.getAttribute("data-pfn-edit"); })[0]; if (en && !canTouch(en)) return; pfvEdit = "n" + t.getAttribute("data-pfn-edit"); pfvRender(); return; }
    if ((t = e.target.closest("[data-pfn-save]"))) {
      var nid = t.getAttribute("data-pfn-save"), li = t.closest("li");
      pfvSave({ notes: (r.notes || []).map(function (n) { return n.id !== nid ? n : Object.assign({}, n, { date: li.querySelector("[data-pfn-edate]").value, type: li.querySelector("[data-pfn-etype]").value, text: li.querySelector("[data-pfn-etext]").value.trim(), editedAt: new Date().toISOString() }); }) }); return;
    }
    if ((t = e.target.closest("[data-pfn-del]"))) { var dn = t.getAttribute("data-pfn-del"), dnn = (r.notes || []).filter(function (n) { return n.id === dn; })[0]; if (dnn && !canTouch(dnn)) return; if (armed(t, "삭제")) { pfvSave({ notes: (r.notes || []).filter(function (n) { return n.id !== dn; }) }); } return; }
  }
  /* 히스토리 엑셀 불러오기: 회사명·작성일·구분·내용 표를 같은 이름의 보유 포트폴리오 히스토리에 잠금 기록으로 추가 */
  function histXlsxLoad(file) {
    if (!window.JSZip) { flash("엑셀을 읽는 도구를 불러오지 못했습니다. 새로고침 후 다시 시도하세요."); return; }
    var fr = new FileReader();
    fr.onload = function () {
      xlsxRows(fr.result).then(function (all) {
        var hi = -1; for (var i = 0; i < all.length; i++) if ((all[i] || []).some(function (v) { return /회사명/.test(String(v || "")); })) { hi = i; break; }
        if (hi < 0) { flash("'회사명' 머리글이 있는 표를 찾지 못했습니다"); return; }
        var hd = (all[hi] || []).map(function (v) { return String(v == null ? "" : v); });
        var ci = function (re) { for (var k = 0; k < hd.length; k++) if (re.test(hd[k])) return k; return -1; };
        var cN = ci(/회사명/), cD = ci(/작성일|날짜|일자/), cT = ci(/^구분/);
        var cX = ci(/^내용/); if (cX < 0) cX = (cT >= 0 ? cT : Math.max(cN, cD)) + 1;
        var toDate = function (v) {
          if (typeof v === "number" && v > 20000 && v < 80000) { var d = new Date(Math.round((v - 25569) * 86400000)); return d.toISOString().slice(0, 10); }
          var m = String(v == null ? "" : v).match(/(\d{4})[.\-\/]\s*(\d{1,2})[.\-\/]\s*(\d{1,2})/); return m ? m[1] + "-" + ("0" + m[2]).slice(-2) + "-" + ("0" + m[3]).slice(-2) : "";
        };
        var byCo = {}, pfs = list("pf"), miss = {}, added = 0, dup = 0;
        all.slice(hi + 1).forEach(function (row) {
          row = row || []; var nm = String(row[cN] == null ? "" : row[cN]).trim(); var tx = String(row[cX] == null ? "" : row[cX]).replace(/\\\s*$/, "").trim(); if (!nm || !tx) return;
          var k = nkey(nm), hit = pfs.filter(function (p) { var pk = nkey(p.name); return pk && (pk === k || pk.indexOf(k) === 0 || k.indexOf(pk) === 0); })[0];
          if (!hit) { miss[nm] = 1; return; }
          (byCo[hit._id] = byCo[hit._id] || []).push({ date: cD >= 0 ? toDate(row[cD]) : "", type: String(cT >= 0 && row[cT] != null ? row[cT] : "메모").replace(/^\s*\d+\s*[.)]\s*/, "").trim() || "메모", text: tx });
        });
        var stamp = Date.now().toString(36);
        Object.keys(byCo).forEach(function (id, ix) {
          var cur = rows[id].notes || [], have = {}; cur.forEach(function (n) { have[(n.date || "") + "|" + String(n.text || "").trim()] = 1; });
          var add = byCo[id].filter(function (n) { var key = n.date + "|" + n.text; if (have[key]) { dup++; return false; } have[key] = 1; return true; })
            .map(function (n, j) { return { id: "x" + stamp + ix + "_" + j, date: n.date, type: n.type, text: n.text, lock: true, by: me || "", src: file.name, at: new Date().toISOString() }; });
          if (add.length) { write(id, { notes: cur.concat(add) }); added += add.length; }
        });
        topNote = added + "건을 히스토리에 넣었습니다 (잠금 기록)" + (dup ? " · 이미 있어 건너뜀 " + dup + "건" : "") + (Object.keys(miss).length ? " · 투자 맵에 없는 회사: " + Object.keys(miss).join(", ") : "");
        render(); flash(added + "건을 넣었습니다");
      }).catch(function (e) { flash("엑셀을 읽지 못했습니다: " + (e && e.message || e)); });
    };
    fr.readAsArrayBuffer(file);
  }
  /* 히스토리 불러오기: 정리 파일(JSON)의 회사별 요약·주제를 같은 이름의 보유 포트폴리오에 넣음 (이미 쓴 히스토리는 덮어쓰지 않음) */
  function histLoad(file) {
    var fr = new FileReader();
    fr.onload = function () {
      var j; try { j = JSON.parse(fr.result); } catch (e) { flash("파일을 읽지 못했습니다"); return; }
      var items = j && j.items; if (!Array.isArray(items)) { flash("히스토리 파일이 아닙니다"); return; }
      var pfs = list("pf"), done = 0, skip = [], miss = [];
      items.forEach(function (it) {
        var k = nkey(it.name), hit = pfs.filter(function (p) { var pk = nkey(p.name); return pk && (pk === k || pk.indexOf(k) === 0 || k.indexOf(pk) === 0); })[0];
        if (!hit) { miss.push(it.name); return; }
        var o = {}, did = false;
        if (Array.isArray(it.notes) && it.notes.length) {
          var have = {}; (hit.notes || []).forEach(function (n) { have[String(n.text || "").trim()] = 1; });
          var add = it.notes.filter(function (n) { return n && n.text && !have[String(n.text).trim()]; }).map(function (n, i) { return { id: "n" + Date.now().toString(36) + i, date: n.date || "", type: n.type || "메모", text: String(n.text), at: new Date().toISOString(), by: me || "" }; });
          if (add.length) { o.notes = (hit.notes || []).concat(add); did = true; }
        }
        if (Array.isArray(it.secs) && it.secs.length && !(hit.hist || []).length) { o.hist = it.secs.map(function (x) { return { h: x.h, text: x.text }; }); did = true; }
        if (!did) { skip.push(it.name); return; }
        if (!hit.summary && it.summary) o.summary = it.summary;
        if (!hit.country && it.country && COUNTRIES.indexOf(it.country) >= 0) o.country = it.country;
        write(hit._id, o); done++;
      });
      var msg = done + "개 회사에 넣었습니다" + (skip.length ? " · 이미 있어 건너뜀 " + skip.length : "") + (miss.length ? " · 투자 맵에 없음: " + miss.join(", ") : "");
      topNote = msg; render(); flash(done + "개 회사에 넣었습니다");
    };
    fr.readAsText(file);
  }
  /* ---------- 투자 맵 하단: 포트폴리오 현황표 (엑셀 업로드 → 팀 전용 저장소에만 저장, 공개 파일에는 넣지 않음) ---------- */
  var PFT_ID = "pf-table";
  function pfNum(v, d) { var n = typeof v === "number" ? v : parseFloat(String(v).replace(/,/g, "")); return isFinite(n) ? n.toLocaleString("ko-KR", { minimumFractionDigits: d, maximumFractionDigits: d }) : esc(v == null ? "" : v); }
  /* 회사명 클릭 → 현재 주가 (상장: 구글 파이낸스 / 비상장: 증권플러스 비상장) + 구글 검색 */
  var PX = [
    { re: /securitize/i, url: "https://www.google.com/finance/quote/SECZ:NYSE", tag: "NYSE: SECZ 주가", q: "Securitize SECZ 주가" },
    { re: /두나무|dunamu/i, url: "https://www.ustockplus.com/stock/dunamu-389930", tag: "비상장 주가", q: "두나무 비상장 주가" }
  ];
  function pfName(v) {
    var s = String(v == null ? "" : v), m = null;
    PX.forEach(function (x) { if (!m && x.re.test(s)) m = x; });
    if (!m) return esc(s);
    var g = "https://www.google.com/search?q=" + encodeURIComponent(m.q);
    return '<a class="pft-px" href="' + esc(m.url) + '" target="_blank" rel="noopener noreferrer" title="현재 주가 보기">' + esc(s) + '</a><a class="pft-tag" href="' + esc(m.url) + '" target="_blank" rel="noopener noreferrer">' + esc(m.tag) + ' ↗</a><a class="pft-tag g" href="' + esc(g) + '" target="_blank" rel="noopener noreferrer">구글 검색</a>';
  }
  var pftSort = { col: -1, dir: 0 }; /* dir: -1 내림차순, 1 오름차순, 0 원래 순서 */
  function pfVal(v) { var n = typeof v === "number" ? v : parseFloat(String(v == null ? "" : v).replace(/,/g, "")); return isFinite(n) ? n : null; }
  function pfTableHtml() {
    var t = rows[PFT_ID], up = '<label class="so-btn ghost" style="cursor:pointer">' + (t ? "엑셀로 갱신" : "엑셀 업로드") + '<input type="file" accept=".xlsx" data-pft-load hidden></label>';
    if (!t || !t.rows) return '<div class="pft"><div class="pft-h"><h4>포트폴리오 현황</h4><span class="sp"></span>' + up + '</div><p class="so-small">포트폴리오 분류 엑셀(.xlsx)을 올리면 이 자리에 표로 보입니다. 팀 전용 저장소에만 저장되고 공개 사이트 파일에는 들어가지 않습니다.</p></div>';
    var hd = t.header || [];
    var ci = function (re) { for (var i = 0; i < hd.length; i++) if (re.test(String(hd[i]))) return i; return -1; };
    var cPct = ci(/비중|지분율/), cAmt = [ci(/원금/), ci(/장부/)], cName = ci(/회사명/);
    var cols = hd.map(function (_, i) { return i; }).filter(function (i) { return !/^\s*no\.?\s*$/i.test(String(hd[i])); }); /* No 칸은 숨김 */
    var isNum = function (i) { return i >= 0 && (i === cPct || cAmt.indexOf(i) >= 0); };
    var canSort = function (i) { return i >= 0 && (i === cName || cAmt.indexOf(i) >= 0); };
    var list = t.rows.slice();
    if (pftSort.dir && canSort(pftSort.col)) {
      var sc = pftSort.col, sd = pftSort.dir, txt = sc === cName;
      list = t.rows.map(function (r, i) { var v = r[sc]; return { r: r, i: i, v: txt ? (v == null || v === "" ? null : String(v).replace(/^\s*(\(주\)|주식회사)\s*/, "").trim()) : pfVal(v) }; }).sort(function (a, b) {
        if (a.v == null && b.v == null) return a.i - b.i; if (a.v == null) return 1; if (b.v == null) return -1;
        var d = txt ? a.v.localeCompare(b.v, "ko", { sensitivity: "base", numeric: true }) : a.v - b.v;
        return d === 0 ? a.i - b.i : d * sd;
      }).map(function (x) { return x.r; });
    }
    var body = list.map(function (r) {
      return "<tr>" + cols.map(function (i) {
        var v = r[i]; if (v == null) v = "";
        var cell = i === cName ? pfName(v) : i === cPct && typeof v === "number" ? (v * 100).toFixed(2) + "%" : cAmt.indexOf(i) >= 0 && v !== "" ? pfNum(v, 1) : esc(v);
        return '<td class="' + (isNum(i) ? "num" : "") + '">' + cell + "</td>";
      }).join("") + "</tr>";
    }).join("");
    var sortMsg = "";
    if (pftSort.dir && canSort(pftSort.col)) sortMsg = pftSort.col === cName ? (pftSort.dir > 0 ? "회사명 가나다 순" : "회사명 가나다 역순") : esc(hd[pftSort.col]) + (pftSort.dir < 0 ? " 큰 순서" : " 작은 순서");
    return '<div class="pft"><div class="pft-h"><h4>' + esc(pftTitle(t)) + '</h4><span class="sp"></span>' + up + '<button class="so-btn ghost" data-pft-del>표 삭제</button></div>' +
      (t.sub ? '<p class="so-small" style="margin:0 0 8px">' + esc(t.sub) + "</p>" : "") +
      '<div class="tbl-wrap"><table class="pft-t"><thead><tr>' + cols.map(function (i) {
        var x = hd[i], cls = isNum(i) ? ' class="num"' : "";
        if (!canSort(i)) return "<th" + cls + ">" + esc(x) + "</th>";
        var first = i === cName ? 1 : -1, on = pftSort.col === i && pftSort.dir, ar = on ? (pftSort.dir < 0 ? "▼" : "▲") : "↕";
        var nm = i === cName ? ["가나다 순", "가나다 역순"] : ["큰 금액부터", "작은 금액부터"];
        var tip = !on ? nm[0] : pftSort.dir === first ? nm[1] : "원래 순서";
        return "<th" + cls + ' aria-sort="' + (on ? (pftSort.dir < 0 ? "descending" : "ascending") : "none") + '"><button class="pft-sort' + (on ? " on" : "") + '" data-pft-sort="' + i + '" data-pft-first="' + first + '" title="눌러서 ' + tip + '으로 정렬">' + esc(x) + " <span>" + ar + "</span></button></th>";
      }).join("") + "</tr></thead><tbody>" + body + "</tbody></table></div>" +
      ((t.notes || []).length ? '<ul class="pft-n">' + t.notes.map(function (n) { return "<li>" + esc(String(n).replace(/^※\s*/, "")) + "</li>"; }).join("") + "</ul>" : "") +
      (sortMsg ? '<p class="so-small" style="margin:6px 0 0">' + sortMsg + '으로 정렬 중 · <button class="so-mini" data-pft-sort="reset">원래 순서로</button></p>' : "") +
      '<p class="so-small">' + esc((t.file || "엑셀") + " · " + String(t.at || "").slice(0, 10) + " 업로드") + "</p></div>";
  }
  function xlsxRows(buf) {
    return window.JSZip.loadAsync(buf).then(function (zip) {
      var ss = zip.file("xl/sharedStrings.xml"), sh = zip.file("xl/worksheets/sheet1.xml") || zip.file(/xl\/worksheets\/sheet\d+\.xml/)[0];
      if (!sh) throw new Error("시트를 찾지 못했습니다");
      return Promise.all([ss ? ss.async("string") : "", sh.async("string")]);
    }).then(function (x) {
      var P = new DOMParser(), strs = [];
      if (x[0]) Array.prototype.forEach.call(P.parseFromString(x[0], "application/xml").getElementsByTagName("si"), function (si) { strs.push(Array.prototype.map.call(si.getElementsByTagName("t"), function (t) { return t.textContent; }).join("")); });
      var out = [];
      Array.prototype.forEach.call(P.parseFromString(x[1], "application/xml").getElementsByTagName("row"), function (row) {
        var arr = [];
        Array.prototype.forEach.call(row.getElementsByTagName("c"), function (c) {
          var ref = c.getAttribute("r") || "", col = 0, m = ref.match(/^[A-Z]+/);
          if (m) for (var i = 0; i < m[0].length; i++) col = col * 26 + (m[0].charCodeAt(i) - 64);
          var t = c.getAttribute("t"), vEl = c.getElementsByTagName("v")[0], v = vEl ? vEl.textContent : null;
          if (t === "s") v = strs[+v]; else if (t === "inlineStr") v = Array.prototype.map.call(c.getElementsByTagName("t"), function (e) { return e.textContent; }).join(""); else if (t !== "str" && t !== "e" && v != null && v !== "" && !isNaN(+v)) v = +v;
          arr[col - 1] = v;
        });
        out.push(arr);
      });
      return out;
    });
  }
  /* 엑셀 전체 시트 읽기: { 시트이름: 행 배열 } */
  function xlsxSheets(buf) {
    var P = new DOMParser();
    return window.JSZip.loadAsync(buf).then(function (zip) {
      var wb = zip.file("xl/workbook.xml"), rel = zip.file("xl/_rels/workbook.xml.rels"), ss = zip.file("xl/sharedStrings.xml");
      return Promise.all([wb.async("string"), rel ? rel.async("string") : "", ss ? ss.async("string") : ""]).then(function (x) {
        var rels = {}; if (x[1]) Array.prototype.forEach.call(P.parseFromString(x[1], "application/xml").getElementsByTagName("Relationship"), function (r) { rels[r.getAttribute("Id")] = r.getAttribute("Target"); });
        var strs = []; if (x[2]) Array.prototype.forEach.call(P.parseFromString(x[2], "application/xml").getElementsByTagName("si"), function (si) { strs.push(Array.prototype.map.call(si.getElementsByTagName("t"), function (t) { return t.textContent; }).join("")); });
        var sheets = Array.prototype.map.call(P.parseFromString(x[0], "application/xml").getElementsByTagName("sheet"), function (sh) {
          var rid = sh.getAttribute("r:id") || sh.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships", "id"), t = String(rels[rid] || "").replace(/^\/?(xl\/)?/, "");
          return { name: sh.getAttribute("name"), path: "xl/" + t };
        });
        return Promise.all(sheets.map(function (sh) { var f = zip.file(sh.path); return f ? f.async("string") : ""; })).then(function (xs) {
          var out = {};
          sheets.forEach(function (sh, si) {
            var rowsA = [];
            if (xs[si]) Array.prototype.forEach.call(P.parseFromString(xs[si], "application/xml").getElementsByTagName("row"), function (row) {
              var arr = [];
              Array.prototype.forEach.call(row.getElementsByTagName("c"), function (c) {
                var ref = c.getAttribute("r") || "", col = 0, m = ref.match(/^[A-Z]+/);
                if (m) for (var i = 0; i < m[0].length; i++) col = col * 26 + (m[0].charCodeAt(i) - 64);
                var t = c.getAttribute("t"), vEl = c.getElementsByTagName("v")[0], v = vEl ? vEl.textContent : null;
                if (t === "s") v = strs[+v]; else if (t === "inlineStr") v = Array.prototype.map.call(c.getElementsByTagName("t"), function (e) { return e.textContent; }).join(""); else if (v != null && t !== "str" && t !== "e" && t !== "b" && v !== "" && !isNaN(+v)) v = +v;
                arr[col - 1] = v;
              });
              rowsA.push(arr);
            });
            out[sh.name] = rowsA;
          });
          return out;
        });
      });
    });
  }
  /* claude.ai에서 내려받은 엑셀을 이 사이트(GitHub)에 합치기: 빈 칸만 채우고, 히스토리는 날짜·내용이 같은 건 건너뜀 */
  function xlImport(file) {
    if (!window.JSZip) { flash("엑셀을 읽는 도구를 불러오지 못했습니다. 새로고침 후 다시 시도하세요."); return; }
    var fr = new FileReader();
    fr.onload = function () {
      xlsxSheets(fr.result).then(function (S) {
        function table(name) {
          var a = S[name] || [], hd = (a[0] || []).map(function (v) { return String(v == null ? "" : v).trim(); });
          return a.slice(1).filter(function (r) { return r && r.some(function (v) { return v != null && v !== ""; }); }).map(function (r) { var o = {}; hd.forEach(function (h, i) { o[h] = r[i] == null ? "" : String(r[i]).trim(); }); return o; });
        }
        var info = table("기본정보"), cts = table("컨택포인트"), hist = table("히스토리");
        if (!info.length && !hist.length) { flash("'기본정보'나 '히스토리' 시트를 찾지 못했습니다. claude.ai에서 '다운로드'로 받은 파일인지 확인하세요."); return; }
        var byKey = {}; list("pf").forEach(function (p) { byKey[nkey(p.name)] = p; });
        var touched = {}, created = 0, filled = 0, ctN = 0, nAdd = 0, nDup = 0;
        function docFor(name, mk) {
          var k = nkey(name); if (!k) return null;
          if (byKey[k]) { var p = byKey[k]; if (!touched[p._id]) touched[p._id] = { id: p._id, o: stripLocal(rows[p._id]) }; return touched[p._id].o; }
          if (!mk) return null;
          var tmp = "new:" + k; touched[tmp] = { id: null, o: { kind: "pf", name: name, notes: [] } }; byKey[k] = { _id: tmp, name: name }; created++; return touched[tmp].o;
        }
        info.forEach(function (r) {
          var o = docFor(r["회사명"], true); if (!o) return;
          var lab = String(r["분야"] || ""), sub = lab.indexOf(">") >= 0 ? lab.split(">").pop().trim() : lab;
          var ch = false;
          if (!o.area && sub) { o.area = findArea(sub); ch = true; }
          if (!o.country && r["국가"]) { o.country = r["국가"]; ch = true; }
          if (!o.memo && r["메모"]) { o.memo = r["메모"]; ch = true; }
          if (ch) filled++;
        });
        var ctBy = {}; cts.forEach(function (r) { (ctBy[r["회사명"]] = ctBy[r["회사명"]] || []).push({ name: r["이름"] || "", title: r["직책"] || "", phone: r["연락처"] || "", email: r["이메일"] || "" }); });
        Object.keys(ctBy).forEach(function (nm) { var o = docFor(nm, false); if (!o) return; if (!pcList(o).length) { o.contacts = ctBy[nm]; o.contact = ctBy[nm].map(function (c) { return [c.name, c.title, c.phone, c.email].filter(Boolean).join(" / "); }).join("\n"); ctN++; } });
        var miss = {};
        hist.forEach(function (r, i) {
          var o = docFor(r["회사명"], false); if (!o) { if (r["회사명"]) miss[r["회사명"]] = 1; return; }
          var text = r["내용"] || ""; if (!text) return;
          var date = String(r["작성일"] || ""); if (/^\d{5}(\.\d+)?$/.test(date)) date = new Date(Math.round((+date - 25569) * 864e5)).toISOString().slice(0, 10);
          var type = String(r["구분"] || "").replace(/^\s*\d+\s*[.)]\s*/, "") || "사업현황";
          o.notes = o.notes || [];
          if (o.notes.some(function (n) { return (n.date || "") === date && String(n.text || "").trim() === text; })) { nDup++; return; }
          o.notes.push({ id: "x" + Date.now().toString(36) + "_" + i, date: date, type: type, text: text, at: new Date().toISOString(), by: me || (isAdmin ? "admin" : ""), lock: r["잠금"] === "잠금" || !!(apiMode && isAdmin), src: file.name });
          nAdd++;
        });
        Object.keys(touched).forEach(function (k) { write(touched[k].id, touched[k].o); });
        topNote = "엑셀을 합쳤습니다 · 새 회사 " + created + " · 기본 정보 보완 " + filled + " · 컨택포인트 " + ctN + "곳 · 히스토리 " + nAdd + "건 추가" + (nDup ? " (이미 있어 건너뜀 " + nDup + "건)" : "") + (Object.keys(miss).length ? " · 투자 맵에 없는 회사: " + Object.keys(miss).join(", ") : "");
        render(); flash("엑셀을 합쳤습니다");
      }).catch(function (e) { flash("엑셀을 읽지 못했습니다: " + (e && e.message || e)); });
    };
    fr.readAsArrayBuffer(file);
  }
  function pftTitle(t) {
    var unit = (String(t.title || "").match(/\(\s*단위[^)）]*[)）]/) || [])[0] || "(단위: 억원)";
    return "투자 포트폴리오 회계 반영 " + unit.replace(/\(\s*/, "(").replace(/\s*\)$/, ")");
  }
  function pfTableLoad(file) {
    if (!window.JSZip) { flash("엑셀을 읽는 도구를 불러오지 못했습니다. 새로고침 후 다시 시도하세요."); return; }
    var fr = new FileReader();
    fr.onload = function () {
      xlsxRows(fr.result).then(function (all) {
        var txt = function (r) { return (r || []).filter(function (v) { return v != null && v !== ""; }).map(String); };
        var hi = -1; for (var i = 0; i < all.length; i++) if (txt(all[i]).some(function (v) { return /회사명/.test(v); })) { hi = i; break; }
        if (hi < 0) { flash("'회사명' 머리글이 있는 표를 찾지 못했습니다"); return; }
        var header = (all[hi] || []).map(function (v) { return v == null ? "" : String(v); }); while (header.length && !header[header.length - 1]) header.pop();
        var pre = all.slice(0, hi).map(txt).filter(function (r) { return r.length; });
        var rowsOut = [], notes = [];
        all.slice(hi + 1).forEach(function (r) {
          var t = txt(r); if (!t.length) return;
          if (/^※/.test(t[0])) { notes.push(t.join(" ")); return; }
          if (t.some(function (v) { return /^(총\s*)?합\s*계$/.test(v.trim()); })) return; /* 합계 행은 표시하지 않음 */
          var row = header.map(function (_, k) { var v = r[k]; return v == null ? "" : v; });
          rowsOut.push(row);
        });
        if (!rowsOut.length) { flash("표에서 회사 행을 찾지 못했습니다"); return; }
        write(PFT_ID, { kind: "pftable", title: pre[0] ? pre[0][0] : "포트폴리오 현황", sub: pre[1] ? pre[1].join(" ") : "", header: header, rows: rowsOut, notes: notes, file: file.name, at: new Date().toISOString() });
        flash(rowsOut.length + "개 행을 표로 올렸습니다");
      }).catch(function (e) { flash("엑셀을 읽지 못했습니다: " + (e && e.message || e)); });
    };
    fr.readAsArrayBuffer(file);
  }
  /* 백업: 딜소싱 자료(보유 포트폴리오·후보 기업·명칭·기록)를 파일로 내려받고 다시 불러오기 */
  function saveBlob(name, blob) {
    var p = window.claude && typeof window.claude.use === "function" ? window.claude.use("downloads") : Promise.resolve(null);
    Promise.resolve(p).then(function (ns) { if (ns) return ns.save({ filename: name, data: blob }); throw 0; }).catch(function () {
      var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    });
  }
  /* 엑셀로 내려받기: 보유 기업 기본 정보 · 투자 내역 · 히스토리 · 후보 기업 */
  function xmlEsc(v) { return String(v == null ? "" : v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function colName(i) { var s = ""; i++; while (i) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }
  function makeXlsx(sheets) {
    var z = new window.JSZip();
    z.file("[Content_Types].xml", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' + sheets.map(function (_, i) { return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'; }).join("") + "</Types>");
    z.file("_rels/.rels", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>');
    z.file("xl/workbook.xml", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' + sheets.map(function (sh, i) { return '<sheet name="' + xmlEsc(sh.name) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; }).join("") + "</sheets></workbook>");
    z.file("xl/_rels/workbook.xml.rels", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + sheets.map(function (_, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join("") + '<Relationship Id="rId' + (sheets.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>');
    /* 스타일: 0 기본, 1 머리글, 2 줄바꿈, 3 지분율(%), 4 금액(소수 1자리) */
    z.file("xl/styles.xml", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0.0"/></numFmts><fonts count="2"><font><sz val="10"/><name val="맑은 고딕"/></font><font><b/><sz val="10"/><name val="맑은 고딕"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFDEBDD"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FFD0D5DD"/></left><right style="thin"><color rgb="FFD0D5DD"/></right><top style="thin"><color rgb="FFD0D5DD"/></top><bottom style="thin"><color rgb="FFD0D5DD"/></bottom><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="5"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"><alignment vertical="top" wrapText="1"/></xf><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf><xf numFmtId="10" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment vertical="top"/></xf><xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment vertical="top"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>');
    sheets.forEach(function (sh, si) {
      var all = [sh.head].concat(sh.rows);
      var body = all.map(function (r, ri) {
        return '<row r="' + (ri + 1) + '">' + r.map(function (v, ci) {
          var ref = colName(ci) + (ri + 1), st = ri === 0 ? 1 : ((sh.fmt || {})[ci] && typeof v === "number" ? sh.fmt[ci] : 2);
          if (v === "" || v == null) return '<c r="' + ref + '" s="' + st + '"/>';
          if (typeof v === "number" && isFinite(v)) return '<c r="' + ref + '" s="' + st + '"><v>' + v + "</v></c>";
          return '<c r="' + ref + '" s="' + st + '" t="inlineStr"><is><t xml:space="preserve">' + xmlEsc(v) + "</t></is></c>";
        }).join("") + "</row>";
      }).join("");
      z.file("xl/worksheets/sheet" + (si + 1) + ".xml", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>' + sh.widths.map(function (w, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>'; }).join("") + "</cols><sheetData>" + body + '</sheetData><autoFilter ref="A1:' + colName(sh.head.length - 1) + all.length + '"/></worksheet>');
    });
    return z.generateAsync({ type: "blob", mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  }
  function areaLabel(a) { return SUB[a] ? SUB[a].area + " > " + SUB[a].name : ""; }
  function excelSave() {
    if (!window.JSZip) { flash("엑셀 도구를 불러오지 못했습니다. 새로고침 후 다시 시도하세요."); return; }
    var pfs = list("pf").sort(function (a, b) { return String(a.name).localeCompare(String(b.name), "ko"); });
    var info = pfs.map(function (p) { return [p.name, areaLabel(p.area), p.country || "", p.memo || ""]; });
    var pcs = []; pfs.forEach(function (p) { pcList(p).forEach(function (c) { pcs.push([p.name, c.name || "", c.title || "", c.phone || "", c.email || ""]); }); });
    var inv = [], hist = [];
    pfs.forEach(function (p) {
      var iv = pfInvRows(p.name);
      if (iv && iv.rows.length) iv.rows.forEach(function (row) { inv.push([p.name].concat(iv.cols.map(function (c) { var v = row[c[0]]; return v == null ? "" : v; }))); });
      (p.notes || []).slice().sort(function (a, b) { return String(b.date || "0").localeCompare(String(a.date || "0")); }).forEach(function (n) { hist.push([p.name, n.date || "", tLabel(n.type), n.text || "", n.lock ? "잠금" : ""]); });
    });
    var iv0 = pfs.length ? pfInvRows(pfs[0].name) : null, invCols = iv0 ? iv0.cols.map(function (c) { return c[1] + ((c[1] === "원금" || c[1] === "장부가액") && iv0.unit ? "(" + iv0.unit.trim() + ")" : ""); }) : ["시기", "투자형태", "지분율", "원금", "장부가액"];
    var fmt = {}; if (iv0) iv0.cols.forEach(function (c, i) { if (c[1] === "지분율") fmt[i + 1] = 3; if (c[1] === "원금" || c[1] === "장부가액") fmt[i + 1] = 4; });
    var deals = list("deal").map(function (d) { return [d.name, d.country || "", areaLabel(d.area)]; });
    var d0 = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    makeXlsx([
      { name: "기본정보", head: ["회사명", "분야", "국가", "메모"], rows: info, widths: [30, 32, 10, 60] },
      { name: "컨택포인트", head: ["회사명", "이름", "직책", "연락처", "이메일"], rows: pcs, widths: [30, 14, 18, 18, 30] },
      { name: "투자내역", head: ["회사명"].concat(invCols), rows: inv, widths: [30, 26, 16, 10, 12, 14], fmt: fmt },
      { name: "히스토리", head: ["회사명", "작성일", "구분", "내용", "잠금"], rows: hist, widths: [30, 12, 12, 100, 8] },
      { name: "후보기업", head: ["회사명", "국가", "분야"], rows: deals, widths: [30, 10, 32] }
    ]).then(function (blob) { saveBlob("딜소싱_보유기업_" + d0 + ".xlsx", blob); flash("엑셀 파일을 내려받았습니다"); }).catch(function (e) { flash("엑셀을 만들지 못했습니다: " + (e && e.message || e)); });
  }
  function backupSave() {
    var docs = {}; Object.keys(rows).forEach(function (id) { docs[id] = stripLocal(rows[id]); });
    var d = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    saveBlob("딜소싱백업_" + d + ".json", new Blob([JSON.stringify({ app: "pod-sourcing", version: 1, savedAt: new Date().toISOString(), docs: docs }, null, 1)], { type: "application/json" }));
    flash("백업 파일을 내려받았습니다");
  }
  function backupLoad(file) {
    var fr = new FileReader();
    fr.onload = function () {
      var j; try { j = JSON.parse(fr.result); } catch (e) { flash("백업 파일을 읽지 못했습니다"); return; }
      var docs = j && j.docs; if (!docs || typeof docs !== "object") { flash("딜소싱 백업 파일이 아닙니다"); return; }
      var n = 0, names = {};
      Object.keys(rows).forEach(function (id) { var r = rows[id]; if (r && r.name) names[r.kind + "|" + pkey(r.name)] = 1; });
      Object.keys(docs).forEach(function (id) {
        var d = docs[id]; if (!d || typeof d !== "object" || rows[id]) return;
        if (apiMode && (d.kind === "co" || d.kind === "nw")) return;
        if (!apiMode && d.kind === "nwnotes") return;
        if (d.name && names[d.kind + "|" + pkey(d.name)]) return;
        write(id, d); n++;
      });
      flash(n ? n + "건을 불러왔습니다 (이미 있는 항목은 건너뜀)" : "새로 불러올 항목이 없습니다");
    };
    fr.readAsText(file);
  }
  function saveFail(err) {
    var m = apiMode ? "저장하지 못했습니다. " + (err && err.message && err.message !== "auth" ? "(" + err.message + ") " : "") + "Cloudflare에 최신 worker.js가 배포되어 있는지 확인하세요." : "저장하지 못했습니다. 편집 권한을 확인하세요.";
    if (apiMode) { apiErr = ""; flash(m); var el = document.createElement("div"); el.className = "so-note"; el.style.cssText = "border-color:#b3261e;color:#b3261e;margin-top:10px"; el.textContent = m; if (box) box.insertBefore(el, box.firstChild); } else flash(m);
  }
  function stripLocal(r) { var o = {}; Object.keys(r).forEach(function (k) { if (k.charAt(0) !== "_") o[k] = r[k]; }); return o; }
  function remove(id) { delete rows[id]; render(); Promise.resolve(db.collection("sourcing").doc(id).delete()).catch(function (err) { console.warn(err); }); }
  function move(id, dir) {
    var r = rows[id]; if (!r) return;
    var i = STATUS.map(function (s) { return s[0]; }).indexOf(r.status || "interest"), j = Math.max(0, Math.min(STATUS.length - 1, i + dir));
    if (i === j) return;
    var o = stripLocal(r); o.status = STATUS[j][0]; write(id, o);
  }

  document.addEventListener("change", function (e) {
    if (e.target && e.target.classList && e.target.classList.contains("so-nm") && box && box.contains(e.target)) { if (needAdmin()) { render(); return; } saveNames(); return; }
    if (e.target && e.target.hasAttribute && (e.target.hasAttribute("data-xl-load") || e.target.hasAttribute("data-pft-load")) && e.target.files && e.target.files[0] && needAdmin()) { e.target.value = ""; return; }
    if (e.target && e.target.hasAttribute && e.target.hasAttribute("data-xl-load") && e.target.files && e.target.files[0]) { xlImport(e.target.files[0]); e.target.value = ""; return; }
    if (e.target && e.target.hasAttribute && e.target.hasAttribute("data-histx-load") && e.target.files && e.target.files[0]) { histXlsxLoad(e.target.files[0]); e.target.value = ""; return; }
    if (e.target && e.target.hasAttribute && e.target.hasAttribute("data-hist-load") && e.target.files && e.target.files[0]) { histLoad(e.target.files[0]); e.target.value = ""; return; }
    if (e.target && e.target.hasAttribute && e.target.hasAttribute("data-pft-load") && e.target.files && e.target.files[0]) { pfTableLoad(e.target.files[0]); e.target.value = ""; return; }
    if (e.target && e.target.hasAttribute && e.target.hasAttribute("data-bk-load") && e.target.files && e.target.files[0]) { backupLoad(e.target.files[0]); e.target.value = ""; }
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && !e.isComposing && e.target && e.target.hasAttribute && e.target.hasAttribute("data-co-name")) { var ab = e.target.parentNode && e.target.parentNode.querySelector(".so-btn"); if (ab) { e.preventDefault(); ab.click(); } }
    if (e.key === "Enter" && e.target && e.target.hasAttribute && e.target.hasAttribute("data-admin-login")) { var rg = box && box.querySelector('[data-role-go="admin"]'); if (rg) rg.click(); }
    if (e.key === "Enter" && e.target && e.target.hasAttribute && e.target.hasAttribute("data-team-login")) { var rv = box && box.querySelector('[data-role-go="viewer"]'); if (rv) rv.click(); }
    if (e.key === "Enter" && e.target && e.target.hasAttribute && e.target.hasAttribute("data-api-key")) { var sv = box && box.querySelector("[data-api-save]"); if (sv) sv.click(); }
  });
  document.addEventListener("click", function (e) {
    if (!box || !box.contains(e.target)) return;
    var t;
    if ((t = e.target.closest("[data-so-tab]"))) { switchTab(t.getAttribute("data-so-tab")); return; }
    if ((t = e.target.closest("[data-so-mv]"))) { e.stopPropagation(); move(t.getAttribute("data-so-id"), +t.getAttribute("data-so-mv")); return; }
    if (e.target.closest("[data-so-bulk]")) { bulk(); return; }
    if (e.target.closest("[data-nw-sample]")) {
      var sm = JSON.parse(JSON.stringify(GUIDE.nwSample)), nowI = new Date().toISOString();
      sm.requestedAt = nowI; sm.updatedAt = nowI; if (me) sm.by = me;
      var sref = db.collection("sourcing").doc(); rows[sref.id] = sm; coSel = sref.id; render();
      Promise.resolve(sref.set(sm)).then(function () { flash("샘플을 불러왔습니다"); }).catch(function () { flash("저장하지 못했습니다. 편집 권한을 확인하세요."); });
      return;
    }
    if ((t = e.target.closest("[data-nw-add]"))) {
      var nid = t.getAttribute("data-nw-add"), nr = apiMode ? { _id: nid } : rows[nid], wrap = t.closest(".nw-add"); if (!nr || !wrap) return;
      var txt = wrap.querySelector("[data-nw-text]").value.trim(); if (!txt) { wrap.querySelector("[data-nw-text]").focus(); return; }
      saveNotes(nid, notesOf(nr).concat([{ id: "n" + Date.now().toString(36), date: wrap.querySelector("[data-nw-date]").value, type: wrap.querySelector("[data-nw-type]").value, text: txt, at: new Date().toISOString(), by: me || "" }]));
      flash("기록을 추가했습니다"); return;
    }
    if ((t = e.target.closest("[data-nw-del]"))) {
      var did = t.getAttribute("data-nw-del"), dr = apiMode ? { _id: did } : rows[did], nn = t.getAttribute("data-nw-nid"); if (!dr) return;
      if (!armed(t)) return;
      saveNotes(did, notesOf(dr).filter(function (n) { return n.id !== nn; })); return;
    }
    if ((t = e.target.closest("[data-nwc-save]"))) { var cid = t.getAttribute("data-nwc-save"); saveContact(cid, readContact(t.closest(".nw-ct"))); flash("연락처를 저장했습니다"); return; }
    if ((t = e.target.closest("[data-nw-sub]"))) {
      var ns = t.getAttribute("data-nw-sub");
      if (ns !== nwSub) { nwSub = ns; if (nwPrev && nwPrev.status !== "working") nwPrev = null; coSel = null; } /* 기관↔인물 전환 시 입력·미리보기 초기화 */
      render(); var nv = box.querySelector("[data-co-name]"); if (nv) { nv.value = ""; nv.focus(); } var hv2 = box.querySelector("[data-co-hint]"); if (hv2) hv2.value = "";
      return;
    }
    if (e.target.closest("[data-nw-look]")) { nwLook(false); return; }
    if ((t = e.target.closest("[data-nw-relook-as]"))) { nwLook(true, t.getAttribute("data-nw-relook-as")); return; }
    if (e.target.closest("[data-nw-relook]")) { nwLook(true); return; }
    if (e.target.closest("[data-nw-reg]")) { nwRegister(); return; }
    if (e.target.closest("[data-nw-cancel]")) { nwPrev = null; render(); return; }
    if (e.target.closest("[data-co-req]")) { if (apiMode) apiRequestFromForm(); else coRequest(); return; }
    var t0;
    if ((t0 = e.target.closest("[data-role-pick]"))) { roleSel = t0.getAttribute("data-role-pick"); apiErr = ""; render(); var li = box.querySelector("[data-admin-login]"); if (li) li.focus(); return; }
    if ((t0 = e.target.closest("[data-role-go]"))) {
      if (t0.getAttribute("data-role-go") === "viewer") { var tl = box.querySelector("[data-team-login]"); var tv = tl ? tl.value.trim() : ""; if (!tv) { apiErr = "일반 비밀번호를 입력하세요."; render(); return; } apiKey = tv; role = "viewer"; adminKey = ""; try { localStorage.setItem("pod-role", "viewer"); localStorage.setItem("pod-team-key", tv); localStorage.removeItem("pod-admin-key"); } catch (x) {} }
      else { var al = box.querySelector("[data-admin-login]"); var v = al ? al.value.trim() : ""; if (!v) { apiErr = "관리자 비밀번호를 입력하세요."; render(); return; } adminKey = v; role = "admin"; try { localStorage.setItem("pod-role", "admin"); localStorage.setItem("pod-admin-key", v); } catch (x) {} }
      apiErr = ""; state = "init"; apiLoad(); return;
    }
    if (e.target.closest("[data-role-switch]")) {
      if (pushSt.ep) pushDisable(true);
      adminKey = ""; apiKey = ""; role = ""; roleSel = "admin"; isAdmin = false; rows = {}; apiIdx = []; state = "init"; db = null;
      try { localStorage.removeItem("pod-role"); localStorage.removeItem("pod-admin-key"); localStorage.removeItem("pod-team-key"); } catch (x) {}
      document.body.classList.remove("so-viewer"); var teX = document.getElementById("toggle-edit"); if (teX) { if (teX.getAttribute("aria-pressed") === "true") teX.click(); teX.hidden = true; }
      if (tab !== "map") switchTab("map"); else render(); return;
    }
    if (e.target.closest("[data-api-save]")) { var kin = box.querySelector("[data-api-key]"); apiKey = kin ? kin.value.trim() : ""; try { localStorage.setItem("pod-team-key", apiKey); } catch (x) {} apiErr = ""; apiLoad(); return; }
    if (e.target.closest("[data-edit-proxy]")) { var teP = document.getElementById("toggle-edit"); if (teP) teP.click(); return; }
    if (e.target.closest("[data-admin-ask]")) { adminAsk = true; render(); var ai = box.querySelector("[data-admin-key]"); if (ai) ai.focus(); return; }
    if (e.target.closest("[data-admin-cancel]")) { adminAsk = false; render(); return; }
    if (e.target.closest("[data-admin-go]")) { var ak = box.querySelector("[data-admin-key]"); adminKey = ak ? ak.value.trim() : ""; adminAsk = false; try { localStorage.setItem("pod-admin-key", adminKey); } catch (x) {} apiFetch("/whoami").then(function (j) { isAdmin = !!(j && j.admin); if (!isAdmin) { adminKey = ""; try { localStorage.removeItem("pod-admin-key"); } catch (x) {} flash("관리자 비밀번호가 맞지 않습니다"); } else flash("관리자로 로그인했습니다"); render(); }).catch(function (er) { flash("확인하지 못했습니다: " + er.message); }); return; }
    if (e.target.closest("[data-admin-out]")) { adminKey = ""; isAdmin = false; try { localStorage.removeItem("pod-admin-key"); } catch (x) {} render(); flash("관리자에서 로그아웃했습니다"); return; }
    if (e.target.closest("[data-api-logout]")) { apiKey = ""; state = "init"; rows = {}; try { localStorage.removeItem("pod-team-key"); } catch (x) {} render(); return; }
    if (e.target.closest("[data-api-retry]")) { apiErr = ""; apiLoad(); return; }
    if (apiMode && (t = e.target.closest("[data-nw-as]"))) { var aw = apiList().filter(function (c) { return c._id === t.getAttribute("data-id"); })[0]; if (aw) { nwSub = t.getAttribute("data-nw-as"); apiRun(aw.name, aw.hint, true, "nw", nwSub); render(); } return; }
    if (apiMode && (t = e.target.closest("[data-co-rerun]"))) { var ar = apiList().filter(function (c) { return c._id === t.getAttribute("data-co-rerun"); })[0]; if (ar) apiRun(ar.name, ar.hint, true, ar.kind || "co", ar.kind === "nw" ? (isPerson(ar) ? "person" : "org") : ""); return; }
    if (apiMode && (t = e.target.closest("[data-co-del]"))) { var ad = t.getAttribute("data-co-del"), an = apiList().filter(function (c) { return c._id === ad; })[0]; if (an && armed(t)) apiDelete(ad); return; }
    if (e.target.closest("[data-co-more]")) { coMore = !coMore; render(); return; }
    if (e.target.closest("[data-bk-save]")) { backupSave(); return; }
    if (e.target.closest("[data-xl-save]")) { excelSave(); return; }
    if (e.target.closest("[data-topnote-x]")) { topNote = ""; render(); return; }
    if ((t = e.target.closest("[data-pft-sort]"))) {
      var sv = t.getAttribute("data-pft-sort");
      if (sv === "reset") pftSort = { col: -1, dir: 0 };
      else { var c = +sv, f = +t.getAttribute("data-pft-first") || -1; pftSort = pftSort.col !== c || !pftSort.dir ? { col: c, dir: f } : pftSort.dir === f ? { col: c, dir: -f } : { col: -1, dir: 0 }; }
      render(); return;
    }
    if ((t = e.target.closest("[data-pft-del]"))) { if (armed(t)) { remove(PFT_ID); flash("표를 삭제했습니다"); } return; }
    if (e.target.closest("[data-nm-edit]")) { nmEdit = true; render(); var f0 = box.querySelector(".so-nm"); if (f0) f0.focus(); return; }
    if (e.target.closest("[data-nm-cancel]")) { nmEdit = false; render(); return; }
    if ((t = e.target.closest("[data-nm-reset]"))) { if (armed(t, "한 번 더 누르면 되돌림")) { write(NM_ID, { kind: "cfg", names: {} }); flash("기본 명칭으로 되돌렸습니다"); } return; }
    if (e.target.closest("[data-nm-save]")) {
      var nmMap = {};
      box.querySelectorAll("[data-nm]").forEach(function (inp) {
        var id = inp.getAttribute("data-nm"), v = inp.value.trim(), def = (AREAS.filter(function (a) { return a.id === id; })[0] || {}).base;
        if (!def) AREAS.forEach(function (a) { a.subs.forEach(function (x) { if (x[0] === id) def = x[2]; }); });
        if (v && v !== def) nmMap[id] = v.slice(0, 40);
      });
      nmEdit = false; write(NM_ID, { kind: "cfg", names: nmMap }); flash("명칭을 저장했습니다"); return;
    }
    if ((t = e.target.closest("[data-nw-open]"))) { var oid = t.getAttribute("data-nw-open"); coSel = coSel === oid ? null : oid; render(); return; }
    if ((t = e.target.closest("[data-co-sel]"))) { coSel = t.getAttribute("data-co-sel"); render(); return; }
    if ((t = e.target.closest("[data-co-rerun]"))) { var cr = rows[t.getAttribute("data-co-rerun")]; if (cr) { var orr = stripLocal(cr); orr.status = "queued"; orr.requestedAt = new Date().toISOString(); delete orr.error; write(t.getAttribute("data-co-rerun"), orr); flash(cr.kind === "nw" ? "정보 업데이트를 요청했습니다" : "다시 조회를 요청했습니다"); } return; }
    if ((t = e.target.closest("[data-co-del]"))) { var cd = rows[t.getAttribute("data-co-del")]; if (cd && armed(t, t.classList.contains("so-x") ? "삭제" : (cd.kind === "nw" ? "팀 기록까지 삭제 · 한 번 더" : "한 번 더 누르면 삭제"))) { remove(t.getAttribute("data-co-del")); coSel = null; } return; }
    if ((t = e.target.closest("[data-co-deal]"))) {
      var cdi = t.getAttribute("data-co-deal"), cc = apiMode ? apiList().filter(function (x) { return x._id === cdi; })[0] : rows[cdi]; if (!cc) return; var rr = cc.result || {};
      form("deal", null, { name: cc.name, stage: rr.stage || "", round: rr.funding || "", source: "기업 발굴", link: rr.synergySummary || "", memo: rr.oneLiner || "" }); return;
    }
    if ((t = e.target.closest("[data-so-scr]"))) { scrSel = t.getAttribute("data-so-scr"); render(); return; }
    if ((t = e.target.closest("[data-so-sv]"))) {
      var d = rows[scrSel]; if (!d) return; var o = stripLocal(d); o.score = Object.assign({}, d.score || {}); o.score[t.getAttribute("data-so-sv")] = +t.getAttribute("data-v"); write(scrSel, o); return;
    }
    if (e.target.closest("[data-so-memo-copy]")) { if (rows[scrSel]) copyText(memoText(rows[scrSel])); return; }
    if (e.target.closest("[data-so-promote]")) { var dp = rows[scrSel]; if (dp) { var op = stripLocal(dp); op.status = "first"; write(scrSel, op); flash("초도 보고 단계로 옮겼습니다"); } return; }
    if ((t = e.target.closest("[data-so-net]"))) { netSel = t.getAttribute("data-so-net"); render(); return; }
    if (e.target.closest("[data-so-nadd]")) {
      var nm = box.querySelector("[data-so-nname]").value.trim(); if (!nm) { box.querySelector("[data-so-nname]").focus(); return; }
      write(null, { kind: "net", pf: netSel, rel: box.querySelector("[data-so-nrel]").value, name: nm, memo: box.querySelector("[data-so-nmemo]").value.trim() }); return;
    }
    if ((t = e.target.closest("[data-so-n2d]"))) {
      var n = rows[t.getAttribute("data-so-n2d")]; if (!n) return; var pf = rows[n.pf];
      write(null, { kind: "deal", name: n.name, status: "interest", area: "", country: "", source: "포트폴리오 네트워크 · " + (pf ? pf.name : "") + " (" + (n.rel || "") + ")", memo: n.memo || "" }); flash("후보로 올렸습니다"); return;
    }
    if ((t = e.target.closest("[data-so-ndel]"))) { remove(t.getAttribute("data-so-ndel")); return; }
    if ((t = e.target.closest("[data-so-sigf]"))) { sigFilter = t.getAttribute("data-so-sigf"); render(); return; }
    if (e.target.closest("[data-so-sigadd]")) { sigForm(); return; }
    if ((t = e.target.closest("[data-so-sst]"))) { var sg = rows[t.getAttribute("data-so-id")]; if (sg) { var os = stripLocal(sg); os.status = t.getAttribute("data-so-sst"); write(t.getAttribute("data-so-id"), os); } return; }
    if ((t = e.target.closest("[data-so-sdel]"))) { if (armed(t)) remove(t.getAttribute("data-so-sdel")); return; }
    if ((t = e.target.closest("[data-so-s2d]"))) {
      var sid = t.getAttribute("data-so-s2d"), x = rows[sid]; if (!x) return;
      write(null, { kind: "deal", name: x.company || x.title, status: "interest", area: x.area || "", country: x.country || "", stage: x.stage || "", link: x.fit || "", source: "시그널 · " + (x.title || x.company || "") + (x.date ? " (" + x.date + ")" : ""), memo: [x.summary, x.url].filter(Boolean).join("\n") });
      var o2 = stripLocal(x); o2.status = "promoted"; write(sid, o2); flash("후보로 올렸습니다"); return;
    }
    if (e.target.closest("[data-nws-all]")) { newsAll = !newsAll; render(); return; }
    if (e.target.closest("[data-push-open]")) { pushSheet(); return; }
    if ((t = e.target.closest("[data-push-on]"))) { pushEnable(t.getAttribute("data-push-on")).then(function () { render(); }); return; }
    if (e.target.closest("[data-push-later]")) { pushSt.later = true; pushSave(); render(); flash("나중에 투자 맵 주요 소식의 종 모양 버튼에서 켤 수 있습니다"); return; }
    if ((t = e.target.closest("[data-nws-run]"))) {
      if (t.disabled) return; t.disabled = true; t.classList.add("busy"); t.setAttribute("aria-label", "수집 중");
      fetch(API + "/news/run", { method: "POST", headers: newsHead() }).then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || r.status); return j; }); })
        .then(function (j) { news = j.items || []; newsOk = true; newsErr = ""; newsRun0 = j.lastRun || newsRun0; flash("확인한 회사: " + (j.checked || []).join(", ") + " · 새 소식 " + (j.added || 0) + "건, 같은 소식 합침 " + (j.merged || 0) + "건"); render(); })
        .catch(function (er) { flash("수집하지 못했습니다: " + er.message); render(); });
      return;
    }
    if ((t = e.target.closest("[data-nws-open]"))) {
      var nco = t.getAttribute("data-nws-open");
      if (rows[nco] && rows[nco].kind === "pf") pfView(nco, "news");
      else { var nn = news.filter(function (x) { return x.id === t.getAttribute("data-nws-id"); })[0]; if (nn) { nSeen[nn.id] = Date.now(); newsSeenSave(); render(); if (/^https:\/\//.test(nn.url)) window.open(nn.url, "_blank", "noopener"); } }
      return;
    }
    if ((t = e.target.closest("[data-so-new]"))) { form(t.getAttribute("data-so-new"), null, t.getAttribute("data-so-area") ? { area: t.getAttribute("data-so-area") } : null); return; }
    if ((t = e.target.closest("[data-so-open]"))) { var oid = t.getAttribute("data-so-open"); if (rows[oid] && rows[oid].kind === "pf") pfView(oid); else form(null, oid); }
  });
  var noteT = null;
  document.addEventListener("input", function (e) {
    if (e.target.hasAttribute && e.target.hasAttribute("data-so-scnote")) {
      var id = scrSel, val = e.target.value; clearTimeout(noteT);
      noteT = setTimeout(function () { var d = rows[id]; if (!d) return; var o = stripLocal(d); o.scoreNote = val; o.updatedAt = new Date().toISOString(); rows[id].scoreNote = val;
        Promise.resolve(db.collection("sourcing").doc(id).set(o)).catch(function (err) { console.warn(err); }); }, 600);
      return;
    }
    var t = e.target.closest && e.target.closest("[data-so-f]"); if (!t) return;
    filter[t.getAttribute("data-so-f")] = t.value;
    if (t.tagName === "SELECT") render();
    else { clearTimeout(render._t); render._t = setTimeout(function () { var pos = t.selectionStart; render(); var n = box.querySelector('[data-so-f="q"]'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (x) {} } }, 250); }
  });
  /* drag & drop between pipeline columns (desktop) */
  var dragId = null;
  document.addEventListener("dragstart", function (e) { var c = e.target.closest && e.target.closest(".so-card"); if (c) { dragId = c.getAttribute("data-so-open"); e.dataTransfer.effectAllowed = "move"; } });
  document.addEventListener("dragover", function (e) { var col = e.target.closest && e.target.closest("[data-so-col]"); if (col && dragId) { e.preventDefault(); col.classList.add("drop-on"); } });
  document.addEventListener("dragleave", function (e) { var col = e.target.closest && e.target.closest("[data-so-col]"); if (col) col.classList.remove("drop-on"); });
  document.addEventListener("drop", function (e) {
    var col = e.target.closest && e.target.closest("[data-so-col]"); if (!col || !dragId) return;
    e.preventDefault(); var r = rows[dragId]; var o = stripLocal(r); o.status = col.getAttribute("data-so-col"); write(dragId, o); dragId = null;
  });

  function start() {
    render();
    if (!(window.claude && typeof window.claude.use === "function")) { if (API) { apiMode = true; state = "init"; apiLoad(); } else { state = "denied"; render(); } return; }
    Promise.all([window.claude.use("db"), window.claude.use("user")]).then(function (res) {
      db = res[0]; var user = res[1];
      if (!db) { state = "denied"; render(); return; }
      if (user && user.id) Promise.resolve(user.id()).then(function (id) { me = id; }).catch(function () {});
      var timer = setTimeout(function () { if (state === "init") { state = "denied"; render(); } }, 10000);
      db.collection("sourcing").onSnapshot(function (snap) {
        clearTimeout(timer);
        var m = {}; snap.docs.forEach(function (d) { if (d.exists) m[d.id] = JSON.parse(JSON.stringify(d.data())); });
        rows = m; state = "ok";
        var a = document.activeElement;
        if (a && box && box.contains(a) && (a.hasAttribute("data-so-scnote") || a.hasAttribute("data-so-nname") || a.hasAttribute("data-so-nmemo") || a.getAttribute("data-so-f") === "q")) { pending = true; return; }
        render();
      }, function () { clearTimeout(timer); state = "denied"; render(); });
    }).catch(function () { state = "denied"; render(); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
