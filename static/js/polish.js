/* Scroll progress + back-to-top (same-theme polish) */
(function () {
  "use strict";
  var bar = document.querySelector("[data-scroll-progress]");
  var topBtn = document.querySelector("[data-back-to-top]");
  if (!bar && !topBtn) return;
  var queued = false;
  function update() {
    queued = false;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    if (bar) bar.style.width = (max > 0 ? (window.scrollY / max) * 100 : 0) + "%";
    if (topBtn) topBtn.classList.toggle("is-visible", window.scrollY > 600);
  }
  window.addEventListener("scroll", function () {
    if (!queued) { queued = true; window.requestAnimationFrame(update); }
  }, { passive: true });
  if (topBtn) topBtn.addEventListener("click", function () {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
  update();
})();
