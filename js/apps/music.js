/* Nimbus OS — Nimbus Radio (generative lo-fi via Web Audio) */
(function (N) {
  "use strict";

  var TRACKS = [
    {
      name: "Aurora Drift",
      tag: "ambient · 68 BPM",
      bpm: 68,
      colors: ["#34d399", "#22d3ee"],
      chords: [
        [48, 55, 59, 62],
        [45, 52, 55, 59],
        [41, 48, 52, 55],
        [43, 50, 53, 57]
      ],
      scale: [0, 2, 4, 7, 9, 12, 14]
    },
    {
      name: "Rainy Window",
      tag: "jazz · 62 BPM",
      bpm: 62,
      colors: ["#60a5fa", "#a78bfa"],
      chords: [
        [50, 57, 60, 64],
        [48, 55, 59, 62],
        [45, 52, 55, 59],
        [43, 50, 55, 58]
      ],
      scale: [0, 2, 3, 5, 7, 9, 10]
    },
    {
      name: "Neon Tea",
      tag: "downtempo · 78 BPM",
      bpm: 78,
      colors: ["#f472b6", "#a855f7"],
      chords: [
        [52, 59, 62, 66],
        [48, 55, 59, 62],
        [43, 50, 53, 57],
        [45, 52, 55, 60]
      ],
      scale: [0, 2, 4, 7, 9, 12, 16]
    }
  ];

  function midiHz(m) {
    return 440 * Math.pow(2, (m - 69) / 12);
  }

  N.registerApp({
    id: "music",
    name: "Music",
    icon: "music",
    colors: ["#f472b6", "#a855f7"],
    width: 800,
    height: 580,
    minW: 540,
    minH: 440,
    order: 7,
    mount: function (win) {
      var trackIndex = 0;
      var playing = false;
      var volume = N.store.get("music-volume", 0.6);
      var audio = null;
      var timer = null;
      var raf = null;
      var ctx = null;
      var master = null;
      var analyser = null;
      var session = null;
      var sources = [];
      var nextTime = 0;
      var chordIndex = 0;
      var freqData = null;
      var canvas = null;
      var c2d = null;
      var noiseBuffer = null;
      var startedAt = 0;
      var destroyed = false;

      var root = document.createElement("div");
      root.className = "app music-app";
      root.innerHTML =
        '<div class="music-hero">' +
        '<div class="music-disc-wrap"><div class="music-glow"></div><div class="music-disc" data-disc><span class="disc-label"></span><span class="disc-hole"></span></div></div>' +
        '<div class="music-info">' +
        '<div class="music-eyebrow"><span class="live-dot"></span> Nimbus Radio · generated live</div>' +
        '<h2 class="music-track" data-track></h2>' +
        '<p class="music-tag" data-tag></p>' +
        '<div class="music-controls">' +
        '<button class="music-skip" data-prev aria-label="Previous track">' + N.icon("skip-back", 20) + "</button>" +
        '<button class="music-play" data-play aria-label="Play">' + N.icon("play", 24) + "</button>" +
        '<button class="music-skip" data-next aria-label="Next track">' + N.icon("skip-forward", 20) + "</button>" +
        "</div>" +
        "</div></div>" +
        '<div class="music-viz-wrap"><canvas class="music-viz" data-viz></canvas><div class="music-viz-label"><span data-state>Paused</span><span>Live synthesis · endless loop</span></div></div>' +
        '<div class="music-tracks" data-tracks></div>' +
        '<div class="music-foot"><span data-icon-slot></span><input type="range" min="0" max="100" value="' +
        Math.round(volume * 100) +
        '" data-volume aria-label="Volume" /><span data-vol-label></span><span class="music-foot-spacer"></span><span class="music-hint">Mischief managed by Web Audio</span></div>';
      win.body.appendChild(root);

      var disc = root.querySelector("[data-disc]");
      var trackEl = root.querySelector("[data-track]");
      var tagEl = root.querySelector("[data-tag]");
      var playBtn = root.querySelector("[data-play]");
      var tracksEl = root.querySelector("[data-tracks]");
      var stateEl = root.querySelector("[data-state]");
      var volEl = root.querySelector("[data-volume]");
      var volLabel = root.querySelector("[data-vol-label]");
      canvas = root.querySelector("[data-viz]");
      c2d = canvas.getContext("2d");
      root.querySelector("[data-icon-slot]").innerHTML = N.icon("volume", 16);

      function track() {
        return TRACKS[trackIndex];
      }

      function renderTracks() {
        var html = "";
        TRACKS.forEach(function (t, i) {
          html +=
            '<button class="music-track-btn' +
            (i === trackIndex ? " active" : "") +
            '" data-track-index="' +
            i +
            '"><span class="mtb-num">' +
            (i === trackIndex && playing ? "▮▮" : "0" + (i + 1)) +
            '</span><span class="mtb-text"><b>' +
            N.escape(t.name) +
            "</b><em>" +
            N.escape(t.tag) +
            "</em></span></button>";
        });
        tracksEl.innerHTML = html;
      }

      function applyTheme() {
        var t = track();
        root.style.setProperty("--music-a", t.colors[0]);
        root.style.setProperty("--music-b", t.colors[1]);
        trackEl.textContent = t.name;
        tagEl.textContent = t.tag + " · Nimbus Radio";
        disc.classList.toggle("spinning", playing);
        playBtn.innerHTML = N.icon(playing ? "pause" : "play", 24);
        playBtn.setAttribute("aria-label", playing ? "Pause" : "Play");
        playBtn.classList.toggle("is-playing", playing);
        stateEl.textContent = playing ? "Playing" : "Paused";
        renderTracks();
      }

      function initAudio() {
        if (ctx) return true;
        try {
          var AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) throw new Error("Web Audio is not supported in this browser");
          ctx = new AC();
          master = ctx.createGain();
          master.gain.value = volume * 0.85;
          analyser = ctx.createAnalyser();
          analyser.fftSize = 256;
          analyser.smoothingTimeConstant = 0.82;
          freqData = new Uint8Array(analyser.frequencyBinCount);
          var comp = ctx.createDynamicsCompressor();
          comp.threshold.value = -18;
          comp.ratio.value = 3;
          master.connect(comp);
          comp.connect(analyser);
          analyser.connect(ctx.destination);
          noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
          var data = noiseBuffer.getChannelData(0);
          for (var i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
          return true;
        } catch (e) {
          N.notify({ title: "Audio unavailable", message: e.message || String(e), icon: "alert" });
          ctx = null;
          return false;
        }
      }

      function registerSource(node, stopAt) {
        sources.push(node);
        node.onended = function () {
          var i = sources.indexOf(node);
          if (i > -1) sources.splice(i, 1);
        };
        if (stopAt) {
          try {
            node.stop(stopAt);
          } catch (e) {}
        }
      }

      function pad(freq, t, dur, gain) {
        var osc = ctx.createOscillator();
        var g = ctx.createGain();
        var filter = ctx.createBiquadFilter();
        osc.type = "triangle";
        osc.frequency.value = freq;
        osc.detune.value = Math.random() * 7 - 3.5;
        filter.type = "lowpass";
        filter.frequency.value = 1050 + Math.random() * 300;
        filter.Q.value = 0.6;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(gain, t + 0.75);
        g.gain.setValueAtTime(gain, t + dur * 0.55);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        osc.connect(filter);
        filter.connect(g);
        g.connect(session);
        osc.start(t);
        osc.stop(t + dur + 0.08);
        registerSource(osc);
      }

      function pluck(freq, t, dur, gain) {
        var osc = ctx.createOscillator();
        var g = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = freq;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(gain, t + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        osc.connect(g);
        g.connect(session);
        osc.start(t);
        osc.stop(t + dur + 0.05);
        registerSource(osc);
      }

      function bass(freq, t, dur, gain) {
        var osc = ctx.createOscillator();
        var g = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = freq;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(gain, t + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        osc.connect(g);
        g.connect(session);
        osc.start(t);
        osc.stop(t + dur + 0.05);
        registerSource(osc);
      }

      function kick(t) {
        var osc = ctx.createOscillator();
        var g = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(120, t);
        osc.frequency.exponentialRampToValueAtTime(42, t + 0.14);
        g.gain.setValueAtTime(0.32, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
        osc.connect(g);
        g.connect(session);
        osc.start(t);
        osc.stop(t + 0.36);
        registerSource(osc);
      }

      function hat(t, gain) {
        var src = ctx.createBufferSource();
        src.buffer = noiseBuffer;
        var filter = ctx.createBiquadFilter();
        filter.type = "highpass";
        filter.frequency.value = 7000;
        var g = ctx.createGain();
        g.gain.setValueAtTime(gain, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);
        src.connect(filter);
        filter.connect(g);
        g.connect(session);
        src.start(t);
        src.stop(t + 0.1);
        registerSource(src);
      }

      function scheduleBar(chord, t) {
        var t0 = track();
        var beat = 60 / t0.bpm;
        var barDur = beat * 4;
        chord.forEach(function (note, i) {
          pad(midiHz(note), t + i * 0.02, barDur * 0.98, 0.04);
          if (i === 0) pad(midiHz(note + 12), t, barDur * 0.85, 0.017);
        });
        bass(midiHz(chord[0] - 12), t, beat * 1.7, 0.11);
        bass(midiHz(chord[0] - 12), t + beat * 2, beat * 1.5, 0.085);
        kick(t);
        kick(t + beat * 2);
        hat(t + beat * 0.5, 0.018);
        hat(t + beat * 1.5, 0.014);
        hat(t + beat * 2.5, 0.018);
        hat(t + beat * 3.5, 0.014);
        var scale = t0.scale;
        for (var s = 0; s < 8; s++) {
          var note = chord[(s + Math.floor(Math.random() * 2)) % chord.length];
          var octave = s % 4 === 2 ? 24 : 12;
          var extra = scale[Math.floor(Math.random() * scale.length)];
          if (Math.random() > 0.55) note += extra;
          var when = t + s * (beat / 2) + (Math.random() * 0.01);
          pluck(midiHz(note + octave), when, beat * 0.9, 0.035 + Math.random() * 0.018);
        }
      }

      function schedule() {
        if (!playing || !ctx) return;
        var t0 = track();
        var barDur = (60 / t0.bpm) * 4;
        while (nextTime < ctx.currentTime + 0.7) {
          scheduleBar(t0.chords[chordIndex % t0.chords.length], nextTime);
          chordIndex = (chordIndex + 1) % t0.chords.length;
          nextTime += barDur;
        }
      }

      function start() {
        if (destroyed) return;
        if (!initAudio()) return;
        if (ctx.state === "suspended") ctx.resume();
        if (playing) return;
        playing = true;
        session = ctx.createGain();
        session.gain.value = 1;
        session.connect(master);
        sources = [];
        chordIndex = 0;
        nextTime = ctx.currentTime + 0.12;
        clearInterval(timer);
        timer = setInterval(schedule, 120);
        schedule();
        startedAt = performance.now();
        applyTheme();
      }

      function stop() {
        if (!playing) return;
        playing = false;
        clearInterval(timer);
        timer = null;
        var now = ctx ? ctx.currentTime : 0;
        sources.forEach(function (src) {
          try {
            src.stop(now + 0.08);
          } catch (e) {}
        });
        sources = [];
        if (session && ctx) {
          var old = session;
          try {
            old.gain.setTargetAtTime(0.0001, now, 0.05);
          } catch (e) {}
          setTimeout(function () {
            try {
              old.disconnect();
            } catch (e) {}
          }, 400);
        }
        session = null;
        applyTheme();
      }

      function restart() {
        if (playing) {
          stop();
          setTimeout(start, 250);
        } else {
          start();
        }
      }

      function selectTrack(i) {
        trackIndex = (i + TRACKS.length) % TRACKS.length;
        N.sound.click();
        chordIndex = 0;
        if (playing) restart();
        else applyTheme();
      }

      playBtn.addEventListener("click", function () {
        if (playing) stop();
        else start();
      });
      root.querySelector("[data-prev]").addEventListener("click", function () {
        selectTrack(trackIndex - 1);
      });
      root.querySelector("[data-next]").addEventListener("click", function () {
        selectTrack(trackIndex + 1);
      });
      tracksEl.addEventListener("click", function (e) {
        var btn = e.target.closest("[data-track-index]");
        if (btn) selectTrack(Number(btn.dataset.trackIndex));
      });
      volEl.addEventListener("input", function () {
        volume = Number(volEl.value) / 100;
        N.store.set("music-volume", volume);
        if (master) master.gain.setTargetAtTime(volume * 0.85, ctx.currentTime, 0.05);
        volLabel.textContent = Math.round(volume * 100) + "%";
      });

      function draw(now) {
        raf = requestAnimationFrame(draw);
        var w = canvas.clientWidth;
        var h = canvas.clientHeight;
        if (!w || !h) return;
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
          canvas.width = Math.round(w * dpr);
          canvas.height = Math.round(h * dpr);
        }
        c2d.setTransform(dpr, 0, 0, dpr, 0, 0);
        c2d.clearRect(0, 0, w, h);
        var bars = Math.max(28, Math.min(64, Math.floor(w / 12)));
        var gap = Math.max(2, w / bars / 4);
        var barW = (w - gap * (bars - 1)) / bars;
        if (analyser && playing) analyser.getByteFrequencyData(freqData);
        var t = track();
        var grad = c2d.createLinearGradient(0, 0, w, 0);
        grad.addColorStop(0, t.colors[0]);
        grad.addColorStop(1, t.colors[1]);
        c2d.fillStyle = grad;
        c2d.globalAlpha = 0.9;
        for (var i = 0; i < bars; i++) {
          var v;
          if (analyser && playing) {
            var idx = Math.floor((i / bars) * freqData.length * 0.72);
            v = (freqData[idx] / 255) * 0.92 + 0.06;
          } else {
            v = 0.08 + Math.abs(Math.sin(i * 0.42 + now * 0.0009)) * 0.12;
          }
          var bh = Math.max(3, v * h * 0.94);
          var x = i * (barW + gap);
          var y = h - bh;
          c2d.beginPath();
          var r = Math.min(barW / 2, 3);
          if (c2d.roundRect) {
            c2d.roundRect(x, y, barW, bh, r);
          } else {
            c2d.rect(x, y, barW, bh);
          }
          c2d.fill();
        }
        c2d.globalAlpha = 1;
      }

      volLabel.textContent = Math.round(volume * 100) + "%";
      applyTheme();
      raf = requestAnimationFrame(draw);

      win.onClose(function () {
        destroyed = true;
        playing = false;
        clearInterval(timer);
        timer = null;
        if (raf) cancelAnimationFrame(raf);
        sources.forEach(function (src) {
          try {
            src.stop();
          } catch (e) {}
        });
        sources = [];
        if (ctx) {
          try {
            ctx.close();
          } catch (e) {}
          ctx = null;
        }
      });
    }
  });
})(window.Nimbus = window.Nimbus || {});
