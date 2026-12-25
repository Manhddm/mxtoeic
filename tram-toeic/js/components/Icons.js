(function () {
  "use strict";

  var Tram = window.TramTOEIC;
  var h = Tram.UI.h;
  var Fragment = Tram.UI.Fragment;

  var ICON_PATHS = {
    book: h(
      Fragment,
      null,
      h("path", { d: "M3 5.5c4-1.5 7-1 9 1.2 2-2.2 5-2.7 9-1.2v14c-4-1.6-7-1.1-9 .7-2-1.8-5-2.3-9-.7z" }),
      h("path", { d: "M12 7v13" })
    ),
    home: h(
      Fragment,
      null,
      h("rect", { x: "3.5", y: "3.5", width: "7", height: "7", rx: "1.5" }),
      h("rect", { x: "14", y: "3.5", width: "6.5", height: "7", rx: "1.5" }),
      h("rect", { x: "3.5", y: "14", width: "7", height: "6.5", rx: "1.5" }),
      h("rect", { x: "14", y: "14", width: "6.5", height: "6.5", rx: "1.5" })
    ),
    cards: h(
      Fragment,
      null,
      h("path", { d: "m4 7 1.1-3.8L18 5.5" }),
      h("rect", { x: "3", y: "8", width: "18", height: "13", rx: "2" }),
      h("path", { d: "M7 13h7m-7 4h4" })
    ),
    lookup: h(
      Fragment,
      null,
      h("circle", { cx: "10", cy: "10", r: "6" }),
      h("path", { d: "m15 15 5.5 5.5" })
    ),
    exams: h(
      Fragment,
      null,
      h("path", { d: "M5 4h14v17H5z" }),
      h("path", { d: "M9 9h6m-6 4h6m-6 4h4" })
    ),
    mistakes: h(
      Fragment,
      null,
      h("path", { d: "M5 3.5h14v17l-7-4-7 4z" }),
      h("path", { d: "M9 8.5h6" })
    ),
    history: h(
      Fragment,
      null,
      h("path", { d: "M3 11a9 9 0 1 1 1.9 6M3 5.5v6h6" }),
      h("path", { d: "M12 7v5l3.5 2" })
    ),
    calendar: h(
      Fragment,
      null,
      h("rect", { x: "3", y: "5", width: "18", height: "16", rx: "2" }),
      h("path", { d: "M7.5 3v4m9-4v4M3 10h18m-13 5h3" })
    ),
    target: h(
      Fragment,
      null,
      h("circle", { cx: "12", cy: "12", r: "8.5" }),
      h("circle", { cx: "12", cy: "12", r: "4.6" }),
      h("circle", { cx: "12", cy: "12", r: "1" })
    ),
    grammar: h("path", { d: "M4 18 9 5l5 13m-8.2-4h6.5m2.5 7 2.2-4 4.3-4.2 2 2-4.3 4.2z" }),
    headphones: h(
      Fragment,
      null,
      h("path", { d: "M3 14v-3a9 9 0 0 1 18 0v3" }),
      h("rect", { x: "3", y: "12", width: "4.5", height: "8", rx: "2" }),
      h("rect", { x: "16.5", y: "12", width: "4.5", height: "8", rx: "2" })
    ),
    play: h("path", { d: "m8 4 12 8-12 8z", fill: "currentColor", stroke: "none" }),
    menu: h("path", { d: "M3 6h18M3 12h18M3 18h18" }),
    check: h("path", { d: "m4 12 5 5L20 6" }),
    bars: h("path", { d: "M5 20V12m7 8V4m7 16V8" }),
    clock: h(
      Fragment,
      null,
      h("circle", { cx: "12", cy: "12", r: "9" }),
      h("path", { d: "M12 6v6l4 2" })
    ),
    pen: h("path", { d: "m4 20 1-5L16 4l4 4L9 19zM14 6l4 4" }),
    layers: h("path", { d: "m3 8 9-5 9 5-9 5zM3 12l9 5 9-5M3 16l9 5 9-5" }),
    audio: h("path", { d: "M3 10h4l5-4v12l-5-4H3zM15 8a6 6 0 0 1 0 8M18 5a10 10 0 0 1 0 14" }),
    close: h("path", { d: "M6 6l12 12M18 6 6 18" }),
    trash: h(
      Fragment,
      null,
      h("path", { d: "M4 7h16" }),
      h("path", { d: "M9 7V4h6v3" }),
      h("path", { d: "M6 7l1 13h10l1-13" })
    )
  };

  function Icon(props) {
    var name = props.name;
    var size = props.size || 20;
    return h(
      "svg",
      {
        "aria-hidden": "true",
        className: props.className || undefined,
        style: props.style,
        width: size,
        height: size,
        viewBox: "0 0 24 24",
        fill: "none",
        stroke: "currentColor",
        strokeWidth: "1.7",
        strokeLinecap: "round",
        strokeLinejoin: "round"
      },
      ICON_PATHS[name] || null
    );
  }

  Tram.Components.Icon = Icon;
})();
