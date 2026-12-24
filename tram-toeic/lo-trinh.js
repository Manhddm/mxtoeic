// Lộ trình 30 ngày + bài học Feynman. app.js gọi window.moLoTrinh(el) khi mở #plan.
// Dữ liệu nằm trong trường "plan" của toeic-study-v1 để đi cùng tiến độ sẵn có.
(() => {
  const KHOA = "toeic-study-v1";
  const PART = (n) => "part-" + n;
  const de = (chu, phut) => ({ chu, phut, href: "#exams" });
  const chep = { chu: "Nghe chép 2 đoạn, đọc to theo từng câu", phut: 20, href: "#dictation" };
  const cauSai = { chu: "Sổ câu sai: tự giảng vì sao đáp án đúng, vì sao mình chọn sai", phut: 30, href: "#mistakes" };
  const vaLoi = { chu: "Vá hết danh sách lỗ hổng bên dưới", phut: 25 };
  const deNgoai = de("Thi thử một đề CHƯA làm, lấy ở mục “Đề từ các nguồn chính thức”, bấm giờ", 125);
  const yeuNhat = (phut) => ({ chu: "Luyện Part đang thấp nhất trong bảng Tiến độ", phut, href: "#exams" });

  // 30 ngày × 20 từ = đúng 600 từ của kho; 29 chủ điểm ngữ pháp + 7 Part đều xuất hiện một lần.
  const NGAY = [
    ["Đo trước khi tối ưu", [], [de("Làm đề đầy đủ, có thời gian. Đây là điểm xuất phát, sai nhiều cũng không sao", 120)]],
    ["Kiểu dữ liệu của câu", [PART(5), "word-class", "agreement"], [cauSai]],
    ["Scene view", [PART(1), "present-simple", "present-continuous"], [de("Luyện Part 1 (6 câu)", 8), chep]],
    ["Đọc log quá khứ, hẹn giờ tương lai", ["past-simple", "future"], [chep, cauSai]],
    ["Hỏi đúng kiểu, trả đúng kiểu", [PART(2), "articles", "countability"], [de("Luyện Part 2 (25 câu)", 15)]],
    ["Tham chiếu và tọa độ", ["pronouns", "prepositions-time", "prepositions-place"], [chep]],
    ["Boss tuần 1", [], [vaLoi, de("Luyện Part 5 có thời gian, mốc 65% đúng", 25), cauSai]],
    ["Biến còn sống tới hiện tại", [PART(3), "present-perfect", "past-perfect"], [de("Luyện Part 3 (39 câu)", 30)]],
    ["Callback bị động", ["passive", "modals"], [chep, cauSai]],
    ["Hàm làm tham số", [PART(4), "gerund", "infinitive"], [de("Luyện Part 4 (30 câu)", 25)]],
    ["Chọn đúng overload", ["conjunctions", "connectors"], [chep, cauSai]],
    ["Query lọc object", [PART(6), "relative", "reduced"], [de("Luyện Part 6 (16 câu)", 15)]],
    ["Hiệu ứng và chỉ số", ["participles", "comparison", "as-as"], [chep]],
    ["Boss tuần 2", [], [vaLoi, deNgoai]],
    ["Nhánh what-if", [PART(7), "conditionals", "subjunctive"], [cauSai]],
    ["Timeout và danh sách", ["deadlines", "parallel"], [de("Luyện Part 7 có thời gian", 41)]],
    ["Combo phím", ["phrasal"], [chep, cauSai]],
    ["Reading không dừng", [], [de("Luyện Part 5 rồi Part 6, có thời gian", 35), cauSai]],
    ["Nghe liền mạch", [], [de("Luyện Part 3 rồi Part 4, đọc câu hỏi trước", 55), chep]],
    ["Fix bug nặng nhất", [], [yeuNhat(45), vaLoi]],
    ["Boss tuần 3", [], [deNgoai]],
    ["Mổ xẻ đề vừa thi", [], [cauSai, vaLoi, chep]],
    ["Tối ưu hotspot 1", [], [yeuNhat(45), chep]],
    ["Tối ưu hotspot 2", [], [yeuNhat(45), cauSai]],
    ["Listening cả khối", [], [de("Luyện Part 2, 3, 4 liền nhau", 70), chep]],
    ["Reading cả khối", [], [de("Luyện Part 5, 6, 7 liền nhau, có thời gian", 75)]],
    ["Vá lần cuối", [], [vaLoi, cauSai, yeuNhat(30)]],
    ["Trùm cuối: thi như thật", [], [deNgoai]],
    ["Hotfix", [], [cauSai, vaLoi]],
    ["Đóng băng code", [], [{ chu: "Ôn thẻ đến hạn, đọc lại bài giảng của chính mình, ngủ sớm. Không học thứ mới", phut: 40, href: "#learn" }]],
  ];
  const TONG = NGAY.length;
  const THE_GIOI = ["Nền móng", "Lắp cơ chế", "Mở rộng bản đồ", "Tối ưu hóa", "Trước giờ thi"];
  const laBoss = (n) => n % 7 === 0;

  // XP tính lại từ dữ liệu học mỗi lần mở trang, nên không cần lưu và không cày ảo được.
  const XP = { tu: 10, bai: 50, cau: 15, de: 5, level: 500 };
  const HANG = ["Thực tập", "Junior", "Mid", "Senior", "Lead"];
  function tinhXP(e) {
    const tu = Object.values(e.cards).filter((c) => c.interval > 0).length;
    const bai = Object.keys(window.QUY_CHIEU).filter((id) => dayDuoc(e, id)).length;
    const cau = window.TRAM.rules.reduce((t, r) => t + baiTap(e, r.id).dung, 0);
    const de = Object.values(thongKe()).reduce((t, p) => t + p.dung, 0);
    const xp = tu * XP.tu + bai * XP.bai + cau * XP.cau + de * XP.de;
    const lv = Math.floor(xp / XP.level) + 1;
    return { xp, lv, tu, hang: HANG[Math.min(HANG.length - 1, Math.floor((lv - 1) / 4))] };
  }
  window.LO_TRINH_NGAY = NGAY;

  let hop = null, chon = null, buoc = null, daCuon = null, loiLuu = "";
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const json = (khoa, macDinh) => {
    try { return JSON.parse(localStorage.getItem(khoa)) ?? macDinh; } catch { return macDinh; }
  };
  const ngayISO = (d = new Date()) =>
    [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-");

  function doc() {
    let e = json(KHOA, null);
    if (!(e && e.days && e.cards && e.activeDays && Number.isInteger(e.cursor))) e = { cursor: 0, days: {}, cards: {}, activeDays: {} };
    e.plan = { batDau: "", xong: {}, ghi: {}, ...e.plan };
    return e;
  }
  function luu(e, coHoc = true) {
    if (coHoc) e.activeDays[ngayISO()] = true;
    try {
      localStorage.setItem(KHOA, JSON.stringify(e));
      loiLuu = "";
    } catch {
      loiLuu = "Trình duyệt chưa lưu được. Hãy chép bài giảng ra chỗ khác trước khi đóng trang.";
    }
    window.dispatchEvent(new Event("toeic-study-update"));
  }

  const luat = (id) => window.TRAM.rules.find((r) => r.id === id);
  const ten = (id) => window.QUY_CHIEU[id].ten ?? luat(id).title;
  const chuaPhu = (e, id) => window.QUY_CHIEU[id].y.filter((_, i) => !e.plan.ghi[id]?.dat?.[i]);
  const dayDuoc = (e, id) => !!e.plan.ghi[id]?.dat && !chuaPhu(e, id).length;
  const giong = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
  function baiTap(e, id) {
    const cau = luat(id).exercises, tra = (e.grammarWork?.[id] ?? []).slice(0, cau.length);
    const dung = tra.filter((t, i) => giong(t, cau[i][1])).length;
    return { xong: tra.length === cau.length, dung, sai: tra.length - dung, tong: cau.length };
  }

  const baiTapTong = (id) => luat(id).exercises.length;
  function viecNgay(n) {
    const [, bai, them] = NGAY[n - 1];
    return [
      { id: n + ":tu", chu: "Flashcard: 20 từ mới và các thẻ đến hạn", phut: 25, xp: 20 * XP.tu, href: "#learn", tuDong: (e) => Object.keys(e.cards).length >= n * 20 },
      ...bai.flatMap((id) => [
        { id: n + ":" + id, chu: "Học và giảng lại: " + ten(id), phut: 12, xp: XP.bai, href: "#plan?topic=" + id, tuDong: (e) => dayDuoc(e, id) },
        ...(luat(id) ? [{ id: n + ":bt-" + id, chu: "Bài tập: " + ten(id), phut: 4, xp: baiTapTong(id) * XP.cau, href: "#learn?topic=" + id, tuDong: (e) => baiTap(e, id).xong }] : []),
      ]),
      ...them.map((v, i) => ({ id: n + ":v" + i, ...v })),
    ];
  }
  const xongNgay = (e, n) => viecNgay(n).every((v) => e.plan.xong[v.id]);

  // Việc tự động đã đạt thì giữ luôn, để làm lại bài tập không kéo lùi lộ trình.
  function chotTuDong(e) {
    let doi = false;
    for (let n = 1; n <= TONG; n++)
      for (const v of viecNgay(n))
        if (v.tuDong?.(e) && !e.plan.xong[v.id]) doi = e.plan.xong[v.id] = true;
    return doi;
  }

  // Kết quả mới nhất của từng Part, đọc từ lịch sử làm bài.
  function thongKe() {
    const kq = {};
    const ls = [...json("toeic:history:v1", [])].sort((a, b) => (b.finished || 0) - (a.finished || 0));
    for (const lan of ls) {
      const moi = {};
      for (const g of json("toeic:snapshot:" + lan.version, null)?.groups ?? []) {
        if (kq[g.part] || (lan.part && lan.part !== g.part)) continue;
        const p = (moi[g.part] ??= { dung: 0, tong: 0, lam: 0 });
        for (const q of g.questions) {
          p.tong++;
          if (lan.answers[q.id] !== undefined) p.lam++;
          if (lan.answers[q.id] === q.answer) p.dung++;
        }
      }
      for (const n in moi) if (moi[n].lam) kq[n] = moi[n];
    }
    return kq;
  }
  window.LO_TRINH_THU = { viecNgay, thongKe, chotTuDong, doc, tinhXP };

  const dau = (chu, mo) => `<header class="st-heading"><h1>${chu}</h1><p>${mo}</p></header>`;
  const loi = () => (loiLuu ? `<p role="alert" class="st-feedback incorrect">${loiLuu}</p>` : "");

  // Thế giới 30 ngày: mỗi ngày là một cột khối isometric, cao dần tới lá cờ 600.
  const DAT = { rong: 1624, cao: 240, nua: 44, det: 22 };
  const O_DAT = NGAY.map((_, i) => {
    const k = i + 1, trongTuan = i % 7, sau = trongTuan % 2 === 0;
    return { k, sau, x: 66 + i * 44 + Math.floor(i / 7) * 44, y: 196 - k * 2.6 - (sau ? 22 : 0) - (laBoss(k) ? 26 : 0) };
  });
  function veDat(e, n, hienTai) {
    const { rong, cao, nua, det } = DAT;
    const cot = ({ k, x, y: y0 }) => {
      const xong = xongNgay(e, k), y = k === hienTai ? y0 - 8 : y0;
      const lop = xong ? "xong" : k === hienTai ? "nay" : laBoss(k) ? "boss" : "";
      return `<g class="${lop}"><path class="m1" d="M${x - nua} ${y}L${x} ${y + det}V${cao}H${x - nua}Z"/><path class="m2" d="M${x + nua} ${y}L${x} ${y + det}V${cao}H${x + nua}Z"/><path class="m0" d="M${x} ${y - det}L${x + nua} ${y}L${x} ${y + det}L${x - nua} ${y}Z"/>
        ${xong ? `<path class="dau" d="M${x - 9} ${y}l6 6 12-12"/>` : `<text x="${x}" y="${y + 6.5}">${k}</text>`}</g>`;
    };
    const chon = O_DAT[n - 1], dinh = O_DAT[TONG - 1], gy = chon.y - (n === hienTai ? 8 : 0) - 54;
    return `<div class="q-cuon"><div class="q-dat">
      <svg viewBox="0 0 ${rong} ${cao}" aria-hidden="true">
        ${THE_GIOI.map((t, w) => `<text class="ten" x="${O_DAT[w * 7].x - 40}" y="${O_DAT[w * 7].y - 68}">${t}</text>`).join("")}
        ${[...O_DAT].sort((a, b) => b.sau - a.sau).map(cot).join("")}
        <path class="cot-co" d="M${dinh.x} ${dinh.y - 10}v-62"/><path class="co" d="M${dinh.x} ${dinh.y - 74}h48l-9 13 9 13h-48z"/><text class="so-co" x="${dinh.x + 20}" y="${dinh.y - 55.5}">600</text>
        <path class="tro1" d="M${chon.x} ${gy}l-11 17 11 19z"/><path class="tro2" d="M${chon.x} ${gy}l11 17-11 19z"/>
      </svg>
      ${O_DAT.map(({ k, x, y }) => {
        const xong = xongNgay(e, k);
        return `<button id="n-${k}" data-ngay="${k}" aria-pressed="${k === n}" style="left:${((x - 22) / rong) * 100}%;top:${((y - 32) / cao) * 100}%" title="${esc(NGAY[k - 1][0])}" aria-label="Ngày ${k}: ${esc(NGAY[k - 1][0])}${laBoss(k) ? ", màn boss" : ""}${xong ? ", đã xong" : k === hienTai ? ", đang làm" : ""}"></button>`;
      }).join("")}</div></div>`;
  }

  function veKeHoach() {
    const e = doc();
    const { xp, lv, tu, hang } = tinhXP(e);
    const lenLevel = e.plan.lv && lv > e.plan.lv;
    const doi = chotTuDong(e);
    if (doi || !(e.plan.lv >= lv)) {
      e.plan.lv = lv;
      luu(e, false);
    }
    let hienTai = 1;
    while (hienTai < TONG && xongNgay(e, hienTai)) hienTai++;
    const n = chon ?? hienTai, viec = viecNgay(n), i = 2 * ((n - 1) % 10);
    const soXong = NGAY.filter((_, k) => xongNgay(e, k + 1)).length;
    let nhip = "";
    if (e.plan.batDau) {
      const theoLich = Math.floor((new Date(ngayISO()) - new Date(e.plan.batDau)) / 864e5) + 1;
      const tre = Math.min(theoLich, TONG) - hienTai;
      nhip = soXong === TONG ? "Đã phá đảo lộ trình" : tre > 0 ? `Đang chậm ${tre} ngày so với lịch` : "Đang đúng nhịp";
    }
    const chuDe = [...new Set(window.TRAM.words.map((w) => w.topic))].slice(i, i + 2);
    const xongViec = viec.filter((v) => e.plan.xong[v.id]).length;
    const tiep = viec.find((v) => !e.plan.xong[v.id] && v.href);
    const nut = !e.plan.batDau
      ? `<button class="q-chinh" id="lt-batdau" data-lam="batdau">Bắt đầu hành trình 30 ngày</button>`
      : tiep ? `<a class="q-chinh" href="${tiep.href}"><small>Làm tiếp</small>${esc(tiep.chu)}</a>`
      : xongViec === viec.length && n < TONG ? `<button class="q-chinh" id="q-sang" data-ngay="${n + 1}"><small>Xong ngày ${n}</small>Sang ngày ${n + 1}</button>` : "";

    const kq = thongKe(), coKq = Object.keys(kq);
    const tiLe = (p) => Math.round((kq[p].dung / kq[p].tong) * 100);
    const thap = coKq.length ? coKq.reduce((a, b) => (tiLe(b) < tiLe(a) ? b : a)) : null;

    const loHong = Object.keys(window.QUY_CHIEU).flatMap((id) => {
      const r = [];
      if (e.plan.ghi[id]?.dat && chuaPhu(e, id).length)
        r.push(`<li><a href="#plan?topic=${id}">${esc(ten(id))}</a>: bài giảng còn thiếu ${chuaPhu(e, id).length} ý</li>`);
      if (luat(id) && baiTap(e, id).sai)
        r.push(`<li><a href="#learn?topic=${id}">${esc(ten(id))}</a>: sai ${baiTap(e, id).sai}/${baiTap(e, id).tong} câu bài tập</li>`);
      return r;
    });

    const conLai = viec.filter((v) => !e.plan.xong[v.id]);
    const phut = conLai.reduce((t, v) => t + v.phut, 0), gio = Math.floor(phut / 60);
    const lau = [gio ? gio + " giờ" : "", phut % 60 ? (phut % 60) + " phút" : ""].filter(Boolean).join(" ");
    const cu = hop.querySelector(".q-cuon")?.scrollLeft;

    hop.innerHTML = `<div class="q${laBoss(n) ? " q-boss" : ""}">
      <section class="q-dau">
        <div class="q-chu">
          <h1>${NGAY[n - 1][0]}</h1>
          <p>${laBoss(n) ? "Màn boss, ngày" : "Ngày"} ${n}. ${conLai.length ? `Còn ${conLai.length} việc, khoảng ${lau}.` : "Đã xong hết việc."}</p>
          ${nut}
        </div>
        <div class="q-hud">
          <div class="q-lv"><span class="sr-only">Level </span><b>${lv}</b></div>
          <div><p><b>${hang}</b><span>Còn ${XP.level - (xp % XP.level)} XP lên level ${lv + 1}</span></p>
          <div class="q-xp" role="progressbar" aria-label="XP tới level ${lv + 1}" aria-valuemin="0" aria-valuemax="${XP.level}" aria-valuenow="${xp % XP.level}"><i style="width:${((xp % XP.level) / XP.level) * 100}%"></i></div></div>
        </div>
        ${veDat(e, n, hienTai)}
      </section>
      <div class="st-view q-than">
        ${loi()}
        ${lenLevel ? `<p role="status" class="q-len">Lên level ${lv}! Hạng ${hang}.</p>` : ""}
        <section>
          <h2>Việc của ngày ${n}</h2>
          <ul class="q-viec">${viec.map((v) => {
            const xong = e.plan.xong[v.id];
            const chu = `<span>${esc(v.chu)}<small>${v.phut} phút${v.xp ? ` <b>+${v.xp} XP</b>` : ""}</small></span>`;
            return `<li class="${xong ? "xong" : v === tiep ? "tiep" : ""}"><label class="q-tich"><input type="checkbox" id="v-${v.id}" data-viec="${v.id}" aria-label="Đã xong: ${esc(v.chu)}" ${xong ? "checked" : ""} ${v.tuDong?.(e) ? "disabled" : ""}></label>
              ${v.href ? `<a href="${v.href}">${chu}<svg viewBox="0 0 10 16" aria-hidden="true"><path d="m2 2 6 6-6 6"/></svg></a>` : `<label for="v-${v.id}">${chu}</label>`}</li>`;
          }).join("")}</ul>
          <h2>Hình dung khi học từ hôm nay</h2>
          ${chuDe.map((c) => `<p class="q-canh"><b>${esc(c)}</b> ${esc(window.NEO_CHU_DE[c][0])}</p>`).join("")}
        </section>
        <section>
          <h2>Tiến độ</h2>
          <dl class="q-so"><div><dt>Chuỗi ngày học</dt><dd>${window.TRAM.tienDo().streak}</dd></div><div><dt>Từ đang nhớ</dt><dd>${tu}<small>/${window.TRAM.words.length}</small></dd></div><div><dt>Ngày đã xong</dt><dd>${soXong}<small>/${TONG}</small></dd></div></dl>
          ${nhip ? `<p class="q-nhip${nhip.startsWith("Đang chậm") ? " cham" : ""}">${nhip}.</p>` : ""}
          <h2>Đúng bao nhiêu ở từng Part</h2>
          ${thap ? `<ul class="lt-part">${coKq.map((p) => `<li><span>Part ${p}</span><i><b class="${tiLe(p) < 65 ? "" : "dat"}" style="width:${tiLe(p)}%"></b></i><span>${kq[p].dung}/${kq[p].tong}</span></li>`).join("")}</ul>
            <p class="st-small">Vạch trắng là 65% đúng, mốc tham khảo cho 600 điểm. Lấy lần làm gần nhất của từng Part.</p>
            <p><a href="#plan?topic=part-${thap}">Xem lại chiến thuật Part ${thap}</a>, Part đang thấp nhất.</p>`
          : `<p class="st-small">Chưa có dữ liệu. Làm đề ở Ngày 1 để biết nên tối ưu Part nào trước.</p>`}
          <h2>Lỗ hổng cần vá</h2>
          ${loHong.length ? `<ul class="lt-lo">${loHong.join("")}</ul>` : `<p class="st-small">Chưa ghi nhận lỗ hổng nào. Danh sách tự cập nhật khi bạn giảng lại bài và làm bài tập.</p>`}
          <p class="st-small">XP đo những gì bạn đang nắm được: từ đang nhớ, bài giảng lại đủ ý, câu làm đúng. Quên từ thì XP giảm.</p>
        </section>
      </div></div>`;

    // Đưa ngày đang chọn vào giữa; tích việc thì giữ nguyên chỗ đang cuộn.
    const cuon = hop.querySelector(".q-cuon"), nutNgay = document.getElementById("n-" + n);
    const giua = nutNgay.offsetLeft + nutNgay.offsetWidth / 2 - cuon.clientWidth / 2;
    if (cu === undefined) cuon.scrollLeft = giua;
    else {
      cuon.scrollLeft = cu;
      if (n !== daCuon) cuon.scrollTo({ left: giua, behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" });
    }
    daCuon = n;
  }

  function veBai(id) {
    const q = window.QUY_CHIEU[id], r = luat(id), e = doc(), ghi = e.plan.ghi[id] ?? {};
    buoc ??= ghi.dat ? "soi" : ghi.text ? "viet" : "doc";
    const thieu = chuaPhu(e, id).length;
    const goc = `<section class="st-panel"><h2>1. Thứ bạn đã biết</h2>
      <p class="lt-biet">${esc(q.biet)}</p>
      ${r ? `<div class="st-rule-summary"><strong>${esc(r.pattern)}</strong><p>${esc(r.note)}</p></div>` : ""}
      <table class="lt-bang"><thead><tr><th scope="col">Trong game</th><th scope="col">Trong tiếng Anh</th></tr></thead>
        <tbody>${q.map.map(([a, b]) => `<tr><td>${esc(a)}</td><td>${esc(b)}</td></tr>`).join("")}</tbody></table>
      <pre class="lt-code" tabindex="0"><code>${esc(q.code)}</code></pre>
      <div class="st-feedback incorrect"><strong>Chỗ ví dụ này không còn đúng</strong><br>${esc(q.gay)}</div></section>`;
    const than = {
      doc: () => goc + `<p class="lt-nut"><button class="st-primary" id="lt-viet" data-buoc="viet">Đã hiểu, che bài và tự giảng lại</button></p>`,
      viet: () => `<section class="st-panel"><h2>2. Giảng lại cho người mới</h2>
        <p>${esc(q.hoi)}</p>
        <p class="st-small">Phần giải thích đã được che. Viết như nói với một bạn dev mới, không dùng thuật ngữ. Kết thúc bằng một câu tiếng Anh về game của bạn.</p>
        <label class="sr-only" for="lt-chu">Bài giảng của bạn</label>
        <textarea id="lt-chu" class="lt-chu" rows="8" placeholder="Hình dung bạn đang chạy…">${esc(ghi.text ?? "")}</textarea>
        <p class="lt-nut"><button class="st-primary" id="lt-soi" data-buoc="soi" ${(ghi.text ?? "").trim().length < 30 ? "disabled" : ""}>Soi lỗ hổng</button>
          <button class="st-outline" id="lt-doc" data-buoc="doc">Bí rồi, xem lại bài</button></p></section>`,
      soi: () => `<section class="st-panel"><h2>3. Soi lỗ hổng</h2>
        <blockquote class="lt-trich">${esc(ghi.text ?? "")}</blockquote>
        <p>Chỉ tích ý mà bài giảng của bạn <b>đã nói ra</b>, không tích ý bạn vừa nhớ lại.</p>
        <ul class="lt-viec">${q.y.map((y, i) => `<li><input type="checkbox" id="y-${i}" data-y="${i}" ${ghi.dat?.[i] ? "checked" : ""}><label for="y-${i}">${esc(y)}</label></li>`).join("")}</ul>
        <p role="status" class="st-feedback ${thieu ? "incorrect" : "correct"}">${thieu ? `Còn ${thieu} lỗ hổng. Đọc lại đúng ý đó ở phần dưới rồi giảng lại.` : "Bạn dạy được phần này rồi. Kiểm chứng bằng bài tập."}</p>
        <p class="lt-nut">${thieu ? "" : `<a class="st-primary" href="${r ? "#learn?topic=" + id : "#exams"}">4. ${r ? "Làm bài tập" : "Luyện đề"}</a>`}
          <button class="st-outline" id="lt-viet" data-buoc="viet">Giảng lại</button></p></section>` + goc,
    };
    hop.innerHTML = `<div class="st-view"><p><a href="#plan">← Về nhiệm vụ</a></p>${dau(esc(ten(id)), "Hiểu bằng thứ đã biết, che bài, giảng lại, vá lỗ hổng.")}${loi()}<div class="lt-bai">${than[buoc]()}</div></div>`;
  }

  const topic = () => new URLSearchParams(location.hash.split("?")[1]).get("topic");
  function ve() {
    const giu = document.activeElement?.id;
    const id = topic();
    Object.hasOwn(window.QUY_CHIEU, id ?? "") ? veBai(id) : veKeHoach();
    if (giu && hop.contains(document.getElementById(giu))) document.getElementById(giu).focus();
  }

  function bam(ev) {
    const d = ev.target.closest("[data-lam],[data-ngay],[data-buoc]")?.dataset;
    if (!d) return;
    const e = doc();
    if (d.lam) { e.plan.batDau = ngayISO(); luu(e, false); }
    if (d.ngay) chon = +d.ngay;
    if (d.buoc) {
      buoc = d.buoc;
      if (buoc === "soi") { e.plan.ghi[topic()].dat = []; luu(e); }
      ve();
      window.scrollTo(0, 0);
      const dich = hop.querySelector("textarea") ?? hop.querySelector("h2");
      if (dich.tagName === "H2") dich.tabIndex = -1;
      dich.focus();
      return;
    }
    ve();
  }
  function doi(ev) {
    const { viec, y } = ev.target.dataset, e = doc();
    if (viec) {
      if (ev.target.checked) e.plan.xong[viec] = true;
      else delete e.plan.xong[viec];
      // Giữ nguyên ngày đang xem khi vừa tích xong việc cuối.
      chon ??= +viec.split(":")[0];
    } else if (y) {
      (e.plan.ghi[topic()].dat ??= [])[y] = ev.target.checked;
    } else return;
    luu(e);
    ve();
  }
  function go(ev) {
    if (ev.target.id !== "lt-chu") return;
    const e = doc(), id = topic();
    e.plan.ghi[id] = { ...e.plan.ghi[id], text: ev.target.value };
    luu(e, false);
    document.getElementById("lt-soi").disabled = ev.target.value.trim().length < 30;
  }

  window.moLoTrinh = (el) => {
    hop = el;
    if (!el) return;
    chon = buoc = null;
    el.addEventListener("click", bam);
    el.addEventListener("change", doi);
    el.addEventListener("input", go);
    ve();
  };
})();
