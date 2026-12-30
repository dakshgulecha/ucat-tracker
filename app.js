var data;
var page = "dashboard";
var editing = null;
var suggested = "";
var changed_time = false;
var changed_count = false;
var changed_scaled = false;
var changed_multi = false;

function makeId() {
  return "id_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
}

function emptyData() {
  return {
    entries: [],
    mocks: [],
    wrong: [],
    types: startTypes(),
    targets: { QR: 700, DM: 700, VR: 700, SJT: 2 },
    settings: { last_source: "", last_type: "Full Mock", theme: "pastel-pink" },
  };
}

function startTypes() {
  var x = {
    QR: [
      "Ratios & Proportions",
      "Percentages",
      "Currency Conversion",
      "Data Interpretation (table)",
      "Data Interpretation (chart/graph)",
      "Distance/Speed/Time",
      "Averages (mean/median/mode)",
      "Menu/Price Problems",
      "Unit Conversion",
      "Best Value Comparison",
    ],
    DM: [
      "Syllogism",
      "Venn Diagram",
      "Probabilistic Reasoning",
      "Interpreting Information",
      "Recognising Assumptions",
      "Evaluating Arguments",
      "Logical Puzzle",
      "Data Sufficiency",
      "Graph/Chart Interpretation",
      "Formal Logic (if/then)",
    ],
    VR: [
      "True / False / Can't Tell",
      "Text Completion",
      "Reading Comprehension",
      "Skimming for Detail",
      "Author's Opinion or Tone",
      "Inference",
    ],
    SJT: [
      "Appropriateness Judgement",
      "Importance Judgement",
      "Colleague Scenario",
      "Patient Scenario",
      "Senior/Supervisor Scenario",
      "Confidentiality Dilemma",
      "Prioritisation",
    ],
  };
  x.Mock = x.QR.concat(x.DM, x.VR, x.SJT);
  return x;
}

function save() {
  localStorage.setItem("ucatTrackerData_v2", JSON.stringify(data));
}

function fixOldData(d) {
  if (!d || typeof d != "object") return emptyData();
  var def = emptyData();
  if (!d.entries) d.entries = [];

  if (!Array.isArray(d.mocks)) {
    let mocks = {};
    let list = [];
    let qs = [];
    for (const q of d.wrong || []) {
      if (q.mock) {
        qs.push(q);
        continue;
      }
      let bucket = q.bucket || "Mock";
      let sec = q.section || null;
      let name = q.mockName || "Untitled";
      let key = bucket + "|" + (sec || "") + "|" + name;
      if (!mocks[key]) {
        mocks[key] = {
          id: makeId(),
          bucket: bucket,
          section: sec,
          name: name,
          order: list.length,
          made: q.made || Date.now(),
          collapsed: true,
        };
        list.push(mocks[key]);
      }
      qs.push({
        id: q.id,
        mock: mocks[key].id,
        num: q.num,
        marks: q.marks,
        type: q.type,
        why: q.why,
        order: q.order || 0,
        made: q.made || Date.now(),
      });
    }
    d.wrong = qs;
    d.mocks = list;
  }
  if (!Array.isArray(d.wrong)) d.wrong = [];
  for (let i = 0; i < d.mocks.length; i++) {
    let m = d.mocks[i];
    if (!m.id) m.id = makeId();
    if (m.order == null) m.order = i;
    if (m.collapsed == null) m.collapsed = true;
  }
  for (let i = 0; i < d.wrong.length; i++) {
    if (d.wrong[i].order == null) d.wrong[i].order = i;
  }
  if (!d.types) d.types = {};
  for (const k of ["QR", "DM", "VR", "SJT", "Mock"]) {
    if (!Array.isArray(d.types[k])) {
      d.types[k] = def.types[k];
    }
  }

  if (!d.targets) d.targets = def.targets;
  if (d.targets.SJT === undefined || d.targets.SJT > 4) d.targets.SJT = 2;
  if (!d.settings) d.settings = def.settings;
  if (d.settings.last_type == null) d.settings.last_type = "Full Mock";
  let themes = ["pastel-pink", "pastel-blue", "pastel-green", "light", "charcoal"];
  if (!themes.includes(d.settings.theme)) d.settings.theme = "pastel-pink";

  for (const e of d.entries) {
    if (e.section == "SJT") {
      if (e.band == null) e.band = getBand(e.raw, e.max);
      e.scaled = null;
    }
  }
  return d;
}

function loadData() {
  var txt = localStorage.getItem("ucatTrackerData_v2") || localStorage.getItem("ucatTrackerData_v1");
  if (!txt) {
    data = emptyData();
    return;
  }
  try {
    data = fixOldData(JSON.parse(txt));
  } catch (err) {
    console.error("Failed to load data, starting fresh.", err);
    localStorage.setItem("ucatTrackerData_damaged", txt);
    data = emptyData();
  }
}

function refresh() {
  if (page == "dashboard") showDashboard();
  else if (page == "entries") showEntries();
  else if (page == "review") showReview();
  else if (page == "fullmocks") showFullMocks();
  else if (page == "minimocks") showMiniMocks();
  else if (page == "practice") showPractice();
  else if (page == "targets") showTargets();
  else if (page == "data") showData();
  else if (secs.includes(page)) showSection(page);
}

function goTo(p) {
  page = p;
  document.querySelectorAll(".page").forEach(function (x) {
    x.classList.toggle("active", x.id == "page-" + p);
  });
  document.querySelectorAll(".nav-link").forEach(function (x) {
    x.classList.toggle("active", x.dataset.page == p);
  });
  refresh();
  window.scrollTo({ top: 0, behavior: "instant" });
}

function num(id) {
  return parseFloat(document.getElementById(id).value);
}

function hide(id, x) {
  document.getElementById(id).classList.toggle("hidden", x);
}

var notes = {
  "Full Mock": "Standard full sitting - all four sections back-to-back at standard UCAT timing.",
  "Medify Mock": "Medify full mock - standard section structure, using Medify's own scaling curve.",
  "UCAT Official Mock": "Official UCAT mock - the closest available conditions and scaling to the real exam.",
  "Mini-Mock":
    "Mini-mocks vary in length by platform - raw/max default to blank so you can match your set's actual size.",
  "Timed Practice": "Single-section practice under standard UCAT timing.",
  "Untimed Practice": "Untimed practice - useful for isolating accuracy from speed.",
};

function changedCategory() {
  var cat = document.getElementById("f_type").value;
  if (!changed_multi) {
    document.getElementById("f_multi").checked = big_mocks.includes(cat);
    showBlocks();
  }
  document.getElementById("type_info").textContent = notes[cat] || "";

  var name = document.getElementById("f_name");
  if (!name.value || name.value == suggested) {
    let n = 1;
    let arr = data.entries;
    if (big_mocks.includes(cat)) arr = getSittings();
    for (const x of arr) {
      if (x.type == cat) n++;
    }
    suggested = cat + " " + n;
    name.value = suggested;
  }
  changedSection();
  data.settings.last_type = cat;
}

function changedSection() {
  var sec = document.getElementById("f_section").value;
  var cat = document.getElementById("f_type").value;
  var max = document.getElementById("f_max");
  changed_count = false;
  changed_scaled = false;
  if (cat == "Mini-Mock") {
    max.value = "";
    max.placeholder = "e.g. " + max_marks[sec] + " (varies by platform)";
  } else {
    max.value = max_marks[sec];
    max.placeholder = "";
  }
  if (sec != "SJT") document.getElementById("f_only_band").checked = false;
  changedMax();
  if (!changed_time) {
    if (cat == "Mini-Mock" || cat == "Untimed Practice") document.getElementById("f_time").value = "";
    else document.getElementById("f_time").value = times[sec];
  }
  showFields();

  hide("score_box", sec == "SJT");
  if (sec != "SJT") {
    let t = ref_tables[sec];
    let str = "<tr><th>" + t[0] + "</th><th>Estimated scaled score</th>";
    if (sec != "DM") str += "<th>Level</th>";
    str += "</tr>";
    for (let i = 1; i < t.length; i++) {
      str += "<tr><td>" + t[i][0] + "</td><td>" + t[i][1] + "</td>";
      if (sec != "DM") str += "<td>" + t[i][2] + "</td>";
      str += "</tr>";
    }
    document.getElementById("score_table").innerHTML = str;
    document.getElementById("score_sec").textContent = "(" + full_names[sec] + ")";
  }
  previews();
}

function changedMax() {
  if (changed_count) return;
  var x = document.getElementById("f_max").value;
  document.getElementById("f_count").value = x;
  document.getElementById("f_tried").placeholder = "defaults to " + (x || "max");
}

function previews() {
  var sec = document.getElementById("f_section").value;
  var raw = num("f_raw");
  var max = num("f_max");
  if (!changed_scaled) {
    let x = null;
    if (sec != "SJT") x = getScaled(raw, max, sec);
    document.getElementById("f_scaled").value = x == null ? "" : x;
  }
  var acc = limit((raw / max) * 100, 0, 100);
  document.getElementById("f_acc").textContent = isNaN(acc) ? "-" : show0(acc) + "%";
  var b = getBand(raw, max || 69);
  var str = "-";
  if (b) str = '<span class="band-pill b' + b + '">Band ' + b + "</span> " + bands[b][1];
  document.getElementById("f_band_auto").innerHTML = str;
}

function showFields() {
  var sjt = document.getElementById("f_section").value == "SJT";
  var only = sjt && document.getElementById("f_only_band").checked;
  hide("scaled_part", sjt);
  hide("only_band_row", !sjt);
  hide("band_box", !sjt);
  hide("band_part2", !only);
  hide("band_part", !sjt || only);
  document.getElementById("f_raw").closest("label").classList.toggle("hidden", only);
  document.getElementById("f_max").closest("label").classList.toggle("hidden", only);
  document.getElementById("f_time").closest("label").classList.toggle("hidden", only);
}

function showBlocks() {
  var multi = document.getElementById("f_multi").checked;
  hide("one_part", multi);
  hide("multi_part", !multi);
}

function makeMultiTable() {
  var str = "";
  for (const s of secs) {
    str += '<tr data-section="' + s + '">';
    str += '<td><span class="tag tag-' + s.toLowerCase() + '">' + s + "</span></td>";
    str += '<td><input type="number" class="m_raw" min="0" step="any" placeholder="raw" /></td>';
    str += '<td><input type="number" class="m_max" min="1" step="any" value="' + max_marks[s] + '" /></td>';
    str += '<td><input type="number" class="m_time" min="0" value="' + times[s] + '" /></td>';
    str += '<td><input type="number" class="m_attempted" min="0" placeholder="all" /></td><td>';
    if (s == "SJT") {
      str += '<select class="m_result"><option value="">auto</option>';
      for (var b = 1; b <= 4; b++) {
        str += '<option value="' + b + '">Band ' + b + "</option>";
      }
      str += "</select>";
    } else {
      str += '<input type="number" class="m_result" min="300" max="900" step="10" placeholder="auto" />';
    }
    str += "</td></tr>";
  }
  document.querySelector("#multi_table tbody").innerHTML = str;

  document.querySelectorAll("#multi_table tbody tr").forEach(function (row) {
    let typed = false;
    let result = row.querySelector(".m_result");
    result.addEventListener("input", function () {
      typed = true;
    });
    function work() {
      if (typed) return;
      let raw = parseFloat(row.querySelector(".m_raw").value);
      let max = parseFloat(row.querySelector(".m_max").value);
      let x = row.dataset.section == "SJT" ? getBand(raw, max) : getScaled(raw, max, row.dataset.section);
      result.value = x == null ? "" : x;
    }
    row.querySelector(".m_raw").addEventListener("input", work);
    row.querySelector(".m_max").addEventListener("input", work);
  });
}

function makeScore(sec, raw, max, time, count, tried, result) {
  raw = parseFloat(raw);
  max = parseFloat(max);
  time = parseFloat(time) || null;
  count = parseFloat(count) || max;
  tried = parseFloat(tried);
  result = parseFloat(result);
  if (isNaN(tried)) tried = count;

  if (isNaN(raw) || isNaN(max) || max <= 0) return sec + ": enter both a raw score and a max mark.";
  if (raw < 0 || raw > max) return sec + ": the raw score has to be between 0 and " + max + ".";
  if (tried < 0 || tried > count) {
    return sec + ": questions attempted can't be more than the questions in the set.";
  }
  if (sec != "SJT" && (result < 300 || result > 900)) {
    return sec + ": the scaled score has to be between 300 and 900.";
  }

  var s = {
    section: sec,
    raw: raw,
    max: max,
    count: count,
    tried: tried,
    time: time,
    scaled: null,
    acc: (raw / max) * 100,
    done: (tried / count) * 100,
    band: null,
  };
  if (sec == "SJT") s.band = isNaN(result) ? getBand(raw, max) : result;
  else s.scaled = isNaN(result) ? getScaled(raw, max, sec) : result;
  return s;
}

function submitForm(ev) {
  ev.preventDefault();
  var scores = [];
  var errors = [];
  if (document.getElementById("f_multi").checked) {
    for (const row of document.querySelectorAll("#multi_table tbody tr")) {
      let raw = row.querySelector(".m_raw").value;
      let tried = row.querySelector(".m_attempted").value;
      let result = row.querySelector(".m_result").value;
      if (!raw && !tried && !result) continue;
      let max = row.querySelector(".m_max").value;
      let time = row.querySelector(".m_time").value;
      let s = makeScore(row.dataset.section, raw, max, time, "", tried, result);
      if (typeof s == "string") errors.push(s);
      else scores.push(s);
    }
  } else if (document.getElementById("f_only_band").checked) {
    scores.push({
      section: document.getElementById("f_section").value,
      raw: null,
      max: null,
      count: null,
      tried: null,
      time: num("f_time") || null,
      scaled: null,
      acc: null,
      done: null,
      band: num("f_band"),
    });
  } else {
    let sec = document.getElementById("f_section").value;
    let s = makeScore(
      sec,
      document.getElementById("f_raw").value,
      document.getElementById("f_max").value,
      document.getElementById("f_time").value,
      document.getElementById("f_count").value,
      document.getElementById("f_tried").value,
      sec == "SJT" ? "" : document.getElementById("f_scaled").value,
    );
    if (typeof s == "string") errors.push(s);
    else scores.push(s);
  }

  var stuff = {
    date: document.getElementById("f_date").value,
    name: document.getElementById("f_name").value.trim() || "Untitled",
    type: document.getElementById("f_type").value,
    source: document.getElementById("f_source").value.trim(),
    mistakes: [],
    notes: document.getElementById("f_notes").value.trim(),
  };
  for (const c of document.querySelectorAll("#mistakes input")) {
    if (c.checked) stuff.mistakes.push(c.value);
  }
  if (!stuff.date) {
    alert("Please pick a date.");
    return;
  }
  if (errors.length > 0) {
    alert(errors.join("\n"));
    return;
  }
  if (scores.length == 0) {
    alert("No valid section scores were entered.");
    return;
  }

  if (stuff.source) data.settings.last_source = stuff.source;
  data.settings.last_type = stuff.type;

  if (editing) {
    let e = data.entries.find((x) => x.id == editing);
    Object.assign(e, stuff, scores[0]);
    e.edited = Date.now();
    save();
    stopEdit();
    goTo("entries");
    msg("entries_msg", "Entry updated ✓", 3000);
    return;
  }

  var sit = makeId();
  var now = Date.now();
  for (const s of scores) {
    data.entries.push({ id: makeId(), sit: sit, made: now, ...stuff, ...s });
  }
  save();
  resetForm();
  msg("save_msg", "Saved " + scores.length + (scores.length == 1 ? " entry" : " entries") + " ✓", 3000);
}

function resetForm() {
  document.getElementById("log_form").reset();
  changed_time = false;
  changed_count = false;
  changed_scaled = false;
  changed_multi = false;
  suggested = "";
  document.getElementById("f_date").value = new Date().toISOString().slice(0, 10);
  document.getElementById("f_source").value = data.settings.last_source || "";
  document.getElementById("f_type").value = data.settings.last_type;
  makeMultiTable();
  changedCategory();
  document.getElementById("more_box").open = false;
  document.getElementById("done_box").open = false;
  document.getElementById("band_box").open = false;
  document.getElementById("score_box").open = false;
}

function editEntry(id) {
  var e = data.entries.find((x) => x.id == id);
  editing = id;
  changed_multi = true;
  changed_time = true;
  suggested = e.name;
  document.getElementById("f_multi").checked = false;
  document.getElementById("f_date").value = e.date;
  document.getElementById("f_name").value = e.name;
  document.getElementById("f_type").value = e.type;
  document.getElementById("f_source").value = e.source || "";
  document.getElementById("f_section").value = e.section;
  document.getElementById("f_notes").value = e.notes || "";
  document.getElementById("type_info").textContent = notes[e.type] || "";
  for (const c of document.querySelectorAll("#mistakes input")) {
    c.checked = (e.mistakes || []).includes(c.value);
  }
  changedSection();
  if (e.section == "SJT" && e.raw === null) {
    document.getElementById("f_only_band").checked = true;
    document.getElementById("f_band").value = e.band || 1;
  } else {
    document.getElementById("f_raw").value = e.raw;
    document.getElementById("f_max").value = e.max;
    document.getElementById("f_count").value = e.count || e.max;
    document.getElementById("f_tried").value = e.tried ?? "";
    document.getElementById("f_scaled").value = e.scaled ?? "";
    changed_count = true;
    changed_scaled = true;
    previews();
  }
  document.getElementById("f_time").value = e.time ?? "";
  showBlocks();
  showFields();
  document.getElementById("more_box").open = (e.mistakes || []).length > 0 || !!e.notes;
  document.getElementById("edit_msg").textContent =
    "Editing the " +
    niceDate(e.date) +
    " " +
    full_names[e.section] +
    " entry - saving will update it instead of creating a new one.";
  document.querySelector("#log_form button[type=submit]").textContent = "Update attempt";
  hide("multi_row", true);
  hide("cancel_btn", false);
  goTo("log");
  document.getElementById("f_name").focus();
}

function stopEdit() {
  editing = null;
  document.getElementById("edit_msg").textContent = "";
  document.querySelector("#log_form button[type=submit]").textContent = "Save attempt";
  hide("multi_row", false);
  hide("cancel_btn", true);
  resetForm();
}

function showEntries() {
  var cat_box = document.getElementById("filt_type");
  var src_box = document.getElementById("filt_source");
  var old1 = cat_box.value;
  var old2 = src_box.value;
  var str = '<option value="">All</option>';
  for (const c of Object.keys(notes)) {
    str += '<option value="' + c + '">' + c + "</option>";
  }
  cat_box.innerHTML = str;
  cat_box.value = old1;
  var sources = [];
  for (const e of data.entries) {
    if (e.source && !sources.includes(e.source)) sources.push(e.source);
  }
  str = '<option value="">All</option>';
  for (const s of sources.sort()) {
    str += '<option value="' + fix(s) + '">' + fix(s) + "</option>";
  }
  src_box.innerHTML = str;
  src_box.value = old2;

  var cat = cat_box.value;
  var arr = getStuff(
    document.getElementById("filt_section").value,
    cat ? [cat] : null,
    src_box.value,
    document.getElementById("filt_from").value,
    document.getElementById("filt_to").value,
  );
  str = "";
  for (var i = arr.length - 1; i >= 0; i--) {
    let e = arr[i];
    str += "<tr><td>" + niceDate(e.date) + "</td><td>" + fix(e.name) + "</td>";
    str += "<td>" + fix(e.type) + "</td><td>" + (fix(e.source) || "-") + "</td>";
    str += '<td><span class="tag tag-' + e.section.toLowerCase() + '">' + e.section + "</span></td>";
    str += "<td>" + (e.raw ?? "-") + "</td><td>" + (e.max ?? "-") + "</td>";
    str += "<td><strong>" + (e.section == "SJT" ? bandText(e.band) : (e.scaled ?? "-")) + "</strong></td>";
    str += "<td>" + (e.acc === null ? "-" : show0(e.acc) + "%") + "</td>";
    str += "<td>" + (e.time || "-") + "m</td>";
    str += "<td>" + fix((e.notes || "").slice(0, 40)) + "</td>";
    str += '<td class="entry-actions"><button class="edit-btn" data-edit="' + fix(e.id) + '">Edit</button> ';
    str += '<button class="del-btn" data-del="' + fix(e.id) + '">Delete</button></td></tr>';
  }
  if (arr.length == 0) {
    str = '<tr><td colspan="12" style="text-align: center; color: #a6898e; padding: 20px">';
    str += "No entries match these filters.</td></tr>";
  }
  document.getElementById("all_rows").innerHTML = str;

  document.querySelectorAll("[data-edit]").forEach(function (b) {
    b.addEventListener("click", () => editEntry(b.dataset.edit));
  });
  document.querySelectorAll("[data-del]").forEach(function (b) {
    b.addEventListener("click", function () {
      if (!confirm("Delete this entry? This cannot be undone.")) return;
      data.entries = data.entries.filter((e) => e.id != b.dataset.del);
      save();
      showEntries();
    });
  });
}

function showData() {
  var size = new Blob([JSON.stringify(data)]).size / 1024;
  document.getElementById("storage").textContent =
    data.entries.length +
    " entries stored · approx " +
    size.toFixed(1) +
    " KB used in this browser's local storage.";
}

function download(name, txt, type) {
  var a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([txt], { type: type }));
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}

function exportCsv() {
  var cols = [
    ["date", "date"],
    ["testName", "name"],
    ["category", "type"],
    ["source", "source"],
    ["section", "section"],
    ["raw", "raw"],
    ["maxRaw", "max"],
    ["qCount", "count"],
    ["attempted", "tried"],
    ["time", "time"],
    ["scaled", "scaled"],
    ["accuracy", "acc"],
    ["completion", "done"],
    ["band", "band"],
    ["mistakes", "mistakes"],
    ["notes", "notes"],
  ];
  var str = cols.map((c) => c[0]).join(",");
  for (const e of getStuff()) {
    let line = [];
    for (const c of cols) {
      let v = e[c[1]];
      if (v == null) v = "";
      if (Array.isArray(v)) v = v.join("|");
      line.push('"' + String(v).replace(/"/g, '""') + '"');
    }
    str += "\n" + line.join(",");
  }
  download("ucat-tracker-entries-" + new Date().toISOString().slice(0, 10) + ".csv", str, "text/csv");
}

function backupOk(d) {
  function listOf(x, type) {
    if (x == null) return true;
    if (!Array.isArray(x)) return false;
    for (const i of x) {
      if (!i && type == "object") return false;
      if (typeof i != type) return false;
    }
    return true;
  }
  if (!listOf(d.entries, "object")) return false;
  for (const e of d.entries) {
    if (typeof e.id != "string" || !secs.includes(e.section)) return false;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(e.date) || isNaN(new Date(e.date))) return false;
    for (const k of ["raw", "max", "count", "tried", "time", "scaled", "acc", "done"]) {
      if (e[k] != null && typeof e[k] != "number") return false;
    }
    for (const k of ["name", "type", "source", "notes"]) {
      if (e[k] != null && typeof e[k] != "string") return false;
    }
    if (e.band != null && ![1, 2, 3, 4].includes(e.band)) return false;
    if (!listOf(e.mistakes, "string")) return false;
  }
  if (!listOf(d.mocks, "object") || !listOf(d.wrong, "object")) return false;
  for (const k in d.types) {
    if (!Array.isArray(d.types[k])) return false;
    if (!listOf(d.types[k], "string")) return false;
  }
  for (const k in d.targets) {
    if (d.targets[k] != null && typeof d.targets[k] != "number") return false;
  }
  return true;
}

async function importFile(ev) {
  var f = ev.target.files[0];
  if (!f) return;
  try {
    let d = JSON.parse(await f.text());
    if (!d || !Array.isArray(d.entries)) throw new Error("Invalid file format");
    if (!backupOk(d)) throw new Error("this backup has entries that don't look right.");
    d = fixOldData(d);
    if (confirm("Import will replace all current data in this browser. Continue?")) {
      data = d;
      save();
      changeTheme();
      refresh();
      msg("data_msg", "Import successful ✓");
    }
  } catch (err) {
    msg("data_msg", "Import failed: " + err.message);
  }
  ev.target.value = "";
}

loadData();
makeSectionPages();
changeTheme();
bandTable("band_table");
bandTable("band_table2");
resetForm();

document.getElementById("log_form").addEventListener("submit", submitForm);
document.getElementById("cancel_btn").addEventListener("click", stopEdit);
document.getElementById("f_type").addEventListener("change", changedCategory);
document.getElementById("f_section").addEventListener("change", changedSection);
document.getElementById("f_only_band").addEventListener("change", showFields);
document.getElementById("f_multi").addEventListener("change", function () {
  changed_multi = true;
  showBlocks();
});
document.getElementById("f_raw").addEventListener("input", previews);
document.getElementById("f_max").addEventListener("input", function () {
  changedMax();
  previews();
});
document.getElementById("f_count").addEventListener("input", function () {
  changed_count = true;
});
document.getElementById("f_time").addEventListener("input", function () {
  changed_time = true;
});
document.getElementById("f_scaled").addEventListener("input", function () {
  changed_scaled = true;
});

for (const x of ["section", "type", "source", "from", "to"]) {
  document.getElementById("filt_" + x).addEventListener("change", showEntries);
}
document.getElementById("filt_clear").addEventListener("click", function () {
  for (const x of ["section", "type", "source", "from", "to"]) {
    document.getElementById("filt_" + x).value = "";
  }
  showEntries();
});

document.querySelectorAll(".review-bucket-btn").forEach(function (b) {
  b.addEventListener("click", function () {
    rev_bucket = b.dataset.bucket;
    showReview();
  });
});
document.querySelectorAll(".review-section-btn").forEach(function (b) {
  b.addEventListener("click", function () {
    rev_sec = b.dataset.section;
    showReview();
  });
});
document.querySelectorAll("[data-filter]").forEach(function (b) {
  b.addEventListener("click", function () {
    practice_filter = b.dataset.filter;
    document.querySelectorAll("[data-filter]").forEach((x) => x.classList.toggle("active", x == b));
    showPractice();
  });
});
document.querySelectorAll(".theme-swatch").forEach(function (b) {
  b.addEventListener("click", function () {
    data.settings.theme = b.dataset.theme;
    save();
    changeTheme();
    refresh();
  });
});

document.getElementById("save_targets").addEventListener("click", saveTargets);
document.getElementById("export_btn").addEventListener("click", function () {
  var name = "ucat-tracker-backup-" + new Date().toISOString().slice(0, 10) + ".json";
  download(name, JSON.stringify(data, null, 2), "application/json");
});
document.getElementById("csv_btn").addEventListener("click", exportCsv);
document.getElementById("import_file").addEventListener("change", importFile);
document.getElementById("erase_btn").addEventListener("click", function () {
  var q =
    "This will permanently erase all logged attempts and targets from this browser. Export a backup first if unsure. Continue?";
  if (!confirm(q)) return;
  data = emptyData();
  save();
  changeTheme();
  refresh();
  msg("data_msg", "All data erased.");
});

document.querySelectorAll(".nav-link").forEach(function (b) {
  b.addEventListener("click", function () {
    if (editing && b.dataset.page != "log") stopEdit();
    goTo(b.dataset.page);
  });
});
document.getElementById("quick_btn").addEventListener("click", function () {
  stopEdit();
  goTo("log");
});
document.getElementById("repeat_btn").addEventListener("click", function () {
  stopEdit();
  goTo("log");
  var arr = getStuff();
  if (arr.length == 0) return;
  var e = arr[arr.length - 1];
  document.getElementById("f_type").value = e.type;
  document.getElementById("f_source").value = e.source || "";
  changedCategory();
  if (!document.getElementById("f_multi").checked) {
    document.getElementById("f_section").value = e.section;
    changedSection();
  }
  document.getElementById("f_name").focus();
});

goTo("dashboard");
