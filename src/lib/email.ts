import "server-only";
import nodemailer from "nodemailer";

export interface SendRegistrationEmailInput {
  to: string;
  participantName: string | null;
  registrationCode: string;
  eventName: string;
  eventSlug: string;
  eventStartTime: Date;
  eventEndTime: Date;
  isOnline: boolean;
  venue: string;
  organizerName: string;
  ticketCategoryName: string | null;
}

export interface EmailSendResult {
  sent: boolean;
  skipped?: boolean;
  error?: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatEmailSchedule(start: Date, end: Date): {
  dateLabel: string;
  timeLabel: string;
} {
  const dateLabel = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(start);

  const timeFmt = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
    timeZoneName: "short",
  });

  return {
    dateLabel,
    timeLabel: `${timeFmt.format(start)} – ${timeFmt.format(end)}`,
  };
}

/**
 * Sends a registration confirmation email via Nodemailer SMTP.
 * Gracefully logs and returns without throwing if SMTP is unconfigured or fails.
 */
export async function sendRegistrationConfirmationEmail(
  input: SendRegistrationEmailInput
): Promise<EmailSendResult> {
  const host = process.env.SMTP_HOST?.trim();
  const portRaw = process.env.SMTP_PORT?.trim();
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();
  const from =
    process.env.EMAIL_FROM?.trim() || "EventCraft <noreply@eventcraft.local>";

  const attendeeName = input.participantName?.trim() || "Participant";
  const ticketLabel = input.ticketCategoryName?.trim() || "Free Admission";
  const appUrl = (
    process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"
  ).replace(/\/$/, "");
  const confirmationUrl = `${appUrl}/event/${input.eventSlug}/confirmation/${input.registrationCode}`;
  const { dateLabel, timeLabel } = formatEmailSchedule(
    input.eventStartTime,
    input.eventEndTime
  );

  if (!host || !user || !pass) {
    console.info(
      `[Email Sandbox] SMTP not configured. Would send confirmation to ${input.to} | Code: ${input.registrationCode} | Event: ${input.eventName} | Ticket: ${ticketLabel}`
    );
    return { sent: false, skipped: true };
  }

  const port = Number(portRaw || "587");
  const secure = port === 465;

  const html = `
<!DOCTYPE html>
<html>
  <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f8fafc; margin: 0; padding: 24px; color: #09090b;">
    <div style="max-width: 560px; margin: 0 auto; background: #ffffff; border: 1px solid #e4e4e7; border-radius: 12px; overflow: hidden;">
      <div style="background: #18181b; color: #ffffff; padding: 24px;">
        <p style="margin: 0 0 6px 0; font-size: 12px; text-transform: uppercase; letter-spacing: 0.08em; opacity: 0.75;">Registration Confirmed</p>
        <h1 style="margin: 0; font-size: 22px; line-height: 1.3;">${escapeHtml(input.eventName)}</h1>
      </div>
      <div style="padding: 24px; line-height: 1.6; font-size: 14px;">
        <p style="margin-top: 0;">Hi ${escapeHtml(attendeeName)},</p>
        <p>Your free registration for <strong>${escapeHtml(input.eventName)}</strong> (organized by ${escapeHtml(input.organizerName)}) is confirmed.</p>

        <div style="background: #f4f4f5; border-radius: 8px; padding: 16px; margin: 20px 0;">
          <p style="margin: 0 0 8px 0; font-size: 12px; color: #52525b; text-transform: uppercase; letter-spacing: 0.05em;">Registration ID</p>
          <p style="margin: 0 0 12px 0; font-size: 20px; font-weight: 700; font-family: monospace; letter-spacing: 0.06em;">${escapeHtml(input.registrationCode)}</p>
          <p style="margin: 4px 0;"><strong>Ticket Category:</strong> ${escapeHtml(ticketLabel)}</p>
          <p style="margin: 4px 0;"><strong>Date:</strong> ${escapeHtml(dateLabel)}</p>
          <p style="margin: 4px 0;"><strong>Time:</strong> ${escapeHtml(timeLabel)}</p>
          <p style="margin: 4px 0;"><strong>${input.isOnline ? "Access / Platform" : "Venue"}:</strong> ${escapeHtml(input.venue)}</p>
        </div>

        <p style="margin: 20px 0;">
          <a href="${escapeHtml(confirmationUrl)}" style="display: inline-block; background: #18181b; color: #ffffff; text-decoration: none; padding: 10px 18px; border-radius: 8px; font-weight: 600;">View Ticket &amp; QR Pass</a>
        </p>

        <p style="margin-bottom: 0; color: #71717a; font-size: 12px;">Keep your registration ID handy for event check-in.</p>
      </div>
    </div>
  </body>
</html>`.trim();

  const text = [
    `Registration Confirmed: ${input.eventName}`,
    `Hi ${attendeeName},`,
    ``,
    `Your registration is confirmed!`,
    `Registration ID: ${input.registrationCode}`,
    `Ticket Category: ${ticketLabel}`,
    `Date: ${dateLabel}`,
    `Time: ${timeLabel}`,
    `${input.isOnline ? "Online Access" : "Venue"}: ${input.venue}`,
    ``,
    `View your QR ticket: ${confirmationUrl}`,
  ].join("\n");

  try {
    const transporter = nodemailer.createTransport({
      host,
      port: Number.isFinite(port) ? port : 587,
      secure,
      auth: { user, pass },
    });

    const info = await transporter.sendMail({
      from,
      to: input.to,
      subject: `Registration Confirmed: ${input.eventName} (${input.registrationCode})`,
      text,
      html,
    });

    console.info(
      `[Email] Confirmation sent to ${input.to} | Code: ${input.registrationCode} | messageId=${info.messageId}`
    );

    return { sent: true };
  } catch (error) {
    console.error("Failed to send confirmation email:", error);
    return {
      sent: false,
      error:
        error instanceof Error ? error.message : "Unknown email delivery error",
    };
  }
}
