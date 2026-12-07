/* Nimbus OS — Calculator */
(function (N) {
  "use strict";

  function compute(a, b, op) {
    if (op === "+") return a + b;
    if (op === "-") return a - b;
    if (op === "*") return a * b;
    if (op === "/") return b === 0 ? NaN : a / b;
    return b;
  }

  function fmt(n) {
    if (!isFinite(n)) return "Error";
    var abs = Math.abs(n);
    if (abs !== 0 && (abs >= 1e12 || abs < 1e-6)) {
      return n.toExponential(6).replace("e+", "e");
    }
    var s = parseFloat(n.toPrecision(12)).toString();
    if (s.length > 14) s = parseFloat(n.toFixed(9)).toString();
    return s;
  }

  function pretty(str) {
    if (str === "Error") return str;
    var neg = str.charAt(0) === "-";
    if (neg) str = str.slice(1);
    var parts = str.split(".");
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return (neg ? "-" : "") + parts.join(".") + (str.endsWith(".") ? "" : "");
  }

  N.registerApp({
    id: "calculator",
    name: "Calculator",
    icon: "calculator",
    colors: ["#a78bfa", "#6d28d9"],
    width: 348,
    height: 552,
    minW: 300,
    minH: 460,
    order: 8,
    mount: function (win) {
      var current = "0";
      var previous = null;
      var op = null;
      var waiting = false;
      var evaluated = false;
      var expr = "";

      var root = document.createElement("div");
      root.className = "app calc-app";
      var keys = [
        { label: "AC", action: "clear", cls: "fn" },
        { label: "±", action: "sign", cls: "fn" },
        { label: "%", action: "percent", cls: "fn" },
        { label: "÷", action: "op", value: "/", cls: "op" },
        { label: "7", action: "digit", value: "7" },
        { label: "8", action: "digit", value: "8" },
        { label: "9", action: "digit", value: "9" },
        { label: "×", action: "op", value: "*", cls: "op" },
        { label: "4", action: "digit", value: "4" },
        { label: "5", action: "digit", value: "5" },
        { label: "6", action: "digit", value: "6" },
        { label: "−", action: "op", value: "-", cls: "op" },
        { label: "1", action: "digit", value: "1" },
        { label: "2", action: "digit", value: "2" },
        { label: "3", action: "digit", value: "3" },
        { label: "+", action: "op", value: "+", cls: "op" },
        { label: "0", action: "digit", value: "0" },
        { label: ".", action: "dot" },
        { label: N.icon("arrow-left", 18), action: "back", cls: "fn", raw: true },
        { label: "=", action: "equals", cls: "equals" }
      ];
      var pad = "";
      keys.forEach(function (k) {
        pad +=
          '<button class="calc-key ' +
          (k.cls || "") +
          '" data-action="' +
          k.action +
          '"' +
          (k.value != null ? ' data-value="' + k.value + '"' : "") +
          ">" +
          (k.raw ? k.label : N.escape(k.label)) +
          "</button>";
      });
      root.innerHTML =
        '<div class="calc-display"><div class="calc-expr" data-expr>&nbsp;</div><div class="calc-value" data-value>0</div></div>' +
        '<div class="calc-pad">' +
        pad +
        "</div>";
      win.body.appendChild(root);

      var valueEl = root.querySelector("[data-value]");
      var exprEl = root.querySelector("[data-expr]");

      function render() {
        valueEl.textContent = pretty(current);
        exprEl.textContent = expr || "\u00a0";
        valueEl.classList.toggle("is-error", current === "Error");
      }

      function reset() {
        current = "0";
        previous = null;
        op = null;
        waiting = false;
        evaluated = false;
        expr = "";
        render();
      }

      function digit(d) {
        if (current === "Error") {
          reset();
        }
        if (evaluated) {
          current = "0";
          expr = "";
          evaluated = false;
          previous = null;
          op = null;
        }
        if (waiting) {
          current = d;
          waiting = false;
        } else {
          if (current.replace("-", "").replace(".", "").length >= 13) return;
          current = current === "0" ? d : current + d;
        }
        render();
      }

      function dot() {
        if (current === "Error") reset();
        if (evaluated) {
          current = "0";
          evaluated = false;
          expr = "";
          previous = null;
          op = null;
        }
        if (waiting) {
          current = "0.";
          waiting = false;
        } else if (current.indexOf(".") === -1) {
          current += ".";
        }
        render();
      }

      function chooseOp(nextOp) {
        if (current === "Error") return;
        if (evaluated) {
          previous = Number(current);
          evaluated = false;
        } else if (op && !waiting) {
          var r = compute(Number(previous), Number(current), op);
          if (!isFinite(r) || isNaN(r)) {
            current = "Error";
            expr = "";
            op = null;
            previous = null;
            render();
            N.sound.error();
            return;
          }
          previous = r;
          current = fmt(r);
        } else if (previous === null) {
          previous = Number(current);
        }
        op = nextOp;
        waiting = true;
        expr = fmt(Number(previous)) + " " + ({ "+": "+", "-": "−", "*": "×", "/": "÷" }[nextOp] || nextOp);
        render();
      }

      function equals() {
        if (current === "Error") {
          reset();
          return;
        }
        if (op === null) {
          evaluated = true;
          expr = current + " =";
          render();
          return;
        }
        var a = Number(previous);
        var b = Number(current);
        var r = compute(a, b, op);
        expr = fmt(a) + " " + ({ "+": "+", "-": "−", "*": "×", "/": "÷" }[op] || op) + " " + fmt(b) + " =";
        if (!isFinite(r) || isNaN(r)) {
          current = "Error";
          expr = "Cannot divide by zero";
          op = null;
          previous = null;
          waiting = false;
          evaluated = true;
          render();
          N.sound.error();
          return;
        }
        current = fmt(r);
        previous = null;
        op = null;
        waiting = false;
        evaluated = true;
        render();
        N.sound.toggle();
      }

      function act(action, value) {
        if (action === "digit") digit(value);
        else if (action === "dot") dot();
        else if (action === "op") chooseOp(value);
        else if (action === "equals") equals();
        else if (action === "clear") reset();
        else if (action === "sign") {
          if (current !== "0" && current !== "Error") {
            current = current.charAt(0) === "-" ? current.slice(1) : "-" + current;
            render();
          }
        } else if (action === "percent") {
          if (current !== "Error") {
            current = fmt(Number(current) / 100);
            render();
          }
        } else if (action === "back") {
          if (evaluated) {
            reset();
            return;
          }
          if (waiting) return;
          current = current.length > 1 ? current.slice(0, -1) : "0";
          if (current === "-") current = "0";
          render();
        }
      }

      root.querySelector(".calc-pad").addEventListener("click", function (e) {
        var btn = e.target.closest("[data-action]");
        if (!btn) return;
        act(btn.dataset.action, btn.dataset.value);
        N.sound.click();
      });

      function onKey(e) {
        if (!win.isFocused()) return;
        var k = e.key;
        if (e.target && /input|textarea/i.test(e.target.tagName)) return;
        if (/^[0-9]$/.test(k)) {
          e.preventDefault();
          act("digit", k);
        } else if (k === "." || k === ",") {
          e.preventDefault();
          act("dot");
        } else if (k === "+" || k === "-" || k === "*" || k === "/") {
          e.preventDefault();
          act("op", k);
        } else if (k === "Enter" || k === "=") {
          e.preventDefault();
          act("equals");
        } else if (k === "Escape" || k.toLowerCase() === "c") {
          e.preventDefault();
          act("clear");
        } else if (k === "Backspace") {
          e.preventDefault();
          act("back");
        } else if (k === "%") {
          e.preventDefault();
          act("percent");
        } else if (k === "x" || k === "X") {
          e.preventDefault();
          act("op", "*");
        }
      }
      document.addEventListener("keydown", onKey);
      win.onClose(function () {
        document.removeEventListener("keydown", onKey);
      });
      render();
    }
  });
})(window.Nimbus = window.Nimbus || {});
