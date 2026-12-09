import { z } from "zod";
import { minorUnitsSchema } from "../domain/donations.contracts";
import { recordLocator } from "../records/records.contracts";
export const privacyStates = {
  active: "نشط",
  private: "خاص",
  public_name: "اسم معلن",
} as const;
const date = z.string().datetime({ offset: true }).nullable();
const consent = z.boolean().nullable().optional();
export const donorSchema = z.object({
  id: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
  uuid: z.string(),
  name: z.string().nullable(),
  email: z.string().nullable(),
  phone: z.string().nullable(),
  locale: z.string().nullable(),
  privacy_state: z.enum(["active", "private", "public_name"]),
  email_verified_at: date,
  phone_verified_at: date,
  preferences: z
    .object({
      email_consent: consent,
      sms_consent: consent,
      project_updates_consent: consent,
      receipt_consent: consent,
      consented_at: date.optional(),
      revoked_at: date.optional(),
    })
    .nullable()
    .optional(),
});
export const pageMeta = z.object({
  current_page: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
  last_page: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
  per_page: z.number().int().positive().max(100),
  total: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
});
export const donorPageSchema = z.object({
  data: donorSchema.array(),
  meta: pageMeta,
});
export const donorResourceSchema = z.object({ data: donorSchema });
export const contributionSchema = z.object({
  // Older Admin history responses remain readable without fabricating links.
  id: recordLocator.optional(),
  donor_id: z
    .string()
    .regex(/^[1-9][0-9]{0,19}$/)
    .optional(),
  reference: z.string(),
  amount_minor: minorUnitsSchema,
  currency: z.string().regex(/^[A-Z]{3}$/),
  status: z.string().min(1).max(64),
  reservation_state: z.string().min(1).max(64),
  created_at: date,
  is_public_anonymous: z.boolean(),
  project: z.object({ reference: z.string(), title: z.string() }).nullable(),
  is_general: z.boolean(),
});
export const contributionPageSchema = z.object({
  data: contributionSchema.array(),
  meta: pageMeta,
});
export type Donor = z.infer<typeof donorSchema>;
export type DonorPage = z.infer<typeof donorPageSchema>;
export type ContributionPage = z.infer<typeof contributionPageSchema>;
export type DonorQuery = {
  page?: number;
  per_page?: number;
  search?: string;
  privacy_state?: keyof typeof privacyStates;
};
export type PageQuery = Pick<DonorQuery, "page" | "per_page">;
export type SearchParameters = Record<string, string | string[] | undefined>;
export function donorQuery(raw: SearchParameters, history = false): DonorQuery {
  const scalar = (key: string) =>
    typeof raw[key] === "string" ? (raw[key] as string) : undefined;
  const positive = (key: string, max: number) => {
    const value = scalar(key);
    return value &&
      /^[1-9]\d*$/.test(value) &&
      Number.isSafeInteger(Number(value)) &&
      Number(value) <= max
      ? Number(value)
      : undefined;
  };
  const page = positive("page", 1000000),
    per_page = positive("per_page", 100),
    privacy = scalar("privacy_state"),
    search = scalar("search")?.trim();
  return {
    ...(page ? { page } : {}),
    ...(per_page ? { per_page } : {}),
    ...(!history && privacy && Object.hasOwn(privacyStates, privacy)
      ? { privacy_state: privacy as keyof typeof privacyStates }
      : {}),
    ...(!history &&
    search &&
    [...search].length <= 100 &&
    !/[\u0000-\u001f\u007f]/.test(search)
      ? { search }
      : {}),
  };
}
export function donorIdentifier(value: string) {
  return /^[1-9]\d*$/.test(value) && Number.isSafeInteger(Number(value));
}
export function donorHref(
  query: DonorQuery,
  page: number,
  base = "/dashboard/donations/donors",
) {
  const params = new URLSearchParams();
  if (query.search) params.set("search", query.search);
  if (query.privacy_state) params.set("privacy_state", query.privacy_state);
  if (query.per_page) params.set("per_page", String(query.per_page));
  params.set("page", String(page));
  return `${base}?${params}`;
}
