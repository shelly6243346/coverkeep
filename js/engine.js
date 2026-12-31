(function (global) {
  var STORAGE_KEY = "coverkeep.app.v1";
  var HOURS_RULE = 80;

  var STATUS_LABELS = {
    covered: "Covered",
    renewal_due: "Renewal due",
    hours_missing: "Hours missing",
    docs_pending: "Docs pending",
    at_risk: "At risk",
    lost: "Lost coverage"
  };

  var STATUS_CLASS = {
    covered: "pill-covered",
    renewal_due: "pill-renewal",
    hours_missing: "pill-hours",
    docs_pending: "pill-docs",
    at_risk: "pill-risk",
    lost: "pill-lost"
  };

  var EXEMPTIONS = [
    { id: "none", label: "No exemption screened" },
    { id: "caregiver", label: "Caregiver of a young child" },
    { id: "medically_frail", label: "Medically frail" },
    { id: "pregnant", label: "Pregnant" },
    { id: "student", label: "Student" },
    { id: "snap_tanf", label: "Already meeting SNAP/TANF requirements" },
    { id: "other", label: "Other — check your state's rules" }
  ];

  function today() {
    var d = new Date();
    d.setHours(12, 0, 0, 0);
    return d;
  }

  function parseDate(iso) {
    var parts = String(iso || "").split("-");
    return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]), 12, 0, 0, 0);
  }

  function daysUntil(iso) {
    return Math.round((parseDate(iso) - today()) / 86400000);
  }

  function currentMonth() {
    return global.CoverKeepSeed.monthKey(0);
  }

  function pendingDocs(member) {
    return (member.documents || []).filter(function (doc) {
      return doc.status === "pending";
    });
  }

  function currentHours(member) {
    var hours = member.hoursByMonth || {};
    return Number(hours[currentMonth()] || 0);
  }

  function exemptionActive(member) {
    return member.exemption && member.exemption.type && member.exemption.type !== "none" && member.exemption.verified;
  }

  function hoursShort(member) {
    if (!member.workRequirementApplies || exemptionActive(member)) return false;
    return currentHours(member) < HOURS_RULE;
  }

  function deriveStatus(member) {
    if (member.coverageLost) return "lost";
    var days = daysUntil(member.renewalDate);
    var missing = pendingDocs(member).length > 0;
    var short = hoursShort(member);
    if ((days <= 30 && (missing || short)) || days < 0) return "at_risk";
    if (short) return "hours_missing";
    if (missing) return "docs_pending";
    if (days <= 60) return "renewal_due";
    return "covered";
  }

  function riskFor(member) {
    var score = 8;
    var reasons = [];
    var days = daysUntil(member.renewalDate);
    var missing = pendingDocs(member);
    var hours = currentHours(member);

    if (member.coverageLost) {
      score += 70;
      reasons.push("Coverage already lost; reapplication needed");
    }
    if (days < 0) {
      score += 28;
      reasons.push("Renewal date has passed");
    } else if (days <= 14) {
      score += 26;
      reasons.push("Renewal in " + days + " day" + (days === 1 ? "" : "s"));
    } else if (days <= 30) {
      score += 18;
      reasons.push("Renewal in " + days + " days");
    } else if (days <= 60) {
      score += 8;
      reasons.push("Renewal in " + days + " days");
    }

    if (hoursShort(member)) {
      score += 22;
      reasons.push("This month’s hours are " + hours + " of " + HOURS_RULE);
    }

    if (missing.length) {
      score += Math.min(24, missing.length * 10);
      reasons.push(missing.length + " document" + (missing.length === 1 ? "" : "s") + " still pending");
    }

    if (member.exemption && member.exemption.type !== "none" && !member.exemption.verified) {
      score += 12;
      reasons.push("Exemption claimed but not verified");
    }

    if (!reasons.length) reasons.push("No open renewal, hours, or document issues");
    score = Math.max(0, Math.min(99, score));
    return { score: score, reason: reasons.join(". ") + "." };
  }

  function decorate(member) {
    var risk = riskFor(member);
    member.status = deriveStatus(member);
    member.riskScore = risk.score;
    member.riskReason = risk.reason;
    return member;
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.members)) {
          parsed.members.forEach(decorate);
          return parsed;
        }
      }
    } catch (err) {}
    return resetState();
  }

  function saveState(state) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function resetState() {
    var state = global.CoverKeepSeed.createSeed();
    state.members.forEach(decorate);
    saveState(state);
    return state;
  }

  function teamName(state, id) {
    var found = (state.team || []).filter(function (person) { return person.id === id; })[0];
    return found ? found.name : "Unassigned";
  }

  function memberName(member) {
    return member.firstName + " " + member.lastName;
  }

  var DOC_ES = {
    renewal: "formulario de renovación firmado",
    income: "comprobante de ingresos o talones de pago",
    hours: "registro de horas de trabajo o servicio comunitario",
    exempt: "documentación de exención",
    id: "comprobante de identidad o residencia, si se solicita"
  };

  function missingProofList(member, lang) {
    var items = pendingDocs(member).map(function (doc) {
      return lang === "es" ? (DOC_ES[doc.id] || doc.name) : doc.name;
    });
    if (hoursShort(member)) {
      items.push(lang === "es"
        ? "registro de horas de este mes (" + currentHours(member) + " de " + HOURS_RULE + ")"
        : "this month’s community-engagement hours log (" + currentHours(member) + " of " + HOURS_RULE + ")");
    }
    if (member.exemption && member.exemption.type !== "none" && !member.exemption.verified) {
      items.push(lang === "es" ? "documentación de exención verificada" : "verified exemption documentation");
    }
    return items;
  }

  function draftSms(member, lang) {
    var first = member.firstName;
    var missing = missingProofList(member, lang);
    var due = member.renewalDate;
    var ask = missing.length ? missing.join("; ") : (lang === "es" ? "confirmación de que su paquete de renovación está completo" : "confirmation that your renewal packet is complete");
    if (lang === "es") {
      return "Hola " + first + ", le escribimos de Riverbend Community Health. Su renovación de Medicaid está programada para el " + due + ". Para mantener su cobertura, por favor envíe: " + ask + ". Responda a este mensaje o llame a su navegador. Este texto es un borrador de muestra; CoverKeep no envía mensajes.";
    }
    return "Hi " + first + ", this is Riverbend Community Health. Your Medicaid renewal is scheduled for " + due + ". To keep your coverage, please send: " + ask + ". Reply to this message or call your navigator. This is a sample draft; CoverKeep does not send messages.";
  }

  function draftCaseNote(member, state) {
    var status = STATUS_LABELS[member.status] || member.status;
    var missing = missingProofList(member);
    var exemption = EXEMPTIONS.filter(function (item) { return item.id === (member.exemption && member.exemption.type); })[0];
    return [
      "Case note (simulated, rule-based) for " + memberName(member) + " (" + member.medicaidId + ").",
      "Assigned to " + teamName(state, member.assignedTo) + ". Status: " + status + ". Risk " + member.riskScore + "/99.",
      "Renewal date: " + member.renewalDate + " (" + daysUntil(member.renewalDate) + " days).",
      "Current-month hours: " + currentHours(member) + " of " + HOURS_RULE + (member.workRequirementApplies ? "." : " (work requirement marked not applicable)."),
      "Exemption: " + (exemption ? exemption.label : "none") + (member.exemption && member.exemption.verified ? " — verified." : " — not verified.") + " Check your state's rules.",
      missing.length ? "Outstanding proof: " + missing.join("; ") + "." : "No outstanding proof flagged.",
      "Reason: " + member.riskReason,
      "Next step: draft a reminder that names the missing proof, log the outreach, and update the checklist when documents arrive."
    ].join(" ");
  }

  function csvEscape(value) {
    var text = String(value == null ? "" : value);
    if (/[",\n]/.test(text)) return '"' + text.replace(/"/g, '""') + '"';
    return text;
  }

  function exportCsv(state) {
    var headers = ["id", "firstName", "lastName", "phone", "email", "language", "medicaidId", "assignedTo", "renewalDate", "hoursThisMonth", "exemptionType", "coverageLost", "notes"];
    var lines = [headers.join(",")];
    state.members.forEach(function (member) {
      lines.push([
        member.id,
        member.firstName,
        member.lastName,
        member.phone,
        member.email,
        member.language,
        member.medicaidId,
        member.assignedTo,
        member.renewalDate,
        currentHours(member),
        member.exemption && member.exemption.type,
        member.coverageLost ? "yes" : "no",
        member.notes
      ].map(csvEscape).join(","));
    });
    return lines.join("\n");
  }

  function parseCsv(text) {
    var rows = [];
    var row = [];
    var cell = "";
    var quoted = false;
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (quoted) {
        if (ch === '"' && text[i + 1] === '"') {
          cell += '"';
          i++;
        } else if (ch === '"') {
          quoted = false;
        } else {
          cell += ch;
        }
      } else if (ch === '"') {
        quoted = true;
      } else if (ch === ",") {
        row.push(cell);
        cell = "";
      } else if (ch === "\n") {
        row.push(cell);
        rows.push(row);
        row = [];
        cell = "";
      } else if (ch !== "\r") {
        cell += ch;
      }
    }
    if (cell.length || row.length) {
      row.push(cell);
      rows.push(row);
    }
    return rows.filter(function (r) { return r.some(function (c) { return String(c).trim(); }); });
  }

  function importCsv(state, text) {
    var rows = parseCsv(text);
    if (rows.length < 2) throw new Error("CSV needs a header row and at least one member.");
    var headers = rows[0].map(function (h) { return h.trim(); });
    var added = 0;
    var updated = 0;
    rows.slice(1).forEach(function (cols) {
      var rec = {};
      headers.forEach(function (header, idx) { rec[header] = (cols[idx] || "").trim(); });
      if (!rec.firstName || !rec.lastName) return;
      var existing = state.members.filter(function (m) {
        return (rec.id && m.id === rec.id) || (rec.medicaidId && m.medicaidId === rec.medicaidId);
      })[0];
      if (existing) {
        existing.firstName = rec.firstName;
        existing.lastName = rec.lastName;
        existing.phone = rec.phone || existing.phone;
        existing.email = rec.email || existing.email;
        existing.language = rec.language || existing.language;
        existing.assignedTo = rec.assignedTo || existing.assignedTo;
        existing.renewalDate = rec.renewalDate || existing.renewalDate;
        existing.notes = rec.notes || existing.notes;
        existing.coverageLost = /^(yes|true|1)$/i.test(rec.coverageLost || "");
        if (rec.hoursThisMonth) existing.hoursByMonth[currentMonth()] = Number(rec.hoursThisMonth);
        if (rec.exemptionType) existing.exemption.type = rec.exemptionType;
        decorate(existing);
        updated++;
      } else {
        var created = {
          id: rec.id || ("m" + Date.now() + Math.floor(Math.random() * 99)),
          firstName: rec.firstName,
          lastName: rec.lastName,
          dob: rec.dob || "",
          phone: rec.phone || "",
          email: rec.email || "",
          language: rec.language || "English",
          medicaidId: rec.medicaidId || "",
          clinic: state.orgName,
          assignedTo: rec.assignedTo || "maya",
          renewalDate: rec.renewalDate || global.CoverKeepSeed.isoDaysFromNow(45),
          eligibilityGroup: "Adult expansion (sample)",
          workRequirementApplies: true,
          hoursByMonth: {},
          exemption: { type: rec.exemptionType || "none", notes: "Check your state's rules.", verified: false },
          documents: [
            { id: "renewal", name: "Signed renewal form", status: "pending" },
            { id: "income", name: "Proof of income or pay stubs", status: "pending" },
            { id: "hours", name: "Community-engagement hours log", status: "pending" },
            { id: "exempt", name: "Exemption documentation", status: "not_needed" },
            { id: "id", name: "Identity or residency proof if requested", status: "pending" }
          ],
          coverageLost: /^(yes|true|1)$/i.test(rec.coverageLost || ""),
          notes: rec.notes || "",
          timeline: [{ at: new Date().toISOString().slice(0, 10), type: "import", text: "Imported from CSV." }]
        };
        created.hoursByMonth[currentMonth()] = Number(rec.hoursThisMonth || 0);
        decorate(created);
        state.members.push(created);
        added++;
      }
    });
    saveState(state);
    return { added: added, updated: updated };
  }

  global.CoverKeepEngine = {
    HOURS_RULE: HOURS_RULE,
    STATUS_LABELS: STATUS_LABELS,
    STATUS_CLASS: STATUS_CLASS,
    EXEMPTIONS: EXEMPTIONS,
    loadState: loadState,
    saveState: saveState,
    resetState: resetState,
    decorate: decorate,
    daysUntil: daysUntil,
    currentHours: currentHours,
    currentMonth: currentMonth,
    pendingDocs: pendingDocs,
    hoursShort: hoursShort,
    teamName: teamName,
    memberName: memberName,
    draftSms: draftSms,
    draftCaseNote: draftCaseNote,
    exportCsv: exportCsv,
    importCsv: importCsv,
    missingProofList: function (member) { return missingProofList(member, "en"); }
  };
})(window);
