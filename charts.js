var charts = {};

if (window.Chart) {
  Chart.defaults.font = { family: "Inter, sans-serif", size: 11 };
  Chart.defaults.color = "#7C6A6F";
  Chart.defaults.borderColor = "#D5C5C8";
  Chart.defaults.layout.padding = { top: 14, right: 14, bottom: 4, left: 4 };
  Chart.defaults.elements.line.tension = 0;
  Chart.defaults.elements.line.borderWidth = 2.5;
  Chart.defaults.elements.line.borderCapStyle = "round";
  Chart.defaults.elements.line.borderJoinStyle = "round";
  Chart.defaults.elements.point.radius = 5;
  Chart.defaults.elements.point.hoverRadius = 8;
  Chart.defaults.elements.point.borderWidth = 2;
  Chart.defaults.elements.point.hoverBorderWidth = 2;
  Chart.defaults.elements.bar.borderRadius = 5;
  Chart.defaults.elements.bar.borderSkipped = false;
  Chart.defaults.datasets.line.clip = false;
  Chart.defaults.datasets.line.fill = false;
  Chart.defaults.datasets.bar.maxBarThickness = 46;
  Chart.defaults.scale.grid.color = "rgba(124,106,111,0.10)";
  Chart.defaults.scale.border.display = false;
  Chart.defaults.scale.ticks.padding = 8;
  Chart.defaults.plugins.legend.labels.usePointStyle = true;
  Chart.defaults.plugins.legend.labels.pointStyle = "circle";
  Chart.defaults.plugins.legend.labels.boxWidth = 8;
  Chart.defaults.plugins.legend.labels.boxHeight = 8;
  Chart.defaults.plugins.legend.labels.padding = 16;
  Chart.defaults.plugins.tooltip.padding = 10;
  Chart.defaults.plugins.tooltip.cornerRadius = 6;
  Chart.defaults.plugins.tooltip.boxPadding = 4;
  Chart.defaults.plugins.tooltip.usePointStyle = true;
} else {
  console.error("Chart.js did not load - chart.umd.js may be missing or blocked.");
}

function writeText(c, txt, color) {
  var ctx = c.getContext("2d");
  ctx.clearRect(0, 0, c.width, c.height);
  ctx.save();
  ctx.font = "13px Inter, sans-serif";
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.fillText(txt, c.width / 2, c.height / 2);
  ctx.restore();
}

function noData(id) {
  var c = document.getElementById(id);
  if (charts[id]) {
    charts[id].destroy();
    delete charts[id];
  }
  writeText(c, "No data logged yet", "#A6898E");
}

function drawChart(id, stuff) {
  var c = document.getElementById(id);
  if (!window.Chart) {
    writeText(c, "Charting library failed to load - check chart.umd.js is present", "#AD4A48");
    return;
  }
  if (charts[id]) charts[id].destroy();
  charts[id] = new Chart(c.getContext("2d"), stuff);
}

function dateAxis() {
  return {
    grid: { display: false },
    ticks: {
      maxTicksLimit: 10,
      callback: function (v) {
        return niceDate(this.getLabelForValue(v));
      },
    },
  };
}

function lineChart(id, arr, which, y, getVal) {
  var shapes = { QR: "circle", DM: "rectRot", VR: "triangle", SJT: "rect" };
  var lines = [];
  for (const s of which) {
    let vals = [];
    for (const e of arr) {
      vals.push(e.section == s ? getVal(e) : null);
    }
    lines.push({
      label: s,
      data: vals,
      borderColor: colors[s],
      backgroundColor: colors[s],
      pointBackgroundColor: colors[s],
      pointBorderColor: "#FFFFFF",
      pointStyle: shapes[s],
      tension: 0,
      spanGaps: true,
    });
  }
  drawChart(id, {
    type: "line",
    data: { labels: arr.map((e) => e.date), datasets: lines },
    options: {
      interaction: { mode: "point", intersect: true },
      scales: { x: dateAxis(), y: y },
      plugins: { legend: { position: "bottom" } },
    },
  });
}

function avgChart(id, groups) {
  var sets = [];
  for (const g of groups) {
    sets.push({
      label: g[0],
      data: [show0(avgFor(g[1], "QR")), show0(avgFor(g[1], "DM")), show0(avgFor(g[1], "VR"))],
      backgroundColor: g[2],
    });
  }
  drawChart(id, {
    type: "bar",
    data: { labels: secs3, datasets: sets },
    options: {
      scales: { y: { min: 300, max: 900 } },
      plugins: { legend: groups.length > 1 ? { position: "bottom" } : { display: false } },
    },
  });
}

function kpi(label, val, sub, c) {
  var str = '<div class="kpi"><div class="kpi-label">' + label + "</div>";
  str += '<div class="kpi-value">' + val + "</div>";
  str += '<span class="kpi-sub ' + (c || "neutral") + '">' + sub + "</span></div>";
  return str;
}

function emptyKpi(a, b) {
  var str = '<div class="kpi"><div class="kpi-label">' + a + "</div>";
  return str + '<div class="kpi-value" style="font-size: 15px">' + b + "</div></div>";
}

function slope(arr) {
  if (arr.length < 2) return 0;
  var mid = (arr.length - 1) / 2;
  var a = avg(arr);
  var top_bit = 0;
  var bottom_bit = 0;
  for (var i = 0; i < arr.length; i++) {
    top_bit += (i - mid) * (arr[i] - a);
    bottom_bit += (i - mid) * (i - mid);
  }
  return top_bit / bottom_bit;
}

function trend(x, n) {
  if (x > n) return ["Improving", "good"];
  if (x < -n) return ["Declining", "bad"];
  return ["Stable", "neutral"];
}

function plus(x) {
  if (x == null) return "-";
  return x > 0 ? "+" + x : "" + x;
}

function dialPic(val, color, a, b) {
  var len = 0;
  if (val) len = limit((val - a) / (b - a), 0, 1) * 150.8;
  var str = '<svg class="dial-arc" viewBox="0 0 108 60">';
  str += '<path d="M10,56 A48,48 0 0 1 98,56" fill="none" stroke="rgba(255,255,255,0.16)" ';
  str += 'stroke-width="9" stroke-linecap="round" />';
  str += '<path d="M10,56 A48,48 0 0 1 98,56" fill="none" stroke="' + color + '" stroke-width="9" ';
  str += 'stroke-linecap="round" stroke-dasharray="' + len.toFixed(1) + ' 150.8" /></svg>';
  return str;
}

function dialBottom(last, x, txt) {
  if (!last) return '<div class="dial-delta delta-flat">No data yet</div>';
  if (x == null) return '<div class="dial-delta delta-flat">First attempt logged</div>';
  if (x > 0) return '<div class="dial-delta delta-up">▲ ' + txt + "</div>";
  if (x < 0) return '<div class="dial-delta delta-down">▼ ' + txt + "</div>";
  return '<div class="dial-delta delta-flat">■ ' + txt + "</div>";
}

function showDashboard() {
  var all = getStuff();
  var str = "";
  var total = 0;
  var latest = {};
  var before = {};
  for (const s of secs) {
    let arr = getStuff(s);
    let last = arr[arr.length - 1];
    let prev = arr[arr.length - 2];
    latest[s] = last;
    before[s] = prev;
    if (s != "SJT") {
      let x = prev ? last.scaled - prev.scaled : null;
      let num = last ? last.scaled : null;
      total += num || 0;
      str += '<div class="dial"><div class="dial-label">' + s + "</div>" + dialPic(num, colors[s], 300, 900);
      str += '<div class="dial-value">' + (num || "-") + "</div>";
      str += dialBottom(last, x, plus(x) + " vs last") + "</div>";
    } else {
      str += '<div class="dial"><div class="dial-label">Cognitive total</div>';
      str += dialPic(total, "#C05F70", 900, 2700);
      str += '<div class="dial-value">' + (total || "-") + "</div>";
      str += '<div class="dial-total">QR + DM + VR, out of 2700</div></div>';

      let band = last ? last.band : null;
      let x = band && prev && prev.band ? prev.band - band : null;
      let txt = "same band";
      if (x) {
        txt = Math.abs(x) + (Math.abs(x) == 1 ? " band " : " bands ") + (x > 0 ? "better" : "lower");
      }
      str += '<div class="dial"><div class="dial-label">SJT</div><div class="band-badge">';
      str += '<div class="band-tiers">';
      for (var i = 1; i <= 4; i++) {
        str += '<div class="band-tier ' + (band && i <= 5 - band ? "filled" : "") + '"></div>';
      }
      str += '</div> <span class="band-pill ' + (band ? "b" + band : "bnone") + '">' + bandLong(band);
      str += "</span></div> " + dialBottom(last, x, txt) + "</div>";
    }
  }
  document.getElementById("dials").innerHTML = str;

  if (all.length == 0) {
    document.getElementById("last_logged").textContent = "No attempts logged yet";
    document.getElementById("boxes").innerHTML = emptyKpi("Get started", "Log your first attempt to begin.");
    noData("chart_main");
    noData("chart_radar");
    noData("chart_totals");
    noData("chart_medify");
    document.getElementById("radar_note").textContent = "";
    document.getElementById("medify_note").textContent = "";
    return;
  }

  let e = all[all.length - 1];
  document.getElementById("last_logged").textContent =
    "Last logged: " + niceDate(e.date) + " · " + all.length + " attempts total";

  var scores = [];
  for (const x of all) {
    if (x.scaled != null) scores.push(x.scaled);
  }
  var best = null;
  var worst = null;
  var best_avg = 0;
  var worst_avg = 0;
  var last3 = [];
  for (const s of secs3) {
    let a = avgFor(all, s);
    if (a != null && (best == null || a > best_avg)) {
      best = s;
      best_avg = a;
    }
    if (a != null && (worst == null || a < worst_avg)) {
      worst = s;
      worst_avg = a;
    }
    let temp = avg(
      getStuff(s)
        .slice(-3)
        .map((x) => x.scaled),
    );
    if (temp != null) last3.push(temp);
  }
  var t1 = trend(slope(scores), 2);
  var t2 = ["Not enough data", "neutral"];
  if (scores.slice(-10, -5).length >= 2) {
    t2 = trend(avg(scores.slice(-5)) - avg(scores.slice(-10, -5)), 5);
  }

  str = kpi("Current cognitive score", show0(avg(last3)), "avg of last 3 per section (QR/DM/VR)");
  if (e.section == "SJT") str += kpi("Latest attempt", bandLong(e.band) + " (SJT)", niceDate(e.date));
  else str += kpi("Latest attempt", e.scaled + " (" + e.section + ")", niceDate(e.date));
  str += kpi("Cognitive all-time avg", show0(avg(scores)), scores.length + " QR/DM/VR attempts");
  var hi = scores.length ? Math.max(...scores) : "-";
  var lo = scores.length ? Math.min(...scores) : "-";
  str += kpi("Highest score", hi, "personal best (QR/DM/VR)", "good");
  str += kpi("Lowest score", lo, "personal worst (QR/DM/VR)", "bad");
  str += kpi("Total attempts", all.length, "all sections combined");
  str += kpi("Best section", best || "-", best ? show0(best_avg) + " avg" : "", "good");
  str += kpi("Weakest section", worst || "-", worst ? show0(worst_avg) + " avg" : "", "bad");
  str += kpi("Overall trend", t1[0], "QR/DM/VR, full history", t1[1]);
  str += kpi("Recent trend", t2[0], "last 5 vs prior 5", t2[1]);
  if (e.section == "SJT") {
    str += kpi("Change vs previous", "-", "SJT is band-based");
  } else if (!before[e.section]) {
    str += kpi("Change vs previous", "-", "first attempt");
  } else {
    let x = e.scaled - before[e.section].scaled;
    if (x > 0) str += kpi("Change vs previous", plus(x), "improved", "good");
    else if (x < 0) str += kpi("Change vs previous", plus(x), "declined", "bad");
    else str += kpi("Change vs previous", plus(x), "no change");
  }
  var sjt = latest.SJT;
  str += kpi("Latest SJT band", bandText(sjt && sjt.band), sjt ? niceDate(sjt.date) : "no SJT logged yet");
  document.getElementById("boxes").innerHTML = str;

  var cog = sortThem(getStuff("QR").concat(getStuff("DM"), getStuff("VR")));
  if (cog.length == 0) {
    noData("chart_main");
  } else {
    let y = { min: 300, max: 900, title: { display: true, text: "Scaled score" } };
    lineChart("chart_main", cog, secs3, y, (x) => x.scaled);
  }

  var now = [];
  var goal = [];
  for (const s of secs3) {
    now.push(latest[s] && latest[s].scaled != null ? latest[s].scaled : 300);
    goal.push(data.targets[s] || 700);
  }
  drawChart("chart_radar", {
    type: "radar",
    data: {
      labels: secs3,
      datasets: [
        { label: "Current", data: now, borderColor: "#3F3136", backgroundColor: "rgba(63,49,54,0.16)" },
        {
          label: "Target",
          data: goal,
          borderColor: "#C05F70",
          backgroundColor: "rgba(192,95,112,0.10)",
          borderDash: [4, 4],
        },
      ],
    },
    options: {
      scales: { r: { min: 300, max: 900, ticks: { stepSize: 150 } } },
      plugins: { legend: { position: "bottom" } },
    },
  });
  document.getElementById("radar_note").textContent =
    "SJT: " +
    (sjt ? bandLong(sjt.band) : "no data yet") +
    " · target Band " +
    (data.targets.SJT || 2) +
    " or better";

  var sits = getSittings().slice(-10);
  if (sits.length == 0) {
    noData("chart_totals");
  } else {
    let sets = [];
    for (const s of secs3) {
      sets.push({ label: s, data: sits.map((x) => x.sections[s] || 0), backgroundColor: colors[s] });
    }
    drawChart("chart_totals", {
      type: "bar",
      data: { labels: sits.map((x) => niceDate(x.date) + " · " + x.name), datasets: sets },
      options: {
        scales: {
          x: { stacked: true, ticks: { autoSkip: false, maxRotation: 60, minRotation: 30 } },
          y: { stacked: true, title: { display: true, text: "Cognitive total (out of 2700)" } },
        },
        plugins: { legend: { position: "bottom" } },
      },
    });
  }

  var med = getStuff("", ["Medify Mock"]);
  var off = getStuff("", ["UCAT Official Mock"]);
  avgChart("chart_medify", [
    ["Medify avg", med, "#DB7F8E"],
    ["UCAT Official avg", off, "#604D53"],
  ]);
  document.getElementById("medify_note").textContent =
    "Most common SJT band - Medify: " +
    bandText(sjtThing(med).most) +
    " · UCAT Official: " +
    bandText(sjtThing(off).most);
}

function getSittings() {
  var arr = [];
  for (const e of getStuff("", big_mocks)) {
    let s = arr.find((x) => x.id === e.sit);
    if (!s) {
      s = {
        id: e.sit,
        date: e.date,
        name: e.name,
        type: e.type,
        source: e.source,
        sections: {},
        band: null,
        total: 0,
      };
      arr.push(s);
    }
    if (e.section == "SJT") s.band = e.band;
    else s.sections[e.section] = e.scaled;
  }
  for (const s of arr) {
    s.total = (s.sections.QR || 0) + (s.sections.DM || 0) + (s.sections.VR || 0);
  }
  arr.sort((a, b) => a.date.localeCompare(b.date));
  return arr;
}

function showFullMocks() {
  var sits = getSittings();
  if (sits.length == 0) {
    document.getElementById("mock_boxes").innerHTML = emptyKpi(
      "No mocks yet",
      "Log a Full Mock, Medify Mock or UCAT Official Mock to populate this page.",
    );
    noData("chart_mock_total");
    noData("chart_mock_band");
    noData("chart_timed");
    document.getElementById("mock_rows").innerHTML = "";
    document.getElementById("sjt_boxes").innerHTML = "";
    return;
  }
  var last = sits[sits.length - 1];
  var totals = sits.map((s) => s.total).filter((t) => t > 0);
  var best = totals.length ? Math.max(...totals) : "-";
  var str = kpi("Mocks sat", sits.length, "full sittings logged");
  str += kpi("Latest cognitive total", last.total + " / 2700", niceDate(last.date));
  str += kpi("Best total", best + " / 2700", "personal best sitting", "good");
  str += kpi("Average total", show0(avg(totals)) + " / 2700", "across all sittings");
  str += kpi("Latest SJT band", bandText(last.band), "from latest full sitting");
  document.getElementById("mock_boxes").innerHTML = str;

  var x = sjtThing(getStuff("SJT"));
  document.getElementById("sjt_boxes").innerHTML =
    predBox("Average raw mark", show0(x.avg_raw), colors.SJT) +
    predBox("Most common band", bandText(x.most), colors.SJT);

  var labels = sits.map((s) => niceDate(s.date) + " · " + s.name);
  drawChart("chart_mock_total", {
    type: "line",
    data: {
      labels: labels,
      datasets: [
        {
          label: "Cognitive total (/2700)",
          data: sits.map((s) => s.total),
          borderColor: "#3F3136",
          backgroundColor: "#3F3136",
          tension: 0,
          pointRadius: 5,
        },
      ],
    },
    options: { scales: { y: { min: 900, max: 2700 } }, plugins: { legend: { display: false } } },
  });
  if (!sits.some((s) => s.band)) {
    noData("chart_mock_band");
  } else {
    drawChart("chart_mock_band", {
      type: "line",
      data: {
        labels: labels,
        datasets: [
          {
            label: "SJT band",
            data: sits.map((s) => s.band || null),
            borderColor: "#A85D68",
            backgroundColor: "#A85D68",
            stepped: true,
            pointRadius: 6,
            spanGaps: true,
          },
        ],
      },
      options: {
        scales: { y: { min: 1, max: 4, reverse: true, ticks: { stepSize: 1 } } },
        plugins: { legend: { display: false } },
      },
    });
  }

  var timed = getStuff("", ["Timed Practice"]);
  var untimed = getStuff("", ["Untimed Practice"]);
  if (timed.length == 0 && untimed.length == 0) {
    noData("chart_timed");
  } else {
    avgChart("chart_timed", [
      ["Timed avg", timed, "#DB7F8E"],
      ["Untimed avg", untimed, "#9DA3A4"],
      ["Overall avg", timed.concat(untimed), "#604D53"],
    ]);
  }

  str = "";
  for (var i = sits.length - 1; i >= 0; i--) {
    let s = sits[i];
    str += "<tr><td>" + niceDate(s.date) + "</td><td>" + fix(s.name) + "</td>";
    str += "<td>" + fix(s.type) + "</td><td>" + (fix(s.source) || "-") + "</td>";
    str += "<td>" + (s.sections.QR || "-") + "</td><td>" + (s.sections.DM || "-") + "</td>";
    str += "<td>" + (s.sections.VR || "-") + "</td><td><strong>" + s.total + "</strong></td>";
    str += "<td>" + bandText(s.band) + "</td></tr>";
  }
  document.getElementById("mock_rows").innerHTML = str;
}

function showMiniMocks() {
  var arr = getStuff("", ["Mini-Mock"]);
  var cog = arr.filter((e) => e.section != "SJT");
  if (cog.length == 0) {
    noData("chart_mini");
    noData("chart_mini_avg");
  } else {
    lineChart("chart_mini", cog, secs3, { min: 300, max: 900 }, (e) => e.scaled);
    avgChart("chart_mini_avg", [["Mini-mock average", arr, ["#DB7F8E", "#604D53", "#7C8284"]]]);
  }
  var x = sjtThing(arr);
  var note = "";
  if (x.n > 0) {
    note = x.n + " SJT mini-mock(s) logged · average raw " + show0(x.avg_raw) + " · most common ";
    note += x.most ? "Band " + x.most : "band: -";
  }
  document.getElementById("mini_note").textContent = note;

  var str = "";
  for (const e of arr.reverse()) {
    str += "<tr><td>" + niceDate(e.date) + "</td><td>" + fix(e.name) + "</td>";
    str += "<td>" + (fix(e.source) || "-") + "</td>";
    str += '<td><span class="tag tag-' + e.section.toLowerCase() + '">' + e.section + "</span></td>";
    str += "<td>" + (e.raw === null ? "-" : e.raw + "/" + e.max) + "</td>";
    str += "<td>" + (e.section == "SJT" ? bandText(e.band) : (e.scaled ?? "-")) + "</td>";
    str += "<td>" + show0(e.acc) + "%</td><td>" + (e.time || "-") + "m</td></tr>";
  }
  document.getElementById("mini_rows").innerHTML = str;
}

var practice_filter = "overall";

function showPractice() {
  var cats = ["Timed Practice", "Untimed Practice", "Mini-Mock"];
  if (practice_filter == "timed") cats = ["Timed Practice", "Mini-Mock"];
  if (practice_filter == "untimed") cats = ["Untimed Practice"];
  var arr = getStuff("", cats);
  if (arr.length == 0) {
    noData("chart_acc");
    noData("chart_done");
    noData("chart_time");
    noData("chart_mistakes");
    return;
  }
  let y1 = { min: 0, max: 100, title: { display: true, text: "Raw mark %" } };
  let y2 = { min: 0, max: 100, title: { display: true, text: "Completion %" } };
  let y3 = { title: { display: true, text: "Seconds / question" } };
  lineChart("chart_acc", arr, secs, y1, (e) => e.acc);
  lineChart("chart_done", arr, secs, y2, (e) => e.done);
  lineChart("chart_time", arr, secs, y3, function (e) {
    if (!e.time || !e.count) return null;
    return Math.round((e.time * 60) / e.count);
  });

  var counts = {};
  for (const e of arr) {
    for (const m of e.mistakes || []) {
      if (counts[m]) counts[m]++;
      else counts[m] = 1;
    }
  }
  if (Object.keys(counts).length == 0) {
    noData("chart_mistakes");
    return;
  }
  drawChart("chart_mistakes", {
    type: "bar",
    data: {
      labels: Object.keys(counts),
      datasets: [{ label: "Times logged", data: Object.values(counts), backgroundColor: "#604D53" }],
    },
    options: { indexAxis: "y", plugins: { legend: { display: false } } },
  });
}

function makeSectionPages() {
  var temp = document.getElementById("sec_page").content.firstElementChild;
  for (const s of secs) {
    let p = temp.cloneNode(true);
    p.id = "page-" + s;
    p.querySelector(".sec-title").textContent = full_names[s];
    p.querySelector(".chart-trend").id = "chart-" + s + "-trend";
    p.querySelector(".chart-dist").id = "chart-" + s + "-dist";
    p.querySelector(".chart-recent").id = "chart-" + s + "-recent";
    if (s == "SJT") {
      p.querySelectorAll(".card-head h3")[0].textContent = "Raw mark trend over time";
      p.querySelectorAll(".card-head h3")[1].textContent = "Band distribution";
      p.querySelector(".card-sub").textContent =
        "raw marks (out of 69) with rolling average - banded, not scaled";
    }
    document.querySelector(".main").append(p);
  }
}

function statBox(label, val) {
  return '<div class="stat-item"><div class="v">' + val + '</div><div class="k">' + label + "</div></div>";
}

function show1(x) {
  if (x == null || isNaN(x)) return "-";
  return Math.round(x * 10) / 10;
}

function showSection(sec) {
  var page = document.getElementById("page-" + sec);
  var arr = getStuff(sec);
  var is_sjt = sec == "SJT";
  if (arr.length == 0) {
    page.querySelector(".sec-kpis").innerHTML = emptyKpi(
      "No data yet",
      "Log " + (is_sjt ? "an " : "a ") + sec + " attempt to see analytics.",
    );
    page.querySelector(".sec-stats").innerHTML = "";
    noData("chart-" + sec + "-trend");
    noData("chart-" + sec + "-dist");
    noData("chart-" + sec + "-recent");
    return;
  }

  var used = arr;
  if (is_sjt) used = arr.filter((e) => e.raw != null);
  var nums = used.map((e) => (is_sjt ? e.raw : e.scaled));
  var last = arr[arr.length - 1];
  var prev = arr[arr.length - 2];
  var m = slope(nums);
  var t = trend(m, is_sjt ? 1 : 2);
  var goal = data.targets[sec];

  var sorted = nums.slice().sort((a, b) => a - b);
  var half = Math.floor(sorted.length / 2);
  var median = null;
  if (sorted.length > 0) {
    median = sorted.length % 2 == 1 ? sorted[half] : (sorted[half - 1] + sorted[half]) / 2;
  }
  var sd = null;
  if (nums.length > 1) {
    let x = 0;
    for (const n of nums) {
      x += (n - avg(nums)) ** 2;
    }
    sd = Math.sqrt(x / (nums.length - 1));
  }

  var str = "";
  var str2 = "";
  var x = null;
  var labels = [];
  var counts = [];
  var fill;
  if (is_sjt) {
    goal = goal || 2;
    let info = sjtThing(arr);
    if (last.band && prev && prev.band) x = prev.band - last.band;
    let txt = "-";
    if (x === 0) txt = "no change";
    else if (x != null) {
      txt = (x > 0 ? "improved " : "down ") + Math.abs(x) + (Math.abs(x) == 1 ? " band" : " bands");
    }
    str += kpi("Latest band", bandText(last.band), niceDate(last.date));
    str += kpi(
      "Change vs previous",
      txt,
      "lower band number is better",
      x > 0 ? "good" : x < 0 ? "bad" : "neutral",
    );
    str += kpi("Average raw mark", show0(info.avg_raw), nums.length + " attempts with raw marks");
    str += kpi("Most common band", bandText(info.most), info.most ? bands[info.most][1] : "");
    str += kpi("Raw mark trend", t[0], "linear fit slope " + show1(m), t[1]);
    let gap = "-";
    if (last.band) gap = last.band <= goal ? "Reached" : "Band " + (last.band - goal) + " to go";
    str += kpi("Target gap", gap, "target Band " + goal, gap == "Reached" ? "good" : "bad");

    str2 += statBox("Mean raw mark", show0(avg(nums))) + statBox("Median raw mark", show0(median));
    str2 += statBox("Std deviation (raw)", show1(sd));
    for (let b = 1; b <= 4; b++) {
      labels.push("Band " + b);
      counts.push(info.count[b]);
      str2 += statBox("Band " + b + " attempts", info.count[b]);
    }
    str2 += statBox("Total SJT attempts logged", arr.length);
    fill = ["#E1ECE2", "#F3EAD2", "#F6E2D7", "#F6E0DE"];
  } else {
    if (prev) x = last.scaled - prev.scaled;
    str += kpi("Latest score", last.scaled, niceDate(last.date));
    if (x == null) str += kpi("Change vs previous", "-", "first attempt");
    else if (x > 0) str += kpi("Change vs previous", plus(x), "improved", "good");
    else if (x < 0) str += kpi("Change vs previous", plus(x), "declined", "bad");
    else str += kpi("Change vs previous", plus(x), "no change");
    str += kpi("Average", show0(avg(nums)), nums.length + " attempts");
    str += kpi("Highest / Lowest", Math.max(...nums) + " / " + Math.min(...nums), "range");
    str += kpi("Trend", t[0], "linear fit slope " + show1(m), t[1]);
    str += kpi(
      "Target gap",
      goal ? show0(goal - last.scaled) : "-",
      goal ? "to reach " + goal : "set a target",
      last.scaled >= goal ? "good" : "bad",
    );

    let ups = 0;
    let jump = null;
    let streak = 0;
    let longest = 0;
    for (let i = 1; i < nums.length; i++) {
      let d = nums[i] - nums[i - 1];
      if (jump == null || d > jump) jump = d;
      if (d > 0) {
        ups++;
        streak++;
      } else streak = 0;
      if (streak > longest) longest = streak;
    }
    let everything = getStuff();
    let gap =
      Math.max(avgFor(everything, "QR"), avgFor(everything, "DM"), avgFor(everything, "VR")) -
      avgFor(everything, sec);
    let rate = nums.length > 1 ? show0((ups / (nums.length - 1)) * 100) + "%" : "-";
    str2 += statBox("Mean", show0(avg(nums))) + statBox("Median", show0(median));
    str2 += statBox("Std deviation", show1(sd)) + statBox("Improvement rate", rate);
    str2 += statBox("Biggest single jump", plus(jump));
    str2 += statBox("Longest improvement streak", longest + " attempts");
    str2 += statBox("Gap to strongest section", show0(gap) + " pts");
    str2 += statBox("Recent 5-attempt average", show0(avg(nums.slice(-5))));

    for (let i = 300; i <= 850; i += 50) {
      labels.push(i + "-" + (i + 50));
      let n = 0;
      for (const s of nums) {
        if (limit(Math.floor(s / 50) * 50, 300, 850) == i) n++;
      }
      counts.push(n);
    }
    fill = { QR: "#F8DEE2", DM: "#E3D9DB", VR: "#E4E7E7" }[sec];
  }
  page.querySelector(".sec-kpis").innerHTML = str;
  page.querySelector(".sec-stats").innerHTML = str2;

  if (used.length == 0) {
    noData("chart-" + sec + "-trend");
  } else {
    let a = [];
    let b = [];
    for (let i = 0; i < used.length; i++) {
      if (used[i].type == "Untimed Practice") {
        a.push(null);
        b.push(nums[i]);
      } else {
        a.push(nums[i]);
        b.push(null);
      }
    }
    let y = { min: 300, max: 900 };
    if (is_sjt) y = { min: 0, max: 69, title: { display: true, text: "Raw mark (/69)" } };
    let line = {
      showLine: true,
      spanGaps: true,
      borderWidth: 1.5,
      tension: 0,
      pointRadius: 6,
      pointHoverRadius: 8,
      order: 1,
    };
    drawChart("chart-" + sec + "-trend", {
      type: "line",
      data: {
        labels: used.map((e) => e.date),
        datasets: [
          {
            ...line,
            label: "Timed",
            data: a,
            borderColor: "#5B9BD5",
            backgroundColor: "#5B9BD5",
            pointStyle: "circle",
          },
          {
            ...line,
            label: "Untimed",
            data: b,
            borderColor: "#5FA876",
            backgroundColor: "#5FA876",
            pointStyle: "rectRot",
          },
          {
            label: "Overall",
            data: nums,
            borderColor: colors[sec],
            backgroundColor: colors[sec],
            borderWidth: 2.5,
            pointRadius: 0,
            spanGaps: true,
            order: 2,
          },
        ],
      },
      options: { scales: { x: dateAxis(), y: y }, plugins: { legend: { position: "bottom" } } },
    });
  }

  drawChart("chart-" + sec + "-dist", {
    type: "bar",
    data: {
      labels: labels,
      datasets: [
        { label: "Attempts", data: counts, backgroundColor: fill, borderColor: colors[sec], borderWidth: 2 },
      ],
    },
    options: { plugins: { legend: { display: false } }, scales: { y: { ticks: { stepSize: 1 } } } },
  });

  let recent = arr.slice(-8);
  let bar = { label: "Scaled score", data: recent.map((e) => e.scaled), backgroundColor: [] };
  let opts = { scales: { y: { min: 300, max: 900 } }, plugins: { legend: { display: false } } };
  if (is_sjt) {
    bar = {
      label: "Band (1=best)",
      data: recent.map((e) => e.band || null),
      backgroundColor: "#A85D68",
      base: 4,
      minBarLength: 6,
    };
    opts.scales.y = { min: 1, max: 4, reverse: true, ticks: { stepSize: 1 } };
    opts.plugins.tooltip = { callbacks: { label: (c) => "Band " + c.raw } };
  } else {
    for (let i = 0; i < recent.length; i++) {
      if (i == 0) bar.backgroundColor.push(colors[sec]);
      else if (recent[i].scaled >= recent[i - 1].scaled) bar.backgroundColor.push("#4F7A5B");
      else bar.backgroundColor.push("#AD4A48");
    }
  }
  drawChart("chart-" + sec + "-recent", {
    type: "bar",
    data: { labels: recent.map((e) => niceDate(e.date)), datasets: [bar] },
    options: opts,
  });
}
