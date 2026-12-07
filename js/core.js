/* Nimbus OS — core: settings, sound, dialogs, notifications, app registry */
(function (N) {
  "use strict";

  /* ---------- tiny helpers ---------- */
  N.$ = function (sel, root) {
    return (root || document).querySelector(sel);
  };
  N.$$ = function (sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  };
  N.clamp = function (v, min, max) {
    return Math.min(max, Math.max(min, v));
  };
  N.uid = function (prefix) {
    return (prefix || "id") + "-" + Math.random().toString(36).slice(2, 9);
  };
  N.escape = function (s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  };
  N.debounce = function (fn, ms) {
    var t;
    return function () {
      var args = arguments, self = this;
      clearTimeout(t);
      t = setTimeout(function () {
        fn.apply(self, args);
      }, ms);
    };
  };
  N.formatBytes = function (bytes) {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / 1048576).toFixed(2) + " MB";
  };

  /* ---------- local storage ---------- */
  N.store = {
    get: function (key, fallback) {
      try {
        var raw = localStorage.getItem("nimbus:" + key);
        return raw == null ? fallback : JSON.parse(raw);
      } catch (e) {
        return fallback;
      }
    },
    set: function (key, value) {
      try {
        localStorage.setItem("nimbus:" + key, JSON.stringify(value));
        return true;
      } catch (e) {
        return false;
      }
    },
    remove: function (key) {
      try {
        localStorage.removeItem("nimbus:" + key);
      } catch (e) {}
    },
    size: function () {
      var total = 0;
      try {
        for (var i = 0; i < localStorage.length; i++) {
          var k = localStorage.key(i);
          if (k && k.indexOf("nimbus:") === 0) total += k.length + (localStorage.getItem(k) || "").length;
        }
      } catch (e) {}
      return total * 2;
    },
    clearAll: function () {
      try {
        Object.keys(localStorage)
          .filter(function (k) {
            return k.indexOf("nimbus:") === 0;
          })
          .forEach(function (k) {
            localStorage.removeItem(k);
          });
      } catch (e) {}
    }
  };

  /* ---------- event bus ---------- */
  var listeners = {};
  N.bus = {
    on: function (event, fn) {
      (listeners[event] = listeners[event] || []).push(fn);
      return function () {
        N.bus.off(event, fn);
      };
    },
    off: function (event, fn) {
      var arr = listeners[event] || [];
      var i = arr.indexOf(fn);
      if (i > -1) arr.splice(i, 1);
    },
    emit: function (event, payload) {
      (listeners[event] || []).slice().forEach(function (fn) {
        try {
          fn(payload);
        } catch (e) {
          console.error("[nimbus] bus handler failed:", event, e);
        }
      });
    }
  };

  /* ---------- settings ---------- */
  var ACCENTS = {
    emerald: { a: "#3ee0a1", b: "#10b981", rgb: "62,224,161", ink: "#04251a", label: "Emerald" },
    blue: { a: "#60a5fa", b: "#3b82f6", rgb: "96,165,250", ink: "#081a3a", label: "Azure" },
    violet: { a: "#a78bfa", b: "#7c3aed", rgb: "167,139,250", ink: "#190e3a", label: "Violet" },
    rose: { a: "#fb7185", b: "#e11d48", rgb: "251,113,133", ink: "#3a0a15", label: "Rose" },
    amber: { a: "#fbbf24", b: "#f59e0b", rgb: "251,191,36", ink: "#362202", label: "Amber" },
    cyan: { a: "#22d3ee", b: "#0891b2", rgb: "34,211,238", ink: "#042934", label: "Cyan" }
  };
  N.ACCENTS = ACCENTS;
  N.WALLPAPERS = [
    { id: "aurora", label: "Aurora" },
    { id: "dusk", label: "Dusk" },
    { id: "ocean", label: "Ocean" },
    { id: "sand", label: "Sand" },
    { id: "graphite", label: "Graphite" }
  ];

  var DEFAULTS = {
    theme: "dark",
    wall: "aurora",
    accent: "emerald",
    transparency: true,
    reduceMotion: false,
    sound: true,
    volume: 0.45,
    brightness: 1,
    name: "Alex",
    booted: false
  };

  N.settings = Object.assign({}, DEFAULTS, N.store.get("settings", {}));

  N.applySettings = function () {
    var s = N.settings;
    var d = document.documentElement;
    d.dataset.theme = s.theme;
    d.dataset.wall = s.wall;
    d.dataset.accent = s.accent;
    if (s.transparency === false) d.dataset.opaque = "true";
    else delete d.dataset.opaque;
    if (s.reduceMotion) d.dataset.reduceMotion = "true";
    else delete d.dataset.reduceMotion;

    var acc = ACCENTS[s.accent] || ACCENTS.emerald;
    d.style.setProperty("--accent", acc.a);
    d.style.setProperty("--accent-2", acc.b);
    d.style.setProperty("--accent-rgb", acc.rgb);
    d.style.setProperty("--accent-ink", acc.ink);

    var dim = document.getElementById("dim");
    if (dim) dim.style.opacity = String(N.clamp((1 - s.brightness) * 0.82, 0, 0.58));
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", s.theme === "light" ? "#e7ecf5" : "#070b14");
  };

  N.updateSettings = function (patch, opts) {
    Object.assign(N.settings, patch);
    if (!opts || opts.save !== false) N.store.set("settings", N.settings);
    N.applySettings();
    N.bus.emit("settings:change", N.settings);
    return N.settings;
  };

  /* ---------- sound ---------- */
  var audioCtx = null;
  function ensureAudio() {
    if (!N.settings.sound || N.settings.volume <= 0) return null;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === "suspended") audioCtx.resume();
      return audioCtx;
    } catch (e) {
      return null;
    }
  }
  function tone(freq, dur, type, level, slideTo, delay) {
    var ctx = ensureAudio();
    if (!ctx) return;
    var t0 = ctx.currentTime + (delay || 0);
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    var vol = Math.max(0.0001, level * N.settings.volume);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.04);
  }
  N.sound = {
    unlock: function () {
      ensureAudio();
    },
    click: function () {
      tone(880, 0.06, "sine", 0.05, 660);
    },
    open: function () {
      tone(420, 0.1, "sine", 0.06, 630);
      tone(630, 0.14, "sine", 0.045, 840, 0.05);
    },
    close: function () {
      tone(520, 0.1, "sine", 0.045, 300);
    },
    toggle: function () {
      tone(560, 0.05, "triangle", 0.045, 700);
    },
    notify: function () {
      tone(660, 0.12, "sine", 0.05);
      tone(880, 0.18, "sine", 0.04, null, 0.08);
    },
    error: function () {
      tone(220, 0.16, "triangle", 0.06, 180);
    }
  };

  /* ---------- app registry ---------- */
  N.apps = {};
  N.appList = [];
  N.registerApp = function (def) {
    if (!def || !def.id) return;
    N.apps[def.id] = def;
    N.appList.push(def);
    N.appList.sort(function (a, b) {
      return (a.order || 99) - (b.order || 99);
    });
  };
  N.getApp = function (id) {
    return N.apps[id] || null;
  };
  N.appTile = function (appId, extraClass) {
    var app = N.getApp(appId);
    if (!app) return "";
    var c = app.colors || ["#94a3b8", "#475569"];
    return (
      '<span class="tile ' +
      (extraClass || "") +
      '" style="--tile-a:' +
      c[0] +
      ";--tile-b:" +
      c[1] +
      '">' +
      N.icon(app.icon, 24) +
      "</span>"
    );
  };

  /* ---------- notifications ---------- */
  N.notify = function (opts) {
    var host = document.getElementById("notifications");
    if (!host) return;
    var app = opts.app ? N.getApp(opts.app) : null;
    var tile = app
      ? N.appTile(app.id, "tile-xs")
      : '<span class="tile tile-xs tile-generic" style="--tile-a:' +
        (opts.color || "#64748b") +
        ';--tile-b:' +
        (opts.color2 || "#334155") +
        '">' +
        N.icon(opts.icon || "sparkles", 16) +
        "</span>";
    var el = document.createElement("div");
    el.className = "toast";
    el.innerHTML =
      tile +
      '<div class="toast-text"><div class="toast-title">' +
      N.escape(opts.title || "Nimbus") +
      "</div>" +
      (opts.message ? '<div class="toast-msg">' + N.escape(opts.message) + "</div>" : "") +
      "</div>" +
      '<button class="toast-close" aria-label="Dismiss">' +
      N.icon("x", 14) +
      "</button>";
    host.appendChild(el);
    requestAnimationFrame(function () {
      el.classList.add("in");
    });
    var timer = setTimeout(dismiss, opts.duration || 4200);
    function dismiss() {
      clearTimeout(timer);
      if (el.classList.contains("out")) return;
      el.classList.add("out");
      setTimeout(function () {
        el.remove();
      }, 260);
    }
    el.querySelector(".toast-close").addEventListener("click", dismiss);
    el.addEventListener("click", function (e) {
      if (e.target.closest(".toast-close")) return;
      dismiss();
      if (opts.onClick) opts.onClick();
    });
    if (!opts.silent) N.sound.notify();
    return dismiss;
  };

  /* ---------- dialogs ---------- */
  var dialogResolve = null;

  N.dialog = {
    open: function (opts) {
      opts = opts || {};
      var layer = document.getElementById("dialogLayer");
      if (!layer) return Promise.resolve(false);
      if (dialogResolve) {
        dialogResolve(false);
        dialogResolve = null;
      }
      layer.innerHTML = "";
      layer.classList.add("open");
      layer.setAttribute("aria-hidden", "false");

      var card = document.createElement("div");
      card.className = "dialog" + (opts.danger ? " dialog-danger" : "");
      card.setAttribute("role", "dialog");
      card.setAttribute("aria-modal", "true");
      card.innerHTML =
        '<div class="dialog-head">' +
        (opts.icon
          ? '<span class="dialog-icon">' + N.icon(opts.icon, 20) + "</span>"
          : "") +
        '<div><div class="dialog-title">' +
        N.escape(opts.title || "Nimbus") +
        "</div>" +
        (opts.message ? '<div class="dialog-msg">' + N.escape(opts.message) + "</div>" : "") +
        "</div></div>" +
        '<div class="dialog-body">' +
        (opts.input
          ? '<input class="dialog-input" id="dialogInput" type="text" autocomplete="off" spellcheck="false" placeholder="' +
            N.escape(opts.placeholder || "") +
            '" value="' +
            N.escape(opts.value || "") +
            '" />'
          : "") +
        "</div>" +
        '<div class="dialog-actions">' +
        (opts.cancelText === null
          ? ""
          : '<button class="btn btn-ghost" data-dialog-cancel>' + N.escape(opts.cancelText || "Cancel") + "</button>") +
        '<button class="btn ' +
        (opts.danger ? "btn-danger" : "btn-primary") +
        '" data-dialog-ok>' +
        N.escape(opts.okText || "OK") +
        "</button></div>";
      layer.appendChild(card);
      requestAnimationFrame(function () {
        card.classList.add("in");
      });

      var input = card.querySelector("#dialogInput");
      if (input) {
        input.focus();
        input.select();
      } else {
        card.querySelector("[data-dialog-ok]").focus();
      }

      return new Promise(function (resolve) {
        dialogResolve = function (value) {
          layer.classList.remove("open");
          layer.setAttribute("aria-hidden", "true");
          card.classList.remove("in");
          setTimeout(function () {
            if (!layer.classList.contains("open")) layer.innerHTML = "";
          }, 180);
          dialogResolve = null;
          resolve(value);
        };
        function ok() {
          var v = input ? input.value : true;
          if (opts.required && input && !v.trim()) {
            input.classList.add("shake");
            setTimeout(function () {
              input.classList.remove("shake");
            }, 300);
            input.focus();
            return;
          }
          dialogResolve(opts.input ? v : true);
        }
        card.querySelector("[data-dialog-ok]").addEventListener("click", ok);
        var cancel = card.querySelector("[data-dialog-cancel]");
        if (cancel)
          cancel.addEventListener("click", function () {
            dialogResolve(false);
          });
        layer.addEventListener("mousedown", function onBack(e) {
          if (e.target === layer) {
            dialogResolve(false);
            layer.removeEventListener("mousedown", onBack);
          }
        });
        if (input)
          input.addEventListener("keydown", function (e) {
            if (e.key === "Enter") {
              e.preventDefault();
              ok();
            }
          });
        card.addEventListener("keydown", function (e) {
          if (e.key === "Escape") {
            e.preventDefault();
            dialogResolve(false);
          }
        });
      });
    },
    confirm: function (title, message, opts) {
      return N.dialog
        .open(
          Object.assign(
            {
              title: title,
              message: message,
              okText: "Continue",
              cancelText: "Cancel",
              icon: "alert"
            },
            opts || {}
          )
        )
        .then(function (v) {
          return v === true;
        });
    },
    prompt: function (title, message, value, placeholder) {
      return N.dialog
        .open({
          title: title,
          message: message,
          input: true,
          value: value || "",
          placeholder: placeholder || "",
          okText: "Create",
          icon: "plus",
          required: true
        })
        .then(function (v) {
          return v === false ? false : String(v).trim();
        });
    }
  };

  /* ---------- context menu ---------- */
  var ctxMenu = null;
  function closeContextMenu() {
    if (!ctxMenu) return;
    ctxMenu.classList.remove("open");
    ctxMenu.setAttribute("aria-hidden", "true");
    var stale = ctxMenu;
    setTimeout(function () {
      if (stale && !stale.classList.contains("open")) stale.innerHTML = "";
    }, 140);
    ctxMenu = null;
  }
  N.menu = {
    show: function (x, y, items) {
      var host = document.getElementById("contextMenu");
      if (!host) return;
      closeContextMenu();
      ctxMenu = host;
      host.innerHTML = "";
      items.forEach(function (item) {
        if (!item) return;
        if (item.separator) {
          var sep = document.createElement("div");
          sep.className = "ctx-sep";
          host.appendChild(sep);
          return;
        }
        var btn = document.createElement("button");
        btn.className = "ctx-item" + (item.danger ? " danger" : "") + (item.disabled ? " disabled" : "");
        btn.setAttribute("role", "menuitem");
        btn.innerHTML =
          (item.icon ? '<span class="ctx-ic">' + N.icon(item.icon, 15) + "</span>" : '<span class="ctx-ic"></span>') +
          '<span class="ctx-label">' +
          N.escape(item.label) +
          "</span>" +
          (item.shortcut ? '<span class="ctx-shortcut">' + N.escape(item.shortcut) + "</span>" : "");
        if (!item.disabled)
          btn.addEventListener("click", function () {
            closeContextMenu();
            N.sound.click();
            if (item.action) item.action();
          });
        host.appendChild(btn);
      });
      host.classList.add("open");
      host.setAttribute("aria-hidden", "false");
      host.style.left = "0px";
      host.style.top = "0px";
      var r = host.getBoundingClientRect();
      host.style.left = Math.min(x, window.innerWidth - r.width - 8) + "px";
      host.style.top = Math.min(y, window.innerHeight - r.height - 8) + "px";
    },
    close: closeContextMenu
  };
  document.addEventListener("pointerdown", function (e) {
    if (ctxMenu && !e.target.closest(".context-menu")) closeContextMenu();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && ctxMenu) closeContextMenu();
  });
  window.addEventListener("resize", closeContextMenu);
  window.addEventListener("blur", closeContextMenu);

  /* ---------- clock helpers ---------- */
  N.timeString = function (small) {
    var d = new Date();
    try {
      return d.toLocaleTimeString(undefined, {
        hour: "numeric",
        minute: "2-digit",
        hour12: small ? false : undefined
      });
    } catch (e) {
      return d.getHours() + ":" + String(d.getMinutes()).padStart(2, "0");
    }
  };
  N.dateString = function (long) {
    var d = new Date();
    try {
      return d.toLocaleDateString(undefined, long ? { weekday: "long", month: "long", day: "numeric" } : { weekday: "short", day: "numeric", month: "short" });
    } catch (e) {
      return d.toDateString();
    }
  };

  N.applySettings();
})(window.Nimbus = window.Nimbus || {});
