/* ==========================================================================
   listing.js: filter chips and search for the Projects and Notes pages.
   Without JavaScript the toolbar stays hidden and the full list shows,
   so the pages still work as plain HTML.

   Markup it expects (written by tools/build_site.py):
     [data-listing]            wraps the toolbar and the list
     [data-item]               one card or row; data-category, data-featured, data-search
     [data-group]              optional section around some items; hidden when empty
     [data-filter]             a chip button: "all", "featured" or a category id
     [data-search]             the search box
     [data-result-count]       live text such as "Showing 3 of 25 projects"
     [data-empty] [data-reset] the "nothing matches" message and its reset button
   ========================================================================== */
(function () {
  "use strict";

  var root = document.querySelector("[data-listing]");
  if (!root) return;

  var items = Array.prototype.slice.call(root.querySelectorAll("[data-item]"));
  var groups = Array.prototype.slice.call(root.querySelectorAll("[data-group]"));
  var chips = Array.prototype.slice.call(root.querySelectorAll("[data-filter]"));
  var field = root.querySelector("[data-search]");
  var clearButton = root.querySelector("[data-search-clear]");
  var status = root.querySelector("[data-result-count]");
  var empty = root.querySelector("[data-empty]");
  var resetButtons = Array.prototype.slice.call(root.querySelectorAll("[data-reset]"));

  var nouns = {
    many: (status && status.getAttribute("data-noun")) || "items",
    one: (status && status.getAttribute("data-noun-one")) || "item"
  };
  var known = chips.map(function (chip) { return chip.getAttribute("data-filter"); });
  var state = { filter: "all", query: "" };

  /* ---------- Matching ---------- */
  function matches(item) {
    var filter = state.filter;
    if (filter === "featured") {
      if (item.getAttribute("data-featured") !== "true") return false;
    } else if (filter !== "all" && item.getAttribute("data-category") !== filter) {
      return false;
    }
    if (!state.query) return true;
    var haystack = item.getAttribute("data-search") || "";
    return state.query.split(/\s+/).every(function (term) { return haystack.indexOf(term) !== -1; });
  }

  function label(count) {
    return count + " " + (count === 1 ? nouns.one : nouns.many);
  }

  /* ---------- Keep the address in step (so a filtered view can be shared) ---------- */
  function updateAddress() {
    var params = [];
    if (state.filter !== "all") params.push("category=" + encodeURIComponent(state.filter));
    if (state.query) params.push("q=" + encodeURIComponent(state.query));
    try {
      var url = window.location.pathname + (params.length ? "?" + params.join("&") : "") + window.location.hash;
      window.history.replaceState(null, "", url);
    } catch (error) { /* file:// and some previews do not allow this; the page still works */ }
  }

  /* ---------- Draw the current state ---------- */
  function render() {
    var shown = 0;
    items.forEach(function (item) {
      var show = matches(item);
      if (item.hidden === show) item.hidden = !show;     // only touch it when it changes
      if (show) {
        item.style.setProperty("--n", Math.min(shown, 8));
        shown += 1;
      }
    });

    groups.forEach(function (group) {
      group.hidden = !group.querySelector("[data-item]:not([hidden])");
    });

    chips.forEach(function (chip) {
      chip.setAttribute("aria-pressed", String(chip.getAttribute("data-filter") === state.filter));
    });

    if (clearButton) clearButton.hidden = !state.query;
    if (empty) empty.hidden = shown !== 0;
    if (status) {
      status.textContent = shown === items.length ? label(items.length) : "Showing " + shown + " of " + label(items.length);
    }
  }

  function update() {
    render();
    updateAddress();
  }

  /* ---------- Events ---------- */
  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      state.filter = chip.getAttribute("data-filter");
      update();
    });
  });

  if (field) {
    field.addEventListener("input", function () {
      state.query = field.value.trim().toLowerCase().replace(/\s+/g, " ");
      update();
    });
    field.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && field.value) {
        field.value = "";
        state.query = "";
        update();
      }
    });
  }

  if (clearButton) {
    clearButton.addEventListener("click", function () {
      field.value = "";
      state.query = "";
      update();
      field.focus();
    });
  }

  resetButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      state.filter = "all";
      state.query = "";
      if (field) field.value = "";
      update();
      if (field) field.focus();
    });
  });

  /* ---------- Start from the address: ?category=ai-ml&q=nlp ---------- */
  var params = new URLSearchParams(window.location.search);
  var wanted = params.get("category") || params.get("filter");
  if (wanted && known.indexOf(wanted) !== -1) state.filter = wanted;
  var typed = params.get("q");
  if (typed && field) {
    field.value = typed;
    state.query = typed.trim().toLowerCase().replace(/\s+/g, " ");
  }
  render();
})();
