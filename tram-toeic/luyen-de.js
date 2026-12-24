// Các màn: Luyện đề, Làm bài, Kết quả, Sổ câu sai, Nghe chép.
(() => {
  const { h, useKho, di, ngayVN, Hinh, Dai, Thanh, TiepTheo } = GD, { useState, useEffect, useRef, useReducer } = React;
  const CHU = "ABCD", DE = KHO.de[0];
  const gio = (ms) => { const s = Math.max(0, Math.ceil(ms / 1e3)); return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0"); };
  const demCau = (id) => DE.groups.filter((g) => id.includes(g.id)).reduce((t, g) => t + g.questions.length, 0);

  /* ---------- Luyện đề ---------- */

  const batDau = (chon) => { TD.moBai(chon); di("#lam-bai"); };

  function LuyenDe({ part, bai }) {
    useKho();
    const dang = TD.dangLam(), kq = TD.thongKe(), sai = TD.soCauSai().filter((c) => !c.xong).length;
    const [mo, setMo] = useState(part === "yeu" ? TD.partYeu() ?? 5 : +part || 0), toi = useRef(null);
    useEffect(() => { toi.current?.scrollIntoView({ block: "center" }); }, []); // ngoặc nhọn là cố ý: Chrome mới trả về Promise, React tưởng là hàm dọn dẹp
    const khoa = !!dang;
    const The = ({ ma, ten, mota, nut, ...p }) => h("article", { className: "the-de" + (bai === ma ? " chon" : ""), ref: bai === ma ? toi : undefined }, h("div", null, h("h3", null, ten), h("p", null, mota)), h("button", { className: "nut nho", disabled: khoa, onClick: () => batDau(p) }, nut));
    return h("div", { className: "trang" }, h("h1", null, "Luyện đề"),
      dang && h("section", { className: "tam troi" }, h("div", null, h("h2", null, "Bạn đang làm dở: " + dang.title), h("p", null, `${Object.keys(dang.answers).length} câu đã chọn. `, dang.deadline ? "Đồng hồ vẫn chạy." : "Nộp bài này rồi mới mở được bài khác.")), h("a", { className: "nut", href: "#lam-bai" }, "Làm tiếp")),
      h("h2", null, "Luyện từng Part"),
      h("ul", { className: "part-ds" }, TD.SO_CAU.map((n, p) => {
        if (!p) return null;
        const c = kq[p], tl = c && c.dung / c.tong, nhom = mo === p ? TD.nhomLuyen(DE, p) : null;
        return h("li", { key: p, className: mo === p ? "mo" : "", ref: mo === p && part ? toi : undefined },
          h("button", { className: "part-hang", "aria-expanded": mo === p, onClick: () => setMo(mo === p ? 0 : p) },
            h("b", null, "Part " + p), h("span", null, TD.TEN_PART[p], h("small", null, c ? `Đúng ${c.dung}/${c.tong} câu đã gặp` : "Chưa làm câu nào")), c && h(Dai, { co: c.dung, tong: c.tong, nhan: "Tỉ lệ đúng Part " + p, lop: tl < 0.65 ? "thap" : "cao" }), h(Hinh, { ten: "phai", co: 18 })),
          nhom && h("div", { className: "part-mo" },
            h("button", { className: "nut", disabled: khoa, onClick: () => batDau({ part: p, nhom, mode: "free", tenBai: "Luyện nhanh Part " + p }) }, h("small", null, "Chữa ngay sau mỗi câu"), `Luyện ${demCau(nhom)} câu`),
            h("button", { className: "nut phu", disabled: khoa, onClick: () => batDau({ part: p, mode: "timed", tenBai: "Cả Part " + p }) }, h("small", null, `Bấm giờ ${Math.ceil(n * (p <= 4 ? 0.45 : 0.75))} phút`), `Cả Part, ${n} câu`),
            h("a", { href: "#bai?topic=part-" + p }, "Xem chiến thuật Part " + p)));
      })),
      h("h2", null, "Thi thử"),
      h("div", { className: "the-ds" },
        h(The, { ma: "nhanh", ten: "Đo nhanh", mota: "40 câu rải đều bảy Part, 25 phút. Biết ngay Part nào đang yếu.", nut: "Bắt đầu đo", nhom: TD.nhomDoNhanh(DE), mode: "timed", tenBai: "Đo nhanh" }),
        h(The, { ma: "du", ten: "Đề đủ 200 câu", mota: "45 phút nghe và 75 phút đọc, đúng nhịp thi thật. Đoạn nghe chỉ phát một lần.", nut: "Bắt đầu thi", mode: "timed", tenBai: "Đề đủ 200 câu" })),
      h("h2", null, "Bồi thêm"),
      h("ul", { className: "hang-ds" },
        h("li", null, h("a", { href: "#mistakes" }, h("span", null, "Sổ câu sai", h("small", null, sai ? sai + " câu cần ôn" : "Chưa có câu nào cần ôn")), h(Hinh, { ten: "phai", co: 18 }))),
        h("li", null, h("a", { href: "#dictation" }, h("span", null, "Nghe chép", h("small", null, "Nghe từng câu, gõ lại, đối chiếu từng từ")), h(Hinh, { ten: "phai", co: 18 })))),
      h("h2", { ref: bai === "ngoai" ? toi : undefined }, "Đề từ nguồn chính thức"), h("p", { className: "nhe" }, "Web chỉ có một đề đầy đủ. Các lần thi thử sau nên lấy đề mới ở đây, làm xong ghi điểm vào trang ", h("a", { href: "#tien-do" }, "Tiến độ"), "."),
      h("ul", { className: "hang-ds" }, KHO.nguon.map((n) => h("li", { key: n.title }, h("a", { href: n.url, target: "_blank", rel: "noopener noreferrer" }, h("span", null, n.title, h("small", null, `${n.source}, ${n.type.toLowerCase()}. ${n.info}`)), h(Hinh, { ten: "phai", co: 18 }))))));
  }

  /* ---------- Hiển thị câu hỏi ---------- */

  // Chỗ trống [131] trong đoạn văn Part 6 được làm nổi để dễ đối chiếu với câu hỏi.
  const DoanVan = ({ chu }) => h("div", { className: "doan-van", lang: "en" }, chu.split(/(\[\d+\])/).map((x, i) => (i % 2 ? h("mark", { key: i }, x.slice(1, -1)) : x)));
  const Nghe = ({ nhom }) => nhom.audio && h("audio", { key: nhom.id, src: nhom.audio, controls: true, preload: "none", "aria-label": "Đoạn nghe tiếng Anh" });
  const LoiThoai = ({ nhom }) => nhom.transcript && h("details", { className: "xem-lai" }, h("summary", null, "Lời thoại"), h(DoanVan, { chu: nhom.transcript }));

  // cham: đã chấm thì hiện đúng sai và lời giải. giau: Part 1, 2 chỉ nghe, không cho đọc phương án.
  function CauHoi({ q, so, tra, chon, cham, giau }) {
    return h("fieldset", { className: "cau" + (giau ? " gon" : ""), id: "c-" + q.id, disabled: cham },
      h("legend", null, h("small", null, "Câu " + so), h("span", { lang: giau ? "vi" : "en" }, giau ? (q.choices.length === 3 ? "Chọn lời đáp phù hợp" : "Chọn câu tả đúng bức ảnh") : q.prompt)),
      h("div", { className: "lua-ds" }, q.choices.map((c, i) => {
        const tt = cham ? (i === q.answer ? "dung" : i === tra ? "sai" : "") : i === tra ? "chon" : "";
        return h("label", { key: i, className: "lua " + tt }, h("input", { type: "radio", name: q.id, checked: i === tra, onChange: () => chon(i) }), h("b", null, CHU[i]), !giau && h("span", { lang: "en" }, c), tt === "dung" && cham && h("em", null, i === tra ? "Bạn chọn đúng" : "Đáp án"), tt === "sai" && h("em", null, "Bạn chọn"));
      })),
      cham && h("p", { className: "giai" }, q.explanation));
  }

  /* ---------- Làm bài ---------- */

  // Phần nghe khi thi: phát một lần, nghỉ để chọn đáp án rồi tự sang đoạn sau. Vị trí giữ trong sessionStorage để tải lại trang không nghe lại từ đầu.
  function NgheThi({ bai, nhom, sang }) {
    const khoa = "toeic:audio:" + bai.id + ":" + nhom.id, a = useRef(null), xong = useRef(false), goi = useRef(sang);
    goi.current = sang;
    const [cu] = useState(() => { try { return JSON.parse(sessionStorage.getItem(khoa)) ?? {}; } catch { return {}; } });
    const [cho, setCho] = useState(cu.waitUntil || 0), [luc, setLuc] = useState(Date.now), [tt, setTt] = useState("tai"), [giay, setGiay] = useState(0);
    const nho = (v) => { try { sessionStorage.setItem(khoa, JSON.stringify(v)); } catch { /* mất vị trí nghe khi tải lại trang, không mất bài */ } };
    useEffect(() => {
      if (!cho) return;
      const ktra = () => { setLuc(Date.now()); if (Date.now() >= cho && !xong.current) xong.current = true, goi.current(); };
      ktra();
      const t = setInterval(ktra, 250);
      return () => clearInterval(t);
    }, [cho]);
    const phat = () => a.current?.play().catch((er) => er.name === "AbortError" || setTt("chan"));
    const het = () => { const c = Date.now() + Math.max(5500, 6e3 * nhom.questions.length); nho({ waitUntil: c }); setCho(c); };
    const chu = cho ? `Chọn đáp án, tự chuyển sau ${Math.max(0, Math.ceil((cho - luc) / 1e3))} giây` : { phat: "Đang phát, " + gio(giay * 1e3), chan: "Chạm để bắt đầu nghe", hong: "Chưa tải được đoạn nghe", tai: "Đang tải đoạn nghe" }[tt];
    return h("div", { className: "nghe-thi" }, h(Hinh, { ten: "loa" }), h("span", { role: tt === "hong" ? "alert" : undefined }, chu),
      h("audio", { ref: a, src: nhom.audio, preload: "auto", onLoadedMetadata: () => { if (cho) return; if (cu.position) a.current.currentTime = Math.min(cu.position, a.current.duration - 0.1); phat(); }, onPlaying: () => setTt("phat"),
        onTimeUpdate: (ev) => { const t = ev.currentTarget.currentTime; setGiay(t); if (!ev.currentTarget.ended && !cho) nho({ position: Math.floor(t) }); }, onEnded: het, onError: () => setTt("hong") }),
      !cho && tt === "chan" && h("button", { className: "nut nho", onClick: phat }, "Phát"),
      !cho && tt === "hong" && h(React.Fragment, null, h("button", { className: "nut nho", onClick: () => { setTt("tai"); a.current.load(); } }, "Thử lại"), h("button", { className: "nut nho phu", onClick: sang }, "Bỏ qua")));
  }

  function LamBai() {
    useKho();
    const [, nhip] = useReducer((x) => x + 1, 0), hop = useRef(null), dau = useRef(null), b = TD.dangLam(), conBai = !!b, buocQua = useRef(false);
    const xem = (bai) => { buocQua.current = true; di("#ket-qua?id=" + bai.id); };
    const soat = () => { const xong = TD.soatGio(); if (xong) xem(xong); return !!xong; };
    useEffect(() => {
      if (!conBai) { if (!buocQua.current) location.replace("#exams"); return; }
      const t = () => { soat() || nhip(); };
      t();
      const g = setInterval(t, 1e3);
      document.addEventListener("visibilitychange", t);
      return () => { clearInterval(g), document.removeEventListener("visibilitychange", t); };
    }, [conBai]);
    if (!b) return null;
    const ds = TD.nhomCau(b), cho = ds[b.cursor];
    if (!cho) return h("div", { className: "trang hep" }, h("h1", null, "Không mở được bài này"), h("p", null, "Máy này không có nội dung đề của bài đang làm."), h("button", { className: "nut", onClick: () => { TD.nopBai(b); location.replace("#exams"); } }, "Đóng bài và quay lại"));

    // Mỗi thao tác đọc lại bài đang làm, để hai tab mở cùng lúc không xóa đáp án của nhau.
    const sua = (f) => { if (soat()) return; const m = TD.dangLam(); if (m?.id === b.id) TD.luuBai(f(m)); };
    const { nhom } = cho, nghe = b.stage === "listening", tuDo = b.mode === "free", daXem = !!b.xem?.[nhom.id], cuoi = b.cursor === ds.length - 1;
    const sanDau = b.stage === "reading" ? Math.max(0, ds.findIndex((n) => n.nhom.part >= 5)) : 0;
    const tong = ds.reduce((t, n) => t + n.nhom.questions.length, 0), lam = ds.reduce((t, n) => t + n.nhom.questions.filter((q) => b.answers[q.id] !== undefined).length, 0);
    const duNhom = nhom.questions.every((q) => b.answers[q.id] !== undefined), coNhom = nhom.questions.some((q) => b.answers[q.id] !== undefined);
    const toi = (i) => { sua((m) => ({ ...m, cursor: i })); requestAnimationFrame(() => { scrollTo(0, 0); dau.current?.focus({ preventScroll: true }); }); };
    const nop = () => { hop.current?.close(); if (!soat()) xem(TD.nopBai(TD.dangLam() ?? b)); };
    const sangDoan = () => {
      if (soat()) return;
      const m = TD.dangLam(), sau = ds[m.cursor + 1];
      if (m.stage !== "listening") return;
      if (sau && sau.nhom.part <= 4) TD.luuBai({ ...m, cursor: m.cursor + 1 }), scrollTo(0, 0);
      else TD.luuBai({ ...m, audioComplete: true });
    };
    const sangDoc = () => { const m = TD.sangDoc(TD.dangLam(), Date.now()); m.finished ? xem(m) : scrollTo(0, 0); };
    const coDoc = ds.some((n) => n.nhom.part >= 5), so = nhom.questions.length > 1 ? `${cho.tt}–${cho.tt + nhom.questions.length - 1}` : cho.tt;

    let nut;
    if (nghe) nut = b.audioComplete ? h("button", { className: "nut", onClick: () => (coDoc ? sangDoc() : hop.current.showModal()) }, coDoc ? "Sang phần đọc" : "Nộp bài") : null;
    else if (tuDo) nut = [
      h("button", { key: 1, className: "nut phu", disabled: b.cursor === 0, onClick: () => toi(b.cursor - 1) }, "Trước"),
      daXem || !coNhom ? h("button", { key: 3, className: "nut" + (daXem ? "" : " phu"), onClick: () => (cuoi ? nop() : toi(b.cursor + 1)) }, cuoi ? "Xem kết quả" : daXem ? "Câu tiếp" : "Bỏ qua")
        : h("button", { key: 2, className: "nut", disabled: !duNhom, onClick: () => sua((m) => ({ ...m, xem: { ...m.xem, [nhom.id]: true } })) }, duNhom ? "Kiểm tra" : "Chọn đủ các câu"),
    ];
    else nut = [
      h("button", { key: 1, className: "nut phu", disabled: b.cursor <= sanDau, onClick: () => toi(b.cursor - 1) }, "Trước"),
      h("button", { key: 2, className: "nut phu", "aria-pressed": !!b.flag?.[nhom.id], onClick: () => sua((m) => ({ ...m, flag: { ...m.flag, [nhom.id]: !m.flag?.[nhom.id] } })) }, h(Hinh, { ten: "co", co: 20 }), h("span", { className: "an" }, "Đánh dấu để xem lại")),
      h("button", { key: 3, className: "nut", onClick: () => (cuoi ? hop.current.showModal() : toi(b.cursor + 1)) }, cuoi ? "Nộp bài" : "Câu tiếp"),
    ];
    const coDanhDau = ds.filter((n) => b.flag?.[n.nhom.id]).length;
    return h("div", { className: "tap-trung lam-bai" },
      h(Thanh, { ra: "#exams", xong: lam, tong, nhan: "Câu đã trả lời" },
        h("button", { className: "dem", onClick: () => hop.current.showModal(), "aria-label": `Câu ${so} trên ${tong}, mở danh sách câu` }, `${so}/${tong}`),
        h("time", { className: b.deadline && b.deadline - Date.now() < 6e4 ? "gap" : "" }, gio(b.deadline ? b.deadline - Date.now() : Date.now() - b.started))),
      h("div", { className: "trang " + (nhom.content || nhom.image ? "hai-cot de-doc" : "hep"), key: nhom.id },
        h("h1", { className: "an", tabIndex: -1, ref: dau }, `${b.title}, Part ${nhom.part}, câu ${so}`),
        (nhom.content || nhom.image) && h("div", null, nhom.image && h("img", { src: nhom.image, alt: "Ảnh của câu hỏi Part 1" }), nhom.content && h(DoanVan, { chu: nhom.content })),
        h("div", null,
          nghe && (b.audioComplete ? h("p", { className: "bao" }, h("b", null, "Đã hết phần nghe."), " Bạn có thể xem lại nhóm câu cuối.") : h(NgheThi, { key: b.id + nhom.id, bai: b, nhom, sang: sangDoan })),
          !nghe && h(Nghe, { nhom }),
          nhom.questions.map((q, i) => h(CauHoi, { key: q.id, q, so: cho.tt + i, tra: b.answers[q.id], cham: daXem, giau: nhom.part <= 2 && !daXem, chon: (v) => sua((m) => ({ ...m, answers: { ...m.answers, [q.id]: v } })) })),
          daXem && h(LoiThoai, { nhom }))),
      nut && h("div", { className: "duoi day" }, nut),
      h("dialog", { ref: hop, className: "hop", "aria-labelledby": "ds-cau", onClick: (ev) => ev.target === ev.currentTarget && hop.current.close() },
        h("div", null, h("h2", { id: "ds-cau" }, b.title), h("p", null, `Đã chọn ${lam}/${tong} câu${coDanhDau ? `, đánh dấu ${coDanhDau} chỗ` : ""}.`, nghe && !b.audioComplete && " Phần nghe chạy theo thứ tự nên chưa nhảy câu được."),
          [...new Set(ds.map((n) => n.nhom.part))].map((p) => h("div", { key: p }, h("h3", null, "Part " + p), h("div", { className: "o-cau" }, ds.filter((n) => n.nhom.part === p).flatMap((n) => n.nhom.questions.map((q, i) =>
            h("button", { key: q.id, disabled: nghe || n.i < sanDau, className: [b.answers[q.id] !== undefined && "co", b.flag?.[n.nhom.id] && "danh", n.i === b.cursor && "day"].filter(Boolean).join(" "), "aria-label": `Câu ${n.tt + i}${b.flag?.[n.nhom.id] ? ", đã đánh dấu" : ""}${b.answers[q.id] === undefined ? ", chưa chọn" : ""}`, onClick: () => { hop.current.close(); toi(n.i); } }, n.tt + i)))))),
          h("div", { className: "hai-nut dinh" }, h("button", { className: "nut phu", autoFocus: true, onClick: () => hop.current.close() }, "Làm tiếp"), h("button", { className: "nut", onClick: nop }, lam < tong ? `Nộp, bỏ ${tong - lam} câu` : "Nộp bài")))));
  }

  /* ---------- Kết quả ---------- */

  function KetQua({ id, cau }) {
    const b = TD.lichSu().find((x) => x.id === id), c = b && TD.cham(b);
    const [loc, setLoc] = useState(() => (cau || !c || (!c.sai && !c.trong) ? "het" : c.sai ? "sai" : "trong"));
    useEffect(() => { if (cau) document.getElementById("c-" + cau)?.scrollIntoView({ block: "center" }); }, []);
    if (!b) return h("div", { className: "trang hep" }, h("h1", null, "Không tìm thấy bài làm"), h("p", null, "Bài này không có trong lịch sử trên máy. ", h("a", { href: "#exams" }, "Về Luyện đề")));
    const ds = TD.nhomCau(b), diem = !b.part && b.mode === "timed" ? TD.uocDiem(c.part) : null, parts = Object.entries(c.part);
    const loai = (q) => (b.answers[q.id] === undefined ? "trong" : b.answers[q.id] === q.answer ? "dung" : "sai");
    const NUT = [["sai", "Sai", c.sai], ["trong", "Trống", c.trong], ["dung", "Đúng", c.dung], ["het", "Tất cả", c.tong]].filter((x) => x[2]);
    return h("div", null,
      h("section", { className: "troi dau-ket" }, h("div", { className: "loi" },
        h("a", { className: "ve", href: "#exams" }, h(Hinh, { ten: "trai", co: 18 }), "Luyện đề"),
        h("p", null, b.title, ", ", ngayVN(b.finished)), h("h1", { className: "so-to" }, c.dung, h("small", null, "/" + c.tong + " câu đúng")),
        diem && h("p", null, `Tương đương khoảng ${diem.thap}–${diem.cao} điểm, chỉ là ước lượng.`), h("p", null, `Làm trong ${gio(b.finished - b.started)}.`))),
      h("div", { className: "trang hep" },
        h(TiepTheo, { man: "#exams" }),
        parts.length > 1 && h("ul", { className: "part-tl" }, parts.map(([p, x]) => h("li", { key: p }, h("b", null, "Part " + p), h(Dai, { co: x.dung, tong: x.tong, nhan: "Part " + p, lop: x.dung / x.tong < 0.65 ? "thap" : "cao" }), h("span", null, `${x.dung}/${x.tong}`)))),
        ds.length ? h("div", { className: "doan", role: "group", "aria-label": "Lọc câu" }, NUT.map(([k, t, n]) => h("button", { key: k, "aria-pressed": loc === k, onClick: () => setLoc(k) }, `${t} ${n}`))) : h("p", null, "Máy này không còn nội dung của bản đề đã làm."),
        ds.map(({ nhom, tt }) => {
          const qs = nhom.questions.map((q, i) => [q, tt + i]).filter(([q]) => loc === "het" || loai(q) === loc);
          return qs.length > 0 && h("section", { key: nhom.id, className: "nhom" }, h("h2", null, `Part ${nhom.part}: ${TD.TEN_PART[nhom.part]}`), nhom.image && h("img", { src: nhom.image, alt: "Ảnh của câu hỏi Part 1", loading: "lazy" }), nhom.content && h(DoanVan, { chu: nhom.content }), h(Nghe, { nhom }), qs.map(([q, so]) => h(CauHoi, { key: q.id, q, so, tra: b.answers[q.id], cham: true })), h(LoiThoai, { nhom }));
        })));
  }

  /* ---------- Sổ câu sai ---------- */

  // Chủ điểm trong đề → bài giảng tương ứng; không khớp thì dẫn về chiến thuật của Part.
  const BAI_CUA = { "Giới từ": "prepositions-time", "Đại từ sở hữu": "pronouns", "Đại từ phản thân": "pronouns", "Đại từ chỉ định": "pronouns", "Từ loại": "word-class", "Câu điều kiện": "conditionals", "Đảo ngữ": "conditionals", "Hiện tại hoàn thành": "present-perfect", "Quá khứ hoàn thành": "past-perfect", "Mệnh đề quan hệ": "relative", "So sánh": "comparison", "Động từ nguyên mẫu": "infinitive", "Liên từ": "conjunctions", "Danh động từ": "gerund", "Hòa hợp chủ ngữ và động từ": "agreement", "Cụm từ cố định": "phrasal", "Thức giả định": "subjunctive", "Câu bị động": "passive" };

  function CauSai() {
    useKho();
    const [cu, setCu] = useState(false), het = TD.soCauSai(), con = het.filter((c) => !c.xong), xem = cu ? het : con, theo = new Map();
    for (const c of xem) theo.set(c.q.topic, [...(theo.get(c.q.topic) ?? []), c]);
    const lamLai = () => {
      const nhom = [], hienCo = new Set(DE.groups.map((g) => g.id));
      for (const c of con) if (hienCo.has(c.nhom.id) && !nhom.includes(c.nhom.id) && demCau([...nhom, c.nhom.id]) <= 15) nhom.push(c.nhom.id);
      batDau({ nhom, mode: "free", tenBai: "Làm lại câu sai" });
    };
    return h("div", { className: "trang hep" }, h("a", { className: "ve", href: "#exams" }, h(Hinh, { ten: "trai", co: 18 }), "Luyện đề"), h("h1", null, "Sổ câu sai"),
      !het.length ? h(React.Fragment, null, h("p", null, "Chưa có câu nào. Khi nộp bài, câu trả lời sai tự gom vào đây."), h("a", { className: "nut", href: "#exams" }, "Đi luyện đề"))
        : h(React.Fragment, null,
          h("p", null, con.length ? `${con.length} câu cần ôn. Che đáp án, tự giảng vì sao đáp án kia đúng rồi mới đọc lời giải.` : "Bạn đã sửa hết các câu từng sai."),
          con.length > 0 && h("button", { className: "nut", disabled: !!TD.dangLam(), onClick: lamLai }, h("small", null, "Đúng thì câu tự rời sổ"), "Làm lại câu sai"), TD.dangLam() && h("p", { className: "nhe" }, "Bạn còn ", h("a", { href: "#lam-bai" }, "một bài làm dở"), ", nộp xong mới mở được bài mới."),
          h("label", { className: "gat" }, h("input", { type: "checkbox", checked: cu, onChange: (ev) => setCu(ev.target.checked) }), "Hiện cả câu đã sửa"),
          [...theo].map(([t, ds]) => h("section", { key: t }, h("div", { className: "dau-muc" }, h("h2", null, t), h("a", { href: "#bai?topic=" + (BAI_CUA[t] ?? "part-" + ds[0].nhom.part) }, "Xem bài giảng")),
            ds.map((c) => h("details", { key: c.khoa, className: "cau-sai" }, h("summary", null, h("div", null, h("span", { lang: "en" }, c.q.prompt.replace(/_{2,}/, "____")), h("small", null, `Part ${c.nhom.part}, câu ${c.so}`, c.lan > 1 && `, sai ${c.lan} lần`, c.xong && ", đã sửa"))),
              h("p", null, "Bạn chọn: ", h("span", { lang: "en", className: "chu-sai" }, c.q.choices[c.bai.answers[c.q.id]])), h("p", null, "Đáp án: ", h("b", { lang: "en", className: "chu-dung" }, c.q.choices[c.q.answer])), h("p", null, c.q.explanation),
              h("div", { className: "hai-nut" }, h("a", { className: "nut phu nho", href: `#ket-qua?id=${c.bai.id}&cau=${c.q.id}` }, "Xem trong đề"), h("button", { className: "nut phu nho", onClick: () => TD.danhDauNho(c.khoa, !c.xong) }, c.xong ? "Đưa lại vào sổ" : "Đã hiểu"))))))),
      h("div", { className: "cuoi" }, h(TiepTheo, { man: "#mistakes" })));
  }

  /* ---------- Nghe chép ---------- */

  const tachTu = (s) => (s.match(/[\p{L}\p{M}\p{N}]+(?:['’][\p{L}\p{M}\p{N}]+)*/gu) ?? []).map((chu) => ({ chu, k: chu.normalize("NFKD").replace(/[\u0300-\u036f'’]/g, "").toLowerCase() }));
  // Đối chiếu từng từ theo khoảng cách sửa ngắn nhất: khớp, sai, thiếu, thừa.
  function doiChieu(goc, go) {
    const a = tachTu(goc), b = tachTu(go), d = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0));
    for (let i = a.length; i >= 0; i--) for (let j = b.length; j >= 0; j--) {
      if (i === a.length || j === b.length) d[i][j] = a.length - i + b.length - j;
      else d[i][j] = a[i].k === b[j].k ? d[i + 1][j + 1] : 1 + Math.min(d[i + 1][j + 1], d[i + 1][j], d[i][j + 1]);
    }
    const kq = [];
    for (let i = 0, j = 0; i < a.length || j < b.length; ) {
      if (i < a.length && j < b.length && a[i].k === b[j].k) kq.push({ khop: b[j++].chu }), i++;
      else if (i < a.length && j < b.length && d[i][j] === 1 + d[i + 1][j + 1]) kq.push({ sai: b[j++].chu, dung: a[i++].chu });
      else if (i < a.length && d[i][j] === 1 + d[i + 1][j]) kq.push({ dung: a[i++].chu });
      else kq.push({ sai: b[j++].chu });
    }
    return kq;
  }
  GD.doiChieu = doiChieu;

  function MotCau({ cau, toc, setToc, sau, cuoi }) {
    const a = useRef(null), [go, setGo] = useState(""), [xem, setXem] = useState(false), [loi, setLoi] = useState("");
    useEffect(() => { if (a.current) a.current.playbackRate = toc; }, [toc]);
    const phat = () => { const x = a.current; x.currentTime = 0; x.playbackRate = toc; setLoi(""); x.play().catch((er) => er.name === "AbortError" || setLoi("Chưa phát được câu này. Kiểm tra mạng rồi thử lại.")); };
    const kq = xem ? doiChieu(cau.text, go) : [], dung = kq.every((x) => x.khop);
    return h("form", { onSubmit: (ev) => { ev.preventDefault(); xem ? sau() : setXem(true); } },
      h("audio", { ref: a, src: "./media/dictation/" + cau.file, preload: "auto" }),
      h("div", { className: "nghe-chep" }, h("button", { type: "button", className: "nut tron", onClick: phat, "aria-label": "Nghe câu này" }, h(Hinh, { ten: "phat", co: 34 })),
        h("div", { className: "doan", role: "group", "aria-label": "Tốc độ nghe" }, [0.5, 0.75, 1].map((t) => h("button", { key: t, type: "button", "aria-pressed": t === toc, onClick: () => setToc(t) }, t.toLocaleString("vi-VN") + "×")))),
      loi && h("p", { role: "alert", className: "bao sai" }, loi),
      h("textarea", { rows: 3, lang: "en", "aria-label": "Câu bạn nghe được", placeholder: "Gõ lại câu vừa nghe", autoComplete: "off", autoCapitalize: "off", spellCheck: false, value: go, readOnly: xem, onChange: (ev) => setGo(ev.target.value) }),
      h("div", { role: "status" }, xem && h("div", { className: "bao " + (dung ? "dung" : "") }, h("b", null, dung ? "Đúng từng từ" : `Khớp ${kq.filter((x) => x.khop).length}/${tachTu(cau.text).length} từ`),
        !dung && h("p", { className: "so-tu", lang: "en" }, kq.map((x, i) => (x.khop ? h("span", { key: i }, x.khop + " ") : h("span", { key: i }, x.sai && h("del", null, x.sai), x.sai && " ", x.dung && h("ins", null, x.dung), " ")))),
        h("p", { lang: "en" }, cau.text), !dung && h("button", { type: "button", className: "nut phu nho", onClick: () => { setXem(false); phat(); } }, "Nghe và sửa lại"))),
      h("div", { className: "duoi" }, h("button", { className: "nut", disabled: !xem && !go.trim() }, xem ? (cuoi ? "Xong đoạn này" : "Câu tiếp") : "Kiểm tra")));
  }

  function NgheChep() {
    const DS = KHO.nghe, [doan, setDoan] = useState(() => Math.min(TD.doc().plan.chep ?? 0, DS.length - 1)), [i, setI] = useState(0), [toc, setToc] = useState(1), [xong, setXong] = useState(false), d = DS[doan];
    const mo = (n) => { setDoan(n); setI(0); setXong(false); scrollTo(0, 0); };
    const sau = () => {
      if (i + 1 < d.sentences.length) return setI(i + 1);
      const e = TD.doc();
      e.plan.chep = (doan + 1) % DS.length;
      TD.luu(e), setXong(true);
    };
    const ten = (x, k) => `${x.part === 3 ? "Hội thoại" : "Bài nói"} ${k - DS.findIndex((y) => y.part === x.part) + 1}`;
    return h("div", { className: "tap-trung" }, h(Thanh, { ra: "#exams", xong: xong ? d.sentences.length : i, tong: d.sentences.length, nhan: "Câu đã chép" }),
      h("div", { className: "trang hep" }, h("h1", { className: "an" }, "Nghe chép"),
        xong ? h(React.Fragment, null, h("h2", { className: "to" }, "Xong đoạn này"), h("p", null, "Mở lại từng câu và đọc to theo, nhại đúng chỗ ngắt và chỗ nối âm."), h("div", { className: "bao" }, d.sentences.map((s) => h("p", { key: s.file, lang: "en" }, s.text))),
              h("button", { className: "nut", onClick: () => mo((doan + 1) % DS.length) }, "Đoạn tiếp theo"), h("div", { className: "cuoi" }, h(TiepTheo, { man: "#dictation" })))
          : h(React.Fragment, null, h("label", { className: "o" }, "Đoạn", h("select", { value: doan, onChange: (ev) => mo(+ev.target.value) }, DS.map((x, k) => h("option", { key: x.id, value: k }, `Part ${x.part}, ${ten(x, k).toLowerCase()}`)))),
              h(MotCau, { key: d.id + i, cau: d.sentences[i], toc, setToc, sau, cuoi: i + 1 === d.sentences.length }))));
  }

  Object.assign(GD, { LuyenDe, LamBai, KetQua, CauSai, NgheChep });
})();
