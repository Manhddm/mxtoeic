// Chạy: node kiem-tra.js — kiểm tra nội dung, lịch học, chấm đề, sao lưu và danh sách file của bản cài đặt.
const fs = require("fs"), assert = require("assert"), path = require("path");
const goc = path.join(__dirname, "tram-toeic"), doc1 = (f) => fs.readFileSync(path.join(goc, f), "utf8");

let gioiHan = Infinity;
class Kho {
  getItem(k) { return Object.hasOwn(this, k) ? this[k] : null; }
  setItem(k, v) { if (String(v).length > gioiHan) throw new Error("đầy"); this[k] = String(v); }
  removeItem(k) { delete this[k]; }
}
globalThis.window = globalThis;
Object.defineProperty(globalThis, "localStorage", { value: new Kho(), configurable: true });
Object.defineProperty(globalThis, "sessionStorage", { value: new Kho(), configurable: true });
globalThis.dispatchEvent = () => true;
for (const f of ["quy-chieu.js", "du-lieu.js", "tien-do.js"]) (0, eval)(doc1(f));
const sach = () => Object.keys(localStorage).forEach((k) => localStorage.removeItem(k));

// Nội dung
const { tu, nguPhap, de } = KHO, terms = new Set(tu.map((w) => w.term)), bai = TD.NGAY.flatMap((n) => n[1]);
assert.equal(TD.NGAY.length * 20, tu.length);
assert.deepEqual([...bai].sort(), Object.keys(QUY_CHIEU).sort(), "mỗi bài phải nằm đúng một ngày");
for (const r of nguPhap) assert(QUY_CHIEU[r.id], "thiếu quy chiếu: " + r.id);
for (const w of tu) assert(NEO_CHU_DE[w.topic], "thiếu cảnh neo: " + w.topic);
for (const t in NEO_TU) assert(terms.has(t), "từ neo không có trong kho: " + t);
for (const [id, q] of Object.entries(QUY_CHIEU)) assert(q.biet && q.map.length && q.code && q.gay && q.hoi && q.y.length, id);
TD.SO_CAU.forEach((n, p) => assert.equal(de[0].groups.filter((g) => g.part === p).reduce((t, g) => t + g.questions.length, 0), n, "số câu Part " + p));
assert.equal(TD.maBan(de[0], JSON.stringify(de[0])), "tram-01-6hut2e-1wqju68", "nội dung đề đổi: lịch sử cũ vẫn mở được, nhưng cập nhật mã này nếu cố ý sửa đề");

// Thống kê: lấy kết quả mới nhất của từng câu, bỏ qua lần nộp trắng
const g = (part, id) => ({ id: "g" + id, part, questions: [{ id, answer: 1 }] });
localStorage.setItem("toeic:snapshot:v", JSON.stringify({ groups: [g(1, "a"), g(5, "b")] }));
localStorage.setItem("toeic:history:v1", JSON.stringify([
  { id: "1", version: "v", part: 0, mode: "timed", started: 0, finished: 1, answers: { a: 1, b: 0 } },
  { id: "2", version: "v", part: 5, mode: "timed", started: 0, finished: 2, answers: { b: 1 } },
  { id: "3", version: "v", part: 1, mode: "timed", started: 0, finished: 3, answers: {} },
]));
assert.deepEqual(TD.thongKe(), { 1: { dung: 1, tong: 1 }, 5: { dung: 1, tong: 1 } });
assert.equal(TD.soCauSai()[0].xong, true, "làm lại đúng thì câu sai coi như đã sửa");
sach();

// Tự đánh dấu việc
let e = TD.doc();
e.plan.batDau = TD.ngayISO();
e.cards = Object.fromEntries(tu.slice(0, 20).map((w) => [w.term, {}]));
e.grammarWork = { "word-class": ["a", "b", "c"] };
assert(TD.chotTuDong(e) && e.plan.xong["1:tu"] && e.plan.xong["2:bt-word-class"] && !e.plan.xong["2:tu"]);
e.grammarWork = {};
TD.chotTuDong(e);
assert(e.plan.xong["2:bt-word-class"], "làm lại bài tập không được mất dấu đã xong");
const x = TD.tinhXP({ cards: { a: { interval: 1 }, b: { interval: 0 } }, plan: { ghi: { passive: { dat: QUY_CHIEU.passive.y.map(() => true) }, modals: { dat: [true] } } }, grammarWork: { passive: [nguPhap.find((r) => r.id === "passive").exercises[0][1], "sai"] } });
assert.equal(x.xp, 10 + 50 + 15, "XP: 1 từ nhớ, 1 bài đủ ý, 1 câu đúng");

// Thẻ từ: chấm, quên thì gặp lại, thêm từ
const dau = TD.theCanHoc(TD.doc()).moi;
assert.equal(dau.length, 20);
TD.chamThe(dau[0], 2), TD.chamThe(dau[1], 0);
let c = TD.theCanHoc(TD.doc());
assert.equal(c.moi.length, 18);
assert.equal(c.on.length, 0, "từ quên chờ 10 phút");
assert.deepEqual(TD.theCanHoc(TD.doc(), Date.now() + 7e5).on, [dau[1]]);
assert.equal(TD.doc().cards[dau[0]].interval, 3);
assert(TD.khoangOn({ interval: 3 }, 1) < TD.khoangOn({ interval: 3 }, 2) && TD.khoangOn({ interval: 50 }, 2) === 60);
TD.themTu(10);
assert.equal(TD.theCanHoc(TD.doc()).moi.length, 28);
sach();

// Một bài đo nhanh từ đầu tới lúc hết giờ
e = TD.doc(), (e.plan.batDau = TD.ngayISO()), TD.luu(e);
const nhom = TD.nhomDoNhanh(de[0]);
let b = TD.moBai({ nhom, mode: "timed", tenBai: "Đo nhanh" });
const cau = TD.nhomCau(b).flatMap((n) => n.nhom.questions);
assert.equal(new Set(nhom).size, nhom.length);
assert(cau.length === 40, "đo nhanh ghi là 40 câu, đang là " + cau.length);
assert.equal(b.stage, "listening");
assert.equal(TD.moBai({ part: 5, mode: "free" }).id, b.id, "không ghi đè bài đang làm");
b = TD.sangDoc({ ...b, answers: Object.fromEntries(cau.map((q, i) => [q.id, i % 2 ? q.answer : (q.answer + 1) % 4])) }, Date.now());
assert(b.stage === "reading" && TD.nhomCau(b)[b.cursor].nhom.part === 5);
assert.equal(TD.soatGio(), null);
TD.luuBai({ ...b, deadline: Date.now() - 1 });
assert(TD.soatGio().finished && !TD.dangLam(), "hết giờ thì tự nộp");
assert(TD.doc().plan.xong["1:v0"], "nộp bài đo nhanh thì việc ngày 1 tự xong");
const d = TD.uocDiem(TD.thongKe());
assert(d.thap < d.giua && d.giua < d.cao && d.giua > 350 && d.giua < 550, JSON.stringify(d));
assert.equal(TD.uocDiem({ 5: { dung: 1, tong: 2 } }), null, "thiếu phần nghe thì không đoán");
const mot = (tl) => TD.uocDiem(Object.fromEntries(TD.SO_CAU.map((n, p) => [p, { dung: n * tl, tong: n }])));
assert.equal(mot(1).giua, 990), assert.equal(mot(0).giua, 10);
assert(mot(0.65).giua > 590 && mot(0.65).giua < 640 && mot(0.65).cao - mot(0.65).thap === 70);

// Luyện ngắn ưu tiên câu chưa gặp; việc cần lần thứ hai thì chưa xong sau một lần
const luyen = TD.nhomLuyen(de[0], 5);
assert(luyen.length === 10 && !luyen.some((id) => nhom.includes(id)));
b = TD.moBai({ part: 5, nhom: luyen, mode: "free" });
TD.nopBai({ ...b, answers: Object.fromEntries(TD.nhomCau(b).map((n) => [n.nhom.questions[0].id, 0])) });
assert(TD.doc().plan.xong["2:v0"] && !TD.doc().plan.xong["5:v1"]);

// Hủy bài không lưu vào lịch sử; đề dự phòng vẫn mở được khi mất snapshot; nhóm rỗng trả về null
assert.equal(TD.moBai({ nhom: [], mode: "free" }), null, "nhóm câu rỗng không được tạo bài lỗi");
const truocHuy = TD.lichSu().length;
const baiHuy = TD.moBai({ part: 5, mode: "free", tenBai: "Bài nháp" });
assert(baiHuy && TD.dangLam()?.id === baiHuy.id);
TD.huyBai(baiHuy.id);
assert.equal(TD.dangLam(), null, "hủy bài phải xóa phiên đang làm");
assert.equal(TD.lichSu().length, truocHuy, "hủy bài không được đẩy vào lịch sử");
localStorage.removeItem("toeic:snapshot:" + baiHuy.version);
assert(TD.banDe(baiHuy.version)?.groups?.length > 0, "mất snapshot vẫn phải dùng được đề gốc sẵn có");

// Sao lưu rồi khôi phục phải ra y hệt; file hỏng và máy đầy không được làm mất dữ liệu
const ban = TD.taoSaoLuu(), truoc = { ...localStorage };
TD.chamThe(tu[0].term, 0);
TD.khoiPhuc(TD.docSaoLuu(ban).data);
assert.deepEqual({ ...localStorage }, truoc);
for (const hong of ["", "{}", '{"app":"mxtoeic","data":{}}', ban.slice(0, -9), JSON.stringify({ app: "mxtoeic", data: { ...truoc, la: "1" } })]) assert.throws(() => TD.docSaoLuu(hong));
const lon = { ...truoc, "toeic:snapshot:lon": JSON.stringify("x".repeat(1e6)) };
gioiHan = 9e5;
assert.throws(() => TD.khoiPhuc(lon));
assert.deepEqual({ ...localStorage }, truoc, "khôi phục lỗi thì phải giữ nguyên dữ liệu cũ");
gioiHan = Infinity;

// Trang, bản chạy khi mất mạng và file trên đĩa phải khớp nhau
const trang = fs.readdirSync(goc).find((f) => f.endsWith(".html")), html = doc1(trang), sw = doc1("sw.js");
const ban_ = sw.match(/const BAN = "(\d+)"/)[1], vo = eval(sw.match(/const VO = (\[[\s\S]*?\]);/)[1]);
for (const [, f, v] of html.matchAll(/"\.\/([\w.-]+)\?v=(\d+)"/g)) assert(v === ban_ && vo.includes(f), `${f}: phiên bản hoặc danh sách trong sw.js chưa khớp`);
for (const f of vo) assert(fs.existsSync(path.join(goc, f)), "sw.js trỏ tới file không có: " + f);
for (const m of new Set([...JSON.stringify(de).matchAll(/\.\/(media\/[\w./-]+)/g)].map((m) => m[1]))) assert(fs.existsSync(path.join(goc, m)), m);
for (const m of KHO.nghe.flatMap((n) => n.sentences)) assert(fs.existsSync(path.join(goc, "media/dictation", m.file)), m.file);

console.log("OK:", bai.length, "bài,", Object.keys(NEO_TU).length, "từ có neo,", TD.TONG, "ngày. Đo nhanh", cau.length, "câu, mẫu 50% đúng:", d);
console.log("Phút mỗi ngày:", TD.NGAY.map((_, i) => TD.viecNgay(i + 1).reduce((t, v) => t + v.phut, 0)).join(" "));
