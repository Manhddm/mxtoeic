(function () {
  "use strict";

  var Tram = window.TramTOEIC;
  var React = Tram.UI.React;
  var h = Tram.UI.h;
  var Fragment = Tram.UI.Fragment;

  var Icon = Tram.Components.Icon;
  var dictationData = Tram.Data.dictation;

  function DictationExercise(props) {
    var text = props.text;
    var file = props.file;
    var rate = props.rate;

    var audioRef = React.useRef(null);
    var inputState = React.useState("");
    var input = inputState[0];
    var setInput = inputState[1];

    var checkedState = React.useState(false);
    var checked = checkedState[0];
    var setChecked = checkedState[1];

    var playedState = React.useState(false);
    var hasPlayed = playedState[0];
    var setHasPlayed = playedState[1];

    var playingState = React.useState(false);
    var isPlaying = playingState[0];
    var setIsPlaying = playingState[1];

    var errorState = React.useState("");
    var errorMsg = errorState[0];
    var setErrorMsg = errorState[1];

    React.useEffect(function () {
      var el = audioRef.current;
      return function () {
        if (el) {
          try {
            el.pause();
          } catch (_) {}
        }
      };
    }, []);

    React.useEffect(
      function () {
        if (audioRef.current) {
          audioRef.current.playbackRate = rate;
        }
      },
      [rate]
    );

    var playSentence = React.useCallback(async function () {
      var el = audioRef.current;
      if (!el) return;
      setErrorMsg("");
      try {
        el.currentTime = 0;
        el.playbackRate = rate;
        await el.play();
        setHasPlayed(true);
      } catch (err) {
        if (!(err instanceof DOMException && err.name === "AbortError")) {
          setErrorMsg("Chưa phát được câu này. Hãy kiểm tra thư mục media rồi nhấn nghe lại.");
        }
      }
    }, [rate]);

    // PC shortcut: Alt + R replays audio cleanly without leaving textarea.
    React.useEffect(
      function () {
        function onKeyDown(event) {
          if (event.altKey && (event.key === "r" || event.key === "R")) {
            event.preventDefault();
            playSentence();
          }
        }
        window.addEventListener("keydown", onKeyDown);
        return function () {
          window.removeEventListener("keydown", onKeyDown);
        };
      },
      [playSentence]
    );

    var diffTokens = checked ? dictationData.diff(text, input) : [];
    var isExact =
      checked &&
      diffTokens.every(function (token) {
        return token.kind === "match";
      });

    return h(
      Fragment,
      null,
      h(
        "div",
        { className: "dt-audio" },
        h("span", { className: "dt-sound" }, h(Icon, { name: "headphones", size: 26 })),
        h("audio", {
          ref: audioRef,
          src: "./media/dictation/" + file,
          preload: "auto",
          onLoadedMetadata: function (event) {
            event.currentTarget.playbackRate = rate;
          },
          onPlay: function (event) {
            event.currentTarget.playbackRate = rate;
            setIsPlaying(true);
          },
          onPause: function () {
            setIsPlaying(false);
          },
          onEnded: function () {
            setIsPlaying(false);
          }
        }),
        h(
          "button",
          { type: "button", className: "st-primary", onClick: playSentence },
          h(Icon, { name: "play", size: 16 }),
          hasPlayed ? "Nghe lại" : "Nghe câu"
        ),
        isPlaying
          ? h(
              "button",
              {
                type: "button",
                className: "dt-link",
                onClick: function () {
                  if (audioRef.current) audioRef.current.pause();
                }
              },
              "Tạm dừng"
            )
          : null
      ),
      errorMsg ? h("p", { role: "alert", className: "dt-error" }, errorMsg) : null,
      h(
        "form",
        {
          onSubmit: function (event) {
            event.preventDefault();
            setChecked(true);
          }
        },
        h("label", { className: "dt-label", htmlFor: "dt-answer" }, "Câu bạn nghe được"),
        h("textarea", {
          id: "dt-answer",
          lang: "en",
          autoComplete: "off",
          spellCheck: false,
          rows: 3,
          placeholder: "Gõ lại câu tiếng Anh vừa nghe…",
          value: input,
          onChange: function (event) {
            setInput(event.target.value);
            setChecked(false);
          },
          onKeyDown: function (event) {
            if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
              event.preventDefault();
              setChecked(true);
            }
          }
        }),
        h(
          "div",
          { className: "dt-submit-row" },
          h("button", { type: "submit", className: "st-primary" }, "Kiểm tra đáp án"),
          h(
            "small",
            { className: "dt-shortcut-hint", "aria-hidden": "true" },
            h("kbd", null, "Alt+R"),
            " nghe lại · ",
            h("kbd", null, "Ctrl+Enter"),
            " kiểm tra"
          )
        )
      ),
      checked
        ? h(
            "div",
            { className: "dt-result" + (isExact ? " correct" : ""), role: "status" },
            h("strong", null, isExact ? "Chính xác" : "Chưa khớp với lời thoại"),
            !isExact
              ? h(
                  "div",
                  { className: "dt-comparison", "aria-label": "Đối chiếu từng từ" },
                  diffTokens.map(function (tok, idx) {
                    if (tok.kind === "match") {
                      return h("bdi", { key: idx, lang: "en" }, tok.typed);
                    }
                    if (tok.kind === "missing") {
                      return h(
                        "mark",
                        { key: idx, className: "dt-missing" },
                        h("small", null, "Thiếu"),
                        " ",
                        h("ins", { lang: "en" }, tok.expected)
                      );
                    }
                    if (tok.kind === "extra") {
                      return h(
                        "mark",
                        { key: idx, className: "dt-wrong" },
                        h("small", null, "Thừa"),
                        " ",
                        h("del", { lang: "en" }, tok.typed)
                      );
                    }
                    return h(
                      "mark",
                      { key: idx, className: "dt-wrong" },
                      h("small", null, "Sai"),
                      " ",
                      h("del", { lang: "en" }, tok.typed),
                      " ",
                      h("small", null, "→"),
                      " ",
                      h("ins", { lang: "en" }, tok.expected)
                    );
                  })
                )
              : null,
            h("span", null, "Lời thoại gốc"),
            h("p", { lang: "en" }, text)
          )
        : null
    );
  }

  function DictationPage() {
    var groups = dictationData.groups;
    var groupIndexState = React.useState(0);
    var groupIndex = groupIndexState[0];
    var setGroupIndex = groupIndexState[1];

    var sentenceIndexState = React.useState(0);
    var sentenceIndex = sentenceIndexState[0];
    var setSentenceIndex = sentenceIndexState[1];

    var rateState = React.useState(1);
    var rate = rateState[0];
    var setRate = rateState[1];

    var currentGroup = groups[groupIndex];
    var currentSentence = currentGroup.sentences[sentenceIndex];
    var partGroups = groups.filter(function (g) {
      return g.part === currentGroup.part;
    });

    function selectGroup(nextGroupIndex) {
      setGroupIndex(nextGroupIndex);
      setSentenceIndex(0);
    }

    function stepSentence(delta) {
      var nextIdx = sentenceIndex + delta;
      if (nextIdx >= 0 && nextIdx < currentGroup.sentences.length) {
        setSentenceIndex(nextIdx);
        return;
      }
      var nextGroupIdx = groupIndex + delta;
      if (groups[nextGroupIdx] && groups[nextGroupIdx].part === currentGroup.part) {
        setGroupIndex(nextGroupIdx);
        setSentenceIndex(delta > 0 ? 0 : groups[nextGroupIdx].sentences.length - 1);
      }
    }

    return h(
      "div",
      { className: "st-view dt-view" },
      h(
        "header",
        { className: "st-heading" },
        h("h1", null, "Nghe chép chính tả"),
        h("p", null, "Nghe từng câu, gõ lại bằng tiếng Anh rồi đối chiếu với lời thoại gốc.")
      ),
      h(
        "div",
        { className: "st-tabs" },
        [3, 4].map(function (part) {
          var count = groups
            .filter(function (g) {
              return g.part === part;
            })
            .reduce(function (sum, g) {
              return sum + g.sentences.length;
            }, 0);
          return h(
            "button",
            {
              key: part,
              type: "button",
              "aria-pressed": currentGroup.part === part,
              onClick: function () {
                if (part !== currentGroup.part) {
                  selectGroup(
                    groups.findIndex(function (g) {
                      return g.part === part;
                    })
                  );
                }
              }
            },
            "Part " + part + " · " + (part === 3 ? "Hội thoại" : "Bài nói") + " ",
            h("span", null, count + " câu")
          );
        })
      ),
      h(
        "section",
        { className: "st-panel dt-panel" },
        h(
          "div",
          { className: "dt-selects" },
          h(
            "label",
            null,
            "Chọn đoạn",
            h(
              "select",
              {
                value: groupIndex,
                onChange: function (event) {
                  selectGroup(Number(event.target.value));
                }
              },
              partGroups.map(function (g, idx) {
                return h(
                  "option",
                  { key: g.id, value: groups.indexOf(g) },
                  (currentGroup.part === 3 ? "Hội thoại " : "Bài nói ") + (idx + 1)
                );
              })
            )
          ),
          h(
            "label",
            null,
            "Chọn câu",
            h(
              "select",
              {
                value: sentenceIndex,
                onChange: function (event) {
                  setSentenceIndex(Number(event.target.value));
                }
              },
              currentGroup.sentences.map(function (s, idx) {
                return h(
                  "option",
                  { key: s.file, value: idx },
                  "Câu " + (idx + 1) + " / " + currentGroup.sentences.length
                );
              })
            )
          )
        ),
        h(
          "div",
          { className: "dt-speeds", role: "group", "aria-label": "Tốc độ nghe" },
          h("span", null, "Tốc độ nghe"),
          dictationData.speeds.map(function (spd) {
            return h(
              "button",
              {
                key: spd,
                type: "button",
                "aria-pressed": rate === spd,
                onClick: function () {
                  setRate(spd);
                }
              },
              spd.toLocaleString("vi-VN") + "×"
            );
          })
        ),
        h(DictationExercise, {
          key: currentSentence.file,
          text: currentSentence.text,
          file: currentSentence.file,
          rate: rate
        }),
        h(
          "div",
          { className: "dt-nav" },
          h(
            "button",
            {
              type: "button",
              className: "st-outline",
              disabled: currentGroup === partGroups[0] && sentenceIndex === 0,
              onClick: function () {
                stepSentence(-1);
              }
            },
            "Câu trước"
          ),
          h(
            "button",
            {
              type: "button",
              className: "st-outline",
              disabled:
                currentGroup === partGroups[partGroups.length - 1] &&
                sentenceIndex === currentGroup.sentences.length - 1,
              onClick: function () {
                stepSentence(1);
              }
            },
            "Câu tiếp theo"
          )
        )
      )
    );
  }

  Tram.Pages.DictationPage = DictationPage;
})();
