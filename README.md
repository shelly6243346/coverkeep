# CoverKeep

CoverKeep is an AI coverage-retention desk for community health centers (FQHCs), hospital financial counselors, and nonprofit benefits navigators. It helps a small team keep every member covered when Medicaid renewals and work-requirement reporting get harder.

The public site is a static product demo: HTML, CSS, and vanilla JavaScript, with no build step, backend, or API keys. The sample desk uses fictional members. Reminder drafts and case-note summaries are produced by labeled, rule-based logic — not a live model — and nothing is sent.

**CoverKeep is not legal advice.** Medicaid renewal timing, work or community-engagement rules, exemptions, and enforcement delays vary by state. Confirm current requirements with the state Medicaid agency and qualified counsel.

![CoverKeep landing page](docs/screenshot.png)

## Pain point

Starting January 1, 2027, most Medicaid expansion adults face eligibility renewals every 6 months instead of every 12 months. CMS describes Section 71107 of Public Law 119-21 as requiring the 50 states and DC to redetermine eligibility once every 6 months for the adult expansion group, beginning with renewals scheduled on or after that date. See the [CMS Section 71107 eligibility redeterminations deck](https://www.medicaid.gov/medicaid/downloads/elig-redet-section-71107-deck.pdf).

Many of the same adults are also subject to Medicaid work requirements. [KFF’s Medicaid work requirements tracker](https://www.kff.org/medicaid/medicaid-work-requirements-tracker-overview/) reports that the 2025 reconciliation law requires 44 states (including DC) to condition eligibility for ACA Medicaid expansion adults and certain 1115 waiver enrollees on meeting work requirements starting January 1, 2027, or earlier at state option. KFF also reports that CMS announced states could adopt a “hold harmless” period to delay enforcement of work requirements for up to six months, through June 30, 2027. States that adopt that period still need to verify whether individuals meet the requirements or qualify for an exclusion.

Patients lose coverage over paperwork. Clinics lose the visit and the revenue that comes with it. CoverKeep gives a navigator team one desk for renewal dates, hours logs, exemption screening, missing documents, and the next outreach draft.

## Target users

- FQHC enrollment and enabling-services teams
- Hospital financial counselors
- Nonprofit benefits navigators and community health workers who coach members through renewals

## Why it is fundable now

These are public sources, not CoverKeep metrics:

- [KFF: Tracking Implementation of the 2025 Reconciliation Law — Medicaid Work Requirements](https://www.kff.org/medicaid/medicaid-work-requirements-tracker-overview/) — state implementation of Medicaid work requirements, including hold-harmless elections.
- [CMS: Implementation of Eligibility Redeterminations, Section 71107](https://www.medicaid.gov/medicaid/downloads/elig-redet-section-71107-deck.pdf) — 6-month renewals for the adult expansion group beginning with renewals scheduled on or after January 1, 2027.
- [Center for Civic Futures awards $11 million to tackle safety-net delivery barriers with AI](https://www.centerforcivicfutures.org/resources/center-for-civic-futures-awards-11-million-to-tackle-the-toughest-barriers-in-safety-net-delivery-with-ai) — Public Benefit Innovation Fund awards for AI projects that help government and partners reduce administrative barriers in programs including Medicaid and SNAP.
- [Y Combinator Requests for Startups, Winter 2027](https://www.ycombinator.com/rfs) — includes [The $15-an-Hour Expert](https://www.ycombinator.com/rfs) (AI that helps ordinary workers do specialist work in fields such as benefits paperwork) and [Plaid for Government Benefits](https://www.ycombinator.com/rfs) (verified records so people are not rejected over a missing document; the same essay notes that starting in 2027 states must re-check millions of Medicaid enrollees every six months).

## How to run

Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8080
```

Then visit `http://127.0.0.1:8080/` and open the sample desk at `app/index.html`.

The intended GitHub Pages URL is [https://shelly6243346.github.io/coverkeep/](https://shelly6243346.github.io/coverkeep/). Paths are relative so the site works from the repository root.

Waitlist entries and sample-desk records persist in `localStorage`. Use **Reset sample data** in the app to restore the fictional roster. Do not enter real patient information.

## What the sample desk includes

- Dashboard of members by status, renewals in the next 30/60/90 days, and team workload
- Roster of about 25 fictional members with search, filters, risk score, and reason
- Member detail with renewal date, monthly hours against an 80-hour sample rule, exemption screener, document checklist, and activity timeline
- Simulated assistant that drafts English and Spanish reminders and a case-note summary, with copy-to-clipboard and simulated send only
- Urgency-sorted work queue with assign and complete actions
- Add/edit member, CSV import/export, and reset sample data

The 80-hour monthly figure is the sample desk rule used in this demo. Check your state’s rules.

## Next steps

- Replace the static waitlist with a secure intake that never stores patient data in the browser
- Connect reminder drafts to the clinic’s existing SMS or patient-portal vendor, with consent and audit logs
- Encode state-specific renewal calendars, exemption lists, and hold-harmless dates from official sources
- Add role-based access, encryption, and a BAA-ready hosting path before any real member records are used
- Publish a full privacy notice and terms to replace the current placeholders

## License and disclaimer

This repository is a product demonstration. Pricing on the marketing page is hypothetical example pricing, not an offer. CoverKeep does not determine eligibility or send messages.
