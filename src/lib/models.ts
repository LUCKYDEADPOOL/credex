export type ProviderId =
  | "openai"
  | "anthropic"
  | "google"
  | "mistral"
  | "deepseek"
  | "groq";

export type ModelTier = "flagship" | "mid-tier" | "smallest";

export interface ModelSpec {
  id: string;
  name: string;
  providerId: ProviderId;
  tier: ModelTier;
  contextWindow: number;
  supportsPromptCaching: boolean;
  supportsBatch: boolean;
  notes: string;
}

export interface ProviderSpec {
  id: ProviderId;
  name: string;
  subtitle: string;
}

export const PROVIDERS: readonly ProviderSpec[] = [
  { id: "openai", name: "OpenAI", subtitle: "GPT-4o & GPT-4.1 family" },
  { id: "anthropic", name: "Anthropic", subtitle: "Claude 4 & 3.5 family" },
  { id: "google", name: "Google (Gemini)", subtitle: "Gemini 2.5 family" },
  { id: "mistral", name: "Mistral", subtitle: "Mistral Large, Medium & Small" },
  { id: "deepseek", name: "DeepSeek", subtitle: "Reasoner & Chat models" },
  {
    id: "groq",
    name: "Groq (Llama Open-Weight)",
    subtitle: "Hosted Llama 4 & 3.x",
  },
] as const;

export const MODELS: readonly ModelSpec[] = [
  // OpenAI
  {
    id: "gpt-4o",
    name: "GPT-4o",
    providerId: "openai",
    tier: "flagship",
    contextWindow: 128_000,
    supportsPromptCaching: true,
    supportsBatch: true,
    notes: "Multimodal flagship for complex reasoning and chat",
  },
  {
    id: "gpt-4.1-mini",
    name: "GPT-4.1 mini",
    providerId: "openai",
    tier: "mid-tier",
    contextWindow: 1_000_000,
    supportsPromptCaching: true,
    supportsBatch: true,
    notes: "Balanced speed, instruction following, and cost",
  },
  {
    id: "gpt-4.1-nano",
    name: "GPT-4.1 nano",
    providerId: "openai",
    tier: "smallest",
    contextWindow: 1_000_000,
    supportsPromptCaching: true,
    supportsBatch: true,
    notes: "Ultra-low latency for classification and extraction",
  },

  // Anthropic
  {
    id: "claude-opus-4-1",
    name: "Claude Opus 4.1",
    providerId: "anthropic",
    tier: "flagship",
    contextWindow: 200_000,
    supportsPromptCaching: true,
    supportsBatch: true,
    notes: "Highest-capability Claude for complex coding & agents",
  },
  {
    id: "claude-sonnet-4-5",
    name: "Claude Sonnet 4.5",
    providerId: "anthropic",
    tier: "mid-tier",
    contextWindow: 200_000,
    supportsPromptCaching: true,
    supportsBatch: true,
    notes: "Workhorse model for production chat, RAG, and code",
  },
  {
    id: "claude-haiku-3-5",
    name: "Claude 3.5 Haiku",
    providerId: "anthropic",
    tier: "smallest",
    contextWindow: 200_000,
    supportsPromptCaching: true,
    supportsBatch: true,
    notes: "Fast, compact model for tagging and lightweight Q&A",
  },

  // Google (Gemini)
  {
    id: "gemini-2.5-pro",
    name: "Gemini 2.5 Pro",
    providerId: "google",
    tier: "flagship",
    contextWindow: 1_000_000,
    supportsPromptCaching: true,
    supportsBatch: true,
    notes: "Reasoning flagship with 1M context window",
  },
  {
    id: "gemini-2.5-flash",
    name: "Gemini 2.5 Flash",
    providerId: "google",
    tier: "mid-tier",
    contextWindow: 1_000_000,
    supportsPromptCaching: true,
    supportsBatch: true,
    notes: "High-throughput price/performance workhorse",
  },
  {
    id: "gemini-2.5-flash-lite",
    name: "Gemini 2.5 Flash-Lite",
    providerId: "google",
    tier: "smallest",
    contextWindow: 1_000_000,
    supportsPromptCaching: true,
    supportsBatch: true,
    notes: "Lowest-cost Gemini tier for high-volume tasks",
  },

  // Mistral
  {
    id: "mistral-large-latest",
    name: "Mistral Large",
    providerId: "mistral",
    tier: "flagship",
    contextWindow: 128_000,
    supportsPromptCaching: false,
    supportsBatch: true,
    notes: "Frontier multilingual reasoning and code",
  },
  {
    id: "mistral-medium-latest",
    name: "Mistral Medium",
    providerId: "mistral",
    tier: "mid-tier",
    contextWindow: 128_000,
    supportsPromptCaching: false,
    supportsBatch: true,
    notes: "Mid-tier enterprise chat and summarisation",
  },
  {
    id: "mistral-small-latest",
    name: "Mistral Small",
    providerId: "mistral",
    tier: "smallest",
    contextWindow: 128_000,
    supportsPromptCaching: false,
    supportsBatch: true,
    notes: "Low-cost, low-latency classification & extraction",
  },

  // DeepSeek
  {
    id: "deepseek-reasoner",
    name: "DeepSeek Reasoner (R1)",
    providerId: "deepseek",
    tier: "flagship",
    contextWindow: 64_000,
    supportsPromptCaching: true,
    supportsBatch: false,
    notes: "Chain-of-thought reasoning flagship",
  },
  {
    id: "deepseek-chat",
    name: "DeepSeek Chat (V3)",
    providerId: "deepseek",
    tier: "mid-tier",
    contextWindow: 64_000,
    supportsPromptCaching: true,
    supportsBatch: false,
    notes: "Strong general-purpose & coding value tier",
  },
  {
    id: "deepseek-r1-distill-llama-8b",
    name: "DeepSeek R1 Distill 8B",
    providerId: "deepseek",
    tier: "smallest",
    contextWindow: 32_000,
    supportsPromptCaching: false,
    supportsBatch: false,
    notes: "Compact distilled model for lightweight tasks",
  },

  // Groq (Hosted Open-Weight Llama)
  {
    id: "llama-3.3-70b-versatile",
    name: "Llama 3.3 70B Versatile",
    providerId: "groq",
    tier: "flagship",
    contextWindow: 128_000,
    supportsPromptCaching: false,
    supportsBatch: true,
    notes: "Open-weight 70B flagship on Groq LPU",
  },
  {
    id: "meta-llama/llama-4-scout-17b-16e-instruct",
    name: "Llama 4 Scout 17B",
    providerId: "groq",
    tier: "mid-tier",
    contextWindow: 128_000,
    supportsPromptCaching: false,
    supportsBatch: true,
    notes: "MoE mid-tier open-weight model",
  },
  {
    id: "llama-3.1-8b-instant",
    name: "Llama 3.1 8B Instant",
    providerId: "groq",
    tier: "smallest",
    contextWindow: 128_000,
    supportsPromptCaching: false,
    supportsBatch: true,
    notes: "Ultra-fast 8B model for high-volume tagging",
  },
] as const;

export function getModelsByProvider(providerId: ProviderId): ModelSpec[] {
  return MODELS.filter((m) => m.providerId === providerId);
}

export function getModelById(modelId: string): ModelSpec | undefined {
  return MODELS.find((m) => m.id === modelId);
}

export function getProviderById(providerId: ProviderId): ProviderSpec | undefined {
  return PROVIDERS.find((p) => p.id === providerId);
}

export const TIER_LABELS: Record<ModelTier, string> = {
  flagship: "Flagship",
  "mid-tier": "Mid-tier",
  smallest: "Smallest",
};
