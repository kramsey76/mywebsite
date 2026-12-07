/* Nimbus OS — Welcome */
(function (N) {
  "use strict";

  N.registerApp({
    id: "welcome",
    name: "Welcome",
    icon: "sparkles",
    colors: ["#5eead4", "#6366f1"],
    width: 660,
    height: 540,
    minW: 520,
    minH: 440,
    order: 96,
    dock: false,
    mount: function (win) {
      var name = N.settings.name || "Alex";
      var root = document.createElement("div");
      root.className = "app welcome-app";
      root.innerHTML =
        '<div class="welcome-hero">' +
        '<div class="welcome-glow"></div>' +
        '<span class="welcome-version">Nimbus OS 1.0</span>' +
        '<span class="welcome-logo">' + N.logoSvg(44) + "</span>" +
        "<h1>Welcome, " + N.escape(name) + ".</h1>" +
        "<p>You just booted a desktop that lives inside a browser tab. There is a real file system, a terminal, a browser, a paint app, a synthesizer and a small snake. Make yourself at home.</p>" +
        '<div class="welcome-actions"><button class="btn btn-primary" data-files>Explore Files</button><button class="btn btn-ghost" data-terminal>Open Terminal</button></div>' +
        "</div>" +
        '<div class="welcome-tips">' +
        '<div class="welcome-tip"><span class="welcome-tip-ic">' + N.icon("command", 19) + "</span><h3>Everything, one shortcut</h3><p><kbd>Ctrl</kbd> <kbd>Space</kbd> opens the launcher from anywhere.</p></div>" +
        '<div class="welcome-tip"><span class="welcome-tip-ic">' + N.icon("window", 19) + "</span><h3>Windows are real</h3><p>Drag, resize, maximize — or push a window to a screen edge to snap it.</p></div>" +
        '<div class="welcome-tip"><span class="welcome-tip-ic">' + N.icon("terminal", 19) + "</span><h3>Poke around</h3><p>Right-click the desktop, open Terminal and type <code>help</code>. Everything persists locally.</p></div>" +
        "</div>" +
        '<div class="welcome-foot"><span>' + N.icon("cloud", 14) + " No cloud, no accounts — everything stays in this browser.</span><button class=\"link-btn\" data-about>About Nimbus</button></div>";
      win.body.appendChild(root);

      root.querySelector("[data-files]").addEventListener("click", function () {
        N.wm.open("files", { args: { path: "/Documents" } });
      });
      root.querySelector("[data-terminal]").addEventListener("click", function () {
        N.wm.open("terminal");
      });
      root.querySelector("[data-about]").addEventListener("click", function () {
        N.wm.open("about");
      });
    }
  });
})(window.Nimbus = window.Nimbus || {});
