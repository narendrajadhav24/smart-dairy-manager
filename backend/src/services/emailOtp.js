
const crypto = require("crypto");

function hashOtp(otp) {
  return crypto
    .createHash("sha256")
    .update(String(otp))
    .digest("hex");
}

async function sendOtpEmail({ to, otp, purpose }) {
  const subject =
    purpose === "register"
      ? "Verify your Dairy Management account"
      : "Reset your Dairy Management password";

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:520px;margin:auto">
      <h2>Dairy Management</h2>
      <p>Your verification code is:</p>
      <p style="font-size:32px;font-weight:bold;letter-spacing:8px">
        ${otp}
      </p>
      <p>This code expires in 5 minutes. Do not share it with anyone.</p>
      <p>If you did not request this code, you can ignore this email.</p>
    </div>
  `;

  // Development OTP mode is permitted only in staging.
  // Never enable these settings on the production service.
  const isStaging =
    process.env.STAGING_MODE === "true";

  const isDevOtpEnabled =
    process.env.DEV_OTP_MODE === "true";

  if (isStaging && isDevOtpEnabled) {
    console.log(
      `[DEV OTP] purpose=${purpose} email=${to} otp=${otp} (staging only)`
    );

    return { mode: "development" };
  }

  // Production and all other environments use Resend.
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;

  if (!apiKey || !from) {
    throw new Error(
      "Email delivery is not configured. Set RESEND_API_KEY and EMAIL_FROM."
    );
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject,
      html,
    }),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data.message || "Unable to send verification email"
    );
  }

  return {
    mode: "email",
    id: data.id || null,
  };
}

module.exports = {
  hashOtp,
  sendOtpEmail,
};
