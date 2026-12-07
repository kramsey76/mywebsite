/* Nimbus OS — Paint */
(function (N) {
  "use strict";

  N.registerApp({
    id: "paint",
    name: "Paint",
    icon: "brush",
    colors: ["#fb7185", "#e11d48"],
    width: 880,
    height: 600,
    minW: 560,
    minH: 420,
    order: 9,
    mount: function (win) {
      var tool = "brush";
      var color = "#111827";
      var size = 6;
      var drawing = false;
      var last = null;
      var undoStack = [];
      var dpr = 1;
      var cssW = 0;
      var cssH = 0;
      var touched = false;
      var ro = null;
      var canvas, ctx, stage;

      var palette = ["#111827", "#ffffff", null, "#ef4444", "#f97316", "#eab308", "#22c55e", "#3b82f6", "#8b5cf6", "#ec4899"];
      var swatchHtml = "";
      palette.forEach(function (c) {
        var val = c || (getComputedStyle(document.documentElement).getPropertyValue("--accent") || "#34d399").trim();
        swatchHtml +=
          '<button class="paint-swatch' +
          (val.toLowerCase() === color.toLowerCase() ? " active" : "") +
          '" data-color="' +
          N.escape(val) +
          '" style="--sw:' +
          N.escape(val) +
          ';--sw-ring:' +
          (c === "#ffffff" ? "rgba(15,23,42,.25)" : "transparent") +
          '" aria-label="Color ' +
          N.escape(val) +
          '"></button>';
      });

      var root = document.createElement("div");
      root.className = "app paint-app";
      root.innerHTML =
        '<div class="paint-toolbar">' +
        '<div class="paint-group"><button class="paint-tool active" data-tool="brush" title="Brush">' + N.icon("brush", 17) + '</button><button class="paint-tool" data-tool="eraser" title="Eraser">' + N.icon("eraser", 17) + "</button></div>" +
        '<div class="paint-group paint-swatches" data-swatches>' + swatchHtml + "</div>" +
        '<label class="paint-colorwrap" title="Custom color"><input type="color" value="#111827" data-colorinput /><span></span></label>' +
        '<div class="paint-group paint-size"><span class="paint-size-label">Size</span><input type="range" min="1" max="48" value="6" data-size /><span class="paint-size-val" data-sizeval>6</span></div>' +
        '<div class="paint-spacer"></div>' +
        '<div class="paint-group"><button class="paint-tool" data-undo title="Undo">' + N.icon("undo", 17) + '</button><button class="paint-tool" data-clear title="Clear canvas">' + N.icon("trash", 17) + "</button></div>" +
        '<button class="btn btn-primary paint-save" data-save>' + N.icon("download", 15) + "<span>Save</span></button>" +
        "</div>" +
        '<div class="paint-stage" data-stage><canvas class="paint-canvas" data-canvas></canvas><div class="paint-hint" data-hint>' + N.icon("brush", 18) + " Draw something</div></div>";
      win.body.appendChild(root);

      canvas = root.querySelector("[data-canvas]");
      stage = root.querySelector("[data-stage]");
      ctx = canvas.getContext("2d");
      var hint = root.querySelector("[data-hint]");

      function setSize(w, h) {
        w = Math.max(1, Math.round(w));
        h = Math.max(1, Math.round(h));
        cssW = w;
        cssH = h;
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        var old = document.createElement("canvas");
        old.width = canvas.width;
        old.height = canvas.height;
        if (old.width) old.getContext("2d").drawImage(canvas, 0, 0);
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        ctx = canvas.getContext("2d");
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        if (old.width && old.height) {
          ctx.drawImage(old, 0, 0, old.width / dpr, old.height / dpr, 0, 0, old.width / dpr, old.height / dpr);
        }
      }

      function fit() {
        var r = stage.getBoundingClientRect();
        if (!r.width || !r.height) return;
        if (Math.abs(r.width - cssW) < 1 && Math.abs(r.height - cssH) < 1) return;
        setSize(r.width, r.height);
      }

      ro = new ResizeObserver(function () {
        fit();
      });
      ro.observe(stage);
      requestAnimationFrame(fit);

      function point(e) {
        var r = canvas.getBoundingClientRect();
        return { x: e.clientX - r.left, y: e.clientY - r.top };
      }

      function applyBrush() {
        ctx.globalCompositeOperation = tool === "eraser" ? "destination-out" : "source-over";
        ctx.strokeStyle = color;
        ctx.fillStyle = color;
        ctx.lineWidth = tool === "eraser" ? size * 1.6 : size;
      }

      function snapshot() {
        try {
          undoStack.push(canvas.toDataURL());
          if (undoStack.length > 10) undoStack.shift();
        } catch (e) {}
      }

      function drawDot(p) {
        applyBrush();
        ctx.beginPath();
        ctx.arc(p.x, p.y, (tool === "eraser" ? size * 1.6 : size) / 2, 0, Math.PI * 2);
        ctx.fill();
      }

      canvas.addEventListener("pointerdown", function (e) {
        if (e.button !== 0 && e.pointerType === "mouse") return;
        e.preventDefault();
        snapshot();
        drawing = true;
        last = point(e);
        canvas.setPointerCapture(e.pointerId);
        drawDot(last);
        if (!touched) {
          touched = true;
          hint.classList.add("gone");
        }
      });
      canvas.addEventListener("pointermove", function (e) {
        if (!drawing) return;
        e.preventDefault();
        var p = point(e);
        applyBrush();
        ctx.beginPath();
        ctx.moveTo(last.x, last.y);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
        last = p;
      });
      function endStroke(e) {
        if (!drawing) return;
        drawing = false;
        last = null;
        try {
          canvas.releasePointerCapture(e.pointerId);
        } catch (err) {}
      }
      canvas.addEventListener("pointerup", endStroke);
      canvas.addEventListener("pointercancel", endStroke);
      canvas.addEventListener("pointerleave", function (e) {
        if (drawing && e.pointerType === "mouse" && !(e.buttons & 1)) endStroke(e);
      });

      root.querySelectorAll("[data-tool]").forEach(function (b) {
        b.addEventListener("click", function () {
          tool = b.dataset.tool;
          root.querySelectorAll("[data-tool]").forEach(function (x) {
            x.classList.toggle("active", x === b);
          });
          canvas.style.cursor = tool === "eraser" ? "cell" : "crosshair";
          N.sound.click();
        });
      });
      root.querySelector("[data-swatches]").addEventListener("click", function (e) {
        var sw = e.target.closest("[data-color]");
        if (!sw) return;
        color = sw.dataset.color;
        tool = "brush";
        root.querySelectorAll("[data-tool]").forEach(function (x) {
          x.classList.toggle("active", x.dataset.tool === "brush");
        });
        root.querySelectorAll(".paint-swatch").forEach(function (x) {
          x.classList.toggle("active", x === sw);
        });
        root.querySelector("[data-colorinput]").value = color;
        canvas.style.cursor = "crosshair";
        N.sound.click();
      });
      var colorInput = root.querySelector("[data-colorinput]");
      colorInput.addEventListener("input", function () {
        color = colorInput.value;
        root.querySelectorAll(".paint-swatch").forEach(function (x) {
          x.classList.remove("active");
        });
      });
      var sizeEl = root.querySelector("[data-size]");
      var sizeVal = root.querySelector("[data-sizeval]");
      sizeEl.addEventListener("input", function () {
        size = Number(sizeEl.value);
        sizeVal.textContent = String(size);
      });
      root.querySelector("[data-undo]").addEventListener("click", function () {
        if (!undoStack.length) return;
        var data = undoStack.pop();
        var img = new Image();
        img.onload = function () {
          ctx.save();
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0);
          ctx.restore();
          N.sound.click();
        };
        img.src = data;
      });
      root.querySelector("[data-clear]").addEventListener("click", function () {
        snapshot();
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.restore();
        touched = true;
        hint.classList.add("gone");
        N.sound.toggle();
        N.notify({ title: "Canvas cleared", message: "You can undo this with the arrow button.", app: "paint", silent: true });
      });
      root.querySelector("[data-save]").addEventListener("click", function () {
        var out = document.createElement("canvas");
        out.width = canvas.width;
        out.height = canvas.height;
        var octx = out.getContext("2d");
        octx.fillStyle = "#ffffff";
        octx.fillRect(0, 0, out.width, out.height);
        octx.drawImage(canvas, 0, 0);
        var data;
        try {
          data = out.toDataURL("image/png");
        } catch (e) {
          N.notify({ title: "Could not save", message: "Canvas export failed.", icon: "alert" });
          return;
        }
        var name = N.fs.uniqueName("/Pictures", "Painting.png");
        var ok = N.fs.write("/Pictures/" + name, data, { kind: "image", mime: "image/png" });
        if (!ok) {
          N.notify({ title: "Save failed", message: "Browser storage may be full.", icon: "alert" });
          return;
        }
        N.sound.chime ? N.sound.chime() : N.sound.open();
        N.notify({
          title: "Saved to Photos",
          message: name + " · " + Math.round(cssW) + "×" + Math.round(cssH),
          app: "paint",
          onClick: function () {
            N.wm.open("photos", { args: { path: "/Pictures/" + name } });
          }
        });
      });

      canvas.style.cursor = "crosshair";
      win.onClose(function () {
        if (ro) ro.disconnect();
      });
    }
  });
})(window.Nimbus = window.Nimbus || {});
