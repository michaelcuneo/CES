#!/usr/bin/env python3
"""Publish user-reviewed Settings and Reporting IT handover PDFs (distinct from Development History)."""
from pathlib import Path
from xml.sax.saxutils import escape
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import SimpleDocTemplate, Paragraph, Table, TableStyle

OUTPUT=Path("public/docs")
OUTPUT.mkdir(parents=True, exist_ok=True)
styles=getSampleStyleSheet()
styles.add(ParagraphStyle(name="CESBody",parent=styles["Normal"],fontSize=8.4,leading=11.5,spaceAfter=6.5,textColor=colors.HexColor("#283b49")))
styles.add(ParagraphStyle(name="CESSection",parent=styles["Heading2"],fontSize=10.3,leading=13,spaceBefore=8,spaceAfter=4,textColor=colors.HexColor("#285e7d")))
styles.add(ParagraphStyle(name="CESCell",parent=styles["Normal"],fontSize=7.6,leading=10,textColor=colors.HexColor("#293d4a")))
styles.add(ParagraphStyle(name="CESCellTitle",parent=styles["CESCell"],fontName="Helvetica-Bold"))
def P(value,style="CESBody"): return Paragraph(escape(value),styles[style])
def header(canvas,doc):
    canvas.saveState()
    w,h=A4
    canvas.setFont("Helvetica-Bold",8)
    canvas.setFillColor(colors.HexColor("#285c7b"))
    canvas.drawString(18*mm,h-15*mm,"CLIENT ENGAGEMENT SYSTEM  |  IT FUNCTIONAL HANDOVER")
    canvas.setStrokeColor(colors.HexColor("#c8d9e4"))
    canvas.line(18*mm,19*mm,w-18*mm,19*mm)
    canvas.setFont("Helvetica",7.3)
    canvas.setFillColor(colors.HexColor("#5c6f7e"))
    canvas.drawString(18*mm,14*mm,"Ron Sharma  |  18 November 2026  |  FCIF Client Engagement System")
    canvas.drawRightString(w-18*mm,14*mm,str(doc.page))
    canvas.restoreState()
def make_table(rows):
    table=Table([[P(a,"CESCellTitle"),P(b,"CESCell" if i else "CESCellTitle")] for i,(a,b) in enumerate([("Screen area","Expected behaviour")]+rows)],
        colWidths=[45*mm,129*mm],repeatRows=1,hAlign="LEFT")
    table.setStyle(TableStyle([
        ("VALIGN",(0,0),(-1,-1),"TOP"),
        ("BACKGROUND",(0,0),(-1,0),colors.HexColor("#e7f1f7")),
        ("LINEBELOW",(0,0),(-1,-1),.35,colors.HexColor("#d1e0e9")),
        ("LEFTPADDING",(0,0),(-1,-1),6),("RIGHTPADDING",(0,0),(-1,-1),6),
        ("TOPPADDING",(0,0),(-1,-1),4.5),("BOTTOMPADDING",(0,0),(-1,-1),4.5)
    ]))
    return table
def publish(name,purpose,rows,rules,closing):
    story=[
        P(name,"Title"), P("IT FUNCTIONAL NOTES  |  Current prototype and production considerations"),
        P("1. What the page is","CESSection"),P(purpose),
        P("2. Screen functions and expected behaviour","CESSection"),make_table(rows),
    ]
    if rules:
        story.append(P("3. Rules IT must preserve","CESSection"))
        story.extend(P("• "+rule) for rule in rules)
    story.extend([P("4. Settings and production connections","CESSection"),P(closing)])
    doc=SimpleDocTemplate(str(OUTPUT/(name.replace(" ","-")+"-IT-Functional-Notes.pdf")),pagesize=A4,
        leftMargin=18*mm,rightMargin=18*mm,topMargin=24*mm,bottomMargin=25*mm,
        title=name+" — IT Functional Notes",author="Ron Sharma",creator="FCIF Client Engagement System",
        subject="Client Engagement System IT Functional Handover")
    doc.build(story,onFirstPage=header,onLaterPages=header)
    print("Published",name)

publish("Settings",
    "Settings is the control area for personal display preferences and authorised service configuration. It contains both low-risk interface preferences and operational controls that affect booking, SMS and access; these must remain distinct.",
    [
      ("Dashboard Preferences","Adjust dashboard summary cards, activity panels, action buttons, display density, branding and colours. Display changes must not change booking data or status rules."),
      ("Bookings / Pending / Confirmed","Set table columns, quick actions, reminder defaults and applicable view/attendance controls. Preserve the differing meaning of Pending Rebook and Confirmed Book Next."),
      ("Self-Booking Portal","Enable/disable the public portal, permitted weekdays, minimum notice, booking window, capacity and client access restrictions. These are operational safeguards."),
      ("Communication","Manage templates, feedback-related messaging preferences and communication rules; real SMS delivery requires an approved supplier."),
      ("Welfare Settings","Configure no-show and welfare follow-up expectations, rebooking rules and safety options."),
      ("Reporting Controls","Choose reporting defaults, site/staff filters, outputs and access. Historical date selection remains a Reporting page control."),
      ("People / Access","Manage staff roles and permissions, pending IT integration for Microsoft identity and centrally enforced access."),
      ("Sidebar / Theme / IT Strategy","Arrange navigation and appearance, and review technical implementation notes. Hiding a navigation item does not revoke permissions.")
    ],[],
    "For production: authenticated roles and scopes, central preference/policy storage, change history and secure Microsoft 365/provider integrations."
)
publish("Reporting",
    "Reporting reviews recorded appointment, attendance, no-show, welfare, safety, self-booking and communication/feedback activity. It is an evidence and evaluation view; it must not imply outcomes that have not been recorded.",
    [
      ("Report selection","Open Appointment & Attendance, No Show & Re-engagement, Welfare, Safety, Self-Booking Client Engagement, Slot Availability & Usage, Communication & Feedback, and client journey views."),
      ("Historical date selection","Choose Day, Week, Month, 3 Months, 6 Months or Year, then select a past date. The selected date determines the relevant period rather than always using the current period."),
      ("Custom period","Use From Date and To Date to select an exact historical reporting interval. The visible report period must match the data in the register and printable output."),
      ("Filters","Narrow by site, financial counsellor, session, outcome, reason or client where supported. Each report may have extra specialist filters."),
      ("Register and visual outputs","Use tables/registers, charts and pictograph views where provided. Print/Save PDF, CSV export and report comparison are separate output options."),
      ("Self-Booking reports","Distinguish released slots, available/withdrawn supply, completed bookings and attended sessions. Those measures must not be added together."),
      ("Communication & Feedback","Report feedback SMS sent, responses received, average stars and comments, with supporting feedback attachments where available."),
      ("Client journey","Provide a dated timeline of recorded sessions, contact, No Shows, Welfare, Safety and Feedback; separate recorded activity from inferred client outcomes.")
    ],
    [
      "The report period and the chosen From/To dates must be displayed in the report and printed/exported evidence.",
      "Historical date selection applies to the main Reporting period controls; specialist views can have independent period selectors.",
      "An appointment, unique client, released slot, welfare SMS, response and attended session are different denominators.",
      "Do not treat a follow-up message as a response or a rebooked appointment as attended.",
      "Avoid using unverified client data in an executive summary or PDF; respect staff permissions, secure retention and confidentiality."
    ],
    "Current prototype includes historical main-period selection; production requires reconciled shared data, consistent date/timezone logic, immutable audit history and print QA across tables, charts and pictographs."
)
