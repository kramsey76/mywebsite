/* Nimbus OS — Firefox */
(function (N) {
  "use strict";

  var STORE_KEY = "firefox";
  var HOME = "nimbus://start";
  var SEARCH = "https://www.bing.com/search?q=";
  var MAX_HISTORY = 120;

  var seedBookmarks = [
    { url: "https://www.wikipedia.org/", title: "Wikipedia" },
    {
      url: "https://www.openstreetmap.org/export/embed.html?bbox=-0.168%2C51.47%2C-0.05%2C51.54&layer=mapnik",
      title: "OpenStreetMap"
    },
    { url: "https://www.gutenberg.org/", title: "Project Gutenberg" },
    { url: "https://archive.org/", title: "Internet Archive" },
    { url: "https://www.rust-lang.org/", title: "Rust" },
    { url: "https://www.bing.com/", title: "Bing" },
    { url: "https://example.com/", title: "Example Domain" }
  ];

  var PALETTE = [
    ["#60a5fa", "#2563eb"],
    ["#a78bfa", "#6d28d9"],
    ["#34d399", "#059669"],
    ["#fbbf24", "#d97706"],
    ["#fb7185", "#be123c"],
    ["#22d3ee", "#0e7490"],
    ["#f472b6", "#be185d"],
    ["#94a3b8", "#475569"]
  ];

  N.registerApp({
    id: "firefox",
    name: "Firefox",
    icon: "firefox",
    colors: ["#ff9a3d", "#c2410c"],
    width: 1000,
    height: 640,
    minW: 620,
    minH: 420,
    order: 2,
    mount: function (win, args) {
      var store = loadStore();
      var tabs = [];
      var activeId = null;
      var closedTabs = [];
      var noticeTimer = null;
      var toastTimer = null;
      var addrDirty = false;

      var root = document.createElement("div");
      root.className = "app firefox-app";
      root.innerHTML =
        '<div class="ff-tabbar">' +
        '<div class="ff-tabs" data-tabs role="tablist" aria-label="Browser tabs"></div>' +
        '<button class="ff-newtab" data-newtab type="button" title="New tab (Ctrl+T)" aria-label="New tab">' +
        N.icon("plus", 16) +
        "</button>" +
        "</div>" +
        '<div class="ff-toolbar">' +
        '<div class="ff-nav">' +
        '<button class="ff-btn" data-back type="button" title="Back (Alt+Left)" aria-label="Back">' +
        N.icon("arrow-left", 17) +
        "</button>" +
        '<button class="ff-btn" data-forward type="button" title="Forward (Alt+Right)" aria-label="Forward">' +
        N.icon("arrow-right", 17) +
        "</button>" +
        '<button class="ff-btn" data-reload type="button" title="Reload (Ctrl+R)" aria-label="Reload">' +
        N.icon("refresh", 16) +
        "</button>" +
        '<button class="ff-btn" data-home type="button" title="Home" aria-label="Home">' +
        N.icon("home", 17) +
        "</button>" +
        "</div>" +
        '<form class="ff-address" data-addr-form role="search">' +
        '<span class="ff-siteic" data-siteic>' +
        N.icon("search", 13) +
        "</span>" +
        '<input class="ff-addr-input" data-addr type="text" placeholder="Search with Bing or enter an address" aria-label="Address and search bar" autocomplete="off" spellcheck="false" />' +
        '<button class="ff-addr-btn" data-star type="button" title="Bookmark this page (Ctrl+D)" aria-label="Bookmark this page">' +
        N.icon("star", 15) +
        "</button>" +
        "</form>" +
        '<button class="ff-btn" data-menu type="button" title="Firefox menu" aria-label="Firefox menu" aria-haspopup="menu" aria-expanded="false">' +
        N.icon("more-horizontal", 18) +
        "</button>" +
        '<div class="ff-progress" data-progress aria-hidden="true"><span></span></div>' +
        "</div>" +
        '<div class="ff-notice" data-notice hidden>' +
        '<span class="ff-notice-ic">' +
        N.icon("shield", 15) +
        "</span>" +
        '<span class="ff-notice-text">Some sites block embedding. If this page looks blank, <b>open it in a new tab</b>.</span>' +
        '<button class="btn btn-soft" data-notice-open type="button">Open in new tab</button>' +
        '<button class="ff-notice-x" data-notice-close type="button" aria-label="Dismiss">' +
        N.icon("x", 13) +
        "</button>" +
        "</div>" +
        '<div class="ff-content" data-content></div>' +
        '<div class="ff-menu" data-appmenu role="menu" aria-hidden="true" aria-label="Firefox menu">' +
        menuItem("newtab", "plus", "New tab", "Ctrl T") +
        menuItem("bookmark", "star", "Bookmark this page", "Ctrl D") +
        '<div class="ff-menu-sep"></div>' +
        menuItem("bookmarks", "bookmark", "Bookmarks", "") +
        menuItem("history", "history", "History", "") +
        '<div class="ff-menu-sep"></div>' +
        menuItem("external", "external", "Open in new tab", "") +
        menuItem("about", "info", "About Firefox", "") +
        "</div>" +
        '<div class="ff-toast" data-toast role="status" aria-live="polite"></div>';
      win.body.appendChild(root);

      var tabsEl = root.querySelector("[data-tabs]");
      var contentEl = root.querySelector("[data-content]");
      var addrForm = root.querySelector("[data-addr-form]");
      var addrInput = root.querySelector("[data-addr]");
      var siteIc = root.querySelector("[data-siteic]");
      var starBtn = root.querySelector("[data-star]");
      var backBtn = root.querySelector("[data-back]");
      var forwardBtn = root.querySelector("[data-forward]");
      var reloadBtn = root.querySelector("[data-reload]");
      var homeBtn = root.querySelector("[data-home]");
      var menuBtn = root.querySelector("[data-menu]");
      var menuEl = root.querySelector("[data-appmenu]");
      var progressEl = root.querySelector("[data-progress]");
      var noticeEl = root.querySelector("[data-notice]");
      var noticeOpen = root.querySelector("[data-notice-open]");
      var noticeClose = root.querySelector("[data-notice-close]");
      var toastEl = root.querySelector("[data-toast]");
      var newTabBtn = root.querySelector("[data-newtab]");

      /* ---------- storage ---------- */
      function loadStore() {
        var data = N.store.get(STORE_KEY, null);
        if (!data || typeof data !== "object" || Array.isArray(data)) data = {};
        if (!Array.isArray(data.bookmarks)) data.bookmarks = seedBookmarks.slice();
        if (!Array.isArray(data.history)) data.history = [];
        data.bookmarks = data.bookmarks
          .filter(function (b) {
            return b && typeof b.url === "string";
          })
          .map(function (b) {
            return { url: b.url, title: b.title || b.url, added: b.added || Date.now() };
          });
        data.history = data.history
          .filter(function (h) {
            return h && typeof h.url === "string";
          })
          .slice(0, MAX_HISTORY);
        return data;
      }

      function persist() {
        N.store.set(STORE_KEY, { bookmarks: store.bookmarks, history: store.history });
      }

      function canonical(url) {
        return String(url || "")
          .replace(/#.*$/, "")
          .replace(/\/+$/, "")
          .toLowerCase();
      }

      function findBookmarkIndex(url) {
        var c = canonical(url);
        for (var i = 0; i < store.bookmarks.length; i++) {
          if (canonical(store.bookmarks[i].url) === c) return i;
        }
        return -1;
      }

      function findBookmark(url) {
        var i = findBookmarkIndex(url);
        return i > -1 ? store.bookmarks[i] : null;
      }

      function addBookmark(url, title) {
        if (findBookmarkIndex(url) > -1) return false;
        store.bookmarks.unshift({
          url: url,
          title: String(title || titleFromUrl(url)).trim() || titleFromUrl(url),
          added: Date.now()
        });
        persist();
        return true;
      }

      function removeBookmark(url) {
        var i = findBookmarkIndex(url);
        if (i < 0) return false;
        store.bookmarks.splice(i, 1);
        persist();
        return true;
      }

      function recordHistory(entry) {
        if (!entry || entry.kind !== "web") return;
        var c = canonical(entry.url);
        store.history = store.history.filter(function (h) {
          return canonical(h.url) !== c;
        });
        store.history.unshift({ url: entry.url, title: entry.title, time: Date.now() });
        if (store.history.length > MAX_HISTORY) store.history.length = MAX_HISTORY;
        persist();
      }

      /* ---------- urls ---------- */
      function pageTitle(page) {
        if (page === "about") return "About Firefox";
        if (page === "bookmarks") return "Bookmarks";
        if (page === "history") return "History";
        return "New Tab";
      }

      function internal(page) {
        return { kind: "internal", page: page, url: "nimbus://" + page, title: pageTitle(page) };
      }

      function hostOf(url) {
        try {
          return new URL(url).hostname.replace(/^www\./, "");
        } catch (e) {
          return String(url || "");
        }
      }

      function titleFromUrl(url) {
        var saved = findBookmark(url);
        if (saved) return saved.title;
        try {
          var u = new URL(url);
          var host = u.hostname.replace(/^www\./, "");
          if (/(^|\.)bing\.com$/.test(host) && u.searchParams.get("q")) {
            return "Search: " + u.searchParams.get("q");
          }
          if (/(^|\.)wikipedia\.org$/.test(host)) {
            var parts = u.pathname.split("/").filter(Boolean);
            var seg = parts[parts.length - 1];
            if (seg && seg !== "wiki") {
              return decodeURIComponent(seg).replace(/_/g, " ") + " — Wikipedia";
            }
            return "Wikipedia";
          }
          if (host === "openstreetmap.org") return "OpenStreetMap";
          if (host === "archive.org") return "Internet Archive";
          if (host === "gutenberg.org") return "Project Gutenberg";
          if (host === "rust-lang.org") return "Rust";
          if (host === "example.com") return "Example Domain";
          return host || url;
        } catch (e) {
          return String(url || "");
        }
      }

      function web(url) {
        return { kind: "web", url: url, title: titleFromUrl(url) };
      }

      function resolveTarget(raw) {
        var value = String(raw == null ? "" : raw).trim();
        if (!value) return internal("start");

        if (/^nimbus:\/\//i.test(value)) {
          var page = value
            .replace(/^nimbus:\/\//i, "")
            .replace(/[?#].*$/, "")
            .replace(/\/+$/, "")
            .toLowerCase();
          if (!page || page === "newtab" || page === "home" || page === "start") return internal("start");
          if (page === "about" || page === "bookmarks" || page === "history") return internal(page);
          return { error: "That Nimbus page doesn't exist." };
        }

        if (/^about:/i.test(value)) {
          return { error: "about: pages aren't available in this browser." };
        }

        if (/^[a-z][a-z0-9+.-]*:/i.test(value)) {
          if (!/^https?:\/\//i.test(value)) {
            return { error: "Only http and https addresses are supported." };
          }
          try {
            var u = new URL(value);
            if (!u.hostname) throw new Error("missing host");
            return web(u.href);
          } catch (e) {
            return { error: "That address doesn't look right." };
          }
        }

        var maybeHost = value.split(/[/?#]/)[0];
        var looksHost =
          /^(localhost|\d{1,3}(\.\d{1,3}){3})(:\d+)?$/i.test(maybeHost) ||
          /^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}(:\d+)?$/i.test(maybeHost);
        if (looksHost && !/\s/.test(value)) {
          var scheme = /^localhost(:\d+)?$/i.test(maybeHost) ? "http://" : "https://";
          try {
            var local = new URL(scheme + value);
            return web(local.href);
          } catch (e) {
            return { error: "That address doesn't look right." };
          }
        }

        return web(SEARCH + encodeURIComponent(value));
      }

      /* ---------- tab model ---------- */
      function tabById(id) {
        for (var i = 0; i < tabs.length; i++) if (tabs[i].id === id) return tabs[i];
        return null;
      }

      function current() {
        return tabById(activeId);
      }

      function currentEntry(tab) {
        if (!tab || tab.pos < 0 || tab.pos >= tab.entries.length) return null;
        return tab.entries[tab.pos];
      }

      function makeTab() {
        return {
          id: N.uid("fftab"),
          entries: [],
          pos: -1,
          url: HOME,
          kind: "internal",
          page: "start",
          title: "New Tab",
          loading: false,
          view: null,
          frame: null,
          navToken: 0,
          loadTimer: null
        };
      }

      function createView(tab) {
        var view = document.createElement("div");
        view.className = "ff-view";
        view.hidden = true;
        view.dataset.view = tab.id;
        contentEl.appendChild(view);
        tab.view = view;
      }

      function clearView(tab) {
        if (tab.loadTimer) {
          clearTimeout(tab.loadTimer);
          tab.loadTimer = null;
        }
        tab.navToken = (tab.navToken || 0) + 1;
        tab.frame = null;
        if (tab.view) tab.view.innerHTML = "";
      }

      function tabIcon(tab) {
        if (tab.kind === "internal") {
          if (tab.page === "bookmarks") return "bookmark";
          if (tab.page === "history") return "history";
          if (tab.page === "about") return "firefox";
          return "sparkles";
        }
        return "globe";
      }

      function renderTabs() {
        tabsEl.innerHTML = tabs
          .map(function (tab) {
            var active = tab.id === activeId;
            return (
              '<div class="ff-tab' +
              (active ? " active" : "") +
              (tab.loading ? " loading" : "") +
              '" role="tab" aria-selected="' +
              (active ? "true" : "false") +
              '" tabindex="' +
              (active ? "0" : "-1") +
              '" data-tab="' +
              tab.id +
              '" title="' +
              N.escape(tab.title || "New Tab") +
              '">' +
              '<span class="ff-favicon">' +
              (tab.loading
                ? '<span class="ff-spinner" aria-hidden="true"></span>'
                : N.icon(tabIcon(tab), 14)) +
              "</span>" +
              '<span class="ff-tab-title">' +
              N.escape(tab.title || "New Tab") +
              "</span>" +
              '<button class="ff-tab-x" type="button" data-close="' +
              tab.id +
              '" aria-label="Close ' +
              N.escape(tab.title || "tab") +
              '">' +
              N.icon("x", 11) +
              "</button></div>"
            );
          })
          .join("");
      }

      function updateMenu() {
        var tab = current();
        var isWeb = !!tab && tab.kind === "web";
        var bmItem = menuEl.querySelector('[data-cmd="bookmark"]');
        var extItem = menuEl.querySelector('[data-cmd="external"]');
        var bmLabel = bmItem.querySelector(".ff-menu-label");
        var bmCount = menuEl.querySelector('[data-cmd="bookmarks"] .ff-menu-label');
        var histCount = menuEl.querySelector('[data-cmd="history"] .ff-menu-label');
        var saved = isWeb && findBookmarkIndex(tab.url) > -1;
        bmItem.disabled = !isWeb;
        extItem.disabled = !isWeb;
        bmLabel.textContent = saved ? "Remove bookmark" : "Bookmark this page";
        bmCount.textContent = "Bookmarks" + (store.bookmarks.length ? " (" + store.bookmarks.length + ")" : "");
        histCount.textContent = "History" + (store.history.length ? " (" + store.history.length + ")" : "");
      }

      function updateToolbar() {
        var tab = current();
        if (!tab) return;
        backBtn.disabled = tab.pos <= 0;
        forwardBtn.disabled = tab.pos < 0 || tab.pos >= tab.entries.length - 1;
        var isWeb = tab.kind === "web";
        var saved = isWeb && findBookmarkIndex(tab.url) > -1;
        starBtn.disabled = !isWeb;
        starBtn.classList.toggle("on", saved);
        starBtn.setAttribute("aria-label", saved ? "Remove bookmark" : "Bookmark this page");
        starBtn.title = saved ? "Remove bookmark (Ctrl+D)" : "Bookmark this page (Ctrl+D)";

        if (!addrDirty) {
          if (tab.kind === "internal") {
            addrInput.value = tab.page === "start" ? "" : "nimbus://" + tab.page;
            addrInput.title = "nimbus://" + tab.page;
          } else {
            addrInput.value = tab.url.replace(/^https?:\/\//i, "").replace(/\/$/, "");
            addrInput.title = tab.url;
          }
        }

        var ico = "search";
        if (tab.kind === "web") ico = /^https:\/\//i.test(tab.url) ? "lock" : "globe";
        else if (tab.page === "bookmarks") ico = "bookmark";
        else if (tab.page === "history") ico = "history";
        else if (tab.page === "about") ico = "firefox";
        siteIc.innerHTML = N.icon(ico, 13);

        progressEl.classList.toggle("active", !!tab.loading);
        reloadBtn.title = tab.loading ? "Page is loading" : "Reload (Ctrl+R)";
        win.setTitle("Firefox" + (tab.kind === "internal" && tab.page === "start" ? "" : " — " + tab.title));
        updateMenu();
      }

      function focusTab(tab, force) {
        if (!tab || (!force && tab.id === activeId)) return;
        activeId = tab.id;
        tabs.forEach(function (t) {
          if (t.view) t.view.hidden = t.id !== activeId;
        });
        hideNotice();
        updateToolbar();
        renderTabs();
      }

      function go(tab, raw, opts) {
        opts = opts || {};
        if (!tab) return false;
        var target = resolveTarget(raw);
        if (!target) return false;
        if (target.error) {
          flash(target.error, "alert");
          N.sound.error();
          updateToolbar();
          return false;
        }
        if (opts.replace && tab.pos >= 0 && tab.pos < tab.entries.length) {
          tab.entries[tab.pos] = target;
        } else {
          tab.entries = tab.entries.slice(0, tab.pos + 1);
          tab.entries.push(target);
          tab.pos = tab.entries.length - 1;
        }
        addrDirty = false;
        showEntry(tab, target, opts);
        if (target.kind === "web" && !opts.fromHistory) recordHistory(target);
        return true;
      }

      function showEntry(tab, entry, opts) {
        opts = opts || {};
        if (!tab || !entry) return;
        tab.url = entry.url;
        tab.kind = entry.kind;
        tab.page = entry.page || "";
        tab.title = entry.title;
        tab.loading = false;
        if (!tab.view) createView(tab);
        clearView(tab);

        if (entry.kind === "web") {
          renderWeb(tab, entry);
          if (tab === current() && !opts.silentNotice) showNotice();
        } else {
          renderInternal(tab, entry);
          hideNotice();
        }

        if (tab === current()) updateToolbar();
        renderTabs();
        updateMenu();
      }

      function step(delta) {
        var tab = current();
        if (!tab) return;
        var next = tab.pos + delta;
        if (next < 0 || next >= tab.entries.length) return;
        tab.pos = next;
        addrDirty = false;
        showEntry(tab, tab.entries[next], { silentNotice: true });
        updateToolbar();
      }

      function reloadTab() {
        var tab = current();
        var entry = currentEntry(tab);
        if (!entry) return;
        addrDirty = false;
        showEntry(tab, entry, { silentNotice: true });
      }

      function switchTab(dir) {
        if (tabs.length < 2) return;
        var i = tabs.indexOf(current());
        if (i < 0) return;
        focusTab(tabs[(i + dir + tabs.length) % tabs.length]);
      }

      function newTab(url, opts) {
        opts = opts || {};
        var tab = makeTab();
        tabs.push(tab);
        createView(tab);
        if (!go(tab, url || HOME, { silentNotice: true })) {
          go(tab, HOME, { silentNotice: true });
        }
        focusTab(tab, true);
        if (tab.kind === "web") showNotice();
        if (opts.focusAddress !== false) {
          setTimeout(function () {
            if (win.isFocused()) focusAddress();
          }, 60);
        }
        updateMenu();
        return tab;
      }

      function closeTab(tab) {
        if (!tab) return;
        var idx = tabs.indexOf(tab);
        if (idx < 0) return;
        if (tab.entries.length) {
          closedTabs.unshift({ entries: tab.entries.slice(), pos: tab.pos });
          if (closedTabs.length > 12) closedTabs.pop();
        }
        if (tabs.length === 1) {
          tab.entries = [];
          tab.pos = -1;
          go(tab, HOME, { silentNotice: true });
          focusTab(tab, true);
          renderTabs();
          N.sound.close();
          return;
        }
        clearView(tab);
        if (tab.view) tab.view.remove();
        tabs.splice(idx, 1);
        if (activeId === tab.id) {
          activeId = null;
          focusTab(tabs[Math.min(idx, tabs.length - 1)], true);
        }
        renderTabs();
        updateMenu();
        N.sound.close();
      }

      function reopenClosed() {
        if (!closedTabs.length) {
          flash("No recently closed tabs", "info");
          return;
        }
        var data = closedTabs.shift();
        if (!data.entries.length) {
          newTab(HOME);
          return;
        }
        var tab = makeTab();
        tab.entries = data.entries.slice();
        tab.pos = Math.min(data.pos, tab.entries.length - 1);
        tabs.push(tab);
        createView(tab);
        showEntry(tab, tab.entries[tab.pos], { silentNotice: true });
        focusTab(tab, true);
        if (tab.kind === "web") showNotice();
        flash("Reopened tab", "history");
        updateMenu();
      }

      /* ---------- web view ---------- */
      function renderWeb(tab, entry) {
        tab.loading = true;
        var frame = document.createElement("iframe");
        frame.className = "ff-frame";
        frame.title = entry.title || "Web page";
        frame.setAttribute("referrerpolicy", "no-referrer");
        frame.setAttribute(
          "allow",
          "fullscreen; autoplay; encrypted-media; picture-in-picture; clipboard-write"
        );
        frame.src = entry.url;
        tab.view.appendChild(frame);
        tab.frame = frame;

        var token = tab.navToken;
        var settled = false;

        function settle() {
          if (settled || token !== tab.navToken) return;
          settled = true;
          if (tab.loadTimer) {
            clearTimeout(tab.loadTimer);
            tab.loadTimer = null;
          }
          tab.loading = false;
          try {
            var doc = frame.contentDocument;
            if (doc && doc.title && doc.title.trim()) retitle(tab, doc.title.trim());
          } catch (e) {}
          renderTabs();
          if (tab === current()) updateToolbar();
        }

        frame.addEventListener("load", settle);
        frame.addEventListener("error", settle);
        tab.loadTimer = setTimeout(function () {
          if (token !== tab.navToken) return;
          tab.loading = false;
          renderTabs();
          if (tab === current()) updateToolbar();
        }, 20000);

        renderTabs();
        if (tab === current()) updateToolbar();
      }

      function retitle(tab, title) {
        title = String(title || "").trim();
        if (!title) return;
        tab.title = title;
        var entry = currentEntry(tab);
        if (entry && entry.url === tab.url) entry.title = title;
        for (var i = 0; i < store.history.length; i++) {
          if (canonical(store.history[i].url) === canonical(tab.url)) {
            store.history[i].title = title;
            persist();
            break;
          }
        }
        renderTabs();
        if (tab === current()) updateToolbar();
      }

      /* ---------- internal pages ---------- */
      function colorFor(seed) {
        var h = 0;
        var str = String(seed || "");
        for (var i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 9973;
        return PALETTE[h % PALETTE.length];
      }

      function initialFor(title) {
        var m = String(title || "").match(/[a-z0-9]/i);
        return m ? m[0].toUpperCase() : "?";
      }

      function timeAgo(ts) {
        var diff = Date.now() - (ts || Date.now());
        if (diff < 60000) return "just now";
        if (diff < 3600000) return Math.floor(diff / 60000) + "m ago";
        if (diff < 86400000) return Math.floor(diff / 3600000) + "h ago";
        return new Date(ts).toLocaleDateString(undefined, { month: "short", day: "numeric" });
      }

      function quickCard(bm) {
        var col = colorFor(bm.title + bm.url);
        return (
          '<button class="ff-quick" type="button" data-url="' +
          N.escape(bm.url) +
          '" title="' +
          N.escape(bm.url) +
          '"><span class="ff-quick-tile" style="--q1:' +
          col[0] +
          ";--q2:" +
          col[1] +
          '">' +
          N.escape(initialFor(bm.title)) +
          '</span><span class="ff-quick-name">' +
          N.escape(bm.title) +
          "</span></button>"
        );
      }

      function recentRow(h) {
        var host = hostOf(h.url);
        return (
          '<button class="ff-recent" type="button" data-url="' +
          N.escape(h.url) +
          '" title="' +
          N.escape(h.url) +
          '"><span class="ff-recent-ic">' +
          N.icon("globe", 14) +
          '</span><span class="ff-recent-title">' +
          N.escape(h.title || host) +
          '</span><span class="ff-recent-host">' +
          N.escape(host) +
          '</span><span class="ff-recent-time">' +
          N.escape(timeAgo(h.time)) +
          "</span></button>"
        );
      }

      function historyRow(h) {
        var host = hostOf(h.url);
        return (
          '<div class="ff-row"><button class="ff-row-open" type="button" data-url="' +
          N.escape(h.url) +
          '" title="' +
          N.escape(h.url) +
          '"><span class="ff-hist-time">' +
          N.escape(timeAgo(h.time)) +
          '</span><span class="ff-row-text"><b>' +
          N.escape(h.title || host) +
          "</b><em>" +
          N.escape(host) +
          "</em></span></button></div>"
        );
      }

      function historyGroups() {
        var today = new Date().toDateString();
        var yesterday = new Date(Date.now() - 86400000).toDateString();
        var groups = [
          { label: "Today", items: [] },
          { label: "Yesterday", items: [] },
          { label: "Earlier", items: [] }
        ];
        store.history.forEach(function (h) {
          var day = new Date(h.time || Date.now()).toDateString();
          if (day === today) groups[0].items.push(h);
          else if (day === yesterday) groups[1].items.push(h);
          else groups[2].items.push(h);
        });
        return groups;
      }

      function bindLinks(page, tab) {
        page.querySelectorAll("[data-url]").forEach(function (el) {
          el.addEventListener("click", function () {
            go(tab, el.dataset.url);
          });
        });
      }

      function renderInternal(tab, entry) {
        var page = document.createElement("div");
        page.className = "ff-page ff-page-" + entry.page;
        tab.view.appendChild(page);
        if (entry.page === "about") buildAbout(page, tab);
        else if (entry.page === "bookmarks") buildBookmarks(page, tab);
        else if (entry.page === "history") buildHistory(page, tab);
        else buildStart(page, tab);
      }

      function buildStart(page, tab) {
        var recent = store.history.slice(0, 5);
        var cards = store.bookmarks.slice(0, 8).map(quickCard).join("");
        page.innerHTML =
          '<div class="ff-start-hero">' +
          '<div class="ff-hero-glow" aria-hidden="true"></div>' +
          '<span class="ff-flame">' +
          N.icon("firefox", 34) +
          "</span>" +
          "<h1>Firefox</h1>" +
          "<p>Search the open web or type an address. Bookmarks and history stay on this device, inside Nimbus.</p>" +
          '<form class="ff-hero-search" data-start-form role="search">' +
          '<span class="ff-hero-search-ic">' +
          N.icon("search", 18) +
          "</span>" +
          '<input class="ff-hero-input" data-start-input type="text" placeholder="Search with Bing or enter an address" aria-label="Search or enter address" autocomplete="off" spellcheck="false" />' +
          '<button class="ff-go" type="submit" aria-label="Go">' +
          N.icon("arrow-right", 18) +
          "</button></form>" +
          '<div class="ff-hero-note">' +
          N.icon("shield", 13) +
          "<span>Some sites refuse to be embedded. If a page looks blank, open it in a new tab from the notice bar or the menu.</span></div>" +
          "</div>" +
          '<div class="ff-start-body">' +
          '<section class="ff-section"><div class="ff-section-head"><h2>Quick links</h2>' +
          '<button class="link-btn" type="button" data-manage>Manage bookmarks</button></div>' +
          (cards
            ? '<div class="ff-quick-grid">' + cards + "</div>"
            : '<div class="ff-empty-inline">' +
              N.icon("bookmark", 18) +
              "<span>No bookmarks yet. Add one with the star in the address bar.</span></div>") +
          "</section>" +
          (recent.length
            ? '<section class="ff-section"><div class="ff-section-head"><h2>Recent history</h2>' +
              '<button class="link-btn" type="button" data-history>See all</button></div>' +
              '<div class="ff-recent-list">' +
              recent.map(recentRow).join("") +
              "</div></section>"
            : "") +
          "</div>";

        var form = page.querySelector("[data-start-form]");
        var input = page.querySelector("[data-start-input]");
        form.addEventListener("submit", function (e) {
          e.preventDefault();
          var value = input.value.trim();
          if (!value) {
            input.focus();
            return;
          }
          go(tab, value);
        });
        page.querySelector("[data-manage]").addEventListener("click", function () {
          go(tab, "nimbus://bookmarks");
        });
        var seeAll = page.querySelector("[data-history]");
        if (seeAll) {
          seeAll.addEventListener("click", function () {
            go(tab, "nimbus://history");
          });
        }
        bindLinks(page, tab);
      }

      function buildBookmarks(page, tab) {
        var rows = store.bookmarks
          .map(function (bm) {
            var col = colorFor(bm.title + bm.url);
            return (
              '<div class="ff-row"><button class="ff-row-open" type="button" data-url="' +
              N.escape(bm.url) +
              '" title="' +
              N.escape(bm.url) +
              '"><span class="ff-bm-dot" style="--q1:' +
              col[0] +
              ";--q2:" +
              col[1] +
              '">' +
              N.escape(initialFor(bm.title)) +
              '</span><span class="ff-row-text"><b>' +
              N.escape(bm.title) +
              "</b><em>" +
              N.escape(bm.url) +
              '</em></span></button><button class="ff-row-x" type="button" data-remove="' +
              N.escape(bm.url) +
              '" title="Remove bookmark" aria-label="Remove ' +
              N.escape(bm.title) +
              '">' +
              N.icon("x", 13) +
              "</button></div>"
            );
          })
          .join("");

        page.innerHTML =
          '<div class="ff-page-inner">' +
          '<div class="ff-page-head"><div><h1>Bookmarks</h1><p>' +
          (store.bookmarks.length
            ? store.bookmarks.length + " saved page" + (store.bookmarks.length === 1 ? "." : "s.")
            : "Nothing saved yet.") +
          '</p></div><div class="ff-page-actions"><button class="btn btn-soft" type="button" data-open-start>' +
          N.icon("home", 15) +
          " Start page</button></div></div>" +
          '<form class="ff-addbm" data-addbm>' +
          '<input data-bm-url type="text" placeholder="https://example.com" aria-label="Bookmark URL" autocomplete="off" spellcheck="false" />' +
          '<input data-bm-title type="text" placeholder="Title (optional)" aria-label="Bookmark title" autocomplete="off" spellcheck="false" />' +
          '<button class="btn btn-primary" type="submit">' +
          N.icon("plus", 15) +
          " Add</button></form>" +
          (rows
            ? '<div class="ff-rows">' + rows + "</div>"
            : '<div class="ff-empty-state">' +
              N.icon("bookmark", 32) +
              "<h3>No bookmarks yet</h3><p>Add a page above, or tap the star in the address bar while browsing.</p></div>") +
          "</div>";

        page.querySelector("[data-open-start]").addEventListener("click", function () {
          go(tab, HOME);
        });
        page.querySelector("[data-addbm]").addEventListener("submit", function (e) {
          e.preventDefault();
          var urlEl = page.querySelector("[data-bm-url]");
          var titleEl = page.querySelector("[data-bm-title]");
          var target = resolveTarget(urlEl.value);
          if (target.error) {
            flash(target.error, "alert");
            return;
          }
          if (target.kind !== "web") {
            flash("Enter a web address to bookmark", "alert");
            return;
          }
          if (!addBookmark(target.url, titleEl.value.trim() || target.title)) {
            flash("That page is already bookmarked", "info");
            return;
          }
          flash("Bookmark added", "star");
          showEntry(tab, currentEntry(tab), { silentNotice: true });
        });
        page.querySelectorAll("[data-remove]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            if (!removeBookmark(btn.dataset.remove)) return;
            flash("Bookmark removed", "star");
            showEntry(tab, currentEntry(tab), { silentNotice: true });
          });
        });
        bindLinks(page, tab);
      }

      function buildHistory(page, tab) {
        var groups = historyGroups();
        var body = "";
        groups.forEach(function (g) {
          if (!g.items.length) return;
          body +=
            '<div class="ff-hist-group"><div class="ff-hist-label">' +
            g.label +
            '</div><div class="ff-rows">' +
            g.items.map(historyRow).join("") +
            "</div></div>";
        });

        page.innerHTML =
          '<div class="ff-page-inner">' +
          '<div class="ff-page-head"><div><h1>History</h1><p>' +
          (store.history.length
            ? store.history.length + " visited page" + (store.history.length === 1 ? "." : "s.")
            : "Nothing here yet.") +
          '</p></div><div class="ff-page-actions"><button class="btn btn-soft" type="button" data-open-start>' +
          N.icon("home", 15) +
          " Start page</button>" +
          (store.history.length
            ? '<button class="btn btn-danger" type="button" data-clear>' +
              N.icon("trash", 15) +
              " Clear</button>"
            : "") +
          "</div></div>" +
          (body ||
            '<div class="ff-empty-state">' +
              N.icon("history", 32) +
              "<h3>No history yet</h3><p>Pages you visit will show up here. It all stays on this machine.</p></div>") +
          "</div>";

        page.querySelector("[data-open-start]").addEventListener("click", function () {
          go(tab, HOME);
        });
        var clear = page.querySelector("[data-clear]");
        if (clear) {
          clear.addEventListener("click", function () {
            N.dialog
              .confirm("Clear browsing history?", "This removes all visited pages. Bookmarks are kept.", {
                okText: "Clear history",
                danger: true,
                icon: "history"
              })
              .then(function (ok) {
                if (!ok || tabs.indexOf(tab) < 0) return;
                store.history = [];
                persist();
                flash("History cleared", "history");
                showEntry(tab, currentEntry(tab), { silentNotice: true });
              });
          });
        }
        bindLinks(page, tab);
      }

      function buildAbout(page, tab) {
        var shortcuts = [
          ["New tab", "Ctrl", "T"],
          ["Focus address bar", "Ctrl", "L"],
          ["Reload page", "Ctrl", "R"],
          ["Bookmark page", "Ctrl", "D"],
          ["Next tab", "Ctrl", "Tab"],
          ["Reopen closed tab", "Ctrl", "Shift", "T"],
          ["Back / forward", "Alt", "← / →"]
        ];
        var keyRows = shortcuts
          .map(function (row) {
            var keys = row
              .slice(1)
              .map(function (k) {
                return "<kbd>" + N.escape(k) + "</kbd>";
              })
              .join(" ");
            return '<div class="ff-keyrow"><span>' + N.escape(row[0]) + "</span><span>" + keys + "</span></div>";
          })
          .join("");

        page.innerHTML =
          '<div class="ff-about-hero">' +
          '<span class="ff-about-flame">' +
          N.icon("firefox", 44) +
          "</span><h1>Firefox</h1>" +
          '<div class="ff-about-version">Nimbus Web Edition <span>1.0</span></div>' +
          "<p>A real browser window for Nimbus OS, built with plain HTML, CSS and JavaScript.</p></div>" +
          '<div class="ff-about-copy">' +
          '<div class="ff-about-grid">' +
          '<div class="ff-about-card"><span>Viewer</span><b>Browser iframe</b></div>' +
          '<div class="ff-about-card"><span>Search</span><b>Bing</b></div>' +
          '<div class="ff-about-card"><span>Storage</span><b>localStorage</b></div>' +
          '<div class="ff-about-card"><span>Bookmarks</span><b>' +
          store.bookmarks.length +
          "</b></div></div>" +
          "<h3>About embedding</h3>" +
          "<p>Pages open inside a standard iframe. Some sites send <code>X-Frame-Options</code> or <code>frame-ancestors</code> and refuse to render inside another page. Nimbus cannot bypass that. When a page looks blank, use <b>Open in new tab</b> in the notice bar or the Firefox menu to load it in your regular browser.</p>" +
          "<h3>Keyboard shortcuts</h3>" +
          '<div class="ff-keyrows">' +
          keyRows +
          "</div>" +
          '<div class="ff-about-actions"><button class="btn btn-primary" type="button" data-open-start>Start page</button>' +
          '<button class="btn btn-soft" type="button" data-try-wiki>' +
          N.icon("globe", 15) +
          " Try Wikipedia</button></div>" +
          '<div class="ff-about-foot">' + N.icon("cloud", 14) + " No accounts, no tracking — bookmarks and history stay here.</div>" +
          "</div>";

        page.querySelector("[data-open-start]").addEventListener("click", function () {
          go(tab, HOME);
        });
        page.querySelector("[data-try-wiki]").addEventListener("click", function () {
          go(tab, "https://www.wikipedia.org/");
        });
      }

      /* ---------- chrome actions ---------- */
      function showNotice() {
        if (noticeTimer) clearTimeout(noticeTimer);
        noticeEl.hidden = false;
        noticeEl.classList.add("in");
        noticeTimer = setTimeout(hideNotice, 14000);
      }

      function hideNotice() {
        if (noticeTimer) {
          clearTimeout(noticeTimer);
          noticeTimer = null;
        }
        noticeEl.classList.remove("in");
        noticeEl.hidden = true;
      }

      function flash(message, icon) {
        toastEl.innerHTML = N.icon(icon || "info", 15) + "<span>" + N.escape(message) + "</span>";
        toastEl.classList.add("show");
        if (toastTimer) clearTimeout(toastTimer);
        toastTimer = setTimeout(function () {
          toastEl.classList.remove("show");
        }, 2400);
      }

      function focusAddress() {
        try {
          addrInput.focus();
          addrInput.select();
        } catch (e) {}
      }

      function openExternal() {
        var tab = current();
        if (!tab || tab.kind !== "web") {
          flash("Open a web page first", "info");
          return;
        }
        var link = document.createElement("a");
        link.href = tab.url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.style.display = "none";
        document.body.appendChild(link);
        link.click();
        link.remove();
        flash("Opened in a new tab", "external");
        hideNotice();
      }

      function toggleBookmark() {
        var tab = current();
        if (!tab || tab.kind !== "web") {
          flash("Bookmarks are for web pages", "info");
          return;
        }
        var idx = findBookmarkIndex(tab.url);
        if (idx > -1) {
          var removed = store.bookmarks.splice(idx, 1)[0];
          persist();
          flash("Removed “" + (removed.title || tab.title) + "”", "star");
        } else {
          store.bookmarks.unshift({
            url: tab.url,
            title: tab.title || titleFromUrl(tab.url),
            added: Date.now()
          });
          persist();
          flash("Bookmark added", "star");
        }
        N.sound.toggle();
        updateToolbar();
        renderTabs();
      }

      function toggleMenu() {
        if (menuEl.classList.contains("open")) {
          closeMenu();
          return;
        }
        updateMenu();
        var r = menuBtn.getBoundingClientRect();
        var rr = root.getBoundingClientRect();
        menuEl.style.top = Math.round(r.bottom - rr.top + 6) + "px";
        menuEl.style.right = Math.max(8, Math.round(rr.right - r.right)) + "px";
        menuEl.classList.add("open");
        menuEl.setAttribute("aria-hidden", "false");
        menuBtn.setAttribute("aria-expanded", "true");
        N.sound.click();
      }

      function closeMenu() {
        if (!menuEl.classList.contains("open")) return;
        menuEl.classList.remove("open");
        menuEl.setAttribute("aria-hidden", "true");
        menuBtn.setAttribute("aria-expanded", "false");
      }

      /* ---------- events ---------- */
      newTabBtn.addEventListener("click", function () {
        N.sound.click();
        newTab(HOME, { focusAddress: true });
      });
      backBtn.addEventListener("click", function () {
        step(-1);
      });
      forwardBtn.addEventListener("click", function () {
        step(1);
      });
      reloadBtn.addEventListener("click", reloadTab);
      homeBtn.addEventListener("click", function () {
        go(current(), HOME);
      });
      starBtn.addEventListener("click", toggleBookmark);
      menuBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        toggleMenu();
      });

      addrForm.addEventListener("submit", function (e) {
        e.preventDefault();
        var value = addrInput.value.trim();
        if (!value) {
          addrInput.focus();
          return;
        }
        addrDirty = false;
        go(current(), value);
        addrInput.blur();
      });
      addrInput.addEventListener("input", function () {
        addrDirty = true;
      });
      addrInput.addEventListener("focus", function () {
        if (!addrDirty) addrInput.select();
      });
      addrInput.addEventListener("blur", function () {
        addrDirty = false;
        updateToolbar();
      });
      addrInput.addEventListener("keydown", function (e) {
        if (e.key === "Escape") {
          addrDirty = false;
          addrInput.blur();
          updateToolbar();
        }
      });

      tabsEl.addEventListener("pointerdown", function (e) {
        if (e.button !== 0) return;
        var close = e.target.closest("[data-close]");
        if (close) {
          e.preventDefault();
          e.stopPropagation();
          closeTab(tabById(close.dataset.close));
          return;
        }
        var tabEl = e.target.closest("[data-tab]");
        if (tabEl) focusTab(tabById(tabEl.dataset.tab));
      });
      tabsEl.addEventListener("auxclick", function (e) {
        if (e.button !== 1) return;
        var tabEl = e.target.closest("[data-tab]");
        if (tabEl) {
          e.preventDefault();
          closeTab(tabById(tabEl.dataset.tab));
        }
      });
      tabsEl.addEventListener("keydown", function (e) {
        var tabEl = e.target.closest("[data-tab]");
        if (!tabEl || e.target.closest("[data-close]")) return;
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          focusTab(tabById(tabEl.dataset.tab));
        } else if (e.key === "Delete") {
          e.preventDefault();
          closeTab(tabById(tabEl.dataset.tab));
        }
      });

      menuEl.addEventListener("click", function (e) {
        var btn = e.target.closest("[data-cmd]");
        if (!btn || btn.disabled) return;
        var cmd = btn.dataset.cmd;
        closeMenu();
        N.sound.click();
        if (cmd === "newtab") newTab(HOME, { focusAddress: true });
        else if (cmd === "bookmark") toggleBookmark();
        else if (cmd === "bookmarks") go(current(), "nimbus://bookmarks");
        else if (cmd === "history") go(current(), "nimbus://history");
        else if (cmd === "external") openExternal();
        else if (cmd === "about") go(current(), "nimbus://about");
      });
      noticeOpen.addEventListener("click", openExternal);
      noticeClose.addEventListener("click", hideNotice);

      function onDocPointer(e) {
        if (menuEl.classList.contains("open") && !menuEl.contains(e.target) && !menuBtn.contains(e.target)) {
          closeMenu();
        }
      }
      document.addEventListener("pointerdown", onDocPointer);

      function onKey(e) {
        if (!win.isFocused()) return;
        var mod = e.ctrlKey || e.metaKey;
        var key = (e.key || "").toLowerCase();
        if (e.key === "Escape") {
          closeMenu();
          hideNotice();
          return;
        }
        if (e.altKey && e.key === "ArrowLeft") {
          e.preventDefault();
          step(-1);
          return;
        }
        if (e.altKey && e.key === "ArrowRight") {
          e.preventDefault();
          step(1);
          return;
        }
        if (mod && e.shiftKey && key === "t") {
          e.preventDefault();
          reopenClosed();
          return;
        }
        if (mod && !e.shiftKey && key === "t") {
          e.preventDefault();
          newTab(HOME, { focusAddress: true });
          return;
        }
        if (mod && !e.shiftKey && key === "l") {
          e.preventDefault();
          focusAddress();
          return;
        }
        if (mod && !e.shiftKey && key === "r") {
          e.preventDefault();
          reloadTab();
          return;
        }
        if (mod && !e.shiftKey && key === "d") {
          e.preventDefault();
          toggleBookmark();
          return;
        }
        if (e.key === "F5") {
          e.preventDefault();
          reloadTab();
          return;
        }
        if (mod && e.key === "Tab") {
          e.preventDefault();
          switchTab(e.shiftKey ? -1 : 1);
        }
      }
      document.addEventListener("keydown", onKey);

      function menuItem(cmd, icon, label, shortcut) {
        return (
          '<button class="ff-menu-item" type="button" role="menuitem" data-cmd="' +
          cmd +
          '"><span class="ff-menu-ic">' +
          N.icon(icon, 15) +
          '</span><span class="ff-menu-label">' +
          N.escape(label) +
          "</span>" +
          (shortcut ? "<kbd>" + N.escape(shortcut) + "</kbd>" : "") +
          "</button>"
        );
      }

      win.firefoxOpen = function (url, opts) {
        opts = opts || {};
        if (opts.newTab) newTab(url || HOME, { focusAddress: false });
        else go(current(), url || HOME);
      };
      win.firefoxNewTab = function () {
        return newTab(HOME, { focusAddress: true });
      };

      win.onClose(function () {
        if (noticeTimer) clearTimeout(noticeTimer);
        if (toastTimer) clearTimeout(toastTimer);
        document.removeEventListener("pointerdown", onDocPointer);
        document.removeEventListener("keydown", onKey);
        tabs.forEach(function (tab) {
          clearView(tab);
          if (tab.view) tab.view.remove();
        });
        tabs = [];
        hideNotice();
      });

      newTab(args && args.url ? String(args.url) : HOME, {
        focusAddress: !args || !args.url
      });
    },
    onReopen: function (win, args) {
      if (!win.firefoxOpen) return;
      if (args && (args.url || args.newTab)) {
        win.firefoxOpen(args.url, { newTab: !!args.newTab });
      }
    }
  });
})(window.Nimbus = window.Nimbus || {});
