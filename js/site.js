(function () {
  var toggle = document.getElementById("nav-toggle");
  var nav = document.getElementById("site-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  var form = document.getElementById("waitlist-form");
  var status = document.getElementById("waitlist-status");
  var KEY = "coverkeep.waitlist.v1";

  if (!form || !status) return;

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var data = {
      name: form.name.value.trim(),
      email: form.email.value.trim(),
      organization: form.organization.value.trim(),
      role: form.role.value,
      state: form.state.value.trim(),
      notes: form.notes.value.trim(),
      createdAt: new Date().toISOString()
    };

    if (!data.name || !data.email || !data.organization || !data.role || !data.state) {
      status.className = "form-status err";
      status.textContent = "Please complete name, email, organization, role, and state.";
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
      status.className = "form-status err";
      status.textContent = "Please enter a valid work email.";
      return;
    }

    var existing = [];
    try {
      existing = JSON.parse(localStorage.getItem(KEY) || "[]");
      if (!Array.isArray(existing)) existing = [];
    } catch (err) {
      existing = [];
    }
    existing.push(data);
    localStorage.setItem(KEY, JSON.stringify(existing));
    form.reset();
    status.className = "form-status ok";
    status.textContent = "You are on the waitlist. This demo saved your request in this browser.";
  });
})();
