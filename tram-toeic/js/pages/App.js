(function () {
  "use strict";

  var Tram = window.TramTOEIC;
  var React = Tram.UI.React;
  var ReactDOM = Tram.UI.ReactDOM;
  var h = Tram.UI.h;

  var Icon = Tram.Components.Icon;
  var ErrorBoundary = Tram.Components.ErrorBoundary;

  var router = Tram.Core.router;
  var storage = Tram.Core.storage;
  var formatDateVN = Tram.Core.formatDateVN;

  var HomePage = Tram.Pages.HomePage;
  var StudyPage = Tram.Pages.StudyPage;
  var LookupPage = Tram.Pages.LookupPage;
  var ExamPage = Tram.Pages.ExamPage;
  var DictationPage = Tram.Pages.DictationPage;

  function App(props) {
    var userId = props.userId || null;

    var routeState = React.useState(router.parseHash);
    var route = routeState[0];
    var setRoute = routeState[1];

    // Offline mode is immediately ready (no artificial loading flash).
    var readyState = React.useState(!userId);
    var ready = readyState[0];
    var setReady = readyState[1];

    var menuState = React.useState(false);
    var menuOpen = menuState[0];
    var setMenuOpen = menuState[1];

    var statusState = React.useState("Đã lưu trên thiết bị");
    var saveStatus = statusState[0];
    var setSaveStatus = statusState[1];

    var statsState = React.useState(storage.getStudyStats);
    var stats = statsState[0];
    var setStats = statsState[1];

    var dateState = React.useState(function () {
      return formatDateVN();
    });
    var todayLabel = dateState[0];
    var setTodayLabel = dateState[1];

    React.useEffect(
      function () {
        function onHashChange() {
          setRoute(router.parseHash());
          setMenuOpen(false);
          window.scrollTo(0, 0);
        }

        function refreshStats() {
          setStats(storage.getStudyStats());
          setTodayLabel(formatDateVN());
        }

        refreshStats();

        var mounted = true;
        var cleanupSync = null;
        if (userId) {
          storage
            .initOptionalCloudSync(userId, setSaveStatus)
            .then(function (fn) {
              if (mounted) {
                cleanupSync = fn;
                refreshStats();
                setReady(true);
              } else {
                fn();
              }
            })
            .catch(function () {
              if (mounted) setReady(true);
            });
        }

        window.addEventListener("hashchange", onHashChange);
        window.addEventListener(storage.EVENTS.studyUpdate, refreshStats);
        window.addEventListener("focus", refreshStats);

        return function () {
          mounted = false;
          if (cleanupSync) cleanupSync();
          window.removeEventListener("hashchange", onHashChange);
          window.removeEventListener(storage.EVENTS.studyUpdate, refreshStats);
          window.removeEventListener("focus", refreshStats);
        };
      },
      [userId]
    );

    React.useEffect(
      function () {
        var found = router.ROUTES.find(function (r) {
          return r.page === route.page;
        });
        document.title = (found ? found.label : "Tổng quan") + " · Trạm TOEIC";
      },
      [route.page]
    );

    // Lock body scroll and listen for Escape while mobile drawer is open.
    React.useEffect(
      function () {
        if (!menuOpen) return;
        var prevOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        function onKeyDown(event) {
          if (event.key === "Escape") setMenuOpen(false);
        }
        window.addEventListener("keydown", onKeyDown);
        return function () {
          document.body.style.overflow = prevOverflow;
          window.removeEventListener("keydown", onKeyDown);
        };
      },
      [menuOpen]
    );

    var currentRoute =
      router.ROUTES.find(function (r) {
        return r.page === route.page;
      }) || router.ROUTES[0];

    function renderNavLink(item) {
      var isActive = route.page === item.page;
      return h(
        "a",
        {
          key: item.page,
          href: "#" + item.page,
          onClick: function () {
            setMenuOpen(false);
          },
          className: isActive ? "active" : "",
          "aria-current": isActive ? "page" : undefined
        },
        h(Icon, { name: item.icon }),
        item.label
      );
    }

    var pageView;
    if (route.page === "home") {
      pageView = h(HomePage, stats);
    } else if (!ready) {
      pageView = h("p", { role: "status" }, "Đang mở tiến độ học…");
    } else if (route.page === "learn") {
      pageView = h(StudyPage, { key: "learn-" + route.topic, topic: route.topic });
    } else if (route.page === "lookup") {
      pageView = h(LookupPage, { key: "lookup-" + route.topic, topic: route.topic });
    } else if (route.page === "dictation") {
      pageView = h(DictationPage, null);
    } else {
      pageView = h(ExamPage, { key: route.page, page: route.page, navigate: router.navigateTo });
    }

    return h(
      "div",
      { className: "layout" },
      h(
        "a",
        {
          href: "#main-content",
          className: "skip-nav",
          onClick: function (event) {
            event.preventDefault();
            var main = document.getElementById("main-content");
            if (main) main.focus();
          }
        },
        "Đến nội dung"
      ),
      h("button", {
        type: "button",
        className: "drawer-overlay" + (menuOpen ? " open" : ""),
        "aria-label": "Đóng menu",
        "aria-hidden": !menuOpen,
        tabIndex: menuOpen ? 0 : -1,
        onClick: function () {
          setMenuOpen(false);
        }
      }),
      h(
        "aside",
        { className: "sidebar" + (menuOpen ? " open" : "") },
        h(
          "div",
          { className: "sidebar-head" },
          h(
            "a",
            {
              href: "#home",
              className: "brand",
              "aria-label": "Trạm TOEIC, trang tổng quan",
              onClick: function () {
                setMenuOpen(false);
              }
            },
            h("span", { className: "brand-mark" }, h(Icon, { name: "book", size: 26 })),
            h("span", null, "Trạm ", h("b", null, "TOEIC"))
          ),
          h(
            "button",
            {
              type: "button",
              className: "sidebar-close",
              "aria-label": "Đóng menu",
              onClick: function () {
                setMenuOpen(false);
              }
            },
            h(Icon, { name: "close", size: 20 })
          )
        ),
        h(
          "nav",
          { "aria-label": "Điều hướng chính" },
          h("div", { className: "nav-items" }, router.ROUTES.slice(0, 5).map(renderNavLink)),
          h("div", { className: "nav-sep" }),
          h("div", { className: "nav-items" }, router.ROUTES.slice(5).map(renderNavLink))
        ),
        h(
          "div",
          { className: "side-foot" },
          h(
            "div",
            { className: "goal-side" },
            h(Icon, { name: "target", size: 23 }),
            h(
              "div",
              null,
              h("small", null, "Mục tiêu của bạn"),
              h("strong", null, "600 điểm")
            )
          ),
          h("div", { className: "save-status" }, h("span", null), saveStatus)
        )
      ),
      h(
        "div",
        { className: "right-layout" },
        h(
          "header",
          { className: "topbar" },
          h(
            "div",
            null,
            h(
              "button",
              {
                type: "button",
                className: "mobile-toggle",
                onClick: function () {
                  setMenuOpen(function (open) {
                    return !open;
                  });
                },
                "aria-expanded": menuOpen,
                "aria-label": "Mở menu"
              },
              h(Icon, { name: "menu" })
            ),
            h("span", { className: "crumb-brand" }, "Trạm TOEIC"),
            h("span", { className: "crumb-slash" }, "/"),
            h("b", null, currentRoute.label)
          ),
          h(
            "span",
            { className: "top-date" },
            h(Icon, { name: "calendar", size: 17 }),
            todayLabel
          )
        ),
        h(
          "main",
          { id: "main-content", tabIndex: -1, className: "content-shell" },
          h(ErrorBoundary, { key: route.page }, pageView)
        )
      )
    );
  }

  Tram.Pages.App = App;

  var rootEl = document.getElementById("root");
  if (rootEl) {
    ReactDOM.createRoot(rootEl).render(h(App, null));
  }
})();
