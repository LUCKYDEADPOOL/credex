import { z } from "zod";
import { workloadListSchema } from "./workload-schema";

export const SPEND_BANDS = [
  "under_500",
  "500_to_2k",
  "2k_to_10k",
  "10k_to_50k",
  "over_50k",
] as const;

export type SpendBand = (typeof SPEND_BANDS)[number];

export const SPEND_BAND_LABELS: Record<SpendBand, string> = {
  under_500: "Under $500 / month",
  "500_to_2k": "$500 – $2,000 / month",
  "2k_to_10k": "$2,000 – $10,000 / month",
  "10k_to_50k": "$10,000 – $50,000 / month",
  over_50k: "$50,000+ / month",
};

export const SIGNUP_TYPES = ["save_report", "price_drop_alert"] as const;
export type SignupType = (typeof SIGNUP_TYPES)[number];

export const leadCaptureRequestSchema = z.object({
  email: z
    .string()
    .trim()
    .min(3, "Please enter a valid email address.")
    .max(254, "Email must be 254 characters or fewer.")
    .email("Please enter a valid email address."),
  companyName: z
    .string()
    .trim()
    .max(100, "Company name must be 100 characters or fewer.")
    .optional()
    .default(""),
  role: z
    .string()
    .trim()
    .max(80, "Role must be 80 characters or fewer.")
    .optional()
    .default(""),
  spendBand: z.enum(SPEND_BANDS).optional(),
  signupType: z.enum(SIGNUP_TYPES).default("save_report"),
  wantsCall: z.boolean().default(false),
  workloadLines: workloadListSchema,
});

export type LeadCaptureRequest = z.infer<typeof leadCaptureRequestSchema>;
