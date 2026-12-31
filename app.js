const $ = (s) => document.querySelector(s),
  box = $("textarea"),
  issues = $("#issues"),
  statusEl = $("#status");
const fixes = {
  teh: "the",
  thier: "their",
  recieve: "receive",
  recieved: "received",
  freind: "friend",
  freinds: "friends",
  definately: "definitely",
  seperate: "separate",
  alot: "a lot",
  adress: "address",
  writting: "writing",
  tommorow: "tomorrow",
  tomorow: "tomorrow",
  speling: "spelling",
  langauge: "language",
  helo: "hello",
  wrold: "world",
  wrld: "world",
  exampel: "example",
  becuase: "because",
  beacuse: "because",
  mispelled: "misspelled",
  mispeling: "misspelling",
  sentance: "sentence",
  wierd: "weird",
  enviroment: "environment",
  goverment: "government",
  dont: "don't",
  cant: "can't",
  im: "I'm",
  tounge: "tongue",
  thsi: "this",
  tihs: "this",
  beter: "better",
  acommodation: "accommodation",
  messge: "message",
  progrmming: "programming",
  computor: "computer",
  sucess: "success",
  succesful: "successful",
  occured: "occurred",
  neccessary: "necessary",
  acheive: "achieve",
  untill: "until",
  pls: "please",
  thes: "these",
  testt: "test",
  liek: "like",
  helllo: "hello",
  gud: "good",
};
const vocab = new Map(),
  cache = new Map(),
  personal = new Set(JSON.parse(localStorage.quillWords || "[]")),
  historyStack = [];
let errors = [],
  timer,
  loaded = false;
for (let w of [
  ...Object.values(fixes),
  "a i am this is example text will to for type typing spell checker spelling some mistakes quick brown fox jumps over lazy dog hello world javascript python code project software programming developer technology website internet app application laptop email phone student campus university tomorrow today autocorrect keyboard data science machine learning portfolio india tour travel travelling grammar really correct sentence accuracy artificial intelligence beautiful english dictionary writing love testing tool people computer use please thank you welcome your name language work working awesome awesome message help test receive meeting morning".split(
    " ",
  ),
].flat())
  vocab.set(w.toLowerCase(), 30);
fetch("model.json")
  .then((r) => r.json())
  .then((d) => {
    for (let [w, n] of Object.entries(d)) vocab.set(w, n);
    loaded = true;
    cache.clear();
    check();
  })
  .catch(() => check());
function edits(a, b) {
  let prev2,
    prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let row = [i],
      min = i;
    for (let j = 1; j <= b.length; j++) {
      let v = Math.min(
        row[j - 1] + 1,
        prev[j] + 1,
        prev[j - 1] + (a[i - 1] !== b[j - 1]),
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
        v = Math.min(v, prev2[j - 2] + 1);
      row.push(v);
      min = Math.min(min, v);
    }
    if (min > 2) return 3;
    prev2 = prev;
    prev = row;
  }
  return prev[b.length];
}
function rank(w) {
  if (cache.has(w)) return cache.get(w);
  let choices = [],
    limit = w.length < 5 ? 1 : 2;
  for (let [v, n] of vocab) {
    if (Math.abs(v.length - w.length) > limit || v === w) continue;
    let d = edits(w, v);
    if (d <= limit)
      choices.push([
        v,
        Math.log(n + 1) * 0.38 - 4 * d + (v[0] === w[0] ? 1 : 0),
      ]);
  }
  let list = [
    ...new Set(
      [
        fixes[w],
        ...choices.sort((a, b) => b[1] - a[1]).map((c) => c[0]),
      ].filter(Boolean),
    ),
  ].slice(0, 3);
  cache.set(w, list);
  return list;
}
function casing(w, v) {
  return /^[A-Z]/.test(w) ? v[0].toUpperCase() + v.slice(1) : v;
}
function save() {
  historyStack.push(box.value);
  if (historyStack.length > 40) historyStack.shift();
  $("#undo").disabled = false;
}
function change(arr) {
  save();
  for (let { start, end, pick } of [...arr].reverse())
    box.value = box.value.slice(0, start) + pick + box.value.slice(end);
  check();
}
function check() {
  clearTimeout(timer);
  issues.replaceChildren();
  errors = [];
  let txt = box.value;
  $("#stats").textContent =
    (txt.match(/\S+/g) || []).length + " words · " + txt.length + " characters";
  for (let m of txt.matchAll(
    /https?:\/\/\S+|\S+@\S+|[a-zA-Z]+(?:'[a-zA-Z]+)?/g,
  )) {
    let raw = m[0],
      w = raw.toLowerCase();
    if (
      w.length > 24 ||
      w.length < 2 ||
      raw === raw.toUpperCase() ||
      /[@:/]/.test(raw) ||
      personal.has(w) ||
      (!fixes[w] && vocab.has(w))
    )
      continue;
    let picks = rank(w).map((v) => casing(raw, v));
    let issue = { start: m.index, end: m.index + raw.length, pick: picks[0] };
    errors.push(issue);
    let card = document.createElement("article"),
      bad = document.createElement("del");
    bad.textContent = raw;
    card.append(bad, document.createElement("br"));
    function button(label, fn) {
      let b = document.createElement("button");
      b.textContent = label;
      b.onclick = fn;
      card.append(b);
    }
    for (let pick of picks) button(pick, () => change([{ ...issue, pick }]));
    button("Locate", () => {
      box.focus();
      box.setSelectionRange(issue.start, issue.end);
    });
    button("Learn word", () => {
      personal.add(w);
      localStorage.quillWords = JSON.stringify([...personal]);
      check();
    });
    issues.append(card);
    if (errors.length >= 30) break;
  }
  statusEl.textContent =
    (loaded ? "" : "Basic vocabulary · ") +
    (errors.length
      ? errors.length +
        " to review" +
        (errors.length === 30 ? " (first 30)" : "")
      : txt
        ? "No unfamiliar words found."
        : "Start typing or try the example.");
  $("#apply").disabled = !errors.some((e) => e.pick);
}
box.oninput = (e) => {
  issues.replaceChildren();
  $("#apply").disabled = true;
  if ($("#auto").checked && e.data && /[\s.,!?]/.test(e.data)) {
    let pos = box.selectionStart,
      m = box.value.slice(0, pos).match(/([a-z]+)[\s.,!?]$/i);
    if (m) {
      let w = m[1].toLowerCase();
      if (fixes[w] && !personal.has(w)) {
        save();
        box.setRangeText(
          casing(m[1], fixes[w]),
          pos - w.length - 1,
          pos - 1,
          "preserve",
        );
      }
    }
  }
  clearTimeout(timer);
  timer = setTimeout(check, 250);
};
$("#apply").onclick = () => change(errors.filter((e) => e.pick));
$("#sample").onclick = () => {
  save();
  box.value =
    "Helo wrold! Thsi is an exampel of a sentance with speling mistakes. I will recieve a messge tommorow.";
  check();
};
$("#undo").onclick = () => {
  box.value = historyStack.pop();
  $("#undo").disabled = !historyStack.length;
  check();
};
$("#reset").onclick = () => {
  personal.clear();
  localStorage.removeItem("quillWords");
  check();
};
$("#copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText(box.value);
    statusEl.textContent = "Copied.";
  } catch {
    box.select();
    statusEl.textContent = "Press Ctrl/Cmd + C to copy.";
  }
};
check();
