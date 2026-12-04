#!/usr/bin/env python3
"""Build authored A4 handover PDFs for the SMS and Dashboard IT Notes."""
from datetime import date
from pathlib import Path
from xml.sax.saxutils import escape
from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, KeepTogether

OUTPUT=Path("public/docs")
OUTPUT.mkdir(parents=True,exist_ok=True)
STAMP="18 November 2026"
FOOTER=f"Ron Sharma  |  {STAMP}  |  FCIF Client Engagement System"
styles=getSampleStyleSheet()
styles.add(ParagraphStyle(name="CESSub",parent=styles["Normal"],fontName="Helvetica",fontSize=9,leading=13,textColor=colors.HexColor("#526b7c"),spaceAfter=11))
styles.add(ParagraphStyle(name="CESBody",parent=styles["Normal"],fontName="Helvetica",fontSize=9,leading=13,spaceAfter=8,textColor=colors.HexColor("#273b4a")))
styles.add(ParagraphStyle(name="CESHeading",parent=styles["Heading2"],fontName="Helvetica-Bold",fontSize=11,leading=15,spaceBefore=12,spaceAfter=5,textColor=colors.HexColor("#245b7c")))
styles.add(ParagraphStyle(name="CESCell",parent=styles["Normal"],fontName="Helvetica",fontSize=8,leading=11,textColor=colors.HexColor("#243949")))
styles.add(ParagraphStyle(name="CESCellHead",parent=styles["CESCell"],fontName="Helvetica-Bold",textColor=colors.HexColor("#225676")))
styles.add(ParagraphStyle(name="CESBullet",parent=styles["CESBody"],leftIndent=13,firstLineIndent=-8,spaceAfter=5))
def P(text,style="CESBody"):return Paragraph(escape(text),styles[style])
def header(canvas,doc):
    canvas.saveState()
    width,height=A4
    canvas.setFont("Helvetica-Bold",8.1)
    canvas.setFillColor(colors.HexColor("#2d5e80"))
    canvas.drawString(18*mm,height-15*mm,"CLIENT ENGAGEMENT SYSTEM  |  IT FUNCTIONAL HANDOVER")
    canvas.setStrokeColor(colors.HexColor("#c8d8e3"))
    canvas.line(18*mm,19*mm,width-18*mm,19*mm)
    canvas.setFont("Helvetica",7.3)
    canvas.setFillColor(colors.HexColor("#5c6e80"))
    canvas.drawString(18*mm,14*mm,FOOTER)
    canvas.drawRightString(width-18*mm,14*mm,f"{doc.page}")
    canvas.restoreState()
def publish(name,title,story):
    filename=OUTPUT/name
    doc=SimpleDocTemplate(str(filename),pagesize=A4,rightMargin=18*mm,leftMargin=18*mm,topMargin=24*mm,bottomMargin=25*mm,title=title,author="Ron Sharma",subject="FCIF Client Engagement System IT handover",creator="FCIF Client Engagement System")
    doc.build(story,onFirstPage=header,onLaterPages=header)
    print("Published",filename)
def heading(text):return P(text,"CESHeading")
def rows_table(rows, widths=(42*mm,132*mm)):
    body=[[P("Screen area","CESCellHead"),P("What it does / expected behaviour","CESCellHead")]]
    body += [[P(label,"CESCellHead"),P(description,"CESCell")] for label,description in rows]
    table=Table(body,colWidths=widths,repeatRows=1,hAlign="LEFT")
    table.setStyle(TableStyle([
        ("BACKGROUND",(0,0),(-1,0),colors.HexColor("#e9f0f5")),
        ("VALIGN",(0,0),(-1,-1),"TOP"),("LEFTPADDING",(0,0),(-1,-1),8),
        ("RIGHTPADDING",(0,0),(-1,-1),8),("TOPPADDING",(0,0),(-1,-1),7),
        ("BOTTOMPADDING",(0,0),(-1,-1),7),
        ("LINEBELOW",(0,0),(-1,-1),0.35,colors.HexColor("#d3e0e8")),
    ]))
    return table

sms=[
    P("SMS","Title"),P("IT FUNCTIONAL NOTES  |  Prototype page, rules and linked Settings","CESSub"),
    heading("1. What the SMS page is"),
    P("The SMS page is the financial counsellor's client messaging workspace. Staff use it to prepare messages, review communication history, identify unread replies and open client records. It is not a separate client database."),
    P("The page contains Create SMS, Message Viewer, three SMS summary cards, Communication Record and SMS Reports. Pending and Confirmed Bookings can provide shortcuts into the relevant client conversation."),
    rows_table([
        ("Create SMS","Search for a saved client or manually enter a mobile and optional name. Choose a reusable template or write a message. Create/edit templates as authorised. Feedback requests have their own detailed IT Notes."),
        ("Message Viewer","Read messages for the current client or selected View filter. Show name, sent/received direction, date/time, message and status. Subtle colours distinguish outgoing and incoming messages. Clear view blanks the pane; selecting the client again restores messages."),
        ("Hide / Show viewer","Hide Message Viewer without erasing its messages. When hidden, open Communication Record automatically and display its conversation history. A Show Message Viewer control restores the panel; save the visibility preference. This is now in the prototype."),
        ("SMS summary cards","SMS Sent, SMS Received and Unread / Action Required show counts. Clicking a card applies the corresponding view. Staff can rearrange, hide and restore cards."),
        ("Communication Record","Shows a summary of all client communications and helps with reporting"),
        ("SMS Reports",""),
    ]),
    heading("4. Settings and production connections"),
    P("Communication Settings controls availability, approved templates and feedback-related messaging. Page-specific display controls handle the View filter, summary card arrangement, and visibility of Message Viewer, Communication Record and SMS Reports. Hiding a section must not affect records or delivery rules."),
    P("For production, IT must connect an approved two-way SMS provider, inbound replies, delivery/failure updates, role-based access and centrally secured records. Provider setup, consent and policy approval must occur before actual messages are sent."),
    P("Call function is being considered but may need to await scale grant due to scope"),
]
publish("SMS-IT-Functional-Notes.pdf","SMS — IT Functional Notes",sms)

dashboard=[
    P("Dashboard","Title"),P("IT FUNCTIONAL NOTES  |  Prototype design, rules and linked Settings","CESSub"),
    heading("1. What the Dashboard is"),
    P("The Dashboard is the financial counsellor's daily starting screen. It shows appointment activity, work requiring attention and shortcuts into the relevant Client Engagement System tabs. It is a navigational overview."),
    P("The screen has four summary cards (Pending, Confirmed, No Shows and Welfare), a date-period selector, a filterable Appointments section and a hideable SMS & Alerts section. Book Now and Create SMS are shortcuts only; detailed requirements belong in their own IT Notes."),
    heading("2. Appointment table versus action controls"),
    P("The appointment filter (All / Pending / Confirmed / No Show / Welfare) only chooses which records are visible. 'Favourite appointment actions' are different: they are per-row operational buttons. Staff can also open the booking's own tab, so these extra Dashboard buttons must remain optional."),
    P("Action settings currently list Attended, Confirm, Feedback, No Show, Rebook, Welfare, Safety and Cancel. 'Show' determines whether an eligible button is displayed; 'Favourite' visually highlights it; up/down changes its position. Status eligibility must come from the shared action rule rather than the setting alone. Feedback generally opens the booking's detailed workflow. Do not implement separate business rules in the Dashboard."),
    P("Recommended simplification for IT review: one on/off switch for 'Show appointment Quick Actions' and one compact 'Choose and order actions' control; avoid duplicating independent action settings in Dashboard and Pending. This is a proposed refinement, not yet a completed code change."),
    heading("3. Settings — Dashboard Preferences (screen order)"),
    rows_table([
        ("Dashboard Tables / action display","Show appointment Quick Actions: on/off for the Appointments table; Favourite action choices: Show, Favourite, ordering. Actions change records; filters do not."),
        ("Activity lists","Show/hide and arrange Appointments and SMS & Alerts panels; set 3 / 5 / 10 rows per appointment table; refresh choice Manual / 5 / 10 / 15 minutes (live timed refresh requires validation)."),
        ("Client rows","Client Contact Display: Name Only / Telephone Below / Telephone Beside; client prefix Financial Counselling / FC / None; switches for phone, email and additional title. Apply access restrictions; avoid exposing contacts to unauthorised staff."),
        ("Summary cards","Preview, hide, rearrange and Reset Summary Cards. Card count visibility and descriptions are separate preferences."),
        ("Default View","Reset to Default restores the Dashboard preferences/card layout. Confirm the reset scope and do not erase client records."),
        ("Personalisation: display","Comfortable/Compact spacing; Standard/Compact card size; show descriptions; status colours; show numerical card counts."),
        ("Personalisation: alerts","Show unread SMS, Welfare alerts and Safety alerts are three independent switches within the hideable SMS & Alerts panel. If all are off, show an explanatory empty state."),
        ("Theme & Appearance","Theme gallery and live preview; advanced font, text size, density, corners, card style and background. Accessibility controls should be applied consistently and meet contrast/keyboard requirements."),
        ("Branding & Profile","Visual branding and profile preferences are separate from clinical/booking rules. Use per-user storage and authorised asset controls in production.")
    ]),
    heading("4. Ownership and scope boundaries"),
    P("Dashboard owns presentation, personalisation, filtering, notification summaries and navigation. Bookings, Pending, Confirmed, SMS, Welfare, Safety and Reporting own their respective workflow validation and record history. Book Now and Create SMS remain one-line shortcuts here; detailed delivery instructions are intentionally left to those separate tab IT Notes.")
]
publish("Dashboard-IT-Functional-Handover.pdf","Dashboard — IT Functional Handover",dashboard)
