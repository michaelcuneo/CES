#!/usr/bin/env python3
"""Render the supplied Self-Booking Portal handover text to a standalone A4 PDF.
Each form-feed is one original document page; no content is silently omitted."""
from pathlib import Path
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.colors import HexColor
import textwrap

source=Path("docs/IT-Notes/Self-Booking-Portal-IT-Handover-source.txt")
output=Path("public/docs/Self-Booking-Portal-IT-Functional-Handover.pdf")
output.parent.mkdir(parents=True,exist_ok=True)
raw=source.read_text(encoding="utf-8")
pages=raw.split("\f")
if pages and not pages[-1].strip():pages.pop()
font="/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
bold="/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
pdfmetrics.registerFont(TTFont("CES",font))
pdfmetrics.registerFont(TTFont("CES-Bold",bold))
w,h=A4
pdf=canvas.Canvas(str(output),pagesize=A4,pageCompression=1)
pdf.setTitle("Self-Booking Portal — IT Functional Handover")
pdf.setAuthor("Ron Sharma")
pdf.setSubject("FCIF Client Engagement System IT Functional Handover")
for page_index,page in enumerate(pages,1):
    lines=page.replace("\r","").split("\n")
    # Preserve original content and page grouping; soft-wrap very long lines.
    prepared=[]
    for line in lines:
        line=line.replace("\t","    ")
        if not line.strip():
            prepared.append("")
        else:
            # Multi-column text is retained as monospaced-like source alignment.
            prepared.extend(textwrap.wrap(line,110,break_long_words=False,break_on_hyphens=False,replace_whitespace=False,drop_whitespace=False) or [""])
    # Fit every source page without dropping content. Typical line size 8.4.
    count=max(len(prepared),1)
    usable=h-100
    leading=min(12,max(6.0,usable/count))
    size=min(8.5,max(5.1,leading*.75))
    y=h-48
    for line in prepared:
        label=line.strip()
        if not label:
            y-=leading*.60
            continue
        if label.startswith("CLIENT ENGAGEMENT SYSTEM |"):
            pdf.setFillColor(HexColor("#315e80"));pdf.setFont("CES-Bold", min(8,size+.35))
        elif label.startswith(("SB-SET-","SB-BR-","AT-")) or (len(label)<75 and (label[:2].strip().isdigit() or label.startswith(("Executive overview","What IT must understand","Appendix","Review note:")))):
            pdf.setFillColor(HexColor("#235c7f"));pdf.setFont("CES-Bold",size)
        else:
            pdf.setFillColor(HexColor("#223242"));pdf.setFont("CES",size)
        # Enforce physical page margins.
        while pdfmetrics.stringWidth(line,"CES",size)>w-70 and len(line)>1:
            size=max(4.3,size-.15)
        pdf.drawString(35,y,line)
        y-=leading
    pdf.setStrokeColor(HexColor("#b9cddd"));pdf.line(35,34,w-35,34)
    pdf.setFont("CES",7);pdf.setFillColor(HexColor("#617789"))
    pdf.drawString(35,23,"Ron Sharma  |  18 November 2026  |  FCIF Client Engagement System")
    pdf.drawRightString(w-35,23,f"{page_index} / {len(pages)}")
    pdf.showPage()
pdf.save()
print(f"Published {len(pages)} pages: {output} ({output.stat().st_size} bytes)")
