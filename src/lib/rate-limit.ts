const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 8;
const MAX_REQUESTS_PER_IP_PER_DAY = 40;
const HARD_DAILY_CAP_USD = 5.0;

interface DailyBudgetState {
  dateKey: string;
  spentUsd: number;
  bucketDailyCounts: Map<string, number>;
}

const bucketWindowHits = new Map<string, number[]>();

let budgetState: DailyBudgetState = {
  dateKey: getUtcDateKey(),
  spentUsd: 0,
  bucketDailyCounts: new Map(),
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
      bucketDailyCounts: new Map(),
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

export function checkAndRecordBucketRateLimit(
  bucket: string,
  ip: string,
  maxPerMinute = MAX_REQUESTS_PER_WINDOW,
  maxPerDay = MAX_REQUESTS_PER_IP_PER_DAY
): {
  allowed: boolean;
  retryAfterSeconds?: number;
  reason?: "minute_limit" | "daily_ip_limit";
} {
  rollDayIfNeeded();
  const key = `${bucket}:${ip}`;
  const now = Date.now();
  const windowStart = now - WINDOW_MS;

  const recentHits = (bucketWindowHits.get(key) ?? []).filter(
    (ts) => ts > windowStart
  );
  if (recentHits.length >= maxPerMinute) {
    const oldest = recentHits[0] ?? now;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + WINDOW_MS - now) / 1000)
    );
    bucketWindowHits.set(key, recentHits);
    return { allowed: false, retryAfterSeconds, reason: "minute_limit" };
  }

  const dailyCount = budgetState.bucketDailyCounts.get(key) ?? 0;
  if (dailyCount >= maxPerDay) {
    return { allowed: false, reason: "daily_ip_limit" };
  }

  recentHits.push(now);
  bucketWindowHits.set(key, recentHits);
  budgetState.bucketDailyCounts.set(key, dailyCount + 1);
  return { allowed: true };
}

export function checkAndRecordIpRateLimit(ip: string) {
  return checkAndRecordBucketRateLimit(
    "intake",
    ip,
    MAX_REQUESTS_PER_WINDOW,
    MAX_REQUESTS_PER_IP_PER_DAY
  );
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
