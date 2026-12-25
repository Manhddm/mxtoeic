(function () {
  "use strict";

  var Tram = window.TramTOEIC;
  var React = Tram.UI.React;
  var h = Tram.UI.h;
  var Fragment = Tram.UI.Fragment;

  var Icon = Tram.Components.Icon;
  var ProgressBar = Tram.Components.ProgressBar;
  var SpeechButton = Tram.Components.SpeechButton;

  var storage = Tram.Core.storage;
  var getDateKey = Tram.Core.getDateKey;
  var vocab = Tram.Data.vocab;
  var grammar = Tram.Data.grammar;

  function VocabStudy() {
    var studyState = React.useState(storage.loadStudyState);
    var state = studyState[0];
    var setState = studyState[1];

    var dateState = React.useState(function () {
      return getDateKey();
    });
    var todayKey = dateState[0];
    var setTodayKey = dateState[1];

    var nowState = React.useState(Date.now);
    var now = nowState[0];
    var setNow = nowState[1];

    var reviewModeState = React.useState(false);
    var isReview = reviewModeState[0];
    var setIsReview = reviewModeState[1];

    var flippedState = React.useState("");
    var flippedTerm = flippedState[0];
    var setFlippedTerm = flippedState[1];

    var errorState = React.useState("");
    var errorMsg = errorState[0];
    var setErrorMsg = errorState[1];

    var retryState = React.useState(0);
    var retryTick = retryState[0];
    var setRetryTick = retryState[1];

    var persist = React.useCallback(function (nextState) {
      try {
        storage.saveStudyState(nextState);
        setState(nextState);
        setErrorMsg("");
        return true;
      } catch (_) {
        setErrorMsg("Trình duyệt chưa lưu được tiến độ. Hãy kiểm tra dung lượng hoặc quyền lưu dữ liệu rồi thử lại.");
        return false;
      }
    }, []);

    React.useEffect(function () {
      var loaded = storage.loadStudyState();
      if (loaded.days[todayKey]) {
        setState(loaded);
      } else {
        storage.ensureDailyDeck(loaded, todayKey);
        persist(loaded);
      }

      function refreshClock() {
        setTodayKey(getDateKey());
        setNow(Date.now());
      }

      function onVisibility() {
        if (document.visibilityState === "visible") refreshClock();
      }

      var timer = window.setInterval(refreshClock, 15000);
      document.addEventListener("visibilitychange", onVisibility);

      return function () {
        window.clearInterval(timer);
        document.removeEventListener("visibilitychange", onVisibility);
        if ("speechSynthesis" in window) {
          try {
            window.speechSynthesis.cancel();
          } catch (_) {}
        }
      };
    }, [todayKey, retryTick, persist]);

    storage.useStorageSync([storage.KEYS.study], function () {
      setState(storage.loadStudyState());
    });

    var dayDeck = state.days[todayKey];
    var remainingNew = dayDeck
      ? dayDeck.terms.filter(function (term) {
          return dayDeck.completed.indexOf(term) === -1;
        })
      : [];
    var dueReview = Object.keys(state.cards)
      .filter(function (term) {
        return vocab.byTerm.has(term) && state.cards[term].due <= now;
      })
      .sort(function (a, b) {
        return state.cards[a].due - state.cards[b].due;
      });

    var activeTerm = (isReview ? dueReview : remainingNew)[0];
    var activeCard = activeTerm ? vocab.byTerm.get(activeTerm) : null;
    var isFlipped = !!(activeCard && flippedTerm === activeCard.term);

    var rateCard = React.useCallback(function (remembered) {
      if (!activeTerm) return;
      var ts = Date.now();
      var fresh = storage.loadStudyState();
      var currentKey = getDateKey();
      var deck = storage.ensureDailyDeck(fresh, currentKey);

      if (
        currentKey !== todayKey ||
        (!isReview && deck.completed.indexOf(activeTerm) !== -1) ||
        (isReview && fresh.cards[activeTerm] && fresh.cards[activeTerm].due > ts)
      ) {
        setState(fresh);
        setTodayKey(currentKey);
        setNow(ts);
        setFlippedTerm("");
        return;
      }

      var prevInterval = fresh.cards[activeTerm] ? fresh.cards[activeTerm].interval || 0 : 0;
      var nextInterval = remembered ? Math.min(60, Math.max(1, prevInterval * 2)) : 0;
      fresh.cards[activeTerm] = {
        interval: nextInterval,
        due: ts + (remembered ? nextInterval * 86400000 : 600000)
      };

      if (deck.terms.indexOf(activeTerm) !== -1 && deck.completed.indexOf(activeTerm) === -1) {
        deck.completed.push(activeTerm);
      }
      fresh.activeDays[currentKey] = true;

      if (persist(fresh)) {
        setFlippedTerm("");
        setNow(ts);
        if ("speechSynthesis" in window) {
          try {
            window.speechSynthesis.cancel();
          } catch (_) {}
        }
      }
    }, [activeTerm, todayKey, isReview, persist]);

    // PC keyboard shortcuts: Space to flip, 1 = Chưa nhớ, 2 = Đã nhớ.
    React.useEffect(function () {
      function onKeyDown(event) {
        if (!activeCard) return;
        var tag = event.target && event.target.tagName ? event.target.tagName.toLowerCase() : "";
        if (tag === "input" || tag === "textarea" || tag === "select" || event.ctrlKey || event.metaKey || event.altKey) {
          return;
        }
        if (event.code === "Space") {
          event.preventDefault();
          setFlippedTerm(function (prev) {
            return prev === activeCard.term ? "" : activeCard.term;
          });
        } else if (isFlipped && event.key === "1") {
          event.preventDefault();
          rateCard(false);
        } else if (isFlipped && event.key === "2") {
          event.preventDefault();
          rateCard(true);
        }
      }
      window.addEventListener("keydown", onKeyDown);
      return function () {
        window.removeEventListener("keydown", onKeyDown);
      };
    }, [activeCard, isFlipped, rateCard]);

    var doneCount = dayDeck ? dayDeck.completed.length : 0;
    var totalCount = dayDeck ? dayDeck.terms.length : vocab.dailyTarget;

    function switchMode(toReview) {
      setIsReview(toReview);
      if (toReview) setNow(Date.now());
      setFlippedTerm("");
      if ("speechSynthesis" in window) {
        try {
          window.speechSynthesis.cancel();
        } catch (_) {}
      }
    }

    return h(
      Fragment,
      null,
      h(
        "div",
        { className: "st-modes", "aria-label": "Bộ thẻ đang học" },
        h(
          "button",
          {
            type: "button",
            "aria-pressed": !isReview,
            onClick: function () {
              switchMode(false);
            }
          },
          "Từ mới ",
          h("b", null, remainingNew.length)
        ),
        h(
          "button",
          {
            type: "button",
            "aria-pressed": isReview,
            onClick: function () {
              switchMode(true);
            }
          },
          "Đến lịch ôn ",
          h("b", null, dueReview.length)
        )
      ),
      h(
        "div",
        { className: "st-columns" },
        h(
          "section",
          { className: "st-panel st-session" },
          h(
            "div",
            { className: "st-panel-title" },
            h("h2", null, isReview ? "Ôn lại từ đã học" : "Flashcard hôm nay"),
            h("span", null, isReview ? dueReview.length + " thẻ đến hạn" : doneCount + " / " + totalCount + " từ")
          ),
          !isReview ? h(ProgressBar, { done: doneCount, total: totalCount }) : null,
          activeCard
            ? h(
                Fragment,
                null,
                h(
                  "div",
                  { className: "st-cardface" + (isFlipped ? " reverse" : "") },
                  h(
                    "div",
                    { className: "st-cardmeta" },
                    h("span", null, activeCard.topic),
                    h(SpeechButton, { value: activeCard.term })
                  ),
                  h(
                    "button",
                    {
                      type: "button",
                      className: "st-flip",
                      onClick: function () {
                        setFlippedTerm(isFlipped ? "" : activeCard.term);
                      },
                      "aria-label": isFlipped ? "Xem lại mặt tiếng Anh" : "Lật thẻ để xem nghĩa"
                    },
                    h("small", null, activeCard.kind),
                    h("strong", { lang: "en" }, activeCard.term),
                    isFlipped
                      ? h(
                          Fragment,
                          null,
                          h("b", null, activeCard.meaning),
                          h("em", { lang: "en" }, activeCard.example)
                        )
                      : h(
                          "span",
                          null,
                          h(Icon, { name: "cards", size: 16 }),
                          " Chạm để lật thẻ"
                        )
                  )
                ),
                isFlipped
                  ? h(
                      "div",
                      { className: "st-actions" },
                      h(
                        "button",
                        {
                          type: "button",
                          className: "st-outline",
                          onClick: function () {
                            rateCard(false);
                          }
                        },
                        "Chưa nhớ"
                      ),
                      h(
                        "button",
                        {
                          type: "button",
                          className: "st-primary",
                          onClick: function () {
                            rateCard(true);
                          }
                        },
                        h(Icon, { name: "check", size: 17 }),
                        " Đã nhớ"
                      )
                    )
                  : null,
                h(
                  "p",
                  { className: "st-kbd-hint", "aria-hidden": "true" },
                  "Phím tắt: ",
                  h("kbd", null, "Space"),
                  " lật thẻ · ",
                  h("kbd", null, "1"),
                  " chưa nhớ · ",
                  h("kbd", null, "2"),
                  " đã nhớ"
                )
              )
            : h(
                "div",
                { className: "st-empty" },
                h(Icon, { name: "check", size: 28 }),
                h(
                  "h3",
                  null,
                  isReview
                    ? "Bạn đã ôn hết thẻ đến hạn"
                    : totalCount
                      ? "Đã hoàn thành bộ thẻ hôm nay"
                      : "Bạn đã học hết kho từ mới"
                ),
                h(
                  "p",
                  null,
                  isReview
                    ? "Các từ chưa nhớ sẽ quay lại sau 10 phút."
                    : "Mở mục Đến lịch ôn để luyện lại các từ đã học."
                )
              ),
          errorMsg
            ? h(
                "div",
                { role: "alert", className: "st-feedback incorrect" },
                errorMsg,
                h(
                  "button",
                  {
                    type: "button",
                    className: "st-outline",
                    onClick: function () {
                      setRetryTick(function (t) {
                        return t + 1;
                      });
                    }
                  },
                  "Thử lại"
                )
              )
            : null
        ),
        h(
          "aside",
          { className: "st-panel st-daily" },
          h(
            "span",
            { className: "st-section-icon" },
            h(Icon, { name: "calendar", size: 23 })
          ),
          h("h2", null, "Bộ từ hôm nay"),
          h("p", null, totalCount + " từ mới theo lộ trình từ cơ bản tới nâng cao."),
          h(
            "ul",
            null,
            (dayDeck ? dayDeck.terms : []).map(function (term) {
              var done = dayDeck.completed.indexOf(term) !== -1;
              return h(
                "li",
                { key: term },
                h("span", { lang: "en" }, term),
                h(
                  "span",
                  { className: "st-mark" + (done ? " done" : "") },
                  done ? h(Icon, { name: "check", size: 12 }) : null
                )
              );
            })
          )
        )
      )
    );
  }

  function GrammarQuiz(props) {
    var rule = props.rule;
    var answersState = React.useState(function () {
      var saved = storage.loadStudyState().grammarWork[rule.id];
      return Array.isArray(saved) ? saved.slice(0, rule.exercises.length) : [];
    });
    var answers = answersState[0];
    var setAnswers = answersState[1];

    var indexState = React.useState(function () {
      return answers.length;
    });
    var index = indexState[0];
    var setIndex = indexState[1];

    var inputState = React.useState("");
    var inputValue = inputState[0];
    var setInputValue = inputState[1];

    var noticeState = React.useState("");
    var notice = noticeState[0];
    var setNotice = noticeState[1];

    var currentExercise = rule.exercises[index];
    var isAnswered = answers[index] !== undefined;

    function persistAnswers(nextAnswers) {
      var fresh = storage.loadStudyState();
      fresh.grammarWork = Object.assign({}, fresh.grammarWork);
      fresh.grammarWork[rule.id] = nextAnswers;
      if (nextAnswers.length) {
        fresh.activeDays[getDateKey()] = true;
      }
      try {
        storage.saveStudyState(fresh);
        setNotice("");
      } catch (_) {
        setNotice("Tiến độ lần này chỉ được giữ đến khi đóng trang vì trình duyệt chưa lưu được dữ liệu.");
      }
      setAnswers(nextAnswers);
    }

    function isCorrectAnswer(given, expected) {
      return String(given || "").trim().toLowerCase() === String(expected || "").trim().toLowerCase();
    }

    var score = answers.filter(function (ans, idx) {
      return rule.exercises[idx] && isCorrectAnswer(ans, rule.exercises[idx][1]);
    }).length;

    return h(
      "section",
      { className: "st-panel st-quiz" },
      h(
        "div",
        { className: "st-panel-title" },
        h("h2", null, rule.title),
        h("span", null, rule.level)
      ),
      h(
        "div",
        { className: "st-rule-summary" },
        h("strong", null, rule.pattern),
        h("p", null, rule.note)
      ),
      currentExercise
        ? h(
            Fragment,
            null,
            h(
              "small",
              { className: "st-question-count" },
              "Câu " + (index + 1) + " / " + rule.exercises.length
            ),
            h(ProgressBar, { done: index, total: rule.exercises.length }),
            h("p", { className: "st-prompt", lang: "en" }, currentExercise[0]),
            h(
              "form",
              {
                className: "st-answer-form",
                onSubmit: function (event) {
                  event.preventDefault();
                  if (!isAnswered && inputValue.trim()) {
                    persistAnswers(answers.concat([inputValue.trim()]));
                  }
                }
              },
              h("label", { htmlFor: "st-answer" }, "Điền từ phù hợp"),
              h("small", null, "Gợi ý: " + currentExercise[2]),
              h(
                "div",
                null,
                h("input", {
                  id: "st-answer",
                  lang: "en",
                  autoComplete: "off",
                  spellCheck: false,
                  value: isAnswered ? answers[index] : inputValue,
                  readOnly: isAnswered,
                  onChange: function (event) {
                    setInputValue(event.target.value);
                  },
                  placeholder: "Nhập đáp án…"
                }),
                !isAnswered
                  ? h(
                      "button",
                      { type: "submit", className: "st-primary", disabled: !inputValue.trim() },
                      "Kiểm tra"
                    )
                  : null
              )
            ),
            isAnswered
              ? h(
                  "div",
                  {
                    className:
                      "st-feedback " +
                      (isCorrectAnswer(answers[index], currentExercise[1]) ? "correct" : "incorrect"),
                    role: "status"
                  },
                  h(
                    "strong",
                    null,
                    (isCorrectAnswer(answers[index], currentExercise[1]) ? "Chính xác" : "Đáp án đúng") +
                      " · " +
                      currentExercise[1]
                  ),
                  h("p", null, currentExercise[3]),
                  h(
                    "button",
                    {
                      type: "button",
                      className: "st-outline",
                      onClick: function () {
                        setInputValue("");
                        setIndex(index + 1);
                      }
                    },
                    index + 1 === rule.exercises.length ? "Xem lại cả bài" : "Câu tiếp theo"
                  )
                )
              : null
          )
        : h(
            Fragment,
            null,
            h(
              "div",
              { className: "st-quiz-score" },
              h(Icon, { name: "check", size: 23 }),
              h(
                "div",
                null,
                h("h3", null, "Đã hoàn thành chủ điểm"),
                h("p", null, "Bạn trả lời đúng " + score + " / " + rule.exercises.length + " câu.")
              )
            ),
            h("h3", { className: "st-review-title" }, "Xem lại toàn bộ bài"),
            h(
              "ol",
              { className: "st-quiz-review" },
              rule.exercises.map(function (item, idx) {
                return h(
                  "li",
                  { key: rule.id + "-" + idx },
                  h("p", { lang: "en" }, item[0].replace("___", item[1])),
                  h(
                    "small",
                    null,
                    "Bạn điền ",
                    h("b", null, answers[idx]),
                    " · Đáp án ",
                    h("b", null, item[1])
                  ),
                  h("p", { className: "st-small" }, item[3])
                );
              })
            ),
            h(
              "button",
              {
                type: "button",
                className: "st-outline",
                onClick: function () {
                  persistAnswers([]);
                  setInputValue("");
                  setIndex(0);
                }
              },
              "Làm lại chủ điểm"
            )
          ),
      notice ? h("p", { role: "status" }, notice) : null
    );
  }

  function GrammarStudy(props) {
    var rules = grammar.rules;
    var defaultId = (rules.find(function (r) {
      return r.id === props.initial;
    }) || rules[0]).id;

    var selectedState = React.useState(defaultId);
    var selectedId = selectedState[0];
    var setSelectedId = selectedState[1];

    var activeRule =
      rules.find(function (r) {
        return r.id === selectedId;
      }) || rules[0];

    return h(
      Fragment,
      null,
      h(
        "label",
        { className: "st-picker" },
        "Chọn chủ điểm",
        h(
          "select",
          {
            value: selectedId,
            onChange: function (event) {
              setSelectedId(event.target.value);
            }
          },
          vocab.levels.map(function (level) {
            return h(
              "optgroup",
              { key: level, label: level },
              rules
                .filter(function (r) {
                  return r.level === level;
                })
                .map(function (r) {
                  return h("option", { key: r.id, value: r.id }, r.title);
                })
            );
          })
        )
      ),
      h(GrammarQuiz, { key: selectedId, rule: activeRule })
    );
  }

  function StudyPage(props) {
    var topic = props.topic || "";
    var tabState = React.useState(topic ? "grammar" : "words");
    var tab = tabState[0];
    var setTab = tabState[1];

    return h(
      "div",
      { className: "st-view" },
      h(
        "header",
        { className: "st-heading" },
        h("h1", null, "Học hôm nay"),
        h("p", null, "Học 20 từ mới mỗi ngày, ôn lại bằng flashcard và luyện ngữ pháp qua từng câu.")
      ),
      h(
        "div",
        { className: "st-tabs" },
        h(
          "button",
          {
            type: "button",
            "aria-pressed": tab === "words",
            onClick: function () {
              setTab("words");
            }
          },
          h(Icon, { name: "cards" }),
          " Từ vựng"
        ),
        h(
          "button",
          {
            type: "button",
            "aria-pressed": tab === "grammar",
            onClick: function () {
              setTab("grammar");
            }
          },
          h(Icon, { name: "grammar" }),
          " Ngữ pháp"
        )
      ),
      tab === "words" ? h(VocabStudy, null) : h(GrammarStudy, { initial: topic })
    );
  }

  Tram.Pages.StudyPage = StudyPage;
})();
