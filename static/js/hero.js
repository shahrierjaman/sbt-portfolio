/* ==========================================================================
   hero.js: decides how to show the Latent Space figure.

   Desktop and tablet with WebGL 2  load Three.js after the page, run the 3D scene
   Phones, data saver, no WebGL     show the lightweight static rendering
   Reduced motion                   3D scene as a still image you can scrub
   ========================================================================== */
(function () {
  "use strict";

  var figure = document.querySelector("[data-latent]");
  if (!figure) return;

  var stage = figure.querySelector("[data-latent-stage]");
  var controls = figure.querySelector("[data-latent-controls]");
  var playButton = figure.querySelector("[data-latent-play]");
  var range = figure.querySelector("[data-latent-range]");
  var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var smallScreen = window.matchMedia("(max-width: 767.98px)").matches;
  var saveData = Boolean(navigator.connection && navigator.connection.saveData);
  var scene = null;
  var STOPS = ["Raw input", "First hidden layer", "Second hidden layer", "Learned representation"];

  function hasWebGL2() {
    try {
      return Boolean(document.createElement("canvas").getContext("webgl2"));
    } catch (error) {
      return false;
    }
  }

  function showStatic() {
    if (scene) {
      scene.dispose();
      scene = null;
    }
    controls.hidden = true;
    if (stage.querySelector("img")) return;
    var image = new Image(960, 720);
    image.alt = "";
    image.decoding = "async";
    image.src = figure.dataset.staticSrc;
    stage.appendChild(image);
  }

  function load(src) {
    if (!src) return Promise.resolve();        // already on the page
    return new Promise(function (resolve, reject) {
      var script = document.createElement("script");
      script.src = src;
      script.onload = resolve;
      script.onerror = function () { reject(new Error("Could not load " + src)); };
      document.head.appendChild(script);
    });
  }

  function describe(value) {
    range.setAttribute("aria-valuetext", STOPS[Math.round(value * (STOPS.length - 1))]);
  }

  function showPlaying(playing) {
    playButton.setAttribute("aria-pressed", String(!playing));
    playButton.setAttribute("aria-label", playing ? "Pause animation" : "Play animation");
  }

  function start() {
    load(figure.dataset.threeSrc)
      .then(function () { return load(figure.dataset.dataSrc); })
      .then(function () { return load(figure.dataset.sceneSrc); })
      .then(function () {
        scene = window.createLatentScene({
          mount: stage,
          reducedMotion: reducedMotion,
          onProgress: function (value) {
            range.value = String(Math.round(value * 1000));
            describe(value);
          },
          onPlayChange: showPlaying,
          onError: showStatic
        });
        playButton.hidden = reducedMotion;
        controls.classList.remove("is-pending");
        describe(0);
        range.addEventListener("input", function () {
          var value = Number(range.value) / 1000;
          if (scene) scene.scrub(value);
          describe(value);
        });
        playButton.addEventListener("click", function () {
          if (scene) scene.toggle();
        });
      })
      .catch(function (error) {
        console.warn("3D figure unavailable, showing the static image.", error);
        showStatic();
      });
  }

  if (smallScreen || saveData || !hasWebGL2()) {
    showStatic();
  } else if ("requestIdleCallback" in window) {
    window.requestIdleCallback(start, { timeout: 500 });
  } else {
    window.setTimeout(start, 150);
  }
})();
