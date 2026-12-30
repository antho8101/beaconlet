export type Platform =
  | "linkedin"
  | "meta_business_suite"
  | "messenger"
  | "instagram"
  | "whatsapp"
  | "x"
  | "tiktok";

export type Plan = "free" | "pro";

export type ReplyMode = "direct" | "validate";

export type Agent = {
  id: string;
  name: string;
  webhookUrl: string;
  enabled: boolean;
};

export type PendingSignal = {
  event: "message.received";
  platform: Platform;
  received_at: string;
};

export type UserProfile = {
  email: string;
  plan: Plan;
  webhookUrl: string;
  agents?: Agent[];
  extensionTokenHash: string | null;
  mcpToken?: string | null;
  agentLinked?: boolean;
  pendingSignals?: PendingSignal[];
  stripeCustomerId: string | null;
  replyMode?: ReplyMode;
  promotionCode?: string | null;
  createdAt: string;
};

export const FREE_MONTHLY_LIMIT = 50;
export const MAX_AGENTS = 8;
export const COMPLIMENTARY_EMAILS = ["carayon.anthony@gmail.com"];

export function isComplimentaryEmail(email: string | null | undefined) {
  return COMPLIMENTARY_EMAILS.includes((email || "").trim().toLowerCase());
}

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
