import { NextRequest, NextResponse } from "next/server";
import { evaluatePortfolio } from "@/lib/cost-engine";
import { saveReportAndLead } from "@/lib/db";
import { sendReportEmail } from "@/lib/email";
import { leadCaptureRequestSchema } from "@/lib/lead-schema";
import {
  checkAndRecordBucketRateLimit,
  getClientIp,
} from "@/lib/rate-limit";

function resolveAppOrigin(request: NextRequest): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/+$/, "");
  if (configured) return configured;
  return request.nextUrl.origin;
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request.headers);
  const rateCheck = checkAndRecordBucketRateLimit("leads", ip, 5, 20);
  if (!rateCheck.allowed) {
    const headers = rateCheck.retryAfterSeconds
      ? { "Retry-After": String(rateCheck.retryAfterSeconds) }
      : undefined;
    return NextResponse.json(
      {
        ok: false,
        error: "rate_limited",
        message:
          "Too many report submissions from your connection. Please wait a minute and try again.",
      },
      { status: 429, headers }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "bad_request", message: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const parsed = leadCaptureRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: "validation_error",
        message:
          parsed.error.issues[0]?.message ?? "Invalid lead capture details.",
      },
      { status: 400 }
    );
  }

  try {
    const results = evaluatePortfolio(parsed.data.workloadLines);
    const saved = await saveReportAndLead({
      lead: parsed.data,
      results,
    });

    const reportPath = `/r/${saved.slug}`;
    const reportUrl = `${resolveAppOrigin(request)}${reportPath}`;

    const emailResult = await sendReportEmail({
      to: parsed.data.email,
      reportUrl,
      annualSavingsUsd: results.annualSavingsWithMeterline,
      currentMonthlyUsd: results.currentMonthlyTotal,
      optimizedMonthlyUsd: results.finalWithMeterlineMonthlyTotal,
      signupType: parsed.data.signupType,
    });

    return NextResponse.json({
      ok: true,
      slug: saved.slug,
      reportPath,
      reportUrl,
      storageMode: saved.storageMode,
      emailMode: emailResult.mode,
      emailSent: emailResult.sent,
    });
  } catch (err) {
    console.error("[api/leads] Failed to save report:", err);
    return NextResponse.json(
      {
        ok: false,
        error: "server_error",
        message:
          "Could not save your report right now. Please try again in a moment.",
      },
      { status: 500 }
    );
  }
}
