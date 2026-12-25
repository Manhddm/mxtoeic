// Cho phép học khi mất mạng. Mỗi lần phát hành: tăng BAN và ?v= trong trang HTML (kiem-tra.js soát hai nơi khớp nhau).
const BAN = "6";
const VO = ["app.css", "thu-vien.js", "quy-chieu.js", "du-lieu.js", "tien-do.js", "giao-dien.js", "luyen-de.js", "ung-dung.js", "favicon.svg", "icon-180.png", "icon-192.png", "icon-512.png", "manifest.webmanifest"];
const TRANG = "./Tr%E1%BA%A1m_Toeic.html";
const KHO_VO = "mx-vo-" + BAN;
const KHO_MEDIA = "mx-media";
const KHO_CHU = "mx-chu";

self.addEventListener("install", (ev) => {
  ev.waitUntil(
    caches
      .open(KHO_VO)
      .then((c) =>
        c.addAll([TRANG, ...VO.map((f) => `./${f}?v=${BAN}`)].map((u) => new Request(u, { cache: "reload" })))
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (ev) => {
  ev.waitUntil(
    caches
      .keys()
      .then((ds) => Promise.all(ds.filter((k) => k.startsWith("mx-vo-") && k !== KHO_VO).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Lấy từ kho, chưa có thì tải rồi cất.
async function cat(ten, yeuCau) {
  const kho = await caches.open(ten);
  const co = await kho.match(yeuCau);
  if (co) return co;
  const moi = await fetch(yeuCau);
  if (moi.status === 200 || moi.type === "opaque") await kho.put(yeuCau, moi.clone());
  return moi;
}

// Trình phát âm thanh (nhất là Safari) đòi từng khúc file, nên phải tự cắt từ bản đã lưu.
async function media(req) {
  let du;
  try {
    du = await cat(KHO_MEDIA, req.url);
  } catch (_) {
    return new Response("Offline", { status: 503, statusText: "Offline" });
  }
  const m = /bytes=(\d+)-(\d*)/.exec(req.headers.get("range") ?? "");
  if (!m || du.status !== 200) return du;
  const b = await du.arrayBuffer();
  const dau = +m[1];
  const cuoi = m[2] ? Math.min(+m[2], b.byteLength - 1) : b.byteLength - 1;
  if (dau >= b.byteLength) {
    return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${b.byteLength}` } });
  }
  return new Response(b.slice(dau, cuoi + 1), {
    status: 206,
    headers: {
      "Content-Type": du.headers.get("Content-Type") ?? "audio/wav",
      "Content-Length": cuoi - dau + 1,
      "Content-Range": `bytes ${dau}-${cuoi}/${b.byteLength}`,
      "Accept-Ranges": "bytes"
    }
  });
}

self.addEventListener("fetch", (ev) => {
  const u = new URL(ev.request.url);
  if (ev.request.method !== "GET") return;
  if (u.hostname === "fonts.googleapis.com" || u.hostname === "fonts.gstatic.com") {
    return ev.respondWith(cat(KHO_CHU, ev.request).catch(() => new Response("", { status: 503 })));
  }
  if (u.origin !== location.origin || !u.pathname.startsWith(new URL("./", location).pathname)) return;
  if (ev.request.mode === "navigate") {
    return ev.respondWith(fetch(ev.request).catch(async () => (await caches.match(TRANG)) ?? Response.error()));
  }
  if (u.pathname.includes("/media/")) return ev.respondWith(media(ev.request));
  ev.respondWith(caches.match(ev.request, { ignoreSearch: !u.search }).then((co) => co ?? fetch(ev.request)));
});
