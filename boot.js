"use strict";

(function () {
  var STORAGE_KEY = "newtab_state_v1";
  var BG_STORAGE_KEY = "newtab_custom_bg_v1";
  var LEGACY_THEMES = {
    slate: "obsidian",
    midnight: "nordic",
    forest: "moss",
  };
  var VALID_THEMES = {
    aurora: true,
    "aurora-light": true,
    amber: true,
    obsidian: true,
    studio: true,
    nordic: true,
    moss: true,
  };

  var root = document.documentElement;
  var theme = "aurora";

  try {
    var raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      var parsed = JSON.parse(raw);
      var s = parsed && typeof parsed.settings === "object" ? parsed.settings : null;
      if (s) {
        var candidate = LEGACY_THEMES[s.theme] || s.theme;
        if (typeof candidate === "string" && VALID_THEMES[candidate]) {
          theme = candidate;
        }
        if (typeof s.tileSize === "number" && isFinite(s.tileSize)) {
          var size = Math.min(136, Math.max(88, Math.round(s.tileSize / 4) * 4));
          root.style.setProperty("--tile", size + "px");
        }
        if (s.showClock === false) {
          root.dataset.hideClock = "true";
        }
        if (s.showSearch === false) {
          root.dataset.hideSearch = "true";
        }
      }
    }

    var bg = localStorage.getItem(BG_STORAGE_KEY);
    if (typeof bg === "string" && bg.indexOf("data:image/") === 0) {
      root.dataset.customBg = "true";
      root.style.setProperty("--custom-bg", 'url("' + bg + '")');
    }
  } catch (e) {
    // Ignore storage access errors
  }

  root.dataset.theme = theme;
  root.style.colorScheme = theme === "aurora-light" || theme === "studio" ? "light" : "dark";
})();
