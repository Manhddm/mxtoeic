(function () {
  "use strict";

  var Tram = window.TramTOEIC;
  var React = Tram.UI.React;
  var h = Tram.UI.h;

  var Icon = Tram.Components.Icon;
  var SpeechButton = Tram.Components.SpeechButton;

  var normalizeText = Tram.Core.normalizeText;
  var vocab = Tram.Data.vocab;
  var grammar = Tram.Data.grammar;

  var PAGE_SIZE = 10;

  function EmptyLookup(props) {
    return h(
      "div",
      { className: "st-empty" },
      h(Icon, { name: "lookup", size: 25 }),
      h("h3", null, "Chưa tìm thấy kết quả"),
      h("p", null, "Hãy thử từ khóa ngắn hơn hoặc đổi bộ lọc."),
      h(
        "button",
        { type: "button", className: "st-outline", onClick: props.clear },
        "Xóa bộ lọc"
      )
    );
  }

  function LookupPage(props) {
    var topic = props.topic || "";
    var matchedRule = topic ? grammar.findGrammarRuleByTopic(topic) : undefined;
    var hasWordMatch = topic
      ? vocab.items.some(function (item) {
          return normalizeText(item.topic + " " + item.term + " " + item.meaning).indexOf(
            normalizeText(topic)
          ) !== -1;
        })
      : false;

    var guideState = React.useState(!!(topic && !matchedRule && !hasWordMatch));
    var showGuide = guideState[0];
    var setShowGuide = guideState[1];

    var guideInfo = React.useMemo(
      function () {
        return topic ? grammar.findStudyGuide(topic) : null;
      },
      [topic]
    );

    var tabState = React.useState(matchedRule ? "grammar" : "words");
    var tab = tabState[0];
    var setTab = tabState[1];

    var queryState = React.useState(matchedRule ? matchedRule.title : showGuide ? "" : topic);
    var query = queryState[0];
    var setQuery = queryState[1];

    var topicFilterState = React.useState("");
    var topicFilter = topicFilterState[0];
    var setTopicFilter = topicFilterState[1];

    var levelFilterState = React.useState("");
    var levelFilter = levelFilterState[0];
    var setLevelFilter = levelFilterState[1];

    var pageState = React.useState(0);
    var page = pageState[0];
    var setPage = pageState[1];

    var expandedState = React.useState(matchedRule ? matchedRule.id : "");
    var expandedId = expandedState[0];
    var setExpandedId = expandedState[1];

    var normQuery = normalizeText(query);

    var filteredWords = React.useMemo(
      function () {
        return vocab.items.filter(function (item) {
          if (topicFilter && topicFilter !== item.topic) return false;
          if (levelFilter && levelFilter !== item.level) return false;
          return normalizeText(item.term + " " + item.meaning + " " + item.topic).indexOf(normQuery) !== -1;
        });
      },
      [topicFilter, levelFilter, normQuery]
    );

    var filteredRules = React.useMemo(
      function () {
        return grammar.rules.filter(function (rule) {
          if (levelFilter && levelFilter !== rule.level) return false;
          return normalizeText(rule.title + " " + rule.note + " " + rule.pattern).indexOf(normQuery) !== -1;
        });
      },
      [levelFilter, normQuery]
    );

    var totalResults = tab === "words" ? filteredWords.length : filteredRules.length;
    var maxPage = Math.max(0, Math.ceil(totalResults / PAGE_SIZE) - 1);
    var safePage = Math.min(page, maxPage);

    function clearFilters() {
      setQuery("");
      setTopicFilter("");
      setLevelFilter("");
      setPage(0);
      setShowGuide(false);
    }

    function switchTab(nextTab) {
      setTab(nextTab);
      clearFilters();
    }

    return h(
      "div",
      { className: "st-view" },
      h(
        "header",
        { className: "st-heading" },
        h("h1", null, "Tra cứu"),
        h("p", null, "Tìm từ vựng Anh – Việt và các cấu trúc ngữ pháp cho lộ trình TOEIC 600.")
      ),
      showGuide && guideInfo
        ? h(
            "aside",
            { className: "st-rule-summary" },
            h("strong", null, topic),
            h("p", null, guideInfo.text),
            h(
              "div",
              { className: "st-guide-links" },
              guideInfo.rules.map(function (r) {
                return h(
                  "a",
                  { key: r.id, href: "#learn?topic=" + encodeURIComponent(r.id) },
                  r.title
                );
              })
            )
          )
        : null,
      h(
        "div",
        { className: "st-tabs" },
        h(
          "button",
          {
            type: "button",
            "aria-pressed": tab === "words",
            onClick: function () {
              switchTab("words");
            }
          },
          h(Icon, { name: "book" }),
          " Từ vựng ",
          h("span", null, vocab.items.length)
        ),
        h(
          "button",
          {
            type: "button",
            "aria-pressed": tab === "grammar",
            onClick: function () {
              switchTab("grammar");
            }
          },
          h(Icon, { name: "grammar" }),
          " Ngữ pháp ",
          h("span", null, grammar.rules.length)
        )
      ),
      h(
        "section",
        { className: "st-panel st-lookup" },
        h(
          "div",
          { className: "st-filters" },
          h(
            "label",
            { className: "st-search" },
            h(Icon, { name: "lookup", size: 19 }),
            h("input", {
              "aria-label": "Từ khóa tra cứu",
              type: "search",
              value: query,
              placeholder:
                tab === "words"
                  ? "Tìm từ tiếng Anh, nghĩa tiếng Việt hoặc chủ đề"
                  : "Tìm tên cấu trúc, công thức hoặc từ khóa",
              onChange: function (event) {
                setQuery(event.target.value);
                setPage(0);
              }
            })
          ),
          tab === "words"
            ? h(
                "select",
                {
                  "aria-label": "Lọc chủ đề",
                  value: topicFilter,
                  onChange: function (event) {
                    setTopicFilter(event.target.value);
                    setPage(0);
                  }
                },
                h("option", { value: "" }, "Mọi chủ đề"),
                vocab.topics.map(function (tp) {
                  return h("option", { key: tp, value: tp }, tp);
                })
              )
            : null,
          h(
            "select",
            {
              "aria-label": "Lọc độ khó",
              value: levelFilter,
              onChange: function (event) {
                setLevelFilter(event.target.value);
                setPage(0);
              }
            },
            h("option", { value: "" }, "Mọi độ khó"),
            vocab.levels.map(function (lvl) {
              return h("option", { key: lvl, value: lvl }, lvl);
            })
          )
        ),
        h(
          "p",
          { className: "st-results", "aria-live": "polite" },
          totalResults + " " + (tab === "words" ? "từ và cụm từ" : "chủ điểm")
        ),
        totalResults === 0
          ? h(EmptyLookup, { clear: clearFilters })
          : tab === "words"
            ? h(
                "div",
                { className: "st-dictlist" },
                filteredWords.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE).map(function (item) {
                  return h(
                    "article",
                    { key: item.term, className: "st-row" },
                    h(
                      "div",
                      null,
                      h(
                        "div",
                        { className: "st-inline-title" },
                        h("h3", { lang: "en" }, item.term),
                        h(SpeechButton, { value: item.term })
                      ),
                      h(
                        "span",
                        { className: "st-small" },
                        item.kind + " · " + item.topic + " · " + item.level
                      )
                    ),
                    h(
                      "div",
                      null,
                      h("strong", null, item.meaning),
                      h("p", { lang: "en" }, item.example)
                    )
                  );
                })
              )
            : h(
                "div",
                { className: "st-rules" },
                filteredRules.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE).map(function (rule) {
                  var isOpen = expandedId === rule.id;
                  return h(
                    "article",
                    { key: rule.id },
                    h(
                      "button",
                      {
                        type: "button",
                        className: "st-rule-toggle",
                        "aria-expanded": isOpen,
                        onClick: function () {
                          setExpandedId(isOpen ? "" : rule.id);
                        }
                      },
                      h(
                        "span",
                        null,
                        h("small", null, rule.level),
                        h("strong", null, rule.title)
                      ),
                      h("b", { "aria-hidden": "true" }, isOpen ? "−" : "+")
                    ),
                    isOpen
                      ? h(
                          "div",
                          { className: "st-rule-body" },
                          h("b", null, rule.pattern),
                          h("p", null, rule.note),
                          h(
                            "p",
                            { lang: "en" },
                            rule.exercises[0][0].replace("___", rule.exercises[0][1])
                          ),
                          h(
                            "a",
                            {
                              className: "st-outline",
                              href: "#learn?topic=" + encodeURIComponent(rule.id)
                            },
                            "Luyện chủ điểm này"
                          )
                        )
                      : null
                  );
                })
              ),
        maxPage > 0
          ? h(
              "div",
              { className: "st-pagination" },
              h(
                "button",
                {
                  type: "button",
                  className: "st-outline",
                  disabled: safePage === 0,
                  onClick: function () {
                    setPage(safePage - 1);
                  }
                },
                "Trang trước"
              ),
              h("span", null, safePage + 1 + " / " + (maxPage + 1)),
              h(
                "button",
                {
                  type: "button",
                  className: "st-outline",
                  disabled: safePage >= maxPage,
                  onClick: function () {
                    setPage(safePage + 1);
                  }
                },
                "Trang sau"
              )
            )
          : null
      )
    );
  }

  Tram.Pages.LookupPage = LookupPage;
})();
