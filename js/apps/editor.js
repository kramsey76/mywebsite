/* Nimbus OS — Text Editor */
(function (N) {
  "use strict";

  N.registerApp({
    id: "editor",
    name: "Editor",
    icon: "pen",
    colors: ["#ffc46b", "#f97316"],
    width: 820,
    height: 580,
    minW: 520,
    minH: 360,
    order: 3,
    mount: function (win, args) {
      var path = args && args.path ? N.fs.normalize(args.path) : null;
      var initial = path ? N.fs.read(path) : "";
      var value = initial == null ? "" : initial;
      var saved = value;
      var name = path ? path.split("/").pop() : "Untitled.txt";
      var dirty = false;
      var lastLineCount = 0;
      var textarea, lineWrap, lineNumbers, posEl, countEl, stateEl, nameEl, subEl, iconEl, saveBtn;

      var root = document.createElement("div");
      root.className = "app editor-app";
      root.innerHTML =
        '<div class="editor-toolbar">' +
        '<span class="editor-file-ic" data-icon-slot></span>' +
        '<div class="editor-file-meta"><div class="editor-name" data-name></div><div class="editor-sub" data-sub></div></div>' +
        '<span class="editor-state" data-state>Saved</span>' +
        "</div>" +
        '<div class="editor-main">' +
        '<div class="editor-gutter"><div class="editor-lines" data-lines></div></div>' +
        '<textarea class="editor-text" spellcheck="false" autocomplete="off" autocapitalize="off" wrap="off"></textarea>' +
        "</div>" +
        '<div class="editor-status"><span data-pos>Ln 1, Col 1</span><span data-count>0 words</span><span class="editor-status-spacer"></span><span>UTF-8</span><span>Plain text</span></div>';
      win.body.appendChild(root);

      textarea = root.querySelector(".editor-text");
      lineWrap = root.querySelector("[data-lines]");
      lineNumbers = root.querySelector(".editor-gutter");
      posEl = root.querySelector("[data-pos]");
      countEl = root.querySelector("[data-count]");
      stateEl = root.querySelector("[data-state]");
      nameEl = root.querySelector("[data-name]");
      subEl = root.querySelector("[data-sub]");
      iconEl = root.querySelector("[data-icon-slot]");

      iconEl.innerHTML = N.icon("file-text", 19);
      textarea.value = value;

      function parentLabel(p) {
        if (!p) return "Not saved yet";
        var parts = p.split("/").filter(Boolean);
        parts.pop();
        return "Home" + (parts.length ? " / " + parts.join(" / ") : "");
      }

      function updateHeader() {
        nameEl.textContent = name;
        subEl.textContent = parentLabel(path);
        stateEl.textContent = dirty ? "Edited" : "Saved";
        stateEl.classList.toggle("is-dirty", dirty);
        win.setTitle(name + (dirty ? " •" : ""));
        if (saveBtn) {
          saveBtn.classList.toggle("is-dirty", dirty);
          saveBtn.innerHTML = dirty
            ? N.icon("download", 15) + "<span>Save</span>"
            : N.icon("check", 15) + "<span>Saved</span>";
        }
      }

      function updateLines() {
        var count = textarea.value.split("\n").length;
        if (count !== lastLineCount) {
          var html = "";
          for (var i = 1; i <= count; i++) html += "<span>" + i + "</span>";
          lineWrap.innerHTML = html;
          lastLineCount = count;
        }
        lineWrap.style.transform = "translateY(" + -textarea.scrollTop + "px)";
      }

      function updatePos() {
        var upto = textarea.value.slice(0, textarea.selectionStart);
        var lines = upto.split("\n");
        posEl.textContent = "Ln " + lines.length + ", Col " + (lines[lines.length - 1].length + 1);
        var words = textarea.value.trim() ? textarea.value.trim().split(/\s+/).length : 0;
        countEl.textContent = words + (words === 1 ? " word" : " words");
      }

      function setDirty(v) {
        dirty = v;
        updateHeader();
      }

      function save() {
        function writeTo(target) {
          var ok = N.fs.write(target, textarea.value, { kind: "text", mime: "text/plain" });
          if (!ok) {
            N.notify({ title: "Save failed", message: "Browser storage may be full.", icon: "alert", app: "editor" });
            return;
          }
          path = target;
          saved = textarea.value;
          name = target.split("/").pop();
          win.key = "editor:" + target;
          win.setTitle(name);
          setDirty(false);
          updateHeader();
          N.sound.click();
        }
        if (path) {
          writeTo(path);
          return;
        }
        N.dialog
          .prompt("Save Document", "Where should this file live? It will be saved in Documents.", "untitled.txt", "File name")
          .then(function (input) {
            if (!input) return;
            var filename = input.indexOf(".") > -1 ? input : input + ".txt";
            filename = N.fs.uniqueName("/Documents", filename);
            writeTo("/Documents/" + filename);
          });
      }

      var action = document.createElement("button");
      action.className = "win-btn";
      action.type = "button";
      action.title = "Save (Ctrl+S)";
      action.innerHTML = N.icon("check", 15) + "<span>Saved</span>";
      action.addEventListener("click", save);
      win.actions.appendChild(action);
      saveBtn = action;

      textarea.addEventListener("input", function () {
        setDirty(textarea.value !== saved);
        updateLines();
        updatePos();
      });
      textarea.addEventListener("scroll", function () {
        lineWrap.style.transform = "translateY(" + -textarea.scrollTop + "px)";
      });
      ["click", "keyup", "select", "focus"].forEach(function (evt) {
        textarea.addEventListener(evt, updatePos);
      });
      textarea.addEventListener("keydown", function (e) {
        if (e.key === "Tab") {
          e.preventDefault();
          var s = textarea.selectionStart;
          var en = textarea.selectionEnd;
          textarea.value = textarea.value.slice(0, s) + "  " + textarea.value.slice(en);
          textarea.selectionStart = textarea.selectionEnd = s + 2;
          textarea.dispatchEvent(new Event("input"));
        }
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
          e.preventDefault();
          save();
        }
      });

      updateHeader();
      updateLines();
      updatePos();
      setTimeout(function () {
        textarea.focus();
        textarea.setSelectionRange(textarea.value.length, textarea.value.length);
        updatePos();
      }, 80);

      win.onClose(function () {
        /* content is kept in memory until the window closes */
      });
    }
  });
})(window.Nimbus = window.Nimbus || {});
