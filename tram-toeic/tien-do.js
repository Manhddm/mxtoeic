// Phần lõi, không đụng tới giao diện: lưu tiến độ, lịch 30 ngày, ôn thẻ, chấm đề, ước điểm, sao lưu.
// Kiểm tra bằng `node kiem-tra.js`. Dữ liệu vào từ window.KHO (du-lieu.js) và window.QUY_CHIEU (quy-chieu.js).
(() => {
  "use strict";

  const K = {
    hoc: "toeic-study-v1",
    lichSu: "toeic:history:v1",
    dangLam: "toeic:active:v1",
    daNho: "toeic:mastered:v1",
    banDe: "toeic:snapshot:"
  };
  const LA_KHOA = /^(toeic-study-v1|toeic:(active:v1|history:v1|snapshot:[\w.-]+|mastered:v1))$/;

  const { tu: TU, nguPhap: LUAT, de: DE } = window.KHO;
  const TU_THEO = new Map(TU.map((t) => [t.term, t]));
  const CAP = ["Cơ bản", "Trung bình", "Nâng cao"];
  const TU_XEP = [...TU].sort((a, b) => CAP.indexOf(a.level) - CAP.indexOf(b.level));
  const TEN_PART = [
    "",
    "Mô tả tranh",
    "Hỏi – đáp",
    "Hội thoại",
    "Bài nói ngắn",
    "Hoàn thành câu",
    "Hoàn thành đoạn văn",
    "Đọc hiểu"
  ];
  const SO_CAU = [0, 6, 25, 39, 30, 30, 16, 54];

  /* ---------- Tiện ích an toàn ---------- */

  function saoChep(v) {
    if (typeof structuredClone === "function") {
      try {
        return structuredClone(v);
      } catch (_) {
        /* fallback JSON phía dưới */
      }
    }
    return JSON.parse(JSON.stringify(v));
  }

  function taoId() {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      try {
        return crypto.randomUUID();
      } catch (_) {
        /* fallback cho trang HTTP trên mạng LAN hoặc WebView cũ */
      }
    }
    const bytes = new Uint8Array(16);
    if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
      crypto.getRandomValues(bytes);
    } else {
      for (let i = 0; i < 16; i++) bytes[i] = Math.floor(Math.random() * 256);
    }
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0"));
    return [
      hex.slice(0, 4).join(""),
      hex.slice(4, 6).join(""),
      hex.slice(6, 8).join(""),
      hex.slice(8, 10).join(""),
      hex.slice(10, 16).join("")
    ].join("-");
  }

  function laObject(v) {
    return !!v && typeof v === "object" && !Array.isArray(v);
  }

  function xoaAudioSession(baiId) {
    if (!baiId) return;
    try {
      const tienTo = "toeic:audio:" + baiId + ":";
      for (const k of Object.keys(sessionStorage)) {
        if (k.startsWith(tienTo)) sessionStorage.removeItem(k);
      }
    } catch (_) {
      /* không có sessionStorage thì không có gì để dọn */
    }
  }

  /* ---------- Lưu trữ ---------- */

  // Khóa nào trình duyệt không cho ghi thì giữ tạm ở đây tới khi đóng trang.
  const tam = {};
  const loiLuu = () => Object.keys(tam).length > 0;

  function lay(khoa, macDinh) {
    if (khoa in tam) return saoChep(tam[khoa]);
    try {
      return JSON.parse(localStorage.getItem(khoa)) ?? macDinh;
    } catch (_) {
      return macDinh;
    }
  }

  const bao = () => window.dispatchEvent(new Event("mx-doi"));

  function ghiKhoa(khoa, v) {
    try {
      localStorage.setItem(khoa, JSON.stringify(v));
      delete tam[khoa];
    } catch (_) {
      tam[khoa] = v;
    }
  }

  function xoaKhoa(khoa) {
    delete tam[khoa];
    try {
      localStorage.removeItem(khoa);
    } catch (_) {
      /* bị chặn lưu trữ thì cũng không có gì để xóa */
    }
  }

  const ngayISO = (d = new Date()) =>
    [
      d.getFullYear(),
      String(d.getMonth() + 1).padStart(2, "0"),
      String(d.getDate()).padStart(2, "0")
    ].join("-");

  // Nửa đêm giờ địa phương; new Date("2026-12-25") lại là giờ UTC.
  const tuISO = (s) => new Date(s + "T00:00");
  const cachNgay = (a, b) => Math.round((tuISO(b) - tuISO(a)) / 864e5);

  function doc() {
    let e = lay(K.hoc, null);
    if (
      !(
        laObject(e) &&
        laObject(e.days) &&
        laObject(e.cards) &&
        laObject(e.activeDays) &&
        Number.isInteger(e.cursor)
      )
    ) {
      e = { cursor: 0, days: {}, cards: {}, activeDays: {} };
    }
    const planCu = laObject(e.plan) ? e.plan : {};
    e.plan = {
      ...planCu,
      batDau: typeof planCu.batDau === "string" ? planCu.batDau : "",
      xong: laObject(planCu.xong) ? planCu.xong : {},
      ghi: laObject(planCu.ghi) ? planCu.ghi : {}
    };
    return e;
  }

  function luu(e, coHoc = true) {
    if (coHoc) e.activeDays[ngayISO()] = true;
    chotTuDong(e);
    ghiKhoa(K.hoc, e);
    bao();
  }

  /* ---------- Thẻ từ ---------- */

  const MOI_NGAY = 20;

  // Khoảng ôn (ngày) theo mức tự chấm: 0 quên, 1 khó, 2 nhớ. 0 ngày nghĩa là gặp lại sau 10 phút.
  function khoangOn(the, muc) {
    if (!muc) return 0;
    if (!the) return muc === 1 ? 1 : 3;
    if (!the.interval) return muc;
    const tang = muc === 1 ? Math.round(the.interval * 1.2) : Math.round(the.interval * 2.2);
    return Math.min(60, muc === 1 ? Math.max(1, tang) : Math.max(the.interval + 1, tang));
  }

  function boHomNay(e, ngay = ngayISO()) {
    if (!laObject(e.days[ngay])) {
      const terms = TU_XEP.filter((t) => !e.cards[t.term]).slice(0, MOI_NGAY).map((t) => t.term);
      e.days[ngay] = { terms, completed: [] };
      e.cursor = Math.max(e.cursor, Object.keys(e.cards).length + terms.length);
    } else {
      if (!Array.isArray(e.days[ngay].terms)) e.days[ngay].terms = [];
      if (!Array.isArray(e.days[ngay].completed)) e.days[ngay].completed = [];
    }
    return e.days[ngay];
  }

  function theCanHoc(e, luc = Date.now()) {
    const bo = boHomNay(e);
    const on = Object.keys(e.cards)
      .filter((t) => TU_THEO.has(t) && e.cards[t] && e.cards[t].due <= luc)
      .sort((a, b) => e.cards[a].due - e.cards[b].due);
    const moi = bo.terms.filter((t) => !bo.completed.includes(t) && !e.cards[t]);
    return { on, moi };
  }

  function chamThe(term, muc) {
    if (!term) return;
    const e = doc();
    const bo = boHomNay(e);
    const kc = khoangOn(e.cards[term], muc);
    const han = new Date();
    if (kc) {
      // tới hạn từ đầu ngày, sáng hay tối học đều được
      han.setHours(0, 0, 0, 0);
      han.setDate(han.getDate() + kc);
    }
    e.cards[term] = { interval: kc, due: kc ? han.getTime() : Date.now() + 6e5 };
    if (bo.terms.includes(term) && !bo.completed.includes(term)) {
      bo.completed.push(term);
    }
    luu(e);
  }

  function themTu(so) {
    const e = doc();
    const bo = boHomNay(e);
    const them = TU_XEP
      .filter((t) => !e.cards[t.term] && !bo.terms.includes(t.term))
      .slice(0, so)
      .map((t) => t.term);
    bo.terms.push(...them);
    luu(e, false);
  }

  function chuoiNgay(e) {
    const d = new Date();
    if (!e.activeDays[ngayISO(d)]) d.setDate(d.getDate() - 1);
    let n = 0;
    for (; e.activeDays[ngayISO(d)]; n++) d.setDate(d.getDate() - 1);
    return n;
  }

  /* ---------- Đề và bài làm ---------- */

  const nhoBan = new Map();
  const deGocTheoMa = new Map();
  const deGocTheoId = new Map();

  // Mã phiên bản giữ đúng cách tính của bản web cũ, nếu đổi thì lịch sử cũ không khớp sổ câu sai nữa.
  function maBan(de, chu) {
    let n = 2166136261;
    let a = 5381;
    for (let i = 0; i < chu.length; i++) {
      n = Math.imul(n ^ chu.charCodeAt(i), 16777619);
      a = Math.imul(a, 33) ^ chu.charCodeAt(i);
    }
    return de.id + "-" + (n >>> 0).toString(36) + "-" + (a >>> 0).toString(36);
  }

  for (const de of DE) {
    deGocTheoMa.set(maBan(de, JSON.stringify(de)), de);
    deGocTheoId.set(de.id, de);
  }

  function banDe(version) {
    if (!version) return null;
    if (nhoBan.has(version)) return nhoBan.get(version);

    const b = lay(K.banDe + version, null);
    if (b && Array.isArray(b.groups)) {
      nhoBan.set(version, b);
      return b;
    }

    // Dự phòng bằng đề sẵn có trong app để tránh kẹt bài khi localStorage bị dọn snapshot.
    const khop = deGocTheoMa.get(version);
    if (khop) {
      nhoBan.set(version, khop);
      return khop;
    }
    for (const [id, de] of deGocTheoId) {
      if (version === id || version.startsWith(id + "-")) {
        nhoBan.set(version, de);
        return de;
      }
    }
    return null;
  }

  // Các nhóm câu của một bài làm: dau là số câu trong đề gốc, tt là số thứ tự trong chính bài này.
  function nhomCau(bai) {
    let dau = 1;
    let tt = 1;
    const kq = [];
    const groups = banDe(bai?.version)?.groups ?? [];
    for (const nhom of groups) {
      const dungPart = !bai.part || bai.part === nhom.part;
      const dungNhom = !bai.nhom || bai.nhom.includes(nhom.id);
      if (dungPart && dungNhom) {
        kq.push({ nhom, dau, tt, i: kq.length });
        tt += nhom.questions.length;
      }
      dau += nhom.questions.length;
    }
    return kq;
  }

  function cham(bai) {
    const kq = { tong: 0, dung: 0, trong: 0, part: {} };
    const answers = bai?.answers ?? {};
    for (const { nhom } of nhomCau(bai)) {
      for (const q of nhom.questions) {
        const p = (kq.part[nhom.part] ??= { tong: 0, dung: 0 });
        const tra = answers[q.id];
        kq.tong++;
        p.tong++;
        if (tra === undefined) kq.trong++;
        if (tra === q.answer) {
          kq.dung++;
          p.dung++;
        }
      }
    }
    return { ...kq, sai: kq.tong - kq.dung - kq.trong };
  }

  const lichSu = () => {
    const raw = lay(K.lichSu, []);
    if (!Array.isArray(raw)) return [];
    return raw.slice().sort((a, b) => (b.finished || 0) - (a.finished || 0));
  };

  const phutLam = (nhoms, nghe) =>
    Math.ceil(
      nhoms
        .filter((n) => (n.nhom.part <= 4) === nghe)
        .reduce((t, n) => t + n.nhom.questions.length, 0) * (nghe ? 0.45 : 0.75)
    );

  // Kết quả mới nhất của từng câu đã gặp. Bỏ trống chỉ tính là sai khi làm có bấm giờ.
  function tungCau() {
    const cau = {};
    for (const bai of lichSu()) {
      const answers = bai.answers ?? {};
      const nhoms = nhomCau(bai);
      const lamPart = new Set(
        nhoms
          .filter((n) => n.nhom.questions.some((q) => answers[q.id] !== undefined))
          .map((n) => n.nhom.part)
      );
      for (const { nhom } of nhoms) {
        for (const q of nhom.questions) {
          const tra = answers[q.id];
          if (cau[q.id] || !lamPart.has(nhom.part) || (tra === undefined && bai.mode === "free")) continue;
          cau[q.id] = { part: nhom.part, dung: tra === q.answer, luc: bai.finished };
        }
      }
    }
    return cau;
  }

  function thongKe() {
    const kq = {};
    for (const c of Object.values(tungCau())) {
      const p = (kq[c.part] ??= { dung: 0, tong: 0 });
      p.tong++;
      if (c.dung) p.dung++;
    }
    return kq;
  }

  // Bài đo nhanh: rải đều qua cả bảy Part, 40 câu.
  function nhomDoNhanh(de) {
    const can = [0, 2, 6, 2, 2, 8, 1, 2];
    const id = [];
    can.forEach((n, p) => {
      const g = de.groups.filter((x) => x.part === p);
      for (let i = 0; i < n; i++) {
        id.push(g[Math.floor(((i + 0.5) * g.length) / n)].id);
      }
    });
    return id;
  }

  // Lượt luyện ngắn: ưu tiên câu chưa gặp, rồi câu lần trước sai, rồi câu lâu chưa làm.
  function nhomLuyen(de, part, soCau = 10) {
    const cau = tungCau();
    const diem = (g) => {
      const c = g.questions.map((q) => cau[q.id]);
      if (c.some((x) => !x)) return 0;
      return Math.max(...c.map((x) => x.luc)) + (c.some((x) => !x.dung) ? 0 : 1e13);
    };
    const xep = de.groups
      .filter((g) => g.part === part)
      .map((g) => [diem(g), g])
      .sort((a, b) => a[0] - b[0]);
    const id = [];
    for (let i = 0, so = 0; i < xep.length && so < soCau; i++) {
      id.push(xep[i][1].id);
      so += xep[i][1].questions.length;
    }
    return id;
  }

  // Câu sai gộp theo câu; đã sửa khi tự đánh dấu, hoặc khi lần làm sau trả lời đúng.
  function soCauSai() {
    const nho = lay(K.daNho, {});
    const daNho = laObject(nho) ? nho : {};
    const cau = tungCau();
    const so = new Map();
    for (const bai of lichSu()) {
      const answers = bai.answers ?? {};
      for (const { nhom, dau } of nhomCau(bai)) {
        nhom.questions.forEach((q, i) => {
          const tra = answers[q.id];
          if (tra === undefined || tra === q.answer) return;
          const khoa = bai.version + ":" + q.id;
          const cu = so.get(khoa);
          if (cu) {
            cu.lan++;
          } else {
            const topic = q.topic || TEN_PART[nhom.part];
            const xong = (daNho[khoa] || 0) >= (bai.finished || bai.started) || !!cau[q.id]?.dung;
            so.set(khoa, {
              khoa,
              q: q.topic ? q : { ...q, topic },
              nhom,
              bai,
              so: dau + i,
              lan: 1,
              xong
            });
          }
        });
      }
    }
    return [...so.values()];
  }

  function danhDauNho(khoa, co) {
    const raw = lay(K.daNho, {});
    const nho = laObject(raw) ? raw : {};
    if (co) nho[khoa] = Date.now();
    else delete nho[khoa];
    ghiKhoa(K.daNho, nho);
    bao();
  }

  const dangLam = () => {
    const b = lay(K.dangLam, null);
    if (!laObject(b) || !b.id || !b.version) return null;
    if (!laObject(b.answers)) b.answers = {};
    return b;
  };

  function luuBai(b) {
    ghiKhoa(K.dangLam, b);
    bao();
  }

  function huyBai(baiId) {
    const hienTai = dangLam();
    const mucTieu = baiId ?? hienTai?.id;
    xoaAudioSession(mucTieu);
    if (!baiId || hienTai?.id === baiId) xoaKhoa(K.dangLam);
    bao();
  }

  function moBai({ part = 0, nhom, mode, tenBai }) {
    const dang = dangLam();
    if (dang) return dang; // còn bài dở (có thể mở ở tab khác) thì không ghi đè
    const de = DE[0];
    const chu = JSON.stringify(de);
    const version = maBan(de, chu);
    const started = Date.now();
    if (!lay(K.banDe + version, null)) ghiKhoa(K.banDe + version, de);
    nhoBan.set(version, de);

    const b = {
      version,
      title: tenBai ?? de.title,
      id: taoId(),
      part,
      mode,
      started,
      cursor: 0,
      answers: {},
      ...(nhom && { nhom })
    };
    const nhoms = nhomCau(b);
    if (!nhoms.length) return null;

    const nghe = nhoms[0].nhom.part <= 4;
    b.stage = mode === "free" ? "practice" : nghe ? "listening" : "reading";
    b.deadline = mode === "free" ? null : started + phutLam(nhoms, nghe) * 6e4;
    luuBai(b);
    return b;
  }

  function nopBai(b, luc = Date.now()) {
    const { flag, xem, ...giu } = b;
    const xong = { ...giu, finished: Math.max(b.started, luc) };
    ghiKhoa(K.lichSu, [xong, ...lichSu().filter((x) => x.id !== b.id)]);
    if (dangLam()?.id === b.id) xoaKhoa(K.dangLam);
    xoaAudioSession(b.id);
    luu(doc(), Object.keys(b.answers ?? {}).length > 0);
    return xong;
  }

  function sangDoc(b, luc) {
    const nhoms = nhomCau(b);
    const i = nhoms.findIndex((n) => n.nhom.part >= 5);
    if (i < 0) return nopBai(b, luc);
    const moi = {
      ...b,
      cursor: i,
      stage: "reading",
      deadline: luc + phutLam(nhoms, false) * 6e4
    };
    if (Date.now() >= moi.deadline) return nopBai(moi, moi.deadline);
    luuBai(moi);
    return moi;
  }

  // Hết giờ thì chuyển phần hoặc nộp. Trả về bài đã nộp nếu vừa nộp.
  function soatGio() {
    const b = dangLam();
    if (!b?.deadline || Date.now() < b.deadline) return null;
    const moi = b.stage === "listening" && !b.part ? sangDoc(b, b.deadline) : nopBai(b, b.deadline);
    return moi.finished ? moi : null;
  }

  /* ---------- Ước điểm ---------- */

  // Điểm quy đổi theo số câu đúng trên 100, lấy điểm giữa của bảng quy đổi mẫu ETS từng công bố.
  const QUY = {
    nghe: [[0, 5], [13, 30], [23, 88], [33, 140], [43, 192], [53, 245], [63, 300], [73, 355], [83, 410], [93, 465], [100, 495]],
    doc: [[0, 5], [13, 42], [23, 78], [33, 122], [43, 178], [53, 238], [63, 298], [73, 350], [83, 408], [93, 458], [100, 495]]
  };

  function noiSuy(bang, x) {
    const i = Math.max(1, bang.findIndex(([a]) => a >= x));
    const [x0, y0] = bang[i - 1];
    const [x1, y1] = bang[i];
    return y0 + ((x - x0) / (x1 - x0)) * (y1 - y0);
  }

  // kq: { part: {dung, tong} }. Cần dữ liệu cả nghe lẫn đọc; càng ít câu thì khoảng càng rộng.
  function uocDiem(kq) {
    let giua = 0;
    let ps = 35 ** 2; // sai số đo của một lần thi khoảng ±25 mỗi phần
    for (const [ten, parts] of [["nghe", [1, 2, 3, 4]], ["doc", [5, 6, 7]]]) {
      const co = parts.filter((p) => kq[p]?.tong);
      if (!co.length) return null;
      const nang = co.reduce((t, p) => t + SO_CAU[p], 0);
      const tl = co.reduce((t, p) => t + (kq[p].dung / kq[p].tong) * SO_CAU[p], 0) / nang;
      const n = Math.min(100, co.reduce((t, p) => t + kq[p].tong, 0));
      giua += noiSuy(QUY[ten], tl * 100);
      ps += (540 ** 2 * Math.max(tl * (1 - tl), 0.05) * (1 - n / 100)) / n;
    }
    const nua = Math.sqrt(ps);
    const tron = (x) => Math.min(990, Math.max(10, Math.round(x / 5) * 5));
    return { thap: tron(giua - nua), giua: tron(giua), cao: tron(giua + nua) };
  }

  // Các mốc điểm theo thời gian: điểm đầu vào, đề làm trên web (đo nhanh, đủ 200 câu), điểm đề ngoài tự ghi.
  function mocDiem(e) {
    const moc = lichSu()
      .filter((b) => !b.part && b.mode === "timed")
      .map((b) => [b.finished, uocDiem(cham(b).part), b.nhom ? "Đo nhanh" : "Đề đủ"])
      .filter((m) => m[1])
      .map(([luc, d, loai]) => ({ luc, diem: d.giua, loai }));
    for (const d of e.plan.diem ?? []) {
      moc.push({ luc: tuISO(d.ngay).getTime(), diem: d.diem, loai: "Đề ngoài" });
    }
    moc.sort((a, b) => a.luc - b.luc);
    if (e.plan.diem0) moc.unshift({ luc: 0, diem: e.plan.diem0, loai: "Đầu vào" });
    return moc;
  }

  /* ---------- Lịch 30 ngày ---------- */

  const PART = (n) => "part-" + n;
  const chep = { chu: "Nghe chép 2 đoạn, đọc to theo từng câu", phut: 20, href: "#dictation" };
  const cauSai = { chu: "Sổ câu sai: tự giảng vì sao đáp án đúng, vì sao mình chọn sai", phut: 20, href: "#mistakes" };
  const vaLoi = { chu: "Vá hết danh sách lỗ hổng trong trang Tiến độ", phut: 25, href: "#tien-do" };
  const deNgoai = { chu: "Thi thử một đề chưa làm ở mục “Đề từ nguồn chính thức”, bấm giờ, rồi ghi điểm vào trang Tiến độ", phut: 125, href: "#exams?bai=ngoai" };
  const ngan = (p) => ({ chu: `Luyện nhanh Part ${p}, 10 câu, chữa ngay`, phut: p === 7 ? 15 : 10, href: "#exams?part=" + p, can: "p" + p });
  const caPart = (p) => ({ chu: `Luyện cả Part ${p}, ${SO_CAU[p]} câu, có bấm giờ`, phut: Math.ceil(SO_CAU[p] * (p <= 4 ? 0.45 : 0.75)), href: "#exams?part=" + p, can: "P" + p });
  const doNhanh = { chu: "Đo nhanh 40 câu, biết Part nào đang yếu", phut: 25, href: "#exams?bai=nhanh", can: "nhanh" };
  const deDu = { chu: "Thi thử đủ 200 câu như thi thật", phut: 120, href: "#exams?bai=du", can: "du" };
  const yeuNhat = { chu: "Luyện Part đang thấp nhất, hai lượt", phut: 25, href: "#exams?part=yeu" };

  // Xếp cho người bắt đầu dưới 450 điểm: hai tuần đầu dồn Part 1, 2, 5 và từ vựng (lên điểm nhanh nhất),
  // Part 3, 4, 6, 7 vào sau khi đã có vốn. 30 ngày × 20 từ = đúng 600 từ; mỗi bài giảng nằm đúng một ngày.
  const NGAY = [
    ["Đo trước khi tối ưu", [], [doNhanh]],
    ["Kiểu dữ liệu của câu", [PART(5), "word-class", "agreement"], [ngan(5)]],
    ["Scene view", [PART(1), "present-simple", "present-continuous"], [caPart(1), chep]],
    ["Đúng kiểu câu hỏi", [PART(2), "past-simple", "future"], [ngan(2), cauSai]],
    ["Đếm được hay không", ["articles", "countability"], [caPart(2), ngan(5)]],
    ["Tham chiếu và tọa độ", ["pronouns", "prepositions-time", "prepositions-place"], [ngan(5), chep]],
    ["Boss tuần 1", [], [deDu]],
    ["Biến còn sống tới hiện tại", [PART(3), "present-perfect", "past-perfect"], [ngan(3), cauSai]],
    ["Callback bị động", ["passive", "modals"], [ngan(2), chep, cauSai]],
    ["Hàm làm tham số", [PART(4), "gerund", "infinitive"], [ngan(4), ngan(5)]],
    ["Chọn đúng overload", ["conjunctions", "connectors"], [chep, ngan(3), cauSai]],
    ["Query lọc object", [PART(6), "relative", "reduced"], [caPart(6)]],
    ["Hiệu ứng và chỉ số", ["participles", "comparison", "as-as"], [chep, ngan(2)]],
    ["Boss tuần 2", [], [vaLoi, deNgoai]],
    ["Nhánh what-if", [PART(7), "conditionals", "subjunctive"], [ngan(7), cauSai]],
    ["Timeout và danh sách", ["deadlines", "parallel"], [ngan(7), caPart(5)]],
    ["Combo phím", ["phrasal"], [chep, ngan(4), cauSai]],
    ["Reading không dừng", [], [caPart(5), caPart(6), cauSai]],
    ["Nghe liền mạch", [], [caPart(3), caPart(4), chep]],
    ["Fix bug nặng nhất", [], [yeuNhat, vaLoi]],
    ["Boss tuần 3", [], [deNgoai]],
    ["Mổ xẻ đề vừa thi", [], [cauSai, vaLoi, chep]],
    ["Tối ưu hotspot 1", [], [yeuNhat, chep]],
    ["Tối ưu hotspot 2", [], [yeuNhat, cauSai]],
    ["Listening cả khối", [], [caPart(2), caPart(3), caPart(4)]],
    ["Reading cả khối", [], [caPart(5), caPart(6), caPart(7)]],
    ["Vá lần cuối", [], [vaLoi, cauSai, yeuNhat]],
    ["Trùm cuối: thi như thật", [], [deNgoai]],
    ["Hotfix", [], [cauSai, vaLoi]],
    ["Đóng băng code", [], [{ chu: "Đọc lại bài giảng của chính mình rồi ngủ sớm. Không học thứ mới", phut: 20, href: "#learn?muc=ngu-phap" }]]
  ];

  const TONG = NGAY.length;
  const CHANG = ["Nền móng", "Lắp cơ chế", "Mở rộng bản đồ", "Tối ưu hóa", "Trước giờ thi"];
  const changCua = (n) => Math.floor((n - 1) / 7);
  const laBoss = (n) => n % 7 === 0;

  const XP = { tu: 10, bai: 50, cau: 15, de: 5, level: 500 };
  const HANG = ["Thực tập", "Junior", "Mid", "Senior", "Lead"];

  const luat = (id) => LUAT.find((r) => r.id === id);
  const tenBai = (id) => window.QUY_CHIEU[id].ten ?? luat(id).title;
  const giong = (a, b) => String(a ?? "").trim().toLowerCase() === String(b ?? "").trim().toLowerCase();
  const chuaPhu = (e, id) => window.QUY_CHIEU[id].y.filter((_, i) => !e.plan.ghi[id]?.dat?.[i]);
  const dayDuoc = (e, id) => !!e.plan.ghi[id]?.dat && !chuaPhu(e, id).length;

  function baiTap(e, id) {
    const r = luat(id);
    const cau = r ? r.exercises : [];
    const saved = e.grammarWork?.[id];
    const tra = Array.isArray(saved) ? saved.slice(0, cau.length) : [];
    const dung = tra.filter((t, i) => giong(t, cau[i][1])).length;
    return { xong: cau.length > 0 && tra.length === cau.length, dung, sai: tra.length - dung, tong: cau.length };
  }

  const loaiBai = (b) =>
    b.part ? (b.nhom ? "p" : "P") + b.part : b.mode === "free" ? "on" : b.nhom ? "nhanh" : "du";

  // Đếm các bài đã nộp từ khi bắt đầu lộ trình, đã trả lời ít nhất nửa số câu.
  function demBai(e) {
    const tuLuc = e.plan.batDau ? tuISO(e.plan.batDau).getTime() : 0;
    const dem = {};
    for (const b of lichSu()) {
      const { tong, trong } = cham(b);
      if (b.finished < tuLuc || !tong || trong > tong / 2) continue;
      const l = loaiBai(b);
      dem[l] = (dem[l] ?? 0) + 1;
      if (l[0] === "P") dem["p" + b.part] = (dem["p" + b.part] ?? 0) + 1;
    }
    return dem;
  }

  const VIEC = (() => {
    const thu = {};
    return NGAY.map(([, bai, them], i) => {
      const n = i + 1;
      return [
        {
          id: n + ":tu",
          chu: "20 từ mới và các thẻ đến hạn",
          phut: 25,
          xp: MOI_NGAY * XP.tu,
          href: "#on",
          tuDong: (e) => Object.keys(e.cards).length >= n * MOI_NGAY
        },
        ...bai.flatMap((id) => [
          {
            id: n + ":" + id,
            chu: "Học và giảng lại: " + tenBai(id),
            phut: 12,
            xp: XP.bai,
            href: "#bai?topic=" + id,
            tuDong: (e) => dayDuoc(e, id)
          },
          ...(luat(id)
            ? [{
                id: n + ":bt-" + id,
                chu: "Bài tập: " + tenBai(id),
                phut: 4,
                xp: luat(id).exercises.length * XP.cau,
                href: "#bai-tap?topic=" + id,
                tuDong: (e) => baiTap(e, id).xong
              }]
            : [])
        ]),
        ...them.map((v, j) => {
          const viec = { id: n + ":v" + j, ...v };
          if (v.can) {
            const can = (thu[v.can] = (thu[v.can] ?? 0) + 1);
            if (v.can[0] === "P") thu["p" + v.can[1]] = (thu["p" + v.can[1]] ?? 0) + 1;
            viec.tuDong = (e, dem) => (dem[v.can] ?? 0) >= can;
          }
          return viec;
        })
      ];
    });
  })();

  const viecNgay = (n) => VIEC[n - 1];
  const xongNgay = (e, n) => viecNgay(n).every((v) => e.plan.xong[v.id]);

  function ngayHienTai(e) {
    let n = 1;
    while (n < TONG && xongNgay(e, n)) n++;
    return n;
  }

  // Việc tự động đã đạt thì giữ luôn, để làm lại bài tập không kéo lùi lộ trình.
  function chotTuDong(e) {
    if (!e.plan.batDau) return false;
    const dem = demBai(e);
    let doi = false;
    for (const viec of VIEC) {
      for (const v of viec) {
        if (!e.plan.xong[v.id] && v.tuDong?.(e, dem)) {
          e.plan.xong[v.id] = true;
          doi = true;
        }
      }
    }
    return doi;
  }

  function danhDauViec(id, co) {
    const e = doc();
    if (co) e.plan.xong[id] = true;
    else delete e.plan.xong[id];
    luu(e);
  }

  const viecTiep = (e) =>
    e.plan.batDau ? viecNgay(ngayHienTai(e)).find((v) => !e.plan.xong[v.id]) : null;

  // XP tính lại từ dữ liệu học mỗi lần mở trang, nên không cần lưu và không cày ảo được.
  function tinhXP(e) {
    const tu = Object.values(e.cards).filter((c) => c && c.interval > 0).length;
    const bai = Object.keys(window.QUY_CHIEU).filter((id) => dayDuoc(e, id)).length;
    const cau = LUAT.reduce((t, r) => t + baiTap(e, r.id).dung, 0);
    const de = Object.values(thongKe()).reduce((t, p) => t + p.dung, 0);
    const xp = tu * XP.tu + bai * XP.bai + cau * XP.cau + de * XP.de;
    const lv = Math.floor(xp / XP.level) + 1;
    const hang = HANG[Math.min(HANG.length - 1, Math.floor((lv - 1) / 4))];
    return { xp, lv, tu, trong: xp % XP.level, hang };
  }

  function loHong(e) {
    return Object.keys(window.QUY_CHIEU).flatMap((id) => {
      const ds = [];
      if (e.plan.ghi[id]?.dat && chuaPhu(e, id).length) {
        ds.push({
          href: "#bai?topic=" + id,
          ten: tenBai(id),
          chu: `bài giảng còn thiếu ${chuaPhu(e, id).length} ý`
        });
      }
      const bt = luat(id) ? baiTap(e, id) : null;
      if (bt && bt.sai) {
        ds.push({
          href: "#bai-tap?topic=" + id,
          ten: tenBai(id),
          chu: `sai ${bt.sai}/${bt.tong} câu bài tập`
        });
      }
      return ds;
    });
  }

  function partYeu() {
    const kq = Object.entries(thongKe());
    if (!kq.length) return null;
    return +kq.reduce((a, b) => (b[1].dung / b[1].tong < a[1].dung / a[1].tong ? b : a))[0];
  }

  /* ---------- Sao lưu ---------- */

  function khoaHoc() {
    const kq = {};
    for (const k of new Set([...Object.keys(localStorage), ...Object.keys(tam)])) {
      if (LA_KHOA.test(k)) {
        kq[k] = k in tam ? JSON.stringify(tam[k]) : localStorage.getItem(k);
      }
    }
    return kq;
  }

  const taoSaoLuu = () =>
    JSON.stringify({ app: "mxtoeic", phienBan: 1, luc: new Date().toISOString(), data: khoaHoc() });

  function docSaoLuu(chu) {
    const hong = new Error("File này không phải bản sao lưu của MXTOEIC, hoặc đã bị hỏng.");
    let b;
    try {
      b = JSON.parse(chu);
    } catch (_) {
      throw hong;
    }
    if (b?.app !== "mxtoeic" || !laObject(b.data)) throw hong;
    try {
      for (const [k, v] of Object.entries(b.data)) {
        if (!LA_KHOA.test(k) || typeof v !== "string" || JSON.parse(v) === undefined) throw hong;
      }
      const e = JSON.parse(b.data[K.hoc]);
      if (!(e.days && e.cards && e.activeDays && Number.isInteger(e.cursor))) throw hong;
      const soBai = JSON.parse(b.data[K.lichSu] ?? "[]").length;
      return { luc: b.luc, data: b.data, soTu: Object.keys(e.cards).length, soBai };
    } catch (_) {
      throw hong;
    }
  }

  function khoiPhuc(data) {
    const cu = khoaHoc();
    const thay = (bo) => {
      for (const k of Object.keys(khoaHoc())) xoaKhoa(k);
      for (const [k, v] of Object.entries(bo)) localStorage.setItem(k, v);
    };
    try {
      thay(data);
    } catch (_) {
      thay(cu);
      throw new Error("Trình duyệt không đủ chỗ để khôi phục. Tiến độ hiện tại vẫn còn nguyên.");
    }
    nhoBan.clear();
    bao();
  }

  window.TD = {
    K, TU_THEO, CAP, TEN_PART, SO_CAU, NGAY, TONG, CHANG, XP,
    loiLuu, ngayISO, tuISO, cachNgay, taoId, doc, luu,
    khoangOn, theCanHoc, boHomNay, chamThe, themTu, chuoiNgay,
    banDe, maBan, nhomCau, cham, lichSu, phutLam, tungCau, thongKe,
    nhomDoNhanh, nhomLuyen, soCauSai, danhDauNho,
    dangLam, luuBai, huyBai, moBai, nopBai, sangDoc, soatGio,
    uocDiem, mocDiem,
    changCua, laBoss, luat, tenBai, giong, chuaPhu, dayDuoc, baiTap,
    viecNgay, xongNgay, ngayHienTai, chotTuDong, danhDauViec, viecTiep,
    tinhXP, loHong, partYeu,
    taoSaoLuu, docSaoLuu, khoiPhuc
  };
})();
