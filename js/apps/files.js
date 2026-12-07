/* Nimbus OS — Files */
(function (N) {
  "use strict";

  var TEXT_COLORS = {
    txt: "#60a5fa",
    md: "#a78bfa",
    js: "#fbbf24",
    json: "#34d399",
    css: "#38bdf8",
    html: "#fb923c",
    csv: "#34d399",
    log: "#94a3b8"
  };

  function shortDate(ts) {
    try {
      return new Date(ts || Date.now()).toLocaleDateString(undefined, { month: "short", day: "numeric" });
    } catch (e) {
      return "";
    }
  }

  function fileMeta(item) {
    if (item.type === "dir") {
      var count = Object.keys(item.node.children || {}).length;
      return count + (count === 1 ? " item" : " items");
    }
    if (item.kind === "image") return "Image";
    var ext = item.name.split(".").pop().toUpperCase();
    return ext.length <= 4 ? ext + " document" : "Document";
  }

  N.registerApp({
    id: "files",
    name: "Files",
    icon: "folder",
    colors: ["#5aa9ff", "#2563eb"],
    width: 860,
    height: 570,
    minW: 600,
    minH: 400,
    order: 1,
    mount: function (win, args) {
      var path = args && args.path ? N.fs.normalize(args.path) : "/";
      if (!N.fs.isDir(path)) path = "/";
      var view = N.store.get("files-view", "grid");
      var selected = null;
      var items = [];
      var history = [path];

      var root = document.createElement("div");
      root.className = "app files-app";
      root.innerHTML =
        '<aside class="files-sidebar">' +
        '<div class="fs-label">Favorites</div>' +
        '<button class="fs-side" data-go="/"><span class="fs-side-ic">' + N.icon("home", 17) + '</span><span>Home</span></button>' +
        '<button class="fs-side" data-go="/Documents"><span class="fs-side-ic">' + N.icon("folder", 17) + '</span><span>Documents</span></button>' +
        '<button class="fs-side" data-go="/Pictures"><span class="fs-side-ic">' + N.icon("photos", 17) + '</span><span>Pictures</span></button>' +
        '<button class="fs-side" data-go="/Music"><span class="fs-side-ic">' + N.icon("music", 17) + '</span><span>Music</span></button>' +
        '<div class="fs-label fs-label-gap">Other</div>' +
        '<button class="fs-side" data-go="/Trash"><span class="fs-side-ic">' + N.icon("trash", 17) + '</span><span>Trash</span><span class="fs-badge" data-trash-count>0</span></button>' +
        '<div class="fs-sidebar-foot"><span class="fs-storage-label">Local storage</span><div class="fs-storage-bar"><span data-storage-bar></span></div><span class="fs-storage-text" data-storage-text>—</span></div>' +
        "</aside>" +
        '<div class="files-main">' +
        '<div class="files-toolbar">' +
        '<div class="files-nav">' +
        '<button class="tool-btn tool-icon" data-up aria-label="Go up">' + N.icon("arrow-left", 17) + "</button>" +
        '<div class="breadcrumbs" data-crumbs></div>' +
        "</div>" +
        '<div class="files-tools">' +
        '<button class="tool-btn" data-newfolder>' + N.icon("folder", 15) + '<span>New Folder</span></button>' +
        '<button class="tool-btn tool-icon" data-view title="Toggle view"></button>' +
        "</div></div>" +
        '<div class="files-content" data-content tabindex="0"></div>' +
        '<div class="files-status"><span data-status></span><span class="files-status-right" data-selected></span></div>' +
        "</div>";

      win.body.appendChild(root);

      var sideEls = N.$$(".fs-side", root);
      var content = root.querySelector("[data-content]");
      var crumbs = root.querySelector("[data-crumbs]");
      var status = root.querySelector("[data-status]");
      var selectedLabel = root.querySelector("[data-selected]");
      var viewBtn = root.querySelector("[data-view]");
      var upBtn = root.querySelector("[data-up]");
      var newBtn = root.querySelector("[data-newfolder]");

      function currentItems() {
        return N.fs.list(path);
      }

      function navigate(to, opts) {
        var next = N.fs.normalize(to, path);
        if (!N.fs.isDir(next)) {
          next = "/";
        }
        path = next;
        selected = null;
        if (!opts || opts.history !== false) history.push(path);
        render();
        content.focus({ preventScroll: true });
        content.scrollTop = 0;
      }

      function renderCrumbs() {
        var parts = path.split("/").filter(Boolean);
        var html = '<button class="crumb crumb-home" data-go="/">' + N.icon("home", 13) + "<span>Home</span></button>";
        var acc = "";
        parts.forEach(function (p) {
          acc += "/" + p;
          html += '<span class="crumb-sep">' + N.icon("chevron-right", 12) + "</span>";
          html += '<button class="crumb" data-go="' + N.escape(acc) + '">' + N.escape(p) + "</button>";
        });
        crumbs.innerHTML = html;
        crumbs.querySelectorAll("[data-go]").forEach(function (b) {
          b.addEventListener("click", function () {
            navigate(b.dataset.go);
          });
        });
      }

      function updateSidebar() {
        sideEls.forEach(function (b) {
          var p = b.dataset.go;
          b.classList.toggle("active", path === p || (p !== "/" && path.indexOf(p + "/") === 0));
        });
        var trashCount = N.fs.list("/Trash").length;
        root.querySelector("[data-trash-count]").textContent = trashCount;
        var bytes = N.store.size();
        root.querySelector("[data-storage-bar]").style.width = Math.min(100, (bytes / (5 * 1024 * 1024)) * 100) + "%";
        root.querySelector("[data-storage-text]").textContent = N.formatBytes(bytes) + " used";
      }

      function viewToggle() {
        var html =
          view === "grid"
            ? N.icon("more-horizontal", 17)
            : N.icon("window", 16);
        viewBtn.innerHTML = view === "grid" ? N.icon("sliders", 16) : N.icon("window", 16);
        viewBtn.title = view === "grid" ? "Switch to list" : "Switch to grid";
      }

      function docIcon(item) {
        if (item.type === "dir") {
          return '<span class="file-folder">' + N.icon("folder", 46) + "</span>";
        }
        if (item.kind === "image") {
          return (
            '<span class="file-thumb"><img src="' +
            N.fs.urlFor(item.node) +
            '" alt="" loading="lazy" /></span>'
          );
        }
        var ext = item.name.split(".").pop().toLowerCase();
        var color = TEXT_COLORS[ext] || "#94a3b8";
        return (
          '<span class="file-doc" style="--doc:' +
          color +
          '"><span class="doc-ext">' +
          N.escape(ext.slice(0, 4).toUpperCase() || "TXT") +
          "</span><span class=\"doc-lines\"><i></i><i></i><i></i></span></span>"
        );
      }

      function renderGrid() {
        var html = '<div class="file-grid">';
        items.forEach(function (item) {
          var isSel = selected === item.path;
          html +=
            '<button class="file-card' +
            (isSel ? " selected" : "") +
            '" data-path="' +
            N.escape(item.path) +
            '" data-type="' +
            item.type +
            '">' +
            '<span class="file-visual">' +
            docIcon(item) +
            "</span>" +
            '<span class="file-name">' +
            N.escape(item.name) +
            "</span>" +
            '<span class="file-meta">' +
            N.escape(fileMeta(item)) +
            "</span></button>";
        });
        html += "</div>";
        return html;
      }

      function renderList() {
        var html = '<div class="file-list"><div class="file-list-head"><span>Name</span><span>Kind</span><span>Modified</span></div>';
        items.forEach(function (item) {
          var isSel = selected === item.path;
          var ic =
            item.type === "dir"
              ? '<span class="list-ic folder">' + N.icon("folder", 17) + "</span>"
              : item.kind === "image"
              ? '<span class="list-ic"><img src="' + N.fs.urlFor(item.node) + '" alt=""/></span>'
              : '<span class="list-ic doc">' + N.icon("file-text", 17) + "</span>";
          html +=
            '<button class="file-row' +
            (isSel ? " selected" : "") +
            '" data-path="' +
            N.escape(item.path) +
            '" data-type="' +
            item.type +
            '">' +
            "<span class=\"file-row-name\">" +
            ic +
            "<span>" +
            N.escape(item.name) +
            "</span></span>" +
            "<span class=\"file-row-kind\">" +
            N.escape(fileMeta(item)) +
            "</span>" +
            "<span class=\"file-row-date\">" +
            N.escape(shortDate(item.node.modified || item.node.created)) +
            "</span></button>";
        });
        html += "</div>";
        return html;
      }

      function render() {
        items = currentItems();
        if (!N.fs.exists(path) || !N.fs.isDir(path)) path = "/";
        renderCrumbs();
        updateSidebar();
        viewToggle();
        upBtn.disabled = path === "/";
        var isTrash = path === "/Trash";
        newBtn.style.display = isTrash ? "none" : "";
        if (isTrash && items.length) {
          crumbs.innerHTML =
            '<button class="crumb crumb-home" data-go="/">' + N.icon("home", 13) + "<span>Home</span></button>" +
            '<span class="crumb-sep">' + N.icon("chevron-right", 12) + "</span>" +
            '<span class="crumb current">Trash</span>' +
            '<button class="tool-btn empty-trash" data-empty>' + N.icon("trash", 14) + "<span>Empty</span></button>";
          crumbs.querySelector("[data-go]").addEventListener("click", function () {
            navigate("/");
          });
          crumbs.querySelector("[data-empty]").addEventListener("click", function (e) {
            e.stopPropagation();
            N.dialog
              .confirm("Empty Trash?", "This permanently deletes everything in the Trash. This cannot be undone.", {
                okText: "Empty Trash",
                danger: true,
                icon: "trash"
              })
              .then(function (ok) {
                if (!ok) return;
                N.fs.emptyTrash();
                N.notify({ title: "Trash emptied", message: "All items were permanently deleted.", app: "files" });
              });
          });
        }

        if (!items.length) {
          content.innerHTML =
            '<div class="empty-state"><span class="empty-icon">' +
            N.icon(isTrash ? "trash" : "folder-open", 42) +
            "</span><h3>" +
            (isTrash ? "Trash is empty" : "This folder is empty") +
            "</h3><p>" +
            (isTrash ? "Files you delete will appear here." : "Create a folder or a text file to get started.") +
            "</p>" +
            (isTrash ? "" : '<button class="btn btn-soft" data-empty-new>' + N.icon("plus", 15) + " New Folder</button>") +
            "</div>";
          var nb = content.querySelector("[data-empty-new]");
          if (nb) nb.addEventListener("click", newFolder);
        } else {
          content.innerHTML = view === "grid" ? renderGrid() : renderList();
        }
        var count = items.length;
        status.textContent = count + (count === 1 ? " item" : " items") + " · " + (isTrash ? "Trash" : prettyPath(path));
        selectedLabel.textContent = selected ? selected.split("/").pop() : "";
      }

      function prettyPath(p) {
        if (p === "/") return "Home";
        return p.split("/").filter(Boolean).join(" / ");
      }

      function findItem(p) {
        for (var i = 0; i < items.length; i++) if (items[i].path === p) return items[i];
        return null;
      }

      function select(el) {
        N.$$(".file-card, .file-row", content).forEach(function (n) {
          n.classList.remove("selected");
        });
        if (el) {
          el.classList.add("selected");
          selected = el.dataset.path;
        } else {
          selected = null;
        }
        selectedLabel.textContent = selected ? selected.split("/").pop() : "";
      }

      function openItem(item) {
        if (!item) return;
        if (item.type === "dir") {
          navigate(item.path);
        } else if (item.kind === "image") {
          N.wm.open("photos", { args: { path: item.path } });
        } else {
          N.wm.open("editor", { key: "editor:" + item.path, args: { path: item.path } });
        }
      }

      function newFolder() {
        N.dialog
          .prompt("New Folder", "Give your folder a name.", "Untitled Folder", "Folder name")
          .then(function (name) {
            if (!name) return;
            var target = path + (path === "/" ? "" : "/") + N.fs.uniqueName(path, name);
            if (N.fs.mkdir(target)) {
              N.notify({ title: "Folder created", message: name, app: "files", silent: true });
              render();
            } else {
              N.notify({ title: "Could not create folder", message: "That name is already in use.", icon: "alert" });
            }
          });
      }

      function newFile() {
        N.dialog
          .prompt("New Text File", "Give your document a name.", "untitled.txt", "File name")
          .then(function (name) {
            if (!name) return;
            var target = path + (path === "/" ? "" : "/") + N.fs.uniqueName(path, name);
            N.fs.write(target, "");
            N.wm.open("editor", { key: "editor:" + target, args: { path: target } });
            render();
          });
      }

      function deleteSelected() {
        if (!selected) return;
        var item = findItem(selected);
        if (!item) return;
        if (path === "/Trash") {
          N.dialog
            .confirm("Delete “" + item.name + "” permanently?", "This cannot be undone.", {
              okText: "Delete",
              danger: true,
              icon: "trash"
            })
            .then(function (ok) {
              if (!ok) return;
              N.fs.remove(item.path, true);
              selected = null;
              render();
            });
        } else {
          N.fs.remove(item.path);
          N.notify({ title: "Moved to Trash", message: item.name, app: "files", silent: true });
          selected = null;
          render();
        }
      }

      sideEls.forEach(function (b) {
        b.addEventListener("click", function () {
          navigate(b.dataset.go);
        });
      });
      upBtn.addEventListener("click", function () {
        if (path === "/") return;
        var parts = path.split("/").filter(Boolean);
        parts.pop();
        navigate("/" + parts.join("/"));
      });
      viewBtn.addEventListener("click", function () {
        view = view === "grid" ? "list" : "grid";
        N.store.set("files-view", view);
        N.sound.click();
        render();
      });
      newBtn.addEventListener("click", newFolder);
      content.addEventListener("click", function (e) {
        var itemEl = e.target.closest("[data-path]");
        if (itemEl) select(itemEl);
        else select(null);
      });
      content.addEventListener("dblclick", function (e) {
        var itemEl = e.target.closest("[data-path]");
        if (!itemEl) return;
        openItem(findItem(itemEl.dataset.path));
      });
      content.addEventListener("contextmenu", function (e) {
        e.preventDefault();
        var itemEl = e.target.closest("[data-path]");
        if (!itemEl) {
          N.menu.show(e.clientX, e.clientY, [
            { label: "New Folder", icon: "folder", action: newFolder },
            { label: "New Text File", icon: "file-text", action: newFile },
            { separator: true },
            { label: "Refresh", icon: "refresh", action: render }
          ]);
          return;
        }
        select(itemEl);
        var item = findItem(itemEl.dataset.path);
        if (!item) return;
        N.menu.show(e.clientX, e.clientY, [
          { label: "Open", icon: item.type === "dir" ? "folder-open" : "file", action: function () { openItem(item); } },
          {
            label: "Rename",
            icon: "pen",
            disabled: path === "/Trash",
            action: function () {
              N.dialog
                .prompt("Rename", "Enter a new name.", item.name, "Name")
                .then(function (name) {
                  if (!name || name === item.name) return;
                  if (item.type === "dir" ? !N.fs.rename(item.path, name) : !N.fs.rename(item.path, name)) {
                    N.notify({ title: "Rename failed", message: "That name is already taken.", icon: "alert" });
                  }
                  render();
                });
            }
          },
          { separator: true },
          {
            label: path === "/Trash" ? "Delete permanently" : "Move to Trash",
            icon: "trash",
            danger: true,
            action: deleteSelected
          }
        ]);
      });
      content.addEventListener("keydown", function (e) {
        if (e.key === "Enter" && selected) {
          e.preventDefault();
          openItem(findItem(selected));
        } else if ((e.key === "Delete" || e.key === "Backspace") && selected) {
          e.preventDefault();
          deleteSelected();
        } else if (e.key === "Escape") {
          select(null);
        }
      });

      function onFs() {
        if (!N.fs.exists(path)) path = "/";
        render();
      }
      win.onClose(N.bus.on("fs:change", onFs));

      render();

      win.onReopen = null;
      root._navigate = navigate;
      win.filesNavigate = navigate;
      if (args && args.path) navigate(args.path, { history: false });
      setTimeout(function () {
        content.focus({ preventScroll: true });
      }, 80);
    },
    onReopen: function (win, args) {
      if (args && args.path && win.filesNavigate) win.filesNavigate(args.path);
    }
  });
})(window.Nimbus = window.Nimbus || {});
