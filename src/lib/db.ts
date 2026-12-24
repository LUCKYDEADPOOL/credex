import type { PortfolioCostResult } from "./cost-engine";
import type { LeadCaptureRequest } from "./lead-schema";
import type { WorkloadLine } from "./workload-schema";

export interface StoredReportRecord {
  id: string;
  slug: string;
  workloadLines: WorkloadLine[];
  results: PortfolioCostResult;
  createdAt: string;
}

const devReportsBySlug = new Map<string, StoredReportRecord>();

function generateSlug(): string {
  const bytes = new Uint8Array(6);
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  }
  return Math.random().toString(36).slice(2, 14);
}

function getSupabaseConfig(): { url: string; serviceKey: string } | null {
  const url = process.env.SUPABASE_URL?.replace(/\/+$/, "");
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return { url, serviceKey };
}

export async function saveReportAndLead(params: {
  lead: LeadCaptureRequest;
  results: PortfolioCostResult;
}): Promise<{
  reportId: string;
  slug: string;
  storageMode: "supabase" | "dev_memory";
}> {
  const slug = generateSlug();
  const config = getSupabaseConfig();

  if (!config) {
    const reportId =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `dev-${Date.now()}`;

    devReportsBySlug.set(slug, {
      id: reportId,
      slug,
      workloadLines: params.lead.workloadLines,
      results: params.results,
      createdAt: new Date().toISOString(),
    });

    console.info(
      `[db:dev-fallback] Saved report ${slug} and lead (${params.lead.signupType}) in memory. Configure SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY for persistent Postgres.`
    );

    return { reportId, slug, storageMode: "dev_memory" };
  }

  const headers = {
    "Content-Type": "application/json",
    apikey: config.serviceKey,
    Authorization: `Bearer ${config.serviceKey}`,
    Prefer: "return=representation",
  };

  // 1. Insert public-safe report (no email or companyName stored here)
  const reportRes = await fetch(`${config.url}/rest/v1/reports`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      slug,
      workload_json: params.lead.workloadLines,
      results_json: params.results,
      current_monthly_usd: Number(params.results.currentMonthlyTotal.toFixed(2)),
      optimized_monthly_usd: Number(
        params.results.finalWithMeterlineMonthlyTotal.toFixed(2)
      ),
      annual_savings_usd: Number(
        params.results.annualSavingsWithMeterline.toFixed(2)
      ),
    }),
    signal: AbortSignal.timeout(10_000),
  });

  if (!reportRes.ok) {
    throw new Error(`Supabase report insert failed (${reportRes.status})`);
  }

  const reportRows = (await reportRes.json()) as Array<{
    id: string;
    slug: string;
  }>;
  const reportId = reportRows[0]?.id;
  if (!reportId) {
    throw new Error("Supabase report insert returned no id");
  }

  // 2. Insert lead PII linked to report_id
  const leadRes = await fetch(`${config.url}/rest/v1/leads`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      report_id: reportId,
      email: params.lead.email,
      company_name: params.lead.companyName || null,
      role: params.lead.role || null,
      spend_band: params.lead.spendBand || null,
      signup_type: params.lead.signupType,
      wants_call: params.lead.wantsCall,
    }),
    signal: AbortSignal.timeout(10_000),
  });

  if (!leadRes.ok) {
    throw new Error(`Supabase lead insert failed (${leadRes.status})`);
  }

  return { reportId, slug, storageMode: "supabase" };
}

export async function getPublicReportBySlug(
  slug: string
): Promise<StoredReportRecord | null> {
  const config = getSupabaseConfig();
  if (!config) {
    return devReportsBySlug.get(slug) ?? null;
  }

  const res = await fetch(
    `${config.url}/rest/v1/reports?slug=eq.${encodeURIComponent(slug)}&select=id,slug,workload_json,results_json,created_at&limit=1`,
    {
      headers: {
        apikey: config.serviceKey,
        Authorization: `Bearer ${config.serviceKey}`,
      },
      cache: "no-store",
      signal: AbortSignal.timeout(8_000),
    }
  );

  if (!res.ok) return null;
  const rows = (await res.json()) as Array<{
    id: string;
    slug: string;
    workload_json: WorkloadLine[];
    results_json: PortfolioCostResult;
    created_at: string;
  }>;
  const row = rows[0];
  if (!row) return null;

  return {
    id: row.id,
    slug: row.slug,
    workloadLines: row.workload_json,
    results: row.results_json,
    createdAt: row.created_at,
  };
}
