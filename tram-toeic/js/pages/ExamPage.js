(function () {
  "use strict";

  var Tram = window.TramTOEIC;
  var React = Tram.UI.React;
  var h = Tram.UI.h;
  var Fragment = Tram.UI.Fragment;

  var Icon = Tram.Components.Icon;
  var TimedAudioBar = Tram.Components.TimedAudioBar;
  var ExamMediaGroup = Tram.Components.ExamMediaGroup;

  var Core = Tram.Core;
  var storage = Core.storage;
  var examData = Tram.Data.exam;

  var STATUS_LABELS = {
    all: "Tất cả",
    wrong: "Sai",
    blank: "Bỏ trống",
    correct: "Đúng"
  };

  function Notice(props) {
    return props.msg ? h("p", { className: "px-notice", role: "status" }, props.msg) : null;
  }

  function PageHeader(props) {
    return h(
      "header",
      { className: "px-header" },
      h("h1", null, props.title),
      h("p", null, props.text)
    );
  }

  function EmptyState(props) {
    return h(
      "div",
      { className: "px-empty" },
      h("span", { className: "px-icon" }, h(Icon, { name: props.icon || "history", size: 27 })),
      h("h2", null, props.title),
      h("p", null, props.body),
      h("button", { type: "button", className: "px-primary", onClick: props.onClick }, props.cta)
    );
  }

  function useBodyScrollLock(locked) {
    React.useEffect(function () {
      if (!locked) return;
      var prev = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return function () {
        document.body.style.overflow = prev;
      };
    }, [locked]);
  }

  function ConfirmDialog(props) {
    useBodyScrollLock(true);
    return h(
      "div",
      {
        className: "px-overlay",
        onClick: function (event) {
          if (event.target === event.currentTarget) props.onCancel();
        }
      },
      h(
        "section",
        {
          role: "dialog",
          "aria-modal": "true",
          "aria-labelledby": props.id,
          className: "px-dialog",
          onKeyDown: function (event) {
            if (event.key === "Escape") props.onCancel();
          }
        },
        h("h2", { id: props.id }, props.title),
        h("p", null, props.body),
        h(
          "div",
          { className: "px-actions" },
          h(
            "button",
            { type: "button", autoFocus: true, className: "px-secondary", onClick: props.onCancel },
            props.cancelLabel || "Hủy"
          ),
          h(
            "button",
            { type: "button", className: props.danger ? "px-danger" : "px-primary", onClick: props.onConfirm },
            props.confirmLabel
          )
        )
      )
    );
  }

  function OfficialSources() {
    var filterState = React.useState("Tất cả");
    var filter = filterState[0];
    var setFilter = filterState[1];

    var listState = React.useState(examData.officialSources);
    var sources = listState[0];
    var setSources = listState[1];

    var checkedState = React.useState("");
    var checkedDate = checkedState[0];
    var setCheckedDate = checkedState[1];

    // Only query remote catalog when an explicit API backend is configured.
    React.useEffect(function () {
      if (!window.__TRAM_API_BASE__ || location.protocol === "file:") return;
      var controller = new AbortController();
      fetch(window.__TRAM_API_BASE__ + "/api/catalog", { signal: controller.signal })
        .then(function (resp) {
          return resp.ok ? resp.json() : null;
        })
        .then(function (data) {
          if (!data || !data.available || !Array.isArray(data.editions)) return;
          var remote = data.editions.map(function (ed) {
            return {
              source: "IIBC",
              type: "Có phí",
              title: "Official TOEIC L&R · Tập " + ed.edition,
              info: "Phát hành hoặc cập nhật " + ed.date + ". Xem nội dung bộ đề tại trang của IIBC.",
              url: ed.url
            };
          });
          setSources(
            remote.concat(
              examData.officialSources.filter(function (base) {
                return !remote.some(function (r) {
                  return r.title === base.title;
                });
              })
            )
          );
          setCheckedDate(new Date(data.checked).toLocaleDateString("vi-VN"));
        })
        .catch(function () {});
      return function () {
        controller.abort();
      };
    }, []);

    return h(
      "section",
      { className: "sources-panel" },
      h(
        "div",
        { className: "source-head" },
        h(
          "div",
          null,
          h("h2", null, "Đề từ các nguồn chính thức"),
          h(
            "p",
            null,
            (checkedDate
              ? "Ấn bản IIBC được đối chiếu ngày " + checkedDate + ". "
              : "Danh mục đối chiếu ngày 09/12/2026. ") + "Các liên kết mở tại trang nhà phát hành."
          )
        ),
        h(
          "label",
          null,
          h("span", { className: "sr-only" }, "Lọc tài liệu theo phí"),
          h(
            "select",
            {
              value: filter,
              onChange: function (event) {
                setFilter(event.target.value);
              }
            },
            h("option", null, "Tất cả"),
            h("option", null, "Miễn phí")
          )
        )
      ),
      h(
        "div",
        { className: "source-list" },
        sources
          .filter(function (item) {
            return filter === "Tất cả" || item.type === filter;
          })
          .map(function (item) {
            return h(
              "a",
              { key: item.title, href: item.url, rel: "noopener noreferrer", target: "_blank" },
              h(
                "div",
                { className: "source-top" },
                h("b", null, item.source),
                h("span", null, item.type)
              ),
              h("strong", null, item.title),
              h("p", null, item.info)
            );
          })
      )
    );
  }

  // Isolated ticking hook so ExamRunner does not re-render every second.
  function useIsolatedClock(deadline, checkTime) {
    var nowState = React.useState(Date.now);
    var now = nowState[0];
    var setNow = nowState[1];
    var checkRef = React.useRef(checkTime);
    checkRef.current = checkTime;

    React.useEffect(function () {
      function tick() {
        setNow(Date.now());
        if (checkRef.current) checkRef.current();
      }
      tick();
      var timer = window.setInterval(tick, 1000);
      document.addEventListener("visibilitychange", tick);
      return function () {
        window.clearInterval(timer);
        document.removeEventListener("visibilitychange", tick);
      };
    }, [deadline]);

    return now;
  }

  var ExamTimer = React.memo(function ExamTimer(props) {
    var now = useIsolatedClock(props.deadline, props.checkTime);
    var display = Core.formatClock(props.deadline ? props.deadline - now : now - props.started);
    return h(
      "div",
      { className: "px-clock" },
      h(Icon, { name: "clock" }),
      h(
        "div",
        null,
        h("small", null, props.deadline ? "Thời gian còn lại" : "Thời gian đã làm"),
        h("strong", null, display)
      )
    );
  });

  var MobileExamProgress = React.memo(function MobileExamProgress(props) {
    var now = useIsolatedClock(props.deadline, props.checkTime);
    var display = props.deadline
      ? "Còn " + Core.formatClock(props.deadline - now)
      : Core.formatClock(now - props.started);
    return h(
      "div",
      { className: "px-mobile-progress" },
      h("span", null, props.answered + "/" + props.total + " câu đã chọn"),
      h("span", null, h(Icon, { name: "clock", size: 16 }), display)
    );
  });

  function ReviewedQuestion(props) {
    var attempt = props.attempt;
    var q = props.q;
    var status = Core.getQuestionStatus(attempt, q);
    var letters = examData.choiceLetters;

    return h(
      "article",
      { className: "px-reviewed", id: "px-review-" + q.id },
      h(
        "div",
        { className: "px-qline" },
        h("strong", null, "Câu " + props.number),
        h("span", { className: "px-badge px-" + status }, STATUS_LABELS[status])
      ),
      h("p", { className: "px-question", lang: "en" }, q.prompt),
      h(
        "div",
        { className: "px-answers" },
        q.choices.map(function (choice, idx) {
          var isRight = idx === q.answer;
          var isPicked = idx === attempt.answers[q.id];
          var cls = "px-choice" + (isRight ? " is-right" : isPicked ? " is-wrong" : "");
          return h(
            "div",
            { key: idx, className: cls },
            h("span", { className: "px-letter" }, letters[idx]),
            h("span", { lang: "en" }, choice),
            isRight || isPicked
              ? h(
                  "small",
                  null,
                  isRight && isPicked
                    ? "Bạn chọn đúng"
                    : isRight
                      ? "Đáp án đúng"
                      : "Bạn đã chọn"
                )
              : null
          );
        })
      ),
      h(
        "div",
        { className: "px-explanation" },
        h("strong", null, "Giải thích"),
        h("p", null, q.explanation)
      )
    );
  }

  function ExamReview(props) {
    var link = props.link;
    var attempt = link.attempt;

    var statusState = React.useState("all");
    var statusFilter = statusState[0];
    var setStatusFilter = statusState[1];

    var partState = React.useState(0);
    var partFilter = partState[0];
    var setPartFilter = partState[1];

    var guide = React.useMemo(
      function () {
        return Core.buildExamGuide(examData.resolveExamByVersion(attempt.version), attempt.part);
      },
      [attempt]
    );
    var stats = Core.scoreAttempt(attempt, guide);

    React.useEffect(
      function () {
        if (link.target) {
          var el = document.getElementById("px-review-" + link.target);
          if (el) el.scrollIntoView({ block: "center" });
        } else {
          window.scrollTo(0, 0);
        }
      },
      [link]
    );

    var filteredGroups = [];
    guide.forEach(function (entry) {
      if (partFilter && entry.group.part !== partFilter) return;
      var qs = entry.group.questions
        .map(function (q, idx) {
          return { q: q, n: entry.first + idx };
        })
        .filter(function (item) {
          return statusFilter === "all" || Core.getQuestionStatus(attempt, item.q) === statusFilter;
        });
      if (qs.length) {
        filteredGroups.push({ group: entry.group, questions: qs });
      }
    });

    var availableParts = Array.from(
      new Set(
        guide.map(function (entry) {
          return entry.group.part;
        })
      )
    );

    return h(
      "div",
      { className: "px-wrap" },
      h(
        "button",
        { type: "button", className: "px-text", onClick: props.close },
        "‹ " +
          (link.from === "mistakes"
            ? "Sổ câu sai"
            : link.from === "history"
              ? "Lịch sử làm bài"
              : "Phòng luyện đề")
      ),
      h(PageHeader, {
        title: "Xem lại bài làm",
        text:
          attempt.title +
          " · " +
          Core.formatPartLabel(attempt.part) +
          " · " +
          Core.formatDateTimeVN(attempt.finished || attempt.started)
      }),
      guide.length
        ? h(
            Fragment,
            null,
            h(
              "section",
              { className: "px-stats", "aria-label": "Kết quả bài làm" },
              h(
                "div",
                null,
                h("span", { className: "px-stat-number" }, stats.correct, h("small", null, "/" + stats.total)),
                h("span", null, "Câu trả lời đúng")
              ),
              h("div", null, h("strong", null, stats.wrong), h("span", null, "Câu sai")),
              h("div", null, h("strong", null, stats.blank), h("span", null, "Câu bỏ trống")),
              h(
                "div",
                null,
                h("strong", null, Core.formatClock((attempt.finished || attempt.started) - attempt.started)),
                h("span", null, "Thời gian làm")
              )
            ),
            h(
              "section",
              { className: "px-panel" },
              h(
                "div",
                { className: "px-toolbar" },
                h("h2", null, "Đề và đáp án"),
                h(
                  "label",
                  { className: "px-select" },
                  "Phần thi",
                  h(
                    "select",
                    {
                      value: partFilter,
                      onChange: function (event) {
                        setPartFilter(Number(event.target.value));
                      }
                    },
                    h("option", { value: 0 }, "Tất cả các phần"),
                    availableParts.map(function (part) {
                      return h(
                        "option",
                        { key: part, value: part },
                        "Part " + part + " · " + examData.partNames[part]
                      );
                    })
                  )
                )
              ),
              h(
                "div",
                { className: "px-tabs", "aria-label": "Lọc theo kết quả" },
                ["all", "wrong", "blank", "correct"].map(function (status) {
                  return h(
                    "button",
                    {
                      key: status,
                      type: "button",
                      "aria-pressed": statusFilter === status,
                      onClick: function () {
                        setStatusFilter(status);
                      }
                    },
                    STATUS_LABELS[status]
                  );
                })
              )
            ),
            !filteredGroups.length
              ? h("p", { className: "px-emptyline" }, "Không có câu nào khớp với bộ lọc này.")
              : null,
            filteredGroups.map(function (item, idx) {
              var showPartTitle = idx === 0 || item.group.part !== filteredGroups[idx - 1].group.part;
              return h(
                "section",
                { key: item.group.id, className: "px-panel" },
                showPartTitle
                  ? h(
                      "h2",
                      { className: "px-part-title" },
                      "Part " + item.group.part + " · " + examData.partNames[item.group.part]
                    )
                  : null,
                h(ExamMediaGroup, { group: item.group, replay: true }),
                item.questions.map(function (entry) {
                  return h(ReviewedQuestion, {
                    key: entry.q.id,
                    attempt: attempt,
                    q: entry.q,
                    number: entry.n
                  });
                })
              );
            })
          )
        : h("p", { className: "px-notice" }, "Thiết bị này chưa có nội dung của phiên bản đề đã làm.")
    );
  }

  function HistoryPage(props) {
    var attempts = props.attempts;
    return h(
      "div",
      { className: "px-wrap" },
      h(PageHeader, {
        title: "Lịch sử làm bài",
        text: "Mở một lần làm bài để xem lại toàn bộ đề, đáp án và lời giải."
      }),
      attempts.length
        ? h(
            "div",
            { className: "px-stack" },
            attempts.map(function (attempt) {
              var stats = Core.scoreAttempt(
                attempt,
                Core.buildExamGuide(examData.resolveExamByVersion(attempt.version), attempt.part)
              );
              return h(
                "article",
                { key: attempt.id, className: "px-listrow" },
                h("span", { className: "px-icon" }, h(Icon, { name: "history" })),
                h(
                  "div",
                  { className: "px-grow" },
                  h("h3", null, attempt.title),
                  h(
                    "p",
                    null,
                    Core.formatPartLabel(attempt.part) +
                      " · " +
                      (attempt.mode === "timed" ? "Có thời gian" : "Tự do")
                  ),
                  h("small", null, Core.formatDateTimeVN(attempt.finished || attempt.started))
                ),
                h("strong", { className: "px-score" }, stats.correct + "/" + stats.total),
                h(
                  "button",
                  {
                    type: "button",
                    className: "px-secondary",
                    onClick: function () {
                      props.open(attempt);
                    }
                  },
                  "Xem toàn đề"
                )
              );
            })
          )
        : h(EmptyState, {
            title: "Bạn chưa nộp bài nào",
            body: "Sau khi nộp, bài làm sẽ xuất hiện ở đây cùng đáp án của từng câu.",
            cta: "Đến phòng luyện đề",
            onClick: props.practice
          })
    );
  }

  function MistakesPage(props) {
    var attempts = props.attempts;
    var mastered = props.mastered;

    var topicState = React.useState("");
    var topicFilter = topicState[0];
    var setTopicFilter = topicState[1];

    var showMasteredState = React.useState(false);
    var showMastered = showMasteredState[0];
    var setShowMastered = showMasteredState[1];

    var mistakes = React.useMemo(
      function () {
        var map = new Map();
        attempts.forEach(function (attempt) {
          var guide = Core.buildExamGuide(examData.resolveExamByVersion(attempt.version), attempt.part);
          guide.forEach(function (entry) {
            entry.group.questions.forEach(function (q, idx) {
              var picked = attempt.answers[q.id];
              if (picked === undefined || picked === q.answer) return;
              var key = attempt.version + ":" + q.id;
              var existing = map.get(key);
              if (existing) {
                existing.count += 1;
              } else {
                map.set(key, {
                  key: key,
                  q: q,
                  part: entry.group.part,
                  attempt: attempt,
                  number: entry.first + idx,
                  count: 1
                });
              }
            });
          });
        });
        return Array.from(map.values());
      },
      [attempts]
    );

    function getTopic(item) {
      return item.q.topic || examData.partNames[item.part];
    }

    function isMastered(item) {
      return (mastered[item.key] || 0) >= (item.attempt.finished || item.attempt.started);
    }

    var visible = mistakes.filter(function (item) {
      return showMastered || !isMastered(item);
    });
    var topics = Array.from(new Set(visible.map(getTopic))).sort(function (a, b) {
      return a.localeCompare(b, "vi");
    });
    var activeTopic = topics.indexOf(topicFilter) !== -1 ? topicFilter : "";

    return h(
      "div",
      { className: "px-wrap" },
      h(PageHeader, {
        title: "Sổ câu sai",
        text: "Ôn lại những câu đã chọn sai, theo từng chủ điểm. Mỗi câu giữ liên kết đến lần làm gần nhất bạn trả lời sai."
      }),
      mistakes.length
        ? h(
            Fragment,
            null,
            h(
              "section",
              { className: "px-panel" },
              h(
                "div",
                { className: "px-toolbar" },
                h("h2", null, visible.length + " câu " + (showMastered ? "trong sổ" : "cần ôn")),
                h(
                  "label",
                  { className: "px-select" },
                  "Chủ điểm",
                  h(
                    "select",
                    {
                      value: activeTopic,
                      onChange: function (event) {
                        setTopicFilter(event.target.value);
                      }
                    },
                    h("option", { value: "" }, "Tất cả chủ điểm"),
                    topics.map(function (tp) {
                      return h("option", { key: tp, value: tp }, tp);
                    })
                  )
                )
              ),
              h(
                "label",
                { className: "px-checkbox" },
                h("input", {
                  type: "checkbox",
                  checked: showMastered,
                  onChange: function (event) {
                    setShowMastered(event.target.checked);
                  }
                }),
                " Hiện cả câu đã nhớ"
              )
            ),
            !visible.length
              ? h("p", { className: "px-emptyline" }, "Bạn đã đánh dấu nhớ tất cả các câu trong sổ.")
              : null,
            topics
              .filter(function (tp) {
                return !activeTopic || activeTopic === tp;
              })
              .map(function (tp) {
                return h(
                  "section",
                  { key: tp, className: "px-panel" },
                  h(
                    "div",
                    { className: "px-toolbar" },
                    h("h2", null, tp),
                    h(
                      "a",
                      { className: "px-text", href: "#lookup?topic=" + encodeURIComponent(tp) },
                      "Ôn chủ điểm này"
                    )
                  ),
                  visible
                    .filter(function (item) {
                      return getTopic(item) === tp;
                    })
                    .map(function (item) {
                      var done = isMastered(item);
                      return h(
                        "article",
                        { key: item.key, className: "px-missed" },
                        h(
                          "div",
                          { className: "px-qline" },
                          h("strong", null, "Part " + item.part + " · Câu " + item.number),
                          h("span", { className: "px-badge px-wrong" }, "Sai " + item.count + " lần")
                        ),
                        h("p", { className: "px-question", lang: "en" }, item.q.prompt),
                        h(
                          "p",
                          null,
                          h("strong", null, "Bạn đã chọn"),
                          " ",
                          h("span", { lang: "en" }, Core.formatChoiceLabel(item.q, item.attempt.answers[item.q.id]))
                        ),
                        h(
                          "p",
                          null,
                          h("strong", null, "Đáp án đúng"),
                          " ",
                          h("span", { lang: "en" }, Core.formatChoiceLabel(item.q, item.q.answer))
                        ),
                        h("p", { className: "px-muted" }, item.q.explanation),
                        h(
                          "div",
                          { className: "px-row" },
                          h(
                            "button",
                            {
                              type: "button",
                              className: "px-secondary",
                              onClick: function () {
                                props.open(item.attempt, item.q.id);
                              }
                            },
                            "Xem trong đề"
                          ),
                          h(
                            "button",
                            {
                              type: "button",
                              className: "px-text",
                              onClick: function () {
                                props.mark(item.key, done);
                              }
                            },
                            done ? "Ôn lại câu này" : "Đánh dấu đã nhớ"
                          )
                        )
                      );
                    })
                );
              })
          )
        : h(EmptyState, {
            icon: "book",
            title: "Sổ câu sai đang trống",
            body: "Khi bạn nộp bài, những câu trả lời sai sẽ được gom vào đây để ôn lại.",
            cta: "Đến phòng luyện đề",
            onClick: props.practice
          })
    );
  }

  function ExamRunner(props) {
    var attempt = props.attempt;
    var guide = props.guide;
    var confirmState = React.useState(false);
    var showConfirm = confirmState[0];
    var setShowConfirm = confirmState[1];
    var cardRef = React.useRef(null);

    var currentEntry = guide[attempt.cursor];
    if (!currentEntry) {
      return h(
        "div",
        { className: "px-wrap" },
        h("p", { className: "px-notice" }, "Thiết bị này chưa có phiên bản đề của bài đang làm."),
        h(
          "button",
          { type: "button", className: "px-secondary", onClick: props.discard },
          "Hủy bài bị lỗi để chọn đề mới"
        )
      );
    }

    var group = currentEntry.group;
    var firstNumber = currentEntry.first;
    var isTimedListening = attempt.stage === "listening" && attempt.mode === "timed";
    var hideChoiceText = isTimedListening && group.part <= 2;
    var stats = Core.scoreAttempt(attempt, guide);
    var samePartEntries = guide.filter(function (entry) {
      return entry.group.part === group.part;
    });
    var minCursor =
      attempt.stage === "reading"
        ? guide.findIndex(function (entry) {
            return entry.group.part >= 5;
          })
        : 0;
    var availableParts = Array.from(
      new Set(
        guide
          .filter(function (entry) {
            return attempt.stage !== "reading" || entry.group.part >= 5;
          })
          .map(function (entry) {
            return entry.group.part;
          })
      )
    );

    function jumpTo(cursor, questionId) {
      props.move(cursor);
      requestAnimationFrame(function () {
        var target = questionId ? document.getElementById("px-q-" + questionId) : cardRef.current;
        if (target) target.scrollIntoView({ block: "start" });
      });
    }

    return h(
      "div",
      { className: "px-wrap" },
      h(
        "button",
        { type: "button", className: "px-text", onClick: props.leave },
        "‹ Thư viện đề"
      ),
      h(PageHeader, {
        title: attempt.title,
        text:
          Core.formatPartLabel(attempt.part) +
          " · " +
          (attempt.mode === "timed" ? "Thi thử có thời gian" : "Luyện tự do")
      }),
      h(MobileExamProgress, {
        answered: stats.total - stats.blank,
        total: stats.total,
        deadline: attempt.deadline,
        started: attempt.started,
        checkTime: props.checkTime
      }),
      h(
        "div",
        { className: "px-exam-layout" },
        h(
          "div",
          { className: "px-exam-main" },
          h(
            "section",
            { className: "px-panel px-exam-card", ref: cardRef },
            h(
              "div",
              { className: "px-toolbar" },
              h("h2", null, "Part " + group.part + " · " + examData.partNames[group.part]),
              h(
                "span",
                { className: "px-muted" },
                "Câu " +
                  firstNumber +
                  (group.questions.length > 1 ? "–" + (firstNumber + group.questions.length - 1) : "")
              )
            ),
            isTimedListening
              ? attempt.audioComplete
                ? h(
                    "div",
                    { className: "px-listenbar" },
                    h(Icon, { name: "headphones" }),
                    h(
                      "div",
                      { className: "px-grow" },
                      h("strong", null, "Đã phát hết phần nghe"),
                      h("small", null, "Bạn có thể dùng thời gian còn lại để hoàn tất nhóm câu cuối.")
                    ),
                    !attempt.part
                      ? h(
                          "button",
                          { type: "button", className: "px-secondary", onClick: props.advanceListening },
                          "Chuyển sang Reading"
                        )
                      : null
                  )
                : h(TimedAudioBar, {
                    key: attempt.id + group.id,
                    group: group,
                    attemptId: attempt.id,
                    advance: props.advanceListening
                  })
              : null,
            h(ExamMediaGroup, {
              group: group,
              replay: !isTimedListening && group.part <= 4,
              examMode: true
            }),
            group.questions.map(function (q, idx) {
              return h(
                "fieldset",
                { key: q.id, className: "px-live-question", id: "px-q-" + q.id },
                h(
                  "legend",
                  null,
                  h("small", null, "Câu " + (firstNumber + idx)),
                  h(
                    "span",
                    { lang: hideChoiceText ? "vi" : "en" },
                    hideChoiceText
                      ? group.part === 1
                        ? "Chọn lời mô tả phù hợp với bức ảnh."
                        : "Chọn lời đáp phù hợp."
                      : q.prompt
                  )
                ),
                h(
                  "div",
                  { className: "px-answers" + (hideChoiceText ? " px-compact" : "") },
                  q.choices.map(function (choice, choiceIdx) {
                    var selected = attempt.answers[q.id] === choiceIdx;
                    return h(
                      "label",
                      { key: choiceIdx, className: "px-choice" + (selected ? " is-selected" : "") },
                      h("input", {
                        type: "radio",
                        name: q.id,
                        value: choiceIdx,
                        checked: selected,
                        onChange: function () {
                          props.choose(q.id, choiceIdx);
                        }
                      }),
                      h("span", { className: "px-letter" }, examData.choiceLetters[choiceIdx]),
                      !hideChoiceText ? h("span", { lang: "en" }, choice) : null
                    );
                  })
                )
              );
            }),
            !isTimedListening
              ? h(
                  "div",
                  { className: "px-actions" },
                  h(
                    "button",
                    {
                      type: "button",
                      className: "px-secondary",
                      disabled: attempt.cursor <= minCursor,
                      onClick: function () {
                        jumpTo(attempt.cursor - 1);
                      }
                    },
                    "Quay lại"
                  ),
                  attempt.cursor < guide.length - 1
                    ? h(
                        "button",
                        {
                          type: "button",
                          className: "px-primary",
                          onClick: function () {
                            jumpTo(attempt.cursor + 1);
                          }
                        },
                        "Tiếp tục"
                      )
                    : h(
                        "button",
                        {
                          type: "button",
                          className: "px-primary",
                          onClick: function () {
                            setShowConfirm(true);
                          }
                        },
                        "Nộp bài"
                      )
                )
              : null
          )
        ),
        h(
          "aside",
          { className: "px-sidebar" },
          h(
            "section",
            { className: "px-panel" },
            h(ExamTimer, {
              deadline: attempt.deadline,
              started: attempt.started,
              checkTime: props.checkTime
            }),
            h(
              "div",
              { className: "px-count" },
              h("strong", null, stats.total - stats.blank + "/" + stats.total),
              " câu đã chọn"
            ),
            h("progress", {
              "aria-label": "Tiến độ làm bài",
              value: stats.total - stats.blank,
              max: stats.total
            }),
            !isTimedListening
              ? h(
                  Fragment,
                  null,
                  h(
                    "label",
                    { className: "px-select" },
                    "Chuyển đến phần",
                    h(
                      "select",
                      {
                        value: group.part,
                        onChange: function (event) {
                          var targetPart = Number(event.target.value);
                          var match = guide.find(function (entry) {
                            return entry.group.part === targetPart;
                          });
                          if (match) jumpTo(match.index);
                        }
                      },
                      availableParts.map(function (part) {
                        return h(
                          "option",
                          { key: part, value: part },
                          "Part " + part + " · " + examData.partNames[part]
                        );
                      })
                    )
                  ),
                  h(
                    "div",
                    { className: "px-gridnum" },
                    samePartEntries.map(function (entry) {
                      return entry.group.questions.map(function (q, idx) {
                        var isAnswered = attempt.answers[q.id] !== undefined;
                        var isCurrent = entry.index === attempt.cursor;
                        return h(
                          "button",
                          {
                            key: q.id,
                            type: "button",
                            "aria-label": "Đến câu " + (entry.first + idx),
                            className: (isAnswered ? "answered " : "") + (isCurrent ? "current" : ""),
                            onClick: function () {
                              jumpTo(entry.index, q.id);
                            }
                          },
                          entry.first + idx
                        );
                      });
                    })
                  )
                )
              : null,
            h(
              "button",
              {
                type: "button",
                className: "px-secondary px-full",
                onClick: function () {
                  setShowConfirm(true);
                }
              },
              "Nộp bài"
            )
          )
        )
      ),
      showConfirm
        ? h(ConfirmDialog, {
            id: "px-submit",
            title: "Nộp bài làm?",
            body:
              (stats.blank
                ? "Bạn còn " + stats.blank + " câu bỏ trống. "
                : "Bạn đã chọn đáp án cho tất cả các câu. ") +
              "Sau khi nộp, bạn có thể xem lại toàn bộ đề và lời giải.",
            cancelLabel: "Làm tiếp",
            confirmLabel: "Nộp và xem đáp án",
            onCancel: function () {
              setShowConfirm(false);
            },
            onConfirm: function () {
              setShowConfirm(false);
              props.finish();
            }
          })
        : null
    );
  }

  function ExamLibrary(props) {
    var active = props.active;
    var partState = React.useState(0);
    var part = partState[0];
    var setPart = partState[1];

    var modeState = React.useState("timed");
    var mode = modeState[0];
    var setMode = modeState[1];

    var confirmDiscardState = React.useState(false);
    var showDiscard = confirmDiscardState[0];
    var setShowDiscard = confirmDiscardState[1];

    return h(
      "div",
      { className: "px-wrap" },
      h(PageHeader, {
        title: "Luyện đề",
        text: "Làm một đề đủ bảy phần hoặc tập trung vào phần bạn muốn cải thiện."
      }),
      active
        ? h(
            "div",
            { className: "px-resume" },
            h("span", { className: "px-icon" }, h(Icon, { name: "history" })),
            h(
              "div",
              { className: "px-grow" },
              h("strong", null, "Bài đang làm · " + active.title),
              h(
                "p",
                null,
                Core.formatPartLabel(active.part) +
                  " · " +
                  Object.keys(active.answers).length +
                  " câu đã chọn" +
                  (active.deadline ? " · Đồng hồ vẫn chạy" : "")
              )
            ),
            h(
              "div",
              { className: "px-resume-actions" },
              h(
                "button",
                {
                  type: "button",
                  className: "px-text px-danger-text",
                  onClick: function () {
                    setShowDiscard(true);
                  }
                },
                "Hủy bài"
              ),
              h(
                "button",
                { type: "button", className: "px-primary", onClick: props.resume },
                "Tiếp tục làm bài"
              )
            )
          )
        : null,
      h(
        "div",
        { className: "px-section-head" },
        h("h2", null, "Đề làm trực tiếp"),
        h(
          "button",
          { type: "button", className: "px-text", onClick: props.history },
          h(Icon, { name: "history", size: 17 }),
          " Lịch sử làm bài"
        )
      ),
      examData.exams.map(function (exam) {
        var guide = Core.buildExamGuide(exam, part);
        var questionCount = guide.reduce(function (sum, entry) {
          return sum + entry.group.questions.length;
        }, 0);
        var minutes = part ? Core.calcExamDurationMs(part, guide, part <= 4) / 60000 : 120;
        var parts = Array.from(
          new Set(
            exam.groups.map(function (g) {
              return g.part;
            })
          )
        );

        return h(
          "section",
          { key: exam.id, className: "px-exam-tile" },
          h(
            "div",
            { className: "px-tile-intro" },
            h("span", { className: "px-icon" }, h(Icon, { name: "layers", size: 24 })),
            h(
              "div",
              { className: "px-grow" },
              h("small", null, "Đề mô phỏng tự biên soạn"),
              h("h3", null, exam.title),
              h("p", null, exam.description)
            )
          ),
          h(
            "div",
            { className: "px-form" },
            h(
              "label",
              { className: "px-select" },
              "Phạm vi luyện",
              h(
                "select",
                {
                  value: part,
                  onChange: function (event) {
                    setPart(Number(event.target.value));
                  }
                },
                h("option", { value: 0 }, "Đề đầy đủ · Listening & Reading"),
                parts.map(function (p) {
                  return h(
                    "option",
                    { key: p, value: p },
                    "Part " + p + " · " + examData.partNames[p]
                  );
                })
              )
            ),
            h(
              "label",
              { className: "px-select" },
              "Chế độ",
              h(
                "select",
                {
                  value: mode,
                  onChange: function (event) {
                    setMode(event.target.value);
                  }
                },
                h("option", { value: "timed" }, "Thi thử có thời gian"),
                h("option", { value: "free" }, "Luyện tự do")
              )
            )
          ),
          h(
            "div",
            { className: "px-tile-footer" },
            h(
              "div",
              { className: "px-metadata" },
              h("span", null, h(Icon, { name: "book", size: 16 }), questionCount + " câu"),
              h(
                "span",
                null,
                h(Icon, { name: "clock", size: 16 }),
                mode === "free" ? "Không giới hạn thời gian" : minutes + " phút" + (part ? " luyện tập" : "")
              )
            ),
            h(
              "button",
              {
                type: "button",
                className: "px-primary",
                disabled: !!active,
                onClick: function () {
                  props.start(exam, part, mode);
                }
              },
              "Bắt đầu làm bài"
            )
          )
        );
      }),
      h(OfficialSources, null),
      showDiscard
        ? h(ConfirmDialog, {
            id: "px-discard",
            title: "Hủy bài đang làm?",
            body: "Toàn bộ đáp án của phiên làm dở này sẽ bị xóa để bạn bắt đầu đề mới.",
            cancelLabel: "Giữ lại",
            confirmLabel: "Hủy bài",
            danger: true,
            onCancel: function () {
              setShowDiscard(false);
            },
            onConfirm: function () {
              setShowDiscard(false);
              props.discard();
            }
          })
        : null
    );
  }

  function ExamPage(props) {
    var page = props.page;
    var navigate = props.navigate;

    var activeState = React.useState(storage.loadActiveExam);
    var active = activeState[0];
    var setActive = activeState[1];

    var historyState = React.useState(storage.loadHistory);
    var history = historyState[0];
    var setHistory = historyState[1];

    var masteredState = React.useState(storage.loadMastered);
    var mastered = masteredState[0];
    var setMastered = masteredState[1];

    var reviewLinkState = React.useState(null);
    var reviewLink = reviewLinkState[0];
    var setReviewLink = reviewLinkState[1];

    var pausedState = React.useState(false);
    var paused = pausedState[0];
    var setPaused = pausedState[1];

    var noticeState = React.useState("");
    var notice = noticeState[0];
    var setNotice = noticeState[1];

    var activeRef = React.useRef(active);
    activeRef.current = active;

    var guide = React.useMemo(
      function () {
        if (!active) return [];
        return Core.buildExamGuide(examData.resolveExamByVersion(active.version), active.part);
      },
      [active ? active.part : null, active ? active.version : null]
    );

    storage.useStorageSync(
      [storage.KEYS.history, storage.KEYS.activeExam, storage.KEYS.mastered],
      function () {
        var freshActive = storage.loadActiveExam();
        activeRef.current = freshActive;
        setActive(freshActive);
        setHistory(storage.loadHistory());
        setMastered(storage.loadMastered());
      }
    );

    var prevPageRef = React.useRef(page);
    React.useEffect(
      function () {
        if (prevPageRef.current !== page) {
          setReviewLink(null);
          setNotice("");
          setPaused(false);
          prevPageRef.current = page;
        }
      },
      [page]
    );

    function persistActive(nextAttempt) {
      try {
        storage.saveActiveExam(nextAttempt);
      } catch (_) {
        setNotice("Trình duyệt chưa lưu được tiến độ trên thiết bị. Hãy giữ trang này mở đến khi xem xong kết quả.");
        storage.dispatchPracticeUpdate();
      }
      activeRef.current = nextAttempt;
      setActive(nextAttempt);
    }

    function discardActive() {
      var current = activeRef.current || storage.loadActiveExam();
      if (current) {
        storage.clearAttemptAudioSession(current.id);
        storage.clearActiveExam(current.id);
      } else {
        storage.clearActiveExam();
      }
      activeRef.current = null;
      setActive(null);
      setPaused(false);
      setNotice("");
    }

    function startExam(exam, part, mode) {
      var existing = storage.loadActiveExam() || activeRef.current;
      if (existing) {
        activeRef.current = existing;
        setActive(existing);
        setPaused(false);
        return;
      }

      var serialized = JSON.stringify(exam);
      var version = Core.hashExam(exam, serialized);
      try {
        storage.saveExamSnapshot(version, serialized, exam);
      } catch (_) {
        setNotice("Trình duyệt chưa lưu được bản đề trên thiết bị. Bạn vẫn có thể làm và xem đáp án trong phiên này.");
      }

      var examGuide = Core.buildExamGuide(exam, part);
      var startsListening = examGuide[0] && examGuide[0].group.part <= 4;
      var startedAt = Date.now();

      persistActive({
        version: version,
        title: exam.title,
        id: Core.generateId(),
        part: part,
        mode: mode,
        started: startedAt,
        stage: mode === "free" ? "practice" : startsListening ? "listening" : "reading",
        deadline: mode === "free" ? null : startedAt + Core.calcExamDurationMs(part, examGuide, startsListening),
        cursor: 0,
        answers: {}
      });
      setReviewLink(null);
      setPaused(false);
      window.scrollTo(0, 0);
    }

    function finishAttempt(attempt, finishedAt) {
      var completed = Object.assign({}, attempt, {
        finished: Math.max(attempt.started, finishedAt)
      });
      var savedOk = false;
      try {
        setHistory(storage.saveAttemptToHistory(completed));
        savedOk = true;
      } catch (_) {
        setHistory(storage.loadHistory());
        setNotice("Bài đã chấm trong phiên này. Bộ nhớ trình duyệt chưa lưu được kết quả vào lịch sử dài hạn.");
      }
      if (savedOk) {
        storage.clearActiveExam(attempt.id);
      }
      storage.clearAttemptAudioSession(attempt.id);
      activeRef.current = null;
      setActive(null);
      setReviewLink({ attempt: completed, from: "exams" });
      storage.dispatchPracticeUpdate();
    }

    function moveToReading(attempt, switchAt) {
      var readingIndex = guide.findIndex(function (entry) {
        return entry.group.part >= 5;
      });
      if (readingIndex < 0) {
        finishAttempt(attempt, switchAt);
        return;
      }
      var deadline = switchAt + Core.calcExamDurationMs(attempt.part, guide, false);
      var nextAttempt = Object.assign({}, attempt, {
        cursor: readingIndex,
        stage: "reading",
        deadline: deadline
      });
      if (Date.now() >= deadline) {
        finishAttempt(nextAttempt, deadline);
      } else {
        persistActive(nextAttempt);
      }
    }

    function checkTime() {
      var current = activeRef.current;
      if (!current || !current.deadline || Date.now() < current.deadline) return false;
      if (current.stage === "listening" && !current.part) {
        moveToReading(current, current.deadline);
      } else {
        finishAttempt(current, current.deadline);
      }
      return true;
    }

    function advanceListening() {
      if (checkTime()) return;
      var current = activeRef.current;
      if (!current || current.stage !== "listening") return;
      var nextEntry = guide[current.cursor + 1];
      if (nextEntry && nextEntry.group.part <= 4) {
        persistActive(Object.assign({}, current, { cursor: current.cursor + 1 }));
      } else if (current.audioComplete) {
        if (!current.part) moveToReading(current, Date.now());
      } else {
        persistActive(Object.assign({}, current, { audioComplete: true }));
      }
    }

    function chooseAnswer(questionId, choiceIndex) {
      if (checkTime()) return;
      var current = activeRef.current;
      if (!current) return;
      var fresh = storage.loadActiveExam();
      var mergedAnswers = Object.assign(
        {},
        current.answers,
        fresh && fresh.id === current.id ? fresh.answers : null
      );
      mergedAnswers[questionId] = choiceIndex;
      persistActive(Object.assign({}, current, { answers: mergedAnswers }));
    }

    function moveCursor(targetCursor) {
      if (checkTime()) return;
      var current = activeRef.current;
      if (!current || !guide[targetCursor]) return;
      if (current.stage === "listening") return;
      if (current.stage === "reading" && guide[targetCursor].group.part < 5) return;
      persistActive(Object.assign({}, current, { cursor: targetCursor }));
    }

    function toggleMastered(key, isCurrentlyMastered) {
      var next = Object.assign({}, storage.loadMastered());
      if (isCurrentlyMastered) {
        delete next[key];
      } else {
        next[key] = Date.now();
      }
      setMastered(next);
      try {
        storage.saveMastered(next);
      } catch (_) {
        setNotice("Thiết bị chưa lưu được thay đổi trong sổ câu sai.");
      }
    }

    var content;
    if (reviewLink && reviewLink.from === page) {
      content = h(ExamReview, {
        link: reviewLink,
        close: function () {
          setReviewLink(null);
          setPaused(true);
          window.scrollTo(0, 0);
        }
      });
    } else if (page === "history") {
      content = h(HistoryPage, {
        attempts: history,
        open: function (attempt) {
          setReviewLink({ attempt: attempt, from: page });
        },
        practice: function () {
          navigate("exams");
        }
      });
    } else if (page === "mistakes") {
      content = h(MistakesPage, {
        attempts: history,
        mastered: mastered,
        mark: toggleMastered,
        open: function (attempt, targetId) {
          setReviewLink({ attempt: attempt, target: targetId, from: page });
        },
        practice: function () {
          navigate("exams");
        }
      });
    } else if (active && !paused) {
      content = h(ExamRunner, {
        attempt: active,
        guide: guide,
        choose: chooseAnswer,
        move: moveCursor,
        advanceListening: advanceListening,
        checkTime: checkTime,
        discard: discardActive,
        finish: function () {
          if (!checkTime() && activeRef.current) {
            finishAttempt(activeRef.current, Date.now());
          }
        },
        leave: function () {
          setPaused(true);
          window.scrollTo(0, 0);
        }
      });
    } else {
      content = h(ExamLibrary, {
        active: active,
        start: startExam,
        discard: discardActive,
        history: function () {
          navigate("history");
        },
        resume: function () {
          setPaused(false);
          window.scrollTo(0, 0);
        }
      });
    }

    return h(Fragment, null, h(Notice, { msg: notice }), content);
  }

  Tram.Pages.ExamPage = ExamPage;
})();
