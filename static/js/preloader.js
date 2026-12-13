/* Professional preloader: progress eases toward 90% while the page loads,
   completes on window load, then fades out. Minimum 650ms so it does not
   flash; hard cap 3.2s so it can never trap the visitor. */
(function () {
  "use strict";
  var root = document.documentElement;
  var box = document.querySelector("[data-preloader]");
  if (!box) { root.classList.remove("is-loading"); return; }
  var fill = box.querySelector("[data-preloader-fill]");
  var pct = box.querySelector("[data-preloader-pct]");
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var start = Date.now();
  var value = 0, finished = false, timer = 0;

  function render() {
    if (fill) fill.style.width = value + "%";
    if (pct) pct.textContent = String(Math.round(value));
  }
  function done() {
    if (finished) return;
    finished = true;
    window.clearInterval(timer);
    value = 100; render();
    var wait = reduced ? 0 : Math.max(0, 650 - (Date.now() - start));
    window.setTimeout(function () {
      box.classList.add("is-done");
      root.classList.remove("is-loading");
      window.setTimeout(function () { box.remove(); }, reduced ? 0 : 650);
    }, wait);
  }
  if (reduced) { done(); return; }
  timer = window.setInterval(function () {
    value += Math.max(0.6, (90 - value) * 0.09);   // ease toward 90%
    if (value > 90) value = 90;
    render();
  }, 90);
  render();
  if (document.readyState === "complete") done();
  else window.addEventListener("load", done);
  window.setTimeout(done, 3200);                    // failsafe
})();
