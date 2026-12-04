#!/usr/bin/env python3
"""Publish the reviewed Confirmed Bookings IT handover, with No Show rebooking update."""
from pathlib import Path
from xml.sax.saxutils import escape
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import SimpleDocTemplate, Paragraph, Table, TableStyle

target=Path("public/docs/Confirmed-Bookings-IT-Functional-Notes.pdf")
target.parent.mkdir(parents=True,exist_ok=True)
styles=getSampleStyleSheet()
styles.add(ParagraphStyle(name="CESBody",parent=styles["Normal"],fontSize=8.6,leading=11.7,spaceAfter=7,textColor=colors.HexColor("#273b4b")))
styles.add(ParagraphStyle(name="CESHeading",parent=styles["Heading2"],fontSize=10.5,leading=13,spaceBefore=9,spaceAfter=5,textColor=colors.HexColor("#285c7b")))
styles.add(ParagraphStyle(name="CESCell",parent=styles["Normal"],fontSize=7.7,leading=10.3,textColor=colors.HexColor("#243849")))
styles.add(ParagraphStyle(name="CESCellTitle",parent=styles["CESCell"],fontName="Helvetica-Bold"))
def P(value,style="CESBody"): return Paragraph(escape(value),styles[style])
def footer(canvas,doc):
    canvas.saveState()
    width,height=A4
    canvas.setFont("Helvetica-Bold",8)
    canvas.setFillColor(colors.HexColor("#285c7b"))
    canvas.drawString(18*mm,height-15*mm,"CLIENT ENGAGEMENT SYSTEM  |  IT FUNCTIONAL HANDOVER")
    canvas.setStrokeColor(colors.HexColor("#c9d9e4"))
    canvas.line(18*mm,19*mm,width-18*mm,19*mm)
    canvas.setFillColor(colors.HexColor("#566d7d"))
    canvas.setFont("Helvetica",7.3)
    canvas.drawString(18*mm,14*mm,"Ron Sharma  |  18 November 2026  |  FCIF Client Engagement System")
    canvas.drawRightString(width-18*mm,14*mm,str(doc.page))
    canvas.restoreState()
rows=[
    ("Screen area","Expected behaviour"),
    ("Day/Week view","Review confirmed appointments and inspect a client from the list or details panel; use the linked SMS shortcut where a mobile is available."),
    ("Attended","Record that the session actually took place. Attendance and session numbering are used by the client journey and reports."),
    ("Book Next","Book the next counselling session after attendance. First choose whether the next appointment is Pending or Confirmed, then select a calendar time."),
    ("Feedback","Offer the established feedback-request workflow, including the applicable template/link and communication record."),
    ("More Options — Rebook","If the client misses a confirmed appointment, record the reason and comments, then choose a Pending or Confirmed replacement slot. On successful save, record the original appointment as No Show. Do not record attendance or increment the attended session count."),
    ("Other outcomes","No Show, Welfare, Safety and Cancel remain distinct actions under the relevant controls and additional-actions menu."),
    ("Remembered actions","Staff may customise the visible quick actions, but preferences do not override status eligibility rules.")
]
table=Table([[P(a,"CESCellTitle"),P(b,"CESCellTitle" if i==0 else "CESCell")] for i,(a,b) in enumerate(rows)],colWidths=[46*mm,128*mm],repeatRows=1,hAlign="LEFT")
table.setStyle(TableStyle([
    ("VALIGN",(0,0),(-1,-1),"TOP"),
    ("BACKGROUND",(0,0),(-1,0),colors.HexColor("#e8f1f7")),
    ("LINEBELOW",(0,0),(-1,-1),.4,colors.HexColor("#d1e0e9")),
    ("LEFTPADDING",(0,0),(-1,-1),7),("RIGHTPADDING",(0,0),(-1,-1),7),
    ("TOPPADDING",(0,0),(-1,-1),6),("BOTTOMPADDING",(0,0),(-1,-1),6)
]))
story=[
    P("Confirmed Bookings","Title"),
    P("IT FUNCTIONAL NOTES  |  Current prototype and production considerations"),
    P("1. What the page is","CESHeading"),
    P("Confirmed Bookings manages client appointments that have been confirmed, including those booked through the Self-Booking Portal. It supports attendance outcomes, client follow-up and the next session."),
    P("2. Screen functions and expected behaviour","CESHeading"),table,
    P("3. Rules IT must preserve","CESHeading"),
    P("• Book Next creates a subsequent counselling session after attendance. It must preserve the original attended appointment and must not generate duplicate attendance."),
    P("• Rebook from Confirmed is a missed-appointment outcome, distinct from Book Next. The original missed appointment becomes a No Show only after its replacement is successfully saved. Preserve the original date, time, reason, comments and No Show/Rebook history for Reporting."),
    P("• Rebooking from Pending or Confirmed must preserve the missed appointment's No Show record for reporting, where the configured missed-appointment rule applies."),
    P("• Status changes must be recorded once; avoid duplicate session numbers, duplicate feedback messages and double bookings. Cancel and No Show remain distinct."),
    P("• Safety flag-only versus restriction on future self-booking must remain an explicit private staff choice."),
    P("4. Settings and production connections","CESHeading"),
    P("For production: authoritative attendance status, server-side action validation, Outlook scheduling and updates, consent-aware feedback/SMS and shared appointment histories.")
]
doc=SimpleDocTemplate(str(target),pagesize=A4,leftMargin=18*mm,rightMargin=18*mm,topMargin=24*mm,bottomMargin=25*mm,title="Confirmed Bookings — IT Functional Notes",author="Ron Sharma",subject="FCIF Client Engagement System — Confirmed Bookings IT handover")
doc.build(story,onFirstPage=footer,onLaterPages=footer)
print("Published",target)
