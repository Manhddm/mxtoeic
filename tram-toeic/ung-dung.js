// Màn Tiến độ, Cài đặt, khung trang và điều hướng.
(() => {
  "use strict";

  const { h, useKho, ngayVN, Hinh, Dai, khoi, OThongTin, luuThongTin } = GD;
  const { useState, useEffect, useRef } = React;

  /* ---------- Tiến độ ---------- */

  function BieuDo({ moc }) {
    const ds = moc.length > 5 ? [moc[0], ...moc.slice(-4)] : moc;
    const cao = 190;
    const lo = Math.min(300, ...ds.map((m) => m.diem - 90));
    const hi = Math.max(650, ...ds.map((m) => m.diem + 30));
    const y = (d) => cao - ((d - lo) / (hi - lo)) * (cao - 24);
    const nhan = (m) => (m.luc ? ngayVN(m.luc) : "Đầu vào");

    return h(
      "figure",
      { className: "bieu-do" },
      h(
        "svg",
        {
          viewBox: `0 0 350 ${cao}`,
          role: "img",
          "aria-label":
            "Điểm theo thời gian: " +
            ds.map((m) => `${nhan(m)} ${m.diem}`).join(", ") +
            ". Mục tiêu 600."
        },
        h("path", { className: "vach", d: `M0 ${y(600)}H350` }),
        h("text", { className: "muc", x: 0, y: y(600) - 7 }, "600"),
        ds.map((m, i) => {
          const x = 37 + i * 69;
          return h(
            "g",
            { key: i, className: "cot " + (i === ds.length - 1 ? "nay" : "wt") },
            khoi(x, y(m.diem) + 17, cao, 34),
            h("text", { x, y: y(m.diem) + 22 }, m.diem)
          );
        })
      ),
      h(
        "figcaption",
        { "aria-hidden": true },
        ds.map((m, i) => h("span", { key: i }, nhan(m), m.luc > 0 && h("small", null, m.loai)))
      )
    );
  }

  function TienDo() {
    useKho();
    const e = TD.doc();
    const kq = TD.thongKe();
    const d = TD.uocDiem(kq);
    const moc = TD.mocDiem(e);
    const yeu = TD.partYeu();
    const lo = TD.loHong(e);
    const ls = TD.lichSu();
    const { tu } = TD.tinhXP(e);
    const form = useRef(null);
    const soCau = Object.values(kq).reduce((t, p) => t + p.tong, 0);
    const giua = d?.giua ?? e.plan.diem0;
    const xongNgay = TD.NGAY.filter((_, i) => TD.xongNgay(e, i + 1)).length;
    const [them, setThem] = useState(10);

    return h(
      "div",
      null,
      h(
        "section",
        { className: "troi dau-ket tien" },
        h(
          "div",
          { className: "loi" },
          h(
            "div",
            { className: "dau-muc" },
            h(
              "p",
              null,
              d ? "Điểm dự đoán hôm nay" : e.plan.diem0 ? "Điểm gần nhất bạn ghi" : "Điểm dự đoán"
            ),
            h("a", { className: "nut-hinh", href: "#cai-dat", "aria-label": "Cài đặt và sao lưu" }, h(Hinh, { ten: "cai" }))
          ),
          h("h1", { className: "so-to" }, d ? `${d.thap}–${d.cao}` : e.plan.diem0 ?? "Chưa đo"),
          h(
            "p",
            null,
            giua
              ? giua >= 600
                ? "Giữa khoảng đã qua mốc 600. Giữ nhịp tới ngày thi."
                : `Còn khoảng ${600 - giua} điểm nữa tới 600.`
              : "Làm bài đo nhanh 25 phút để biết mình đang ở đâu."
          ),
          !d && h("a", { className: "nut", href: "#exams?bai=nhanh" }, "Đo nhanh 40 câu"),
          d &&
            h(
              "p",
              { className: "chu-nho" },
              `Ước lượng từ ${soCau} câu đã làm trên web, không phải điểm thi chính thức. Làm càng nhiều câu, khoảng càng hẹp.`
            )
        ),
        moc.length > 0 && h(BieuDo, { moc })
      ),
      h(
        "div",
        { className: "trang hai-cot" },
        h(
          "section",
          null,
          h("h2", null, "Part nào đang kéo điểm xuống"),
          yeu
            ? h(
                React.Fragment,
                null,
                h(
                  "ul",
                  { className: "part-tl" },
                  Object.entries(kq)
                    .sort((a, b) => a[1].dung / a[1].tong - b[1].dung / b[1].tong)
                    .map(([p, x]) =>
                      h(
                        "li",
                        { key: p },
                        h("b", null, "Part " + p),
                        h(Dai, {
                          co: x.dung,
                          tong: x.tong,
                          nhan: "Part " + p,
                          lop: x.dung / x.tong < 0.65 ? "thap" : "cao"
                        }),
                        h("span", null, `${x.dung}/${x.tong}`)
                      )
                    )
                ),
                h("p", { className: "nhe" }, "Mốc tham khảo cho 600 là đúng khoảng 65%."),
                h("a", { className: "nut", href: "#exams?part=" + yeu }, "Luyện Part " + yeu)
              )
            : h("p", { className: "nhe" }, "Chưa có dữ liệu. Nộp một bài là phần này tự có."),
          h("h2", null, "Lỗ hổng cần vá"),
          lo.length
            ? h(
                "ul",
                { className: "hang-ds" },
                lo.map((l) =>
                  h(
                    "li",
                    { key: l.href },
                    h("a", { href: l.href }, h("span", null, l.ten, h("small", null, l.chu)), h(Hinh, { ten: "phai", co: 18 }))
                  )
                )
              )
            : h("p", { className: "nhe" }, "Chưa ghi nhận lỗ hổng nào. Danh sách tự cập nhật khi bạn giảng lại bài và làm bài tập."),
          TD.viecTiep(e)?.href === "#tien-do" && h(GD.TiepTheo, { man: "#tien-do" })
        ),
        h(
          "section",
          null,
          h(
            "dl",
            { className: "so-lieu" },
            [
              ["Chuỗi ngày học", TD.chuoiNgay(e), " ngày"],
              ["Từ đang nhớ", tu, "/" + KHO.tu.length],
              ["Ngày đã xong", xongNgay, "/" + TD.TONG]
            ].map(([t, n, s]) =>
              h("div", { key: t }, h("dt", null, t), h("dd", null, n, h("small", null, s)))
            )
          ),
          h("h2", null, "Ghi điểm đề làm ngoài"),
          h(
            "form",
            {
              className: "ghi-diem",
              ref: form,
              onSubmit: (ev) => {
                ev.preventDefault();
                const f = new FormData(ev.target);
                const m = TD.doc();
                (m.plan.diem ??= []).push({ ngay: f.get("ngay"), diem: +f.get("so") });
                TD.luu(m);
                form.current?.reset();
              }
            },
            h(
              "label",
              { className: "o" },
              "Điểm",
              h("input", { name: "so", type: "number", inputMode: "numeric", min: 10, max: 990, step: 5, required: true })
            ),
            h(
              "label",
              { className: "o" },
              "Ngày làm",
              h("input", { name: "ngay", type: "date", required: true, defaultValue: TD.ngayISO() })
            ),
            h("button", { type: "submit", className: "nut phu" }, "Ghi lại")
          ),
          (e.plan.diem ?? []).length > 0 &&
            h(
              "ul",
              { className: "hang-ds" },
              e.plan.diem.map((m, i) =>
                h(
                  "li",
                  { key: i },
                  h("span", null, `${m.diem} điểm, ${ngayVN(TD.tuISO(m.ngay))}`),
                  h(
                    "button",
                    {
                      type: "button",
                      className: "nho",
                      onClick: () => {
                        const x = TD.doc();
                        x.plan.diem.splice(i, 1);
                        TD.luu(x, false);
                      }
                    },
                    "Xóa"
                  )
                )
              )
            ),
          h("h2", null, "Bài đã làm"),
          ls.length
            ? h(
                "ul",
                { className: "hang-ds" },
                ls.slice(0, them).map((b) => {
                  const c = TD.cham(b);
                  return h(
                    "li",
                    { key: b.id },
                    h(
                      "a",
                      { href: "#ket-qua?id=" + b.id },
                      h(
                        "span",
                        null,
                        b.title + (b.part && !/Part/.test(b.title) ? ", Part " + b.part : ""),
                        h("small", null, ngayVN(b.finished))
                      ),
                      h("b", null, `${c.dung}/${c.tong}`),
                      h(Hinh, { ten: "phai", co: 18 })
                    )
                  );
                })
              )
            : h("p", { className: "nhe" }, "Chưa nộp bài nào."),
          ls.length > them &&
            h("button", { type: "button", className: "nut phu", onClick: () => setThem(them + 20) }, "Xem thêm")
        )
      )
    );
  }

  /* ---------- Cài đặt ---------- */

  function datMau(m) {
    const val = m === "light" || m === "dark" ? m : "";
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) meta.content = val || "light dark";
    if (val) {
      document.documentElement.dataset.mau = val;
    } else {
      delete document.documentElement.dataset.mau;
    }
    window.dispatchEvent(new Event("mx-mau-doi"));
  }

  const tepNghe = () => [
    ...new Set([
      ...KHO.de[0].groups.flatMap((g) => [g.audio, g.image]).filter(Boolean),
      ...KHO.nghe.flatMap((d) => d.sentences.map((s) => "./media/dictation/" + s.file))
    ])
  ];

  function TaiAmThanh() {
    const [xong, setXong] = useState(null);
    const [chay, setChay] = useState(false);
    const [loi, setLoi] = useState("");
    const conSong = useRef(true);
    const ds = tepNghe();
    const duoc = "caches" in window && navigator.serviceWorker?.controller;

    const dem = async () => {
      const c = await caches.open("mx-media");
      const co = new Set((await c.keys()).map((r) => r.url));
      return ds.filter((u) => !co.has(new URL(u, location).href));
    };

    useEffect(() => {
      conSong.current = true;
      if (duoc) {
        dem()
          .then((t) => {
            if (conSong.current) setXong(ds.length - t.length);
          })
          .catch(() => {});
      }
      return () => {
        conSong.current = false;
      };
    }, []);

    if (!duoc) {
      return h(
        "p",
        { className: "nhe" },
        location.protocol === "file:"
          ? "Bạn đang mở bản trên máy nên đã dùng được khi mất mạng."
          : "Trình duyệt chưa sẵn sàng. Tải lại trang một lần rồi mở lại mục này."
      );
    }

    const tai = async () => {
      setChay(true);
      setLoi("");
      try {
        const c = await caches.open("mx-media");
        const con = await dem();
        await Promise.all(
          Array.from({ length: 6 }, async () => {
            for (let u; (u = con.shift()); ) {
              await c.add(u);
              if (conSong.current) setXong((x) => (x ?? 0) + 1);
            }
          })
        );
      } catch (_) {
        if (conSong.current) {
          setLoi("Tải dở dang. Kiểm tra mạng và chỗ trống rồi bấm lại, phần đã tải vẫn giữ.");
        }
      }
      if (conSong.current) setChay(false);
    };

    return h(
      React.Fragment,
      null,
      h(
        "p",
        { className: "nhe" },
        "Bài học, từ vựng và đề đã tự lưu sẵn. File nghe nặng khoảng 34 MB nên chỉ tải khi bạn bấm, nhớ dùng Wi-Fi."
      ),
      xong !== null && h(Dai, { co: xong, tong: ds.length, nhan: "File nghe đã tải" }),
      xong === ds.length
        ? h("p", { className: "bao dung" }, "Đã tải đủ. Bật chế độ máy bay vẫn học được.")
        : h(
            "button",
            { type: "button", className: "nut phu", disabled: chay, onClick: tai },
            chay ? `Đang tải ${xong}/${ds.length}` : xong ? "Tải nốt file nghe" : "Tải file nghe"
          ),
      loi && h("p", { role: "alert", className: "bao sai" }, loi)
    );
  }

  function SaoLuu({ e }) {
    const [cho, setCho] = useState(null);
    const [tin, setTin] = useState(null);
    const hop = useRef(null);

    const tai = () => {
      const u = URL.createObjectURL(new Blob([TD.taoSaoLuu()], { type: "application/json" }));
      const a = Object.assign(document.createElement("a"), {
        href: u,
        download: `mxtoeic-${TD.ngayISO()}.json`
      });
      a.click();
      setTimeout(() => URL.revokeObjectURL(u), 6e4);
      const m = TD.doc();
      m.plan.saoLuu = TD.ngayISO();
      TD.luu(m, false);
    };

    const mo = async (ev) => {
      const f = ev.target.files?.[0];
      ev.target.value = "";
      if (!f) return;
      try {
        setCho(TD.docSaoLuu(await f.text()));
        setTin(null);
        hop.current?.showModal();
      } catch (er) {
        setTin([er.message, true]);
      }
    };

    const thay = () => {
      hop.current?.close();
      try {
        TD.khoiPhuc(cho.data);
        setTin(["Đã khôi phục tiến độ."]);
      } catch (er) {
        setTin([er.message, true]);
      }
    };

    return h(
      React.Fragment,
      null,
      h(
        "p",
        { className: "nhe" },
        "Tiến độ chỉ nằm trong trình duyệt này. Tải một file về để giữ, hoặc để chuyển sang máy khác.",
        e.plan.saoLuu && ` Lần gần nhất: ${ngayVN(TD.tuISO(e.plan.saoLuu))}.`
      ),
      h(
        "div",
        { className: "hai-nut" },
        h("button", { type: "button", className: "nut", onClick: tai }, "Tải bản sao lưu"),
        h(
          "label",
          { className: "nut phu" },
          "Khôi phục từ file",
          h("input", { type: "file", accept: ".json,application/json", className: "an", onChange: mo })
        )
      ),
      tin && h("p", { role: tin[1] ? "alert" : "status", className: "bao " + (tin[1] ? "sai" : "dung") }, tin[0]),
      h(
        "dialog",
        {
          ref: hop,
          className: "hop",
          "aria-labelledby": "kp",
          onClick: (ev) => ev.target === ev.currentTarget && hop.current?.close()
        },
        cho &&
          h(
            "div",
            null,
            h("h2", { id: "kp" }, "Thay tiến độ trên máy này?"),
            h(
              "p",
              null,
              `Bản sao lưu${cho.luc ? " ngày " + new Date(cho.luc).toLocaleDateString("vi-VN") : ""} có ${cho.soTu} từ và ${cho.soBai} bài đã làm. Máy này đang có ${Object.keys(e.cards).length} từ và ${TD.lichSu().length} bài, sẽ bị thay hết.`
            ),
            h(
              "div",
              { className: "hai-nut" },
              h(
                "button",
                { type: "button", className: "nut phu", autoFocus: true, onClick: () => hop.current?.close() },
                "Giữ bản hiện tại"
              ),
              h("button", { type: "button", className: "nut", onClick: thay }, "Thay bằng bản này")
            )
          )
      )
    );
  }

  function CaiDat() {
    useKho();
    const e = TD.doc();
    const [mau, setMau] = useState(() => {
      try {
        return localStorage.getItem("mx-mau") ?? "";
      } catch (_) {
        return "";
      }
    });
    const [da, setDa] = useState(false);

    const doiMau = (m) => {
      setMau(m);
      datMau(m);
      try {
        if (m) localStorage.setItem("mx-mau", m);
        else localStorage.removeItem("mx-mau");
      } catch (_) {}
    };

    return h(
      "div",
      { className: "trang hep" },
      h("a", { className: "ve", href: "#tien-do" }, h(Hinh, { ten: "trai", co: 18 }), "Tiến độ"),
      h("h1", null, "Cài đặt"),
      h("section", null, h("h2", null, "Sao lưu tiến độ"), h(SaoLuu, { e })),
      h(
        "section",
        null,
        h("h2", null, "Mục tiêu"),
        h(
          "form",
          {
            onChange: () => setDa(false),
            onSubmit: (ev) => {
              ev.preventDefault();
              TD.luu(luuThongTin(ev.target), false);
              setDa(true);
            }
          },
          h("div", { className: "hai-o" }, h(OThongTin, { e })),
          h("button", { type: "submit", className: "nut phu" }, da ? "Đã lưu" : "Lưu")
        )
      ),
      h(
        "section",
        null,
        h("h2", null, "Giao diện"),
        h(
          "div",
          { className: "doan", role: "group", "aria-label": "Giao diện sáng tối" },
          [
            ["", "Theo máy"],
            ["light", "Sáng"],
            ["dark", "Tối"]
          ].map(([m, t]) =>
            h("button", { key: m, type: "button", "aria-pressed": mau === m, onClick: () => doiMau(m) }, t)
          )
        )
      ),
      h("section", null, h("h2", null, "Học khi mất mạng"), h(TaiAmThanh)),
      h(
        "section",
        null,
        h("h2", null, "Cài như ứng dụng"),
        h(
          "p",
          { className: "nhe" },
          "iPhone: mở bằng Safari, bấm Chia sẻ rồi chọn Thêm vào MH chính. Android: mở bằng Chrome, bấm menu ba chấm rồi chọn Thêm vào màn hình chính. Trên iPhone, bản cài có thể giữ tiến độ riêng, nên hãy tải bản sao lưu trước rồi khôi phục trong bản cài."
        )
      )
    );
  }

  /* ---------- Khung trang ---------- */

  const TAB = [
    ["plan", "Hôm nay", "nha"],
    ["learn", "Học", "hoc"],
    ["exams", "Luyện đề", "de"],
    ["tien-do", "Tiến độ", "tien"]
  ];

  // [tab sáng, tên trang, màn tập trung (ẩn menu), cách vẽ]
  const TRANG = {
    plan: [0, "Hôm nay", false, () => h(GD.HomNay)],
    bai: [0, "Bài giảng", false, (q) => QUY_CHIEU[q.topic] && h(GD.Bai, { key: q.topic, id: q.topic })],
    learn: [1, "Học", false, (q) => h(GD.Hoc, { muc: q.muc })],
    on: [1, "Học thẻ", true, () => h(GD.OnThe)],
    "bai-tap": [1, "Bài tập", true, (q) => TD.luat(q.topic) && h(GD.BaiTap, { key: q.topic, id: q.topic })],
    exams: [2, "Luyện đề", false, (q) => h(GD.LuyenDe, { key: q.part + "-" + q.bai, part: q.part, bai: q.bai })],
    "lam-bai": [2, "Đang làm bài", true, () => h(GD.LamBai)],
    "ket-qua": [2, "Kết quả", false, (q) => h(GD.KetQua, { key: q.id + q.cau, id: q.id, cau: q.cau })],
    mistakes: [2, "Sổ câu sai", false, () => h(GD.CauSai)],
    dictation: [2, "Nghe chép", true, () => h(GD.NgheChep)],
    "tien-do": [3, "Tiến độ", false, () => h(TienDo)],
    "cai-dat": [3, "Cài đặt", false, () => h(CaiDat)]
  };

  function docDuong() {
    const [t, q] = location.hash.slice(1).split("?");
    const tham = Object.fromEntries(new URLSearchParams(q));
    return Object.prototype.hasOwnProperty.call(TRANG, t) ? [t, tham] : ["plan", {}];
  }

  // Một màn bị lỗi thì vẫn còn đường đi tiếp, không thành trang trắng.
  class LuoiDo extends React.Component {
    constructor(props) {
      super(props);
      this.state = { loi: null };
    }
    static getDerivedStateFromError(loi) {
      return { loi };
    }
    render() {
      if (!this.state.loi) return this.props.children;
      return h(
        "div",
        { className: "trang hep" },
        h("h1", null, "Màn này bị lỗi"),
        h(
          "p",
          null,
          "Tiến độ của bạn vẫn còn nguyên. Tải lại trang, nếu vẫn lỗi thì vào Cài đặt tải bản sao lưu."
        ),
        h("button", { type: "button", className: "nut", onClick: () => location.reload() }, "Tải lại trang")
      );
    }
  }

  function UngDung() {
    useKho();
    const [[ten, q], setDuong] = useState(docDuong);
    const [phienMau, setPhienMau] = useState(0);
    const chinh = useRef(null);
    const lan = useRef(true);

    useEffect(() => {
      const doi = () => setDuong(docDuong());
      const doiMau = () => setPhienMau((x) => x + 1);
      addEventListener("hashchange", doi);
      addEventListener("mx-mau-doi", doiMau);
      return () => {
        removeEventListener("hashchange", doi);
        removeEventListener("mx-mau-doi", doiMau);
      };
    }, []);

    const [tab, nhan, tapTrung, ve] = TRANG[ten];
    const man = ve(q) || h(GD.HomNay);
    const khoaMan = ten + JSON.stringify(q);
    const chang = TD.changCua(TD.ngayHienTai(TD.doc()));

    useEffect(() => {
      document.title = nhan + " · MXTOEIC";
      if (!lan.current && !q.cau && !q.part && !q.bai) scrollTo(0, 0);
      if (!lan.current && chinh.current && !chinh.current.contains(document.activeElement)) {
        chinh.current.focus({ preventScroll: true });
      }
      lan.current = false;
    }, [khoaMan, nhan, q.cau, q.part, q.bai]);

    // Thanh trạng thái của điện thoại cùng màu với phần đầu trang (chỉ tính khi đổi màn/chặng/giao diện).
    useEffect(() => {
      if (!chinh.current) return;
      const el = chinh.current.querySelector(".troi:not(.tam)") ?? document.body;
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.content = getComputedStyle(el).backgroundColor;
    }, [khoaMan, chang, phienMau]);

    return h(
      "div",
      { className: "khung" + (tapTrung ? " full" : ""), "data-chang": chang },
      h(
        "a",
        {
          className: "bo-qua",
          href: "#main",
          onClick: (ev) => {
            ev.preventDefault();
            chinh.current?.focus();
          }
        },
        "Đến nội dung"
      ),
      !tapTrung &&
        h(
          "nav",
          { className: "tab", "aria-label": "Điều hướng chính" },
          h(
            "a",
            { className: "hieu", href: "#plan", "aria-label": "MXTOEIC, trang Hôm nay" },
            h("img", { src: "./favicon.svg", alt: "", width: 40, height: 40 })
          ),
          TAB.map(([t, chu, hinh], i) =>
            h(
              "a",
              {
                key: t,
                href: "#" + t,
                className: "muc",
                "aria-current": i === tab ? (t === ten ? "page" : "true") : undefined
              },
              h(Hinh, { ten: hinh }),
              chu
            )
          )
        ),
      h(
        "main",
        { id: "main", ref: chinh, tabIndex: -1 },
        TD.loiLuu() &&
          h(
            "p",
            { role: "alert", className: "bao sai loi-luu" },
            h("b", null, "Trình duyệt không cho lưu tiến độ."),
            " Mọi thứ sẽ mất khi đóng trang. Vào ",
            h("a", { href: "#cai-dat" }, "Cài đặt"),
            " tải bản sao lưu ngay."
          ),
        h(LuoiDo, { key: khoaMan }, man)
      )
    );
  }

  addEventListener("storage", (ev) => {
    if (ev.key === "mx-mau") datMau(ev.newValue);
  });

  navigator.storage?.persist?.(); // xin trình duyệt đừng tự dọn tiến độ học
  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }
  taoGoc(document.getElementById("root")).render(h(UngDung));
})();
