// ============================================================
// 16 型人格测试 · 答题 / 计分 / 结果 / 保存逻辑
// ============================================================
(function () {
  "use strict";

  var cfg = window.APP_CONFIG || {};
  var DIMS = window.DIMENSIONS || {};
  var QUESTIONS = window.QUESTIONS || [];
  var TYPES = window.TYPES || {};
  var DIM_ORDER = ["EI", "SN", "TF", "JP"];

  var mode = "pro";      // 'pro' | 'basic' | 'quick'
  var questions = [];
  var answers = [];      // null | { choice: 'a' | 'b' }
  var index = 0;
  var lastResult = null; // 用于分享文本

  function $(id) { return document.getElementById(id); }
  var viewHome = $("view-home");
  var viewTest = $("view-test");
  var viewResult = $("view-result");

  function showView(v) {
    viewHome.classList.toggle("hidden", v !== "home");
    viewTest.classList.toggle("hidden", v !== "test");
    viewResult.classList.toggle("hidden", v !== "result");
    window.scrollTo(0, 0);
  }

  // ---------- 初始化 ----------
  function init() {
    $("site-name").textContent = cfg.siteName || "16 型人格测试";
    $("site-subtitle").textContent = cfg.subtitle || "性格倾向测试";
    $("site-disclaimer").textContent = cfg.disclaimer || "非官方 MBTI，仅供娱乐与自我探索参考";
    $("result-disclaimer").textContent = cfg.disclaimer || "";
    document.title = (cfg.siteName || "16 型人格测试") + " · " + (cfg.subtitle || "性格倾向测试");

    function versionTotal(m) {
      var v = (cfg.versions || {})[m];
      var perDim = (v && v.perDim) || {};
      var sum = 0;
      DIM_ORDER.forEach(function (d) { sum += perDim[d] || 0; });
      return sum;
    }
    $("pro-desc").textContent = versionTotal("pro") + " 题 · 约 30–45 分钟";
    $("basic-desc").textContent = versionTotal("basic") + " 题 · 约 15–25 分钟";
    $("quick-desc").textContent = versionTotal("quick") + " 题 · 约 8–12 分钟";

    var modeBtns = document.querySelectorAll(".mode-btn");
    Array.prototype.forEach.call(modeBtns, function (btn) {
      btn.addEventListener("click", function () {
        startTest(btn.getAttribute("data-mode"));
      });
    });

    $("btn-prev").addEventListener("click", function () {
      if (index > 0) { index--; renderQuestion(); }
    });
    $("btn-next").addEventListener("click", function () {
      if (index < questions.length - 1) { index++; renderQuestion(); }
    });
    $("btn-submit").addEventListener("click", finish);
    $("btn-share").addEventListener("click", shareResult);
    $("btn-retry").addEventListener("click", function () { startTest(mode); });
    $("btn-home").addEventListener("click", function () { showView("home"); });

    var shared = parseHash();
    if (shared) {
      showView("result");
      renderSharedResult(shared);
    } else {
      showView("home");
    }
  }

  // ---------- 组装题目 ----------
  function buildQuestions(m) {
    var v = (cfg.versions || {})[m];
    var perDim = (v && v.perDim) || {};
    var list = [];
    DIM_ORDER.forEach(function (dim) {
      var n = perDim[dim] || 0;
      QUESTIONS.filter(function (q) { return q.dim === dim; })
        .slice(0, n)
        .forEach(function (q) { list.push(q); });
    });
    return list;
  }

  function startTest(m) {
    mode = m;
    questions = buildQuestions(m);
    answers = questions.map(function () { return null; });
    index = 0;
    showView("test");
    renderQuestion();
  }

  // ---------- 渲染当前题 ----------
  function renderQuestion() {
    var q = questions[index];
    $("question-text").textContent = q.text;

    var pct = Math.round(((index + 1) / questions.length) * 100);
    $("progress-fill").style.width = pct + "%";
    $("progress-text").textContent = (index + 1) + " / " + questions.length;

    var opts = $("options");
    opts.innerHTML = "";
    [["a", q.a], ["b", q.b]].forEach(function (pair) {
      var choice = pair[0];
      var text = pair[1];
      var btn = document.createElement("button");
      btn.className = "option";
      if (answers[index] && answers[index].choice === choice) btn.classList.add("selected");
      btn.innerHTML =
        '<span class="option-key">' + choice.toUpperCase() + '</span>' +
        '<span class="option-text">' + text + '</span>';
      btn.addEventListener("click", function () {
        answers[index] = { choice: choice };
        renderQuestion();
      });
      opts.appendChild(btn);
    });

    $("btn-prev").disabled = index === 0;
    $("btn-prev").style.visibility = index === 0 ? "hidden" : "visible";
    var isLast = index === questions.length - 1;
    $("btn-next").classList.toggle("hidden", isLast);
    $("btn-submit").classList.toggle("hidden", !isLast);
  }

  // ---------- 完成并出结果 ----------
  function finish() {
    var unanswered = [];
    answers.forEach(function (a, i) { if (!a) unanswered.push(i); });
    if (unanswered.length) {
      index = unanswered[0];
      renderQuestion();
      alert("还有 " + unanswered.length + " 题未作答，请完成后再查看结果。");
      return;
    }

    var result = computeResult();
    lastResult = result;
    showView("result");
    renderResult(result);
    setHash(result);
    saveLocal(result);

    var record = buildRecord(result);
    saveResponse(record).then(function (res) { setSaveStatus(res); });
  }

  function computeResult() {
    var tally = {};
    DIM_ORDER.forEach(function (dim) { tally[dim] = { a: 0, b: 0 }; });
    questions.forEach(function (q, i) {
      var a = answers[i];
      if (a) tally[q.dim][a.choice]++;
    });

    var code = "";
    var dims = [];
    DIM_ORDER.forEach(function (dim) {
      var d = DIMS[dim];
      var t = tally[dim];
      var total = t.a + t.b;
      var aPct = total === 0 ? 50 : Math.round((t.a / total) * 100);
      var letter = t.a > t.b ? d.a : (t.b > t.a ? d.b : d.tiebreak);
      var tie = total > 0 && t.a === t.b;
      code += letter;
      dims.push({
        dim: dim,
        a: d.a, b: d.b,
        aLabel: d.aLabel, bLabel: d.bLabel,
        aCount: t.a, bCount: t.b,
        aPct: aPct,
        letter: letter,
        tie: tie,
      });
    });
    return { code: code, dims: dims, tally: tally };
  }

  // ---------- 渲染结果 ----------
  function renderResult(result) {
    var type = TYPES[result.code] || { name: result.code, desc: "", keywords: [] };
    $("result-code").textContent = result.code;
    $("result-name").textContent = type.name;
    $("result-desc").textContent = type.desc || "";

    var dimsEl = $("result-dims");
    dimsEl.innerHTML = "";
    result.dims.forEach(function (d) {
      var row = document.createElement("div");
      row.className = "dim-row";
      row.innerHTML =
        '<div class="dim-head"><span>' + d.aLabel + '</span><span>' + d.bLabel + '</span></div>' +
        '<div class="dim-bar"><div class="dim-fill" style="width:' + d.aPct + '%"></div></div>' +
        '<div class="dim-values"><span>' + d.a + ' ' + d.aPct + '%</span>' +
        '<span>' + d.b + ' ' + (100 - d.aPct) + '%</span></div>';
      dimsEl.appendChild(row);
    });

    var kw = $("result-keywords");
    kw.innerHTML = "";
    (type.keywords || []).forEach(function (w) {
      var s = document.createElement("span");
      s.className = "chip";
      s.textContent = w;
      kw.appendChild(s);
    });

    $("save-status").textContent = result.shared ? "来自朋友分享的结果" : "";
  }

  function renderSharedResult(shared) {
    var code = shared.code;
    var dims = DIM_ORDER.map(function (dim, i) {
      var d = DIMS[dim];
      var aPct = shared.pct[i] || 50;
      return {
        dim: dim, a: d.a, b: d.b,
        aLabel: d.aLabel, bLabel: d.bLabel,
        aCount: null, bCount: null,
        aPct: aPct, letter: code[i], tie: false,
      };
    });
    lastResult = { code: code, dims: dims };
    renderResult({ code: code, dims: dims, shared: true });
  }

  // ---------- 记录与保存 ----------
  function getVisitorId() {
    var key = "mbti16_visitor_id";
    try {
      var id = localStorage.getItem(key);
      if (!id) {
        if (window.crypto && typeof window.crypto.randomUUID === "function") {
          id = window.crypto.randomUUID();
        } else {
          id = "v-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 12);
        }
        localStorage.setItem(key, id);
      }
      return id;
    } catch (e) {
      return "unknown";
    }
  }

  function buildRecord(result) {
    var answersArr = questions.map(function (q, i) {
      var a = answers[i];
      return {
        i: i + 1,
        dim: q.dim,
        text: q.text,
        choice: a ? a.choice : null,
        selected: a ? (a.choice === "a" ? q.a : q.b) : null,
      };
    });
    var scores = {};
    result.dims.forEach(function (d) {
      var o = {};
      o[d.a] = d.aCount;
      o[d.b] = d.bCount;
      scores[d.dim] = o;
    });

    return {
      version: mode,
      visitor_id: getVisitorId(),
      result_type: result.code,
      total: questions.length,
      scores: scores,
      answers: answersArr,
    };
  }

  function saveResponse(record) {
    if (!cfg.supabaseUrl || !cfg.supabaseAnonKey) {
      return Promise.resolve({ ok: false, reason: "noconfig" });
    }
    var table = cfg.supabaseTable || "responses";
    var url = cfg.supabaseUrl.replace(/\/+$/, "") + "/rest/v1/" + table;
    return fetch(url, {
      method: "POST",
      headers: {
        "apikey": cfg.supabaseAnonKey,
        "Content-Type": "application/json",
        "Prefer": "return=minimal",
      },
      body: JSON.stringify(record),
    }).then(function (res) {
      if (res.ok) return { ok: true };
      return res.text().then(function (t) { return { ok: false, reason: "http", detail: t }; });
    }).catch(function (e) {
      return { ok: false, reason: "network", detail: String(e) };
    });
  }

  function setSaveStatus(res) {
    var el = $("save-status");
    if (res.ok) {
      el.textContent = "答题结果已保存";
    } else if (res.reason === "noconfig") {
      el.textContent = "";
    } else {
      el.textContent = "结果已保存到本地";
    }
  }

  function saveLocal(result) {
    try {
      var key = "mbti16_history";
      var arr = JSON.parse(localStorage.getItem(key) || "[]");
      arr.unshift({
        type: result.code,
        mode: mode,
        time: new Date().toISOString(),
        dims: result.dims.map(function (d) {
          return { dim: d.dim, letter: d.letter, aPct: d.aPct };
        }),
      });
      localStorage.setItem(key, JSON.stringify(arr.slice(0, 50)));
    } catch (e) { /* ignore */ }
  }

  // ---------- 分享 ----------
  function shareResult() {
    if (!lastResult) return;
    var type = TYPES[lastResult.code] || {};
    var lines = [];
    lines.push("【" + (cfg.siteName || "16 型人格测试") + "】我的结果：" + lastResult.code + " " + (type.name || ""));
    lastResult.dims.forEach(function (d) {
      lines.push(d.aLabel + " " + d.aPct + "% · " + d.bLabel + " " + (100 - d.aPct) + "%");
    });
    lines.push("—— " + (cfg.disclaimer || "非官方 MBTI，仅供娱乐与自我探索参考"));
    lines.push(location.href.split("#")[0] + "#" + encodeHash(lastResult));
    copyText(lines.join("\n"));
  }

  function copyText(text) {
    var done = function () {
      var btn = $("btn-share");
      var old = btn.textContent;
      btn.textContent = "已复制";
      setTimeout(function () { btn.textContent = old; }, 1500);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text); done(); });
    } else {
      fallbackCopy(text);
      done();
    }
  }

  function fallbackCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); } catch (e) { /* ignore */ }
    document.body.removeChild(ta);
  }

  // ---------- URL hash 分享 ----------
  function setHash(result) {
    try { location.hash = encodeHash(result); } catch (e) { /* ignore */ }
  }

  function encodeHash(result) {
    var pct = result.dims.map(function (d) { return d.aPct; }).join("-");
    return result.code + "-" + pct;
  }

  function parseHash() {
    var h = location.hash.replace(/^#/, "");
    if (!h) return null;
    var m = h.match(/^([A-Z]{4})-(\d+)-(\d+)-(\d+)-(\d+)$/);
    if (!m) return null;
    var code = m[1];
    if (!TYPES[code]) return null;
    return {
      code: code,
      pct: [parseInt(m[2], 10), parseInt(m[3], 10), parseInt(m[4], 10), parseInt(m[5], 10)],
    };
  }

  document.addEventListener("DOMContentLoaded", init);
})();
