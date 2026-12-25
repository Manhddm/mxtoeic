(function () {
  "use strict";

  var Tram = window.TramTOEIC;
  var h = Tram.UI.h;

  function ProgressBar(props) {
    var done = Number(props.done) || 0;
    var total = Number(props.total) || 0;
    var pct = total > 0 ? Math.min(100, Math.max(0, (done / total) * 100)) : 0;

    return h(
      "div",
      {
        className: "st-progress",
        role: "progressbar",
        "aria-label": props.label || "Tiến độ học",
        "aria-valuemin": 0,
        "aria-valuemax": total || 1,
        "aria-valuenow": Math.min(done, total || 1)
      },
      h("span", { style: { width: pct + "%" } })
    );
  }

  Tram.Components.ProgressBar = ProgressBar;
})();
