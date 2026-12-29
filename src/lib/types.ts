export type Platform =
  | "linkedin"
  | "meta_business_suite"
  | "messenger"
  | "instagram"
  | "whatsapp"
  | "x"
  | "tiktok";

export type Plan = "free" | "pro";

export type Agent = {
  id: string;
  name: string;
  webhookUrl: string;
  enabled: boolean;
};

export type UserProfile = {
  email: string;
  plan: Plan;
  webhookUrl: string;
  agents?: Agent[];
  extensionTokenHash: string | null;
  mcpToken?: string | null;
  stripeCustomerId: string | null;
  createdAt: string;
};

export const FREE_MONTHLY_LIMIT = 50;
export const MAX_AGENTS = 8;

export const PLATFORM_LABEL: Record<Platform, string> = {
  linkedin: "LinkedIn",
  meta_business_suite: "Meta Business Suite",
  messenger: "Messenger",
  instagram: "Instagram",
  whatsapp: "WhatsApp",
  x: "X",
  tiktok: "TikTok",
};

export const PLATFORMS = Object.keys(PLATFORM_LABEL) as Platform[];
