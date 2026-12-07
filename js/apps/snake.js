/* Nimbus OS — Snake */
(function (N) {
  "use strict";

  N.registerApp({
    id: "snake",
    name: "Snake",
    icon: "gamepad",
    colors: ["#4ade80", "#16a34a"],
    width: 620,
    height: 620,
    minW: 440,
    minH: 480,
    order: 10,
    mount: function (win) {
      var COLS = 24;
      var ROWS = 18;
      var snake = [];
      var dir = { x: 1, y: 0 };
      var nextDir = { x: 1, y: 0 };
      var food = { x: 16, y: 9 };
      var score = 0;
      var best = Number(N.store.get("snake-best", 0)) || 0;
      var speed = 135;
      var state = "idle";
      var timer = null;
      var raf = null;
      var ro = null;
      var cssW = 0;
      var cssH = 0;
      var dpr = 1;
      var accent = "#34d399";
      var accent2 = "#22d3ee";
      var canvas, ctx, stage, overlay, titleEl, msgEl, btnEl, badgeEl, scoreEl, bestEl;

      var root = document.createElement("div");
      root.className = "app snake-app";
      root.innerHTML =
        '<div class="snake-head">' +
        '<div class="snake-brand"><span class="snake-logo">' + N.icon("gamepad", 18) + "</span><div><b>Snake</b><span>Nimbus Arcade</span></div></div>" +
        '<div class="snake-scores"><div class="snake-score"><span>Score</span><b data-score>0</b></div><div class="snake-score"><span>Best</span><b data-best>0</b></div></div>' +
        "</div>" +
        '<div class="snake-stage" data-stage><canvas class="snake-canvas" data-canvas></canvas>' +
        '<div class="snake-overlay" data-overlay><div class="snake-card"><span class="snake-badge" data-badge>Nimbus Arcade</span><h2 data-title>Snake</h2><p data-msg>Eat the fruit. Grow long. Don\'t bite yourself.</p><button class="btn btn-primary" data-start>Start game</button></div></div>' +
        "</div>" +
        '<div class="snake-foot"><span><kbd>↑</kbd><kbd>↓</kbd><kbd>←</kbd><kbd>→</kbd> move</span><span><kbd>Space</kbd> pause</span><span><kbd>R</kbd> restart</span></div>';
      win.body.appendChild(root);

      canvas = root.querySelector("[data-canvas]");
      stage = root.querySelector("[data-stage]");
      overlay = root.querySelector("[data-overlay]");
      titleEl = root.querySelector("[data-title]");
      msgEl = root.querySelector("[data-msg]");
      btnEl = root.querySelector("[data-start]");
      badgeEl = root.querySelector("[data-badge]");
      scoreEl = root.querySelector("[data-score]");
      bestEl = root.querySelector("[data-best]");
      ctx = canvas.getContext("2d");

      function readColors() {
        var cs = getComputedStyle(document.documentElement);
        accent = (cs.getPropertyValue("--accent") || "#34d399").trim();
        accent2 = (cs.getPropertyValue("--accent-2") || "#22d3ee").trim();
      }
      readColors();

      function fit() {
        var r = stage.getBoundingClientRect();
        if (!r.width || !r.height) return;
        cssW = r.width;
        cssH = r.height;
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(cssW * dpr);
        canvas.height = Math.round(cssH * dpr);
        ctx = canvas.getContext("2d");
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      ro = new ResizeObserver(fit);
      ro.observe(stage);
      requestAnimationFrame(fit);

      function metrics() {
        var cell = Math.min(cssW / COLS, cssH / ROWS);
        return {
          cell: cell,
          ox: (cssW - cell * COLS) / 2,
          oy: (cssH - cell * ROWS) / 2
        };
      }

      function reset() {
        clearTimeout(timer);
        snake = [
          { x: 12, y: 9 },
          { x: 11, y: 9 },
          { x: 10, y: 9 },
          { x: 9, y: 9 }
        ];
        dir = { x: 1, y: 0 };
        nextDir = { x: 1, y: 0 };
        score = 0;
        speed = 135;
        placeFood();
        updateHud();
      }

      function placeFood() {
        var tries = 0;
        do {
          food = { x: Math.floor(Math.random() * COLS), y: Math.floor(Math.random() * ROWS) };
          tries++;
        } while (tries < 500 && snake.some(function (s) { return s.x === food.x && s.y === food.y; }));
      }

      function updateHud() {
        scoreEl.textContent = String(score);
        bestEl.textContent = String(best);
      }

      function showOverlay(title, msg, btn, badge) {
        titleEl.textContent = title;
        msgEl.textContent = msg;
        btnEl.textContent = btn;
        badgeEl.textContent = badge || "Nimbus Arcade";
        overlay.classList.add("shown");
      }
      function hideOverlay() {
        overlay.classList.remove("shown");
      }

      function startGame() {
        if (state === "running") return;
        if (state === "over" || state === "idle") reset();
        state = "running";
        hideOverlay();
        clearTimeout(timer);
        timer = setTimeout(tick, speed);
        N.sound.click();
      }

      function pauseGame() {
        if (state !== "running") return;
        state = "paused";
        clearTimeout(timer);
        showOverlay("Paused", "Take a breath. The fruit will wait.", "Resume");
        N.sound.toggle();
      }

      function gameOver() {
        state = "over";
        clearTimeout(timer);
        if (score > best) {
          best = score;
          N.store.set("snake-best", best);
        }
        updateHud();
        showOverlay("Game over", "You scored " + score + (score === 1 ? " point" : " points") + ". Best: " + best + ".", "Play again", score > 0 ? "Nice run" : "Nimbus Arcade");
        N.sound.error();
      }

      function tick() {
        if (state !== "running") return;
        dir = nextDir;
        var head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
        if (head.x < 0 || head.y < 0 || head.x >= COLS || head.y >= ROWS) {
          gameOver();
          return;
        }
        for (var i = 0; i < snake.length; i++) {
          if (snake[i].x === head.x && snake[i].y === head.y) {
            gameOver();
            return;
          }
        }
        snake.unshift(head);
        if (head.x === food.x && head.y === food.y) {
          score++;
          speed = Math.max(78, speed - 3);
          placeFood();
          updateHud();
          N.sound.toggle();
        } else {
          snake.pop();
        }
        timer = setTimeout(tick, speed);
      }

      function roundRect(x, y, w, h, r) {
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
        else {
          ctx.moveTo(x + r, y);
          ctx.arcTo(x + w, y, x + w, y + h, r);
          ctx.arcTo(x + w, y + h, x, y + h, r);
          ctx.arcTo(x, y + h, x, y, r);
          ctx.arcTo(x, y, x + w, y, r);
        }
      }

      function draw(now) {
        raf = requestAnimationFrame(draw);
        if (!cssW || !cssH) return;
        var m = metrics();
        var cell = m.cell;
        ctx.clearRect(0, 0, cssW, cssH);

        // board glow
        var bg = ctx.createRadialGradient(cssW / 2, cssH / 2, 20, cssW / 2, cssH / 2, Math.max(cssW, cssH) * 0.7);
        bg.addColorStop(0, "rgba(255,255,255,.035)");
        bg.addColorStop(1, "rgba(0,0,0,.18)");
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, cssW, cssH);

        // grid dots
        ctx.fillStyle = "rgba(255,255,255,.075)";
        for (var gy = 0; gy < ROWS; gy++) {
          for (var gx = 0; gx < COLS; gx++) {
            ctx.beginPath();
            ctx.arc(m.ox + gx * cell + cell / 2, m.oy + gy * cell + cell / 2, Math.max(0.6, cell * 0.035), 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // food
        var fx = m.ox + food.x * cell + cell / 2;
        var fy = m.oy + food.y * cell + cell / 2;
        var pulse = 1 + Math.sin(now * 0.005) * 0.08;
        ctx.save();
        ctx.shadowColor = "rgba(251,113,133,.8)";
        ctx.shadowBlur = cell * 0.7;
        var grad = ctx.createRadialGradient(fx - cell * 0.15, fy - cell * 0.18, cell * 0.05, fx, fy, cell * 0.42);
        grad.addColorStop(0, "#fecdd3");
        grad.addColorStop(0.45, "#fb7185");
        grad.addColorStop(1, "#be123c");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(fx, fy, cell * 0.34 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        ctx.save();
        ctx.fillStyle = "#4ade80";
        ctx.beginPath();
        ctx.ellipse(fx + cell * 0.12, fy - cell * 0.34, cell * 0.13, cell * 0.07, -0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // snake
        for (var i = snake.length - 1; i >= 0; i--) {
          var s = snake[i];
          var t = i / Math.max(1, snake.length - 1);
          var x = m.ox + s.x * cell;
          var y = m.oy + s.y * cell;
          var inset = cell * 0.075;
          ctx.save();
          if (i === 0) {
            ctx.shadowColor = accent;
            ctx.shadowBlur = cell * 0.55;
          }
          var body = ctx.createLinearGradient(x, y, x + cell, y + cell);
          body.addColorStop(0, accent);
          body.addColorStop(1, accent2);
          ctx.fillStyle = body;
          ctx.globalAlpha = i === 0 ? 1 : 0.95 - t * 0.35;
          var pad = i === 0 ? inset * 0.7 : inset;
          roundRect(x + pad, y + pad, cell - pad * 2, cell - pad * 2, cell * (i === 0 ? 0.34 : 0.28));
          ctx.fill();
          if (i === 0) {
            ctx.shadowBlur = 0;
            ctx.globalAlpha = 1;
            var ex = dir.x;
            var ey = dir.y;
            var eyeOff = cell * 0.18;
            var eyeR = Math.max(1.2, cell * 0.075);
            ctx.fillStyle = "#052e1c";
            var cx = x + cell / 2;
            var cy = y + cell / 2;
            var px = -ey * eyeOff;
            var py = ex * eyeOff;
            ctx.beginPath();
            ctx.arc(cx + ex * eyeOff * 0.7 + px, cy + ey * eyeOff * 0.7 + py, eyeR, 0, Math.PI * 2);
            ctx.arc(cx + ex * eyeOff * 0.7 - px, cy + ey * eyeOff * 0.7 - py, eyeR, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      }

      function onKey(e) {
        if (!win.isFocused()) return;
        var k = e.key;
        if (k === " " || k === "Spacebar") {
          e.preventDefault();
          if (state === "running") pauseGame();
          else startGame();
          return;
        }
        if (k === "r" || k === "R") {
          e.preventDefault();
          reset();
          state = "idle";
          startGame();
          return;
        }
        var d = null;
        if (k === "ArrowUp" || k === "w" || k === "W") d = { x: 0, y: -1 };
        else if (k === "ArrowDown" || k === "s" || k === "S") d = { x: 0, y: 1 };
        else if (k === "ArrowLeft" || k === "a" || k === "A") d = { x: -1, y: 0 };
        else if (k === "ArrowRight" || k === "d" || k === "D") d = { x: 1, y: 0 };
        if (d) {
          e.preventDefault();
          if (state === "idle") startGame();
          if (state !== "running") return;
          if (d.x === -dir.x && d.y === -dir.y) return;
          nextDir = d;
        }
      }
      document.addEventListener("keydown", onKey);

      btnEl.addEventListener("click", function () {
        if (state === "paused") {
          state = "paused";
          startGame();
        } else startGame();
      });

      reset();
      state = "idle";
      showOverlay("Snake", "Eat the fruit. Grow long. Don't bite yourself.", "Start game");
      raf = requestAnimationFrame(draw);

      win.onClose(function () {
        clearTimeout(timer);
        if (raf) cancelAnimationFrame(raf);
        if (ro) ro.disconnect();
        document.removeEventListener("keydown", onKey);
      });
    }
  });
})(window.Nimbus = window.Nimbus || {});
