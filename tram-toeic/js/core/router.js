(function () {
  "use strict";

  var Tram = (window.TramTOEIC = window.TramTOEIC || { Core: {}, Data: {}, Components: {}, Pages: {} });

  var ROUTES = [
    { page: "home", label: "Tổng quan", icon: "home" },
    { page: "learn", label: "Học hôm nay", icon: "cards" },
    { page: "lookup", label: "Tra cứu", icon: "lookup" },
    { page: "exams", label: "Luyện đề", icon: "headphones" },
    { page: "dictation", label: "Nghe chép chính tả", icon: "pen" },
    { page: "mistakes", label: "Sổ câu sai", icon: "mistakes" },
    { page: "history", label: "Lịch sử làm bài", icon: "history" }
  ];

  function parseHash() {
    var raw = window.location.hash ? window.location.hash.slice(1) : "";
    var parts = raw.split("?");
    var pageId = parts[0];
    var query = parts[1] || "";
    var found = ROUTES.find(function (route) {
      return route.page === pageId;
    });
    var params = new URLSearchParams(query);
    return {
      page: found ? found.page : "home",
      topic: params.get("topic") || ""
    };
  }

  function navigateTo(page, topic) {
    var valid = ROUTES.some(function (route) {
      return route.page === page;
    });
    var target = valid ? page : "home";
    window.location.hash = target + (topic ? "?topic=" + encodeURIComponent(topic) : "");
  }

  Tram.Core.router = {
    ROUTES: ROUTES,
    parseHash: parseHash,
    navigateTo: navigateTo
  };
})();
