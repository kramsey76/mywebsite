/* Nimbus OS — icon set (inline, stroke based) */
(function (N) {
  "use strict";

  var paths = {
    search:
      '<circle cx="11" cy="11" r="6.4"/><path d="m16 16 4.2 4.2"/>',
    wifi:
      '<path d="M3.5 9.2a13.5 13.5 0 0 1 17 0"/><path d="M6.6 12.5a8.6 8.6 0 0 1 10.8 0"/><path d="M9.6 15.8a4 4 0 0 1 4.8 0"/><circle cx="12" cy="19" r="1" fill="currentColor" stroke="none"/>',
    battery:
      '<rect x="2.5" y="8" width="17" height="8.5" rx="2.4"/><path d="M22 10.7v3.1"/><rect x="4.6" y="10.1" width="9.8" height="4.3" rx="1" fill="currentColor" stroke="none"/>',
    volume:
      '<path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z"/><path d="M15.4 9.2a4 4 0 0 1 0 5.6"/><path d="M18 6.8a7.8 7.8 0 0 1 0 10.4"/>',
    "volume-off":
      '<path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z"/><path d="m16 9.5 5 5m0-5-5 5"/>',
    chevron:
      '<path d="m8.5 10 3.5 3.5 3.5-3.5"/>',
    "chevron-right":
      '<path d="m10 8.5 3.5 3.5-3.5 3.5"/>',
    "arrow-left":
      '<path d="M19 12H5"/><path d="m10.5 6.5-5.5 5.5 5.5 5.5"/>',
    "arrow-right":
      '<path d="M5 12h14"/><path d="m13.5 6.5 5.5 5.5-5.5 5.5"/>',
    plus:
      '<path d="M12 5v14M5 12h14"/>',
    minus:
      '<path d="M5 12h14"/>',
    x:
      '<path d="m6 6 12 12M18 6 6 18"/>',
    check:
      '<path d="m5 12.5 4.4 4.4L19 7.5"/>',
    folder:
      '<path d="M3.5 7.6a2 2 0 0 1 2-2h4l2 2.2h6.9a2 2 0 0 1 2 2v8.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>',
    "folder-open":
      '<path d="M3.5 8V6.6a2 2 0 0 1 2-2h4l2 2.2h6.9a2 2 0 0 1 2 2v1.5"/><path d="M3.5 9h16.3l-2 9.3a2 2 0 0 1-2 1.6H5.4a2 2 0 0 1-2-1.6z"/>',
    file:
      '<path d="M6 3.5h7.4L19 9v11.5H6z"/><path d="M13.2 3.6V9H19"/>',
    "file-text":
      '<path d="M6 3.5h7.4L19 9v11.5H6z"/><path d="M13.2 3.6V9H19"/><path d="M9 12.5h6M9 15.5h6M9 18h3.5"/>',
    image:
      '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="8.6" cy="9.4" r="1.6"/><path d="m5 17 4.2-4.3 3 3 2.5-2.4 4.3 4.2"/>',
    trash:
      '<path d="M4.5 7h15"/><path d="M9 7V4.8h6V7"/><path d="m6.2 7 .9 12.2a1.8 1.8 0 0 0 1.8 1.7h6.2a1.8 1.8 0 0 0 1.8-1.7L17.8 7"/><path d="M10 11v6M14 11v6"/>',
    home:
      '<path d="m4 10.5 8-6.5 8 6.5"/><path d="M6.2 9.4V20h11.6V9.4"/><path d="M10 20v-5h4v5"/>',
    "arrow-down":
      '<path d="M12 4.5v15"/><path d="m6.5 14 5.5 5.5 5.5-5.5"/>',
    cloud:
      '<path d="M7 18.5h10.2a4.3 4.3 0 0 0 .6-8.6 6 6 0 0 0-11.5-1.7A4.7 4.7 0 0 0 7 18.5Z"/>',
    sun:
      '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M18.7 5.3l-1.4 1.4M6.7 17.3l-1.4 1.4"/>',
    moon:
      '<path d="M20 14.2A8.2 8.2 0 0 1 9.8 4a8.4 8.4 0 1 0 10.2 10.2Z"/>',
    gear:
      '<circle cx="12" cy="12" r="3.1"/><path d="M19.4 13.5a7.7 7.7 0 0 0 0-3l1.8-1.3-1.9-3.3-2 .9a7.6 7.6 0 0 0-2.6-1.5L14.4 3h-4.8l-.3 2.3A7.6 7.6 0 0 0 6.7 6.8l-2-.9-1.9 3.3 1.8 1.3a7.7 7.7 0 0 0 0 3l-1.8 1.3 1.9 3.3 2-.9a7.6 7.6 0 0 0 2.6 1.5l.3 2.3h4.8l.3-2.3a7.6 7.6 0 0 0 2.6-1.5l2 .9 1.9-3.3z"/>',
    lock:
      '<rect x="5" y="10.5" width="14" height="10" rx="2.4"/><path d="M8.2 10.5V8a3.8 3.8 0 0 1 7.6 0v2.5"/>',
    power:
      '<path d="M12 3.5v8"/><path d="M7 6.4a7.5 7.5 0 1 0 10 0"/>',
    command:
      '<path d="M9 6.5a2.5 2.5 0 1 0-2.5 2.5H17a2.5 2.5 0 1 0-2.5-2.5v11a2.5 2.5 0 1 0 2.5-2.5H6.5A2.5 2.5 0 1 0 9 17.5z"/>',
    play:
      '<path d="M8 5.8v12.4L19 12z" fill="currentColor" stroke="none"/>',
    pause:
      '<rect x="7.2" y="5.5" width="3.4" height="13" rx="1" fill="currentColor" stroke="none"/><rect x="13.4" y="5.5" width="3.4" height="13" rx="1" fill="currentColor" stroke="none"/>',
    "skip-forward":
      '<path d="m6 5.8 9 6.2-9 6.2z" fill="currentColor" stroke="none"/><path d="M18 5.5v13"/>',
    "skip-back":
      '<path d="m18 5.8-9 6.2 9 6.2z" fill="currentColor" stroke="none"/><path d="M6 5.5v13"/>',
    download:
      '<path d="M12 3.5v11"/><path d="m7.5 10.5 4.5 4.5 4.5-4.5"/><path d="M4.5 17.5v2h15v-2"/>',
    upload:
      '<path d="M12 15V4"/><path d="m7.5 8 4.5-4.5L16.5 8"/><path d="M4.5 17.5v2h15v-2"/>',
    undo:
      '<path d="M8.5 6.5 4.5 10.5l4 4"/><path d="M4.5 10.5h9a6 6 0 0 1 0 12h-2"/>',
    eraser:
      '<path d="m4.5 15.5 8.8-9a2.5 2.5 0 0 1 3.5 0l1.7 1.7a2.5 2.5 0 0 1 0 3.5l-7.3 7.3H6.5z"/><path d="m10 9 5.5 5.5M9.5 19.5H20"/>',
    brush:
      '<path d="M15.5 4.5 19.5 8.5 10 18H6v-4z"/><path d="m13.5 6.5 4 4"/><path d="M6 18c-1.6.8-2.5 1.9-2.5 3.5 1.6 0 2.8-.9 3.5-2.5"/>',
    note:
      '<path d="M5.5 4.5h9.4L18.5 8v12.5h-13z"/><path d="M9 8.5h4M9 12h6M9 15.5h6"/>',
    pen:
      '<path d="m4.5 19.5.9-4.2L16.2 4.5a2 2 0 0 1 2.8 0l.5.5a2 2 0 0 1 0 2.8L8.7 18.6z"/><path d="m14.5 6.5 3 3"/>',
    terminal:
      '<rect x="3" y="4.5" width="18" height="15" rx="2.5"/><path d="m7.5 9 3 3-3 3M12.5 15.5h4"/>',
    calculator:
      '<rect x="5" y="3" width="14" height="18" rx="2.4"/><rect x="8" y="6" width="8" height="3.2" rx=".8"/><path d="M8.5 13h.01M12 13h.01M15.5 13h.01M8.5 16.5h.01M12 16.5h.01M15.5 16.5h.01M8.5 19.5h.01M12 19.5h.01M15.5 19.5h.01" stroke-width="2.4"/>',
    music:
      '<path d="M9.5 17.5V6.5l9-2v11"/><circle cx="7.2" cy="18.2" r="2.4"/><circle cx="16.2" cy="16.2" r="2.4"/>',
    photos:
      '<rect x="3" y="5" width="18" height="14" rx="2.5"/><circle cx="8.6" cy="10" r="1.7"/><path d="m4.5 17.5 5-5.2 3.5 3.4 2.7-2.8 4.8 4.6"/>',
    gamepad:
      '<path d="M8 7.5h8a5.5 5.5 0 0 1 5.2 7.3l-.8 2.3a2.8 2.8 0 0 1-4.7 1.1L13.5 16h-3l-2.2 2.2a2.8 2.8 0 0 1-4.7-1.1l-.8-2.3A5.5 5.5 0 0 1 8 7.5Z"/><path d="M8 10.5v3M6.5 12h3M15.5 11h.01M18 13.5h.01" stroke-width="2"/>',
    sparkles:
      '<path d="m12 3 1.7 4.8L18.5 9.5l-4.8 1.7L12 16l-1.7-4.8L5.5 9.5l4.8-1.7z"/><path d="m18.5 15 .8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>',
    "wifi-off":
      '<path d="m4 4 16 16"/><path d="M8.5 12.5a7 7 0 0 1 5.8-.7M5.5 9.2a13 13 0 0 1 5-2.7M2.5 6a17 17 0 0 1 4.3-2.3M14 15.8a4 4 0 0 1 2.5.8"/><circle cx="12" cy="19" r="1" fill="currentColor" stroke="none"/>',
    bluetooth:
      '<path d="m7 7.5 10 9-5 4v-17l5 4-10 9"/>',
    bell:
      '<path d="M6 10a6 6 0 0 1 12 0c0 5 1.5 6 2 6.5H4c.5-.5 2-1.5 2-6.5Z"/><path d="M10 19.5a2.2 2.2 0 0 0 4 0"/>',
    calendar:
      '<rect x="3.5" y="5" width="17" height="16" rx="2.4"/><path d="M3.5 9.5h17M8 3v4M16 3v4"/>',
    sliders:
      '<path d="M5 4v5M5 12v8M12 4v9M12 16v4M19 4v2M19 9v11"/><circle cx="5" cy="10.5" r="1.7"/><circle cx="12" cy="14.5" r="1.7"/><circle cx="19" cy="7.5" r="1.7"/>',
    palette:
      '<path d="M12 3.2a8.8 8.8 0 1 0 0 17.6c1.5 0 2.2-.9 2.2-2 0-1.5 1-2.3 2.4-2.3h1.3a3 3 0 0 0 3-3A9 9 0 0 0 12 3.2Z"/><circle cx="7.8" cy="11" r="1.1" fill="currentColor" stroke="none"/><circle cx="9.6" cy="7.4" r="1.1" fill="currentColor" stroke="none"/><circle cx="14" cy="6.8" r="1.1" fill="currentColor" stroke="none"/><circle cx="16.8" cy="10" r="1.1" fill="currentColor" stroke="none"/>',
    info:
      '<circle cx="12" cy="12" r="8.6"/><path d="M12 11v5.5M12 7.8h.01" stroke-width="2"/>',
    alert:
      '<path d="M12 3.8 21 20H3z"/><path d="M12 9.5v4.5M12 17h.01" stroke-width="2"/>',
    refresh:
      '<path d="M20 11.5a8 8 0 1 0-2.3 6.4"/><path d="M20 4.5v7h-7"/>',
    "more-horizontal":
      '<circle cx="5.5" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="18.5" cy="12" r="1.3" fill="currentColor" stroke="none"/>',
    window:
      '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="M3.5 9h17"/>',
    keyboard:
      '<rect x="2.5" y="6" width="19" height="12" rx="2.4"/><path d="M6 9.5h.01M9.5 9.5h.01M13 9.5h.01M16.5 9.5h.01M6 12.8h.01M9.5 12.8h.01M13 12.8h.01M16.5 12.8h.01M8 15.8h8" stroke-width="2"/>',
    firefox:
      '<path d="M12 2.6c.6 3.2 2.9 4.4 4.1 6.9.8 1.7.8 3.6-.1 5.2-.2-1.7-1.1-3-2.6-4 .1 1.9-.7 3.3-1.9 4.6-.7.8-1.2 1.7-1.2 2.8 0 1.5 1.1 2.6 2.7 2.6 1.9 0 3.5-1.5 3.5-3.5 0-.8-.3-1.5-.8-2.1 1.5.6 2.5 2 2.5 3.7 0 2.7-2.3 4.9-5.3 4.9-3.2 0-5.8-2.6-5.8-5.9 0-2.7 1.6-4.9 3.4-6.9 1.1-1.2 1.7-2.6 1.9-4.4.1-.6.1-1.2 0-1.8Z"/>',
    globe:
      '<circle cx="12" cy="12" r="8.5"/><path d="M3.6 12h16.8"/><path d="M12 3.5c2.2 2.3 3.4 5.3 3.4 8.5s-1.2 6.2-3.4 8.5c-2.2-2.3-3.4-5.3-3.4-8.5S9.8 5.8 12 3.5Z"/>',
    star:
      '<path d="m12 3.6 2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.6 9.7l5.8-.8z"/>',
    bookmark:
      '<path d="M7 4.5h10v15l-5-3.2-5 3.2z"/>',
    external:
      '<path d="M14 4.5h5.5V10"/><path d="M19.5 4.5 11 13"/><path d="M18.5 14v4.5a1.5 1.5 0 0 1-1.5 1.5H5.5A1.5 1.5 0 0 1 4 18.5V7a1.5 1.5 0 0 1 1.5-1.5H10"/>',
    shield:
      '<path d="M12 3.5 19 6v5.2c0 4.2-2.6 7.5-7 9.3-4.4-1.8-7-5.1-7-9.3V6z"/><path d="m9 12 2 2 4-4"/>',
    history:
      '<path d="M4.4 11.5a7.8 7.8 0 1 1 2.1 6.2"/><path d="M4.5 5v6.5H11"/><path d="M12 8v4.4l3 1.8"/>'
  };

  N.icon = function (name, size, cls) {
    var inner = paths[name] || paths.sparkles;
    return (
      '<svg class="ic ' +
      (cls || "") +
      '" width="' +
      (size || 20) +
      '" height="' +
      (size || 20) +
      '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      inner +
      "</svg>"
    );
  };

  N.hydrateIcons = function (root) {
    (root || document).querySelectorAll("[data-icon]").forEach(function (el) {
      el.innerHTML = N.icon(el.dataset.icon, Number(el.dataset.size) || 18);
      el.classList.add("icon-slot");
    });
  };

  N.logoSvg = function (size) {
    return (
      '<svg width="' +
      (size || 20) +
      '" height="' +
      (size || 20) +
      '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 18.5h10.2a4.3 4.3 0 0 0 .6-8.6 6 6 0 0 0-11.5-1.7A4.7 4.7 0 0 0 7 18.5Z"/></svg>'
    );
  };

  N.hydrateLogos = function (root) {
    (root || document).querySelectorAll("[data-logo]").forEach(function (el) {
      el.innerHTML = N.logoSvg(20);
    });
  };
})(window.Nimbus = window.Nimbus || {});
