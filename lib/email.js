import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT) || 587,
  secure: process.env.SMTP_SECURE === "true",
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

export function isSmtpConfigured() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

export function getAppUrl() {
  const configured = process.env.APP_URL?.trim();
  if (!configured) return process.env.NODE_ENV === "production" ? null : "http://localhost:3000";
  try {
    const url = new URL(configured);
    if ((url.protocol !== "https:" && url.protocol !== "http:") || (process.env.NODE_ENV === "production" && url.protocol !== "https:") || url.username || url.password) return null;
    return url.origin;
  } catch {
    return null;
  }
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getSenderAndRecipient() {
  const to = process.env.CONTACT_TO_EMAIL || process.env.EMAIL_USER || process.env.SMTP_USER;
  const fromEmail = process.env.EMAIL_USER || process.env.SMTP_USER || "noreply@example.com";
  if (!to) {
    throw new Error("CONTACT_TO_EMAIL, EMAIL_USER, or SMTP_USER is not configured.");
  }
  return { to, fromEmail };
}

export async function sendContactEmail({ name, email, category = "co-dev", budgetRange, timeline, message }) {
  const { to, fromEmail } = getSenderAndRecipient();

  const safeName = name.replace(/[\r\n]+/g, " ").slice(0, 80);
  const inquiryLabel = ({ playtest: "Playtest", "co-dev": "Co-development", publishing: "Publishing", art: "Art" })[category] || "Studio inquiry";
  await transporter.sendMail({
    from: `"Gaming" <${fromEmail}>`,
    to,
    replyTo: email,
    subject: `[Gaming] ${inquiryLabel} from ${safeName}`,
    text: `New ${inquiryLabel.toLowerCase()} inquiry from Gaming website\n\nName: ${safeName}\nEmail: ${email}\nBudget: ${budgetRange || "Not specified"}\nTimeline: ${timeline || "Flexible"}\nMessage:\n${message}`,
    html: `
      <h2 style="margin-top:0">New ${escapeHtml(inquiryLabel)} from Gaming website</h2>
      <p><strong>Name:</strong> ${escapeHtml(safeName)}</p>
      <p><strong>Email:</strong> ${escapeHtml(email)}</p>
      <p><strong>Budget:</strong> ${escapeHtml(budgetRange || "Not specified")}</p>
      <p><strong>Timeline:</strong> ${escapeHtml(timeline || "Flexible")}</p>
      <p><strong>Message:</strong><br/>${escapeHtml(message).replace(/\n/g, "<br/>")}</p>
    `,
  });
}

export async function sendPasswordResetEmail({ email, resetUrl }) {
  const { to, fromEmail } = getSenderAndRecipient();
  await transporter.sendMail({
    from: `"Gaming" <${fromEmail}>`,
    to: email,
    subject: "Reset your Gaming Studio password",
    text: `Use this link to reset your password. It expires in 30 minutes.\n\n${resetUrl}`,
    html: `<p>Use this link to reset your password. It expires in 30 minutes.</p><p><a href="${escapeHtml(resetUrl)}">Reset password</a></p>`,
  });
}

export async function sendSubscriptionEmail({ email, unsubscribeUrl }) {
  const { fromEmail } = getSenderAndRecipient();
  await transporter.sendMail({
    from: `"Gaming" <${fromEmail}>`,
    to: email,
    subject: "Gaming Studio notes subscription",
    text: `You subscribed to occasional studio notes. To unsubscribe, use this link:\n\n${unsubscribeUrl}`,
    html: `<p>You subscribed to occasional studio notes.</p><p><a href="${escapeHtml(unsubscribeUrl)}">Unsubscribe</a></p>`,
  });
}

export default transporter;
