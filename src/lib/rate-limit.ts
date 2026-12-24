const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 8;
const MAX_REQUESTS_PER_IP_PER_DAY = 40;
const HARD_DAILY_CAP_USD = 5.0;

interface DailyBudgetState {
  dateKey: string;
  spentUsd: number;
  ipDailyCounts: Map<string, number>;
}

const ipWindowHits = new Map<string, number[]>();

let budgetState: DailyBudgetState = {
  dateKey: getUtcDateKey(),
  spentUsd: 0,
  ipDailyCounts: new Map(),
};

function getUtcDateKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function rollDayIfNeeded(): void {
  const today = getUtcDateKey();
  if (budgetState.dateKey !== today) {
    budgetState = {
      dateKey: today,
      spentUsd: 0,
      ipDailyCounts: new Map(),
    };
  }
}

export function getDailySpendCapUsd(): number {
  const raw = process.env.DAILY_LLM_SPEND_CAP_USD;
  if (!raw) return HARD_DAILY_CAP_USD;
  const parsed = Number.parseFloat(raw);
  if (Number.isNaN(parsed) || parsed <= 0) return HARD_DAILY_CAP_USD;
  return Math.min(HARD_DAILY_CAP_USD, parsed);
}

export function checkAndRecordIpRateLimit(ip: string): {
  allowed: boolean;
  retryAfterSeconds?: number;
  reason?: "minute_limit" | "daily_ip_limit";
} {
  rollDayIfNeeded();
  const now = Date.now();
  const windowStart = now - WINDOW_MS;

  const recentHits = (ipWindowHits.get(ip) ?? []).filter(
    (ts) => ts > windowStart
  );
  if (recentHits.length >= MAX_REQUESTS_PER_WINDOW) {
    const oldest = recentHits[0] ?? now;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + WINDOW_MS - now) / 1000)
    );
    ipWindowHits.set(ip, recentHits);
    return { allowed: false, retryAfterSeconds, reason: "minute_limit" };
  }

  const dailyCount = budgetState.ipDailyCounts.get(ip) ?? 0;
  if (dailyCount >= MAX_REQUESTS_PER_IP_PER_DAY) {
    return { allowed: false, reason: "daily_ip_limit" };
  }

  recentHits.push(now);
  ipWindowHits.set(ip, recentHits);
  budgetState.ipDailyCounts.set(ip, dailyCount + 1);
  return { allowed: true };
}

export function canSpendEstimatedCost(estimatedUsd: number): boolean {
  rollDayIfNeeded();
  return budgetState.spentUsd + estimatedUsd <= getDailySpendCapUsd();
}

export function recordLlmSpend(actualUsd: number): void {
  rollDayIfNeeded();
  if (actualUsd > 0) {
    budgetState.spentUsd += actualUsd;
  }
}

export function getClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "127.0.0.1";
}
