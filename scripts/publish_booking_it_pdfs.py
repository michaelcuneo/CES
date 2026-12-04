#!/usr/bin/env python3
"""Publish reviewed Bookings and Pending Bookings handover notes as A4 PDFs."""
from pathlib import Path
from xml.sax.saxutils import escape
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import SimpleDocTemplate, Paragraph, Table, TableStyle

OUT=Path("public/docs")
OUT.mkdir(parents=True,exist_ok=True)
styles=getSampleStyleSheet()
styles.add(ParagraphStyle(name="CESDetail",parent=styles["Normal"],fontSize=8.5,leading=11.7,spaceAfter=7,textColor=colors.HexColor("#2c3e50")))
styles.add(ParagraphStyle(name="CESHeading",parent=styles["Heading2"],fontSize=10.5,leading=13,spaceBefore=10,spaceAfter=5,textColor=colors.HexColor("#285d7d")))
styles.add(ParagraphStyle(name="CESCell",parent=styles["Normal"],fontSize=7.8,leading=10.5,textColor=colors.HexColor("#253949")))
styles.add(ParagraphStyle(name="CESCellTitle",parent=styles["CESCell"],fontName="Helvetica-Bold"))
def P(text,style="CESDetail"):
    return Paragraph(escape(text),styles[style])
def section(title):
    return P(title,"CESHeading")
def rows_table(rows):
    values=[[P("Screen area","CESCellTitle"),P("Expected behaviour","CESCellTitle")]]
    values.extend([P(key,"CESCellTitle"),P(value,"CESCell")] for key,value in rows)
    table=Table(values,colWidths=[45*mm,129*mm],repeatRows=1,hAlign="LEFT")
    table.setStyle(TableStyle([
        ("VALIGN",(0,0),(-1,-1),"TOP"),
        ("BACKGROUND",(0,0),(-1,0),colors.HexColor("#e8f1f7")),
        ("LINEBELOW",(0,0),(-1,-1),.35,colors.HexColor("#c9dce8")),
        ("LEFTPADDING",(0,0),(-1,-1),7),("RIGHTPADDING",(0,0),(-1,-1),7),
        ("TOPPADDING",(0,0),(-1,-1),5),("BOTTOMPADDING",(0,0),(-1,-1),5)
    ]))
    return table
def footer(canvas,doc):
    canvas.saveState()
    w,h=A4
    canvas.setFont("Helvetica-Bold",8)
    canvas.setFillColor(colors.HexColor("#285b7b"))
    canvas.drawString(18*mm,h-15*mm,"CLIENT ENGAGEMENT SYSTEM  |  IT FUNCTIONAL HANDOVER")
    canvas.setStrokeColor(colors.HexColor("#c8d9e4"))
    canvas.line(18*mm,19*mm,w-18*mm,19*mm)
    canvas.setFont("Helvetica",7.3)
    canvas.setFillColor(colors.HexColor("#546a7a"))
    canvas.drawString(18*mm,14*mm,"Ron Sharma  |  18 November 2026  |  FCIF Client Engagement System")
    canvas.drawRightString(w-18*mm,14*mm,str(doc.page))
    canvas.restoreState()
def publish(filename,title,story):
    doc=SimpleDocTemplate(str(OUT/filename),pagesize=A4,leftMargin=18*mm,rightMargin=18*mm,topMargin=24*mm,bottomMargin=25*mm,
        title=title,author="Ron Sharma",creator="FCIF Client Engagement System",subject="IT Functional Handover")
    doc.build([P(title,"Title"),P("IT FUNCTIONAL NOTES | Current prototype and production considerations")] + story,onFirstPage=footer,onLaterPages=footer)
    print("Published",OUT/filename)

bookings=[
    section("1. What the page is"),
    P("Bookings is the staff appointment creation area. It brings client identification, a calendar choice and appointment preferences into one workflow. It creates the booking record used by Pending, Confirmed and Reporting; it is not the client-facing Self-Booking Portal."),
    section("2. Screen functions and expected behaviour"),
    rows_table([
        ("Client selection","Find an existing client or enter new client details. Optional CRM/CDS pasted information helps populate recognised fields; avoid duplicate records."),
        ("Calendar and capacity","Choose an available appointment date, time and duration (60 or 90 minutes). The calendar shows booked times and supports a week view; future Outlook integration must validate genuine conflicts."),
        ("Appointment details","Review client details, contact method, service/site, practitioner, slot and other optional fields before saving."),
        ("Quick Actions","Choose applicable defaults such as reminders and other actions; selected defaults should be remembered only when explicitly saved."),
        ("Save booking","Create the booking and send it to the correct appointment list (Pending or Confirmed as selected). Do not create duplicate calendar sessions."),
        ("Related access","The Conflict of Interest Register and client restrictions are separate safeguards; a booking must not silently bypass a relevant review.")
    ]),
    section("3. Rules IT must preserve"),
    P("• The chosen slot must be valid and conflict-free when saved. Integrate with the user's Outlook calendar."),
    P("• A saved appointment must retain a unique client, staff member, site, start time, duration and status."),
    P("• When the SMS provider confirms delivery, display 'Reminder successfully sent' and keep the existing workflow. If sent but delivery is not confirmed or fails, show 'Reminder sent – not received'. If transmission fails, show 'Reminder not sent'. Record each outcome and time in Communication Record. A send request is not proof of delivery."),
    P("• Staff-created bookings and Self-Booking Portal appointments share practitioner capacity, but only staff-released slots appear on the client portal."),
    section("4. Settings and production connections"),
    P("For production: Microsoft Entra ID/authorisation, shared client records, Outlook/Graph validation and event creation, approved SMS, audit logs and central storage. The current prototype must not be treated as a live multi-user booking service."),
]
publish("Bookings-IT-Functional-Notes.pdf","Bookings",bookings)

pending=[
    section("1. What the page is"),
    P("Pending Bookings is the queue for appointments still requiring confirmation or follow-up. Staff review client contact, timing and context, then take an outcome action without losing the original booking history."),
    section("2. Screen functions and expected behaviour"),
    rows_table([
        ("Day/Week view","Review pending appointments by day or week, move between dates and use the list or client details panel."),
        ("Client details","Open client information, current appointment, past engagement/activity and optional CDS link. Use the SMS shortcut to contact the correct client."),
        ("Confirm","Move an eligible pending appointment into Confirmed Bookings when confirmation is received."),
        ("Rebook (pending)","Change a pending appointment without claiming the session was attended. Preserve the original pending rebook/no-show record and its reason/comments as configured."),
        ("No Show / Welfare","Record a missed appointment and initiate an appropriate welfare follow-up. The underlying missed appointment must remain available for reports."),
        ("Safety / Cancel","Flag only, flag and restrict further client self-booking, or clear a safety concern; cancellation records the original appointment and reason."),
        ("Communication","Review or prepare an SMS reminder and maintain its record; prototype delivery does not prove real SMS delivery.")
    ]),
    section("3. Rules IT must preserve"),
    P("• Pending does not mean attended. Only an explicit outcome moves a record to Confirmed, No Show or Cancelled."),
    P("• Rebook from Pending must remain distinguishable from Book Next after an attended Confirmed appointment."),
    P("• Safety concerns can be internal alerts without restricting online access; blocking needs a separate explicit choice."),
    P("• Retain original status transitions, comments, timestamps and action history for reporting and review."),
    P("• Settings may move lapsed pending appointments to No Show when their appointment date and day have passed; apply the configured safeguards."),
    P("• Reminder delivery uses the same confirmed / unconfirmed / failed status safeguards specified for Bookings."),
    section("4. Settings and production connections"),
    P("For production: centralised appointment state, authorised user actions, client-safe SMS, Outlook event changes and auditable reasons. Reporting must distinguish pending outcomes, missed sessions and subsequent client re-engagement."),
]
publish("Pending-Bookings-IT-Functional-Notes.pdf","Pending Bookings",pending)
