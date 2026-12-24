export interface ReportEmailParams {
  to: string;
  reportUrl: string;
  annualSavingsUsd: number;
  currentMonthlyUsd: number;
  optimizedMonthlyUsd: number;
  signupType: "save_report" | "price_drop_alert";
}

export async function sendReportEmail(
  params: ReportEmailParams
): Promise<{ sent: boolean; mode: "resend" | "dev_logged" }> {
  const apiKey = process.env.RESEND_API_KEY;
  const from =
    process.env.EMAIL_FROM || "TokenTrim by Meterline <reports@meterline.dev>";

  const subject =
    params.signupType === "price_drop_alert"
      ? "You're subscribed to TokenTrim price-drop alerts (+ your saved stack)"
      : `Your TokenTrim LLM Cost Report — $${Math.round(params.annualSavingsUsd).toLocaleString("en-US")}/yr potential savings`;

  const textBody = [
    params.signupType === "price_drop_alert"
      ? "Thanks for running a TokenTrim audit. Your stack is already lean, and we'll notify you when model prices drop."
      : "Your TokenTrim by Meterline LLM cost breakdown is ready.",
    "",
    `Current monthly spend: $${params.currentMonthlyUsd.toFixed(2)}/mo`,
    `Optimised monthly spend (with Meterline 20%): $${params.optimizedMonthlyUsd.toFixed(2)}/mo`,
    `Projected annual savings: $${Math.round(params.annualSavingsUsd).toLocaleString("en-US")}/yr`,
    "",
    `View and share your public report (email & company stripped): ${params.reportUrl}`,
  ].join("\n");

  const htmlBody = `
    <div style="font-family:system-ui,-apple-system,sans-serif;max-width:560px;margin:0 auto;color:#0f172a;">
      <h2 style="color:#065f46;">TokenTrim by Meterline</h2>
      <p>${
        params.signupType === "price_drop_alert"
          ? "Your stack is already cost-efficient. We've saved your baseline and will alert you when prices drop for your models."
          : "Your LLM cost optimization report is saved and ready to share."
      }</p>
      <table style="width:100%;border-collapse:collapse;margin:16px 0;background:#f8fafc;border:1px solid #e2e8f0;">
        <tr><td style="padding:10px 12px;">Current monthly spend</td><td style="padding:10px 12px;text-align:right;font-weight:700;">$${params.currentMonthlyUsd.toFixed(2)}/mo</td></tr>
        <tr><td style="padding:10px 12px;">Optimised monthly spend</td><td style="padding:10px 12px;text-align:right;font-weight:700;color:#047857;">$${params.optimizedMonthlyUsd.toFixed(2)}/mo</td></tr>
        <tr><td style="padding:10px 12px;">Projected annual savings</td><td style="padding:10px 12px;text-align:right;font-weight:700;">$${Math.round(params.annualSavingsUsd).toLocaleString("en-US")}/yr</td></tr>
      </table>
      <p><a href="${params.reportUrl}" style="display:inline-block;background:#047857;color:#ffffff;padding:10px 18px;border-radius:8px;text-decoration:none;font-weight:600;">View Saved Report</a></p>
      <p style="font-size:12px;color:#475569;">Public links strip your email address and company name.</p>
    </div>
  `;

  if (!apiKey) {
    console.info(
      `[email:dev-fallback] RESEND_API_KEY not set. Would send "${subject}" to ${params.to} with link ${params.reportUrl}`
    );
    return { sent: false, mode: "dev_logged" };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        from,
        to: [params.to],
        subject,
        text: textBody,
        html: htmlBody,
      }),
      signal: AbortSignal.timeout(10_000),
    });

    if (!res.ok) {
      console.warn(`[email:resend] Failed with HTTP ${res.status}`);
      return { sent: false, mode: "dev_logged" };
    }

    return { sent: true, mode: "resend" };
  } catch (err) {
    console.warn("[email:resend] Request error:", err);
    return { sent: false, mode: "dev_logged" };
  }
}
