/* Nimbus OS — Terminal */
(function (N) {
  "use strict";

  function tokenize(str) {
    var out = [];
    var re = /"([^"]*)"|'([^']*)'|(\S+)/g;
    var m;
    while ((m = re.exec(str))) {
      out.push(m[1] != null ? m[1] : m[2] != null ? m[2] : m[3]);
    }
    return out;
  }

  N.registerApp({
    id: "terminal",
    name: "Terminal",
    icon: "terminal",
    colors: ["#2dd4bf", "#0f766e"],
    width: 760,
    height: 500,
    minW: 460,
    minH: 300,
    order: 4,
    mount: function (win) {
      var cwd = "/";
      var history = [];
      var histIndex = -1;
      var draft = "";
      var start = performance.now();

      var root = document.createElement("div");
      root.className = "app terminal-app";
      root.innerHTML =
        '<div class="term-scroll" data-scroll><div class="term-output" data-output></div>' +
        '<div class="term-input-row"><span class="term-prompt" data-prompt></span><input class="term-input" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Terminal input" /></div>' +
        "</div>";
      win.body.appendChild(root);

      var scroll = root.querySelector("[data-scroll]");
      var output = root.querySelector("[data-output]");
      var input = root.querySelector(".term-input");
      var promptEl = root.querySelector("[data-prompt]");

      function promptText() {
        var user = (N.settings.name || "guest").split(" ")[0].toLowerCase().replace(/[^a-z0-9._-]/g, "") || "guest";
        var disp = cwd === "/" ? "~" : "~" + cwd;
        return user + "@nimbus:" + disp + "$";
      }
      function refreshPrompt() {
        promptEl.textContent = promptText();
      }

      function scrollDown() {
        requestAnimationFrame(function () {
          scroll.scrollTop = scroll.scrollHeight;
        });
      }

      function trimOutput() {
        while (output.children.length > 700) output.removeChild(output.firstChild);
      }

      function line(html, cls, raw) {
        var div = document.createElement("div");
        div.className = "term-line" + (cls ? " " + cls : "");
        if (raw) div.innerHTML = html;
        else div.textContent = html == null ? "" : String(html);
        output.appendChild(div);
        trimOutput();
        return div;
      }

      function print(text, cls) {
        String(text == null ? "" : text)
          .split("\n")
          .forEach(function (l) {
            line(l, cls);
          });
        scrollDown();
      }

      function printHTML(html, cls) {
        line(html, cls, true);
        scrollDown();
      }

      function err(text) {
        line(text, "term-error");
        scrollDown();
        N.sound.error();
      }

      function resolve(p) {
        return N.fs.normalize(p, cwd);
      }

      function shortPath(p) {
        return p === "/" ? "~" : "~" + p;
      }

      function fileLine(item) {
        if (item.type === "dir") return '<span class="term-dir">' + N.escape(item.name) + "/</span>";
        return '<span class="term-file">' + N.escape(item.name) + "</span>";
      }

      function printWelcome() {
        printHTML(
          '<pre class="term-wordmark">  _  _ _     _ __  __ ____  _   _ ____\n' +
            ' | \\| | |   | |  \\/  | __ )| | | / ___|\n' +
            ' | .` | |   | | |\\/| |  _ \\| | | \\___ \\\n' +
            ' |_|\\_|_|___|_|_|  |_|____/|_|_|_|___/\n' +
            "                        web edition 1.0</pre>",
          "term-banner"
        );
        print("Welcome to Nimbus Terminal — a real shell over a virtual file system.");
        print('Type "help" to see what it can do.', "term-muted");
      }

      var commands = {
        help: {
          desc: "Show this message",
          run: function () {
            print("Available commands", "term-accent");
            var rows = [
              ["help", "Show this message"],
              ["ls [path]", "List the contents of a folder"],
              ["cd [path]", "Change directory (~ is home)"],
              ["pwd", "Print the working directory"],
              ["cat <file>", "Print a text file"],
              ["mkdir <name>", "Create a folder"],
              ["touch <name>", "Create an empty file"],
              ["rm <path>", "Move to Trash (or delete from it)"],
              ["echo <text> [> file]", "Print text or write it to a file"],
              ["open <app|path>", "Open an app or a file"],
              ["tree [path]", "Show the folder tree"],
              ["theme <dark|light>", "Switch appearance"],
              ["wallpaper <name>", "Change the wallpaper"],
              ["neofetch", "System information, obviously"],
              ["date", "Show the current date"],
              ["whoami", "Who are you?"],
              ["history", "Show command history"],
              ["clear", "Clear the terminal"],
              ["exit", "Close this window"]
            ];
            var html = "";
            rows.forEach(function (r) {
              html += '<div class="term-help-row"><span>' + N.escape(r[0]) + "</span><em>" + N.escape(r[1]) + "</em></div>";
            });
            printHTML(html, "term-help");
            print("Tip: use ↑ / ↓ for history and Tab to autocomplete paths.", "term-muted");
          }
        },
        ls: {
          desc: "List a directory",
          run: function (args) {
            var target = args.filter(function (a) { return a.charAt(0) !== "-"; })[0];
            var p = target ? resolve(target) : cwd;
            if (!N.fs.exists(p)) return err("ls: " + target + ": No such file or directory");
            var node = N.fs.get(p);
            if (node.type === "file") {
              printHTML(fileLine({ name: p.split("/").pop(), type: "file" }));
              return;
            }
            var items = N.fs.list(p);
            if (!items.length) {
              print("(empty)", "term-muted");
              return;
            }
            var html = '<div class="term-ls">';
            items.forEach(function (it) {
              html += fileLine(it);
            });
            html += "</div>";
            printHTML(html);
          }
        },
        cd: {
          desc: "Change directory",
          run: function (args) {
            var target = args[0] || "/";
            var p = resolve(target);
            if (!N.fs.exists(p)) return err("cd: " + target + ": No such file or directory");
            if (!N.fs.isDir(p)) return err("cd: " + target + ": Not a directory");
            cwd = p;
            refreshPrompt();
          }
        },
        pwd: {
          desc: "Print working directory",
          run: function () {
            print(cwd);
          }
        },
        cat: {
          desc: "Print a file",
          run: function (args) {
            if (!args[0]) return err("cat: missing file operand");
            var p = resolve(args[0]);
            var node = N.fs.get(p);
            if (!node) return err("cat: " + args[0] + ": No such file or directory");
            if (node.type === "dir") return err("cat: " + args[0] + ": Is a directory");
            if (node.kind === "image") return err("cat: " + args[0] + ": binary image — try `open " + args[0] + "`");
            print(node.content || "");
          }
        },
        mkdir: {
          desc: "Create a directory",
          run: function (args) {
            if (!args[0]) return err("mkdir: missing operand");
            var p = resolve(args[0]);
            if (N.fs.exists(p)) return err("mkdir: " + args[0] + ": Already exists");
            if (N.fs.mkdir(p)) print("Created " + shortPath(p), "term-success");
            else err("mkdir: could not create " + args[0]);
          }
        },
        touch: {
          desc: "Create an empty file",
          run: function (args) {
            if (!args[0]) return err("touch: missing operand");
            var p = resolve(args[0]);
            if (N.fs.exists(p)) {
              print("Updated " + shortPath(p), "term-muted");
              return;
            }
            if (N.fs.write(p, "")) print("Created " + shortPath(p), "term-success");
            else err("touch: could not create " + args[0]);
          }
        },
        rm: {
          desc: "Remove a file or folder",
          run: function (args) {
            var target = args.filter(function (a) { return a.charAt(0) !== "-"; })[0];
            if (!target) return err("rm: missing operand");
            var p = resolve(target);
            if (p === "/" || p === "/Trash") return err("rm: refusing to remove " + target);
            if (!N.fs.exists(p)) return err("rm: " + target + ": No such file or directory");
            var inTrash = cwd === "/Trash" || p.indexOf("/Trash/") === 0;
            if (N.fs.remove(p, inTrash)) {
              print(inTrash ? "Deleted " + shortPath(p) : "Moved " + shortPath(p) + " to Trash", "term-success");
            } else err("rm: could not remove " + target);
          }
        },
        echo: {
          desc: "Print or write text",
          run: function (args, raw) {
            var redirect = raw.search(/\s(>>?)\s/);
            if (redirect > -1) {
              var filePart = raw.slice(redirect + 3).trim();
              var content = raw.slice(0, redirect).replace(/^echo\s*/, "");
              content = content.replace(/^["']|["']$/g, "");
              if (!filePart) return err("echo: missing file after redirect");
              var p = resolve(filePart);
              if (N.fs.write(p, content)) print("Wrote " + content.length + " bytes to " + shortPath(p), "term-success");
              else err("echo: could not write " + filePart);
              return;
            }
            print(args.join(" "));
          }
        },
        open: {
          desc: "Open an app or file",
          run: function (args) {
            var target = args[0];
            if (!target || target === ".") {
              N.wm.open("files", { args: { path: cwd } });
              return;
            }
            if (target === "..") {
              N.wm.open("files", { args: { path: N.fs.normalize("..", cwd) } });
              return;
            }
            var p = resolve(target);
            if (N.fs.exists(p)) {
              var node = N.fs.get(p);
              if (node.type === "dir") N.wm.open("files", { args: { path: p } });
              else if (node.kind === "image") N.wm.open("photos", { args: { path: p } });
              else N.wm.open("editor", { key: "editor:" + p, args: { path: p } });
              print("Opening " + shortPath(p), "term-muted");
              return;
            }
            var wanted = target.toLowerCase();
            var app = N.appList.filter(function (a) {
              return a.id === wanted || a.name.toLowerCase() === wanted;
            })[0];
            if (!app) return err("open: " + target + ": No such app or file");
            N.wm.open(app.id);
            print("Opening " + app.name + "…", "term-muted");
          }
        },
        tree: {
          desc: "Show the folder tree",
          run: function (args) {
            var p = args[0] ? resolve(args[0]) : cwd;
            if (!N.fs.isDir(p)) return err("tree: " + (args[0] || p) + ": Not a directory");
            var count = 0;
            print(shortPath(p), "term-accent");
            function walk(dir, prefix, depth) {
              if (depth > 4) return;
              var items = N.fs.list(dir);
              items.forEach(function (it, i) {
                var last = i === items.length - 1;
                var branch = prefix + (last ? "└── " : "├── ");
                count++;
                if (it.type === "dir") {
                  print(branch + it.name + "/", "term-dir");
                  walk(it.path, prefix + (last ? "    " : "│   "), depth + 1);
                } else {
                  print(branch + it.name, "term-file");
                }
              });
            }
            walk(p, "", 0);
            print(count + " items", "term-muted");
          }
        },
        theme: {
          desc: "Switch appearance",
          run: function (args) {
            var t = (args[0] || "").toLowerCase();
            if (t !== "dark" && t !== "light") return err("usage: theme <dark|light>");
            N.updateSettings({ theme: t });
            print("Appearance set to " + t, "term-success");
          }
        },
        wallpaper: {
          desc: "Change wallpaper",
          run: function (args) {
            var names = N.WALLPAPERS.map(function (w) { return w.id; });
            if (!args[0] || names.indexOf(args[0].toLowerCase()) === -1) {
              print("Wallpapers: " + names.join(", "), "term-muted");
              return;
            }
            N.updateSettings({ wall: args[0].toLowerCase() });
            print("Wallpaper set to " + args[0].toLowerCase(), "term-success");
          }
        },
        neofetch: {
          desc: "System information",
          run: function () {
            var mins = Math.max(0, Math.round((performance.now() - start) / 60000));
            var uptime = mins < 1 ? "just now" : mins + (mins === 1 ? " minute" : " minutes");
            var acc = N.ACCENTS[N.settings.accent] || N.ACCENTS.emerald;
            var esc = N.escape;
            printHTML(
              '<div class="term-fetch"><pre class="term-fetch-art">' +
                "      .--------.      \n" +
                "   .-'          '-.   \n" +
                "  /   .-.    .-.    \\  \n" +
                " |   (   )  (   )    | \n" +
                "  \\   '-'    '-'    /  \n" +
                "   '-.___________.-'   \n" +
                '     nimbus os         ' +
                "</pre><div class=\"term-fetch-info\">" +
                '<div><span>user@nimbus</span></div>' +
                '<div class="term-fetch-rule">──────────────</div>' +
                "<div><b>OS</b> Nimbus OS 1.0 “Stratus”</div>" +
                "<div><b>Host</b> " + esc(navigator.platform || "Web") + "</div>" +
                "<div><b>Kernel</b> JavaScript " + esc((navigator.userAgent.match(/Chrome\/([\d.]+)/) || [])[1] || "ES2020") + "</div>" +
                "<div><b>Shell</b> nsh 1.0</div>" +
                "<div><b>Uptime</b> " + uptime + "</div>" +
                "<div><b>Resolution</b> " + window.innerWidth + "×" + window.innerHeight + "</div>" +
                "<div><b>Theme</b> " + esc(N.settings.theme) + " / <span style=\"color:" + acc.a + "\">" + acc.label + "</span></div>" +
                "<div><b>Apps</b> " + N.appList.length + "</div>" +
                "</div></div>",
              "term-fetch-wrap"
            );
          }
        },
        date: {
          desc: "Show date and time",
          run: function () {
            print(new Date().toString());
          }
        },
        whoami: {
          desc: "Show current user",
          run: function () {
            print(N.settings.name || "guest");
          }
        },
        history: {
          desc: "Show command history",
          run: function () {
            history.forEach(function (h, i) {
              print(String(i + 1).padStart(3, " ") + "  " + h);
            });
          }
        },
        settings: {
          desc: "Open Settings",
          run: function () {
            N.wm.open("settings");
          }
        },
        clear: {
          desc: "Clear output",
          run: function () {
            output.innerHTML = "";
          }
        },
        exit: {
          desc: "Close the terminal",
          run: function () {
            win.close();
          }
        },
        sudo: {
          desc: "Don't.",
          run: function () {
            print("Nice try. Nimbus is already yours.", "term-muted");
          }
        }
      };

      function run(raw) {
        var trimmed = raw.trim();
        if (!trimmed) return;
        var echo = line("", "term-echo", true);
        echo.innerHTML = '<span class="term-prompt-inline">' + N.escape(promptText()) + "</span> " + N.escape(raw);
        history.push(raw);
        histIndex = history.length;
        draft = "";
        var tokens = tokenize(trimmed);
        var cmd = (tokens.shift() || "").toLowerCase();
        var handler = commands[cmd];
        if (!handler) {
          err("nsh: command not found: " + cmd);
          print('Type "help" for a list of available commands.', "term-muted");
          return;
        }
        try {
          handler.run(tokens, trimmed);
        } catch (e) {
          err("nsh: " + (e.message || String(e)));
        }
      }

      input.addEventListener("keydown", function (e) {
        if (e.key === "Enter") {
          e.preventDefault();
          var raw = input.value;
          input.value = "";
          run(raw);
          scrollDown();
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          if (!history.length) return;
          if (histIndex === history.length) draft = input.value;
          histIndex = Math.max(0, histIndex - 1);
          input.value = history[histIndex] || "";
          setTimeout(function () { input.setSelectionRange(input.value.length, input.value.length); });
        } else if (e.key === "ArrowDown") {
          e.preventDefault();
          if (!history.length) return;
          histIndex = Math.min(history.length, histIndex + 1);
          input.value = histIndex === history.length ? draft : history[histIndex];
          setTimeout(function () { input.setSelectionRange(input.value.length, input.value.length); });
        } else if (e.key === "Tab") {
          e.preventDefault();
          complete();
        } else if (e.key === "l" && (e.ctrlKey || e.metaKey)) {
          e.preventDefault();
          output.innerHTML = "";
        }
      });

      function complete() {
        var value = input.value;
        var at = input.selectionStart;
        var before = value.slice(0, at);
        var m = before.match(/(?:^|\s)(\S*)$/);
        var frag = m ? m[1] : "";
        var slash = frag.lastIndexOf("/");
        var base = slash > -1 ? frag.slice(0, slash + 1) : "";
        var prefix = slash > -1 ? frag.slice(slash + 1) : frag;
        var dir = base ? resolve(base) : cwd;
        if (!N.fs.isDir(dir)) return;
        var matches = N.fs.list(dir).filter(function (it) {
          return it.name.toLowerCase().indexOf(prefix.toLowerCase()) === 0;
        });
        if (!matches.length) return;
        if (matches.length === 1) {
          var it = matches[0];
          var insert = base + it.name + (it.type === "dir" ? "/" : "");
          input.value = before.slice(0, before.length - frag.length) + insert + value.slice(at);
          var pos = before.length - frag.length + insert.length;
          input.setSelectionRange(pos, pos);
        } else {
          var common = matches[0].name;
          matches.forEach(function (it) {
            while (it.name.toLowerCase().indexOf(common.toLowerCase()) !== 0) common = common.slice(0, -1);
          });
          if (common.length > prefix.length) {
            var ins = base + common;
            input.value = before.slice(0, before.length - frag.length) + ins + value.slice(at);
            var p2 = before.length - frag.length + ins.length;
            input.setSelectionRange(p2, p2);
          }
          printHTML(
            '<div class="term-ls">' + matches.map(function (it) { return fileLine(it); }).join(" ") + "</div>"
          );
        }
      }

      root.addEventListener("pointerup", function (e) {
        if (window.getSelection && String(window.getSelection()).length > 0) return;
        if (e.target.closest("input, pre, .term-help-row")) return;
        input.focus();
      });
      output.addEventListener("click", function () {
        if (window.getSelection && String(window.getSelection()).length > 0) return;
        input.focus();
      });

      refreshPrompt();
      printWelcome();
      scrollDown();
      setTimeout(function () {
        input.focus();
      }, 100);
    }
  });
})(window.Nimbus = window.Nimbus || {});
