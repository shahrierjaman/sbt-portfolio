/* ==========================================================================
   main.js: header, menu, active section, scroll reveal, parallax,
   small notifications. (Profile links, email and counts are rendered by Django.)
   Runs on every page. No dependencies beyond Bootstrap's offcanvas.
   ========================================================================== */
(function () {
  "use strict";

  window.__siteReady = true;

  var doc = document;
  var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");

  function clean(value) {
    return typeof value === "string" ? value.trim() : "";
  }

  /* ---------- Notifications ---------- */
  var toastEl = doc.querySelector("[data-toast]");
  var toastTimer = 0;
  function toast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toastEl.classList.remove("is-visible");
    }, 3800);
  }

  /* ---------- Header and active section ---------- */
  var header = doc.querySelector("[data-header]");
  var nav = doc.querySelector("[data-nav]");

  // A nav link follows a section of this page when it points at one (href="#about")
  // or says which one it stands for (data-spy="#work"). Links to other pages have neither,
  // so on the Projects, project and Notes pages nothing here changes the highlighted link.
  function targetOf(link) {
    var spy = link.getAttribute("data-spy");
    if (spy) return spy;
    var href = link.getAttribute("href") || "";
    var hashAt = href.indexOf("#");
    if (hashAt === -1) return "";
    var path = href.slice(0, hashAt);
    var samePage = path === "" || path === window.location.pathname;
    var hash = href.slice(hashAt);
    return samePage && hash.length > 1 ? hash : "";
  }
  var navLinks = nav ? Array.prototype.slice.call(nav.querySelectorAll("a")).filter(function (link) {
    return targetOf(link) && doc.querySelector(targetOf(link));
  }) : [];
  var sections = navLinks.map(function (link) { return doc.querySelector(targetOf(link)); });
  var activeId = null;
  var indicator = null;

  if (nav) {
    indicator = doc.createElement("li");
    indicator.className = "nav-indicator";
    indicator.setAttribute("aria-hidden", "true");
    nav.appendChild(indicator);
  }

  function moveIndicator() {
    if (!indicator) return;
    var link = nav.querySelector("a.is-active");
    if (!link) {
      indicator.style.opacity = "0";
      return;
    }
    indicator.style.opacity = "1";
    indicator.style.width = link.offsetWidth + "px";
    indicator.style.transform = "translateX(" + link.parentElement.offsetLeft + "px)";
  }

  function setActive(id) {
    if (id === activeId) return;
    activeId = id;
    navLinks.forEach(function (link) {
      var on = targetOf(link) === "#" + id;
      link.classList.toggle("is-active", on);
      if (on) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    });
    moveIndicator();
  }

  var scrollQueued = false;
  function onScrollFrame() {
    scrollQueued = false;
    if (header) header.classList.toggle("is-scrolled", window.scrollY > 12);

    var marker = window.innerHeight * 0.35;
    var id = null;
    sections.forEach(function (section) {
      if (section.getBoundingClientRect().top <= marker) id = section.id;
    });
    var atBottom = window.innerHeight + window.scrollY >= doc.documentElement.scrollHeight - 4;
    if (atBottom && sections.length) id = sections[sections.length - 1].id;
    setActive(id);
  }
  window.addEventListener("scroll", function () {
    if (!scrollQueued) {
      scrollQueued = true;
      window.requestAnimationFrame(onScrollFrame);
    }
  }, { passive: true });
  window.addEventListener("resize", moveIndicator);
  if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(moveIndicator);
  onScrollFrame();

  /* ---------- Mobile menu: close first, then scroll ---------- */
  var menu = doc.getElementById("siteMenu");
  if (menu) {
    menu.addEventListener("click", function (event) {
      var link = event.target.closest('a[href*="#"]');
      if (!link || !menu.classList.contains("show") || !window.bootstrap) return;
      var instance = window.bootstrap.Offcanvas.getInstance(menu);
      if (!instance) return;

      var href = link.getAttribute("href") || "";
      var hash = href.slice(href.indexOf("#"));
      if (!doc.querySelector(hash)) return;   // section lives on another page: navigate normally
      event.preventDefault();
      menu.addEventListener("hidden.bs.offcanvas", function () {
        var target = doc.querySelector(hash);
        if (!target) return;
        target.scrollIntoView({ behavior: reducedMotion.matches ? "auto" : "smooth" });
        try { window.history.pushState(null, "", hash); } catch (error) { /* sandboxed preview */ }
      }, { once: true });
      instance.hide();
    });
  }

  /* ---------- Scroll reveal ---------- */
  var revealItems = doc.querySelectorAll("[data-reveal]");
  if ("IntersectionObserver" in window && !reducedMotion.matches) {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        revealObserver.unobserve(entry.target);
      });
    }, { rootMargin: "0px 0px -6% 0px", threshold: 0.05 });
    revealItems.forEach(function (item) { revealObserver.observe(item); });
  } else {
    revealItems.forEach(function (item) { item.classList.add("is-visible"); });
  }

  /* ---------- Hero background parallax (mouse + scroll, very small) ---------- */
  var hero = doc.querySelector(".hero");
  var layers = Array.prototype.slice.call(doc.querySelectorAll("[data-parallax]"));
  if (hero && layers.length && finePointer.matches && !reducedMotion.matches) {
    var target = { x: 0, y: 0 };
    var current = { x: 0, y: 0 };
    var frame = 0;

    var render = function () {
      frame = 0;
      current.x += (target.x - current.x) * 0.06;
      current.y += (target.y - current.y) * 0.06;
      var scrolled = Math.min(window.scrollY, window.innerHeight);
      layers.forEach(function (layer) {
        var depth = Number(layer.dataset.parallax) || 0;
        var x = -current.x * depth;
        var y = -current.y * depth + (scrolled * depth) / 220;
        layer.style.translate = x.toFixed(2) + "px " + y.toFixed(2) + "px";
      });
      if (Math.abs(target.x - current.x) > 0.002 || Math.abs(target.y - current.y) > 0.002) queue();
    };
    var queue = function () {
      if (!frame) frame = window.requestAnimationFrame(render);
    };

    hero.addEventListener("pointermove", function (event) {
      var box = hero.getBoundingClientRect();
      target.x = (event.clientX - box.left) / box.width - 0.5;
      target.y = (event.clientY - box.top) / box.height - 0.5;
      queue();
    });
    window.addEventListener("scroll", queue, { passive: true });
  }

  /* ---------- CV link (href rendered by Django; toast only if no CV yet) ---------- */
  doc.querySelectorAll("[data-cv-missing]").forEach(function (link) {
    link.addEventListener("click", function (event) {
      event.preventDefault();
      toast("CV not added yet. Upload it in the Django admin (Site profile).");
    });
  });

  /* ---------- Email address and copy button ---------- */
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (resolve, reject) {
      var area = doc.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.cssText = "position:fixed;opacity:0";
      doc.body.appendChild(area);
      area.select();
      var ok = false;
      try { ok = doc.execCommand("copy"); } catch (error) { ok = false; }
      area.remove();
      if (ok) resolve(); else reject(new Error("copy failed"));
    });
  }

  var copyButton = doc.querySelector("[data-copy-email]");
  var email = copyButton ? clean(copyButton.getAttribute("data-copy-email")) : "";
  if (email && copyButton) {
    {
      copyButton.hidden = false;
      copyButton.addEventListener("click", function () {
        copyText(email).then(
          function () { toast("Email address copied."); },
          function () { toast("Copy didn't work. Select the address and copy it."); }
        );
      });
    }
  }

  doc.querySelectorAll("[data-year]").forEach(function (node) {
    node.textContent = String(new Date().getFullYear());
  });
})();
