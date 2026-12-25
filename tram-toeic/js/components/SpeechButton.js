(function () {
  "use strict";

  var Tram = window.TramTOEIC;
  var React = Tram.UI.React;
  var h = Tram.UI.h;
  var Icon = Tram.Components.Icon;

  function SpeechButton(props) {
    var value = props.value;
    var errorState = React.useState("");
    var errorMsg = errorState[0];
    var setErrorMsg = errorState[1];
    var speakingState = React.useState(false);
    var speaking = speakingState[0];
    var setSpeaking = speakingState[1];
    var activeUtteranceRef = React.useRef(null);

    React.useEffect(function () {
      return function () {
        if (
          activeUtteranceRef.current &&
          typeof window !== "undefined" &&
          "speechSynthesis" in window
        ) {
          try {
            window.speechSynthesis.cancel();
          } catch (_) {}
          activeUtteranceRef.current = null;
        }
      };
    }, [value]);

    function handleSpeak() {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        setErrorMsg("Trình duyệt này chưa hỗ trợ phát âm.");
        return;
      }

      setErrorMsg("");
      try {
        window.speechSynthesis.cancel();
      } catch (_) {}

      var utterance = new SpeechSynthesisUtterance(value);
      utterance.lang = "en-US";
      utterance.rate = 0.9;
      activeUtteranceRef.current = utterance;

      utterance.onstart = function () {
        if (activeUtteranceRef.current === utterance) setSpeaking(true);
      };
      utterance.onend = function () {
        if (activeUtteranceRef.current === utterance) {
          activeUtteranceRef.current = null;
          setSpeaking(false);
        }
      };
      utterance.onerror = function (event) {
        if (activeUtteranceRef.current === utterance) {
          activeUtteranceRef.current = null;
          setSpeaking(false);
        }
        if (event && event.error !== "interrupted" && event.error !== "canceled") {
          setErrorMsg("Chưa phát được âm thanh. Hãy kiểm tra giọng đọc tiếng Anh trên thiết bị.");
        }
      };

      try {
        window.speechSynthesis.speak(utterance);
      } catch (_) {
        activeUtteranceRef.current = null;
        setSpeaking(false);
        setErrorMsg("Chưa phát được âm thanh. Hãy thử lại.");
      }
    }

    return h(
      "span",
      { className: "st-sound-wrap" },
      h(
        "button",
        {
          type: "button",
          onClick: handleSpeak,
          className: "st-sound" + (speaking ? " is-speaking" : ""),
          "aria-label": "Nghe phát âm " + value
        },
        h(Icon, { name: "headphones", size: 17 })
      ),
      errorMsg ? h("small", { role: "status" }, errorMsg) : null
    );
  }

  Tram.Components.SpeechButton = SpeechButton;
})();
