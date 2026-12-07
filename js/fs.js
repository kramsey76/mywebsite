/* Nimbus OS — virtual file system (localStorage) */
(function (N) {
  "use strict";

  var KEY = "fs";
  var VERSION = 2;
  var now = Date.now();

  function artAurora() {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600"><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#040a16"/><stop offset="1" stop-color="#0d1a33"/></linearGradient><linearGradient id="r1" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#34d399"/><stop offset="1" stop-color="#0ea5e9" stop-opacity="0"/></linearGradient><linearGradient id="r2" x1="1" y1="0" x2="0" y2="1"><stop stop-color="#818cf8"/><stop offset="1" stop-color="#ec4899" stop-opacity="0"/></linearGradient><filter id="b" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="38"/></filter></defs><rect width="800" height="600" fill="url(#bg)"/><g filter="url(#b)"><ellipse cx="250" cy="240" rx="260" ry="92" fill="#10b981" opacity=".65" transform="rotate(-16 250 240)"/><ellipse cx="570" cy="330" rx="250" ry="80" fill="#4f46e5" opacity=".7" transform="rotate(14 570 330)"/><ellipse cx="390" cy="140" rx="200" ry="54" fill="#06b6d4" opacity=".55"/></g><path d="M0 470C140 400 240 520 400 470S660 380 800 460v140H0Z" fill="#08101f" opacity=".9"/><path d="M0 512C180 450 300 560 470 505S690 450 800 500v100H0Z" fill="#050b15"/><g fill="#e2e8f0"><circle cx="640" cy="110" r="1.6"/><circle cx="710" cy="170" r="1.1"/><circle cx="560" cy="80" r="1.3"/><circle cx="450" cy="60" r="1"/><circle cx="730" cy="60" r="1"/><circle cx="170" cy="90" r="1.2"/></g><rect width="800" height="600" fill="url(#r1)" opacity=".04"/><rect width="800" height="600" fill="url(#r2)" opacity=".05"/></svg>';
  }
  function artDusk() {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600"><defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#2a1035"/><stop offset=".55" stop-color="#7c2d5b"/><stop offset="1" stop-color="#f2955c"/></linearGradient><linearGradient id="sun" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#ffe3a3"/><stop offset="1" stop-color="#ff7a6b"/></linearGradient><filter id="blur"><feGaussianBlur stdDeviation="16"/></filter></defs><rect width="800" height="600" fill="url(#sky)"/><circle cx="540" cy="405" r="92" fill="url(#sun)"/><circle cx="540" cy="405" r="118" fill="#ffb27a" opacity=".25" filter="url(#blur)"/><path d="M0 430 180 330 330 420 470 350 610 430 800 340v260H0Z" fill="#3b1531" opacity=".85"/><path d="M0 500 200 430 390 510 600 440 800 500v100H0Z" fill="#240c22"/><path d="M0 560 240 505 480 560 720 515 800 540v60H0Z" fill="#150713"/><g fill="#ffe7cf" opacity=".8"><circle cx="120" cy="100" r="1.4"/><circle cx="220" cy="160" r="1"/><circle cx="680" cy="120" r="1.3"/><circle cx="610" cy="200" r=".9"/><circle cx="360" cy="90" r="1.1"/></g><g stroke="#ffd9b8" stroke-width="1.6" opacity=".45"><path d="M80 250h130"/><path d="M250 210h84"/></g></svg>';
  }
  function artTide() {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600"><defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#041b2d"/><stop offset="1" stop-color="#0c3b52"/></linearGradient><linearGradient id="w1" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#22d3ee"/><stop offset="1" stop-color="#0ea5e9" stop-opacity=".1"/></linearGradient><linearGradient id="w2" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#e2e8f0" stop-opacity=".9"/><stop offset="1" stop-color="#38bdf8" stop-opacity=".1"/></linearGradient></defs><rect width="800" height="600" fill="url(#bg)"/><circle cx="600" cy="160" r="60" fill="#f8fafc" opacity=".92"/><circle cx="600" cy="160" r="96" fill="#bae6fd" opacity=".18"/><g fill="none" stroke-linecap="round"><path d="M-40 330C110 270 250 390 400 330S680 250 840 320" stroke="url(#w1)" stroke-width="3" opacity=".55"/><path d="M-40 380C120 320 260 440 410 380S690 300 840 370" stroke="url(#w2)" stroke-width="2.4" opacity=".65"/><path d="M-40 435C100 380 280 490 430 430S700 360 840 420" stroke="#7dd3fc" stroke-width="1.6" opacity=".4"/><path d="M-40 495C120 445 290 545 440 490S700 425 840 480" stroke="#38bdf8" stroke-width="1.2" opacity=".3"/><path d="M-40 550C140 510 300 590 460 545S710 495 840 535" stroke="#0ea5e9" stroke-width="1" opacity=".25"/></g><g fill="#7dd3fc" opacity=".5"><circle cx="160" cy="450" r="1.4"/><circle cx="520" cy="390" r="1"/><circle cx="700" cy="470" r="1.2"/></g><rect y="470" width="800" height="130" fill="#03141f" opacity=".45"/></svg>';
  }
  function artOrbit() {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600"><defs><radialGradient id="bg" cx="50%" cy="42%" r="75%"><stop stop-color="#1c1435"/><stop offset="1" stop-color="#050510"/></radialGradient><radialGradient id="planet" cx="35%" cy="30%" r="80%"><stop stop-color="#f5d0fe"/><stop offset=".5" stop-color="#c084fc"/><stop offset="1" stop-color="#6d28d9"/></radialGradient><linearGradient id="ring" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f0abfc"/><stop offset=".5" stop-color="#a78bfa" stop-opacity=".2"/><stop offset="1" stop-color="#818cf8"/></linearGradient><filter id="glow"><feGaussianBlur stdDeviation="24"/></filter></defs><rect width="800" height="600" fill="url(#bg)"/><circle cx="400" cy="300" r="120" fill="#a78bfa" opacity=".3" filter="url(#glow)"/><ellipse cx="400" cy="300" rx="290" ry="90" fill="none" stroke="url(#ring)" stroke-width="2" transform="rotate(-16 400 300)" opacity=".8"/><circle cx="400" cy="290" r="108" fill="url(#planet)"/><path d="M300 260c50-20 90 10 150-12M310 340c60 18 110-16 180 6" stroke="#f5d0fe" stroke-width="3" fill="none" opacity=".3"/><ellipse cx="400" cy="300" rx="230" ry="70" fill="none" stroke="#818cf8" stroke-width="1" transform="rotate(-16 400 300)" opacity=".3"/><g fill="#f8fafc"><circle cx="140" cy="110" r="1.6"/><circle cx="650" cy="90" r="1.2"/><circle cx="700" cy="220" r="1"/><circle cx="200" cy="470" r="1.3"/><circle cx="600" cy="500" r="1.1"/><circle cx="90" cy="300" r="1"/><circle cx="720" cy="380" r="1.4"/></g><circle cx="650" cy="150" r="4" fill="#f0abfc"/><circle cx="170" cy="400" r="2.5" fill="#a5f3fc"/></svg>';
  }
  function artMeadow() {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600"><defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#dff3e4"/><stop offset="1" stop-color="#f6f1dc"/></linearGradient><linearGradient id="hill" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#8fbf8f"/><stop offset="1" stop-color="#4a7a5c"/></linearGradient><linearGradient id="hill2" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#6da37a"/><stop offset="1" stop-color="#315c45"/></linearGradient></defs><rect width="800" height="600" fill="url(#sky)"/><circle cx="620" cy="140" r="68" fill="#fff7dd"/><circle cx="620" cy="140" r="104" fill="#fff7dd" opacity=".35"/><path d="M0 380C160 300 290 420 430 370S680 300 800 360v240H0Z" fill="url(#hill)"/><path d="M0 460C180 390 340 500 500 450S700 400 800 450v150H0Z" fill="url(#hill2)"/><g stroke="#2f5a44" stroke-width="2" fill="none" opacity=".7"><path d="M120 530c-6-50 8-80 22-96M150 535c2-44-8-72-18-88M610 540c-4-54 10-88 26-104M645 548c2-40-10-74-22-92M350 560c-2-40 8-70 20-84"/></g><g fill="#f8f4e3"><circle cx="142" cy="432" r="6"/><circle cx="158" cy="424" r="4"/><circle cx="636" cy="440" r="5"/><circle cx="368" cy="476" r="4.5"/></g><g fill="#e9c46a"><circle cx="240" cy="500" r="5"/><circle cx="270" cy="488" r="3.5"/><circle cx="700" cy="510" r="4"/></g></svg>';
  }

  function seedFS() {
    return {
      type: "dir",
      version: VERSION,
      created: now,
      children: {
        Documents: {
          type: "dir",
          created: now,
          children: {
            "welcome.txt": {
              type: "file",
              kind: "text",
              created: now,
              modified: now,
              content:
                "Welcome to Nimbus OS\n====================\n\nYou are looking at a desktop that lives entirely in a browser tab.\n\nA few things to try:\n\n  • Press Ctrl+Space (or click the cloud) to open the launcher.\n  • Drag a window by its title bar. Push it to the top or sides to snap it.\n  • Right-click the desktop for quick actions.\n  • Open Terminal and type `help` — the file system is real (well, localStorage).\n  • Try Paint, then save your artwork into Photos.\n  • Everything you create is saved locally in this browser.\n\nMade with plain HTML, CSS and JavaScript. No frameworks, no build step.\n\n— Nimbus"
            },
            "ideas.md": {
              type: "file",
              kind: "text",
              created: now,
              modified: now,
              content:
                "# Ideas\n\n- A desktop OS in a browser tab\n- A music player that synthesizes lo-fi\n- A terminal with a real virtual file system\n- A tiny snake game for the occasional break\n- A photo gallery that imports your own images\n\nPick one, or all of them.\n"
            },
            "todo.txt": {
              type: "file",
              kind: "text",
              created: now,
              modified: now,
              content:
                "[x] Boot Nimbus OS\n[x] Build the dock\n[x] Write the window manager\n[ ] Change the wallpaper\n[ ] Paint something\n[ ] Beat the snake high score\n[ ] Take a break\n"
            },
            "shortcuts.txt": {
              type: "file",
              kind: "text",
              created: now,
              modified: now,
              content:
                "Nimbus keyboard shortcuts\n-------------------------\n\nCtrl/Cmd + Space   Open launcher\nCtrl/Cmd + K       Open launcher\nCtrl/Cmd + W       Close window\nCtrl/Cmd + M       Minimize window\nCtrl/Cmd + S       Save (Editor)\nEsc                Close menu / launcher\nEnter              Unlock / launch first result\n"
            }
          }
        },
        Pictures: {
          type: "dir",
          created: now,
          children: {
            "Aurora Study.svg": { type: "file", kind: "image", mime: "image/svg+xml", created: now, modified: now, content: artAurora() },
            "Dusk.svg": { type: "file", kind: "image", mime: "image/svg+xml", created: now, modified: now, content: artDusk() },
            "Tide.svg": { type: "file", kind: "image", mime: "image/svg+xml", created: now, modified: now, content: artTide() },
            "Orbit.svg": { type: "file", kind: "image", mime: "image/svg+xml", created: now, modified: now, content: artOrbit() },
            "Meadow.svg": { type: "file", kind: "image", mime: "image/svg+xml", created: now, modified: now, content: artMeadow() }
          }
        },
        Music: {
          type: "dir",
          created: now,
          children: {
            "readme.txt": {
              type: "file",
              kind: "text",
              created: now,
              modified: now,
              content: "There is no need to put actual audio files in here.\n\nThe Music app generates its lo-fi soundtrack live with the Web Audio API.\nOpen Music from the dock and press play.\n"
            }
          }
        },
        Trash: { type: "dir", created: now, children: {} }
      }
    };
  }

  var saved = N.store.get(KEY, null);
  var root = saved && saved.version === VERSION ? saved : seedFS();
  if (!root || root.type !== "dir") root = seedFS();

  function persist() {
    var ok = N.store.set(KEY, root);
    if (!ok) N.notify({ title: "Storage full", message: "Nimbus could not save changes locally.", icon: "alert", color: "#f59e0b" });
    N.bus.emit("fs:change");
    return ok;
  }

  function normalize(path, cwd) {
    if (!path) return cwd || "/";
    if (path === "~") path = "/";
    if (path.indexOf("~/") === 0) path = path.slice(1);
    var base = path.charAt(0) === "/" ? [] : String(cwd || "/").split("/").filter(Boolean);
    path.split("/").forEach(function (part) {
      if (!part || part === ".") return;
      if (part === "..") base.pop();
      else base.push(part);
    });
    return "/" + base.join("/");
  }

  function split(path) {
    return normalize(path).split("/").filter(Boolean);
  }

  function get(path) {
    var parts = split(path);
    var node = root;
    for (var i = 0; i < parts.length; i++) {
      if (!node || node.type !== "dir") return null;
      node = node.children[parts[i]];
      if (!node) return null;
    }
    return node;
  }

  function parentOf(path) {
    var parts = split(path);
    var name = parts.pop();
    var parentPath = "/" + parts.join("/");
    var parent = get(parentPath);
    return { parent: parent, parentPath: parentPath, name: name };
  }

  function list(path) {
    var node = get(path);
    if (!node || node.type !== "dir") return [];
    var base = normalize(path);
    return Object.keys(node.children)
      .sort(function (a, b) {
        var na = node.children[a];
        var nb = node.children[b];
        if (na.type !== nb.type) return na.type === "dir" ? -1 : 1;
        return a.localeCompare(b, undefined, { sensitivity: "base" });
      })
      .map(function (name) {
        var n = node.children[name];
        return {
          name: name,
          node: n,
          type: n.type,
          kind: n.kind || "dir",
          path: (base === "/" ? "" : base) + "/" + name
        };
      });
  }

  function ensureDir(path) {
    var parts = split(path);
    var node = root;
    for (var i = 0; i < parts.length; i++) {
      var name = parts[i];
      if (!node.children[name]) node.children[name] = { type: "dir", created: Date.now(), children: {} };
      if (node.children[name].type !== "dir") return null;
      node = node.children[name];
    }
    return node;
  }

  function uniqueName(dirPath, name) {
    var dir = get(dirPath);
    if (!dir) return name;
    if (!dir.children[name]) return name;
    var dot = name.lastIndexOf(".");
    var base = dot > 0 ? name.slice(0, dot) : name;
    var ext = dot > 0 ? name.slice(dot) : "";
    var i = 2;
    while (dir.children[base + " " + i + ext]) i++;
    return base + " " + i + ext;
  }

  function write(path, content, meta) {
    path = normalize(path);
    var p = parentOf(path);
    if (!p.name) return false;
    if (!p.parent || p.parent.type !== "dir") ensureDir(p.parentPath);
    var existing = get(path);
    var ext = p.name.split(".").pop().toLowerCase();
    var kind = meta && meta.kind ? meta.kind : existing ? existing.kind || "text" : ["png", "jpg", "jpeg", "gif", "webp", "svg"].indexOf(ext) > -1 ? "image" : "text";
    p.parent = get(p.parentPath);
    p.parent.children[p.name] = {
      type: "file",
      kind: kind,
      mime: (meta && meta.mime) || (existing && existing.mime) || (kind === "image" ? "image/svg+xml" : "text/plain"),
      content: content,
      created: (existing && existing.created) || Date.now(),
      modified: Date.now()
    };
    return persist();
  }

  function mkdir(path) {
    path = normalize(path);
    if (get(path)) return false;
    var node = ensureDir(path);
    if (!node) return false;
    return persist();
  }

  function trashItem(path) {
    path = normalize(path);
    if (path === "/" || path === "/Trash") return false;
    var source = get(path);
    if (!source) return false;
    ensureDir("/Trash");
    var trash = get("/Trash");
    var p = parentOf(path);
    var name = uniqueName("/Trash", p.name);
    trash.children[name] = source;
    delete p.parent.children[p.name];
    return persist();
  }

  function remove(path, permanent) {
    path = normalize(path);
    if (path === "/" || path === "/Trash") return false;
    if (!get(path)) return false;
    if (!permanent) return trashItem(path);
    var p = parentOf(path);
    delete p.parent.children[p.name];
    return persist();
  }

  function rename(path, newName) {
    path = normalize(path);
    newName = String(newName || "").trim();
    if (!newName || newName.indexOf("/") > -1) return false;
    var p = parentOf(path);
    if (!p.parent || p.parent.children[newName]) return false;
    p.parent.children[newName] = p.parent.children[p.name];
    delete p.parent.children[p.name];
    return persist();
  }

  function emptyTrash() {
    var trash = get("/Trash");
    if (!trash) return false;
    trash.children = {};
    return persist();
  }

  function urlFor(file) {
    if (!file || file.kind !== "image") return "";
    var content = file.content || "";
    if (/^data:/i.test(content)) return content;
    var mime = file.mime || "image/svg+xml";
    if (/^<\?xml|^<svg/i.test(content.trim())) mime = "image/svg+xml";
    if (mime === "image/svg+xml") return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(content);
    return "data:" + mime + ";base64," + content;
  }

  N.fs = {
    root: root,
    normalize: normalize,
    get: get,
    list: list,
    read: function (path) {
      var n = get(path);
      return n && n.type === "file" ? n.content : null;
    },
    write: write,
    mkdir: mkdir,
    remove: remove,
    trash: trashItem,
    rename: rename,
    emptyTrash: emptyTrash,
    uniqueName: uniqueName,
    ensureDir: function (path) {
      var node = ensureDir(normalize(path));
      if (node) persist();
      return node;
    },
    parentOf: parentOf,
    exists: function (path) {
      return !!get(path);
    },
    isDir: function (path) {
      var n = get(path);
      return !!n && n.type === "dir";
    },
    urlFor: urlFor,
    save: persist
  };
})(window.Nimbus = window.Nimbus || {});
