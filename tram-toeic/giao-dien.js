// Mảnh ghép dùng chung và các màn: Hôm nay, Bài giảng, Học, Ôn thẻ, Bài tập.
(() => {
  "use strict";

  const h = React.createElement;
  const { useState, useEffect, useLayoutEffect, useRef, useReducer, useMemo, useCallback } = React;

  /* ---------- Dùng chung ---------- */

  // Vẽ lại khi tiến độ đổi, kể cả đổi từ tab khác.
  function useKho() {
    const [, ve] = useReducer((x) => x + 1, 0);
    useEffect(() => {
      addEventListener("mx-doi", ve);
      addEventListener("storage", ve);
      return () => {
        removeEventListener("mx-doi", ve);
        removeEventListener("storage", ve);
      };
    }, []);
  }

  const di = (hash) => {
    location.hash = hash;
  };

  const lau = (phut) =>
    [phut >= 60 && Math.floor(phut / 60) + " giờ", phut % 60 && (phut % 60) + " phút"]
      .filter(Boolean)
      .join(" ");

  const ngayVN = (luc) => TD.ngayISO(new Date(luc)).split("-").slice(1).reverse().join("/");

  const HINH = {
    nha: "M4 11 12 4l8 7v9h-5v-6H9v6H4z",
    hoc: "M4 9.5A1.5 1.5 0 0 1 5.5 8h10A1.5 1.5 0 0 1 17 9.5v9a1.5 1.5 0 0 1-1.5 1.5h-10A1.5 1.5 0 0 1 4 18.5zM8 4.5h10.5A1.5 1.5 0 0 1 20 6v10",
    de: "M4 14v-2a8 8 0 0 1 16 0v2M4 14h3v6H5a1 1 0 0 1-1-1zM17 14h3v5a1 1 0 0 1-1 1h-2z",
    tien: "M4 20V11M10 20V4M16 20v-7M21 20H3",
    dong: "M6 6l12 12M18 6 6 18",
    phai: "m9 5 7 7-7 7",
    trai: "m15 5-7 7 7 7",
    tich: "m5 12.5 4.5 4.5L19 7",
    loa: "M4 9v6h4l5 4V5L8 9zM16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11",
    co: "M6 21V4h12l-3 4.5L18 13H6",
    tim: "M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.5 15.5 20 20",
    cai: "M4 7h9M17 7h3M4 17h3M11 17h9M15 9.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM9 19.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z",
    phat: "M8 5v14l11-7z"
  };

  const Hinh = ({ ten, co = 24 }) =>
    h(
      "svg",
      { className: "hinh", width: co, height: co, viewBox: "0 0 24 24", "aria-hidden": true },
      h("path", { d: HINH[ten] })
    );

  const Dai = ({ co, tong, nhan, lop = "" }) =>
    h(
      "div",
      {
        className: "dai " + lop,
        role: "progressbar",
        "aria-label": nhan,
        "aria-valuemin": 0,
        "aria-valuemax": tong || 1,
        "aria-valuenow": co
      },
      h("i", { style: { width: (tong ? Math.min(100, (co / tong) * 100) : 0) + "%" } })
    );

  function phatChu(chu, callbacks) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(chu);
      u.lang = "en-US";
      u.rate = 0.9;
      if (callbacks) {
        u.onstart = callbacks.onStart;
        u.onend = callbacks.onEnd;
        u.onerror = callbacks.onError;
      }
      window.speechSynthesis.speak(u);
      return u;
    } catch (_) {
      callbacks?.onError?.();
      return null;
    }
  }

  function Loa({ chu }) {
    const [dangDoc, setDangDoc] = useState(false);
    const activeRef = useRef(null);

    useEffect(() => {
      return () => {
        if (activeRef.current && "speechSynthesis" in window) {
          try {
            window.speechSynthesis.cancel();
          } catch (_) {}
          activeRef.current = null;
        }
      };
    }, [chu]);

    if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;

    const bam = () => {
      const u = phatChu(chu, {
        onStart: () => {
          if (activeRef.current === u) setDangDoc(true);
        },
        onEnd: () => {
          if (activeRef.current === u) {
            activeRef.current = null;
            setDangDoc(false);
          }
        },
        onError: () => {
          if (activeRef.current === u) {
            activeRef.current = null;
            setDangDoc(false);
          }
        }
      });
      activeRef.current = u;
    };

    return h(
      "button",
      {
        type: "button",
        className: "nut-hinh" + (dangDoc ? " dang-doc" : ""),
        "aria-label": "Nghe phát âm " + chu,
        onClick: bam
      },
      h(Hinh, { ten: "loa" })
    );
  }

  // Thanh trên cùng của các màn tập trung (ôn thẻ, bài tập, làm đề).
  const Thanh = ({ ra, xong, tong, nhan, children }) =>
    h(
      "header",
      { className: "thanh" },
      h("a", { className: "nut-hinh", href: ra, "aria-label": "Thoát, tiến độ đã lưu" }, h(Hinh, { ten: "dong" })),
      h(Dai, { co: xong, tong, nhan }),
      children ?? h("b", null, xong, "/", tong)
    );

  // Nút đi tiếp ở cuối mỗi việc, để không bao giờ phải tự tìm đường.
  function TiepTheo({ man }) {
    useKho();
    const e = TD.doc();
    const v = TD.viecTiep(e);
    const n = TD.ngayHienTai(e);

    if (!v) {
      return h(
        "a",
        { className: "nut", href: "#plan" },
        e.plan.batDau ? "Đã xong cả 30 ngày, về trang chính" : "Về trang Hôm nay"
      );
    }
    if (n > 1 && v.id === n + ":tu") {
      return h(
        "div",
        { className: "xong-ngay" },
        h("p", null, h("b", null, `Xong ngày ${n - 1}.`), " Nghỉ được rồi, mai học tiếp."),
        h("a", { className: "nut", href: "#plan" }, `Xem ngày ${n}: ${TD.NGAY[n - 1][0]}`)
      );
    }
    if (!v.tuDong && v.href.startsWith(man)) {
      return h(
        "button",
        { type: "button", className: "nut", onClick: () => TD.danhDauViec(v.id, true) },
        h("small", null, "Đã xong việc này"),
        v.chu
      );
    }
    return h(
      "a",
      { className: "nut", href: v.href },
      h("small", null, "Việc tiếp theo"),
      v.chu
    );
  }

  /* ---------- Cảnh 30 ngày ---------- */

  const RONG = 1530;
  const CAO = 226;
  const O = TD.NGAY.map((_, i) => {
    const k = i + 1;
    const w = TD.changCua(k);
    const t = i % 7;
    const sau = t % 2 === 0;
    return {
      k,
      w,
      sau,
      x: 50 + i * 44 + w * 36,
      y: 150 - t * 3 - (sau ? 22 : 0) - (TD.laBoss(k) ? 28 : 0)
    };
  });

  const khoi = (x, y, day, nua = 44) => [
    h("path", { key: 1, className: "m1", d: `M${x - nua} ${y}l${nua} ${nua / 2}V${day}H${x - nua}z` }),
    h("path", { key: 2, className: "m2", d: `M${x + nua} ${y}l-${nua} ${nua / 2}V${day}H${x + nua}z` }),
    h("path", { key: 0, className: "m0", d: `M${x} ${y - nua / 2}l${nua} ${nua / 2}-${nua} ${nua / 2}-${nua}-${nua / 2}z` })
  ];

  const Nguoi = ({ x, y }) =>
    h(
      "g",
      { className: "nguoi", transform: `translate(${x} ${y})` },
      h("ellipse", { cy: 3, rx: 13, ry: 6, fill: "#1d2b4f", opacity: 0.2 }),
      h(
        "g",
        { className: "than" },
        h("path", { d: "M-10 0v-17a10 10 0 0 1 20 0v17a10 5 0 0 1-20 0z", fill: "#e0654f" }),
        h("path", { d: "M0 5a10 5 0 0 0 10-5v-17a10 10 0 0 0-10-10z", fill: "#c4503d" }),
        h("circle", { cy: -33, r: 9.5, fill: "#fbd9c4" }),
        h("path", { d: "M-9.5-34a9.5 9.5 0 0 1 19 0q-9-5-19 0z", fill: "#1d2b4f" })
      )
    );

  const May = ({ lop }) =>
    h(
      "svg",
      { className: "may " + lop, viewBox: "0 0 78 44", "aria-hidden": true },
      h("path", { d: "M10 42h58a12 12 0 0 0-7-22 19 19 0 0 0-35-5 14 14 0 0 0-16 27z" })
    );

  function Canh({ e, n, hienTai, chon }) {
    const cuon = useRef(null);
    const lan = useRef(true);

    useLayoutEffect(() => {
      const el = cuon.current;
      if (!el || !el.firstChild) return;
      const giam = matchMedia("(prefers-reduced-motion:reduce)").matches;
      el.scrollTo({
        left: el.firstChild.offsetLeft + O[n - 1].x - el.clientWidth / 2,
        behavior: lan.current || giam ? "auto" : "smooth"
      });
      lan.current = false;
    }, [n]);

    const day = O[TD.TONG - 1];
    const xong = (k) => TD.xongNgay(e, k);

    return h(
      "div",
      { className: "canh" },
      h(
        "div",
        { className: "trang-tri", "aria-hidden": true },
        h("i", { className: "mat-troi" }),
        h(May, { lop: "a" }),
        h(May, { lop: "b" }),
        h(May, { lop: "c" })
      ),
      h(
        "div",
        { className: "cuon", ref: cuon },
        h(
          "div",
          { className: "dat", style: { width: RONG, height: CAO } },
          h(
            "svg",
            { width: RONG, height: CAO, viewBox: `0 0 ${RONG} ${CAO}`, "aria-hidden": true },
            [...O]
              .sort((a, b) => b.sau - a.sau)
              .map(({ k, w, x, y }) => {
                const cao = y - (k === n ? 8 : 0);
                const dau = xong(k);
                const cls = `cot w${w} ${dau ? "xong" : k === hienTai ? "nay" : TD.laBoss(k) ? "boss" : ""}`;
                return h(
                  "g",
                  { key: k, className: cls },
                  khoi(x, cao, CAO),
                  dau
                    ? h("path", { className: "dau", d: `M${x - 9} ${cao}l6 6 12-12` })
                    : k !== hienTai && h("text", { x, y: cao + 6 }, k)
                );
              }),
            h(
              "g",
              { className: "co" },
              h("path", {
                d: `M${day.x + 14} ${day.y - 4}v-66`,
                stroke: "currentColor",
                strokeWidth: 3,
                strokeLinecap: "round"
              }),
              h("path", { d: `M${day.x + 14} ${day.y - 72}h50l-9 13 9 13h-50z`, fill: "#e0654f" }),
              h("text", { x: day.x + 35, y: day.y - 53.5 }, "600")
            ),
            h(Nguoi, { x: O[hienTai - 1].x, y: O[hienTai - 1].y - (hienTai === n ? 13 : 5) })
          ),
          O.map(({ k, x, y }) =>
            h("button", {
              key: k,
              type: "button",
              style: { left: x - 22, top: y - 24 },
              "aria-pressed": k === n,
              title: TD.NGAY[k - 1][0],
              onClick: () => chon(k),
              "aria-label": `Ngày ${k}: ${TD.NGAY[k - 1][0]}${xong(k) ? ", đã xong" : k === hienTai ? ", đang học" : ""}`
            })
          )
        )
      )
    );
  }

  /* ---------- Hôm nay ---------- */

  function OThongTin({ e }) {
    return h(
      React.Fragment,
      null,
      h(
        "label",
        { className: "o" },
        "Điểm gần nhất",
        h("input", {
          name: "diem",
          type: "number",
          inputMode: "numeric",
          min: 10,
          max: 990,
          step: 5,
          placeholder: "Ví dụ 450",
          defaultValue: e.plan.diem0 ?? ""
        })
      ),
      h(
        "label",
        { className: "o" },
        "Ngày thi",
        h("input", { name: "thi", type: "date", defaultValue: e.plan.ngayThi ?? "" })
      )
    );
  }

  function luuThongTin(form) {
    const e = TD.doc();
    const d = new FormData(form);
    e.plan.diem0 = +d.get("diem") || null;
    e.plan.ngayThi = d.get("thi") || null;
    return e;
  }

  const HangViec = ({ v, xong, tiep, khoa, doi }) =>
    h(
      "li",
      { className: xong ? "xong" : tiep ? "tiep" : "" },
      h(
        "label",
        { className: "tich" },
        h("input", {
          type: "checkbox",
          checked: !!xong,
          disabled: khoa,
          "aria-label": "Đã xong: " + v.chu,
          onChange: (ev) => doi(ev.target.checked)
        }),
        h("i", null, h(Hinh, { ten: "tich", co: 16 }))
      ),
      h(
        "a",
        { href: v.href },
        h("span", null, v.chu, h("small", null, v.phut + " phút", v.xp && `, được ${v.xp} XP`)),
        h(Hinh, { ten: "phai", co: 18 })
      )
    );

  function HomNay() {
    useKho();
    const e = TD.doc();
    const hienTai = TD.ngayHienTai(e);
    const [chonNgay, setChon] = useState(null);
    const n = chonNgay ?? hienTai;
    const { lv, trong, hang } = TD.tinhXP(e);
    const [lenLv] = useState(() => e.plan.lv && lv > e.plan.lv);

    useEffect(() => {
      if ((e.plan.lv ?? 0) >= lv) return;
      const m = TD.doc();
      m.plan.lv = lv;
      TD.luu(m, false);
    }, [lv, e.plan.lv]);

    const viec = TD.viecNgay(n);
    const con = viec.filter((v) => !e.plan.xong[v.id]);
    const tiep = con[0];
    const dem = {};
    const nay = TD.ngayISO();
    const tre = e.plan.batDau ? Math.min(TD.cachNgay(e.plan.batDau, nay) + 1, TD.TONG) - hienTai : 0;
    const toiThi = e.plan.ngayThi ? TD.cachNgay(nay, e.plan.ngayThi) : -1;
    const chuDe = [...new Set(KHO.tu.map((t) => t.topic))].slice(2 * ((n - 1) % 10), 2 * ((n - 1) % 10) + 2);
    const soTu = Object.keys(e.cards).length;
    const saoLuu = e.plan.saoLuu ? TD.cachNgay(e.plan.saoLuu, nay) : Infinity;

    const cau = [
      con.length
        ? `Ngày ${n}. Còn ${con.length} việc, khoảng ${lau(con.reduce((t, v) => t + v.phut, 0))}.`
        : `Ngày ${n} đã xong hết việc.`,
      tre > 0 && n === hienTai && `Đang chậm ${tre} ngày so với lịch.`,
      toiThi > 0 && `Còn ${toiThi} ngày tới ngày thi.`
    ]
      .filter(Boolean)
      .join(" ");

    return h(
      "div",
      { className: "hom-nay", "data-chang": TD.changCua(n) },
      h(
        "section",
        { className: "troi" },
        h(
          "div",
          { className: "cap" },
          h("div", { className: "lv" }, h("span", { className: "an" }, "Level "), lv),
          h(
            "div",
            null,
            h("p", null, h("b", null, hang), h("span", null, `Còn ${TD.XP.level - trong} XP lên level ${lv + 1}`)),
            h(Dai, { co: trong, tong: TD.XP.level, nhan: "XP tới level " + (lv + 1) })
          )
        ),
        e.plan.batDau
          ? h("div", { className: "loi" }, h("h1", null, TD.NGAY[n - 1][0]), h("p", null, cau))
          : h(
              "form",
              {
                className: "loi bat-dau",
                onSubmit: (ev) => {
                  ev.preventDefault();
                  const m = luuThongTin(ev.target);
                  m.plan.batDau = nay;
                  TD.luu(m, false);
                  scrollTo(0, 0);
                }
              },
              h("h1", null, "30 ngày tới mốc 600"),
              h("p", null, "Mỗi ngày một ô đất: 20 từ mới, vài bài giảng lại bằng ví dụ làm game, rồi luyện đề."),
              h("div", { className: "hai-o" }, h(OThongTin, { e })),
              h("button", { type: "submit", className: "nut" }, "Bắt đầu ngày 1")
            ),
        h(Canh, { e, n, hienTai, chon: setChon })
      ),
      h(
        "div",
        { className: "trang hai-cot" },
        h(
          "section",
          null,
          lenLv && h("p", { className: "bao dung", role: "status" }, h("b", null, `Lên level ${lv}!`), ` Hạng ${hang}.`),
          e.plan.batDau &&
            (tiep
              ? h(
                  "a",
                  { className: "nut", href: tiep.href },
                  h("small", null, viec.length === con.length ? "Bắt đầu" : "Làm tiếp"),
                  tiep.chu
                )
              : n < TD.TONG &&
                h(
                  "button",
                  {
                    type: "button",
                    className: "nut",
                    onClick: () => {
                      setChon(n + 1);
                      scrollTo(0, 0);
                    }
                  },
                  h("small", null, `Xong ngày ${n}`),
                  "Sang ngày " + (n + 1)
                )),
          h("h2", { className: e.plan.batDau ? "an" : null }, "Việc của ngày " + n),
          h(
            "ul",
            { className: "viec" },
            viec.map((v) =>
              h(HangViec, {
                key: v.id,
                v,
                xong: e.plan.xong[v.id],
                tiep: v === tiep,
                khoa: !!(e.plan.xong[v.id] && v.tuDong && !v.can && v.tuDong(e, dem)),
                doi: (co) => {
                  setChon(n);
                  TD.danhDauViec(v.id, co);
                }
              })
            )
          )
        ),
        h(
          "section",
          null,
          soTu >= 20 &&
            saoLuu > 7 &&
            h(
              "p",
              { className: "bao" },
              h("b", null, "Tiến độ đang chỉ nằm trên máy này."),
              " ",
              h("a", { href: "#cai-dat" }, "Tải một bản sao lưu"),
              " để không mất khi trình duyệt dọn dữ liệu."
            ),
          h("h2", null, "Hình dung khi học từ hôm nay"),
          chuDe.map((c) => h("p", { key: c, className: "canh-tu" }, h("b", null, c), NEO_CHU_DE[c][0]))
        )
      )
    );
  }

  /* ---------- Bài giảng kiểu Feynman ---------- */

  function Bai({ id }) {
    useKho();
    const e = TD.doc();
    const q = QUY_CHIEU[id];
    const r = TD.luat(id);
    const ghi = e.plan.ghi[id] ?? {};
    const thieu = TD.chuaPhu(e, id).length;
    const [buoc, setBuoc] = useState(ghi.dat ? 2 : ghi.text ? 1 : 0);
    const dau = useRef(null);
    const lan = useRef(true);

    useEffect(() => {
      if (lan.current) {
        lan.current = false;
        return;
      }
      scrollTo(0, 0);
      dau.current?.focus();
    }, [buoc]);

    const sua = (f) => {
      const m = TD.doc();
      f((m.plan.ghi[id] ??= {}));
      return m;
    };

    const sang = (b) => {
      if (b === 2) TD.luu(sua((g) => (g.dat = [])));
      setBuoc(b);
    };

    const goc = h(
      "div",
      { className: "bai-goc" },
      h("p", { className: "biet" }, q.biet),
      r && h("div", { className: "cong-thuc" }, h("b", null, r.pattern), h("p", null, r.note)),
      h(
        "table",
        { className: "bang" },
        h(
          "thead",
          null,
          h("tr", null, h("th", { scope: "col" }, "Trong game"), h("th", { scope: "col" }, "Trong tiếng Anh"))
        ),
        h(
          "tbody",
          null,
          q.map.map(([a, b]) => h("tr", { key: a }, h("td", null, a), h("td", null, b)))
        )
      ),
      h("pre", { tabIndex: 0 }, h("code", null, q.code)),
      h("div", { className: "bao sai" }, h("b", null, "Chỗ ví dụ này không còn đúng"), h("p", null, q.gay))
    );

    return h(
      "div",
      { className: "trang hep" },
      h("a", { className: "ve", href: "#plan" }, h(Hinh, { ten: "trai", co: 18 }), "Hôm nay"),
      h("h1", null, TD.tenBai(id)),
      h(
        "ol",
        { className: "buoc" },
        ["Hiểu", "Giảng lại", "Soi lỗ hổng"].map((t, i) =>
          h(
            "li",
            {
              key: t,
              "aria-current": i === buoc ? "step" : undefined,
              className: i < buoc ? "qua" : ""
            },
            t
          )
        )
      ),
      buoc === 0 &&
        h(
          "section",
          null,
          h("h2", { tabIndex: -1, ref: dau }, "Bắt đầu từ thứ bạn đã biết"),
          goc,
          h(
            "button",
            { type: "button", className: "nut", onClick: () => sang(1) },
            "Đã hiểu, che bài và tự giảng lại"
          )
        ),
      buoc === 1 &&
        h(
          "section",
          null,
          h("h2", { tabIndex: -1, ref: dau }, q.hoi),
          h(
            "p",
            { className: "nhe" },
            "Bài đã được che. Viết như nói với một bạn dev mới, không dùng thuật ngữ, kết thúc bằng một câu tiếng Anh về game của bạn."
          ),
          h("textarea", {
            rows: 9,
            "aria-label": "Bài giảng của bạn",
            placeholder: "Hình dung bạn đang chạy…",
            value: ghi.text ?? "",
            onChange: (ev) => TD.luu(sua((g) => (g.text = ev.target.value)), false)
          }),
          h(
            "div",
            { className: "hai-nut" },
            h(
              "button",
              { type: "button", className: "nut phu", onClick: () => sang(0) },
              "Bí rồi, xem lại"
            ),
            h(
              "button",
              {
                type: "button",
                className: "nut",
                disabled: (ghi.text ?? "").trim().length < 30,
                onClick: () => sang(2)
              },
              "Soi lỗ hổng"
            )
          )
        ),
      buoc === 2 &&
        h(
          "section",
          null,
          h("h2", { tabIndex: -1, ref: dau }, "Bài giảng của bạn đã nói tới ý nào?"),
          h("blockquote", null, ghi.text),
          h("p", { className: "nhe" }, "Chỉ tích ý đã có trong bài giảng, không tích ý vừa nhớ lại."),
          h(
            "ul",
            { className: "viec y" },
            q.y.map((y, i) =>
              h(
                "li",
                { key: y, className: ghi.dat?.[i] ? "xong" : "" },
                h(
                  "label",
                  null,
                  h(
                    "span",
                    { className: "tich" },
                    h("input", {
                      type: "checkbox",
                      checked: !!ghi.dat?.[i],
                      onChange: (ev) =>
                        TD.luu(
                          sua((g) => {
                            g.dat = Array.isArray(g.dat) ? g.dat.slice() : [];
                            g.dat[i] = ev.target.checked;
                          })
                        )
                    }),
                    h("i", null, h(Hinh, { ten: "tich", co: 16 }))
                  ),
                  h("span", null, y)
                )
              )
            )
          ),
          h(
            "p",
            { role: "status", className: "bao " + (thieu ? "" : "dung") },
            thieu
              ? `Còn ${thieu} ý chưa nói tới. Đọc lại đúng ý đó ở dưới rồi giảng lại.`
              : "Bạn dạy được phần này rồi."
          ),
          thieu
            ? h("button", { type: "button", className: "nut", onClick: () => sang(1) }, "Giảng lại")
            : h(TiepTheo, { man: "#bai" }),
          h("details", { className: "xem-lai" }, h("summary", null, "Xem lại bài"), goc)
        )
    );
  }

  /* ---------- Ôn thẻ ---------- */

  function ViDu({ t }) {
    const i = t.example.toLowerCase().indexOf(t.term.toLowerCase());
    if (i < 0) return t.example;
    return [
      t.example.slice(0, i),
      h("b", { key: 0 }, t.example.slice(i, i + t.term.length)),
      t.example.slice(i + t.term.length)
    ];
  }

  const hanChu = (kc) => (kc === 0 ? "10 phút nữa" : kc === 1 ? "ngày mai" : kc + " ngày nữa");

  function OnThe() {
    const docHang = useCallback(() => {
      const c = TD.theCanHoc(TD.doc());
      return [...c.on, ...c.moi];
    }, []);

    const [hang, setHang] = useState(docHang);
    const [lat, setLat] = useState(false);
    const [xong, setXong] = useState(0);
    const [quen, setQuen] = useState([]);

    const tu = hang[0] ? TD.TU_THEO.get(hang[0]) : null;
    const the = hang[0] ? TD.doc().cards[hang[0]] : null;

    const cham = useCallback(
      (muc) => {
        if (!tu) return;
        TD.chamThe(tu.term, muc);
        setLat(false);
        setHang((prev) => (muc ? prev.slice(1) : [...prev.slice(1), tu.term]));
        if (muc) {
          setXong((x) => x + 1);
        } else {
          setQuen((prev) => (prev.includes(tu.term) ? prev : [...prev, tu.term]));
        }
        if ("speechSynthesis" in window) {
          try {
            window.speechSynthesis.cancel();
          } catch (_) {}
        }
      },
      [tu]
    );

    const phimRef = useRef(null);
    phimRef.current = (ev) => {
      if (!tu || ev.repeat || ev.ctrlKey || ev.metaKey || ev.altKey) return;
      if (ev.target && ev.target.closest("input,textarea,select")) return;
      if (lat && "123".includes(ev.key)) {
        cham(+ev.key - 1);
      } else if (!lat && ev.key === " " && !ev.target.closest("button,a")) {
        ev.preventDefault();
        setLat(true);
      } else if (ev.key === "s" || ev.key === "S") {
        phatChu(tu.term);
      }
    };

    useEffect(() => {
      const onKey = (ev) => phimRef.current(ev);
      addEventListener("keydown", onKey);
      return () => removeEventListener("keydown", onKey);
    }, []);

    // Làm mới thẻ đến hạn khi mở lại màn hình trên điện thoại.
    useEffect(() => {
      const onVis = () => {
        if (document.visibilityState === "visible" && !hang.length) {
          const moi = docHang();
          if (moi.length) setHang(moi);
        }
      };
      document.addEventListener("visibilitychange", onVis);
      return () => document.removeEventListener("visibilitychange", onVis);
    }, [hang.length, docHang]);

    useEffect(() => () => {
      if ("speechSynthesis" in window) {
        try {
          window.speechSynthesis.cancel();
        } catch (_) {}
      }
    }, []);

    if (!tu) {
      const mai = Object.values(TD.doc().cards).filter((c) => c && c.due < Date.now() + 864e5).length;
      return h(
        "div",
        { className: "tap-trung troi ket" },
        h(
          "div",
          { className: "loi" },
          h(
            "svg",
            { viewBox: "0 0 160 150", width: 160, height: 150, "aria-hidden": true, className: "cot xong" },
            khoi(80, 96, 150),
            h(Nguoi, { x: 80, y: 91 })
          ),
          h("h1", null, xong ? `Xong ${xong} thẻ` : "Hết thẻ cho hôm nay"),
          h(
            "p",
            null,
            quen.length
              ? `${quen.length} từ phải gặp lại: ${quen.slice(0, 6).join(", ")}${quen.length > 6 ? "…" : ""}. `
              : "",
            mai ? `Trong 24 giờ tới có ${mai} thẻ đến hạn ôn.` : ""
          )
        ),
        h(
          "div",
          { className: "duoi" },
          h(TiepTheo, { man: "#on" }),
          h(
            "button",
            {
              type: "button",
              className: "nut phu",
              onClick: () => {
                TD.themTu(10);
                setHang(docHang());
                setXong(0);
                setQuen([]);
              }
            },
            "Học thêm 10 từ"
          )
        )
      );
    }

    const nut = (muc, ten) =>
      h(
        "button",
        { type: "button", className: "m" + muc, onClick: () => cham(muc) },
        ten,
        h("small", null, hanChu(TD.khoangOn(the, muc)))
      );

    return h(
      "div",
      { className: "tap-trung troi" },
      h(Thanh, { ra: "#plan", xong, tong: xong + hang.length, nhan: "Thẻ đã xong" }),
      h(
        "article",
        {
          className: "the",
          key: tu.term + lat,
          onClick: () => {
            if (!lat) setLat(true);
          }
        },
        h(
          "div",
          { className: "the-dau" },
          h("span", null, tu.topic, ", ", tu.kind.toLowerCase()),
          h("span", { onClick: (ev) => ev.stopPropagation() }, h(Loa, { chu: tu.term }))
        ),
        h("p", { className: "tu" + (tu.term.length > 14 ? " dai-chu" : ""), lang: "en" }, tu.term),
        lat
          ? h(
              React.Fragment,
              null,
              h("p", { className: "nghia" }, tu.meaning),
              h("p", { className: "vi-du", lang: "en" }, h(ViDu, { t: tu })),
              h(
                "p",
                { className: "neo" },
                h("b", null, NEO_TU[tu.term] ? "Neo game: " : "Bối cảnh: "),
                NEO_TU[tu.term] ?? NEO_CHU_DE[tu.topic][0]
              )
            )
          : h("p", { className: "nhe nhac" }, "Nói thử nghĩa của từ này rồi hãy lật.")
      ),
      lat
        ? h("div", { className: "cham" }, nut(0, "Quên"), nut(1, "Khó"), nut(2, "Nhớ"))
        : h(
            "div",
            { className: "cham mot" },
            h("button", { type: "button", className: "m2", onClick: () => setLat(true) }, "Lật thẻ")
          )
    );
  }

  /* ---------- Bài tập ngữ pháp ---------- */

  function BaiTap({ id }) {
    const r = TD.luat(id);
    const cau = r.exercises;
    const [tra, setTra] = useState(() => {
      const saved = TD.doc().grammarWork?.[id];
      return Array.isArray(saved) ? saved.slice(0, cau.length) : [];
    });
    const [i, setI] = useState(tra.length);
    const [go, setGo] = useState("");

    const luu = (t) => {
      const e = TD.doc();
      e.grammarWork = { ...e.grammarWork, [id]: t };
      TD.luu(e, t.length > 0);
      setTra(t);
    };

    const dung = tra.filter((t, k) => cau[k] && TD.giong(t, cau[k][1])).length;
    const da = tra[i] !== undefined;
    const c = cau[i];

    if (!c) {
      return h(
        "div",
        { className: "tap-trung" },
        h(Thanh, { ra: "#plan", xong: i, tong: cau.length, nhan: "Câu đã làm" }),
        h(
          "div",
          { className: "trang hep" },
          h("h1", null, `Đúng ${dung}/${cau.length}`),
          h(
            "p",
            null,
            r.title,
            ". ",
            h("a", { href: "#bai?topic=" + id }, dung < cau.length ? "Xem lại bài giảng" : "Mở bài giảng")
          ),
          h(TiepTheo, { man: "#bai-tap" }),
          h(
            "ol",
            { className: "chua" },
            cau.map(([de, dap, , vi], k) =>
              h(
                "li",
                { key: id + "-" + k },
                h("p", { lang: "en" }, de.split("___")[0], h("b", null, dap), de.split("___")[1]),
                !TD.giong(tra[k], dap) && h("p", { className: "chu-sai" }, "Bạn điền: ", tra[k]),
                h("p", { className: "nhe" }, vi)
              )
            )
          ),
          h(
            "button",
            {
              type: "button",
              className: "nut phu",
              onClick: () => {
                luu([]);
                setGo("");
                setI(0);
              }
            },
            "Làm lại"
          )
        )
      );
    }

    const [truoc, sau] = c[0].split("___");
    const ok = da && TD.giong(tra[i], c[1]);

    return h(
      "div",
      { className: "tap-trung" },
      h(Thanh, { ra: "#plan", xong: i, tong: cau.length, nhan: "Câu đã làm" }),
      h(
        "form",
        {
          className: "trang hep lam",
          onSubmit: (ev) => {
            ev.preventDefault();
            if (da) {
              setGo("");
              setI(i + 1);
            } else if (go.trim()) {
              luu([...tra, go.trim()]);
            }
          }
        },
        h("p", { className: "nhe" }, r.title, ": ", r.pattern),
        h("p", { className: "de", lang: "en" }, truoc, h("span", { className: "trong" }, da ? c[1] : ""), sau),
        h(
          "label",
          { className: "o" },
          "Gợi ý: " + c[2],
          h("input", {
            key: i,
            lang: "en",
            autoFocus: true,
            autoComplete: "off",
            autoCapitalize: "off",
            spellCheck: false,
            value: da ? tra[i] : go,
            readOnly: da,
            placeholder: "Điền từ còn thiếu",
            onChange: (ev) => setGo(ev.target.value)
          })
        ),
        h(
          "div",
          { role: "status" },
          da &&
            h(
              "div",
              { className: "bao " + (ok ? "dung" : "sai") },
              h("b", null, ok ? "Chính xác" : "Đáp án đúng: " + c[1]),
              h("p", null, c[3])
            )
        ),
        h(
          "div",
          { className: "duoi" },
          h(
            "button",
            { type: "submit", className: "nut", disabled: !da && !go.trim() },
            da ? (i + 1 === cau.length ? "Xem kết quả" : "Câu tiếp") : "Kiểm tra"
          )
        )
      )
    );
  }

  /* ---------- Học: thẻ hôm nay, kho từ, ngữ pháp ---------- */

  const khongDau = (s) =>
    String(s ?? "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/gi, "d")
      .toLowerCase();

  function KhoTu({ e }) {
    const [tim, setTim] = useState("");
    const [chuDe, setChuDe] = useState("");
    const [so, setSo] = useState(30);
    const m = khongDau(tim);

    const kq = useMemo(
      () =>
        KHO.tu.filter(
          (t) => (!chuDe || t.topic === chuDe) && khongDau(t.term + " " + t.meaning).includes(m)
        ),
      [chuDe, m]
    );

    const danhSachChuDe = useMemo(() => [...new Set(KHO.tu.map((t) => t.topic))], []);

    return h(
      "section",
      null,
      h(
        "div",
        { className: "loc" },
        h(
          "label",
          { className: "o-tim" },
          h(Hinh, { ten: "tim", co: 20 }),
          h("input", {
            type: "search",
            "aria-label": "Tìm từ tiếng Anh hoặc nghĩa",
            placeholder: "Tìm từ hoặc nghĩa",
            value: tim,
            onChange: (ev) => {
              setTim(ev.target.value);
              setSo(30);
            }
          })
        ),
        h(
          "select",
          {
            "aria-label": "Chủ đề",
            value: chuDe,
            onChange: (ev) => {
              setChuDe(ev.target.value);
              setSo(30);
            }
          },
          h("option", { value: "" }, "Mọi chủ đề"),
          danhSachChuDe.map((t) => h("option", { key: t }, t))
        )
      ),
      h(
        "p",
        { className: "nhe", "aria-live": "polite" },
        kq.length ? kq.length + " từ" : "Không có từ nào khớp. Thử gõ ngắn hơn hoặc bỏ lọc chủ đề."
      ),
      h(
        "ul",
        { className: "tu-ds" },
        kq.slice(0, so).map((t) => {
          const c = e.cards[t.term];
          const tt = !c ? "" : c.interval >= 7 ? "Đã chắc" : c.interval ? "Đang nhớ" : "Hay quên";
          return h(
            "li",
            { key: t.term },
            h("div", null, h("b", { lang: "en" }, t.term), h("span", null, t.meaning), h("small", { lang: "en" }, t.example)),
            tt && h("em", { className: tt === "Hay quên" ? "chu-sai" : "chu-dung" }, tt),
            h(Loa, { chu: t.term })
          );
        })
      ),
      kq.length > so &&
        h("button", { type: "button", className: "nut phu", onClick: () => setSo(so + 60) }, "Xem thêm")
    );
  }

  const NguPhap = ({ e }) =>
    h(
      "section",
      null,
      TD.CAP.map((cap) =>
        h(
          React.Fragment,
          { key: cap },
          h("h2", null, cap),
          h(
            "ul",
            { className: "hang-ds" },
            KHO.nguPhap
              .filter((r) => r.level === cap)
              .map((r) => {
                const b = TD.baiTap(e, r.id);
                return h(
                  "li",
                  { key: r.id },
                  h(
                    "a",
                    { href: "#bai?topic=" + r.id },
                    h("span", null, r.title, h("small", null, r.pattern))
                  ),
                  h(
                    "a",
                    {
                      className: "nho" + (b.xong ? (b.sai ? " chu-sai" : " chu-dung") : ""),
                      href: "#bai-tap?topic=" + r.id
                    },
                    b.xong ? `Đúng ${b.dung}/${b.tong}` : "Bài tập"
                  )
                );
              })
          )
        )
      )
    );

  function Hoc({ muc }) {
    useKho();
    const e = TD.doc();
    const { on, moi } = TD.theCanHoc(e);
    const co = on.length + moi.length;
    const np = muc === "ngu-phap";

    return h(
      "div",
      { className: "trang" },
      h("h1", null, "Học"),
      h(
        "section",
        { className: "tam troi" },
        h(
          "div",
          null,
          h(
            "h2",
            null,
            co
              ? [moi.length && `${moi.length} từ mới`, on.length && `${on.length} thẻ đến hạn ôn`]
                  .filter(Boolean)
                  .join(" và ")
              : "Hết thẻ cho hôm nay"
          ),
          h("p", null, `Đã gặp ${Object.keys(e.cards).length} trên ${KHO.tu.length} từ.`)
        ),
        h("a", { className: "nut", href: "#on" }, co ? "Học thẻ" : "Học thêm")
      ),
      h(
        "nav",
        { className: "doan", "aria-label": "Phần học" },
        h("a", { href: "#learn", "aria-current": np ? undefined : "page" }, "Kho từ"),
        h("a", { href: "#learn?muc=ngu-phap", "aria-current": np ? "page" : undefined }, "Ngữ pháp")
      ),
      np ? h(NguPhap, { e }) : h(KhoTu, { e })
    );
  }

  window.GD = {
    h, useKho, di, lau, ngayVN, Hinh, Dai, Loa, Thanh, TiepTheo, khoi,
    OThongTin, luuThongTin, HomNay, Bai, OnThe, BaiTap, Hoc
  };
})();
