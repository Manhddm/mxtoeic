(function () {
  "use strict";

  var Tram = window.TramTOEIC;
  var h = Tram.UI.h;
  var Icon = Tram.Components.Icon;

  var PRACTICE_PATHS = [
    {
      icon: "cards",
      name: "Từ vựng",
      action: "Học flashcard",
      desc: "Học 20 từ mới theo chủ đề và ôn lại những từ sắp quên.",
      style: "green",
      page: "learn"
    },
    {
      icon: "grammar",
      name: "Ngữ pháp",
      action: "Làm bài điền từ",
      desc: "Điền từ vào câu và xem lời giải thích bằng tiếng Việt.",
      style: "yellow",
      page: "learn",
      topic: "grammar"
    },
    {
      icon: "headphones",
      name: "Luyện đề",
      action: "Chọn đề luyện",
      desc: "Làm đề đủ 7 phần hoặc luyện riêng từng phần theo nhịp của bạn.",
      style: "blue",
      page: "exams"
    }
  ];

  function HomePage(props) {
    var today = props.today || 0;
    var streak = props.streak || 0;
    var total = props.total || 0;

    return h(
      "div",
      { className: "home-view" },
      h(
        "section",
        { className: "hero-panel" },
        h(
          "div",
          { className: "hero-copy" },
          h(
            "div",
            { className: "hero-tag" },
            h("span", null),
            " Listening & Reading"
          ),
          h(
            "h1",
            null,
            "Chinh phục",
            h("br", null),
            h("em", null, "TOEIC 600")
          ),
          h(
            "p",
            null,
            "Học từ mỗi ngày, nắm chắc ngữ pháp và luyện đề theo cấu trúc bài thi."
          ),
          h(
            "a",
            { className: "hero-button", href: "#learn" },
            h(Icon, { name: "play", size: 16 }),
            today ? "Tiếp tục học" : "Vào học hôm nay"
          )
        ),
        h(
          "div",
          { className: "hero-visual" },
          h("img", {
            src: "./study-desk.webp",
            alt: "Tai nghe xanh và sổ tay học tiếng Anh trên bàn học",
            fetchPriority: "high"
          })
        )
      ),
      h(
        "div",
        { className: "daily-strip" },
        h(
          "div",
          { className: "daily-stat" },
          h("span", { className: "stat-img" }, h(Icon, { name: "cards" })),
          h(
            "div",
            null,
            h("small", null, "Từ mới hôm nay"),
            h("strong", null, today, h("i", null, " / 20 từ"))
          )
        ),
        h(
          "div",
          { className: "daily-stat" },
          h("span", { className: "stat-img" }, h(Icon, { name: "calendar" })),
          h(
            "div",
            null,
            h("small", null, "Chuỗi ngày học"),
            h("strong", null, streak, h("i", null, " ngày"))
          )
        ),
        h(
          "div",
          { className: "daily-stat" },
          h("span", { className: "stat-img" }, h(Icon, { name: "book" })),
          h(
            "div",
            null,
            h("small", null, "Từ đã học"),
            h("strong", null, total, h("i", null, " từ"))
          )
        )
      ),
      h(
        "section",
        { className: "home-paths" },
        h("h2", null, "Góc luyện tập"),
        h(
          "div",
          { className: "path-grid" },
          PRACTICE_PATHS.map(function (item) {
            return h(
              "article",
              { key: item.name, className: "path-card " + item.style },
              h(
                "span",
                { className: "path-icon" },
                h(Icon, { name: item.icon, size: 25 })
              ),
              h("h3", null, item.name),
              h("p", null, item.desc),
              h(
                "a",
                {
                  href: "#" + item.page + (item.topic ? "?topic=" + item.topic : "")
                },
                item.action
              )
            );
          })
        )
      ),
      h(
        "section",
        { className: "after-practice" },
        h(
          "div",
          null,
          h(Icon, { name: "mistakes", size: 24 }),
          h(
            "div",
            null,
            h("h3", null, "Ôn lại sau mỗi đề"),
            h("p", null, "Đối chiếu toàn bộ đáp án hoặc tập trung vào những câu đã sai.")
          )
        ),
        h("a", { href: "#history" }, "Xem lịch sử")
      )
    );
  }

  Tram.Pages.HomePage = HomePage;
})();
