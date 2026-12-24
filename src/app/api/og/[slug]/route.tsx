import { ImageResponse } from "next/og";
import { getPublicReportBySlug } from "@/lib/db";

function formatUsd(amount: number): string {
  if (amount >= 1000) {
    return `$${Math.round(amount).toLocaleString("en-US")}`;
  }
  if (amount >= 10) {
    return `$${amount.toFixed(0)}`;
  }
  return `$${amount.toFixed(2)}`;
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const report = await getPublicReportBySlug(slug);

  const annualSavings = report
    ? formatUsd(report.results.annualSavingsWithMeterline)
    : "$0";
  const currentMonthly = report
    ? formatUsd(report.results.currentMonthlyTotal)
    : "$0";
  const optimizedMonthly = report
    ? formatUsd(report.results.finalWithMeterlineMonthlyTotal)
    : "$0";
  const workloadCount = report ? report.workloadLines.length : 0;

  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#0f172a",
          color: "#f8fafc",
          padding: "56px 64px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          <div
            style={{
              width: "48px",
              height: "48px",
              borderRadius: "12px",
              backgroundColor: "#047857",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "26px",
              fontWeight: 700,
              color: "#ffffff",
            }}
          >
            M
          </div>
          <div style={{ fontSize: "28px", fontWeight: 700 }}>
            TokenTrim by Meterline
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <div
            style={{
              fontSize: "22px",
              textTransform: "uppercase",
              letterSpacing: "0.08em",
              color: "#6ee7b7",
              fontWeight: 600,
            }}
          >
            {report ? "LLM Cost Optimization Report" : "LLM Cost Optimizer"}
          </div>
          <div
            style={{
              fontSize: "76px",
              fontWeight: 800,
              lineHeight: 1.05,
              color: "#ffffff",
            }}
          >
            {report ? `${annualSavings}/yr Saved` : "Audit Your LLM Spend"}
          </div>
          <div style={{ fontSize: "28px", color: "#cbd5e1" }}>
            {report
              ? `${currentMonthly}/mo → ${optimizedMonthly}/mo across ${workloadCount} workload${workloadCount === 1 ? "" : "s"}`
              : "Deterministic model downgrade, caching, batch & routing savings"}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontSize: "20px",
            color: "#94a3b8",
            borderTop: "1px solid #334155",
            paddingTop: "24px",
          }}
        >
          <span>Model Downgrade · Caching · Batch · Routing · Meterline 20%</span>
          <span>No PII · Public Share</span>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
    }
  );
}
