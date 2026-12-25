(function () {
  "use strict";

  var Tram = window.TramTOEIC;
  var React = Tram.UI.React;
  var h = Tram.UI.h;
  var Fragment = Tram.UI.Fragment;
  var Icon = Tram.Components.Icon;
  var formatClock = Tram.Core.formatClock;
  var KEYS = Tram.Core.storage.KEYS;

  function TimedAudioBar(props) {
    var group = props.group;
    var attemptId = props.attemptId;
    var advance = props.advance;

    var audioRef = React.useRef(null);
    var sessionKey = KEYS.audioPrefix + attemptId + ":" + group.id;

    function readSession() {
      try {
        return JSON.parse(sessionStorage.getItem(sessionKey) || "{}");
      } catch (_) {
        return {};
      }
    }

    function writeSession(payload) {
      try {
        sessionStorage.setItem(sessionKey, JSON.stringify(payload));
      } catch (_) {}
    }

    var savedRef = React.useRef(readSession());
    var waitState = React.useState(savedRef.current.waitUntil || 0);
    var waitUntil = waitState[0];
    var setWaitUntil = waitState[1];

    var nowState = React.useState(Date.now);
    var now = nowState[0];
    var setNow = nowState[1];

    var statusState = React.useState("loading");
    var status = statusState[0];
    var setStatus = statusState[1];

    var posState = React.useState(0);
    var currentPos = posState[0];
    var setCurrentPos = posState[1];

    var retryState = React.useState(0);
    var retryCount = retryState[0];
    var setRetryCount = retryState[1];

    var advancedRef = React.useRef(false);
    var startedRef = React.useRef(false);
    var lastSavedSecondRef = React.useRef(-1);
    var advanceRef = React.useRef(advance);
    advanceRef.current = advance;

    var playTrack = React.useCallback(function () {
      var el = audioRef.current;
      if (!el) return;
      var result = el.play();
      if (result && typeof result.catch === "function") {
        result.catch(function (err) {
          if (err && err.name === "AbortError") return;
          setStatus("blocked");
        });
      }
    }, []);

    var attemptAutoStart = React.useCallback(function () {
      var el = audioRef.current;
      if (waitUntil || !el || startedRef.current) return;
      startedRef.current = true;
      var duration = el.duration;
      if (savedRef.current.position && Number.isFinite(duration) && duration > 0.2) {
        try {
          el.currentTime = Math.min(savedRef.current.position, duration - 0.1);
        } catch (_) {}
      }
      playTrack();
    }, [waitUntil, playTrack]);

    // Pause audio cleanly on unmount (important on iOS Safari).
    React.useEffect(function () {
      return function () {
        if (audioRef.current) {
          try {
            audioRef.current.pause();
          } catch (_) {}
        }
      };
    }, []);

    // Handle already-cached/ready metadata on mount or retry.
    React.useEffect(function () {
      startedRef.current = false;
      var el = audioRef.current;
      if (!waitUntil && el && el.readyState >= 1) {
        attemptAutoStart();
      }
    }, [retryCount, waitUntil, attemptAutoStart]);

    // Countdown between listening groups.
    React.useEffect(function () {
      if (!waitUntil) return;
      function tick() {
        var ts = Date.now();
        setNow(ts);
        if (ts >= waitUntil && !advancedRef.current) {
          advancedRef.current = true;
          advanceRef.current();
        }
      }
      tick();
      var timer = window.setInterval(tick, 250);
      return function () {
        window.clearInterval(timer);
      };
    }, [waitUntil]);

    function handleEnded() {
      var deadline = Date.now() + Math.max(5500, 6000 * group.questions.length);
      writeSession({ waitUntil: deadline });
      setWaitUntil(deadline);
    }

    function handleTimeUpdate(event) {
      var el = event.currentTarget;
      var sec = el.currentTime;
      setCurrentPos(sec);
      var floored = Math.floor(sec);
      if (!el.ended && !waitUntil && floored !== lastSavedSecondRef.current) {
        lastSavedSecondRef.current = floored;
        writeSession({ position: floored });
      }
    }

    function handleManualPlay() {
      startedRef.current = true;
      playTrack();
    }

    function handleRetry() {
      startedRef.current = false;
      lastSavedSecondRef.current = -1;
      setStatus("loading");
      setRetryCount(function (c) {
        return c + 1;
      });
    }

    var title = waitUntil
      ? "Thời gian chọn đáp án"
      : status === "playing"
        ? "Đang phát đoạn nghe"
        : status === "blocked"
          ? "Chạm để bắt đầu nghe"
          : status === "failed"
            ? "Chưa tải được đoạn nghe"
            : "Đang tải đoạn nghe";

    var subtitle = waitUntil
      ? "Tự chuyển sau " + Math.max(0, Math.ceil((waitUntil - now) / 1000)) + " giây"
      : status === "playing"
        ? formatClock(currentPos * 1000)
        : "Phần nghe phát lần lượt theo thứ tự đề.";

    return h(
      "div",
      { className: "px-listenbar" },
      h(Icon, { name: "headphones", size: 23 }),
      h(
        "div",
        { className: "px-grow" },
        h("strong", null, title),
        h("small", null, subtitle)
      ),
      group.audio
        ? h(
            Fragment,
            null,
            h("audio", {
              key: retryCount,
              ref: audioRef,
              src: group.audio,
              preload: "auto",
              onLoadedMetadata: attemptAutoStart,
              onCanPlay: attemptAutoStart,
              onPlaying: function () {
                setStatus("playing");
              },
              onTimeUpdate: handleTimeUpdate,
              onEnded: handleEnded,
              onError: function () {
                setStatus("failed");
              }
            }),
            status === "blocked" && !waitUntil
              ? h(
                  "button",
                  { type: "button", className: "px-secondary", onClick: handleManualPlay },
                  "Phát đoạn nghe"
                )
              : null,
            status === "failed" && !waitUntil
              ? h(
                  Fragment,
                  null,
                  h(
                    "button",
                    { type: "button", className: "px-secondary", onClick: handleRetry },
                    "Thử tải lại"
                  ),
                  h(
                    "button",
                    { type: "button", className: "px-text", onClick: advance },
                    "Bỏ qua đoạn"
                  )
                )
              : null
          )
        : h(
            "button",
            { type: "button", className: "px-secondary", onClick: advance },
            "Tiếp tục"
          )
    );
  }

  function ExamMediaGroup(props) {
    var group = props.group;
    var replay = !!props.replay;
    var examMode = !!props.examMode;

    return h(
      Fragment,
      null,
      group.image
        ? h("img", {
            className: "px-photo",
            src: group.image,
            alt: "Ảnh minh họa câu hỏi Part " + group.part,
            loading: "lazy",
            decoding: "async"
          })
        : null,
      group.content ? h("div", { className: "px-material", lang: "en" }, group.content) : null,
      replay && group.audio
        ? h(
            "div",
            { className: "px-audio" },
            h(
              "span",
              null,
              h(Icon, { name: "headphones", size: 17 }),
              " ",
              examMode ? "Đoạn nghe" : "Nghe lại"
            ),
            h("audio", {
              key: group.id,
              "aria-label": "Đoạn nghe tiếng Anh",
              src: group.audio,
              controls: true,
              preload: "none"
            })
          )
        : null,
      replay && group.transcript && !examMode
        ? h(
            "details",
            { key: "script-" + group.id, className: "px-script" },
            h("summary", null, "Lời thoại tiếng Anh"),
            h("div", { className: "px-material", lang: "en" }, group.transcript)
          )
        : null
    );
  }

  Tram.Components.TimedAudioBar = TimedAudioBar;
  Tram.Components.ExamMediaGroup = ExamMediaGroup;
})();
