#!/usr/bin/env python3
"""Produce the November 2026 edition of the permanent project history PDF.

New monthly editions are intentionally prepared only when the project owner supplies updates.
"""
import subprocess
import json
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.pagesizes import A4
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, PageBreak, Table, TableStyle,
    KeepTogether, HRFlowable
)

OUTPUT = Path("public/docs/Client-Engagement-Development-History.pdf")
REPORT_THROUGH = datetime.now(timezone.utc).strftime("%Y-%m-%d")  # Include all commits through the generation date.
OUTPUT.parent.mkdir(parents=True, exist_ok=True)
NAVY = colors.HexColor("#14334E")
BLUE = colors.HexColor("#275A7E")
INK = colors.HexColor("#203244")
MUTED = colors.HexColor("#526578")
LINE = colors.HexColor("#DAE5EC")
PALE = colors.HexColor("#EEF5FA")
GOLD = colors.HexColor("#D7B46A")
GREEN = colors.HexColor("#B6DDCD")
PAPER = colors.white

# Narrative milestones are sourced from documented project planning/discussions
# and current repository notes. They are not inferred from commit timestamps.
# Explicit status avoids confusing earlier concepts with completed production work.
MILESTONES = [
    {
        "month": "May 2026",
        "stage": "Concept and funding submission",
        "tone": "#DCE9F6",
        "points": [
            "Established the sector-led concept for appointment engagement, reminders, no-show follow-up, welfare contact, feedback and reporting.",
            "Prepared a visual blueprint describing the intended client journey and practitioner workflow.",
            "The early blueprint was a concept mock-up rather than operational software."
        ],
        "source": "Project concept blueprint and grant-submission discussions."
    },
    {
        "month": "August 2026",
        "stage": "Grant and delivery scope",
        "tone": "#F6E6C8",
        "points": [
            "The FCIF Innovation Seed project was confirmed as funded, supporting a sector-led Client Engagement System pilot.",
            "Scoped controlled booking pathways, client communications, no-show capture, welfare follow-up, evaluation and engagement reporting.",
            "Documented the approach to testing and refinement, privacy, governance and future Microsoft/IT integration.",
            "Identified the intended initial service regions: Goulburn, Albury and Wagga."
        ],
        "source": "FCIF scope planning, project discussions and project roadmap."
    },
    {
        "month": "September 2026",
        "stage": "Technology choices and workflow design",
        "tone": "#D9EFD9",
        "points": [
            "Explored free online development tools and selected a custom web-application approach for the prototype.",
            "Documented a React/TypeScript direction, retaining Outlook, SMS and authentication as future approved integrations.",
            "Refined the relationship between Dashboard, Bookings, Pending, Confirmed, Welfare and Reporting.",
            "Adopted a staged approach: build, test, refine, review with IT and connect production services."
        ],
        "source": "Technical approach and scope documents dated September 2026."
    },
    {
        "month": "October 2026",
        "stage": "Repository build and detailed interaction design",
        "tone": "#DFE6F8",
        "points": [
            "Established the private GitHub/Codespaces build and developed the React/TypeScript application through iterative page-by-page refinement.",
            "Expanded Dashboard navigation, appointment status views, configurable layouts and staff-friendly actions.",
            "Developed 90-minute self-booking availability, day/week views, booking caps and controlled slot release.",
            "Refined Pending-to-Confirmed workflows, no-show reasons, cancellations, rebooking and client-level Welfare/Safety history.",
            "Added SMS communication views, reminders, feedback concepts, reporting views and detailed IT Notes.",
            "Prioritised accessibility and reduced repetitive mouse travel, scrolling and unnecessary clicks."
        ],
        "source": "GitHub history, October development discussions and IT Notes."
    },
    {
        "month": "November 2026",
        "stage": "Engagement workflows, reporting and final prototype refinement",
        "tone": "#E9DCF3",
        "points": [
            "Aligned the Bookings, Pending, Confirmed and Welfare screens with consistent, compact action controls, contextual menus and accessible visual feedback.",
            "Distinguished Pending Rebook (records a no-show before a replacement appointment) from Confirmed Book Next (a new session following attendance).",
            "Refined staff-reviewed welfare SMS drafts, no-show to welfare follow-up, safety flags, rebooking and configurable welfare rebooking windows; SMS remains simulated.",
            "Expanded Self-Booking Portal availability, staff-released 90-minute slots, booking caps, duplicate active-appointment checks and reversible client access restrictions.",
            "Added separate self-booking Client Engagement and Slot Availability/Usage reports, accessible from the portal and central Reporting, with day/week/month ranges, multi-select filters, release/withdrawal history and CSV exports.",
            "Introduced board-oriented, print-to-PDF self-booking summaries with executive commentary, outcome visualisations, definitions and aggregate-only data.",
            "Continued refining dashboard navigation, Settings, report consistency and client journey integrity; reviewed booking and slot measurement definitions to avoid misleading utilisation totals.",
            "Codespaces Vite started successfully, but a forwarded-port HTTP 404 was reported; the latest production build and integrated tests have not been independently verified.",
            "Reconfirmed that real SMS, Outlook/Graph, Microsoft Entra ID, secure shared records, audit controls and cross-device restrictions need IT integration before live deployment.",
            "Maintained an in-application Development History viewer and a repeatable Git-based PDF publication workflow.",
            "11 November: Reworked Appointments & Attendance reports into a board-facing, one-page A4 executive summary with supporting Detailed Register, Visual Charts and Pictograph print views.",
            "Made summary totals reconcile: finalised appointments equal Attended plus No Shows; client/service cancellations and elapsed Pending bookings count as No Shows, and elapsed Confirmed bookings are provisionally Attended unless overridden. These are reporting projections, not automatic updates to live booking statuses.",
            "Simplified board-facing language and separated the attendance rate explanation from the principal figures; internal PDF links lead to underlying supporting sections.",
            "Separated Overview board reporting from independent Pending, Confirmed, Self-Booking Portal, Client Sessions and Attendance Outcomes registers. Removed Pending and Confirmed from the optional Overview PDF sections and retained self-booking, service cancellation and client session supplementary breakdowns.",
            "Continued user-led layout review and first-page A4 print styling. GitHub commits record the changes; print layout and the final integrated build still require independent verification.",
            "13 November: Simplified Appointments and Self-Booking navigation into Overview, Comparison and More; restored optional Feedback, Safety and Client Sessions in executive PDF reporting.",
            "13 November: Reworked Self-Booking Slot Availability/Usage summaries into four compact headline measures, separate withdrawal and client-cancellation detail, and clarified that the demo's slot owner is one user until authenticated scoping is implemented.",
            "16 November: Expanded board-facing reports for No-Show, Welfare, Safety, Communication and Feedback; improved reconciliation of welfare SMS, client responses, rebookings, feedback ratings and self-booking charts/pictographs.",
            "16 November: Standardised Reporting Period, Site and Staff headings throughout shared PDFs, Appointments, Self-Booking, Client Journey and booking-source comparisons; single-site/staff register columns can be hidden while All Sites/All Staff retain record-level attribution.",
            "Refined the No-Show executive report around original no-shows, the count after verified rebookings, welfare SMS checks and client re-engagement; added concise figure-dependent commentary, portrait charts or pictographs, and linked detailed registers.",
            "Updated Welfare & Re-engagement print registers with a short latest-comment preview and a See comments link to a separate dated, client-named full-comments appendix.",
            "Simplified the Safety PDF to two side-by-side executive figures (Safety Flags and Incident Reports), a Safety Flags Register and a conditional Incident Reports Register shown only if incident-link flags exist; no verified incident files are implied.",
            "Simplified the Feedback PDF executive summary to Feedback Sent and Feedback Received, with the calculated average star rating displayed prominently beneath; removed overlapping inbound-SMS-reply measures from that executive summary while preserving detailed feedback records and optional client pages.",
            "18 November: Released editable Dashboard quick links (CDS, FCA Toolkit, FCAN, FC Authority and WDO) with an add/edit/remove control and a ten-link limit; placed the links in a compact separate Quick Links row.",
            "18 November: Updated Dashboard shortcuts to emerald Book Now and gold Create SMS icon pills, replacing the descriptive subtitle and retaining compact primary actions.",
            "18 November: Refined Settings card styling selectively: sky blue for People & Access and Self-Booking Portal, subtle glitter gold for Communication, with grab-hand interactions while retaining the other card colours.",
            "18 November: Published Settings and Reporting IT Notes PDFs inside their respective IT Notes panels and retained a separate Development History PDF viewer and updated Git-based publication process.",
            "18 November: Added a saved sidebar view selector, then compared Classic and Sass designs; restored original Classic navigation while retaining the revised understated navy Sass tiles. Interim design experiments were superseded rather than counted as separate delivered features.",
            "18 November: Reconciled Codespaces local Git work and GitHub changes through commits, rebases and one resolved Dashboard merge conflict, preserving ongoing prototype work.",
            "These November updates are repository-level prototype changes only; no production SMS, authentication, Outlook integration, successful end-to-end build or visual PDF verification is claimed."
        ],
        "source": "November 2026 GitHub commits, application components and project decisions; features described as prototype functionality."
    },
]

def run_git(*args):
    return subprocess.run(
        ["git", *args], check=True, capture_output=True,
        text=True, errors="replace"
    ).stdout.strip()

raw = run_git(
    "log", "--all", f"--until={REPORT_THROUGH}T23:59:59", "--date=short",
    "--pretty=format:@@COMMIT@@%h%x09%ad%x09%s"
)
if not raw:
    raise SystemExit("No Git history is available; refusing to create an empty report.")

commits = []
seen_shas = set()
for piece in raw.split("@@COMMIT@@"):
    piece = piece.strip()
    if not piece:
        continue
    lines = piece.splitlines()
    head = lines[0].split("\t", 2)
    if len(head) != 3:
        continue
    # Each Git SHA is counted once, including when --all finds multiple refs.
    if head[0] in seen_shas:
        continue
    seen_shas.add(head[0])
    commits.append({"sha":head[0], "date":head[1], "subject":head[2]})
if not commits:
    raise SystemExit("Could not parse Git commit history.")

counts = Counter(c["date"][:7] for c in commits)
year_month = lambda key: datetime.strptime(key, "%Y-%m").strftime("%B %Y")
months = sorted(counts)
generated = datetime.now(timezone.utc).strftime("%d %B %Y")
first_date = min(c["date"] for c in commits)
last_date = max(c["date"] for c in commits)

doc = SimpleDocTemplate(
    str(OUTPUT), pagesize=A4, rightMargin=45, leftMargin=45,
    topMargin=62, bottomMargin=52, title="Client Engagement System | Development Record",
    author="Ron Sharma | Project Developer"
)
WIDTH = A4[0] - 90

styles = {
    "eyebrow": ParagraphStyle("eyebrow", fontName="Helvetica-Bold",
        fontSize=9, leading=12, textColor=BLUE, tracking=1.5, spaceAfter=10),
    "hero": ParagraphStyle("hero", fontName="Helvetica-Bold",
        fontSize=28, leading=34, textColor=NAVY, spaceAfter=12),
    "subhero": ParagraphStyle("subhero", fontName="Helvetica",
        fontSize=12, leading=18, textColor=MUTED, spaceAfter=18),
    "section": ParagraphStyle("section", fontName="Helvetica-Bold",
        fontSize=16, leading=20, textColor=NAVY, spaceBefore=6, spaceAfter=12),
    "month": ParagraphStyle("month", fontName="Helvetica-Bold",
        fontSize=13.2, leading=17, textColor=NAVY, spaceAfter=3),
    "stage": ParagraphStyle("stage", fontName="Helvetica",
        fontSize=9.5, leading=13, textColor=BLUE, spaceAfter=10),
    "body": ParagraphStyle("body", fontName="Helvetica",
        fontSize=9.1, leading=14, textColor=INK, spaceAfter=7),
    "small": ParagraphStyle("small", fontName="Helvetica",
        fontSize=8, leading=12, textColor=MUTED, spaceAfter=5),
    "metric": ParagraphStyle("metric", fontName="Helvetica-Bold",
        fontSize=20, leading=24, textColor=NAVY, alignment=TA_CENTER),
    "metriclabel": ParagraphStyle("metriclabel", fontName="Helvetica",
        fontSize=8.2, leading=12, textColor=MUTED, alignment=TA_CENTER),
    "commit": ParagraphStyle("commit", fontName="Helvetica-Bold",
        fontSize=9, leading=13, textColor=BLUE, spaceAfter=3, wordWrap="CJK"),
    "stat": ParagraphStyle("stat", fontName="Courier",
        fontSize=7.1, leading=10, textColor=MUTED, leftIndent=12, wordWrap="CJK"),
}

def para(value, style="body"):
    return Paragraph(escape(str(value)), styles[style])

def list_point(value):
    return Paragraph('<font color="#275A7E"><b>&#8226;</b></font>  ' + escape(value), styles["body"])

def month_card(item):
    elements = [
        para(item["month"], "month"),
        para(item["stage"], "stage"),
    ]
    elements.extend(list_point(point) for point in item["points"])
    elements.append(Spacer(1, 3))
    elements.append(para("Evidence: " + item["source"], "small"))
    # Use separate table rows so lengthy monthly histories can flow over pages.
    # A single cell containing every bullet cannot split and caused LayoutError.
    rows = [[elements[0]], [elements[1]]]
    rows.extend([[paragraph] for paragraph in elements[2:]])
    panel = Table(rows, colWidths=[WIDTH], repeatRows=2, hAlign="LEFT", splitByRow=1)
    panel.setStyle(TableStyle([
        ("BACKGROUND",(0,0),(-1,-1),colors.HexColor(item["tone"])),
        ("BOX",(0,0),(-1,-1),0.6,LINE),
        ("LINEBELOW",(0,-1),(-1,-1),0.6,LINE),
        ("LEFTPADDING",(0,0),(-1,-1),16),
        ("RIGHTPADDING",(0,0),(-1,-1),16),
        ("TOPPADDING",(0,0),(-1,-1),2),
        ("BOTTOMPADDING",(0,0),(-1,-1),2),
        ("TOPPADDING",(0,0),(-1,0),14),
        ("BOTTOMPADDING",(0,-1),(-1,-1),12),
    ]))
    return panel

story = [
    Spacer(1, 48),
    para("FINANCIAL COUNSELLING | SECTOR-LED SOFTWARE", "eyebrow"),
    para("Client Engagement\nSystem", "hero"),
    para("NOVEMBER 2026 EDITION | UPDATED " + datetime.strptime(REPORT_THROUGH, "%Y-%m-%d").strftime("%d %B %Y").upper(), "subhero"),
    para("Project Developer: Ron Sharma", "body"),
    HRFlowable(width="100%", thickness=3, color=GOLD, spaceAfter=25),
]
metrics = [
    [para(str(len(commits)), "metric"), para(str(len(months)), "metric"), para(last_date, "metric")],
    [para("Unique Git commits", "metriclabel"), para("Active Git months", "metriclabel"), para("Latest recorded commit", "metriclabel")]
]
metric_table = Table(metrics, colWidths=[WIDTH/3]*3, rowHeights=[33,25])
metric_table.setStyle(TableStyle([
    ("BACKGROUND",(0,0),(-1,-1),PALE),
    ("BOX",(0,0),(-1,-1),0.5,LINE),
    ("LINEBEFORE",(1,0),(1,-1),0.5,LINE),
    ("LINEBEFORE",(2,0),(2,-1),0.5,LINE),
    ("VALIGN",(0,0),(-1,-1),"MIDDLE"),
]))
story.extend([
    metric_table,Spacer(1,28),
    para("PROJECT RECORD", "section"),
    para("Prepared for sector project review, implementation planning and future IT handover. "
         "The monthly milestones describe the wider project development and decisions. "
         "The GitHub software history in this report records only changes saved to the "
         "software repository. It does not cover every meeting, discussion, design decision "
         "or project activity completed outside GitHub."),
    para("Edition: Updated " + datetime.strptime(REPORT_THROUGH, "%Y-%m-%d").strftime("%-d %B %Y") + " | Available Git history: " + first_date + " to " + last_date +
         " | Generated: " + generated + " (UTC)", "small"),
    Spacer(1,11),
    para("READING THIS DOCUMENT", "eyebrow"),
    para("01  Monthly milestones - key decisions, scope changes and development themes."),
    para("02  Repository activity - month-by-month Git commit counts through " + REPORT_THROUGH + "."),
    para("03  Software change summary - grouped by topic and month; repeated changes are not listed twice."),
    Spacer(1,15),
    para("Implementation status", "section"),
    para("The current React/TypeScript application is a working prototype using fictional and "
         "browser-local records. It demonstrates controlled self-booking, engagement follow-up, "
         "staff-managed portal restrictions, and operational/board-oriented reports. "
         "Browser-only identity matching cannot reliably prevent cross-device duplicate bookings. "
         "Outlook, real SMS delivery, Microsoft Entra ID and shared production storage remain "
         "subject to approved integrations, security review and end-to-end testing."),
    PageBreak(),
    para("MONTH-BY-MONTH DEVELOPMENT", "eyebrow"),
    para("Milestones and project decisions", "section"),
    para("This editorial timeline records major scope decisions and design work discussed or "
         "documented during the project. Months without verified material are not invented. "
         "Milestone dates do not imply that software was deployed in that month.", "small"),
    Spacer(1,12),
])
for i, milestone in enumerate(MILESTONES):
    story.append(month_card(milestone))
    story.append(Spacer(1,14))
story.extend([
    Spacer(1,12), para("Outstanding delivery priorities", "section"),
    para("Run the full TypeScript/Vite production build and resolve any compiler/runtime issues; "
         "verify Self-Booking active-appointment rules, identity matching and access restoration; "
         "reconcile booking outcomes with released-slot histories; test all day/week/month and "
         "multi-select reports plus board PDF printing; test complete Pending, Confirmed and Welfare "
         "journeys; resolve the Codespaces forwarded-preview issue; then agree security, privacy, "
         "accessibility, integration and acceptance criteria with IT."),
    PageBreak(),
    para("PROJECT DELIVERY", "eyebrow"),
    para("Challenges in GitHub", "section"),
    para("This section documents practical difficulties encountered while developing the "
         "software prototype in GitHub and Codespaces, alongside the corresponding "
         "troubleshooting and corrective work. The dated examples are supported by "
         "repository commit descriptions. The free-tier limitation is a reported "
         "working constraint rather than a GitHub technical defect.", "small"),
    Spacer(1,10),
    para("Code entry and application-running errors", "month"),
    para("Incorrect JSX syntax and punctuation affected the application build. Repository "
         "corrections include a missing Dashboard JSX brace and Welfare/Reporting IT Notes "
         "parsing commas (20 October), plus a Confirmed Bookings JSX expression "
         "(25 October 2026). Troubleshooting involved locating faulty source code and "
         "correcting it before continuing the build."),
    para("Unexpected changes and restoration work", "month"),
    para("Some edits disrupted established design or behaviour, requiring rework. "
         "Recorded examples include restoration of Dashboard Hide Section actions "
         "(20 October), the original booking slot picker (25 October), login tree "
         "background artwork (23-26 October), and visible Pending booking actions "
         "(6 November). These revisions created additional development and review work."),
    para("Codespaces preview and software access", "month"),
    para("Development preview issues required Vite port troubleshooting "
         "(21 October). In November, the development server reported ready on port 5173 "
         "while the forwarded Codespaces URL returned HTTP 404. The preview fault was "
         "not confirmed as an application-code defect, and a complete current build "
         "has not yet been independently established."),
    para("Git synchronisation, merges and change preservation", "month"),
    para("Concurrent local Codespaces edits and repository updates resulted in divergent "
         "histories, rejected pushes and interrupted merge operations. Merge activity "
         "is recorded on 25 October and 6 November. Non-destructive merges and stashes "
         "were used to protect working changes while integrating updates. The records "
         "do not establish that data was permanently lost."),
    para("Data handling and workflow corrections", "month"),
    para("Corrections addressed client import parsing of text, tabs and dates of birth "
         "(27 October), duplicated client journey rebooking events (20 October), "
         "booking state/date handling (14 October), and restoration of Dashboard "
         "scroll position after an appointment view (6 November). These are "
         "documented software fixes, not proof of lost client records."),
    para("Limited use of free development tools and AI assistance", "month"),
    para("Free-tier usage limits affected the continuity of some development and "
         "troubleshooting sessions. This is noted as a project-reported resource "
         "constraint; it is not independently established by the commit log. "
         "Work was progressed incrementally and recorded in the repository."),
    Spacer(1,12),
    PageBreak(),
    para("REPOSITORY ACTIVITY", "eyebrow"),
    para("Understanding the GitHub history", "section"),
    para("A repository is the GitHub project folder that stores software files and records "
         "of changes. A commit is a saved checkpoint of changes, usually with a short description "
         "of what was updated. A single commit might contain a small design adjustment or "
         "several related changes. The table below gives the date and the main wording for "
         "each saved change, without technical file-by-file statistics."),
    para("The GitHub history covers only software changes recorded in the repository; "
         "the wider project work is described in the monthly milestones above."),
    Spacer(1,10),
    para("Git commits by month", "section"),
    para("This is a dated November 2026 edition, not a live feed. These counts reflect commits reachable from all Git references available to the "
         "generation workflow.", "small")
])
activity = [[para("MONTH", "eyebrow"),para("COMMITS", "eyebrow")]]
for key in reversed(months):
    activity.append([para(year_month(key), "body"),para(str(counts[key]), "body")])
t = Table(activity,colWidths=[WIDTH*.72,WIDTH*.28],repeatRows=1)
t.setStyle(TableStyle([
    ("BACKGROUND",(0,0),(-1,0),PALE),
    ("ROWBACKGROUNDS",(0,1),(-1,-1),[PAPER,colors.HexColor("#F8FAFC")]),
    ("LINEBELOW",(0,0),(-1,-1),.4,LINE),
    ("TOPPADDING",(0,0),(-1,-1),7),
    ("BOTTOMPADDING",(0,0),(-1,-1),7),
    ("LEFTPADDING",(0,0),(-1,-1),10)
]))
# Group the PDF by substantive software work rather than listing hundreds of
# overlapping commits. Full dated SHA-level history remains in IT Software Strategy.
import re

TOPICS = [
    ("Dashboard and staff shortcuts", ("dashboard", "quick link", "shortcut", "book now", "create sms")),
    ("Booking and attendance workflows", ("booking", "pending", "confirmed", "appointment", "attendance", "rebook")),
    ("Self-booking portal and available slots", ("self-booking", "slot", "availability", "portal", "capacity")),
    ("Welfare, no-show and safety", ("welfare", "no-show", "no show", "safety", "incident")),
    ("Communication and client feedback", ("communication", "sms", "feedback", "message", "email")),
    ("Reports, charts and PDF outputs", ("report", "chart", "pictograph", "pdf", "print", "export")),
    ("Settings, navigation and appearance", ("settings", "sidebar", "sass view", "classic view", "theme", "colour", "color", "login")),
    ("IT documentation and project history", ("it notes", "handover", "history", "documentation", "workflow")),
    ("Development and Git corrections", ("git", "merge", "rebase", "conflict", "fix", "restore", "build", "vite", "syntax")),
]

def change_topic(message):
    lower = message.lower()
    for label, hints in TOPICS:
        if any(hint in lower for hint in hints):
            return label
    return "Other prototype refinements"

def normalize_change(message):
    # Similar descriptions repeated across commits are one PDF summary entry;
    # the underlying unique SHAs are still preserved in the in-app log.
    return re.sub(r"[^a-z0-9]+", " ", message.lower()).strip()

grouped = {}
for item in commits:
    group = grouped.setdefault(item["date"][:7], {})
    topic = change_topic(item["subject"])
    entry = group.setdefault(topic, {"commits": 0, "descriptions": set(), "latest": item["date"]})
    entry["commits"] += 1
    entry["descriptions"].add(normalize_change(item["subject"]))
    if item["date"] > entry["latest"]:
        entry["latest"] = item["date"]

story.extend([
    t, Spacer(1,25),
    para("SOFTWARE DEVELOPMENT SUMMARY", "eyebrow"),
    para("Consolidated GitHub changes", "section"),
    para("Related commits are combined under one topic for each month. Repeated commit "
         "descriptions are not reproduced as separate narrative items. The totals above "
         "are distinct Git checkpoints, not a count of features. The full dated, searchable "
         "commit register is retained in Settings > IT Software Strategy > Development History.", "small"),
    Spacer(1,10),
])
for month in reversed(months):
    story.append(para(year_month(month), "month"))
    summary_rows = [[para("WORKSTREAM", "eyebrow"), para("SUMMARY / ACTIVITY", "eyebrow")]]
    topics = sorted(grouped.get(month, {}).items(), key=lambda entry: (-entry[1]["commits"], entry[0]))
    for label, entry in topics:
        detail = (str(entry["commits"]) + " unique Git checkpoints; " +
                  str(len(entry["descriptions"])) + " distinct change descriptions. " +
                  "Last recorded " + entry["latest"] + ".")
        summary_rows.append([para(label, "body"), para(detail, "small")])
    summary_table = Table(summary_rows, colWidths=[WIDTH*.45, WIDTH*.55],
                          repeatRows=1, hAlign="LEFT")
    summary_table.setStyle(TableStyle([
        ("BACKGROUND", (0,0), (-1,0), PALE),
        ("ROWBACKGROUNDS", (0,1), (-1,-1), [PAPER, colors.HexColor("#F8FAFC")]),
        ("LINEBELOW", (0,0), (-1,-1), .45, LINE),
        ("VALIGN", (0,0), (-1,-1), "TOP"),
        ("LEFTPADDING", (0,0), (-1,-1), 9),
        ("RIGHTPADDING", (0,0), (-1,-1), 9),
        ("TOPPADDING", (0,0), (-1,-1), 6),
        ("BOTTOMPADDING", (0,0), (-1,-1), 6),
    ]))
    story.append(summary_table)
    story.append(Spacer(1,14))
story.append(para("Editorial note: Commit topics are based on commit descriptions and "
                  "may include iterative changes later revised or reverted. The monthly "
                  "milestones above describe retained decisions; topic counts do not claim "
                  "that all checkpoints represent separate completed features.", "small"))

def decorate(canvas, document):
    canvas.saveState()
    w,h=A4
    canvas.setFillColor(NAVY)
    canvas.rect(0,h-13,w,13,fill=1,stroke=0)
    canvas.setStrokeColor(LINE)
    canvas.line(45,h-46,w-45,h-46)
    canvas.line(45,43,w-45,43)
    canvas.setFont("Helvetica-Bold",8)
    canvas.setFillColor(BLUE)
    canvas.drawString(45,h-35,"CLIENT ENGAGEMENT SYSTEM")
    canvas.setFont("Helvetica",7.8)
    canvas.setFillColor(MUTED)
    canvas.drawString(45,29,"Client Engagement System | FCIF Project Development Record | Prepared by Ron Sharma")
    canvas.drawRightString(w-45,29,f"{document.page:02d}")
    canvas.restoreState()

doc.build(story,onFirstPage=decorate,onLaterPages=decorate)

# Update the in-app View Development History from the same exact Git commit
# snapshot as the published PDF, preventing old 611/2026-11-11 numbers from
# surviving after a successful PDF publication.
snapshot_path = Path("src/data/developmentHistorySnapshot.ts")
snapshot_path.parent.mkdir(parents=True, exist_ok=True)
snapshot_data = [
    {"date": item["date"], "sha": item["sha"], "message": item["subject"]}
    for item in commits
]
snapshot_date = datetime.strptime(REPORT_THROUGH, "%Y-%m-%d").strftime("%-d %B %Y")
snapshot_path.write_text(
    "// Auto-generated with the Development History PDF. Do not edit by hand.\n"
    "export type DevelopmentCommit = { date:string; sha:string; message:string };\n"
    f"export const developmentHistorySnapshotDate = {json.dumps(snapshot_date)};\n"
    "export const developmentHistoryCommits:DevelopmentCommit[] = "
    + json.dumps(snapshot_data, ensure_ascii=False, separators=(",", ":")) + ";\n",
    encoding="utf-8"
)
print(f"Generated {OUTPUT} and {snapshot_path} with {len(commits)} Git commits and {len(MILESTONES)} narrative months.")
