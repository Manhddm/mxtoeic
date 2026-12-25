(function () {
  "use strict";

  var Tram = (window.TramTOEIC = window.TramTOEIC || { Core: {}, Data: {}, Components: {}, Pages: {} });
  var React = Tram.UI.React;

  var KEYS = {
    study: "toeic-study-v1",
    activeExam: "toeic:active:v1",
    history: "toeic:history:v1",
    mastered: "toeic:mastered:v1",
    snapshotPrefix: "toeic:snapshot:",
    audioPrefix: "toeic:audio:",
    deviceOwner: "tram-device-owner",
    deviceId: "tram-device-id"
  };

  var EVENTS = {
    studyUpdate: "toeic-study-update",
    practiceUpdate: "toeic:practice-update"
  };

  var sessionHistoryFallback = new Map();

  function isPlainObject(value) {
    return !!value && typeof value === "object" && !Array.isArray(value);
  }

  function readJSON(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return fallback;
      var parsed = JSON.parse(raw);
      return parsed == null ? fallback : parsed;
    } catch (_) {
      return fallback;
    }
  }

  function writeJSON(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  function removeKey(key) {
    try {
      localStorage.removeItem(key);
    } catch (_) {}
  }

  function createEmptyStudyState() {
    return { cursor: 0, days: {}, cards: {}, activeDays: {}, grammarWork: {} };
  }

  function sanitizeStudyState(raw) {
    if (!isPlainObject(raw)) return createEmptyStudyState();
    var days = isPlainObject(raw.days) ? raw.days : {};
    var cleanDays = {};
    Object.keys(days).forEach(function (k) {
      var entry = days[k];
      if (isPlainObject(entry)) {
        cleanDays[k] = {
          terms: Array.isArray(entry.terms) ? entry.terms : [],
          completed: Array.isArray(entry.completed) ? entry.completed : []
        };
      }
    });
    return {
      cursor: Number.isInteger(raw.cursor) ? raw.cursor : 0,
      days: cleanDays,
      cards: isPlainObject(raw.cards) ? raw.cards : {},
      activeDays: isPlainObject(raw.activeDays) ? raw.activeDays : {},
      grammarWork: isPlainObject(raw.grammarWork) ? raw.grammarWork : {}
    };
  }

  function loadStudyState() {
    return sanitizeStudyState(readJSON(KEYS.study, null));
  }

  function saveStudyState(state) {
    writeJSON(KEYS.study, state);
    window.dispatchEvent(new Event(EVENTS.studyUpdate));
  }

  function ensureDailyDeck(state, dateKey) {
    var vocabData = Tram.Data.vocab;
    var dailyTarget = (vocabData && vocabData.dailyTarget) || 20;
    if (!state.days[dateKey]) {
      var sorted = (vocabData && vocabData.sortedByLevel) || [];
      var terms = sorted
        .filter(function (item) {
          return !state.cards[item.term];
        })
        .slice(0, dailyTarget)
        .map(function (item) {
          return item.term;
        });
      state.days[dateKey] = { terms: terms, completed: [] };
      state.cursor = Math.max(state.cursor, Object.keys(state.cards).length + terms.length);
    }
    return state.days[dateKey];
  }

  function getStudyStats() {
    var state = loadStudyState();
    var todayKey = Tram.Core.getDateKey();
    var cursorDate = new Date();
    var streak = 0;

    if (!state.activeDays[todayKey]) {
      cursorDate.setDate(cursorDate.getDate() - 1);
    }
    while (state.activeDays[Tram.Core.getDateKey(cursorDate)]) {
      streak++;
      cursorDate.setDate(cursorDate.getDate() - 1);
    }

    return {
      today: state.days[todayKey] && Array.isArray(state.days[todayKey].completed)
        ? state.days[todayKey].completed.length
        : 0,
      total: Object.keys(state.cards).length,
      streak: streak
    };
  }

  function dispatchPracticeUpdate() {
    window.dispatchEvent(new Event(EVENTS.practiceUpdate));
  }

  function loadActiveExam() {
    var active = readJSON(KEYS.activeExam, null);
    if (!isPlainObject(active) || !active.id || !active.version) return null;
    if (!isPlainObject(active.answers)) active.answers = {};
    return active;
  }

  function saveActiveExam(attempt) {
    writeJSON(KEYS.activeExam, attempt);
    dispatchPracticeUpdate();
  }

  function clearActiveExam(attemptId) {
    try {
      var current = loadActiveExam();
      if (!attemptId || (current && current.id === attemptId)) {
        localStorage.removeItem(KEYS.activeExam);
      }
    } catch (_) {}
    dispatchPracticeUpdate();
  }

  function loadHistory() {
    var stored = readJSON(KEYS.history, []);
    var list = Array.isArray(stored) ? stored.slice() : [];
    sessionHistoryFallback.forEach(function (item) {
      list.push(item);
    });
    var byId = new Map();
    list.forEach(function (item) {
      if (isPlainObject(item) && item.id) {
        byId.set(item.id, item);
      }
    });
    return Array.from(byId.values()).sort(function (a, b) {
      return (b.finished || 0) - (a.finished || 0);
    });
  }

  function saveAttemptToHistory(attempt) {
    sessionHistoryFallback.set(attempt.id, attempt);
    var merged = loadHistory();
    writeJSON(KEYS.history, merged);
    return merged;
  }

  function loadMastered() {
    var data = readJSON(KEYS.mastered, {});
    return isPlainObject(data) ? data : {};
  }

  function saveMastered(map) {
    writeJSON(KEYS.mastered, map);
    dispatchPracticeUpdate();
  }

  function saveExamSnapshot(version, serialized, examObj) {
    if (Tram.Data.exam && Tram.Data.exam.cacheSnapshot) {
      Tram.Data.exam.cacheSnapshot(version, examObj);
    }
    var key = KEYS.snapshotPrefix + version;
    if (!localStorage.getItem(key)) {
      localStorage.setItem(key, serialized);
    }
  }

  function clearAttemptAudioSession(attemptId) {
    if (!attemptId) return;
    var prefix = KEYS.audioPrefix + attemptId + ":";
    try {
      for (var i = sessionStorage.length - 1; i >= 0; i--) {
        var key = sessionStorage.key(i);
        if (key && key.indexOf(prefix) === 0) {
          sessionStorage.removeItem(key);
        }
      }
    } catch (_) {}
  }

  function useStorageSync(watchKeys, callback) {
    var callbackRef = React.useRef(callback);
    callbackRef.current = callback;
    var keysRef = React.useRef(watchKeys);
    keysRef.current = watchKeys;

    React.useEffect(function () {
      function onStorage(event) {
        if (!event.key || !keysRef.current || keysRef.current.indexOf(event.key) !== -1) {
          callbackRef.current(event);
        }
      }
      window.addEventListener("storage", onStorage);
      return function () {
        window.removeEventListener("storage", onStorage);
      };
    }, []);
  }

  function isBackupKey(key) {
    return (
      key === KEYS.study ||
      /^toeic:(active:v1|history:v1|snapshot:[\w.-]+|mastered:v1)$/.test(key)
    );
  }

  function collectBackupData() {
    var data = {};
    for (var i = 0; i < localStorage.length; i++) {
      var key = localStorage.key(i);
      if (key && isBackupKey(key)) {
        data[key] = localStorage.getItem(key);
      }
    }
    return data;
  }

  async function initOptionalCloudSync(userId, setStatus) {
    if (!userId) return function () {};

    var endpoint = "/api/progress";
    var prevOwner = localStorage.getItem(KEYS.deviceOwner);
    if (prevOwner && prevOwner !== userId) {
      Object.keys(collectBackupData()).forEach(removeKey);
      removeKey(KEYS.deviceId);
    }
    localStorage.setItem(KEYS.deviceOwner, userId);

    var deviceId = localStorage.getItem(KEYS.deviceId) || Tram.Core.generateId();
    localStorage.setItem(KEYS.deviceId, deviceId);

    var disposed = false;
    var syncing = false;
    var pending = false;
    var lastPayload = "";
    var timer = null;

    if (Object.keys(collectBackupData()).length === 0) {
      try {
        var resp = await fetch(endpoint, {
          cache: "no-store",
          signal: AbortSignal.timeout ? AbortSignal.timeout(4500) : undefined
        });
        if (resp.ok) {
          var json = await resp.json();
          if (isPlainObject(json && json.data)) {
            Object.keys(json.data).forEach(function (k) {
              if (isBackupKey(k) && typeof json.data[k] === "string") {
                localStorage.setItem(k, json.data[k]);
              }
            });
          }
        }
      } catch (_) {}
    }

    async function flush() {
      if (disposed) return;
      if (syncing) {
        pending = true;
        return;
      }
      var data = collectBackupData();
      if (!Object.keys(data).length) return;
      var payload = JSON.stringify({ device: deviceId, data: data });
      if (payload === lastPayload) return;

      syncing = true;
      try {
        var res = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: payload,
          signal: AbortSignal.timeout ? AbortSignal.timeout(8000) : undefined
        });
        if (!res.ok) throw new Error("backup");
        lastPayload = payload;
        if (!disposed) setStatus("Đã sao lưu tiến độ");
      } catch (_) {
        if (!disposed) setStatus("Đã lưu trên thiết bị");
      } finally {
        syncing = false;
        if (pending) {
          pending = false;
          schedule();
        }
      }
    }

    function schedule() {
      clearTimeout(timer);
      timer = setTimeout(flush, 1100);
    }

    function onVisibility() {
      if (document.visibilityState === "hidden") flush();
    }

    var syncEvents = [EVENTS.studyUpdate, EVENTS.practiceUpdate, "online", "focus", "storage"];
    syncEvents.forEach(function (evt) {
      window.addEventListener(evt, schedule);
    });
    document.addEventListener("visibilitychange", onVisibility);
    schedule();

    return function cleanup() {
      disposed = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibility);
      syncEvents.forEach(function (evt) {
        window.removeEventListener(evt, schedule);
      });
    };
  }

  Tram.Core.storage = {
    KEYS: KEYS,
    EVENTS: EVENTS,
    readJSON: readJSON,
    writeJSON: writeJSON,
    removeKey: removeKey,
    loadStudyState: loadStudyState,
    saveStudyState: saveStudyState,
    ensureDailyDeck: ensureDailyDeck,
    getStudyStats: getStudyStats,
    loadActiveExam: loadActiveExam,
    saveActiveExam: saveActiveExam,
    clearActiveExam: clearActiveExam,
    loadHistory: loadHistory,
    saveAttemptToHistory: saveAttemptToHistory,
    loadMastered: loadMastered,
    saveMastered: saveMastered,
    saveExamSnapshot: saveExamSnapshot,
    clearAttemptAudioSession: clearAttemptAudioSession,
    dispatchPracticeUpdate: dispatchPracticeUpdate,
    useStorageSync: useStorageSync,
    initOptionalCloudSync: initOptionalCloudSync
  };
})();
