/* Nimbus OS — Photos */
(function (N) {
  "use strict";

  function readFile(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onerror = function () {
        reject(new Error("Could not read file"));
      };
      reader.onload = function () {
        resolve(reader.result);
      };
      reader.readAsDataURL(file);
    });
  }

  function downscale(dataUrl, max) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onerror = function () {
        reject(new Error("Unsupported image"));
      };
      img.onload = function () {
        var scale = Math.min(1, max / Math.max(img.width, img.height));
        var w = Math.max(1, Math.round(img.width * scale));
        var h = Math.max(1, Math.round(img.height * scale));
        var canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        var ctx = canvas.getContext("2d");
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve({ url: canvas.toDataURL("image/jpeg", 0.86), width: w, height: h });
      };
      img.src = dataUrl;
    });
  }

  N.registerApp({
    id: "photos",
    name: "Photos",
    icon: "photos",
    colors: ["#38bdf8", "#4f46e5"],
    width: 900,
    height: 600,
    minW: 600,
    minH: 400,
    order: 6,
    mount: function (win, args) {
      var images = [];
      var lightboxIndex = -1;

      var root = document.createElement("div");
      root.className = "app photos-app";
      root.innerHTML =
        '<div class="photos-head"><div><h2 class="photos-title">Photos</h2><p class="photos-sub" data-sub>No photos yet</p></div>' +
        '<div class="photos-actions">' +
        '<button class="tool-btn" data-import>' + N.icon("upload", 15) + "<span>Import</span></button>" +
        '<input type="file" accept="image/*" data-file hidden />' +
        "</div></div>" +
        '<div class="photos-scroll" data-grid-wrap><div class="photos-grid" data-grid></div><div class="photos-empty" data-empty><span class="empty-icon">' + N.icon("photos", 42) + "</span><h3>No photos yet</h3><p>Import an image, or paint something in Paint and save it to Pictures.</p><button class=\"btn btn-soft\" data-empty-import>" + N.icon("upload", 15) + " Import a photo</button></div></div>" +
        '<div class="photo-lightbox" data-lightbox aria-hidden="true">' +
        '<div class="lightbox-bar"><div><div class="lightbox-name" data-lb-name></div><div class="lightbox-meta" data-lb-meta></div></div>' +
        '<div class="lightbox-actions"><button class="icon-btn" data-lb-delete title="Delete">' + N.icon("trash", 16) + "</button>" +
        '<button class="icon-btn" data-lb-close title="Close">' + N.icon("x", 17) + "</button></div></div>" +
        '<button class="lightbox-arrow prev" data-prev aria-label="Previous">' + N.icon("chevron-right", 22) + "</button>" +
        '<div class="lightbox-stage"><img data-lb-img alt="" /></div>' +
        '<button class="lightbox-arrow next" data-next aria-label="Next">' + N.icon("chevron-right", 22) + "</button>" +
        '<div class="lightbox-foot"><span data-lb-count></span><span>Esc to close · ← → to browse</span></div>' +
        "</div>";
      win.body.appendChild(root);

      var grid = root.querySelector("[data-grid]");
      var gridWrap = root.querySelector("[data-grid-wrap]");
      var sub = root.querySelector("[data-sub]");
      var empty = root.querySelector("[data-empty]");
      var fileInput = root.querySelector("[data-file]");
      var lb = root.querySelector("[data-lightbox]");
      var lbImg = root.querySelector("[data-lb-img]");
      var lbName = root.querySelector("[data-lb-name]");
      var lbMeta = root.querySelector("[data-lb-meta]");
      var lbCount = root.querySelector("[data-lb-count]");

      function loadImages() {
        images = N.fs
          .list("/Pictures")
          .filter(function (it) {
            return it.type === "file" && it.kind === "image";
          });
      }

      function render() {
        loadImages();
        sub.textContent =
          images.length + (images.length === 1 ? " image" : " images") + " in Pictures";
        empty.classList.toggle("shown", images.length === 0);
        grid.style.display = images.length ? "" : "none";
        var html = "";
        images.forEach(function (it, i) {
          html +=
            '<button class="photo-card" data-index="' +
            i +
            '" aria-label="' +
            N.escape(it.name) +
            '"><img src="' +
            N.fs.urlFor(it.node) +
            '" alt="' +
            N.escape(it.name) +
            '" loading="lazy" /><span class="photo-caption">' +
            N.escape(it.name.replace(/\.[^.]+$/, "")) +
            "</span></button>";
        });
        grid.innerHTML = html;
        if (lightboxIndex > -1) {
          if (!images.length) closeLightbox();
          else if (lightboxIndex >= images.length) openLightbox(images.length - 1);
          else showImage(lightboxIndex);
        }
      }

      function showImage(i) {
        if (!images.length) return;
        lightboxIndex = (i + images.length) % images.length;
        var it = images[lightboxIndex];
        lbImg.src = N.fs.urlFor(it.node);
        lbImg.alt = it.name;
        lbName.textContent = it.name.replace(/\.[^.]+$/, "");
        var size = it.node.content ? N.formatBytes(it.node.content.length) : "";
        lbMeta.textContent = it.name.split(".").pop().toUpperCase() + (size ? " · " + size : "");
        lbCount.textContent = lightboxIndex + 1 + " of " + images.length;
      }

      function openLightbox(i) {
        if (!images.length) return;
        lb.classList.add("open");
        lb.setAttribute("aria-hidden", "false");
        showImage(i);
        N.sound.open();
      }

      function closeLightbox() {
        lightboxIndex = -1;
        lb.classList.remove("open");
        lb.setAttribute("aria-hidden", "true");
      }

      function importFile(file) {
        if (!file) return;
        if (!/^image\//.test(file.type)) {
          N.notify({ title: "Not an image", message: "Choose a PNG, JPEG, GIF or WebP file.", icon: "alert" });
          return;
        }
        if (file.size > 12 * 1024 * 1024) {
          N.notify({ title: "Image is too large", message: "Please choose a file under 12 MB.", icon: "alert" });
          return;
        }
        var cleanName = file.name.replace(/\.[^.]+$/, "").replace(/[\\/:*?"<>|]/g, "-").slice(0, 60) || "Imported photo";
        N.notify({ title: "Importing photo…", message: cleanName, app: "photos", silent: true });
        readFile(file)
          .then(function (dataUrl) {
            return downscale(dataUrl, 1600);
          })
          .then(function (result) {
            var filename = N.fs.uniqueName("/Pictures", cleanName + ".jpg");
            var ok = N.fs.write("/Pictures/" + filename, result.url, { kind: "image", mime: "image/jpeg" });
            if (!ok) throw new Error("Could not save — storage may be full");
            N.notify({
              title: "Photo imported",
              message: cleanName + " · " + result.width + "×" + result.height,
              app: "photos"
            });
            render();
          })
          .catch(function (e) {
            N.notify({ title: "Import failed", message: e.message || String(e), icon: "alert" });
          })
          .finally(function () {
            fileInput.value = "";
          });
      }

      grid.addEventListener("click", function (e) {
        var card = e.target.closest("[data-index]");
        if (card) openLightbox(Number(card.dataset.index));
      });
      root.querySelector("[data-import]").addEventListener("click", function () {
        fileInput.click();
      });
      root.querySelector("[data-empty-import]").addEventListener("click", function () {
        fileInput.click();
      });
      fileInput.addEventListener("change", function () {
        importFile(fileInput.files && fileInput.files[0]);
      });
      root.querySelector("[data-lb-close]").addEventListener("click", closeLightbox);
      root.querySelector("[data-prev]").addEventListener("click", function () {
        showImage(lightboxIndex - 1);
      });
      root.querySelector("[data-next]").addEventListener("click", function () {
        showImage(lightboxIndex + 1);
      });
      lb.addEventListener("click", function (e) {
        if (e.target === lb || e.target.classList.contains("lightbox-stage")) closeLightbox();
      });
      root.querySelector("[data-lb-delete]").addEventListener("click", function () {
        var it = images[lightboxIndex];
        if (!it) return;
        N.dialog
          .confirm("Delete this photo?", "“" + it.name + "” will be moved to the Trash.", {
            okText: "Move to Trash",
            danger: true,
            icon: "trash"
          })
          .then(function (ok) {
            if (!ok) return;
            var wasIndex = lightboxIndex;
            N.fs.remove(it.path);
            N.notify({ title: "Moved to Trash", message: it.name, app: "photos", silent: true });
            render();
            if (images.length) openLightbox(Math.min(wasIndex, images.length - 1));
            else closeLightbox();
          });
      });

      function onKey(e) {
        if (lightboxIndex < 0) return;
        if (!win.isFocused()) return;
        if (e.key === "Escape") {
          e.preventDefault();
          closeLightbox();
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          showImage(lightboxIndex + 1);
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          showImage(lightboxIndex - 1);
        }
      }
      document.addEventListener("keydown", onKey);
      win.onClose(function () {
        document.removeEventListener("keydown", onKey);
      });
      win.onClose(N.bus.on("fs:change", render));

      function openAt(path) {
        var idx = -1;
        images.forEach(function (it, i) {
          if (it.path === path) idx = i;
        });
        if (idx > -1) {
          gridWrap.scrollTop = 0;
          openLightbox(idx);
        }
      }

      render();
      win.photosOpenAt = openAt;
      if (args && args.path) {
        setTimeout(function () {
          openAt(args.path);
        }, 120);
      }
    },
    onReopen: function (win, args) {
      if (args && args.path && win.photosOpenAt) win.photosOpenAt(args.path);
    }
  });
})(window.Nimbus = window.Nimbus || {});
