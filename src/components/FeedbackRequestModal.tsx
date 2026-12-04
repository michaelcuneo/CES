import { useEffect, useMemo, useState } from "react";
import { getConfiguredFeedbackLink } from "../services/feedback/formsService";
import { getCommunicationRecords, recordCommunication } from "../services/sms/communicationStore";
import { smsService } from "../services/sms/smsService";
import { getFeedbackTemplateEditingAllowed, getSmsTemplates } from "../services/sms/smsTemplateStore";
import { getFeedbackSettings } from "../services/feedback/feedbackSettingsStore";
import type { SmsTemplate } from "../types";
import "./FeedbackRequestModal.css";

export interface FeedbackRequestContext {
  clientId?: string;
  clientName: string;
  mobile: string;
  staffName: string;
  site?: string;
  appointmentId?: string;
  sessionNumber?: number;
  appointmentLabel?: string;
  welfareCheckId?: string;
  source: "Create SMS" | "Bookings" | "Confirmed Booking" | "Welfare Check";
  unattended?: boolean;
}

function fillFeedbackTemplate(template: SmsTemplate, context: FeedbackRequestContext, link: string) {
  const values: Record<string, string> = {
    firstName: context.clientName === "Unlisted contact" ? "" : context.clientName.split(" ")[0],
    fullName: context.clientName === "Unlisted contact" ? "" : context.clientName,
    staffName: context.staffName,
    site: context.site ?? "",
    date: context.appointmentLabel ?? "",
    feedbackLink: link
  };
  let message = template.body.replace(/\{\{(\w+)\}\}/g, (token, key: string) => {
    if (key === "clientName") return values.fullName;
    return Object.hasOwn(values, key) ? values[key] : token;
  });
  if (context.clientName === "Unlisted contact") message = message.replace(/^\s*Hi\s*,?\s*/i, "Hello, ");
  return message;
}

function dateTimeLabel(timestamp: string) {
  return new Intl.DateTimeFormat("en-AU", { dateStyle: "medium", timeStyle: "short" }).format(new Date(timestamp));
}

export default function FeedbackRequestModal({
  context,
  onClose,
  onSent
}: {
  context: FeedbackRequestContext;
  onClose: () => void;
  onSent?: () => void;
}) {
  const [feedbackSettings] = useState(getFeedbackSettings);
  const [templates] = useState(() => getSmsTemplates().filter((item) => item.active && item.category === "Feedback"));
  const [canEditMessage] = useState(getFeedbackTemplateEditingAllowed);
  const [feedbackLink, setFeedbackLink] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const template = templates.find((item) => item.id === feedbackSettings.feedbackTemplateId);
  const records = getCommunicationRecords();
  const relatedRequests = records.filter((record) =>
    record.category === "Feedback" &&
    record.status !== "Failed" &&
    ((context.appointmentId && record.appointmentId === context.appointmentId) ||
      (context.welfareCheckId && record.welfareCheckId === context.welfareCheckId))
  ).sort((left, right) => Date.parse(right.timestamp) - Date.parse(left.timestamp));
  const previousRequest = relatedRequests[0];
  const resendCount = relatedRequests.length > 1 ? relatedRequests.length - 1 : 0;
  const maximumResends = feedbackSettings.maxResends === "Unlimited" ? Infinity : Number(feedbackSettings.maxResends);
  const resendAllowed = feedbackSettings.allowResend && resendCount < maximumResends;
  const sourceAvailable = {
    "Create SMS": feedbackSettings.availability.createSms,
    Bookings: feedbackSettings.availability.bookings,
    "Confirmed Booking": feedbackSettings.availability.confirmedBookings,
    "Welfare Check": feedbackSettings.availability.welfareChecks
  }[context.source];
  const resolvedMessage = useMemo(
    () => template && feedbackLink ? fillFeedbackTemplate(template, context, feedbackLink) : "",
    [template, feedbackLink, context.clientName, context.staffName, context.site, context.appointmentLabel]
  );

  useEffect(() => {
    let active = true;
    getConfiguredFeedbackLink({ clientId: context.clientId, bookingId: context.appointmentId, welfareCheckId: context.welfareCheckId })
      .then((link) => {
        if (!active) return;
        setFeedbackLink(link);
        setMessage(template ? fillFeedbackTemplate(template, context, link) : "");
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : "The configured Feedback link could not be loaded.");
      });
    return () => { active = false; };
  }, [context.clientId, context.clientName, context.mobile, context.staffName, context.site, context.appointmentId, context.sessionNumber, context.appointmentLabel, context.welfareCheckId, context.source, templates, template]);

  async function sendFeedbackRequest() {
    if (!sourceAvailable) {
      setError("Feedback Requests are disabled for this entry point in Communication Settings.");
      return;
    }
    if (!message.trim() || !feedbackLink || !template) {
      setError("Choose an active Feedback template and confirm the Feedback link before sending.");
      return;
    }
    if (previousRequest && !resendAllowed) {
      setError("Resending is disabled or the configured resend limit has been reached.");
      return;
    }
    setSending(true);
    setError("");
    const timestamp = new Date().toISOString();
    try {
      const result = await smsService.send({ to: context.mobile, body: message, category: "Feedback" });
      const deliveryStatus = result.status === "sent" ? "Sent" : "Failed";
      recordCommunication({
        id: `COM-${Date.now()}`,
        clientId: context.clientId,
        recipientName: context.clientName,
        recipientNumber: context.mobile,
        channel: "SMS",
        direction: "Sent",
        title: "Feedback Request",
        timestamp,
        status: deliveryStatus,
        deliveryStatus,
        staff: context.staffName,
        relatedAppointment: context.appointmentLabel,
        appointmentId: context.appointmentId,
        sessionNumber: context.sessionNumber,
        welfareCheckId: context.welfareCheckId,
        category: "Feedback",
        source: context.source,
        feedbackLink,
        feedbackQuestionSetId: feedbackSettings.activeQuestionSetId,
        feedbackResponseReceived: false,
        templateId: template.id,
        templateUsed: template.name,
        message
      });
      onSent?.();
      onClose();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The Feedback Request could not be sent. Please try again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="feedback-request-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="feedback-request-dialog" role="dialog" aria-modal="true" aria-labelledby="feedback-request-title">
        <div className="feedback-request-heading">
          <div><p className="eyebrow">CLIENT ENGAGEMENT</p><h3 id="feedback-request-title">Send Feedback Request</h3></div>
          <button type="button" aria-label="Close Feedback Request" onClick={onClose}>×</button>
        </div>
        <dl className="feedback-request-context">
          <div><dt>Client</dt><dd>{context.clientName}</dd></div>
          <div><dt>Mobile</dt><dd>{context.mobile}</dd></div>
          {context.sessionNumber !== undefined && <div><dt>Session</dt><dd>Session {context.sessionNumber}</dd></div>}
          {context.appointmentLabel && <div><dt>Appointment</dt><dd>{context.appointmentLabel}</dd></div>}
          {context.welfareCheckId && <div><dt>Related Welfare Check</dt><dd>{context.welfareCheckId}</dd></div>}
          <div><dt>Staff Member</dt><dd>{context.staffName}</dd></div>
          {context.site && <div><dt>Site</dt><dd>{context.site}</dd></div>}
        </dl>
        {previousRequest && feedbackSettings.warnIfAlreadySent && (
          <aside className="feedback-request-warning">
            <strong>Feedback request already sent</strong>
            <span>Sent: {dateTimeLabel(previousRequest.timestamp)}</span>
            {resendAllowed ? <span>Resend Feedback Request is available.</span> : <span>Resending is disabled or the configured limit has been reached.</span>}
          </aside>
        )}
        {context.unattended && (
          <aside className="feedback-request-warning">
            <strong>This appointment has not been marked Attended.</strong>
            <span>Send feedback request anyway?</span>
          </aside>
        )}
        {template ? <div className="feedback-request-link"><strong>Feedback Template</strong><span>{template.name}</span></div> : <p className="feedback-request-error">The configured Feedback SMS template is unavailable. Select an active Feedback template in Communication Settings.</p>}
        <label className="feedback-request-field">
          Message Preview
          <textarea rows={5} value={message || resolvedMessage} readOnly={!canEditMessage} onChange={(event) => setMessage(event.target.value)} />
          {!canEditMessage && <small>Message editing is disabled in Communication Settings.</small>}
        </label>
        <div className="feedback-request-link"><strong>Feedback Link</strong><a href={feedbackLink || undefined} target="_blank" rel="noreferrer">{feedbackLink || "Loading configured link…"}</a></div>
        {error && <p className="feedback-request-error" role="alert">{error}</p>}
        <div className="feedback-request-actions">
          <button type="button" onClick={onClose}>Cancel</button>
          <button type="button" className="primary-button" disabled={sending || !sourceAvailable || !context.mobile.trim() || !template || !feedbackLink || Boolean(previousRequest && !resendAllowed)} onClick={() => void sendFeedbackRequest()}>
            {sending ? "Sending…" : previousRequest ? "Resend Feedback Request" : context.unattended ? "Send Anyway" : "Send Feedback Request"}
          </button>
        </div>
      </section>
    </div>
  );
}
