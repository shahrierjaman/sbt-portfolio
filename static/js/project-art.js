/* ==========================================================================
   project-art.js: draws the project illustrations as inline SVG.

   These are illustrations of how each project works, never screenshots.
   To show a real screenshot instead, put an <img> inside the project's
   <figure data-art="..."> in index.html and that figure is left alone.
   Hover motion for these drawings lives in assets/css/sections.css.
   ========================================================================== */
(function () {
  "use strict";

  var C = {
    ink: "#20242C",
    soft: "#3B424F",
    muted: "#6A7380",
    accent: "#7895BC",
    accentInk: "#46648E",
    accentSoft: "#A8B9CE",
    line: "#E5E8E6",
    lineStrong: "#D4D9D9",
    paper: "#FFFFFF",
    tint: "#F4F6F6",
    tintBlue: "#E8EEF6",
    rose: "#BF8F86"
  };

  /* ---------- tiny SVG helpers ---------- */
  function rect(x, y, w, h, fill, extra) {
    return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + fill + '" ' + (extra || "") + "/>";
  }
  function circle(cx, cy, r, fill, extra) {
    return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + fill + '" ' + (extra || "") + "/>";
  }
  function path(d, stroke, extra) {
    return '<path d="' + d + '" fill="none" stroke="' + stroke + '" ' + (extra || "") + "/>";
  }
  function text(x, y, value, size, fill, extra) {
    return '<text x="' + x + '" y="' + y + '" font-size="' + size + '" fill="' + fill + '" ' + (extra || "") + ">" + value + "</text>";
  }
  function bar(x, y, w, h, fill, extra) {
    return rect(x, y, w, h, fill || C.line, 'rx="' + h / 2 + '" ' + (extra || ""));
  }
  function curve(x1, y1, x2, y2) {
    var mid = (x1 + x2) / 2;
    return "M" + x1 + " " + y1 + "C" + mid + " " + y1 + " " + mid + " " + y2 + " " + x2 + " " + y2;
  }
  function svg(w, h, className, label, body) {
    return '<svg class="' + className + '" viewBox="0 0 ' + w + " " + h + '" role="img" aria-label="' + label + '">' + body + "</svg>";
  }
  function seeded(seed) {
    return function () {
      seed = (seed + 0x6d2b79f5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  var measurer = document.createElement("canvas").getContext("2d");
  function width(value, size, weight) {
    measurer.font = (weight || 400) + " " + size + 'px Inter, system-ui, sans-serif';
    return measurer.measureText(value).width;
  }

  /* ======================================================================
     1. Fake News Detector: article words linked to word-level attributions
     ====================================================================== */
  function fakeNews() {
    var out = "";
    // paper with a second sheet behind it
    out += rect(50, 50, 316, 430, C.tint, 'rx="10" stroke="' + C.line + '"');
    out += rect(38, 38, 316, 430, C.paper, 'rx="10" stroke="' + C.lineStrong + '"');
    out += text(62, 70, "Sample article", 12, C.muted);
    out += circle(326, 66, 4, C.accentSoft) + circle(312, 66, 4, C.line);
    out += path("M62 84H330", C.line);

    // [x, y, size, weight, words before, highlighted word, contribution]
    var lines = [
      [62, 118, 20, 600, "Files reveal a ", "shocking", 0.92],
      [62, 146, 20, 600, "traffic fix called a ", "miracle", 0.74],
      [62, 200, 13.5, 400, "Insiders say the plan is ", "secret", 0.56],
      [62, 224, 13.5, 400, "and will end all jams ", "overnight", 0.4],
      [62, 292, 13.5, 400, "Yet a university ", "study", -0.5],
      [62, 316, 13.5, 400, "cites figures from ", "officials", -0.34]
    ];
    [[168, 262], [240, 246], [254, 268], [338, 236], [352, 262], [376, 214], [400, 258], [414, 248], [428, 150]]
      .forEach(function (b) { out += bar(62, b[0], b[1], 6, C.line); });

    // chart frame
    out += text(412, 62, "Which words moved the score", 12.5, C.ink, 'font-weight="600"');
    out += text(576, 88, "toward real", 11, C.accentInk, 'text-anchor="end"');
    out += text(592, 88, "toward fake", 11, "#9A675E");
    out += path("M584 98V366", C.lineStrong);

    var rows = [116, 162, 208, 254, 300, 346];
    lines.forEach(function (l, i) {
      var x = l[0], y = l[1], size = l[2], weight = l[3], before = l[4], word = l[5], value = l[6];
      var bw = width(before, size, weight);
      var ww = width(word, size, weight);
      var color = value > 0 ? C.rose : C.accent;
      var strength = Math.abs(value);
      var midY = y - size * 0.3;
      var rowY = rows[i];

      out += text(x, y, before, size, weight > 400 ? C.ink : C.soft, 'font-weight="' + weight + '" xml:space="preserve"');
      out += '<g class="tok" data-i="' + i + '">';
      out += rect(x + bw - 3, y - size * 0.92, ww + 6, size * 1.24, color, 'rx="3" fill-opacity="' + (0.14 + strength * 0.28).toFixed(2) + '"');
      out += text(x + bw, y, word, size, C.ink, 'font-weight="' + weight + '"');
      out += path("M" + (x + bw + ww + 3).toFixed(1) + " " + midY.toFixed(1) + "H356C382 " + midY.toFixed(1) + " 380 " + rowY + " 404 " + rowY,
        color, 'class="link" stroke-width="1.1" stroke-opacity="0.65"');
      out += circle(404, rowY, 2.4, color);
      out += text(412, rowY + 4, word, 12.5, C.soft);
      var length = (strength * 96).toFixed(1);
      out += rect(value > 0 ? 585 : 583 - strength * 96, rowY - 8, length, 16, color, 'rx="3"');
      out += rect(410, rowY - 18, 284, 36, "transparent");
      out += "</g>";
    });

    // output scale
    out += path("M412 386H684", C.line);
    out += text(412, 414, "Model reading", 12, C.muted);
    out += text(635, 416, "Likely fake", 13, C.ink, 'text-anchor="middle" font-weight="600"');
    out += rect(412, 430, 136, 8, C.accent, 'fill-opacity="0.35" rx="4"');
    out += rect(548, 430, 136, 8, C.rose, 'fill-opacity="0.4" rx="4"');
    out += circle(635, 434, 8.5, C.paper, 'stroke="' + C.ink + '" stroke-width="2"');
    out += text(412, 462, "Real", 11.5, C.muted);
    out += text(684, 462, "Fake", 11.5, C.muted, 'text-anchor="end"');

    return svg(720, 520, "art-fn",
      "Illustration: words in a sample article are linked to bars showing how much each pushed the prediction toward real or fake.", out);
  }

  function enableFakeNewsHover(figure) {
    var chart = figure.querySelector("svg");
    var tokens = chart.querySelectorAll(".tok");
    function activate(index) {
      chart.classList.toggle("has-active", index !== null);
      tokens.forEach(function (token) {
        token.classList.toggle("is-active", token.getAttribute("data-i") === index);
      });
    }
    chart.addEventListener("pointerover", function (event) {
      var token = event.target.closest(".tok");
      activate(token ? token.getAttribute("data-i") : null);
    });
    chart.addEventListener("pointerleave", function () { activate(null); });
  }

  /* ======================================================================
     2. WhatsApp Chat Analyzer: conversation, activity, sentiment, words
     ====================================================================== */
  function chatAnalyzer() {
    var out = "";
    var rand = seeded(12);

    // conversation panel
    out += rect(22, 22, 196, 356, C.tint, 'rx="10" stroke="' + C.line + '"');
    out += circle(44, 46, 9, C.accentSoft);
    out += bar(60, 40, 66, 6, C.soft, 'fill-opacity="0.75"') + bar(60, 50, 38, 4, C.lineStrong);
    out += path("M22 66H218", C.line);
    var bubbles = [["l", 126, [100, 74]], ["r", 106, [82]], ["l", 94, [68]], ["r", 138, [114, 90]], ["l", 118, [94, 52]], ["r", 88, [62]], ["l", 108, [84]]];
    var y = 78;
    bubbles.forEach(function (b) {
      var h = 12 + b[2].length * 11;
      var x = b[0] === "l" ? 34 : 206 - b[1];
      out += rect(x, y, b[1], h, b[0] === "l" ? C.paper : "#DCE6F3", 'rx="8" stroke="' + (b[0] === "l" ? C.line : "#D2DEEE") + '"');
      b[2].forEach(function (w, i) {
        out += bar(x + 11, y + 9 + i * 11, w, 4, b[0] === "l" ? C.lineStrong : C.accentSoft);
      });
      y += h + 9;
    });

    // activity heatmap: 7 days x 24 hours
    out += text(240, 40, "Activity by day and hour", 12, C.soft, 'font-weight="600"');
    ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].forEach(function (day, r) {
      var cy = 52 + r * 18;
      out += text(240, cy + 11, day, 9.5, C.muted);
      for (var h = 0; h < 24; h++) {
        var evening = Math.exp(-Math.pow((h - 21) / 2.4, 2));
        var noon = 0.55 * Math.exp(-Math.pow((h - 13) / 2, 2));
        var weekend = r > 4 ? 0.3 * Math.exp(-Math.pow((h - 23) / 3, 2)) : 0;
        var level = Math.min(1, 0.07 + evening * 0.75 + noon + weekend + (rand() - 0.5) * 0.18);
        out += rect(266 + h * 14.4, cy, 12, 15, C.accentInk,
          'class="cell" style="--c:' + h + '" rx="2.5" fill-opacity="' + Math.max(0.06, level).toFixed(2) + '"');
      }
    });
    out += text(266, 192, "0h", 9.5, C.muted) + text(439, 192, "12h", 9.5, C.muted) + text(609, 192, "23h", 9.5, C.muted, 'text-anchor="end"');

    // sentiment flow
    out += text(240, 230, "Sentiment over time", 12, C.soft, 'font-weight="600"');
    var values = [0.1, 0.35, 0.6, 0.4, 0.05, -0.35, -0.55, -0.2, 0.25, 0.55, 0.8, 0.6, 0.3, 0.45, 0.15, -0.15, 0.05, 0.4, 0.7, 0.55];
    var base = 306;
    var pts = values.map(function (v, i) { return [240 + i * (226 / (values.length - 1)), base - v * 52]; });
    var d = "M" + pts[0][0] + " " + pts[0][1];
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || pts[i + 1];
      d += "C" + (p1[0] + (p2[0] - p0[0]) / 6).toFixed(1) + " " + (p1[1] + (p2[1] - p0[1]) / 6).toFixed(1) + " " +
        (p2[0] - (p3[0] - p1[0]) / 6).toFixed(1) + " " + (p2[1] - (p3[1] - p1[1]) / 6).toFixed(1) + " " +
        p2[0].toFixed(1) + " " + p2[1].toFixed(1);
    }
    var area = d + "L466 " + base + "L240 " + base + "Z";
    out += '<defs><clipPath id="chat-up"><rect x="236" y="240" width="236" height="' + (base - 240) + '"/></clipPath>' +
      '<clipPath id="chat-down"><rect x="236" y="' + base + '" width="236" height="60"/></clipPath></defs>';
    out += '<path d="' + area + '" fill="' + C.accent + '" fill-opacity="0.2" clip-path="url(#chat-up)"/>';
    out += '<path d="' + area + '" fill="' + C.rose + '" fill-opacity="0.25" clip-path="url(#chat-down)"/>';
    out += path("M240 " + base + "H466", C.lineStrong, 'stroke-dasharray="3 4"');
    out += path(d, C.accentInk, 'class="sentiment" pathLength="1" stroke-width="1.8" stroke-linecap="round"');

    // word frequency structure
    out += text(494, 230, "Frequent words", 12, C.soft, 'font-weight="600"');
    [[30, 76], [22, 63], [34, 52], [26, 43], [19, 34], [28, 27], [23, 20]].forEach(function (row, r) {
      var ry = 246 + r * 17;
      out += bar(494, ry + 1.5, row[0], 5, C.lineStrong);
      out += rect(536, ry - 1, row[1], 10, C.accent, 'class="freq" style="--r:' + r + '" rx="3" fill-opacity="' + (1 - r * 0.11).toFixed(2) + '"');
    });

    return svg(640, 400, "art-chat",
      "Illustration: a chat conversation beside an activity heatmap, a sentiment timeline and word frequency bars.", out);
  }

  /* ======================================================================
     3. Career Pilot AI: resume to skill nodes to matching roles
     ====================================================================== */
  function careerPilot() {
    var out = "";
    out += rect(32, 54, 134, 332, C.tint, 'rx="9" stroke="' + C.line + '"');
    out += rect(24, 46, 134, 332, C.paper, 'rx="9" stroke="' + C.lineStrong + '"');
    out += circle(46, 74, 11, C.tintBlue) + bar(65, 66, 70, 7, C.soft) + bar(65, 79, 48, 5, C.accentSoft);

    var marked = [140, 196, 252, 308];
    [112, 168, 224, 280, 336].forEach(function (y) { out += bar(40, y, 36, 5, C.accentInk, 'fill-opacity="0.7"'); });
    [[126, 94], [154, 74], [182, 98], [210, 66], [238, 90], [266, 100], [294, 70], [322, 92], [350, 98], [362, 62]]
      .forEach(function (l) { out += bar(40, l[0], l[1], 5, C.line); });
    marked.forEach(function (y, i) { out += rect(36, y - 4, [92, 76, 100, 70][i], 12, C.accent, 'rx="3" fill-opacity="0.3"'); });

    var skills = { Python: 82, NLP: 150, Statistics: 218, SQL: 286, "Machine learning": 354 };
    var roles = [["ML Engineer", 118, 0.88], ["NLP Intern", 218, 0.7], ["Data Analyst", 318, 0.6]];

    // resume -> skills
    [[140, "Python"], [196, "NLP"], [252, "Statistics"], [308, "SQL"], [308, "Machine learning"]].forEach(function (e) {
      var from = 36 + [92, 76, 100, 70][marked.indexOf(e[0])];
      out += path(curve(from, e[0] + 2, 194, skills[e[1]]), C.accentSoft, 'stroke-width="1"');
    });
    // skills -> roles
    [["NLP", 218], ["Python", 318], ["SQL", 318], ["Statistics", 318], ["Statistics", 118]].forEach(function (e) {
      out += path(curve(300, skills[e[0]], 344, e[1]), C.lineStrong, 'stroke-width="1.1"');
    });
    // the strongest pathway
    ["Python", "NLP", "Machine learning"].forEach(function (name) {
      out += path(curve(300, skills[name], 344, 118), C.accentInk, 'class="path-best" stroke-width="1.8"');
    });

    Object.keys(skills).forEach(function (name) {
      var y = skills[name];
      var best = name === "Python" || name === "NLP" || name === "Machine learning";
      out += rect(194, y - 13, 106, 26, best ? C.tintBlue : C.paper, 'rx="13" stroke="' + (best ? C.accent : C.lineStrong) + '"');
      out += text(247, y + 4, name, 11.5, C.ink, 'text-anchor="middle"');
    });

    roles.forEach(function (role, i) {
      var y = role[1];
      if (i === 0) out += rect(340, y - 27, 120, 54, "none", 'class="ring" rx="12" stroke="' + C.accentSoft + '" stroke-width="3"');
      out += rect(344, y - 23, 112, 46, C.paper, 'rx="9" stroke="' + (i === 0 ? C.accentInk : C.lineStrong) + '"');
      out += text(354, y - 3, role[0], 12, C.ink, 'font-weight="600"');
      out += bar(354, y + 8, 92, 5, C.line);
      out += bar(354, y + 8, Math.round(92 * role[2]), 5, i === 0 ? C.accentInk : C.accentSoft);
    });
    out += text(400, 80, "Best match", 11, C.accentInk, 'text-anchor="middle" font-weight="600"');
    out += text(91, 402, "Resume", 11, C.muted, 'text-anchor="middle"');
    out += text(247, 402, "Skills", 11, C.muted, 'text-anchor="middle"');
    out += text(400, 402, "Roles", 11, C.muted, 'text-anchor="middle"');

    return svg(480, 432, "art-career",
      "Illustration: lines in a resume connect to skill nodes, which connect to job roles with the best match highlighted.", out);
  }

  /* ======================================================================
     4. Model Playground: dataset, preprocessing options, model comparison
     ====================================================================== */
  function modelPlayground() {
    var out = "";
    var rand = seeded(4);

    out += text(24, 36, "Dataset", 12, C.soft, 'font-weight="600"');
    for (var r = 0; r < 6; r++) {
      for (var c = 0; c < 5; c++) {
        out += rect(24 + c * 31, 48 + r * 16, 31, 16, r === 0 ? C.tintBlue : C.paper, 'stroke="' + C.lineStrong + '" stroke-width="0.8"');
        out += bar(29 + c * 31, 54 + r * 16, r === 0 ? 20 : Math.round(7 + rand() * 14), 4, r === 0 ? C.accentInk : C.accentSoft);
      }
    }

    out += text(214, 36, "Preprocessing", 12, C.soft, 'font-weight="600"');
    [["test size", 0.34, 40], ["rare threshold", 0.66, -34]].forEach(function (s, i) {
      var y = 62 + i * 34;
      var x0 = 308, len = 144, pos = s[1] * len;
      out += text(214, y + 4, s[0], 11.5, C.ink);
      out += bar(x0, y - 2, len, 4, C.line);
      out += rect(x0, y - 2, pos.toFixed(1), 4, C.accent, 'class="fill" rx="2" style="--sx:' + ((pos + s[2]) / pos).toFixed(3) + '"');
      out += '<g class="knob" style="--dx:' + s[2] + 'px">' + circle((x0 + pos).toFixed(1), y, 7.5, C.paper, 'stroke="' + C.accentInk + '" stroke-width="1.6"') + "</g>";
    });
    // a ticked option, like the feature-selection checkbox in the app
    out += text(214, 134, "feature selection", 11.5, C.ink);
    out += rect(316, 122, 16, 16, C.accentInk, 'rx="4"') + path("M319.5 130.5l3 3 5-6", C.paper, 'stroke-width="2" stroke-linecap="round" stroke-linejoin="round"');

    var models = [["Random forest", C.accentInk], ["SVM", C.accent], ["Logistic reg.", C.accentSoft]];
    models.forEach(function (m, i) {
      var cx = 86 + i * 154;
      out += path("M99 144C99 166 " + cx + " 160 " + cx + " 184", C.lineStrong, 'stroke-width="1.1"');
      out += rect(cx - 62, 184, 124, 30, C.paper, 'rx="8" stroke="' + C.lineStrong + '"');
      out += circle(cx - 46, 199, 4.5, m[1]);
      out += text(cx - 35, 203, m[0], 11.5, C.ink);
    });

    out += path("M24 228H456", C.line);
    out += text(24, 252, "ROC curves", 12, C.soft, 'font-weight="600"');
    out += path("M30 266V398H232", C.lineStrong);
    out += path("M30 398L232 266", C.lineStrong, 'stroke-dasharray="3 4"');
    function roc(k) {
      var d = "M30 398";
      for (var i = 1; i <= 30; i++) {
        var fpr = i / 30;
        var tpr = 1 - Math.pow(1 - fpr, k);
        d += "L" + (30 + fpr * 202).toFixed(1) + " " + (398 - tpr * 132).toFixed(1);
      }
      return d;
    }
    [[4.2, 6.5], [2.7, 4.1], [1.7, 2.3]].forEach(function (k, i) {
      out += path(roc(k[0]), models[i][1], 'class="curve-before" stroke-width="1.8"');
      out += path(roc(k[1]), models[i][1], 'class="curve-after" stroke-width="1.8"');
    });

    out += text(268, 252, "Comparison", 12, C.soft, 'font-weight="600"');
    [364, 331, 298].forEach(function (gy) { out += path("M268 " + gy + "H456", C.line); });
    out += path("M268 398H456", C.lineStrong);
    [[290, 112, 1.08], [346, 94, 1.15], [402, 76, 1.05]].forEach(function (b, i) {
      out += rect(b[0], 398 - b[1], 32, b[1], models[i][1], 'class="bar" rx="3" style="--sy:' + b[2] + '"');
    });

    return svg(480, 432, "art-play",
      "Illustration: a dataset and preprocessing options feeding three models, compared with ROC curves and bars.", out);
  }

  /* ======================================================================
     5. Movie Recommender: film details -> TF-IDF -> cosine similarity,
        blended 70/30 with popularity, top five
     ====================================================================== */
  function poster(cx, cy, w, h, kind, strong) {
    var x = cx - w / 2, y = cy - h / 2;
    var out = rect(x, y, w, h, C.paper, 'rx="5" stroke="' + (strong ? C.accentInk : C.lineStrong) + '"' + (strong ? ' stroke-width="1.6"' : ""));
    out += rect(x + 4, y + 4, w - 8, h * 0.62, strong ? C.tintBlue : C.tint, 'rx="3"');
    var my = y + 4 + h * 0.31, s = w * 0.2;
    if (kind === 0) out += circle(cx, my, s, C.accent, 'fill-opacity="0.75"');
    if (kind === 1) out += '<path d="M' + (cx - s) + " " + (my + s) + "L" + cx + " " + (my - s) + "L" + (cx + s) + " " + (my + s) + 'Z" fill="' + C.accentSoft + '"/>';
    if (kind === 2) out += path("M" + (cx - s) + " " + (my + s) + "L" + (cx + s) + " " + (my - s) + "M" + (cx - s) + " " + (my + s * 0.1) + "L" + (cx + s * 0.1) + " " + (my - s), C.accentInk, 'stroke-width="2"');
    if (kind === 3) out += rect(cx - s * 0.8, my - s * 0.8, s * 1.6, s * 1.6, C.accentInk, 'fill-opacity="0.55" rx="2"');
    out += bar(x + 5, y + h - 14, w - 10, 3.5, C.lineStrong) + bar(x + 5, y + h - 8, (w - 10) * 0.6, 3.5, C.line);
    return out;
  }

  // one bar split in two: the dark part is similarity, the light part popularity
  function blend(x, y, dark, light) {
    return rect(x, y, dark + light, 8, C.accentSoft, 'rx="4"') +
      rect(x, y, dark, 8, C.accentInk, 'rx="4"') +
      rect(x + dark - 4, y, 4, 8, C.accentInk);
  }

  function movieRecommender() {
    var out = "";
    var rand = seeded(9);
    var details = [["Overview", 92], ["Genres", 144], ["Keywords", 196], ["Top 3 cast", 248], ["Director", 300]];
    var strip = { x: 268, y: 82, w: 16, h: 228 };
    var rows = [90, 146, 202, 258, 314];
    var similarity = [0.92, 0.84, 0.76, 0.68, 0.6];
    var popularity = [0.8, 0.7, 0.8, 0.9, 0.7];
    var full = 150;

    // the chosen film is described by five text fields ...
    details.forEach(function (d) { out += path(curve(105, 196, 148, d[1]), C.accentSoft, 'stroke-width="1.1"'); });
    // ... which are merged into one TF-IDF vector ...
    details.forEach(function (d) { out += path(curve(236, d[1], strip.x, 196), C.lineStrong, 'stroke-width="1.1"'); });
    // ... and compared with every other film; a thicker line means a closer match
    rows.forEach(function (y, i) {
      var first = i === 0;
      out += path(curve(strip.x + strip.w, 196, 388, y), first ? C.accentInk : C.accentSoft,
        (first ? 'class="path-best" ' : "") + 'stroke-width="' + (2.2 - i * 0.28).toFixed(2) + '"');
    });

    out += poster(74, 196, 62, 88, 0, true);

    details.forEach(function (d) {
      out += rect(148, d[1] - 13, 88, 26, C.paper, 'rx="13" stroke="' + C.lineStrong + '"');
      out += text(192, d[1] + 4, d[0], 11, C.ink, 'text-anchor="middle"');
    });

    for (var k = 0; k < 19; k++) {
      out += rect(strip.x, strip.y + k * 12, strip.w, 10, C.accentInk, 'rx="2.5" fill-opacity="' + (0.12 + rand() * 0.8).toFixed(2) + '"');
    }

    out += rect(384, rows[0] - 27, 236, 54, "none", 'class="halo" rx="12" stroke="' + C.accentSoft + '" stroke-width="2.5"');
    rows.forEach(function (y, i) {
      var first = i === 0;
      out += rect(388, y - 23, 228, 46, C.paper, 'rx="9" stroke="' + (first ? C.accentInk : C.lineStrong) + '"' + (first ? ' stroke-width="1.6"' : ""));
      out += poster(410, y, 28, 38, (i + 1) % 4, first);
      out += bar(434, y - 15, 92 - i * 8, 6, C.soft, 'fill-opacity="0.75"');
      out += bar(434, y - 4, 56, 4, C.lineStrong);
      out += blend(434, y + 7, Math.round(full * 0.7 * similarity[i]), Math.round(full * 0.3 * popularity[i]));
      out += text(604, y + 4, String(i + 1), 11, first ? C.accentInk : C.muted, 'text-anchor="middle" font-weight="600"');
    });

    out += text(74, 36, "Chosen film", 11, C.muted, 'text-anchor="middle"');
    out += text(192, 36, "Film details", 11, C.muted, 'text-anchor="middle"');
    out += text(276, 68, "TF-IDF", 11, C.muted, 'text-anchor="middle"');
    out += text(276, 332, "5,000 features", 10.5, C.muted, 'text-anchor="middle"');
    out += text(336, 36, "Cosine similarity", 11, C.muted, 'text-anchor="middle"');
    out += text(502, 36, "Top 5", 11, C.muted, 'text-anchor="middle"');

    out += rect(388, 376, 10, 10, C.accentInk, 'rx="2"') + text(404, 385, "Similarity 70%", 11, C.muted);
    out += rect(510, 376, 10, 10, C.accentSoft, 'rx="2"') + text(526, 385, "Popularity 30%", 11, C.muted);

    return svg(640, 400, "art-movie",
      "Illustration: a chosen film's details become a TF-IDF vector, are compared by cosine similarity, blended with popularity and ranked into five recommendations.", out);
  }

  /* ======================================================================
     6. SentimentScope: movie review -> TF-IDF features -> two-class confidence
     ====================================================================== */
  function sentimentScope() {
    var out = "";
    var tokens = [["The", 0], ["film", 0], ["is", 0], ["really", 0.5], ["beautiful", 0.9], ["to", 0], ["watch,", 0.2], ["but", -0.2], ["the", 0], ["ending", 0], ["feels", 0], ["painfully", -0.6], ["slow.", -0.75]];

    out += text(24, 36, "Review text", 12, C.soft, 'font-weight="600"');
    out += rect(24, 48, 244, 272, C.paper, 'rx="10" stroke="' + C.lineStrong + '"');
    var x = 40, y = 66;
    tokens.forEach(function (t) {
      var w = width(t[0], 15.5) + 18;
      if (x + w > 256) { x = 40; y += 44; }
      var strength = Math.abs(t[1]);
      var fill = t[1] > 0 ? C.accent : t[1] < 0 ? C.rose : C.tint;
      out += rect(x, y, w.toFixed(1), 32, fill, 'rx="6" fill-opacity="' + (strength ? (0.16 + strength * 0.34).toFixed(2) : 1) + '"');
      out += text(x + 9, y + 21, t[0], 15.5, C.ink);
      x += w + 6;
    });
    out += rect(40, 290, 10, 10, C.accent, 'rx="2" fill-opacity="0.6"') + text(56, 299, "positive", 11, C.muted);
    out += rect(120, 290, 10, 10, C.rose, 'rx="2" fill-opacity="0.6"') + text(136, 299, "negative", 11, C.muted);

    out += text(312, 36, "TF-IDF", 12, C.soft, 'font-weight="600" text-anchor="middle"');
    tokens.forEach(function (t, i) {
      var fy = 48 + i * 21;
      var strength = Math.abs(t[1]);
      out += rect(299, fy, 26, 18, t[1] > 0 ? C.accentInk : t[1] < 0 ? C.rose : C.line,
        'rx="3" fill-opacity="' + (strength ? (0.25 + strength * 0.75).toFixed(2) : 1) + '"');
    });
    out += path(curve(268, 184, 299, 184), C.accentSoft, 'class="feed" stroke-width="1.2"');

    out += text(390, 36, "Class confidence", 12, C.soft, 'font-weight="600"');
    [["Positive", 0.78, C.accentInk, 120], ["Negative", 0.22, C.rose, 248]].forEach(function (row, r) {
      var cy = row[3];
      out += path(curve(325, 184, 382, cy), C.accentSoft, 'class="feed" stroke-width="1.1"');
      out += text(390, cy - 12, row[0], 12.5, C.ink, r === 0 ? 'font-weight="600"' : "");
      out += bar(390, cy - 2, 224, 12, C.tint);
      out += rect(390, cy - 2, Math.round(224 * row[1]), 12, row[2], 'class="conf" style="--r:' + r + '" rx="6"');
    });
    out += text(614, 108, "predicted", 11, C.accentInk, 'text-anchor="end"');

    return svg(640, 360, "art-senti",
      "Illustration: words in a movie review highlighted by how positive or negative they are, turned into TF-IDF features and then into positive and negative confidence bars.", out);
  }

  /* ---------- draw each figure when it gets close to the screen ---------- */
  var makers = {
    "fake-news": fakeNews,
    "chat-analyzer": chatAnalyzer,
    "career-pilot": careerPilot,
    "model-playground": modelPlayground,
    "movie-recommender": movieRecommender,
    "sentiment-scope": sentimentScope
  };

  function draw(figure) {
    var make = makers[figure.dataset.art];
    if (!make || figure.querySelector("img, svg")) return;
    figure.innerHTML = make() + '<figcaption class="art-label">Illustration</figcaption>';
    if (figure.dataset.art === "fake-news") enableFakeNewsHover(figure);
  }

  function start() {
    var figures = document.querySelectorAll("figure[data-art]");
    if (!("IntersectionObserver" in window)) {
      figures.forEach(draw);
      return;
    }
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        draw(entry.target);
        observer.unobserve(entry.target);
      });
    }, { rootMargin: "700px 0px" });
    figures.forEach(function (figure) { observer.observe(figure); });
    window.addEventListener("beforeprint", function () { figures.forEach(draw); });
  }

  // Text is measured to place highlights, so wait for the web font first.
  if (document.fonts && document.fonts.load) {
    Promise.all([
      document.fonts.load('400 14px "Inter"'),
      document.fonts.load('600 20px "Inter"')
    ]).then(start, start);
  } else {
    start();
  }
})();
