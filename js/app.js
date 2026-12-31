(function () {
  var E = window.CoverKeepEngine;
  var state = E.loadState();
  var view = document.getElementById("view");
  var title = document.getElementById("view-title");
  var subtitle = document.getElementById("view-subtitle");
  var toastEl = document.getElementById("toast");
  var modal = document.getElementById("member-modal");
  var form = document.getElementById("member-form");
  var rosterQuery = { q: "", status: "all", assignee: "all" };

  function toast(message) {
    toastEl.textContent = message;
    toastEl.classList.add("show");
    setTimeout(function () { toastEl.classList.remove("show"); }, 2400);
  }

  function persist() {
    state.members.forEach(E.decorate);
    E.saveState(state);
  }

  function route() {
    var hash = location.hash.replace(/^#\/?/, "") || "dashboard";
    var parts = hash.split("/");
    return { name: parts[0] || "dashboard", id: parts[1] || "" };
  }

  function setNav(name) {
    document.querySelectorAll(".nav-btn").forEach(function (btn) {
      btn.classList.toggle("active", btn.getAttribute("data-route") === name);
    });
  }

  function pill(status) {
    return '<span class="pill ' + E.STATUS_CLASS[status] + '">' + E.STATUS_LABELS[status] + "</span>";
  }

  function memberById(id) {
    return state.members.filter(function (m) { return m.id === id; })[0];
  }

  function counts() {
    var map = { covered: 0, renewal_due: 0, hours_missing: 0, docs_pending: 0, at_risk: 0, lost: 0 };
    state.members.forEach(function (m) { map[m.status] = (map[m.status] || 0) + 1; });
    return map;
  }

  function deadlineBuckets() {
    var buckets = { 30: [], 60: [], 90: [] };
    state.members.forEach(function (m) {
      if (m.coverageLost) return;
      var days = E.daysUntil(m.renewalDate);
      if (days >= 0 && days <= 30) buckets[30].push(m);
      else if (days <= 60) buckets[60].push(m);
      else if (days <= 90) buckets[90].push(m);
    });
    return buckets;
  }

  function renderDashboard() {
    title.textContent = "Dashboard";
    subtitle.textContent = "Members by status, upcoming renewals, and team workload.";
    var c = counts();
    var buckets = deadlineBuckets();
    var html = '<div class="kpi-grid">';
    ["covered", "renewal_due", "hours_missing", "docs_pending", "at_risk", "lost"].forEach(function (key) {
      html += '<div class="kpi"><span>' + E.STATUS_LABELS[key] + "</span><strong>" + c[key] + "</strong></div>";
    });
    html += "</div><div class='split'><section class='panel'><h2>Upcoming renewal deadlines</h2>";
    [30, 60, 90].forEach(function (windowDays) {
      html += "<h3>Next " + windowDays + " days · " + buckets[windowDays].length + "</h3>";
      if (!buckets[windowDays].length) {
        html += "<p class='muted'>No renewals in this window.</p>";
      } else {
        html += "<ul class='queue-list'>";
        buckets[windowDays].forEach(function (m) {
          html += "<li><a href='#/member/" + m.id + "'>" + E.memberName(m) + "</a> · " + m.renewalDate + " · " + pill(m.status) + "</li>";
        });
        html += "</ul>";
      }
    });
    html += "</section><section class='panel'><h2>Team workload</h2><ul class='queue-list'>";
    state.team.forEach(function (person) {
      var assigned = state.members.filter(function (m) { return m.assignedTo === person.id; }).length;
      var open = state.tasks.filter(function (t) { return t.assignedTo === person.id && !t.done; }).length;
      html += "<li><strong>" + person.name + "</strong><br><span class='muted'>" + person.role + " · " + assigned + " members · " + open + " open tasks</span></li>";
    });
    html += "</ul><p class='notice'>The 80-hour monthly figure is the sample desk rule for community engagement. Check your state’s rules, including any hold-harmless enforcement delay.</p></section></div>";
    view.innerHTML = html;
  }

  function filteredMembers() {
    return state.members.filter(function (m) {
      var hay = (E.memberName(m) + " " + m.medicaidId + " " + m.phone + " " + m.email).toLowerCase();
      if (rosterQuery.q && hay.indexOf(rosterQuery.q.toLowerCase()) === -1) return false;
      if (rosterQuery.status !== "all" && m.status !== rosterQuery.status) return false;
      if (rosterQuery.assignee !== "all" && m.assignedTo !== rosterQuery.assignee) return false;
      return true;
    }).sort(function (a, b) { return b.riskScore - a.riskScore; });
  }

  function renderRoster() {
    title.textContent = "Member roster";
    subtitle.textContent = state.members.length + " fictional members. Search, filter, and open a case.";
    var html = '<div class="filters">';
    html += '<input id="roster-q" type="search" placeholder="Search name, ID, or phone" value="' + rosterQuery.q.replace(/"/g, "") + '">';
    html += '<select id="roster-status"><option value="all">All statuses</option>';
    Object.keys(E.STATUS_LABELS).forEach(function (key) {
      html += '<option value="' + key + '"' + (rosterQuery.status === key ? " selected" : "") + ">" + E.STATUS_LABELS[key] + "</option>";
    });
    html += '</select><select id="roster-assignee"><option value="all">All assignees</option>';
    state.team.forEach(function (person) {
      html += '<option value="' + person.id + '"' + (rosterQuery.assignee === person.id ? " selected" : "") + ">" + person.name + "</option>";
    });
    html += "</select></div><div class='panel table-wrap'><table><thead><tr><th>Member</th><th>Status</th><th>Renewal</th><th>Hours</th><th>Risk</th><th>Reason</th><th>Owner</th></tr></thead><tbody>";
    filteredMembers().forEach(function (m) {
      html += '<tr class="clickable" data-open="' + m.id + '"><td><strong>' + E.memberName(m) + "</strong><br><span class='muted'>" + m.medicaidId + "</span></td><td>" + pill(m.status) + "</td><td>" + m.renewalDate + "</td><td>" + E.currentHours(m) + " / " + E.HOURS_RULE + "</td><td class='risk-meter'>" + m.riskScore + "</td><td>" + m.riskReason + "</td><td>" + E.teamName(state, m.assignedTo) + "</td></tr>";
    });
    html += "</tbody></table></div>";
    view.innerHTML = html;
    document.getElementById("roster-q").addEventListener("input", function (event) {
      rosterQuery.q = event.target.value;
      renderRoster();
      document.getElementById("roster-q").focus();
      document.getElementById("roster-q").setSelectionRange(rosterQuery.q.length, rosterQuery.q.length);
    });
    document.getElementById("roster-status").addEventListener("change", function (event) {
      rosterQuery.status = event.target.value;
      renderRoster();
    });
    document.getElementById("roster-assignee").addEventListener("change", function (event) {
      rosterQuery.assignee = event.target.value;
      renderRoster();
    });
    view.querySelectorAll("[data-open]").forEach(function (row) {
      row.addEventListener("click", function () {
        location.hash = "#/member/" + row.getAttribute("data-open");
      });
    });
  }

  function renderMember(id) {
    var m = memberById(id);
    if (!m) {
      view.innerHTML = "<p>Member not found. <a href='#/roster'>Return to roster</a></p>";
      return;
    }
    title.textContent = E.memberName(m);
    subtitle.textContent = m.medicaidId + " · " + E.teamName(state, m.assignedTo);
    var hours = E.currentHours(m);
    var pct = Math.min(100, Math.round((hours / E.HOURS_RULE) * 100));
    var months = Object.keys(m.hoursByMonth || {}).sort();
    var html = '<p><a href="#/roster">← Roster</a> · <button class="btn btn-secondary btn-small" type="button" id="edit-member">Edit member</button></p>';
    html += '<div class="detail-grid"><div>';
    html += '<section class="panel"><h2>Coverage snapshot</h2><p>' + pill(m.status) + " · Risk <strong>" + m.riskScore + "</strong></p><p>" + m.riskReason + "</p>";
    html += "<p>Renewal date: <strong>" + m.renewalDate + "</strong> (" + E.daysUntil(m.renewalDate) + " days)</p>";
    html += "<p>Language: " + m.language + " · Phone: " + m.phone + "</p>";
    html += "<p class='muted'>" + (m.notes || "No navigator notes yet.") + "</p></section>";
    html += '<section class="panel"><h2>Monthly work / community-engagement hours</h2>';
    html += "<p>This month: <strong>" + hours + "</strong> of " + E.HOURS_RULE + " hours</p>";
    html += '<div class="hours-bar" aria-hidden="true"><span style="width:' + pct + '%"></span></div>';
    html += "<ul class='timeline'>";
    months.forEach(function (month) {
      html += "<li>" + month + ": " + m.hoursByMonth[month] + " hours</li>";
    });
    html += '</ul><label for="hours-input">Update hours for ' + E.currentMonth() + '</label><input id="hours-input" type="number" min="0" max="200" value="' + hours + '"> <button class="btn btn-primary btn-small" type="button" id="save-hours">Save hours</button></section>';
    html += '<section class="panel"><h2>Exemption screener</h2><p class="notice">Check your state’s rules. These categories are a screening aid, not a determination.</p>';
    html += '<label for="exempt-type">Possible exemption</label><select id="exempt-type">';
    E.EXEMPTIONS.forEach(function (item) {
      html += '<option value="' + item.id + '"' + (m.exemption.type === item.id ? " selected" : "") + ">" + item.label + "</option>";
    });
    html += '</select><label for="exempt-notes">Screener notes</label><textarea id="exempt-notes">' + (m.exemption.notes || "") + "</textarea>";
    html += '<p><label><input type="checkbox" id="exempt-verified"' + (m.exemption.verified ? " checked" : "") + "> Mark verified for this sample case</label></p>";
    html += '<button class="btn btn-primary btn-small" type="button" id="save-exempt">Save screener</button></section>';
    html += '<section class="panel"><h2>Required documents</h2><ul class="checklist">';
    m.documents.forEach(function (doc) {
      html += "<li><label><input type='checkbox' data-doc='" + doc.id + "'" + (doc.status === "received" ? " checked" : "") + (doc.status === "not_needed" ? " disabled" : "") + "> " + doc.name + " · " + doc.status.replace("_", " ") + "</label></li>";
    });
    html += "</ul></section>";
    html += '<section class="panel"><h2>Activity timeline</h2><ul class="timeline">';
    (m.timeline || []).slice().reverse().forEach(function (item) {
      html += "<li><strong>" + item.at + "</strong> · " + item.text + "</li>";
    });
    html += "</ul></section></div>";
    html += '<aside class="panel ai-box"><h2>AI assistant <span class="muted">(simulated, rule-based)</span></h2>';
    html += "<p class='notice'>These drafts are generated from the member’s missing proof, hours, exemption, and renewal date. They are not produced by a live model and are never sent.</p>";
    html += '<label for="sms-en">English reminder draft</label><textarea id="sms-en" readonly></textarea>';
    html += '<p><button class="btn btn-secondary btn-small" type="button" data-copy="sms-en">Copy English</button> <button class="btn btn-primary btn-small" type="button" id="send-en">Simulate send</button></p>';
    html += '<label for="sms-es">Spanish reminder draft</label><textarea id="sms-es" readonly></textarea>';
    html += '<p><button class="btn btn-secondary btn-small" type="button" data-copy="sms-es">Copy Spanish</button> <button class="btn btn-primary btn-small" type="button" id="send-es">Simulate send</button></p>';
    html += '<label for="case-note">Case-note summary</label><textarea id="case-note" readonly></textarea>';
    html += '<p><button class="btn btn-secondary btn-small" type="button" data-copy="case-note">Copy case note</button></p></aside></div>';
    view.innerHTML = html;
    document.getElementById("sms-en").value = E.draftSms(m, "en");
    document.getElementById("sms-es").value = E.draftSms(m, "es");
    document.getElementById("case-note").value = E.draftCaseNote(m, state);

    document.getElementById("edit-member").addEventListener("click", function () { openMemberModal(m); });
    document.getElementById("save-hours").addEventListener("click", function () {
      m.hoursByMonth[E.currentMonth()] = Number(document.getElementById("hours-input").value || 0);
      m.timeline.push({ at: new Date().toISOString().slice(0, 10), type: "hours", text: "Updated current-month hours to " + m.hoursByMonth[E.currentMonth()] + "." });
      persist();
      renderMember(m.id);
      toast("Hours saved");
    });
    document.getElementById("save-exempt").addEventListener("click", function () {
      m.exemption.type = document.getElementById("exempt-type").value;
      m.exemption.notes = document.getElementById("exempt-notes").value;
      m.exemption.verified = document.getElementById("exempt-verified").checked;
      m.workRequirementApplies = !(m.exemption.verified && m.exemption.type !== "none");
      m.timeline.push({ at: new Date().toISOString().slice(0, 10), type: "exemption", text: "Updated exemption screener. Check your state's rules." });
      persist();
      renderMember(m.id);
      toast("Exemption screener saved");
    });
    view.querySelectorAll("[data-doc]").forEach(function (box) {
      box.addEventListener("change", function () {
        var doc = m.documents.filter(function (item) { return item.id === box.getAttribute("data-doc"); })[0];
        doc.status = box.checked ? "received" : "pending";
        m.timeline.push({ at: new Date().toISOString().slice(0, 10), type: "docs", text: (box.checked ? "Received " : "Marked pending: ") + doc.name + "." });
        persist();
        renderMember(m.id);
      });
    });
    view.querySelectorAll("[data-copy]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var field = document.getElementById(btn.getAttribute("data-copy"));
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(field.value).then(function () { toast("Copied to clipboard"); });
        } else {
          field.select();
          document.execCommand("copy");
          toast("Copied to clipboard");
        }
      });
    });
    function simulateSend(lang) {
      m.timeline.push({ at: new Date().toISOString().slice(0, 10), type: "outreach", text: "Simulated " + lang + " reminder logged. No message was sent." });
      persist();
      renderMember(m.id);
      toast("Simulated send recorded. Nothing was sent.");
    }
    document.getElementById("send-en").addEventListener("click", function () { simulateSend("English"); });
    document.getElementById("send-es").addEventListener("click", function () { simulateSend("Spanish"); });
  }

  function urgency(task) {
    var days = E.daysUntil(task.dueDate);
    var member = memberById(task.memberId);
    var risk = member ? member.riskScore : 0;
    return (task.done ? 1000 : 0) + days * 3 - risk / 10;
  }

  function renderQueue() {
    title.textContent = "Work queue";
    subtitle.textContent = "Open tasks sorted by urgency. Assign or complete without leaving the desk.";
    var tasks = state.tasks.slice().sort(function (a, b) { return urgency(a) - urgency(b); });
    var html = '<section class="panel"><ul class="queue-list">';
    tasks.forEach(function (task) {
      var member = memberById(task.memberId);
      html += "<li><strong>" + task.title + "</strong> " + (task.done ? '<span class="pill pill-covered">Done</span>' : '<span class="pill pill-risk">Open</span>');
      html += "<br><span class='muted'>Due " + task.dueDate + " · " + (member ? E.memberName(member) : "Unknown member") + "</span><br>";
      html += '<label class="sr-only" for="assign-' + task.id + '">Assign</label><select id="assign-' + task.id + '" data-assign="' + task.id + '">';
      state.team.forEach(function (person) {
        html += '<option value="' + person.id + '"' + (task.assignedTo === person.id ? " selected" : "") + ">" + person.name + "</option>";
      });
      html += "</select> ";
      if (!task.done) html += '<button class="btn btn-primary btn-small" type="button" data-complete="' + task.id + '">Complete</button> ';
      if (member) html += '<a class="btn btn-secondary btn-small" href="#/member/' + member.id + '">Open member</a>';
      html += "</li>";
    });
    html += "</ul></section>";
    view.innerHTML = html;
    view.querySelectorAll("[data-assign]").forEach(function (select) {
      select.addEventListener("change", function () {
        var task = state.tasks.filter(function (item) { return item.id === select.getAttribute("data-assign"); })[0];
        task.assignedTo = select.value;
        persist();
        toast("Task assigned to " + E.teamName(state, task.assignedTo));
      });
    });
    view.querySelectorAll("[data-complete]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var task = state.tasks.filter(function (item) { return item.id === btn.getAttribute("data-complete"); })[0];
        task.done = true;
        var member = memberById(task.memberId);
        if (member) member.timeline.push({ at: new Date().toISOString().slice(0, 10), type: "task", text: "Completed: " + task.title });
        persist();
        renderQueue();
        toast("Task completed");
      });
    });
  }

  function fillTeamSelects() {
    var assign = document.getElementById("f-assign");
    var exempt = document.getElementById("f-exempt");
    assign.innerHTML = state.team.map(function (person) {
      return '<option value="' + person.id + '">' + person.name + "</option>";
    }).join("");
    exempt.innerHTML = E.EXEMPTIONS.map(function (item) {
      return '<option value="' + item.id + '">' + item.label + "</option>";
    }).join("");
  }

  function openMemberModal(member) {
    fillTeamSelects();
    document.getElementById("member-modal-title").textContent = member ? "Edit member" : "Add member";
    form.id.value = member ? member.id : "";
    form.firstName.value = member ? member.firstName : "";
    form.lastName.value = member ? member.lastName : "";
    form.phone.value = member ? member.phone : "";
    form.email.value = member ? member.email : "";
    form.language.value = member ? member.language : "English";
    form.medicaidId.value = member ? member.medicaidId : "";
    form.renewalDate.value = member ? member.renewalDate : window.CoverKeepSeed.isoDaysFromNow(45);
    form.assignedTo.value = member ? member.assignedTo : "maya";
    form.hours.value = member ? E.currentHours(member) : 0;
    form.exemptionType.value = member ? member.exemption.type : "none";
    form.notes.value = member ? member.notes : "";
    form.coverageLost.checked = member ? !!member.coverageLost : false;
    modal.classList.add("open");
    form.firstName.focus();
  }

  function closeModal() {
    modal.classList.remove("open");
  }

  function render() {
    persist();
    var current = route();
    setNav(current.name === "member" ? "roster" : current.name);
    if (current.name === "roster") renderRoster();
    else if (current.name === "queue") renderQueue();
    else if (current.name === "member") renderMember(current.id);
    else renderDashboard();
  }

  document.querySelectorAll(".nav-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      location.hash = "#/" + btn.getAttribute("data-route");
      document.getElementById("app-nav").classList.remove("open");
    });
  });

  document.getElementById("mobile-nav-toggle").addEventListener("click", function () {
    document.getElementById("app-nav").classList.toggle("open");
  });

  document.getElementById("btn-add").addEventListener("click", function () { openMemberModal(null); });
  document.getElementById("member-cancel").addEventListener("click", closeModal);
  modal.addEventListener("click", function (event) {
    if (event.target === modal) closeModal();
  });

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var id = form.id.value;
    var existing = id ? memberById(id) : null;
    if (existing) {
      existing.firstName = form.firstName.value.trim();
      existing.lastName = form.lastName.value.trim();
      existing.phone = form.phone.value.trim();
      existing.email = form.email.value.trim();
      existing.language = form.language.value;
      existing.medicaidId = form.medicaidId.value.trim();
      existing.renewalDate = form.renewalDate.value;
      existing.assignedTo = form.assignedTo.value;
      existing.hoursByMonth[E.currentMonth()] = Number(form.hours.value || 0);
      existing.exemption.type = form.exemptionType.value;
      existing.notes = form.notes.value.trim();
      existing.coverageLost = form.coverageLost.checked;
      existing.timeline.push({ at: new Date().toISOString().slice(0, 10), type: "edit", text: "Member record updated." });
      persist();
      closeModal();
      location.hash = "#/member/" + existing.id;
      toast("Member updated");
    } else {
      var created = {
        id: "m" + Date.now(),
        firstName: form.firstName.value.trim(),
        lastName: form.lastName.value.trim(),
        dob: "",
        phone: form.phone.value.trim(),
        email: form.email.value.trim(),
        language: form.language.value,
        medicaidId: form.medicaidId.value.trim() || ("RB-" + String(Date.now()).slice(-5)),
        clinic: state.orgName,
        assignedTo: form.assignedTo.value,
        renewalDate: form.renewalDate.value,
        eligibilityGroup: "Adult expansion (sample)",
        workRequirementApplies: form.exemptionType.value === "none",
        hoursByMonth: {},
        exemption: { type: form.exemptionType.value, notes: "Check your state's rules.", verified: false },
        documents: [
          { id: "renewal", name: "Signed renewal form", status: "pending" },
          { id: "income", name: "Proof of income or pay stubs", status: "pending" },
          { id: "hours", name: "Community-engagement hours log", status: "pending" },
          { id: "exempt", name: "Exemption documentation", status: form.exemptionType.value === "none" ? "not_needed" : "pending" },
          { id: "id", name: "Identity or residency proof if requested", status: "pending" }
        ],
        coverageLost: form.coverageLost.checked,
        notes: form.notes.value.trim(),
        timeline: [{ at: new Date().toISOString().slice(0, 10), type: "intake", text: "Member added on the sample desk." }]
      };
      created.hoursByMonth[E.currentMonth()] = Number(form.hours.value || 0);
      state.members.push(created);
      persist();
      closeModal();
      location.hash = "#/member/" + created.id;
      toast("Member added");
    }
    render();
  });

  document.getElementById("btn-reset").addEventListener("click", function () {
    if (!confirm("Reset the sample desk to the original fictional roster?")) return;
    state = E.resetState();
    location.hash = "#/dashboard";
    render();
    toast("Sample data restored");
  });

  document.getElementById("btn-export").addEventListener("click", function () {
    var blob = new Blob([E.exportCsv(state)], { type: "text/csv" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = "coverkeep-members.csv";
    a.click();
    URL.revokeObjectURL(url);
    toast("CSV exported");
  });

  document.getElementById("csv-file").addEventListener("change", function (event) {
    var file = event.target.files && event.target.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var result = E.importCsv(state, String(reader.result || ""));
        persist();
        render();
        toast("Imported " + result.added + " new and updated " + result.updated);
      } catch (err) {
        toast(err.message || "Could not import CSV");
      }
      event.target.value = "";
    };
    reader.readAsText(file);
  });

  window.addEventListener("hashchange", render);
  if (!location.hash) location.hash = "#/dashboard";
  else render();
})();
