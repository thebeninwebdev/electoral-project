export async function sendPasswordResetEmail(to: string, url: string) {
  const apiKey = process.env.RESEND_API_KEY;
  const address = process.env.EMAIL_FROM_ADDRESS;
  const name = process.env.EMAIL_FROM_NAME || "National Electoral Portal";
  if (!apiKey || !address) {
    throw new Error("Password reset email is not configured.");
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: `${name} <${address}>`,
      to: [to],
      subject: "Reset your National Electoral Portal password",
      text: [
        "A password reset was requested for your National Electoral Portal account.",
        "",
        "Open this link to choose a new password:",
        url,
        "",
        "This link expires in 30 minutes and can only be used once.",
        "If you did not request this, you can ignore this email.",
      ].join("\n"),
    }),
    signal: AbortSignal.timeout(15_000),
  });

  if (!response.ok) {
    // Do not log the API key, recipient, reset token, or provider response.
    throw new Error(`Password reset email delivery failed (HTTP ${response.status}).`);
  }
}
