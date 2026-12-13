/* Contact form: friendly inline checks, then a normal POST to Django
   (the message is saved in MySQL and shown in the admin). Works without
   JavaScript too — the server validates everything again. */
(function () {
  "use strict";
  var form = document.querySelector("[data-contact-form]");
  if (!form) return;
  var status = form.querySelector("[data-form-status]");
  var button = form.querySelector("[data-submit-btn]");
  var fields = Array.prototype.slice.call(form.querySelectorAll("input[required], textarea[required]"));

  function check(field) {
    var valid = field.checkValidity() && field.value.trim() !== "";
    field.classList.toggle("is-invalid", !valid);
    field.setAttribute("aria-invalid", String(!valid));
    return valid;
  }
  fields.forEach(function (field) {
    field.addEventListener("input", function () {
      if (field.classList.contains("is-invalid")) check(field);
    });
  });
  form.addEventListener("submit", function (event) {
    var invalid = fields.filter(function (f) { return !check(f); });
    if (invalid.length) {
      event.preventDefault();
      if (status) status.textContent = "Please fill in the highlighted fields.";
      invalid[0].focus();
      return;
    }
    if (button) { button.disabled = true; button.textContent = "Sending…"; }
    if (status) status.textContent = "";
  });
  // After a successful send Django redirects to /?sent=1#contact — bring it into view.
  if (window.location.search.indexOf("sent=1") !== -1) {
    var section = document.getElementById("contact");
    if (section) window.setTimeout(function () { section.scrollIntoView({ behavior: "smooth" }); }, 750);
  }
})();

