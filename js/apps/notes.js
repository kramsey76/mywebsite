/* Nimbus OS — Notes */
(function (N) {
  "use strict";

  var KEY = "notes";
  var seed = [
    {
      id: "note-welcome",
      title: "Welcome to Notes",
      body:
        "This is a quiet place for thoughts.\n\n• Notes save automatically, right here in your browser.\n• Use the search box to find something you wrote.\n• Create a new note with the + button.\n\nNothing leaves this machine.",
      created: Date.now() - 86400000 * 2,
      modified: Date.now() - 86400000 * 2
    },
    {
      id: "note-weekend",
      title: "Weekend list",
      body:
        "— Finish the book on the nightstand\n— Walk somewhere with trees\n— Make that pasta again\n— Try the snake game (beat 120)\n— Call home",
      created: Date.now() - 86400000,
      modified: Date.now() - 86400000
    }
  ];

  N.registerApp({
    id: "notes",
    name: "Notes",
    icon: "note",
    colors: ["#fde68a", "#f59e0b"],
    width: 840,
    height: 560,
    minW: 580,
    minH: 380,
    order: 5,
    mount: function (win, args) {
      var notes = N.store.get(KEY, null);
      if (!Array.isArray(notes)) notes = seed.slice();
      var selectedId = notes.length ? notes[0].id : null;
      var query = "";
      var saveTimer = null;
      var saveState = "Saved";

      var root = document.createElement("div");
      root.className = "app notes-app";
      root.innerHTML =
        '<aside class="notes-sidebar">' +
        '<div class="notes-side-head"><div class="notes-side-title">Notes <span class="notes-count" data-count></span></div>' +
        '<button class="icon-btn accent" data-new title="New note" aria-label="New note">' + N.icon("plus", 17) + "</button></div>" +
        '<div class="notes-search"><span>' + N.icon("search", 14) + '</span><input data-search type="text" placeholder="Search notes" autocomplete="off" spellcheck="false" /></div>' +
        '<div class="notes-list" data-list></div>' +
        "</aside>" +
        '<section class="notes-editor" data-editor>' +
        '<div class="notes-editor-head"><input class="notes-title" data-title type="text" placeholder="Note title" spellcheck="false" />' +
        '<button class="icon-btn danger-ghost" data-delete title="Delete note" aria-label="Delete note">' + N.icon("trash", 16) + "</button></div>" +
        '<textarea class="notes-body" data-body placeholder="Start writing…"></textarea>' +
        '<div class="notes-foot"><span data-savestate></span><span data-meta></span><span class="notes-foot-spacer"></span><span data-words></span></div>' +
        "</section>" +
        '<div class="notes-empty" data-empty><span class="empty-icon">' + N.icon("note", 38) + "</span><h3>No note selected</h3><p>Pick a note from the list, or create a new one.</p><button class=\"btn btn-soft\" data-empty-new>" + N.icon("plus", 15) + " New Note</button></div>";
      win.body.appendChild(root);

      var listEl = root.querySelector("[data-list]");
      var titleEl = root.querySelector("[data-title]");
      var bodyEl = root.querySelector("[data-body]");
      var editorEl = root.querySelector("[data-editor]");
      var emptyEl = root.querySelector("[data-empty]");
      var searchEl = root.querySelector("[data-search]");
      var metaEl = root.querySelector("[data-meta]");
      var wordsEl = root.querySelector("[data-words]");
      var saveStateEl = root.querySelector("[data-savestate]");
      var countEl = root.querySelector("[data-count]");

      function findNote(id) {
        for (var i = 0; i < notes.length; i++) if (notes[i].id === id) return notes[i];
        return null;
      }

      function nowLabel(ts) {
        var d = new Date(ts);
        var today = new Date();
        if (d.toDateString() === today.toDateString()) {
          return d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
        }
        return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
      }

      function persist() {
        N.store.set(KEY, notes);
        saveState = "Saved";
        if (saveStateEl) saveStateEl.textContent = "Saved";
      }

      function scheduleSave() {
        saveState = "Editing…";
        if (saveStateEl) saveStateEl.textContent = saveState;
        clearTimeout(saveTimer);
        saveTimer = setTimeout(function () {
          persist();
          renderList();
        }, 400);
      }

      function filtered() {
        if (!query) return notes;
        var q = query.toLowerCase();
        return notes.filter(function (n) {
          return (n.title || "").toLowerCase().indexOf(q) > -1 || (n.body || "").toLowerCase().indexOf(q) > -1;
        });
      }

      function renderList() {
        countEl.textContent = String(notes.length);
        var items = filtered();
        if (!items.length) {
          listEl.innerHTML =
            '<div class="notes-list-empty">' + (query ? "No notes match “" + N.escape(query) + "”" : "No notes yet") + "</div>";
          return;
        }
        var html = "";
        items.forEach(function (n) {
          var snippet = (n.body || "").replace(/\s+/g, " ").trim() || "No additional text";
          html +=
            '<button class="note-item' +
            (n.id === selectedId ? " active" : "") +
            '" data-id="' +
            N.escape(n.id) +
            '">' +
            '<span class="note-item-title">' +
            N.escape(n.title || "Untitled note") +
            "</span>" +
            '<span class="note-item-snippet">' +
            N.escape(snippet.slice(0, 80)) +
            "</span>" +
            '<span class="note-item-date">' +
            N.escape(nowLabel(n.modified || n.created)) +
            "</span></button>";
        });
        listEl.innerHTML = html;
      }

      function renderEditor() {
        var note = findNote(selectedId);
        var has = !!note;
        editorEl.classList.toggle("hidden", !has);
        emptyEl.classList.toggle("shown", !has);
        if (!has) return;
        if (titleEl.value !== note.title) titleEl.value = note.title || "";
        if (bodyEl.value !== note.body) bodyEl.value = note.body || "";
        var words = note.body && note.body.trim() ? note.body.trim().split(/\s+/).length : 0;
        wordsEl.textContent = words + (words === 1 ? " word" : " words") + " · " + (note.body || "").length + " chars";
        metaEl.textContent = "Edited " + nowLabel(note.modified || note.created);
        saveStateEl.textContent = saveState;
      }

      function selectNote(id) {
        selectedId = id;
        saveState = "Saved";
        renderList();
        renderEditor();
        N.sound.click();
        if (id) {
          setTimeout(function () {
            bodyEl.focus();
          }, 40);
        }
      }

      function createNote() {
        var note = {
          id: N.uid("note"),
          title: "Untitled note",
          body: "",
          created: Date.now(),
          modified: Date.now()
        };
        notes.unshift(note);
        query = "";
        searchEl.value = "";
        persist();
        selectedId = note.id;
        renderList();
        renderEditor();
        setTimeout(function () {
          titleEl.focus();
          titleEl.select();
        }, 60);
        N.sound.open();
      }

      function deleteNote() {
        var note = findNote(selectedId);
        if (!note) return;
        N.dialog
          .confirm("Delete “" + (note.title || "Untitled note") + "”?", "This note will be removed permanently.", {
            okText: "Delete",
            danger: true,
            icon: "trash"
          })
          .then(function (ok) {
            if (!ok) return;
            notes = notes.filter(function (n) {
              return n.id !== note.id;
            });
            selectedId = notes.length ? notes[0].id : null;
            persist();
            renderList();
            renderEditor();
          });
      }

      function onEdit() {
        var note = findNote(selectedId);
        if (!note) return;
        note.title = titleEl.value;
        note.body = bodyEl.value;
        note.modified = Date.now();
        var words = note.body && note.body.trim() ? note.body.trim().split(/\s+/).length : 0;
        wordsEl.textContent = words + (words === 1 ? " word" : " words") + " · " + (note.body || "").length + " chars";
        metaEl.textContent = "Edited just now";
        scheduleSave();
      }

      listEl.addEventListener("click", function (e) {
        var item = e.target.closest("[data-id]");
        if (item) selectNote(item.dataset.id);
      });
      root.querySelectorAll("[data-new], [data-empty-new]").forEach(function (b) {
        b.addEventListener("click", createNote);
      });
      root.querySelector("[data-delete]").addEventListener("click", deleteNote);
      titleEl.addEventListener("input", onEdit);
      bodyEl.addEventListener("input", onEdit);
      searchEl.addEventListener("input", function () {
        query = searchEl.value.trim();
        renderList();
      });
      titleEl.addEventListener("keydown", function (e) {
        if (e.key === "Enter") {
          e.preventDefault();
          bodyEl.focus();
        }
      });
      bodyEl.addEventListener("keydown", function (e) {
        if (e.key === "Tab") {
          e.preventDefault();
          var s = bodyEl.selectionStart;
          bodyEl.value = bodyEl.value.slice(0, s) + "  " + bodyEl.value.slice(bodyEl.selectionEnd);
          bodyEl.selectionStart = bodyEl.selectionEnd = s + 2;
          onEdit();
        }
      });

      renderList();
      renderEditor();
      win.notesCreate = createNote;
      if (args && args.create) createNote();
      win.onClose(function () {
        clearTimeout(saveTimer);
        persist();
      });
    },
    onReopen: function (win, args) {
      if (args && args.create && win.notesCreate) win.notesCreate();
    }
  });
})(window.Nimbus = window.Nimbus || {});
