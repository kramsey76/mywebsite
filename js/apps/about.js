/* Nimbus OS — About */
(function (N) {
  "use strict";

  N.registerApp({
    id: "about",
    name: "About Nimbus",
    icon: "cloud",
    colors: ["#5eead4", "#6366f1"],
    width: 640,
    height: 600,
    minW: 520,
    minH: 460,
    order: 97,
    dock: false,
    mount: function (win) {
      var root = document.createElement("div");
      root.className = "app about-app";
      root.innerHTML =
        '<div class="about-hero">' +
        '<span class="about-logo">' + N.logoSvg(52) + "</span>" +
        "<h1>Nimbus OS</h1>" +
        '<div class="about-version">Version 1.0 <span>“Stratus”</span></div>' +
        "<p>A desktop environment that runs entirely in your browser. No frameworks, no build step, no server — just HTML, CSS, JavaScript and a lot of localStorage.</p>" +
        "</div>" +
        '<div class="about-specs">' +
        '<div class="about-spec"><span>Engine</span><b>Vanilla web</b></div>' +
        '<div class="about-spec"><span>Kernel</span><b>JavaScript</b></div>' +
        '<div class="about-spec"><span>Storage</span><b>localStorage</b></div>' +
        '<div class="about-spec"><span>Apps</span><b>' + N.appList.length + " included</b></div>" +
        '<div class="about-spec"><span>Display</span><b data-display>' + window.innerWidth + " × " + window.innerHeight + "</b></div>" +
        '<div class="about-spec"><span>Theme</span><b data-theme>' + N.escape(N.settings.theme) + " / " + N.escape((N.ACCENTS[N.settings.accent] || N.ACCENTS.emerald).label) + "</b></div>" +
        "</div>" +
        '<div class="about-shortcuts"><h3>Keyboard shortcuts</h3>' +
        '<div class="shortcut-row"><span>Open launcher</span><span><kbd>Ctrl</kbd> <kbd>Space</kbd></span></div>' +
        '<div class="shortcut-row"><span>Close window</span><span><kbd>Ctrl</kbd> <kbd>W</kbd></span></div>' +
        '<div class="shortcut-row"><span>Minimize window</span><span><kbd>Ctrl</kbd> <kbd>M</kbd></span></div>' +
        '<div class="shortcut-row"><span>Lock screen</span><span><kbd>Ctrl</kbd> <kbd>Alt</kbd> <kbd>L</kbd></span></div>' +
        "</div>" +
        '<div class="about-foot"><span>' + N.icon("sparkles", 14) + " Crafted for the open web.</span><div class=\"about-links\"><button class=\"link-btn\" data-welcome>Welcome tour</button><button class=\"link-btn\" data-settings>Settings</button></div></div>";
      win.body.appendChild(root);

      root.querySelector("[data-welcome]").addEventListener("click", function () {
        N.wm.open("welcome");
      });
      root.querySelector("[data-settings]").addEventListener("click", function () {
        N.wm.open("settings");
      });
      function refreshTheme() {
        var el = root.querySelector("[data-theme]");
        if (el) el.textContent = N.settings.theme + " / " + (N.ACCENTS[N.settings.accent] || N.ACCENTS.emerald).label;
        var disp = root.querySelector("[data-display]");
        if (disp) disp.textContent = window.innerWidth + " × " + window.innerHeight;
      }
      var off = N.bus.on("settings:change", refreshTheme);
      window.addEventListener("resize", refreshTheme);
      win.onClose(function () {
        off();
        window.removeEventListener("resize", refreshTheme);
      });
    }
  });
})(window.Nimbus = window.Nimbus || {});
