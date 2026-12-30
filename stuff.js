var secs = ["QR", "DM", "VR", "SJT"];
var secs3 = ["QR", "DM", "VR"];
var full_names = {
  QR: "Quantitative Reasoning",
  DM: "Decision Making",
  VR: "Verbal Reasoning",
  SJT: "Situational Judgement",
};
var colors = { QR: "#DB7F8E", DM: "#604D53", VR: "#7C8284", SJT: "#A85D68" };
var max_marks = { QR: 36, DM: 29, VR: 44, SJT: 69 };
var times = { QR: 25, DM: 31, VR: 21, SJT: 26 };
var big_mocks = ["Full Mock", "Medify Mock", "UCAT Official Mock"];

function fix(t) {
  if (t == null) return "";
  return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
}

function show0(x) {
  if (x == null || isNaN(x)) return "-";
  return Math.round(x);
}

function niceDate(d) {
  if (!d) return "-";
  var x = new Date(d + "T00:00:00");
  if (isNaN(x)) return d;
  return x.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

function avg(arr) {
  if (arr.length == 0) return null;
  var total = 0;
  for (var i = 0; i < arr.length; i++) {
    total += arr[i];
  }
  return total / arr.length;
}

function limit(x, a, b) {
  return Math.max(a, Math.min(b, x));
}

let bands = {
  1: ["~57 - 69", "Excellent", "Your judgment closely matches a panel of experts."],
  2: ["~45 - 56", "Good", "Solid performance, with many answers matching model guidelines."],
  3: ["~35 - 44", "Modest", "Appropriate judgment on some questions, but differs on others."],
  4: ["< 35", "Low", "Substantial differences compared to ideal responses."],
};

function bandText(b) {
  if (b) return "Band " + b;
  return "-";
}

function bandLong(b) {
  if (!b) return "No data yet";
  return "Band " + b + " · " + bands[b][1];
}

function bandTable(id) {
  var str = "<tr><th>Band</th><th>Raw marks (/69)</th><th>What it represents</th></tr>";
  for (var b = 1; b <= 4; b++) {
    str += '<tr><td><span class="band-pill b' + b + '">Band ' + b + "</span></td>";
    str += "<td>" + bands[b][0].replace("<", "&lt;") + "</td>";
    str += "<td><strong>" + bands[b][1] + ":</strong> " + bands[b][2] + "</td></tr>";
  }
  document.getElementById(id).innerHTML = str;
}

function getStuff(sec, cats, source, from, to) {
  var arr = [];
  for (var i = 0; i < data.entries.length; i++) {
    let e = data.entries[i];
    if (sec && e.section != sec) continue;
    if (cats && !cats.includes(e.type)) continue;
    if (source && e.source != source) continue;
    if (from && e.date < from) continue;
    if (to && e.date > to) continue;
    arr.push(e);
  }
  return sortThem(arr);
}

function sortThem(arr) {
  return arr.sort(function (a, b) {
    if (a.date == b.date) return a.made - b.made;
    return a.date.localeCompare(b.date);
  });
}

function avgFor(arr, sec) {
  var temp = [];
  for (const e of arr) {
    if (e.section == sec && e.scaled != null) temp.push(e.scaled);
  }
  return avg(temp);
}

function sjtThing(arr) {
  let n = 0;
  let marks = [];
  let count = [0, 0, 0, 0, 0];
  for (const e of arr) {
    if (e.section != "SJT") continue;
    n++;
    if (e.raw != null) marks.push(e.raw);
    if (e.band) count[e.band]++;
  }
  var most = null;
  for (var b = 1; b <= 4; b++) {
    if (count[b] > 0 && (most == null || count[b] > count[most])) most = b;
  }
  return { n: n, avg_raw: avg(marks), most: most, count: count };
}

let qr_points = [
  [0, 300],
  [16, 490],
  [17, 500],
  [22, 590],
  [23, 600],
  [27, 690],
  [28, 700],
  [31, 790],
  [32, 800],
  [36, 900],
];
let vr_points = [
  [0, 300],
  [18, 490],
  [19, 500],
  [24, 590],
  [25, 600],
  [31, 690],
  [32, 700],
  [37, 790],
  [38, 800],
  [44, 900],
];
let dm_points = [
  [0, 300],
  [39, 490],
  [40, 500],
  [54, 590],
  [55, 600],
  [69, 690],
  [70, 700],
  [84, 790],
  [85, 800],
  [100, 900],
];

function getScaled(raw, max, sec) {
  if (raw == null || isNaN(raw) || !max) return null;
  var points = qr_points;
  var x = raw * (max_marks[sec] / max);
  if (sec == "VR") points = vr_points;
  if (sec == "DM") {
    points = dm_points;
    x = limit((raw / max) * 100, 0, 100);
  }
  if (x <= points[0][0]) return points[0][1];
  for (var i = 1; i < points.length; i++) {
    if (x <= points[i][0]) {
      var x1 = points[i - 1][0];
      var y1 = points[i - 1][1];
      var y = y1 + ((points[i][1] - y1) * (x - x1)) / (points[i][0] - x1);
      return Math.round(y / 10) * 10;
    }
  }
  return 900;
}

function getBand(raw, max) {
  if (raw == null || isNaN(raw)) return null;
  var x = raw;
  if (max) x = raw * (69 / max);
  if (x >= 57) return 1;
  else if (x >= 45) return 2;
  else if (x >= 35) return 3;
  else return 4;
}

var ref_tables = {
  QR: [
    "Raw mark (out of 36)",
    ["32 - 36", "800 - 900", "Exceptional"],
    ["28 - 31", "700 - 790", "Excellent"],
    ["23 - 27", "600 - 690", "Good / Average"],
    ["17 - 22", "500 - 590", "Below average"],
    ["0 - 16", "300 - 490", "Low"],
  ],
  VR: [
    "Raw mark (out of 44)",
    ["38 - 44", "800 - 900", "86% - 100%"],
    ["32 - 37", "700 - 790", "73% - 84%"],
    ["25 - 31", "600 - 690", "57% - 70%"],
    ["19 - 24", "500 - 590", "43% - 55%"],
    ["0 - 18", "300 - 490", "0% - 41%"],
  ],
  DM: [
    "Raw score %",
    ["85% - 100%", "800 - 900"],
    ["70% - 84%", "700 - 790"],
    ["55% - 69%", "600 - 690"],
    ["40% - 54%", "500 - 590"],
    ["0% - 39%", "300 - 490"],
  ],
};

function changeTheme() {
  var names = {
    "pastel-pink": "Pastel Pink",
    "pastel-blue": "Pastel Blue",
    "pastel-green": "Pastel Green",
    light: "Light",
    charcoal: "Charcoal Black",
  };
  var t = data.settings.theme;
  document.documentElement.dataset.theme = t;
  if (window.Chart) {
    var css = getComputedStyle(document.documentElement);
    Chart.defaults.color = css.getPropertyValue("--ink-soft").trim();
    Chart.defaults.borderColor = css.getPropertyValue("--line").trim();
  }
  var btns = document.querySelectorAll(".theme-swatch");
  for (var i = 0; i < btns.length; i++) {
    btns[i].classList.toggle("active", btns[i].dataset.theme == t);
  }
  document.getElementById("theme_name").textContent = "Current: " + names[t];
}

var rev_bucket = "Mock";
var rev_sec = "QR";
var dragged = null;

function questionsFor(id) {
  var arr = data.wrong.filter((q) => q.mock == id);
  arr.sort((a, b) => (a.order || 0) - (b.order || 0));
  return arr;
}

function lastTime(mock) {
  var qs = questionsFor(mock.id);
  if (qs.length == 0) return mock.made || 0;
  var t = 0;
  for (const q of qs) {
    if (q.made > t) t = q.made;
  }
  return t;
}

function box(field, id, val) {
  var str = '<textarea class="cell-textarea" rows="1" data-field="' + field + '" data-row="' + fix(id);
  if (field == "type") {
    str = '<div class="ac-wrap">' + str.replace("cell-textarea", "cell-textarea ac-input");
    return str + '">' + fix(val) + '</textarea><div class="ac-dropdown hidden"></div></div>';
  }
  return str + '">' + fix(val) + "</textarea>";
}

function showReview() {
  for (const b of document.querySelectorAll(".review-bucket-btn")) {
    b.classList.toggle("active", b.dataset.bucket == rev_bucket);
  }
  for (const b of document.querySelectorAll(".review-section-btn")) {
    b.classList.toggle("active", b.dataset.section == rev_sec);
  }
  document.getElementById("sec_buttons").classList.toggle("hidden", rev_bucket != "Mini-Mock");

  var mocks = [];
  for (const m of data.mocks) {
    if (m.bucket == rev_bucket && (rev_bucket == "Mock" || m.section == rev_sec)) mocks.push(m);
  }
  mocks.sort((a, b) => lastTime(b) - lastTime(a));

  var str = '<div class="review-add-mock-bar">';
  str += '<textarea class="cell-textarea" id="new_mock" rows="1" placeholder="New mock name…"></textarea>';
  str += ' <button class="btn-primary" id="add_mock" type="button">+ Add mock</button></div>';
  if (mocks.length == 0) {
    str +=
      '<p class="review-empty">No mocks logged yet for this view - add one above to start logging questions.</p>';
  }
  for (const m of mocks) {
    let id = fix(m.id);
    let qs = questionsFor(m.id);
    let open = !m.collapsed;
    str += '<div class="review-mock ' + (open ? "expanded" : "") + '" data-mock-id="' + id + '">';
    str += '<div class="review-mock-header" data-mock-toggle="' + id + '">';
    str += '<span class="review-mock-chevron">' + (open ? "▾" : "▸") + "</span>";
    str += ' <input class="review-mock-name" data-mock-name="' + id + '" value="' + fix(m.name) + '" />';
    str += ' <span class="review-mock-count">' + qs.length + " question" + (qs.length == 1 ? "" : "s");
    str += '</span> <button class="del-btn review-mock-del" data-mock-del="' + id + '">Delete mock</button>';
    str += "</div>";
    if (open) {
      str += '<div class="review-mock-body"><div class="table-wrap">';
      str += '<table class="data-table review-table"><thead><tr><th class="rv-col-handle"></th>';
      str += "<th>Q No.</th><th>Marks</th><th>Question type</th><th>Why wrong</th><th></th></tr></thead>";
      str += '<tbody data-mock-body="' + id + '">';
      str += '<tr class="review-row review-input-row" data-id="new" data-mock-id="' + id + '">';
      str += '<td class="rv-handle rv-handle-add">+</td>';
      str += "<td>" + box("num", "new") + "</td><td>" + box("marks", "new") + "</td>";
      str += "<td>" + box("type", "new") + "</td><td>" + box("why", "new") + "</td>";
      str += '<td><button class="btn-ghost" data-add-question="' + id + '" type="button">Add</button></td>';
      str += "</tr>";
      for (const q of qs) {
        str += '<tr class="review-row" data-id="' + fix(q.id) + '" data-mock-id="' + fix(q.mock) + '">';
        str += '<td class="rv-handle" draggable="true" title="Drag to reorder">⠿</td>';
        str += "<td>" + box("num", q.id, q.num) + "</td>";
        str += "<td>" + box("marks", q.id, q.marks) + "</td>";
        str += "<td>" + box("type", q.id, q.type) + "</td>";
        str += "<td>" + box("why", q.id, q.why) + "</td>";
        str += '<td><button class="del-btn" data-rv-del="' + fix(q.id) + '">Delete</button></td></tr>';
      }
      str += "</tbody></table></div></div>";
    }
    str += "</div>";
  }
  var div = document.getElementById("mock_list");
  div.innerHTML = str;

  document.getElementById("add_mock").addEventListener("click", addMock);
  document.getElementById("new_mock").addEventListener("keydown", function (e) {
    if (e.key == "Enter") {
      e.preventDefault();
      addMock();
    }
  });
  div.querySelectorAll("[data-mock-toggle]").forEach(function (el) {
    el.addEventListener("click", function (e) {
      if (e.target.closest(".review-mock-name, .review-mock-del")) return;
      let m = data.mocks.find((x) => x.id == el.dataset.mockToggle);
      m.collapsed = !m.collapsed;
      save();
      showReview();
    });
  });
  div.querySelectorAll("[data-mock-del]").forEach(function (el) {
    el.addEventListener("click", function () {
      if (!confirm("Delete this mock and all its logged questions? This can't be undone.")) return;
      let id = el.dataset.mockDel;
      data.mocks = data.mocks.filter((x) => x.id != id);
      data.wrong = data.wrong.filter((x) => x.mock != id);
      save();
      showReview();
    });
  });
  div.querySelectorAll("[data-mock-name]").forEach(function (el) {
    el.addEventListener("keydown", function (e) {
      if (e.key == "Enter") {
        e.preventDefault();
        el.blur();
      }
    });
    el.addEventListener("blur", function () {
      let m = data.mocks.find((x) => x.id == el.dataset.mockName);
      if (el.value.trim() == "") {
        showReview();
      } else if (m) {
        m.name = el.value.trim();
        save();
      }
    });
  });
  div.querySelectorAll("[data-add-question]").forEach(function (el) {
    el.addEventListener("click", function () {
      let id = el.dataset.addQuestion;
      let q = { id: makeId(), mock: id };
      for (const t of el.closest("tr").querySelectorAll("textarea")) {
        q[t.dataset.field] = t.value.trim();
      }
      if (!q.num) {
        alert("Q No. is required.");
        return;
      }
      let last = -1;
      for (const x of questionsFor(id)) {
        if ((x.order || 0) > last) last = x.order || 0;
      }
      q.order = last + 1;
      q.made = Date.now();
      data.wrong.push(q);
      saveType(q.type);
      showReview();
    });
  });
  div.querySelectorAll("[data-rv-del]").forEach(function (el) {
    el.addEventListener("click", function () {
      if (!confirm("Delete this review entry?")) return;
      data.wrong = data.wrong.filter((x) => x.id != el.dataset.rvDel);
      save();
      showReview();
    });
  });
  div.querySelectorAll("textarea").forEach(function (t) {
    grow(t);
    t.addEventListener("input", function () {
      grow(t);
      saveBox(t);
    });
    if (t.dataset.field != "type") return;
    let drop = t.nextElementSibling;
    t.addEventListener("input", () => showDrop(t, drop));
    t.addEventListener("focus", () => showDrop(t, drop));
    t.addEventListener("blur", function () {
      drop.classList.add("hidden");
      if (t.dataset.row != "new") saveType(t.value.trim());
    });
  });
  setupDrag(div);
}

function addMock() {
  var name = document.getElementById("new_mock").value.trim();
  if (!name) {
    alert("Enter a mock name first.");
    return;
  }
  var id = makeId();
  data.mocks.push({
    id: id,
    bucket: rev_bucket,
    section: rev_bucket == "Mini-Mock" ? rev_sec : null,
    name: name,
    order: data.mocks.length,
    made: Date.now(),
    collapsed: false,
  });
  save();
  showReview();
  document.querySelector('[data-mock-body="' + id + '"] textarea').focus();
}

function grow(t) {
  t.style.height = "auto";
  t.style.height = t.scrollHeight + "px";
}

function saveBox(t) {
  if (!t.dataset.row || t.dataset.row == "new") return;
  var q = data.wrong.find((x) => x.id == t.dataset.row);
  q[t.dataset.field] = t.value;
  save();
}

function saveType(txt) {
  var list = data.types[rev_bucket == "Mini-Mock" ? rev_sec : "Mock"];
  var found = false;
  for (const x of list) {
    if (x.toLowerCase() == txt.toLowerCase()) found = true;
  }
  if (txt && !found) list.push(txt);
  save();
}

function showDrop(t, drop) {
  var lines = t.value.split("\n");
  var typed = lines[lines.length - 1].trim().toLowerCase();
  var str = "";
  var n = 0;
  for (const x of data.types[rev_bucket == "Mini-Mock" ? rev_sec : "Mock"]) {
    if (x.toLowerCase().includes(typed) && n < 8) {
      str += '<div class="ac-item" data-value="' + fix(x) + '">' + fix(x) + "</div>";
      n++;
    }
  }
  drop.innerHTML = str;
  drop.classList.toggle("hidden", n == 0);
  for (const item of drop.children) {
    item.addEventListener("mousedown", function (e) {
      e.preventDefault();
      var lines2 = t.value.split("\n");
      lines2[lines2.length - 1] = item.dataset.value;
      t.value = lines2.join("\n");
      drop.classList.add("hidden");
      grow(t);
      saveBox(t);
    });
  }
}

function setupDrag(div) {
  dragged = null;
  div.querySelectorAll(".review-row:not(.review-input-row)").forEach(function (row) {
    let handle = row.querySelector(".rv-handle");
    handle.addEventListener("dragstart", function (e) {
      dragged = row;
      row.classList.add("dragging");
      e.dataTransfer.effectAllowed = "move";
    });
    handle.addEventListener("dragend", function () {
      row.classList.remove("dragging");
      let i = 0;
      for (const r of row.parentNode.querySelectorAll(".review-row:not(.review-input-row)")) {
        data.wrong.find((q) => q.id == r.dataset.id).order = i;
        i++;
      }
      save();
      dragged = null;
    });
    row.addEventListener("dragover", function (e) {
      if (!dragged || dragged == row || row.dataset.mockId != dragged.dataset.mockId) return;
      e.preventDefault();
      var r = row.getBoundingClientRect();
      if (e.clientY < r.top + r.height / 2) row.before(dragged);
      else row.after(dragged);
    });
  });
}

function showTargets() {
  var str = "";
  var str2 = "";
  var total = 0;
  var n = 0;
  for (const s of secs) {
    let arr = getStuff(s);
    let last = arr[arr.length - 1];
    let t = data.targets[s];
    let txt, percent;
    if (s == "SJT") {
      document.getElementById("t_SJT").value = t || 2;
      t = t || 2;
      percent = 0;
      if (!last || !last.band) {
        txt = "No data (target Band " + t + ") - log an attempt";
      } else {
        txt = "Band " + last.band + " (target Band " + t + ") - ";
        txt += last.band <= t ? "target reached" : "Band " + (last.band - t) + " to go";
        percent = ((5 - last.band) / 4) * 100;
      }
    } else {
      document.getElementById("t_" + s).value = t || "";
      t = t || 700;
      let now = 300;
      if (last && last.scaled != null) now = last.scaled;
      txt = now + " / " + t + " (" + (t > now ? "gap " + (t - now) : "target reached") + ")";
      percent = limit(((now - 300) / (t - 300)) * 100, 0, 100);
    }
    str += '<div class="progress-item"><div class="top-row"><span>' + full_names[s] + "</span>";
    str += " <span>" + txt + '</span></div><div class="progress-track"><div class="progress-fill" ';
    str += 'style="width: ' + percent + "%; background: " + colors[s] + '"></div></div></div>';

    let mocks = getStuff(s, big_mocks).slice(-5).reverse();
    if (s == "SJT") mocks = mocks.filter((e) => e.band);
    let top_half = 0;
    let bottom_half = 0;
    for (let i = 0; i < mocks.length; i++) {
      top_half += (s == "SJT" ? mocks[i].band : mocks[i].scaled) * (5 - i);
      bottom_half += 5 - i;
    }
    let p = null;
    if (mocks.length > 0) p = top_half / bottom_half;
    if (s == "SJT") {
      if (p != null) p = limit(Math.round(p), 1, 4);
      str2 += predBox("Predicted average (scaled)", n > 0 ? show0(total / n) : "-", "");
      str2 += predBox("Predicted cognitive total /2700", n == 3 ? total : "-", "");
      str2 += predBox("SJT predicted band", bandText(p), colors.SJT);
    } else {
      if (p != null) {
        p = Math.round(p / 10) * 10;
        total += p;
        n++;
      }
      str2 += predBox(s + " predicted", p == null ? "-" : p, colors[s]);
    }
  }
  document.getElementById("bars").innerHTML = str;
  document.getElementById("predict").innerHTML = str2;
}

function predBox(label, val, color) {
  var str = '<div class="pred-item"><div class="v" style="' + (color ? "color: " + color : "") + '">';
  return str + val + '</div><div class="k">' + label + "</div></div>";
}

function saveTargets() {
  data.targets.SJT = Number(document.getElementById("t_SJT").value);
  for (const s of secs3) {
    let x = parseFloat(document.getElementById("t_" + s).value);
    if (!isNaN(x)) data.targets[s] = limit(Math.round(x / 10) * 10, 300, 900);
  }
  save();
  msg("target_msg", "Targets saved ✓", 2500);
  showTargets();
}

function msg(id, txt, ms) {
  document.getElementById(id).textContent = txt;
  if (ms) {
    setTimeout(function () {
      document.getElementById(id).textContent = "";
    }, ms);
  }
}
