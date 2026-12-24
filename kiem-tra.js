// Chạy: node kiem-tra.js — kiểm tra nội dung khớp với kho từ, ngữ pháp và lộ trình.
const fs = require("fs"), assert = require("assert"), path = require("path");
const P = new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => "" : P), apply: () => P, construct: () => P, set: () => true });
const kho = {};
globalThis.window = globalThis;
globalThis.document = P;
globalThis.addEventListener = () => {};
globalThis.localStorage = { getItem: (k) => kho[k] ?? null, setItem: (k, v) => (kho[k] = v) };
for (const f of ["quy-chieu.js", "lo-trinh.js", "app.js"])
  (0, eval)(fs.readFileSync(path.join(__dirname, "tram-toeic", f), "utf8").replace(/\(0,lm\.createRoot\).*?\{\}\)\);/, "")); // không render, chỉ cần dữ liệu

const { rules, words } = TRAM, terms = new Set(words.map((w) => w.term));
const bai = LO_TRINH_NGAY.flatMap((n) => n[1]);
assert.equal(LO_TRINH_NGAY.length * 20, words.length);
assert.deepEqual([...bai].sort(), Object.keys(QUY_CHIEU).sort(), "mỗi bài phải nằm đúng một ngày");
for (const r of rules) assert(QUY_CHIEU[r.id], "thiếu quy chiếu: " + r.id);
for (const w of words) assert(NEO_CHU_DE[w.topic], "thiếu cảnh neo: " + w.topic);
for (const t in NEO_TU) assert(terms.has(t), "từ neo không có trong kho: " + t);
for (const [id, q] of Object.entries(QUY_CHIEU)) assert(q.biet && q.map.length && q.code && q.gay && q.hoi && q.y.length, id);

const { thongKe, chotTuDong, doc } = LO_TRINH_THU;
const g = (part, id) => ({ part, questions: [{ id, answer: 1 }] });
kho["toeic:snapshot:v"] = JSON.stringify({ groups: [g(1, "a"), g(5, "b")] });
kho["toeic:history:v1"] = JSON.stringify([
  { version: "v", part: 0, finished: 1, answers: { a: 1, b: 0 } },
  { version: "v", part: 5, finished: 2, answers: { b: 1 } },
  { version: "v", part: 1, finished: 3, answers: {} },
]);
const kq = thongKe();
assert.equal(kq[5].dung, 1, "phải lấy lần làm mới nhất");
assert.equal(kq[1].dung, 1, "bỏ qua lần nộp trắng");

const e = doc();
e.cards = Object.fromEntries(words.slice(0, 20).map((w) => [w.term, {}]));
e.grammarWork = { "word-class": ["a", "b", "c"] };
assert(chotTuDong(e) && e.plan.xong["1:tu"] && e.plan.xong["2:bt-word-class"] && !e.plan.xong["2:tu"]);
e.grammarWork = {};
chotTuDong(e);
assert(e.plan.xong["2:bt-word-class"], "làm lại bài tập không được mất dấu đã xong");
console.log("OK:", bai.length, "bài,", Object.keys(NEO_TU).length, "từ có neo,", LO_TRINH_NGAY.length, "ngày");
for (let n = 1; n <= 30; n++) process.stdout.write(LO_TRINH_THU.viecNgay(n).reduce((t, v) => t + v.phut, 0) + " ");

const x = LO_TRINH_THU.tinhXP({ cards: { a: { interval: 1 }, b: { interval: 0 } }, plan: { ghi: { passive: { dat: QUY_CHIEU.passive.y.map(() => true) }, modals: { dat: [true] } } }, grammarWork: { passive: [rules.find((r) => r.id === "passive").exercises[0][1], "sai"] } });
assert.equal(x.xp, 10 + 50 + 15 + 2 * 5, "XP: 1 từ nhớ, 1 bài đủ ý, 1 câu đúng, 2 câu đề đúng");
assert.equal(x.lv, 1);
console.log("\nXP OK");
