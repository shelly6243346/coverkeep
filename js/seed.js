(function (global) {
  function isoDaysFromNow(days) {
    var d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() + days);
    return d.toISOString().slice(0, 10);
  }

  function monthKey(offset) {
    var d = new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() + offset);
    return d.toISOString().slice(0, 7);
  }

  function docs(missing) {
    var all = [
      { id: "renewal", name: "Signed renewal form", status: "received" },
      { id: "income", name: "Proof of income or pay stubs", status: "received" },
      { id: "hours", name: "Community-engagement hours log", status: "received" },
      { id: "exempt", name: "Exemption documentation", status: "not_needed" },
      { id: "id", name: "Identity or residency proof if requested", status: "received" }
    ];
    (missing || []).forEach(function (id) {
      all.forEach(function (doc) {
        if (doc.id === id) doc.status = "pending";
      });
    });
    return all;
  }

  function member(partial) {
    var current = monthKey(0);
    var prior = monthKey(-1);
    var hours = {};
    hours[prior] = partial.priorHours;
    hours[current] = partial.hours;
    return {
      id: partial.id,
      firstName: partial.firstName,
      lastName: partial.lastName,
      dob: partial.dob,
      phone: partial.phone,
      email: partial.email,
      language: partial.language || "English",
      medicaidId: partial.medicaidId,
      clinic: "Riverbend Community Health",
      assignedTo: partial.assignedTo,
      renewalDate: isoDaysFromNow(partial.renewalIn),
      eligibilityGroup: "Adult expansion (sample)",
      workRequirementApplies: partial.workRequirementApplies !== false,
      hoursByMonth: hours,
      exemption: partial.exemption || { type: "none", notes: "", verified: false },
      documents: docs(partial.missingDocs),
      coverageLost: !!partial.coverageLost,
      notes: partial.notes || "",
      timeline: partial.timeline || [
        { at: isoDaysFromNow(-12), type: "intake", text: "Added to the Riverbend sample roster." }
      ]
    };
  }

  function createSeed() {
    var members = [
      member({ id: "m01", firstName: "Elena", lastName: "Vasquez", dob: "1994-03-12", phone: "555-0142", email: "elena.vasquez@example.test", language: "Spanish", medicaidId: "RB-10041", assignedTo: "luis", renewalIn: 18, hours: 62, priorHours: 84, missingDocs: ["hours"], notes: "Works two restaurant shifts; hours log incomplete for this month." }),
      member({ id: "m02", firstName: "Marcus", lastName: "Hale", dob: "1988-11-02", phone: "555-0198", email: "marcus.hale@example.test", medicaidId: "RB-10042", assignedTo: "maya", renewalIn: 110, hours: 96, priorHours: 90 }),
      member({ id: "m03", firstName: "Priya", lastName: "Shah", dob: "1991-07-22", phone: "555-0114", email: "priya.shah@example.test", medicaidId: "RB-10043", assignedTo: "aisha", renewalIn: 27, hours: 88, priorHours: 80, missingDocs: ["income"], notes: "Changed jobs; new pay stubs not yet uploaded." }),
      member({ id: "m04", firstName: "James", lastName: "Okonkwo", dob: "1985-01-19", phone: "555-0160", email: "james.okonkwo@example.test", medicaidId: "RB-10044", assignedTo: "maya", renewalIn: 41, hours: 82, priorHours: 86, missingDocs: ["renewal"] }),
      member({ id: "m05", firstName: "Sofia", lastName: "Ramirez", dob: "1996-09-08", phone: "555-0133", email: "sofia.ramirez@example.test", language: "Spanish", medicaidId: "RB-10045", assignedTo: "luis", renewalIn: 11, hours: 40, priorHours: 70, missingDocs: ["hours", "income"], notes: "No reply to last outreach. Renewal packet still open." }),
      member({ id: "m06", firstName: "David", lastName: "Nguyen", dob: "1990-04-30", phone: "555-0177", email: "david.nguyen@example.test", medicaidId: "RB-10046", assignedTo: "jordan", renewalIn: -6, hours: 20, priorHours: 44, missingDocs: ["renewal", "hours"], coverageLost: true, notes: "Coverage ended after the renewal packet was not returned. Reapplication in progress." }),
      member({ id: "m07", firstName: "Amina", lastName: "Yusuf", dob: "1993-12-01", phone: "555-0181", email: "amina.yusuf@example.test", medicaidId: "RB-10047", assignedTo: "aisha", renewalIn: 74, hours: 0, priorHours: 0, workRequirementApplies: false, exemption: { type: "pregnant", notes: "Prenatal care at Riverbend. Check your state's rules.", verified: true } }),
      member({ id: "m08", firstName: "Robert", lastName: "Klein", dob: "1979-06-14", phone: "555-0109", email: "robert.klein@example.test", medicaidId: "RB-10048", assignedTo: "jordan", renewalIn: 33, hours: 51, priorHours: 60, missingDocs: ["hours"] }),
      member({ id: "m09", firstName: "Lucia", lastName: "Morales", dob: "1987-08-25", phone: "555-0155", email: "lucia.morales@example.test", language: "Spanish", medicaidId: "RB-10049", assignedTo: "luis", renewalIn: 52, hours: 80, priorHours: 78, missingDocs: ["id"] }),
      member({ id: "m10", firstName: "Andre", lastName: "Brooks", dob: "1992-02-17", phone: "555-0126", email: "andre.brooks@example.test", medicaidId: "RB-10050", assignedTo: "maya", renewalIn: 58, hours: 91, priorHours: 88 }),
      member({ id: "m11", firstName: "Hannah", lastName: "Cho", dob: "1998-10-03", phone: "555-0191", email: "hannah.cho@example.test", medicaidId: "RB-10051", assignedTo: "aisha", renewalIn: 9, hours: 28, priorHours: 36, missingDocs: ["hours", "renewal"], notes: "Student schedule changed; exemption not yet screened." }),
      member({ id: "m12", firstName: "Omar", lastName: "Farouk", dob: "1984-05-21", phone: "555-0148", email: "omar.farouk@example.test", medicaidId: "RB-10052", assignedTo: "maya", renewalIn: 96, hours: 12, priorHours: 10, workRequirementApplies: false, exemption: { type: "snap_tanf", notes: "Reports meeting SNAP work rules. Check your state's rules.", verified: true } }),
      member({ id: "m13", firstName: "Grace", lastName: "Whitaker", dob: "1989-01-07", phone: "555-0166", email: "grace.whitaker@example.test", medicaidId: "RB-10053", assignedTo: "jordan", renewalIn: 46, hours: 44, priorHours: 50, missingDocs: ["hours"] }),
      member({ id: "m14", firstName: "Carlos", lastName: "Mendez", dob: "1995-11-29", phone: "555-0139", email: "carlos.mendez@example.test", language: "Spanish", medicaidId: "RB-10054", assignedTo: "luis", renewalIn: 21, hours: 86, priorHours: 82, missingDocs: ["income", "renewal"] }),
      member({ id: "m15", firstName: "Naomi", lastName: "Berger", dob: "1982-03-16", phone: "555-0188", email: "naomi.berger@example.test", medicaidId: "RB-10055", assignedTo: "aisha", renewalIn: 44, hours: 80, priorHours: 84, notes: "Packet is complete; renewal window opens this month." }),
      member({ id: "m16", firstName: "Isaiah", lastName: "Grant", dob: "1997-07-11", phone: "555-0112", email: "isaiah.grant@example.test", medicaidId: "RB-10056", assignedTo: "jordan", renewalIn: 14, hours: 18, priorHours: 22, missingDocs: ["hours", "income"], notes: "Seasonal warehouse hours dropped this month." }),
      member({ id: "m17", firstName: "Mei", lastName: "Lin", dob: "2001-09-04", phone: "555-0172", email: "mei.lin@example.test", medicaidId: "RB-10057", assignedTo: "maya", renewalIn: 88, hours: 16, priorHours: 12, workRequirementApplies: false, exemption: { type: "student", notes: "Enrolled at least half-time. Check your state's rules.", verified: true } }),
      member({ id: "m18", firstName: "Fatima", lastName: "Al-Hassan", dob: "1986-12-19", phone: "555-0150", email: "fatima.alhassan@example.test", medicaidId: "RB-10058", assignedTo: "aisha", renewalIn: -2, hours: 8, priorHours: 30, missingDocs: ["renewal", "income"], coverageLost: true }),
      member({ id: "m19", firstName: "Tyler", lastName: "Jensen", dob: "1993-04-02", phone: "555-0194", email: "tyler.jensen@example.test", medicaidId: "RB-10059", assignedTo: "jordan", renewalIn: 39, hours: 55, priorHours: 61, missingDocs: ["hours"] }),
      member({ id: "m20", firstName: "Rosa", lastName: "Delgado", dob: "1990-08-13", phone: "555-0121", email: "rosa.delgado@example.test", language: "Spanish", medicaidId: "RB-10060", assignedTo: "luis", renewalIn: 25, hours: 80, priorHours: 80, missingDocs: ["renewal"] }),
      member({ id: "m21", firstName: "Benjamin", lastName: "Cole", dob: "1981-10-27", phone: "555-0163", email: "benjamin.cole@example.test", medicaidId: "RB-10061", assignedTo: "maya", renewalIn: 120, hours: 6, priorHours: 4, workRequirementApplies: false, exemption: { type: "caregiver", notes: "Primary caregiver of a child under 6. Check your state's rules.", verified: true } }),
      member({ id: "m22", firstName: "Keisha", lastName: "Ward", dob: "1994-06-06", phone: "555-0184", email: "keisha.ward@example.test", medicaidId: "RB-10062", assignedTo: "aisha", renewalIn: 51, hours: 83, priorHours: 80, notes: "Hours and documents are current; schedule the renewal reminder." }),
      member({ id: "m23", firstName: "Pavel", lastName: "Novak", dob: "1978-02-09", phone: "555-0104", email: "pavel.novak@example.test", medicaidId: "RB-10063", assignedTo: "jordan", renewalIn: 7, hours: 33, priorHours: 40, missingDocs: ["hours", "exempt"], exemption: { type: "medically_frail", notes: "Clinic note requested; not yet verified. Check your state's rules.", verified: false } }),
      member({ id: "m24", firstName: "Jasmine", lastName: "Ortiz", dob: "1999-05-18", phone: "555-0130", email: "jasmine.ortiz@example.test", language: "Spanish", medicaidId: "RB-10064", assignedTo: "luis", renewalIn: 36, hours: 47, priorHours: 52, missingDocs: ["hours"] }),
      member({ id: "m25", firstName: "Henry", lastName: "Walsh", dob: "1975-01-23", phone: "555-0175", email: "henry.walsh@example.test", medicaidId: "RB-10065", assignedTo: "maya", renewalIn: 102, hours: 0, priorHours: 0, workRequirementApplies: false, exemption: { type: "medically_frail", notes: "Documented serious medical condition. Check your state's rules.", verified: true } })
    ];

    var tasks = [
      { id: "t01", memberId: "m05", title: "Call Sofia Ramirez about missing pay stubs and hours", assignedTo: "luis", dueIn: 1, done: false },
      { id: "t02", memberId: "m11", title: "Screen Hannah Cho for a student exemption", assignedTo: "aisha", dueIn: 1, done: false },
      { id: "t03", memberId: "m23", title: "Collect Pavel Novak exemption documentation", assignedTo: "jordan", dueIn: 2, done: false },
      { id: "t04", memberId: "m16", title: "Help Isaiah Grant log January hours", assignedTo: "jordan", dueIn: 2, done: false },
      { id: "t05", memberId: "m06", title: "Start David Nguyen reapplication packet", assignedTo: "maya", dueIn: 0, done: false },
      { id: "t06", memberId: "m03", title: "Request Priya Shah new-job pay stubs", assignedTo: "aisha", dueIn: 4, done: false },
      { id: "t07", memberId: "m01", title: "Follow up with Elena Vasquez on hours log", assignedTo: "luis", dueIn: 3, done: false },
      { id: "t08", memberId: "m18", title: "Confirm Fatima Al-Hassan coverage-loss notice", assignedTo: "aisha", dueIn: 0, done: false },
      { id: "t09", memberId: "m14", title: "Collect Carlos Mendez renewal signature", assignedTo: "luis", dueIn: 5, done: false },
      { id: "t10", memberId: "m02", title: "Quarterly check-in with Marcus Hale", assignedTo: "maya", dueIn: 20, done: true }
    ].map(function (task) {
      task.dueDate = isoDaysFromNow(task.dueIn);
      delete task.dueIn;
      return task;
    });

    return {
      orgName: "Riverbend Community Health",
      team: [
        { id: "maya", name: "Maya Chen", role: "Lead navigator" },
        { id: "luis", name: "Luis Ortega", role: "Benefits navigator" },
        { id: "aisha", name: "Aisha Rahman", role: "Financial counselor" },
        { id: "jordan", name: "Jordan Hale", role: "Outreach coordinator" }
      ],
      members: members,
      tasks: tasks
    };
  }

  global.CoverKeepSeed = { createSeed: createSeed, monthKey: monthKey, isoDaysFromNow: isoDaysFromNow };
})(window);
