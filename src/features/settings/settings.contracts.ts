import { z } from "zod";

const nullableText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((value) => value || null)
    .nullable();

/*
 * Contact values are sent as typed: the backend understands each field
 * (phone formats, Arabic digits, bare social handles, map links…), stores one
 * clean value and returns a precise message for anything it cannot accept.
 */
export const socialSettingsSchema = z.strictObject({
  youtube: nullableText(500),
  twitter: nullableText(500),
  facebook: nullableText(500),
  snapchat: nullableText(500),
  instagram: nullableText(500),
  tiktok: nullableText(500),
  linkedin: nullableText(500),
  telegram: nullableText(500),
  telegram_channels_text: nullableText(500).optional(),
  threads: nullableText(500),
  whatsapp_channel: nullableText(500),
});

export const phoneSettingsSchema = z.strictObject({
  support_phone: nullableText(40),
  management_phone: nullableText(40),
  /** Shown to visitors as the WhatsApp number. */
  backup_phone: nullableText(40),
});

export const businessSettingsSchema = z.strictObject({
  address: nullableText(500),
  map_url: nullableText(500),
  /** Webmail address for the dashboard menu; only sent while email management is on. */
  mail_url: nullableText(500).optional(),
  commercial_register: nullableText(50),
  email: nullableText(255),
});

const storedText = z.string().nullable().optional();
export const siteContactSchema = z.object({
  id: z.union([z.number(), z.string()]).transform(String),
  social: z.record(z.string(), storedText),
  telegram_channels_text: storedText,
  phones: z.record(z.string(), storedText),
  business_details: z.record(z.string(), storedText),
  created_at: z.string().nullable().optional(),
  updated_at: z.string().nullable().optional(),
});

export const siteContactUpdateSchema = socialSettingsSchema
  .extend(phoneSettingsSchema.shape)
  .extend(businessSettingsSchema.shape);

export const siteContactUpdateResponseSchema = z.object({
  success: z.literal(true),
  message: z.string(),
  data: siteContactSchema.omit({ created_at: true }).partial({
    social: true,
    phones: true,
    business_details: true,
  }),
});

export const familyUpdateResponseSchema = z.object({
  success: z.literal(true),
  message: z.string(),
  data: z.record(z.string(), z.unknown()),
});

export const supportSettingKeys = [
  "individual_support_enabled",
  "institutional_support_enabled",
  "module_feedback_enabled",
  "module_articles_enabled",
  "module_audios_enabled",
  "module_listening_enabled",
  "module_hadith_cards_enabled",
  "module_visuals_enabled",
  "module_scientific_videos_enabled",
  "module_galleries_enabled",
  "module_library_enabled",
  "module_dissertations_enabled",
  "module_scientific_fatwas_enabled",
  "module_hadith_discussions_enabled",
  "module_ijazat_enabled",
  "module_links_enabled",
] as const;

export const supportSettingsSchema = z.strictObject({
  site_status: z.enum(["open", "closed"]),
  individual_support_enabled: z.boolean(),
  institutional_support_enabled: z.boolean(),
  module_feedback_enabled: z.boolean().default(true),
  module_articles_enabled: z.boolean(),
  module_audios_enabled: z.boolean(),
  // Older shared backends do not return this additive key yet. Their backend
  // middleware also defaults a missing setting to enabled, so mirror that here.
  module_listening_enabled: z.boolean().default(true),
  // Additive site module; absence on an older shared backend means enabled.
  module_hadith_cards_enabled: z.boolean().default(true),
  module_visuals_enabled: z.boolean(),
  // This site-specific module is additive; older shared backends default a
  // missing setting to enabled in the same way as the Laravel middleware.
  module_scientific_videos_enabled: z.boolean().default(true),
  module_galleries_enabled: z.boolean(),
  module_library_enabled: z.boolean(),
  module_dissertations_enabled: z.boolean().default(true),
  module_scientific_fatwas_enabled: z.boolean().default(true),
  module_hadith_discussions_enabled: z.boolean().default(false),
  module_ijazat_enabled: z.boolean().default(false),
  module_links_enabled: z.boolean(),
});

export const supportSettingUpdateSchema = z.strictObject({
  key: z.enum(supportSettingKeys),
  value: z.boolean(),
});

export const supportBulkUpdateSchema = z.strictObject({
  value: z.boolean(),
});

export const messageResponseSchema = z.object({ message: z.string() });

export const siteStatusSchema = z.strictObject({
  status: z.enum(["open", "closed"]),
});

export const siteStatusUpdateResponseSchema = z.object({
  message: z.string(),
  status: z.enum(["open", "closed"]),
});

const identityText = (max: number) =>
  z.string().trim().max(max).regex(/^[^<>]*$/).nullable();
const nullableColor = z
  .string()
  .regex(/^#[0-9A-Fa-f]{6}$/)
  .nullable();

/** Generic public website identity (Laravel `/admin/site-identity`). */
export const siteIdentitySchema = z.object({
  name_ar: z.string().nullable(),
  name_en: z.string().nullable(),
  description_ar: z.string().nullable(),
  description_en: z.string().nullable(),
  primary_color: z.string().nullable(),
  secondary_color: z.string().nullable(),
  logo_url: z.string().nullable(),
  logo_dark_url: z.string().nullable(),
  favicon_url: z.string().nullable(),
  source: z.enum(["cms", "fallback"]),
});

export const siteIdentityUpdateSchema = z
  .object({
    name_ar: identityText(150),
    name_en: identityText(150),
    description_ar: identityText(500),
    description_en: identityText(500),
    primary_color: nullableColor,
    secondary_color: nullableColor,
  })
  .partial()
  .strict();

export const siteIdentityResponseSchema = z.object({
  message: z.string().optional(),
  data: siteIdentitySchema,
});

export const siteIdentityImageSlots = ["logo", "logo_dark", "favicon"] as const;
export type SiteIdentityImageSlot = (typeof siteIdentityImageSlots)[number];
export type SiteIdentity = z.infer<typeof siteIdentitySchema>;
export type SiteIdentityUpdate = z.infer<typeof siteIdentityUpdateSchema>;

export const settingsTabs = ["contact", "identity", "status", "modules"] as const;
export type SettingsTab = (typeof settingsTabs)[number];

export function normalizeSettingsTab(
  value: string | string[] | undefined,
  isAdmin: boolean,
  isDeveloper = false,
): SettingsTab {
  const candidate = Array.isArray(value) ? value[0] : value;
  if (candidate === "modules") return isDeveloper ? "modules" : "contact";
  if (candidate === "status" && isAdmin) return "status";
  if (candidate === "identity") return "identity";
  return "contact";
}

export type SiteContact = z.infer<typeof siteContactSchema>;
export type SocialSettings = z.input<typeof socialSettingsSchema>;
export type PhoneSettings = z.input<typeof phoneSettingsSchema>;
export type BusinessSettings = z.input<typeof businessSettingsSchema>;
export type SupportSettings = z.infer<typeof supportSettingsSchema>;
export type SupportSettingKey = (typeof supportSettingKeys)[number];
export type SiteStatus = z.infer<typeof siteStatusSchema>["status"];
