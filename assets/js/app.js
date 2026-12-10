/* ==========================================================================
   생활비 절감 허브 — app.js
   바닐라 JS. 라이브러리 없음. 모든 저장은 localStorage에만 합니다.
   ========================================================================== */
(function () {
  "use strict";

  var CFG = window.SITE_CONFIG || { SITE: {}, AFFILIATE: {} };
  var D = window.DATA || { categories: [], items: [], checklist: [], faq: [], fixedCostPresets: [], examples: [] };
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var nf = new Intl.NumberFormat("ko-KR");

  /* ---------------------------------------------------------------- 저장소 */
  var store = {
    get: function (key, fallback) {
      try {
        var raw = localStorage.getItem(key);
        return raw === null ? fallback : JSON.parse(raw);
      } catch (e) { return fallback; }
    },
    set: function (key, value) {
      try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* 사생활 보호 모드 등 */ }
    }
  };

  /* ------------------------------------------------------- UTM(유입 경로) */
  /* 블로그·SNS에서 ?utm_source=… 로 들어온 값을 이 탭(sessionStorage)에만
     기억했다가, 사이트 밖으로 나가는 링크에 그대로 붙여 줍니다.
     서버로 보내지 않고, 탭을 닫으면 사라집니다. */
  var utm = (function () {
    var KEY = "ldh.utm";
    var cfg = CFG.UTM || {};
    var KEYS = (cfg.keys && cfg.keys.length) ? cfg.keys :
      ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"];
    var map = {};

    function load() {
      try {
        var raw = sessionStorage.getItem(KEY);
        var parsed = raw ? JSON.parse(raw) : {};
        map = (parsed && typeof parsed === "object") ? parsed : {};
      } catch (e) { map = {}; }
    }

    function capture() {
      load();
      var changed = false;
      try {
        var q = new URLSearchParams(window.location.search);
        KEYS.forEach(function (k) {
          var v = q.get(k);
          if (v) { map[k] = String(v).slice(0, 120); changed = true; }
        });
        if (changed) sessionStorage.setItem(KEY, JSON.stringify(map));
      } catch (e) { /* 구형 브라우저·사생활 모드 */ }
      return map;
    }

    function apply(url) {
      if (cfg.enabled === false || !url) return url;
      var out = url;
      KEYS.forEach(function (k) {
        if (!map[k]) return;
        if (out.indexOf(k + "=") !== -1) return;   // 이미 붙어 있으면 그대로
        out += (out.indexOf("?") === -1 ? "?" : "&") + k + "=" + encodeURIComponent(map[k]);
      });
      return out;
    }

    return { capture: capture, apply: apply, all: function () { return map; } };
  })();

  /* ---------------------------------------------------- 방문 통계(선택) */
  /* config.js의 CLOUDFLARE_BEACON_TOKEN이 채워졌을 때만 스크립트를 넣습니다.
     토큰이 비어 있으면 아무것도 넣지 않습니다 — 빈·가짜 스크립트 금지. */
  function initAnalytics() {
    var A = CFG.ANALYTICS || {};
    var token = String(A.CLOUDFLARE_BEACON_TOKEN || "").trim();
    if (!token || !/^[A-Za-z0-9_-]{16,64}$/.test(token)) return;
    var s = document.createElement("script");
    s.defer = true;
    s.src = "https://static.cloudflareinsights.com/beacon.min.js";
    s.setAttribute("data-cf-beacon", JSON.stringify({ token: token }));
    document.head.appendChild(s);
  }

  /* ---------------------------------------------------------------- 테마 */
  function initTheme() {
    var saved = store.get("ldh.theme", null);
    var prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    var theme = saved || (prefersDark ? "dark" : "light");
    document.documentElement.setAttribute("data-theme", theme);

    var btn = $("#theme-toggle");
    if (!btn) return;
    syncThemeButton(btn, theme);

    btn.addEventListener("click", function () {
      var next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      store.set("ldh.theme", next);
      syncThemeButton(btn, next);
    });
  }

  function syncThemeButton(btn, theme) {
    var isDark = theme === "dark";
    btn.setAttribute("aria-pressed", String(isDark));
    btn.setAttribute("aria-label", isDark ? "라이트 모드로 바꾸기" : "다크 모드로 바꾸기");
    btn.setAttribute("title", isDark ? "라이트 모드" : "다크 모드");
  }

  /* ---------------------------------------------------------------- 헤더 */
  function initHeader() {
    var header = $(".site-header");
    var navToggle = $("#nav-toggle");
    var nav = $("#primary-nav");

    if (header) {
      var onScroll = function () {
        header.classList.toggle("is-stuck", window.scrollY > 8);
      };
      onScroll();
      window.addEventListener("scroll", onScroll, { passive: true });
    }

    if (navToggle && nav) {
      navToggle.addEventListener("click", function () {
        var open = nav.classList.toggle("is-open");
        navToggle.setAttribute("aria-expanded", String(open));
      });
      nav.addEventListener("click", function (e) {
        if (e.target.closest("a")) {
          nav.classList.remove("is-open");
          navToggle.setAttribute("aria-expanded", "false");
        }
      });
      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && nav.classList.contains("is-open")) {
          nav.classList.remove("is-open");
          navToggle.setAttribute("aria-expanded", "false");
          navToggle.focus();
        }
      });
    }
  }

  /* ---------------------------------------------------------------- 카드 */
  var state = { cat: "all", q: "" };

  function catName(id) {
    for (var i = 0; i < D.categories.length; i++) {
      if (D.categories[i].id === id) return D.categories[i].name;
    }
    return "";
  }

  function searchUrl(kind, q) {
    var query = encodeURIComponent(q);
    if (kind === "coupang") return utm.apply("https://www.coupang.com/np/search?q=" + query);
    return utm.apply("https://search.shopping.naver.com/search/all?query=" + query);
  }

  function affiliateLink(id) {
    var A = CFG.AFFILIATE || {};
    if (!A.enabled || !A.links) return "";
    return A.links[id] ? utm.apply(A.links[id]) : "";
  }

  function esc(str) {
    return String(str).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function cardHtml(item, index) {
    var checks = item.checks.map(function (c) { return "<li>" + esc(c) + "</li>"; }).join("");
    var aff = affiliateLink(item.id);
    var affBtn = aff
      ? '<a class="link-btn is-affiliate" href="' + esc(aff) + '" target="_blank" rel="sponsored noopener noreferrer">' +
        icon("cart") + "판매처에서 보기 <span class='sr-only'>(제휴 링크, 새 창)</span></a>"
      : "";

    return '' +
      '<article class="card cat-' + esc(item.cat) + ' reveal" data-cat="' + esc(item.cat) + '" ' +
        'data-search="' + esc((item.title + " " + item.sub + " " + item.checks.join(" ")).toLowerCase()) + '">' +
        '<div class="card-top">' +
          '<span class="idx">' + String(index + 1).padStart(2, "0") + "</span>" +
          '<span class="cat">' + esc(catName(item.cat)) + "</span>" +
        "</div>" +
        '<div class="card-body">' +
          "<h3>" + esc(item.title) + "</h3>" +
          '<p class="sub">' + icon("tag") + "<span>" + esc(item.sub) + "</span>" +
            icon("clock") + "<span>" + esc(item.cycle) + "</span></p>" +
          '<p class="why">' + esc(item.why) + "</p>" +
          "<ul class=\"checks\">" + checks + "</ul>" +
          '<details class="tip"><summary>실전 팁</summary><p>' + esc(item.tip) + "</p></details>" +
          '<div class="card-actions">' +
            '<a class="link-btn" href="' + searchUrl("naver", item.q) + '" target="_blank" rel="noopener noreferrer">' +
              icon("search") + "최저가 검색</a>" +
            '<a class="link-btn" href="' + searchUrl("coupang", item.q) + '" target="_blank" rel="noopener noreferrer">' +
              icon("bag") + "쿠팡에서 보기</a>" +
            affBtn +
          "</div>" +
        "</div>" +
      "</article>";
  }

  function icon(name) {
    var paths = {
      tag: '<path d="M3 12V5a2 2 0 0 1 2-2h7l9 9-9 9-9-9Z"/><circle cx="8" cy="8" r="1.4"/>',
      clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
      search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
      bag: '<path d="M6 8h12l-1 12H7L6 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
      cart: '<path d="M3 4h2l2.5 11h10L20 8H6"/><circle cx="9" cy="19" r="1.4"/><circle cx="17" cy="19" r="1.4"/>'
    };
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      (paths[name] || "") + "</svg>";
  }

  function renderCards() {
    var grid = $("#cards");
    if (!grid) return;
    var q = state.q.trim().toLowerCase();
    var visible = 0;
    var html = D.items.map(function (item, i) {
      var matchCat = state.cat === "all" || item.cat === state.cat;
      var hay = (item.title + " " + item.sub + " " + item.why + " " + item.tip + " " + item.checks.join(" ")).toLowerCase();
      var matchQ = !q || hay.indexOf(q) !== -1;
      if (matchCat && matchQ) { visible++; return cardHtml(item, i); }
      return "";
    }).join("");

    grid.innerHTML = html || '<p class="empty">조건에 맞는 품목이 없습니다. 다른 검색어나 분류를 골라 보세요.</p>';

    var count = $("#result-count");
    if (count) {
      count.innerHTML = "품목 <b>" + visible + "</b>개" + (state.cat !== "all" ? " · " + esc(catName(state.cat)) : "");
    }
    observeReveal();
  }

  function initFilters() {
    var chips = $$("#chips .chip");
    chips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        state.cat = chip.getAttribute("data-cat") || "all";
        chips.forEach(function (c) { c.setAttribute("aria-pressed", String(c === chip)); });
        renderCards();
      });
    });

    var input = $("#card-search");
    if (input) {
      var t = null;
      input.addEventListener("input", function () {
        clearTimeout(t);
        t = setTimeout(function () { state.q = input.value; renderCards(); }, 120);
      });
    }
    renderCards();
  }

  /* ---------------------------------------------------------------- 계산기 */
  var UNITS = {
    g:   { base: "g",   dim: "mass", toBase: 1,    per: 100, label: "100g" },
    kg:  { base: "g",   dim: "mass", toBase: 1000, per: 100, label: "100g" },
    ml:  { base: "ml",  dim: "vol",  toBase: 1,    per: 100, label: "100mL" },
    L:   { base: "ml",  dim: "vol",  toBase: 1000, per: 100, label: "100mL" },
    ea:  { base: "ea",  dim: "ea",   toBase: 1,    per: 1,   label: "개" },
    roll:{ base: "ea",  dim: "ea",   toBase: 1,    per: 1,   label: "롤" },
    mae: { base: "ea",  dim: "ea",   toBase: 1,    per: 1,   label: "매" },
    m:   { base: "m",   dim: "len",  toBase: 1,    per: 1,   label: "m" }
  };

  function num(v) {
    var n = parseFloat(String(v).replace(/[^0-9.]/g, ""));
    return isFinite(n) && n > 0 ? n : 0;
  }

  function unitPrice(price, amount, unitKey) {
    var u = UNITS[unitKey];
    if (!u) return null;
    var baseAmount = amount * u.toBase;
    if (!price || !baseAmount) return null;
    var perBase = price / baseAmount;
    return {
      value: Math.round(perBase * u.per),
      raw: perBase * u.per,
      unit: u.per + u.base, dim: u.dim, label: u.label
    };
  }

  function won(n) { return nf.format(Math.round(n)); }

  function readCalc(prefix) {
    var price = num($("#" + prefix + "-price").value);
    var amount = num($("#" + prefix + "-amount").value);
    var unit = $("#" + prefix + "-unit").value;
    return { price: price, amount: amount, unit: unit, result: unitPrice(price, amount, unit) };
  }

  function updateCalc() {
    var a = readCalc("a");
    var b = readCalc("b");

    [["a", a], ["b", b]].forEach(function (pair) {
      var el = $("#" + pair[0] + "-unitprice");
      var r = pair[1].result;
      if (!el) return;
      if (r) {
        el.querySelector(".val").textContent = won(r.value) + "원";
        el.querySelector(".unit").textContent = "/ " + r.label;
      } else {
        el.querySelector(".val").textContent = "—";
        el.querySelector(".unit").textContent = "/ " + (UNITS[pair[1].unit] ? UNITS[pair[1].unit].label : "");
      }
      el.classList.toggle("is-best", !!(r && a.result && b.result && r.value < (pair[1] === a ? b.result.value : a.result.value)));
    });

    var v = $("#verdict");
    if (!v) return;
    var iconEl = v.querySelector(".icon");
    var msg = v.querySelector(".msg");
    var diff = v.querySelector(".diff");

    if (a.result && b.result && a.result.dim !== b.result.dim) {
      iconEl.style.background = "var(--danger)";
      msg.innerHTML = "단위 종류가 달라 비교할 수 없습니다. <strong>무게(g·kg)</strong>끼리, <strong>부피(mL·L)</strong>끼리 비교해 주세요.";
      diff.textContent = "";
      return;
    }
    if (!a.result || !b.result) {
      iconEl.style.background = "";
      msg.innerHTML = "양쪽의 <strong>가격</strong>과 <strong>용량</strong>을 입력하면 더 싼 쪽을 알려 드립니다.";
      diff.innerHTML = "";
      return;
    }

    var cheaper = a.result.value < b.result.value ? "A" : (b.result.value < a.result.value ? "B" : null);
    var smallRaw = Math.min(a.result.raw, b.result.raw);
    var bigRaw = Math.max(a.result.raw, b.result.raw);
    var pct = bigRaw > 0 ? ((bigRaw - smallRaw) / bigRaw) * 100 : 0;
    var moneyDiff = Math.abs(a.result.value - b.result.value);

    iconEl.style.background = "var(--brand)";
    if (!cheaper) {
      msg.innerHTML = "두 상품의 단가가 <strong>같습니다</strong>. 배송비·무료배송 기준으로 결정하세요.";
      diff.innerHTML = "<small>차이</small>0원";
    } else {
      msg.innerHTML = "<strong>" + cheaper + " 상품</strong>이 " + a.result.label + " 기준으로 더 쌉니다.";
      diff.innerHTML = "<small>차이</small>" + pct.toFixed(1) + "% (" + won(moneyDiff) + "원)";
    }
  }

  function exampleById(id) {
    var list = D.examples || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    return null;
  }

  function fillSide(prefix, data) {
    if (!data) return;
    var nameEl = $("#" + prefix + "-name");
    var priceEl = $("#" + prefix + "-price");
    var amountEl = $("#" + prefix + "-amount");
    var unitEl = $("#" + prefix + "-unit");
    if (nameEl) nameEl.value = data.name || "";
    if (priceEl) priceEl.value = data.price || "";
    if (amountEl) amountEl.value = data.amount || "";
    if (unitEl) unitEl.value = data.unit || "ea";
  }

  function showCalcSource(text) {
    var src = $("#calc-source");
    if (!src) return;
    src.textContent = text || "";
    src.hidden = !text;
  }

  function applyExample(id) {
    var ex = exampleById(id);
    if (!ex) return;
    fillSide("a", ex.a);
    fillSide("b", ex.b);
    updateCalc();
    showCalcSource("불러온 예시 — " + (ex.source || ""));
    saveCalc(ex.source || "");
    var calc = $("#calc");
    if (calc && calc.scrollIntoView) calc.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function clearCalc() {
    ["a", "b"].forEach(function (p) {
      ["name", "price", "amount"].forEach(function (f) {
        var el = $("#" + p + "-" + f);
        if (el) el.value = "";
      });
    });
    updateCalc();
    showCalcSource("");
    saveCalc("");
    var badge = $("#calc-restored");
    if (badge) badge.hidden = true;
  }

  /* 계산기 입력값 자동 저장 — 서버가 아니라 이 브라우저(localStorage)에만.
     휴대폰에서 다시 열어도 지난번 가격·용량이 그대로 남아 있습니다. */
  var CALC_KEY = "ldh.calc";
  var CALC_SIDES = ["a", "b"];
  var CALC_FIELDS = ["name", "price", "amount", "unit"];

  function calcSnapshot() {
    var out = {};
    CALC_SIDES.forEach(function (p) {
      CALC_FIELDS.forEach(function (f) {
        var el = $("#" + p + "-" + f);
        out[p + "-" + f] = el ? String(el.value) : "";
      });
    });
    return out;
  }

  function saveCalc(source) {
    store.set(CALC_KEY, { v: calcSnapshot(), src: source || "", at: Date.now() });
  }

  function restoreCalc() {
    var saved = store.get(CALC_KEY, null);
    if (!saved || !saved.v || typeof saved.v !== "object") return false;
    var hasNumber = false;
    CALC_SIDES.forEach(function (p) {
      CALC_FIELDS.forEach(function (f) {
        var el = $("#" + p + "-" + f);
        var v = saved.v[p + "-" + f];
        if (!el || typeof v !== "string" || v === "") return;
        el.value = v;
        if (f === "price" || f === "amount") hasNumber = true;
      });
    });
    if (!hasNumber) return false;
    if (saved.src) showCalcSource("지난번 불러온 예시 — " + saved.src);
    return true;
  }

  function initCalc() {
    var calc = $("#calc-app");
    if (!calc) return;
    CALC_SIDES.forEach(function (p) {
      CALC_FIELDS.forEach(function (f) {
        var el = $("#" + p + "-" + f);
        if (!el) return;
        el.addEventListener("input", function () {
          showCalcSource("");     // 직접 고치면 예시 출처 표시는 지웁니다
          updateCalc();
          saveCalc("");
        });
        el.addEventListener("change", function () {
          updateCalc();
          saveCalc("");
        });
      });
      var priceEl = $("#" + p + "-price");
      if (priceEl) {
        priceEl.addEventListener("focusout", function () {
          var n = num(priceEl.value);
          priceEl.value = n ? nf.format(Math.round(n)) : "";
          updateCalc();
          saveCalc("");
        });
      }
    });
    $$("[data-example]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        applyExample(btn.getAttribute("data-example"));
      });
    });

    var clearBtn = $("#calc-clear");
    if (clearBtn) clearBtn.addEventListener("click", clearCalc);

    if (restoreCalc()) {
      var badge = $("#calc-restored");
      if (badge) badge.hidden = false;
    }
    updateCalc();
  }

  /* ---------------------------------------------------------------- 체크리스트 */
  function initChecklist() {
    var box = $("#checklist");
    if (!box) return;

    var done = store.get("ldh.checklist", []);
    if (!Array.isArray(done)) done = [];

    box.innerHTML = D.checklist.map(function (item) {
      var checked = done.indexOf(item.id) !== -1;
      return '<label class="check-item">' +
        '<input type="checkbox" value="' + esc(item.id) + '"' + (checked ? " checked" : "") + ">" +
        "<span>" + esc(item.text) + "</span></label>";
    }).join("");

    var sync = function () {
      var ids = $$('input[type="checkbox"]', box).filter(function (i) { return i.checked; })
        .map(function (i) { return i.value; });
      store.set("ldh.checklist", ids);
      var total = D.checklist.length;
      var pct = total ? Math.round((ids.length / total) * 100) : 0;
      var bar = $("#check-progress");
      var count = $("#check-count");
      if (bar) bar.style.width = pct + "%";
      if (count) count.textContent = ids.length + "/" + total;
      var pb = $("#check-progressbar");
      if (pb) pb.setAttribute("aria-valuenow", String(ids.length));
    };

    box.addEventListener("change", sync);
    var reset = $("#check-reset");
    if (reset) {
      reset.addEventListener("click", function () {
        $$('input[type="checkbox"]', box).forEach(function (i) { i.checked = false; });
        sync();
      });
    }
    sync();
  }

  /* ---------------------------------------------------------------- 고정비 */
  function initCosts() {
    var wrapEl = $("#cost-rows");
    if (!wrapEl) return;

    var rows = store.get("ldh.costs", null);
    if (!Array.isArray(rows) || !rows.length) {
      rows = [{ name: "", amount: "" }, { name: "", amount: "" }];
    }

    function rowHtml(row) {
      return '<div class="cost-row">' +
        '<input class="input cost-name" type="text" placeholder="예: 넷플릭스" aria-label="고정비 항목" value="' + esc(row.name) + '">' +
        '<input class="input cost-amount" type="text" inputmode="numeric" placeholder="0" aria-label="월 금액(원)" value="' + esc(row.amount) + '">' +
        '<button type="button" class="cost-del" aria-label="이 항목 삭제">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>' +
        "</button></div>";
    }

    function paint() {
      wrapEl.innerHTML = rows.map(rowHtml).join("");
    }

    function total() {
      var sum = 0;
      var filled = 0;
      $$(".cost-amount", wrapEl).forEach(function (el) {
        var n = num(el.value);
        if (n > 0) { sum += n; filled++; }
      });
      var t = $("#cost-total");
      if (t) t.textContent = won(sum);
      var hint = $("#cost-hint");
      if (hint) {
        hint.textContent = filled
          ? filled + "개 항목, 한 달 " + won(sum) + "원입니다. 이 중 1년 동안 안 쓴 것이 있다면 그게 첫 번째 해지 후보입니다."
          : "항목과 금액을 넣으면 합계가 나옵니다. 구독·통신비부터 채워 보세요.";
      }
      return sum;
    }

    function save() {
      var data = $$(".cost-row", wrapEl).map(function (r) {
        return { name: $(".cost-name", r).value, amount: $(".cost-amount", r).value };
      });
      store.set("ldh.costs", data);
      rows = data;
    }

    wrapEl.addEventListener("input", function (e) {
      if (e.target.classList.contains("cost-amount")) {
        var v = e.target.value.replace(/[^0-9]/g, "");
        if (v !== e.target.value) e.target.value = v;
      }
      total();
      save();
    });

    wrapEl.addEventListener("focusout", function (e) {
      if (!e.target.classList.contains("cost-amount")) return;
      var n = num(e.target.value);
      if (n > 0) e.target.value = nf.format(Math.round(n));
      total();
      save();
    });

    wrapEl.addEventListener("click", function (e) {
      var btn = e.target.closest(".cost-del");
      if (!btn) return;
      var row = btn.closest(".cost-row");
      var idx = $$(".cost-row", wrapEl).indexOf(row);
      if (idx === -1) return;
      rows.splice(idx, 1);
      if (!rows.length) rows.push({ name: "", amount: "" });
      paint();
      total();
      save();
    });

    var add = $("#cost-add");
    if (add) {
      add.addEventListener("click", function () {
        save();
        rows.push({ name: "", amount: "" });
        paint();
        total();
        var inputs = $$(".cost-name", wrapEl);
        if (inputs.length) inputs[inputs.length - 1].focus();
      });
    }

    $$(".preset").forEach(function (p) {
      p.addEventListener("click", function () {
        save();
        var last = rows[rows.length - 1];
        if (last && !last.name && !last.amount) {
          last.name = p.getAttribute("data-name") || p.textContent.trim();
        } else {
          rows.push({ name: p.getAttribute("data-name") || p.textContent.trim(), amount: "" });
        }
        paint();
        total();
        save();
        var names = $$(".cost-name", wrapEl);
        if (names.length) names[names.length - 1].focus();
      });
    });

    paint();
    total();
  }

  /* ---------------------------------------------------------------- FAQ · 고지 */
  function initFaq() {
    var box = $("#faq");
    if (!box) return;
    /* HTML에 이미 정적 Q&A를 적어 두었으면(검색·AI가 읽을 수 있게) 다시 그리지 않습니다. */
    if (box.querySelector("details")) return;
    box.innerHTML = D.faq.map(function (f) {
      return "<details><summary>" + esc(f.q) + '</summary><div class="a">' + esc(f.a) + "</div></details>";
    }).join("");
  }

  function initDisclosure() {
    var box = $("#affiliate-disclosure");
    if (!box) return;
    var A = CFG.AFFILIATE || {};
    var programs = (A.programs || []).filter(function (p) { return p && p.trim(); });
    var txt = A.disclosure || "이 사이트의 일부 링크는 제휴 링크입니다.";
    if (A.enabled && programs.length) {
      txt += " 현재 참여 프로그램: " + programs.join(", ") + ".";
    }
    box.innerHTML = "<strong>제휴(대가성) 고지</strong> — " + esc(txt);
  }

  /* ---------------------------------------------------------------- 기타 */
  function initReveal() {
    if (!("IntersectionObserver" in window)) {
      $$(".reveal").forEach(function (el) { el.classList.add("in"); });
      return;
    }
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add("in");
          io.unobserve(en.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });
    observeReveal();
    // 안전장치: 어떤 이유로든 관찰이 동작하지 않으면 2.5초 뒤 모두 보이게 합니다.
    setTimeout(function () {
      $$(".reveal:not(.in)").forEach(function (el) { el.classList.add("in"); });
    }, 2500);
  }
  var io = null;
  function observeReveal() {
    if (!io) return;
    $$(".reveal:not(.in)").forEach(function (el) { io.observe(el); });
  }

  function initYear() {
    $$("[data-year]").forEach(function (el) { el.textContent = String(new Date().getFullYear()); });
  }

  function initCopyLink() {
    var btn = $("#copy-link");
    if (!btn) return;
    btn.addEventListener("click", function () {
      var url = window.location.origin + window.location.pathname;
      var done = function () {
        var old = btn.getAttribute("data-label") || btn.textContent;
        btn.setAttribute("data-label", old);
        btn.textContent = "링크 복사됨";
        setTimeout(function () { btn.textContent = btn.getAttribute("data-label"); }, 1800);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(done, function () { window.prompt("주소를 복사하세요", url); });
      } else {
        window.prompt("주소를 복사하세요", url);
      }
    });
  }

  /* ---------------------------------------------------------------- 시작 */
  function boot() {
    utm.capture();
    initAnalytics();
    initTheme();
    initHeader();
    initFilters();
    initCalc();
    initChecklist();
    initCosts();
    initFaq();
    initDisclosure();
    initReveal();
    initYear();
    initCopyLink();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
