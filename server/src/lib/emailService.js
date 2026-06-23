import nodemailer from 'nodemailer';

function createTransport() {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;

  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    return null;
  }

  return nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT) || 587,
    secure: Number(SMTP_PORT) === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS }
  });
}

/**
 * Send a 6-digit OTP to the customer's email.
 * Falls back to a console log in development when SMTP is not configured.
 */
export async function sendOtpEmail({ toEmail, otp, restaurantName }) {
  const from = process.env.SMTP_FROM || process.env.SMTP_USER || 'noreply@qrunch.app';
  const transport = createTransport();

  const subject = `${otp} is your ${restaurantName} verification code`;
  const html = `
    <div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:32px 24px;background:#0f172a;color:#f1f5f9;border-radius:12px;">
      <h2 style="margin:0 0 8px;font-size:20px;color:#22d3ee;">Your verification code</h2>
      <p style="color:#94a3b8;margin:0 0 28px;font-size:14px;">
        Enter this code on the <strong style="color:#f1f5f9">${restaurantName}</strong> ordering screen.
        It expires in <strong style="color:#f1f5f9">10 minutes</strong>.
      </p>
      <div style="background:#1e293b;border:1px solid #334155;border-radius:10px;padding:24px;text-align:center;">
        <span style="font-size:42px;font-weight:800;letter-spacing:0.25em;color:#22c55e;">${otp}</span>
      </div>
      <p style="color:#475569;font-size:12px;margin:20px 0 0;">
        If you didn't request this, you can safely ignore this email.
      </p>
    </div>
  `;

  if (!transport) {
    // Dev fallback — print to console so dev can test without SMTP
    // eslint-disable-next-line no-console
    console.log(`\n📧  OTP EMAIL (no SMTP configured)\n   To: ${toEmail}\n   Code: ${otp}\n`);
    return;
  }

  await transport.sendMail({
    from,
    to: toEmail,
    subject,
    html,
    text: `Your ${restaurantName} verification code is ${otp}. It expires in 10 minutes.`
  });
}
