(function () {
  "use strict";

  var Tram = (window.TramTOEIC = window.TramTOEIC || { Core: {}, Data: {}, Components: {}, Pages: {} });

  function generateId() {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      try {
        return crypto.randomUUID();
      } catch (_) {}
    }
    var bytes = new Uint8Array(16);
    if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
      crypto.getRandomValues(bytes);
    } else {
      for (var i = 0; i < 16; i++) {
        bytes[i] = Math.floor(Math.random() * 256);
      }
    }
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    var hex = [];
    for (var j = 0; j < 16; j++) {
      hex.push(bytes[j].toString(16).padStart(2, "0"));
    }
    return (
      hex.slice(0, 4).join("") +
      "-" +
      hex.slice(4, 6).join("") +
      "-" +
      hex.slice(6, 8).join("") +
      "-" +
      hex.slice(8, 10).join("") +
      "-" +
      hex.slice(10, 16).join("")
    );
  }

  function normalizeText(str) {
    return String(str == null ? "" : str)
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/gi, "d")
      .toLowerCase()
      .trim();
  }

  function getDateKey(date) {
    var d = date || new Date();
    return [
      d.getFullYear(),
      String(d.getMonth() + 1).padStart(2, "0"),
      String(d.getDate()).padStart(2, "0")
    ].join("-");
  }

  function formatDateVN(date) {
    return new Intl.DateTimeFormat("vi-VN", {
      day: "numeric",
      month: "long",
      year: "numeric"
    }).format(date || new Date());
  }

  function formatDateTimeVN(timestamp) {
    return new Intl.DateTimeFormat("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    }).format(timestamp);
  }

  function formatClock(ms) {
    var totalSeconds = Math.max(0, Math.ceil(ms / 1000));
    var mins = Math.floor(totalSeconds / 60).toString().padStart(2, "0");
    var secs = (totalSeconds % 60).toString().padStart(2, "0");
    return mins + ":" + secs;
  }

  function hashExam(exam, serialized) {
    var h1 = 2166136261;
    var h2 = 5381;
    for (var i = 0; i < serialized.length; i++) {
      var code = serialized.charCodeAt(i);
      h1 = Math.imul(h1 ^ code, 16777619);
      h2 = Math.imul(h2, 33) ^ code;
    }
    return exam.id + "-" + (h1 >>> 0).toString(36) + "-" + (h2 >>> 0).toString(36);
  }

  function calcExamDurationMs(part, guide, isListening) {
    if (!part) {
      return (isListening ? 45 : 75) * 60000;
    }
    var count = guide.reduce(function (sum, entry) {
      return sum + entry.group.questions.length;
    }, 0);
    return Math.ceil((count * (isListening ? 45 : 75)) / 100) * 60000;
  }

  function buildExamGuide(exam, part) {
    var first = 1;
    var guide = [];
    if (!exam || !Array.isArray(exam.groups)) return guide;
    exam.groups.forEach(function (group) {
      if (!part || group.part === part) {
        guide.push({
          group: group,
          index: guide.length,
          first: first
        });
      }
      first += group.questions.length;
    });
    return guide;
  }

  function scoreAttempt(attempt, guide) {
    var questions = [];
    guide.forEach(function (entry) {
      entry.group.questions.forEach(function (q) {
        questions.push(q);
      });
    });
    var answers = (attempt && attempt.answers) || {};
    var correct = 0;
    var blank = 0;
    for (var i = 0; i < questions.length; i++) {
      var q = questions[i];
      var chosen = answers[q.id];
      if (chosen === undefined) blank++;
      else if (chosen === q.answer) correct++;
    }
    return {
      total: questions.length,
      correct: correct,
      blank: blank,
      wrong: questions.length - correct - blank
    };
  }

  function getQuestionStatus(attempt, question) {
    var chosen = attempt && attempt.answers ? attempt.answers[question.id] : undefined;
    if (chosen === undefined) return "blank";
    return chosen === question.answer ? "correct" : "wrong";
  }

  function formatChoiceLabel(question, choiceIndex) {
    var letters = (Tram.Data.exam && Tram.Data.exam.choiceLetters) || "ABCD";
    if (choiceIndex === undefined || !question || !question.choices || question.choices[choiceIndex] === undefined) {
      return "Bỏ trống";
    }
    return letters[choiceIndex] + ". " + question.choices[choiceIndex];
  }

  function formatPartLabel(part) {
    var names = (Tram.Data.exam && Tram.Data.exam.partNames) || [];
    return part ? "Part " + part + " · " + (names[part] || "") : "Đề đầy đủ";
  }

  Object.assign(Tram.Core, {
    generateId: generateId,
    normalizeText: normalizeText,
    getDateKey: getDateKey,
    formatDateVN: formatDateVN,
    formatDateTimeVN: formatDateTimeVN,
    formatClock: formatClock,
    hashExam: hashExam,
    calcExamDurationMs: calcExamDurationMs,
    buildExamGuide: buildExamGuide,
    scoreAttempt: scoreAttempt,
    getQuestionStatus: getQuestionStatus,
    formatChoiceLabel: formatChoiceLabel,
    formatPartLabel: formatPartLabel
  });
})();
