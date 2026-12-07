/* Nimbus OS — window manager */
(function (N) {
  "use strict";

  var layer = null;
  var records = new Map();
  var zTop = 20;
  var activeId = null;
  var cascade = 0;
  var snapEl = null;
  var snapZone = null;

  function area() {
    var vw = window.innerWidth;
    var vh = window.innerHeight;
    return { x: 0, y: 36, w: vw, h: Math.max(240, vh - 36 - 86) };
  }

  function el(tag, cls, html) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (html != null) node.innerHTML = html;
    return node;
  }

  function focusRecord(rec, opts) {
    if (!rec || rec.closing) return;
    rec.el.style.zIndex = String(++zTop);
    records.forEach(function (r) {
      r.el.classList.toggle("focused", r.id === rec.id);
    });
    var changed = activeId !== rec.id;
    activeId = rec.id;
    document.title = rec.app.name + " — Nimbus OS";
    if (!opts || opts.silent !== true) N.bus.emit("wm:focus", rec);
    if (changed) N.bus.emit("wm:change");
  }

  function clearFocus() {
    activeId = null;
    records.forEach(function (r) {
      r.el.classList.remove("focused");
    });
    document.title = "Nimbus OS";
    N.bus.emit("wm:focus", null);
    N.bus.emit("wm:change");
  }

  function focusNext() {
    var best = null;
    records.forEach(function (r) {
      if (r.minimized || r.closing) return;
      if (!best || Number(r.el.style.zIndex || 0) > Number(best.el.style.zIndex || 0)) best = r;
    });
    if (best) focusRecord(best);
    else clearFocus();
  }

  function setRect(rec, rect, animate) {
    if (animate) {
      rec.el.classList.add("animating");
      clearTimeout(rec._animTimer);
      rec._animTimer = setTimeout(function () {
        rec.el.classList.remove("animating");
      }, 300);
    }
    rec.el.style.left = Math.round(rect.left) + "px";
    rec.el.style.top = Math.round(rect.top) + "px";
    rec.el.style.width = Math.round(rect.width) + "px";
    rec.el.style.height = Math.round(rect.height) + "px";
  }

  function getRect(rec) {
    var r = rec.el.getBoundingClientRect();
    return { left: r.left, top: r.top, width: r.width, height: r.height };
  }

  function updateMax(rec) {
    var a = area();
    rec.el.classList.add("maximized");
    setRect(rec, { left: a.x, top: a.y, width: a.w, height: a.h });
  }

  function toggleMax(rec) {
    if (!rec) return;
    if (rec.maximized) {
      rec.maximized = false;
      rec.el.classList.remove("maximized");
      setRect(rec, rec.prevRect || { left: 60, top: 60, width: 800, height: 540 }, true);
      rec.prevRect = null;
    } else {
      rec.prevRect = getRect(rec);
      rec.maximized = true;
      rec.el.classList.add("animating");
      clearTimeout(rec._animTimer);
      rec._animTimer = setTimeout(function () {
        rec.el.classList.remove("animating");
      }, 300);
      updateMax(rec);
    }
    focusRecord(rec);
    N.bus.emit("wm:change");
  }

  function minimize(rec) {
    if (!rec || rec.minimized) return;
    if (rec.el.classList.contains("closing")) return;
    var dockBtn = document.querySelector('#dock [data-app="' + rec.app.id + '"]');
    var start = rec.el.getBoundingClientRect();
    var target = dockBtn ? dockBtn.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight, width: 40, height: 40 };
    var dx = target.left + target.width / 2 - (start.left + start.width / 2);
    var dy = target.top + target.height / 2 - (start.top + start.height / 2);
    rec.minimized = true;
    rec.el.classList.add("minimized");
    var anim = rec.el.animate(
      [
        { transform: "translate(0,0) scale(1)", opacity: 1 },
        { transform: "translate(" + dx + "px," + dy + "px) scale(.14)", opacity: 0.2 }
      ],
      { duration: 260, easing: "cubic-bezier(.4,0,.7,1)", fill: "forwards" }
    );
    anim.onfinish = function () {
      rec.el.style.display = "none";
      anim.cancel();
    };
    N.sound.click();
    if (activeId === rec.id) focusNext();
    N.bus.emit("wm:change");
  }

  function restore(rec) {
    if (!rec || !rec.minimized) return;
    rec.minimized = false;
    rec.el.style.display = "flex";
    rec.el.classList.remove("minimized");
    if (rec.maximized) updateMax(rec);
    var dockBtn = document.querySelector('#dock [data-app="' + rec.app.id + '"]');
    var end = rec.el.getBoundingClientRect();
    var target = dockBtn ? dockBtn.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight, width: 40, height: 40 };
    var dx = target.left + target.width / 2 - (end.left + end.width / 2);
    var dy = target.top + target.height / 2 - (end.top + end.height / 2);
    rec.el.animate(
      [
        { transform: "translate(" + dx + "px," + dy + "px) scale(.14)", opacity: 0.2 },
        { transform: "translate(0,0) scale(1)", opacity: 1 }
      ],
      { duration: 280, easing: "cubic-bezier(.2,.8,.2,1)" }
    );
    focusRecord(rec);
    N.bus.emit("wm:change");
  }

  function close(rec) {
    if (!rec || rec.closing) return;
    rec.closing = true;
    rec.cleanups.forEach(function (fn) {
      try {
        fn();
      } catch (e) {
        console.error("[nimbus] cleanup", e);
      }
    });
    rec.el.classList.add("closing");
    var anim = rec.el.animate(
      [
        { transform: "scale(1)", opacity: 1 },
        { transform: "scale(.94) translateY(6px)", opacity: 0 }
      ],
      { duration: 150, easing: "ease-in", fill: "forwards" }
    );
    anim.onfinish = function () {
      rec.el.remove();
      records.delete(rec.id);
      if (activeId === rec.id) clearFocus();
      focusNext();
      N.bus.emit("wm:change");
    };
    N.sound.close();
  }

  function makeTraffic(rec) {
    var wrap = el("div", "traffic no-drag");
    var defs = [
      { cls: "tl-close", label: "Close", glyph: "×", action: function () { close(rec); } },
      { cls: "tl-min", label: "Minimize", glyph: "–", action: function () { minimize(rec); } },
      { cls: "tl-max", label: "Zoom", glyph: "+", action: function () { toggleMax(rec); } }
    ];
    defs.forEach(function (d) {
      var btn = el("button", "tl " + d.cls);
      btn.type = "button";
      btn.setAttribute("aria-label", d.label);
      btn.innerHTML = '<span class="tl-glyph">' + d.glyph + "</span>";
      btn.addEventListener("pointerdown", function (e) {
        e.stopPropagation();
      });
      btn.addEventListener("click", function (e) {
        e.stopPropagation();
        d.action();
      });
      wrap.appendChild(btn);
    });
    wrap.addEventListener("dblclick", function (e) {
      e.stopPropagation();
    });
    return wrap;
  }

  function addResizers(rec) {
    ["n", "s", "e", "w", "ne", "nw", "se", "sw"].forEach(function (dir) {
      var h = el("div", "resizer resizer-" + dir);
      h.dataset.dir = dir;
      h.addEventListener("pointerdown", function (e) {
        if (e.button !== 0) return;
        e.preventDefault();
        e.stopPropagation();
        startResize(rec, dir, e);
      });
      rec.el.appendChild(h);
    });
  }

  function startResize(rec, dir, e) {
    focusRecord(rec);
    if (rec.maximized) {
      rec.maximized = false;
      rec.el.classList.remove("maximized");
    }
    var start = getRect(rec);
    var sx = e.clientX, sy = e.clientY;
    var minW = rec.app.minW || 380;
    var minH = rec.app.minH || 280;
    var handle = e.currentTarget;
    handle.setPointerCapture(e.pointerId);
    rec.el.classList.add("resizing");
    document.body.classList.add("is-resizing");

    function move(ev) {
      var dx = ev.clientX - sx;
      var dy = ev.clientY - sy;
      var r = { left: start.left, top: start.top, width: start.width, height: start.height };
      if (dir.indexOf("e") > -1) r.width = Math.max(minW, start.width + dx);
      if (dir.indexOf("s") > -1) r.height = Math.max(minH, start.height + dy);
      if (dir.indexOf("w") > -1) {
        r.width = Math.max(minW, start.width - dx);
        r.left = start.left + (start.width - r.width);
      }
      if (dir.indexOf("n") > -1) {
        r.height = Math.max(minH, start.height - dy);
        r.top = Math.max(area().y, start.top + (start.height - r.height));
        r.height = start.top + start.height - r.top;
      }
      setRect(rec, r);
    }
    function up(ev) {
      handle.releasePointerCapture(e.pointerId);
      handle.removeEventListener("pointermove", move);
      handle.removeEventListener("pointerup", up);
      rec.el.classList.remove("resizing");
      document.body.classList.remove("is-resizing");
      N.bus.emit("wm:change");
    }
    handle.addEventListener("pointermove", move);
    handle.addEventListener("pointerup", up);
  }

  function showSnap(zone) {
    if (!snapEl) snapEl = document.getElementById("snapPreview");
    if (!snapEl) return;
    snapZone = zone;
    if (!zone) {
      snapEl.classList.remove("visible");
      return;
    }
    var a = area();
    var r = { left: 0, top: a.y, width: a.w, height: a.h };
    if (zone === "left") r = { left: 0, top: a.y, width: Math.round(a.w / 2), height: a.h };
    if (zone === "right") r = { left: Math.round(a.w / 2), top: a.y, width: Math.round(a.w / 2), height: a.h };
    snapEl.style.left = r.left + "px";
    snapEl.style.top = r.top + "px";
    snapEl.style.width = r.width + "px";
    snapEl.style.height = r.height + "px";
    snapEl.classList.add("visible");
  }

  function applySnap(rec, zone) {
    if (!zone) return;
    var a = area();
    if (zone === "max") {
      if (!rec.maximized) {
        rec.prevRect = getRect(rec);
        rec.maximized = true;
        updateMax(rec);
      }
    } else {
      rec.maximized = false;
      rec.el.classList.remove("maximized");
      var w = Math.round(a.w / 2);
      rec.el.classList.add("animating");
      clearTimeout(rec._animTimer);
      rec._animTimer = setTimeout(function () {
        rec.el.classList.remove("animating");
      }, 300);
      setRect(rec, {
        left: zone === "left" ? 0 : w,
        top: a.y,
        width: w,
        height: a.h
      });
    }
  }

  function startDrag(rec, e) {
    if (e.button !== 0) return;
    if (e.target.closest(".win-actions, .no-drag, .tl")) return;
    focusRecord(rec);
    var titlebar = e.currentTarget;
    var rect = getRect(rec);

    if (rec.maximized) {
      var pr = rec.prevRect || { width: Math.min(900, innerWidth - 80), height: 560 };
      rec.maximized = false;
      rec.el.classList.remove("maximized");
      var a = area();
      var left = e.clientX - pr.width * (e.clientX / Math.max(1, innerWidth));
      var top = a.y + 4;
      setRect(rec, { left: left, top: top, width: pr.width, height: pr.height });
      rect = getRect(rec);
    }

    var sx = e.clientX, sy = e.clientY;
    var moved = false;
    titlebar.setPointerCapture(e.pointerId);
    rec.el.classList.add("dragging");
    document.body.classList.add("is-dragging");

    function move(ev) {
      var dx = ev.clientX - sx;
      var dy = ev.clientY - sy;
      if (Math.abs(dx) + Math.abs(dy) > 3) moved = true;
      var left = rect.left + dx;
      var top = rect.top + dy;
      var a = area();
      left = Math.min(Math.max(left, -rect.width + 140), window.innerWidth - 140);
      top = Math.min(Math.max(top, a.y), window.innerHeight - 60);
      rec.el.style.left = Math.round(left) + "px";
      rec.el.style.top = Math.round(top) + "px";

      var zone = null;
      if (ev.clientY <= 4) zone = "max";
      else if (ev.clientX <= 4) zone = "left";
      else if (ev.clientX >= window.innerWidth - 4) zone = "right";
      showSnap(zone);
    }
    function up() {
      titlebar.releasePointerCapture(e.pointerId);
      titlebar.removeEventListener("pointermove", move);
      titlebar.removeEventListener("pointerup", up);
      titlebar.removeEventListener("pointercancel", up);
      rec.el.classList.remove("dragging");
      document.body.classList.remove("is-dragging");
      var zone = snapZone;
      showSnap(null);
      if (zone) applySnap(rec, zone);
      N.bus.emit("wm:change");
    }
    titlebar.addEventListener("pointermove", move);
    titlebar.addEventListener("pointerup", up);
    titlebar.addEventListener("pointercancel", up);
  }

  function open(appId, opts) {
    opts = opts || {};
    var app = N.getApp(appId);
    if (!app) {
      console.warn("[nimbus] unknown app", appId);
      return null;
    }
    if (!layer) layer = document.getElementById("windows");

    var key = opts.key || app.id;
    var existing = null;
    records.forEach(function (r) {
      if (r.key === key && !r.closing) existing = r;
    });
    if (existing && app.singleton !== false) {
      if (existing.minimized) restore(existing);
      else focusRecord(existing);
      if (app.onReopen) {
        try {
          app.onReopen(existing, opts.args || {});
        } catch (e) {
          console.error(e);
        }
      }
      return existing;
    }

    var a = area();
    var vw = window.innerWidth;
    var width = N.clamp(opts.width || app.width || 760, app.minW || 380, vw - 24);
    var height = N.clamp(opts.height || app.height || 520, app.minH || 280, a.h - 12);
    var off = (cascade++ % 5) * 28;
    var left = Math.round((vw - width) / 2 + off - 56);
    var top = Math.round(a.y + (a.h - height) / 2 + off - 42);
    left = N.clamp(left, 10, vw - width - 10);
    top = N.clamp(top, a.y + 6, a.y + a.h - height - 6);

    var rec = {
      id: N.uid("win"),
      key: key,
      app: app,
      args: opts.args || {},
      el: null,
      body: null,
      titleEl: null,
      actions: null,
      minimized: false,
      maximized: false,
      closing: false,
      prevRect: null,
      cleanups: []
    };

    var win = el("section", "window opening");
    win.dataset.app = app.id;
    win.setAttribute("role", "dialog");
    win.setAttribute("aria-label", app.name);
    win.style.left = left + "px";
    win.style.top = top + "px";
    win.style.width = width + "px";
    win.style.height = height + "px";
    win.style.zIndex = String(++zTop);

    var header = el("header", "titlebar");
    header.appendChild(makeTraffic(rec));
    var title = el("div", "window-title", N.escape(opts.title || app.name));
    header.appendChild(title);
    var actions = el("div", "win-actions no-drag");
    header.appendChild(actions);
    win.appendChild(header);

    var body = el("div", "window-body");
    win.appendChild(body);
    rec.el = win;
    rec.body = body;
    rec.titleEl = title;
    rec.actions = actions;

    rec.setTitle = function (t) {
      title.textContent = t || app.name;
    };
    rec.close = function () {
      close(rec);
    };
    rec.minimize = function () {
      minimize(rec);
    };
    rec.toggleMax = function () {
      toggleMax(rec);
    };
    rec.focus = function () {
      focusRecord(rec);
    };
    rec.onClose = function (fn) {
      rec.cleanups.push(fn);
    };
    rec.isFocused = function () {
      return activeId === rec.id;
    };

    win.addEventListener("pointerdown", function () {
      focusRecord(rec);
    });
    header.addEventListener("pointerdown", function (e) {
      startDrag(rec, e);
    });
    header.addEventListener("dblclick", function (e) {
      if (e.target.closest(".win-actions, .traffic")) return;
      toggleMax(rec);
    });
    addResizers(rec);

    records.set(rec.id, rec);
    layer.appendChild(win);
    focusRecord(rec, { silent: true });
    N.bus.emit("wm:change");
    N.bus.emit("wm:focus", rec);

    var reduce = N.settings.reduceMotion;
    if (!reduce) {
      win.animate(
        [
          { transform: "scale(.96) translateY(10px)", opacity: 0 },
          { transform: "scale(1) translateY(0)", opacity: 1 }
        ],
        { duration: 200, easing: "cubic-bezier(.2,.8,.2,1)" }
      );
      setTimeout(function () {
        win.classList.remove("opening");
      }, 240);
    } else {
      win.classList.remove("opening");
    }

    try {
      var cleanup = app.mount(rec, opts.args || {});
      if (typeof cleanup === "function") rec.cleanups.push(cleanup);
    } catch (e) {
      console.error("[nimbus] app mount failed:", app.id, e);
      body.innerHTML = '<div class="app-error">This app could not start.<br><small>' + N.escape(String(e && e.message ? e.message : e)) + "</small></div>";
    }

    rec.body.querySelectorAll("[autofocus]").forEach(function (node) {
      setTimeout(function () {
        try {
          node.focus();
        } catch (e) {}
      }, 60);
    });

    if (!reduce) N.sound.open();
    return rec;
  }

  function resizeAll() {
    var a = area();
    records.forEach(function (rec) {
      if (rec.minimized || rec.closing) return;
      if (rec.maximized) {
        setRect(rec, { left: a.x, top: a.y, width: a.w, height: a.h });
      } else {
        var r = getRect(rec);
        var width = Math.min(r.width, Math.max(320, window.innerWidth - 16));
        var height = Math.min(r.height, a.h);
        var left = N.clamp(r.left, 0, Math.max(0, window.innerWidth - width));
        var top = N.clamp(r.top, a.y, Math.max(a.y, a.y + a.h - height));
        if (
          Math.round(width) !== Math.round(r.width) ||
          Math.round(height) !== Math.round(r.height) ||
          Math.round(left) !== Math.round(r.left) ||
          Math.round(top) !== Math.round(r.top)
        ) {
          setRect(rec, { left: left, top: top, width: width, height: height });
        }
      }
    });
  }

  var resizeRaf = null;
  window.addEventListener("resize", function () {
    if (resizeRaf) cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(resizeAll);
  });

  N.wm = {
    open: open,
    close: close,
    minimize: minimize,
    restore: restore,
    toggleMax: toggleMax,
    focus: focusRecord,
    focused: function () {
      var found = null;
      records.forEach(function (r) {
        if (r.id === activeId) found = r;
      });
      return found;
    },
    isFocused: function (rec) {
      return !!rec && rec.id === activeId && !rec.minimized;
    },
    closeActive: function () {
      var rec = N.wm.focused();
      if (rec) close(rec);
    },
    minimizeActive: function () {
      var rec = N.wm.focused();
      if (rec) minimize(rec);
    },
    list: function () {
      return Array.from(records.values());
    },
    count: function () {
      return records.size;
    },
    area: area
  };
})(window.Nimbus = window.Nimbus || {});
