#!/usr/bin/env python3
"""Publish Ron Sharma's reviewed Welfare IT Functional Notes as a printable A4 PDF."""
from pathlib import Path
from xml.sax.saxutils import escape
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import SimpleDocTemplate, Paragraph, Table, TableStyle

target=Path("public/docs/Welfare-IT-Functional-Notes.pdf")
target.parent.mkdir(parents=True,exist_ok=True)
styles=getSampleStyleSheet()
styles.add(ParagraphStyle(name="CESBody",parent=styles["Normal"],fontSize=9,leading=12.5,spaceAfter=9,textColor=colors.HexColor("#273b4b")))
styles.add(ParagraphStyle(name="CESHeading",parent=styles["Heading2"],fontSize=11,leading=15,spaceBefore=12,spaceAfter=6,textColor=colors.HexColor("#285c7b")))
styles.add(ParagraphStyle(name="CESCell",parent=styles["Normal"],fontSize=8,leading=11,textColor=colors.HexColor("#243849")))
styles.add(ParagraphStyle(name="CESCellTitle",parent=styles["CESCell"],fontName="Helvetica-Bold"))
def P(value,style="CESBody"):
    return Paragraph(escape(value),styles[style])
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
    ("No Shows","Review missed appointments, reasons, dates and repeat attendance patterns; preserve the initial missed appointment."),
    ("Welfare Checks","Prepare or send a welfare SMS (demo) and record the outreach, response and next action. View communication and engagement history."),
    ("Rebooking","Arrange a follow-up appointment without erasing the missed session or claiming that contact alone equals attendance."),
    ("Safety","Choose staff-only flag, flag plus restriction on future self-booking, or clear. The internal reason must never be displayed to the client."),
    ("Client panel","Review engagement history and linked communication for the relevant client; use comments and recorded activities to support decisions."),
    ("Feedback and follow-up","Where appropriate, initiate a feedback request or follow-up and show a clear record of the action taken."),
]
table=Table([[P(a,"CESCellTitle"),P(b,"CESCellTitle" if i==0 else "CESCell")] for i,(a,b) in enumerate(rows)],colWidths=[45*mm,129*mm],repeatRows=1,hAlign="LEFT")
table.setStyle(TableStyle([
    ("VALIGN",(0,0),(-1,-1),"TOP"),
    ("BACKGROUND",(0,0),(-1,0),colors.HexColor("#e8f1f7")),
    ("LINEBELOW",(0,0),(-1,-1),.4,colors.HexColor("#d1e0e9")),
    ("LEFTPADDING",(0,0),(-1,-1),7),("RIGHTPADDING",(0,0),(-1,-1),7),
    ("TOPPADDING",(0,0),(-1,-1),7),("BOTTOMPADDING",(0,0),(-1,-1),7)
]))
story=[
    P("Welfare","Title"),
    P("IT FUNCTIONAL NOTES  |  Current prototype and production considerations"),
    P("1. What the page is","CESHeading"),
    P("Welfare supports follow-up when a client has missed an appointment or staff identify a need for contact. The page also supports client-level Safety review. It records outreach and engagement; it is not an emergency-response service. Templates in development. It also supports no show to welfare reengagement."),
    P("2. Screen functions and expected behaviour","CESHeading"),
    table,
    P("4. Settings and production connections","CESHeading"),
    P("For production: approved SMS integration, secure case-linked activity history, authorised Safety decisions, consistent No Show/Reporting measures and agreed escalation procedures."),
]
doc=SimpleDocTemplate(str(target),pagesize=A4,leftMargin=18*mm,rightMargin=18*mm,topMargin=24*mm,bottomMargin=25*mm,title="Welfare — IT Functional Notes",author="Ron Sharma",subject="FCIF Client Engagement System — Welfare functional handover")
doc.build(story,onFirstPage=footer,onLaterPages=footer)
print("Published",target)
