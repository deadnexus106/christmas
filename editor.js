const KEY = "xmasDraft";
const copy = x => JSON.parse(JSON.stringify(x));
let data = copy(siteContent);
try { const d = JSON.parse(localStorage.getItem(KEY));
  if (d) data = { ...data, ...d, music: { ...data.music, ...d.music }, effects: { ...data.effects, ...d.effects } }; } catch {}

const add = (tag, parent, text = "") => {
  const n = parent.appendChild(document.createElement(tag));
  n.textContent = text;
  return n;
};
const save = () => {
  try { localStorage.setItem(KEY, JSON.stringify(data)); status.textContent = "Draft saved"; }
  catch { status.textContent = "Couldn't save here. Use a download button."; }
};
const status = document.getElementById("status");
const blank = x => Array.isArray(x) ? [""] : typeof x === "object"
  ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, blank(v)])) : "";
const nice = k => String(k).replace(/([A-Z])/g, " $1").toLowerCase();

// Builds form fields for any value, so new settings appear automatically
function field(obj, key, parent, template) {
  const value = obj[key];
  if (typeof value === "object") {
    const box = add("fieldset", parent);
    add("legend", box, Array.isArray(obj) ? `Item ${+key + 1}` : nice(key));
    const list = Array.isArray(value);
    const shape = list && (siteContent[key]?.[0] ?? value[0] ?? "");
    Object.keys(value).forEach(k => field(value, k, box));
    if (list) add("button", box, "Add item").onclick = () => { value.push(blank(shape)); render(); };
    if (Array.isArray(obj)) add("button", box, "Delete this").onclick = () => { obj.splice(key, 1); render(); };
    return;
  }
  const label = add("label", parent, Array.isArray(obj) ? `Item ${+key + 1}` : nice(key));
  let input;
  if (key === "position") {
    input = add("select", label);
    ["bottom-right", "bottom-left"].forEach(o => add("option", input, o));
  } else if (typeof value === "boolean") {
    input = add("input", label); input.type = "checkbox"; input.checked = value;
  } else if (typeof value === "number") {
    input = add("input", label); input.type = "number";
  } else {
    input = add(value.length > 50 || value.includes("\n") ? "textarea" : "input", label);
    if (input.tagName === "TEXTAREA") input.rows = key === "letter" ? 18 : 3;
  }
  input.value = value;
  input.oninput = () => { obj[key] = input.type === "checkbox" ? input.checked : input.type === "number" ? Number(input.value) : input.value; save(); };
  if (Array.isArray(obj)) add("button", parent, "Delete item " + (+key + 1)).onclick = () => { obj.splice(key, 1); render(); };
}
function render() {
  const form = document.getElementById("form"), y = scrollY;
  form.textContent = "";
  Object.keys(data).forEach(k => field(data, k, form));
  scrollTo(0, y);
}
function download(name, text) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text]));
  a.download = name; a.click();
}
const click = (id, fn) => document.getElementById(id).onclick = fn;
click("preview", () => { save(); open("index.html?preview", "_blank"); });
click("json", () => download("content.json", JSON.stringify(data, null, 2)));
click("js", () => download("content.js", `const siteContent = ${JSON.stringify(data, null, 2)};\n`));
click("reset", () => {
  if (!confirm("Discard your draft and reload content.js?")) return;
  localStorage.removeItem(KEY); data = copy(siteContent); render();
});
document.getElementById("import").onchange = async e => {
  try {
    const next = JSON.parse(await e.target.files[0].text());
    if (!next.music || !Array.isArray(next.memories)) throw 0;
    data = next; save(); render();
  } catch { status.textContent = "That file isn't a content export."; }
};
render();
