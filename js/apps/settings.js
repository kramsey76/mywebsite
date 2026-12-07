/* Nimbus OS — Settings */
(function (N) {
  "use strict";

  N.registerApp({
    id: "settings",
    name: "Settings",
    icon: "gear",
    colors: ["#a8b3c7", "#475569"],
    width: 840,
    height: 580,
    minW: 620,
    minH: 440,
    order: 11,
    mount: function (win, args) {
      var panes = ["appearance", "wallpaper", "sound", "system"];
      var pane = args && panes.indexOf(args.pane) > -1 ? args.pane : "appearance";
      var selfUpdating = false;
      var search = "";

      var root = document.createElement("div");
      root.className = "app settings-app";
      root.innerHTML =
        '<aside class="settings-nav">' +
        '<div class="settings-nav-title">Settings</div>' +
        '<button class="settings-nav-item active" data-pane="appearance"><span class="sni">' + N.icon("palette", 17) + '</span>Appearance</button>' +
        '<button class="settings-nav-item" data-pane="wallpaper"><span class="sni">' + N.icon("photos", 17) + '</span>Wallpaper</button>' +
        '<button class="settings-nav-item" data-pane="sound"><span class="sni">' + N.icon("volume", 17) + '</span>Sound</button>' +
        '<button class="settings-nav-item" data-pane="system"><span class="sni">' + N.icon("gear", 17) + '</span>System</button>' +
        '<div class="settings-nav-foot"><span class="sni">' + N.icon("cloud", 16) + "</span>Nimbus OS 1.0</div>" +
        "</aside>" +
        '<div class="settings-content" data-content></div>';
      win.body.appendChild(root);

      var content = root.querySelector("[data-content]");

      function settingRow(title, desc, control, extra) {
        return (
          '<div class="settings-row ' +
          (extra || "") +
          '"><div class="settings-row-text"><b>' +
          title +
          "</b>" +
          (desc ? "<p>" + desc + "</p>" : "") +
          '</div><div class="settings-row-control">' +
          control +
          "</div></div>"
        );
      }

      function toggle(on, attr, label) {
        return (
          '<button class="switch ' +
          (on ? "on" : "") +
          '" role="switch" aria-checked="' +
          (on ? "true" : "false") +
          '"' +
          (label ? ' aria-label="' + N.escape(label) + '"' : "") +
          " " +
          (attr || "") +
          '><span class="switch-knob"></span></button>'
        );
      }

      function appearance() {
        var s = N.settings;
        var themeCards =
          '<div class="theme-grid">' +
          '<button class="theme-card ' +
          (s.theme === "dark" ? "active" : "") +
          '" data-theme="dark"><span class="theme-mini dark"><i></i><i></i><i></i></span><span class="theme-name">Dark</span><span class="check-dot">' + N.icon("check", 12) + "</span></button>" +
          '<button class="theme-card ' +
          (s.theme === "light" ? "active" : "") +
          '" data-theme="light"><span class="theme-mini light"><i></i><i></i><i></i></span><span class="theme-name">Light</span><span class="check-dot">' + N.icon("check", 12) + "</span></button>" +
          "</div>";
        var accents = "";
        Object.keys(N.ACCENTS).forEach(function (key) {
          var a = N.ACCENTS[key];
          accents +=
            '<button class="accent-dot ' +
            (s.accent === key ? "active" : "") +
            '" data-accent="' +
            key +
            '" title="' +
            a.label +
            '" style="--dot:' +
            a.a +
            ';--dot2:' +
            a.b +
            '">' +
            (s.accent === key ? N.icon("check", 13) : "") +
            "</button>";
        });
        return (
          '<section class="settings-pane"><div class="pane-head"><h2>Appearance</h2><p>Make Nimbus feel like yours. Changes are saved automatically.</p></div>' +
          '<div class="settings-group"><div class="settings-group-title">Theme</div>' +
          themeCards +
          "</div>" +
          '<div class="settings-group"><div class="settings-group-title">Color</div>' +
          settingRow("Accent color", "Used for highlights, focus rings and controls.", '<div class="accent-row">' + accents + "</div>") +
          settingRow(
            "Brightness",
            "Dim the entire desktop.",
            '<input type="range" min="45" max="100" value="' + Math.round(s.brightness * 100) + '" data-brightness aria-label="Brightness" /><span class="range-val" data-brightness-val>' + Math.round(s.brightness * 100) + "%</span>"
          ) +
          "</div>" +
          '<div class="settings-group"><div class="settings-group-title">Effects</div>' +
          settingRow("Translucent windows", "Frosted glass blur behind windows and menus.", toggle(s.transparency !== false, "data-transparency", "Translucent windows")) +
          settingRow("Reduce motion", "Turn off window and wallpaper animations.", toggle(!!s.reduceMotion, "data-motion", "Reduce motion")) +
          "</div></section>"
        );
      }

      function wallpaper() {
        var cards = "";
        N.WALLPAPERS.forEach(function (w) {
          cards +=
            '<button class="wall-card ' +
            (N.settings.wall === w.id ? "active" : "") +
            '" data-wall="' +
            w.id +
            '"><span class="wall-mini ' +
            w.id +
            '"></span><span class="wall-name">' +
            w.label +
            '<span class="check-dot">' +
            N.icon("check", 12) +
            "</span></span></button>";
        });
        return (
          '<section class="settings-pane"><div class="pane-head"><h2>Wallpaper</h2><p>Five hand-tuned gradients. Pick a mood for the desktop.</p></div>' +
          '<div class="wallpaper-grid">' +
          cards +
          "</div>" +
          '<div class="settings-note">' + N.icon("sparkles", 15) + " Tip: right-click the desktop to switch wallpaper quickly.</div></section>"
        );
      }

      function sound() {
        var s = N.settings;
        return (
          '<section class="settings-pane"><div class="pane-head"><h2>Sound</h2><p>Small interface sounds, synthesized on the fly. No audio files involved.</p></div>' +
          '<div class="settings-group">' +
          settingRow(
            "Interface sounds",
            "Clicks, chimes and window effects.",
            toggle(!!s.sound, "data-sound", "Interface sounds")
          ) +
          settingRow(
            "Volume",
            "Applies to interface sounds.",
            '<input type="range" min="0" max="100" value="' + Math.round(s.volume * 100) + '" data-volume aria-label="Volume" /><span class="range-val" data-volume-val>' + Math.round(s.volume * 100) + "%</span>"
          ) +
          "</div>" +
          '<div class="settings-group"><div class="settings-group-title">Preview</div>' +
          '<div class="sound-test-row"><button class="btn btn-soft" data-test-sound>' + N.icon("volume", 15) + " Play a test chime</button><span class=\"settings-muted\">Uses the current volume</span></div>" +
          "</div>" +
          '<div class="settings-note">' + N.icon("info", 15) + " Music has its own volume inside the Music app.</div></section>"
        );
      }

      function system() {
        var bytes = N.store.size();
        var pct = Math.min(100, (bytes / (5 * 1024 * 1024)) * 100);
        return (
          '<section class="settings-pane"><div class="pane-head"><h2>System</h2><p>A little information about this machine that is a browser tab.</p></div>' +
          '<div class="settings-group">' +
          '<div class="settings-group-title">Profile</div>' +
          settingRow(
            "Display name",
            "Shown on the lock screen and in the terminal.",
            '<input class="settings-input" type="text" maxlength="24" value="' + N.escape(N.settings.name || "Alex") + '" data-name aria-label="Display name" />'
          ) +
          settingRow(
            "Welcome app",
            "See the introductory tour again.",
            '<button class="btn btn-soft" data-open-welcome>' + N.icon("sparkles", 15) + " Open Welcome</button>"
          ) +
          "</div>" +
          '<div class="settings-group"><div class="settings-group-title">Storage</div>' +
          '<div class="storage-card"><div class="storage-card-top"><span>' + N.formatBytes(bytes) + " used</span><span>of ~5 MB</span></div><div class=\"storage-bar\"><span style=\"width:" + pct.toFixed(1) + '%"></span></div><p class="settings-muted">Files, settings and notes are stored in this browser only. Clearing site data will erase Nimbus.</p></div>' +
          "</div>" +
          '<div class="settings-group"><div class="settings-group-title">About</div>' +
          settingRow("Nimbus OS 1.0 “Stratus”", "A desktop environment built with vanilla HTML, CSS and JavaScript.", '<button class="btn btn-soft" data-open-about>' + N.icon("info", 15) + " About this OS</button>") +
          settingRow("Reset Nimbus", "Erase all files, notes and settings, then reboot. This cannot be undone.", '<button class="btn btn-danger" data-reset>' + N.icon("refresh", 15) + " Reset</button>") +
          "</div></section>"
        );
      }

      function render() {
        if (pane === "appearance") content.innerHTML = appearance();
        else if (pane === "wallpaper") content.innerHTML = wallpaper();
        else if (pane === "sound") content.innerHTML = sound();
        else content.innerHTML = system();
        bind();
      }

      function setSetting(patch) {
        selfUpdating = true;
        N.updateSettings(patch);
        selfUpdating = false;
      }

      function bind() {
        N.$$("[data-theme]", content).forEach(function (b) {
          b.addEventListener("click", function () {
            setSetting({ theme: b.dataset.theme });
            N.sound.click();
            render();
          });
        });
        N.$$("[data-accent]", content).forEach(function (b) {
          b.addEventListener("click", function () {
            setSetting({ accent: b.dataset.accent });
            N.sound.click();
            render();
          });
        });
        N.$$("[data-wall]", content).forEach(function (b) {
          b.addEventListener("click", function () {
            setSetting({ wall: b.dataset.wall });
            N.sound.open();
            render();
          });
        });
        var tr = content.querySelector("[data-transparency]");
        if (tr)
          tr.addEventListener("click", function () {
            setSetting({ transparency: !N.settings.transparency });
            N.sound.toggle();
            render();
          });
        var mo = content.querySelector("[data-motion]");
        if (mo)
          mo.addEventListener("click", function () {
            setSetting({ reduceMotion: !N.settings.reduceMotion });
            N.sound.toggle();
            render();
          });
        var snd = content.querySelector("[data-sound]");
        if (snd)
          snd.addEventListener("click", function () {
            setSetting({ sound: !N.settings.sound });
            if (N.settings.sound) N.sound.toggle();
            render();
          });
        var vol = content.querySelector("[data-volume]");
        if (vol)
          vol.addEventListener("input", function () {
            setSetting({ volume: Number(vol.value) / 100 });
            content.querySelector("[data-volume-val]").textContent = vol.value + "%";
          });
        var bright = content.querySelector("[data-brightness]");
        if (bright)
          bright.addEventListener("input", function () {
            setSetting({ brightness: Number(bright.value) / 100 });
            content.querySelector("[data-brightness-val]").textContent = bright.value + "%";
          });
        var test = content.querySelector("[data-test-sound]");
        if (test)
          test.addEventListener("click", function () {
            N.sound.notify();
          });
        var nameInput = content.querySelector("[data-name]");
        if (nameInput) {
          var onName = N.debounce(function () {
            setSetting({ name: nameInput.value.trim() || "Guest" });
          }, 200);
          nameInput.addEventListener("input", onName);
        }
        var welcome = content.querySelector("[data-open-welcome]");
        if (welcome)
          welcome.addEventListener("click", function () {
            N.wm.open("welcome");
          });
        var about = content.querySelector("[data-open-about]");
        if (about)
          about.addEventListener("click", function () {
            N.wm.open("about");
          });
        var reset = content.querySelector("[data-reset]");
        if (reset)
          reset.addEventListener("click", function () {
            N.dialog
              .confirm("Reset Nimbus?", "All files, notes and settings will be erased, then Nimbus will reboot. This cannot be undone.", {
                okText: "Erase & reboot",
                danger: true,
                icon: "alert"
              })
              .then(function (ok) {
                if (!ok) return;
                N.store.clearAll();
                N.sound.close();
                setTimeout(function () {
                  location.reload();
                }, 250);
              });
          });
      }

      function selectPane(name, silent) {
        if (panes.indexOf(name) === -1) return;
        pane = name;
        root.querySelectorAll(".settings-nav-item").forEach(function (x) {
          x.classList.toggle("active", x.dataset.pane === name);
        });
        content.scrollTop = 0;
        render();
        if (!silent) N.sound.click();
      }

      root.querySelectorAll("[data-pane]").forEach(function (b) {
        b.addEventListener("click", function () {
          selectPane(b.dataset.pane);
        });
      });

      var unsubscribe = N.bus.on("settings:change", function () {
        if (!selfUpdating) render();
      });
      win.onClose(unsubscribe);

      win.settingsSelectPane = selectPane;
      selectPane(pane, true);
    },
    onReopen: function (win, args) {
      if (win.settingsSelectPane && args && args.pane) win.settingsSelectPane(args.pane, true);
    }
  });
})(window.Nimbus = window.Nimbus || {});
