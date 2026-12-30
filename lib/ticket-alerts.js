import nodemailer from "nodemailer";
import prisma from "@/lib/prisma";
import twilioClient from "@/lib/twilio";

/** Phone number in the +15551234567 form Twilio needs, or null if it isn't a valid number. */
export function normalizePhone(input) {
  const raw = String(input ?? "").trim();
  if (!/^\+?[\d\s().-]+$/.test(raw)) return null;
  const digits = raw.replace(/\D/g, "");
  if (raw.startsWith("+")) return /^[1-9]\d{7,14}$/.test(digits) ? `+${digits}` : null;
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith("1")) return `+${digits}`;
  return null;
}

export function isEmail(input) {
  return /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(String(input ?? ""));
}

/** Which kinds of alert this server has credentials for. */
export function alertChannels() {
  const { TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_PHONE_NUMBER, SMTP_HOST, SMTP_FROM } = process.env;
  return {
    sms: Boolean(TWILIO_ACCOUNT_SID && TWILIO_AUTH_TOKEN && TWILIO_PHONE_NUMBER),
    email: Boolean(SMTP_HOST && SMTP_FROM),
  };
}

function sendEmail({ to, subject, text }) {
  const port = Number(process.env.SMTP_PORT) || 587;
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD } : undefined,
    connectionTimeout: 15000,
  });
  return transport.sendMail({ from: process.env.SMTP_FROM, to, subject, text });
}

/**
 * Tells the manager who owns the ticket's property about a new ticket, by text
 * and/or email as chosen in Settings. Never throws: a failed alert is logged
 * and must not affect the ticket itself.
 */
export async function alertNewTicket(ticketId) {
  try {
    const ticket = await prisma.ticket.findUnique({
      where: { id: ticketId },
      include: {
        tenant: { select: { name: true } },
        unit: { select: { unitNumber: true, property: { select: { name: true, landlord: true } } } },
      },
    });
    if (!ticket) return;

    const { landlord, name: propertyName } = ticket.unit.property;
    const channels = alertChannels();
    const link = `${process.env.NEXT_PUBLIC_BASE_URL || ""}/admin/tickets/${ticket.id}`;
    const where = `${propertyName}, unit ${ticket.unit.unitNumber}`;

    const jobs = [];
    if (landlord.alertBySms && channels.sms) {
      const to = normalizePhone(landlord.alertPhone || landlord.phone);
      if (to) {
        jobs.push(["text", twilioClient.messages.create({
          to,
          from: process.env.TWILIO_PHONE_NUMBER,
          body: `New ${ticket.priority} priority ticket: ${ticket.category} at ${where}, from ${ticket.tenant.name}. ${link}`,
        })]);
      }
    }
    if (landlord.alertByEmail && channels.email) {
      const to = landlord.alertEmail || landlord.email;
      if (isEmail(to)) {
        jobs.push(["email", sendEmail({
          to,
          subject: `New ticket: ${ticket.category} at ${where}`,
          text: [
            `${ticket.tenant.name} opened a maintenance ticket.`,
            "",
            `Property: ${where}`,
            `Category: ${ticket.category}`,
            `Priority: ${ticket.priority}`,
            "",
            ticket.description,
            "",
            `Open the ticket: ${link}`,
          ].join("\n"),
        })]);
      }
    }

    const results = await Promise.allSettled(jobs.map(([, job]) => job));
    results.forEach((r, i) => {
      if (r.status === "rejected") console.error(`New-ticket ${jobs[i][0]} alert failed:`, r.reason?.message);
    });
  } catch (e) {
    console.error("New-ticket alert failed:", e.message);
  }
}
