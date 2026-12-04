/**
 * Standalone A4 printing for the existing Client Journey, Appointments &
 * Attendance and Self-Booking Engagement report components.
 *
 * Follow the working OperationalRegisterPrint / selfBookingBoardPrint approach:
 * build an independent HTML document with its own CSS and a direct print
 * button.  Never transfer the application's visibility/hide print rules or
 * freeze computed screen styles (both approaches previously lost the tables).
 */
export function printReportPdf(selector: string): void {
  const source = document.querySelector<HTMLElement>(selector);
  if (!source || !source.textContent?.trim()) {
    window.alert("No populated report was found. Select a client and report format before printing.");
    return;
  }

  // Synchronous popup creation avoids Chrome popup blockers.
  const popup = window.open("", "_blank");
  if (!popup) {
    window.alert("Please allow pop-ups for this site to open the PDF report.");
    return;
  }

  // Preserve the selected React-rendered report including its actual tables,
  // charts, pictographs, section selection, period and client/staff details.
  const report = source.cloneNode(true) as HTMLElement;
  report.classList.remove("journey-print-inactive");
  const visual = report.classList.contains("journey-visual-print-only");
  const journey = report.classList.contains("journey-print-only") || visual;
  const appointment = report.classList.contains("appointments-print");
  const comparison = report.classList.contains("booking-comparison-print");
  const family = journey ? "journey" : comparison ? "comparison" : appointment ? "appointments" : "report";

  // The original visual designs are authored in reporting.css @media print
  // rules.  Promote just the report-specific rules into standalone CSS so
  // they style BOTH preview and saved PDF.  Do not import application sheets:
  // global print rules can hide the entire report (the original blank PDFs).
  const keepSelector = (selectorText: string): boolean =>
    /(?:\.appointments-print|\.journey-print|\.journey-summary|\.journey-highlight|\.journey-category|\.journey-visual-print|\.cjv-|\.self-report-appointments-print|\.booking-comparison)/.test(selectorText);

  const rules: string[] = [];
  const appendRules = (list: CSSRuleList, withinPrint = false): void => {
    for (const rule of Array.from(list)) {
      if (rule.type === CSSRule.STYLE_RULE) {
        const styleRule = rule as CSSStyleRule;
        if (!keepSelector(styleRule.selectorText)) continue;
        // Drop any application "hide" rules, including inactive variants.
        if (styleRule.style.getPropertyValue("display").trim().toLowerCase() === "none") continue;
        rules.push(styleRule.cssText);
      } else if (rule.type === CSSRule.MEDIA_RULE) {
        const media = rule as CSSMediaRule;
        const condition = media.conditionText.toLowerCase();
        if (condition.includes("print")) {
          appendRules(media.cssRules, true);
        } else if (!condition.includes("screen") && !withinPrint) {
          appendRules(media.cssRules, false);
        }
      }
    }
  };

  for (const sheet of Array.from(document.styleSheets)) {
    try { appendRules(sheet.cssRules); }
    catch { /* Skip cross-origin sheets; local report CSS is accessible. */ }
  }

  // A4, consistent with the four PDF reports that already work.
  // This base is independent of Vite, the app shell and global print CSS.
  const baseCss = String.raw`
    @page { size:A4 portrait; margin:11mm 12mm 13mm; }
    * { box-sizing:border-box; -webkit-print-color-adjust:exact; print-color-adjust:exact; }
    html,body { margin:0; padding:0; color:#233e52; background:#eef3f7; font:12px/1.45 Arial,Helvetica,sans-serif; }
    .ces-toolbar { display:flex; align-items:center; justify-content:center; padding:12px; background:#eef3f7; }
    .ces-toolbar button { border:0; border-radius:8px; padding:11px 18px; color:white; background:#205d82; font:700 13px Arial,sans-serif; cursor:pointer; }
    .app-shell,.main-content,.reporting-page,.report-content { display:block; width:100%; margin:0; padding:0; border:0; background:transparent; overflow:visible; }
    .ces-sheet { max-width:850px; margin:16px auto; padding:28px 30px; background:#fff; box-shadow:0 5px 20px #1c3a5415; }
    .ces-sheet > .appointments-print,
    .ces-sheet > .journey-print-only,
    .ces-sheet > .journey-visual-print-only { display:block!important; visibility:visible!important; opacity:1!important; width:100%!important; max-width:none!important; }
    .ces-sheet .appointments-print { display:block!important; visibility:visible!important; }
    .ces-sheet table { display:table; width:100%; border-collapse:collapse; }
    .ces-sheet thead { display:table-header-group; }
    .ces-sheet tbody { display:table-row-group; }
    .ces-sheet tr { display:table-row; }
    .ces-sheet th,.ces-sheet td { display:table-cell; vertical-align:top; overflow-wrap:anywhere; }
    .ces-sheet a { color:inherit; }
    @media print {
      html,body { background:white!important; }
      .ces-toolbar { display:none!important; }
      .ces-sheet { width:100%!important; max-width:none!important; margin:0!important; padding:0!important; box-shadow:none!important; background:white!important; }
      .ces-sheet > .appointments-print,.ces-sheet > .journey-print-only,.ces-sheet > .journey-visual-print-only { display:block!important; visibility:visible!important; }
      thead { display:table-header-group; }
      tr { break-inside:avoid; page-break-inside:avoid; }
    }
  `;

  // Report-specific CSS is authored AFTER the standalone base, so the
  // approved A4 layouts win. Root visibility/table semantics are final.
  const endCss = String.raw`
    .ces-sheet > .appointments-print,
    .ces-sheet > .journey-print-only,
    .ces-sheet > .journey-visual-print-only { display:block!important; visibility:visible!important; opacity:1!important; }
    .ces-sheet .appointments-print-first-page { display:flex!important; }
    .ces-sheet table { display:table!important; }
    .ces-sheet thead { display:table-header-group!important; }
    .ces-sheet tbody { display:table-row-group!important; }
    .ces-sheet tr { display:table-row!important; }
    .ces-sheet th,.ces-sheet td { display:table-cell!important; }
    /* The outer preview frame is independent of app/report-content selectors.
       In the previous layout those higher-specificity selectors overrode the
       centring margin and pushed the report to the left. */
    html body .ces-preview-frame {
      display:block!important;
      position:relative!important;
      box-sizing:border-box!important;
      width:calc(100% - 32px)!important;
      max-width:850px!important;
      margin:20px auto!important;
      padding:0!important;
      background:#fff!important;
      box-shadow:0 5px 20px #1c3a5415;
    }
    /* Preview only: match the working Slot Availability report's 850px
       centred paper and 36px inner whitespace. PDF print remains unchanged. */
    @media screen {
      html body .ces-preview-frame {
        padding:36px!important;
      }
      html body .ces-preview-frame .report-content.ces-sheet {
        width:100%!important;
        max-width:100%!important;
        margin:0 auto!important;
        padding:0!important;
        box-shadow:none!important;
      }
    }
    @media screen and (max-width:700px) {
      html body .ces-preview-frame { padding:20px!important; }
    }
    /* Match the other board reports: a centred 180 mm A4 content column. */
    @page { size:A4 portrait; margin:15mm; }
    .ces-sheet { width:min(100%, 850px)!important; margin:16px auto!important; }
    @media print {
      html body .ces-preview-frame {
        width:100%!important;
        max-width:none!important;
        margin:0!important;
        padding:0!important;
        box-shadow:none!important;
      }
      .ces-toolbar { display:none!important; }
      html,body,.app-shell,.main-content,.reporting-page,.report-content {
        margin:0!important; padding:0!important; width:100%!important;
        background:#fff!important;
      }
      .ces-sheet {
        display:block!important;
        box-sizing:border-box!important;
        width:100%!important;
        max-width:180mm!important;
        margin:0 auto!important;
        padding:0!important;
        overflow:visible!important;
        background:#fff!important;
      }
      .ces-sheet > .appointments-print,
      .ces-sheet > .journey-print-only,
      .ces-sheet > .journey-visual-print-only {
        width:100%!important;
        max-width:100%!important;
        margin-left:auto!important;
        margin-right:auto!important;
        box-sizing:border-box!important;
      }
    }
  `;

  // Avoid embedding arbitrary text into HTML attributes.
  const title = family === "journey" ? "Client Journey Report"
    : family === "comparison" ? "Booking Source Comparison"
    : family === "appointments" ? "Appointments & Attendance" : "Client Engagement Report";
  popup.document.open();
  popup.document.write(
    "<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\">" +
    "<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">" +
    "<title>" + title + " · Print / Save as PDF</title>" +
    "<style>" + baseCss + "\n" + rules.join("\n") + "\n" + endCss + "</style>" +
    "</head><body>" +
    "<div class=\"ces-toolbar\"><button type=\"button\" onclick=\"window.print()\">Print / Save as PDF</button></div>" +
    "<div class=\"ces-preview-frame\"><div class=\"app-shell\"><main class=\"main-content\"><section class=\"reporting-page\"><div class=\"report-content ces-sheet\">" +
    report.outerHTML +
    "</div></section></main></div></div></body></html>"
  );
  popup.document.close();
  popup.focus();
}
