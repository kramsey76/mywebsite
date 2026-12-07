/* Nimbus OS — shell: boot, desktop, dock, launcher, menus, overlays */
(function (N) {
  "use strict";

  var booted = false;
  var locked = false;
  var activePopover = null;
  var activeTrigger = null;
  var ccWall = null;
  var calMonth = new Date();
  var toggles = N.store.get("toggles", { wifi: true, bluetooth: true, dnd: false });
  N.dnd = !!toggles.dnd;

  function $(sel) {
    return document.querySelector(sel);
  }

  function setPopover(el, trigger) {
    if (activePopover === el) {
      closePopovers();
      return;
    }
    closePopovers();
    activePopover = el;
    activeTrigger = trigger || null;
    el.classList.add("open");
    el.setAttribute("aria-hidden", "false");
    N.sound.click();
  }

  function closePopovers() {
    if (activePopover) {
      activePopover.classList.remove("open");
      activePopover.setAttribute("aria-hidden", "true");
    }
    activePopover = null;
    activeTrigger = null;
  }

  document.addEventListener("pointerdown", function (e) {
    if (!activePopover) return;
    if (activePopover.contains(e.target)) return;
    if (activeTrigger && activeTrigger.contains(e.target)) return;
    closePopovers();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closePopovers();
  });

  /* ---------- apps launch ---------- */
  function launch(appId, args) {
    closePopovers();
    closeLauncher();
    var rec = N.wm.open(appId, args ? { args: args } : {});
    var dockBtn = $('#dock [data-app="' + appId + '"]');
    if (dockBtn && rec) {
      dockBtn.classList.remove("bounce");
      void dockBtn.offsetWidth;
      dockBtn.classList.add("bounce");
      setTimeout(function () {
        dockBtn.classList.remove("bounce");
      }, 650);
    }
    return rec;
  }

  /* ---------- boot ---------- */
  function boot() {
    var overlay = $("#boot");
    var status = $("#bootStatus");
    var steps = ["Starting up…", "Mounting the file system…", "Waking the window manager…", "Almost there…"];
    var i = 0;
    var stepTimer = setInterval(function () {
      i = Math.min(i + 1, steps.length - 1);
      status.textContent = steps[i];
    }, 360);
    var delay = N.settings.reduceMotion ? 700 : 1500;
    setTimeout(function () {
      clearInterval(stepTimer);
      overlay.classList.add("done");
      setTimeout(function () {
        overlay.style.display = "none";
        booted = true;
        onReady();
      }, 560);
    }, delay);
  }

  function onReady() {
    updateClock();
    updateUser();
    if (!N.settings.booted) {
      N.updateSettings({ booted: true });
      setTimeout(function () {
        N.wm.open("welcome");
        N.notify({
          title: "Welcome to Nimbus",
          message: "Press Ctrl + Space to open the launcher, or right-click the desktop.",
          app: "welcome",
          duration: 7000,
          onClick: function () {
            openLauncher();
          }
        });
      }, 450);
    }
  }

  /* ---------- clock / user ---------- */
  function updateClock() {
    var time = N.timeString();
    var date = N.dateString(false);
    var longDate = N.dateString(true);
    var t = $("#clockTime");
    var d = $("#clockDate");
    if (t) t.textContent = time;
    if (d) d.textContent = date;
    var clockBtn = $("#clockBtn");
    if (clockBtn) clockBtn.setAttribute("aria-label", "Date and time " + time + " " + date);
    var lt = $("#lockTime");
    var ld = $("#lockDate");
    if (lt) lt.textContent = N.timeString();
    if (ld) ld.textContent = longDate;
  }

  function updateUser() {
    var name = N.settings.name || "Guest";
    var lockName = $("#lockName");
    var avatar = $("#lockAvatar");
    if (lockName) lockName.textContent = name;
    if (avatar) avatar.textContent = (Array.from(name)[0] || "G").toUpperCase();
  }

  /* ---------- dock ---------- */
  function buildDock() {
    var dock = $("#dock");
    var apps = N.appList.filter(function (a) {
      return a.dock !== false;
    });
    var html = "";
    apps.forEach(function (a) {
      html +=
        '<button class="dock-item" data-app="' +
        a.id +
        '" aria-label="' +
        N.escape(a.name) +
        '"><span class="dock-tooltip">' +
        N.escape(a.name) +
        '</span><span class="dock-icon">' +
        N.appTile(a.id) +
        '</span><span class="dock-dot"></span></button>';
    });
    html += '<span class="dock-sep" aria-hidden="true"></span>';
    html +=
      '<button class="dock-item dock-trash" data-trash aria-label="Trash"><span class="dock-tooltip">Trash</span><span class="dock-icon"><span class="tile tile-trash">' +
      N.icon("trash", 24) +
      '</span></span><span class="dock-dot"></span></button>';
    dock.innerHTML = html;

    dock.querySelectorAll("[data-app]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var appId = btn.dataset.app;
        var recs = N.wm.list().filter(function (r) {
          return r.app.id === appId;
        });
        if (!recs.length) {
          launch(appId);
          return;
        }
        var visible = recs.filter(function (r) {
          return !r.minimized;
        });
        var focused = N.wm.focused();
        if (focused && focused.app.id === appId && visible.length) {
          N.wm.minimize(focused);
        } else if (visible.length) {
          var top = visible.sort(function (a, b) {
            return Number(b.el.style.zIndex) - Number(a.el.style.zIndex);
          })[0];
          N.wm.focus(top);
          return;
        } else {
          N.wm.restore(recs[recs.length - 1]);
          return;
        }
      });
    });
    var trash = dock.querySelector("[data-trash]");
    trash.addEventListener("click", function () {
      launch("files", { path: "/Trash" });
    });
    trash.addEventListener("contextmenu", function (e) {
      e.preventDefault();
      N.menu.show(e.clientX, e.clientY, [
        { label: "Open Trash", icon: "trash", action: function () { launch("files", { path: "/Trash" }); } },
        {
          label: "Empty Trash",
          icon: "x",
          danger: true,
          disabled: !N.fs.list("/Trash").length,
          action: function () {
            N.dialog
              .confirm("Empty Trash?", "This permanently deletes everything in the Trash.", {
                okText: "Empty Trash",
                danger: true,
                icon: "trash"
              })
              .then(function (ok) {
                if (ok) N.fs.emptyTrash();
              });
          }
        }
      ]);
    });
    updateDock();
  }

  function updateDock() {
    var recs = N.wm.list();
    document.querySelectorAll("#dock [data-app]").forEach(function (btn) {
      var has = recs.some(function (r) {
        return r.app.id === btn.dataset.app;
      });
      btn.classList.toggle("running", has);
    });
    var trash = document.querySelector("#dock [data-trash]");
    if (trash) {
      var count = N.fs.list("/Trash").length;
      trash.classList.toggle("full", count > 0);
      var tip = trash.querySelector(".dock-tooltip");
      if (tip) tip.textContent = count ? "Trash (" + count + ")" : "Trash";
    }
  }

  /* ---------- desktop icons ---------- */
  function buildDesktopIcons() {
    var host = $("#desktopIcons");
    var items = [
      { app: "files", label: "Files", path: "/" },
      { app: "firefox", label: "Firefox" },
      { app: "notes", label: "Notes" },
      { app: "terminal", label: "Terminal" },
      { app: "trash", label: "Trash" }
    ];
    var html = "";
    items.forEach(function (it) {
      var tile =
        it.app === "trash"
          ? '<span class="tile tile-trash">' + N.icon("trash", 26) + "</span>"
          : N.appTile(it.app);
      html +=
        '<button class="desk-icon" data-desk="' +
        it.app +
        '"><span class="desk-tile">' +
        tile +
        '</span><span class="desk-label">' +
        it.label +
        "</span></button>";
    });
    host.innerHTML = html;
    host.querySelectorAll(".desk-icon").forEach(function (b) {
      b.addEventListener("click", function (e) {
        e.stopPropagation();
        host.querySelectorAll(".desk-icon").forEach(function (x) {
          x.classList.toggle("selected", x === b);
        });
      });
      b.addEventListener("dblclick", function () {
        openDeskIcon(b.dataset.desk);
      });
      b.addEventListener("keydown", function (e) {
        if (e.key === "Enter") openDeskIcon(b.dataset.desk);
      });
      b.addEventListener("contextmenu", function (e) {
        e.preventDefault();
        e.stopPropagation();
        b.classList.add("selected");
        if (b.dataset.desk === "trash") {
          N.menu.show(e.clientX, e.clientY, [
            { label: "Open Trash", icon: "trash", action: function () { openDeskIcon("trash"); } },
            { separator: true },
            {
              label: "Empty Trash",
              icon: "x",
              danger: true,
              disabled: !N.fs.list("/Trash").length,
              action: function () {
                N.dialog.confirm("Empty Trash?", "This permanently deletes everything in the Trash.", { okText: "Empty Trash", danger: true }).then(function (ok) {
                  if (ok) N.fs.emptyTrash();
                });
              }
            }
          ]);
        } else {
          N.menu.show(e.clientX, e.clientY, [
            { label: "Open " + b.querySelector(".desk-label").textContent, icon: "external", action: function () { openDeskIcon(b.dataset.desk); } }
          ]);
        }
      });
    });
  }

  function openDeskIcon(name) {
    if (name === "trash") {
      launch("files", { path: "/Trash" });
      return;
    }
    launch(name);
  }

  /* ---------- launcher ---------- */
  function buildLauncher() {
    var grid = $("#launcherGrid");
    var apps = N.appList.filter(function (a) {
      return a.dock !== false;
    });
    var html = "";
    apps.forEach(function (a) {
      html +=
        '<button class="launcher-item" data-app="' +
        a.id +
        '"><span class="launcher-tile">' +
        N.appTile(a.id) +
        '</span><span class="launcher-name">' +
        N.escape(a.name) +
        "</span></button>";
    });
    grid.innerHTML = html;
    grid.querySelectorAll("[data-app]").forEach(function (b) {
      b.addEventListener("click", function () {
        launch(b.dataset.app);
      });
    });
    $("#launcherSearch").addEventListener("input", renderLauncher);
    $("#launcherSearch").addEventListener("keydown", function (e) {
      if (e.key === "Enter") {
        var first = grid.querySelector(".launcher-item:not([hidden])");
        if (first) launch(first.dataset.app);
      }
    });
    $("#launcher").addEventListener("pointerdown", function (e) {
      if (e.target === $("#launcher")) closeLauncher();
    });
  }

  function renderLauncher() {
    var q = ($("#launcherSearch").value || "").trim().toLowerCase();
    var shown = 0;
    document.querySelectorAll(".launcher-item").forEach(function (b) {
      var name = b.querySelector(".launcher-name").textContent.toLowerCase();
      var show = !q || name.indexOf(q) > -1;
      b.hidden = !show;
      if (show) shown++;
    });
    var grid = $("#launcherGrid");
    var empty = grid.querySelector(".launcher-empty");
    if (!empty) {
      empty = document.createElement("div");
      empty.className = "launcher-empty";
      empty.textContent = "No apps match that search.";
      grid.appendChild(empty);
    }
    empty.hidden = shown > 0;
  }

  function openLauncher() {
    if (locked) return;
    closePopovers();
    var el = $("#launcher");
    el.classList.add("open");
    el.setAttribute("aria-hidden", "false");
    var input = $("#launcherSearch");
    input.value = "";
    renderLauncher();
    N.sound.open();
    setTimeout(function () {
      input.focus();
    }, 80);
  }

  function closeLauncher() {
    var el = $("#launcher");
    if (!el.classList.contains("open")) return;
    el.classList.remove("open");
    el.setAttribute("aria-hidden", "true");
  }

  function toggleLauncher() {
    if ($("#launcher").classList.contains("open")) closeLauncher();
    else openLauncher();
  }

  /* ---------- system menu ---------- */
  function buildSystemMenu() {
    var menu = $("#systemMenu");
    menu.innerHTML =
      '<div class="sys-head"><span class="logo-mark sm" data-logo></span><div><b>Nimbus OS</b><span>Version 1.0 · Stratus</span></div></div>' +
      '<div class="popover-sep"></div>' +
      '<button class="popover-item" data-cmd="launcher"><span class="pi">' + N.icon("search", 16) + '</span>Open Launcher<span class="pi-shortcut">Ctrl Space</span></button>' +
      '<button class="popover-item" data-cmd="about"><span class="pi">' + N.icon("info", 16) + "</span>About This OS</button>" +
      '<button class="popover-item" data-cmd="settings"><span class="pi">' + N.icon("gear", 16) + "</span>System Settings</button>" +
      '<div class="popover-sep"></div>' +
      '<button class="popover-item" data-cmd="lock"><span class="pi">' + N.icon("lock", 16) + '</span>Lock Screen<span class="pi-shortcut">Ctrl Alt L</span></button>' +
      '<button class="popover-item" data-cmd="restart"><span class="pi">' + N.icon("refresh", 16) + "</span>Restart</button>" +
      '<button class="popover-item danger" data-cmd="shutdown"><span class="pi">' + N.icon("power", 16) + "</span>Shut Down</button>";
    N.hydrateLogos(menu);
    menu.querySelectorAll("[data-cmd]").forEach(function (b) {
      b.addEventListener("click", function () {
        var cmd = b.dataset.cmd;
        closePopovers();
        if (cmd === "launcher") openLauncher();
        else if (cmd === "about") launch("about");
        else if (cmd === "settings") launch("settings");
        else if (cmd === "lock") lockScreen();
        else if (cmd === "restart") restart();
        else if (cmd === "shutdown") shutdown();
      });
    });
    $("#logoBtn").addEventListener("click", function (e) {
      e.stopPropagation();
      setPopover(menu, $("#logoBtn"));
    });
  }

  /* ---------- control center ---------- */
  function renderControlCenter() {
    var cc = $("#controlCenter");
    var s = N.settings;
    var wifi = toggles.wifi, bt = toggles.bluetooth, dnd = toggles.dnd;
    cc.innerHTML =
      '<div class="cc-head"><span>Control Center</span><span class="cc-status"><i></i>' +
      (wifi ? "Nimbus-5G" : "Offline") +
      "</span></div>" +
      '<div class="cc-slider-row"><span class="cc-ic">' + N.icon("sun", 16) + '</span><input type="range" min="45" max="100" value="' +
      Math.round(s.brightness * 100) +
      '" data-cc-brightness aria-label="Brightness" /><span class="cc-val" data-cc-brightness-val>' +
      Math.round(s.brightness * 100) +
      "%</span></div>" +
      '<div class="cc-slider-row"><span class="cc-ic">' + N.icon(s.sound ? "volume" : "volume-off", 16) + '</span><input type="range" min="0" max="100" value="' +
      Math.round(s.volume * 100) +
      '" data-cc-volume aria-label="Volume" /><span class="cc-val" data-cc-volume-val>' +
      Math.round(s.volume * 100) +
      "%</span></div>" +
      '<div class="cc-toggles">' +
      '<button class="cc-toggle ' + (wifi ? "on" : "") + '" data-cc-toggle="wifi"><span class="cc-toggle-ic">' + N.icon("wifi", 18) + '</span><span class="cc-toggle-text"><b>Wi-Fi</b><em>' + (wifi ? "Nimbus-5G" : "Off") + "</em></span></button>" +
      '<button class="cc-toggle ' + (bt ? "on" : "") + '" data-cc-toggle="bluetooth"><span class="cc-toggle-ic">' + N.icon("bluetooth", 18) + '</span><span class="cc-toggle-text"><b>Bluetooth</b><em>' + (bt ? "On" : "Off") + "</em></span></button>" +
      '<button class="cc-toggle ' + (s.theme === "dark" ? "on" : "") + '" data-cc-toggle="theme"><span class="cc-toggle-ic">' + N.icon(s.theme === "dark" ? "moon" : "sun", 18) + '</span><span class="cc-toggle-text"><b>Dark Mode</b><em>' + (s.theme === "dark" ? "On" : "Off") + "</em></span></button>" +
      '<button class="cc-toggle ' + (dnd ? "on" : "") + '" data-cc-toggle="dnd"><span class="cc-toggle-ic">' + N.icon("bell", 18) + '</span><span class="cc-toggle-text"><b>Focus</b><em>' + (dnd ? "On" : "Off") + "</em></span></button>" +
      "</div>" +
      '<div class="cc-wall"><span class="cc-wall-label">Wallpaper</span><div class="cc-wall-row">' +
      N.WALLPAPERS.map(function (w) {
        return '<button class="cc-wall-dot ' + w.id + (s.wall === w.id ? " active" : "") + '" data-cc-wall="' + w.id + '" title="' + w.label + '" aria-label="' + w.label + '"></button>';
      }).join("") +
      "</div></div>" +
      '<div class="cc-foot"><button class="cc-foot-btn" data-cc-settings>' + N.icon("gear", 16) + " Settings</button><button class=\"cc-foot-btn\" data-cc-lock>" + N.icon("lock", 16) + " Lock</button></div>";

    var br = cc.querySelector("[data-cc-brightness]");
    br.addEventListener("input", function () {
      N.updateSettings({ brightness: Number(br.value) / 100 });
      cc.querySelector("[data-cc-brightness-val]").textContent = br.value + "%";
    });
    var vol = cc.querySelector("[data-cc-volume]");
    vol.addEventListener("input", function () {
      N.updateSettings({ volume: Number(vol.value) / 100 });
      cc.querySelector("[data-cc-volume-val]").textContent = vol.value + "%";
    });
    cc.querySelectorAll("[data-cc-toggle]").forEach(function (b) {
      b.addEventListener("click", function () {
        var t = b.dataset.ccToggle;
        if (t === "theme") {
          N.updateSettings({ theme: N.settings.theme === "dark" ? "light" : "dark" });
        } else if (t === "dnd") {
          toggles.dnd = !toggles.dnd;
          N.dnd = toggles.dnd;
          N.store.set("toggles", toggles);
        } else {
          toggles[t] = !toggles[t];
          N.store.set("toggles", toggles);
        }
        N.sound.toggle();
        renderControlCenter();
      });
    });
    cc.querySelectorAll("[data-cc-wall]").forEach(function (b) {
      b.addEventListener("click", function () {
        N.updateSettings({ wall: b.dataset.ccWall });
        N.sound.click();
        renderControlCenter();
      });
    });
    cc.querySelector("[data-cc-settings]").addEventListener("click", function () {
      closePopovers();
      launch("settings");
    });
    cc.querySelector("[data-cc-lock]").addEventListener("click", function () {
      closePopovers();
      lockScreen();
    });
  }

  function toggleControlCenter(trigger) {
    if (activePopover === $("#controlCenter")) {
      closePopovers();
      return;
    }
    renderControlCenter();
    setPopover($("#controlCenter"), trigger);
  }

  /* ---------- calendar ---------- */
  function renderCalendar() {
    var cal = $("#calendarPopover");
    var now = new Date();
    var year = calMonth.getFullYear();
    var month = calMonth.getMonth();
    var first = new Date(year, month, 1);
    var startOffset = (first.getDay() + 6) % 7; // Monday first
    var days = new Date(year, month + 1, 0).getDate();
    var prevDays = new Date(year, month, 0).getDate();
    var cells = [];
    for (var i = 0; i < startOffset; i++) {
      cells.push({ n: prevDays - startOffset + i + 1, muted: true });
    }
    for (var d = 1; d <= days; d++) {
      cells.push({ n: d, today: d === now.getDate() && month === now.getMonth() && year === now.getFullYear() });
    }
    while (cells.length % 7 !== 0 || cells.length < 42) {
      cells.push({ n: cells.length - startOffset - days + 1, muted: true });
      if (cells.length >= 42) break;
    }
    var monthName = first.toLocaleDateString(undefined, { month: "long", year: "numeric" });
    var daysHtml = cells
      .map(function (c) {
        return '<span class="cal-day' + (c.muted ? " muted" : "") + (c.today ? " today" : "") + '">' + c.n + "</span>";
      })
      .join("");
    cal.innerHTML =
      '<div class="cal-head"><div class="cal-date"><b>' +
      N.escape(monthName) +
      "</b><span>" +
      N.escape(N.dateString(true)) +
      ' · <span class="cal-live-time">' +
      N.timeString() +
      '</span></span></div><div class="cal-nav"><button data-cal-prev aria-label="Previous month">' +
      N.icon("chevron-right", 15) +
      '</button><button data-cal-next aria-label="Next month">' +
      N.icon("chevron-right", 15) +
      "</button></div></div>" +
      '<div class="cal-week">' +
      ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map(function (d) {
        return "<span>" + d + "</span>";
      }).join("") +
      '</div><div class="cal-grid">' +
      daysHtml +
      "</div>" +
      '<div class="cal-foot"><button class="link-btn" data-cal-today>Today</button><span class="cal-year">' + year + "</span></div>";
    cal.querySelector("[data-cal-prev]").classList.add("flip");
    cal.querySelector("[data-cal-prev]").addEventListener("click", function () {
      calMonth = new Date(year, month - 1, 1);
      renderCalendar();
    });
    cal.querySelector("[data-cal-next]").addEventListener("click", function () {
      calMonth = new Date(year, month + 1, 1);
      renderCalendar();
    });
    cal.querySelector("[data-cal-today]").addEventListener("click", function () {
      calMonth = new Date();
      renderCalendar();
    });
  }

  /* ---------- desktop context menu ---------- */
  function desktopContextMenu(e) {
    if (e.target.closest(".window")) return;
    if (e.target.closest(".desk-icon")) return;
    e.preventDefault();
    document.querySelectorAll(".desk-icon").forEach(function (x) {
      x.classList.remove("selected");
    });
    N.menu.show(e.clientX, e.clientY, [
      { label: "New Note", icon: "note", action: function () { launch("notes", { create: true }); } },
      { label: "Open Terminal", icon: "terminal", action: function () { launch("terminal"); } },
      { separator: true },
      {
        label: "Change Wallpaper",
        icon: "photos",
        action: function () {
          launch("settings", { pane: "wallpaper" });
        }
      },
      { label: "Personalize…", icon: "palette", action: function () { launch("settings", { pane: "appearance" }); } },
      { separator: true },
      { label: "Lock Screen", icon: "lock", shortcut: "Ctrl Alt L", action: lockScreen },
      { label: "About This OS", icon: "info", action: function () { launch("about"); } }
    ]);
  }

  /* ---------- lock / shutdown ---------- */
  function lockScreen() {
    if (locked) return;
    locked = true;
    closePopovers();
    closeLauncher();
    N.menu.close();
    updateUser();
    updateClock();
    var lock = $("#lock");
    lock.classList.add("locked");
    lock.setAttribute("aria-hidden", "false");
    N.sound.close();
  }

  function unlockScreen() {
    if (!locked) return;
    locked = false;
    var lock = $("#lock");
    lock.classList.remove("locked");
    lock.setAttribute("aria-hidden", "true");
    N.sound.open();
  }

  function shutdown() {
    closePopovers();
    closeLauncher();
    var el = $("#shutdown");
    el.classList.add("show");
    el.setAttribute("aria-hidden", "false");
    N.sound.close();
  }

  function restart() {
    N.sound.close();
    document.body.classList.add("rebooting");
    setTimeout(function () {
      location.reload();
    }, 300);
  }

  /* ---------- keyboard ---------- */
  document.addEventListener("keydown", function (e) {
    if (locked) {
      if (e.key === "Enter" || e.key === " " || e.key === "Escape") {
        e.preventDefault();
        unlockScreen();
      }
      return;
    }
    var mod = e.ctrlKey || e.metaKey;
    if (mod && (e.code === "Space" || e.key === "k" || e.key === "K")) {
      e.preventDefault();
      toggleLauncher();
      return;
    }
    if (mod && !e.shiftKey && e.key.toLowerCase() === "w") {
      if (N.wm.focused()) {
        e.preventDefault();
        N.wm.closeActive();
      }
    }
    if (mod && !e.shiftKey && e.key.toLowerCase() === "m") {
      if (N.wm.focused()) {
        e.preventDefault();
        N.wm.minimizeActive();
      }
    }
    if (mod && e.altKey && e.key.toLowerCase() === "l") {
      e.preventDefault();
      lockScreen();
    }
    if (e.key === "Escape") {
      closeLauncher();
    }
  });

  document.addEventListener("pointerdown", function () {
    N.sound.unlock();
  });

  /* ---------- init ---------- */
  function init() {
    N.hydrateIcons();
    N.hydrateLogos();
    N.applySettings();
    updateClock();
    updateUser();
    buildDock();
    buildDesktopIcons();
    buildLauncher();
    buildSystemMenu();

    renderControlCenter();
    renderCalendar();

    // topbar triggers
    $("#searchBtn").addEventListener("click", function (e) {
      e.stopPropagation();
      openLauncher();
    });
    $("#wifiBtn").addEventListener("click", function (e) {
      e.stopPropagation();
      toggleControlCenter($("#wifiBtn"));
    });
    $("#batteryBtn").addEventListener("click", function (e) {
      e.stopPropagation();
      toggleControlCenter($("#batteryBtn"));
    });
    $("#clockBtn").addEventListener("click", function (e) {
      e.stopPropagation();
      if (activePopover === $("#calendarPopover")) {
        closePopovers();
        return;
      }
      calMonth = new Date();
      renderCalendar();
      setPopover($("#calendarPopover"), $("#clockBtn"));
    });

    // battery
    if (navigator.getBattery) {
      navigator
        .getBattery()
        .then(function (b) {
          function sync() {
            var pct = Math.round(b.level * 100) + "%";
            $("#batteryPct").textContent = pct;
            $("#batteryBtn").setAttribute("aria-label", "Battery " + pct);
            $("#batteryBtn").title = b.charging ? "Charging" : "On battery";
          }
          sync();
          b.addEventListener("levelchange", sync);
          b.addEventListener("chargingchange", sync);
        })
        .catch(function () {});
    }

    // desktop
    var desktop = $("#desktop");
    desktop.addEventListener("contextmenu", desktopContextMenu);
    desktop.addEventListener("pointerdown", function (e) {
      if (e.target === desktop || e.target === $("#desktopIcons")) {
        document.querySelectorAll(".desk-icon").forEach(function (x) {
          x.classList.remove("selected");
        });
      }
    });

    // lock + shutdown
    $("#lock").addEventListener("click", unlockScreen);
    $("#powerBtn").addEventListener("click", function () {
      location.reload();
    });

    // window manager events
    N.bus.on("wm:focus", function (rec) {
      var title = $("#appTitle");
      if (title) title.textContent = rec ? rec.app.name : "Desktop";
    });
    N.bus.on("wm:change", function () {
      updateDock();
    });
    N.bus.on("fs:change", function () {
      updateDock();
    });
    N.bus.on("settings:change", function () {
      updateUser();
      updateClock();
      if (activePopover === $("#controlCenter")) renderControlCenter();
    });

    // clock every second
    setInterval(updateClock, 1000);

    // keep dock hints fresh
    setInterval(updateDock, 4000);

    boot();
  }

  init();
})(window.Nimbus = window.Nimbus || {});
