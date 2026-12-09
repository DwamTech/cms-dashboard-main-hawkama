import { z } from "zod";

export const recordLocator = z.string().regex(/^[1-9][0-9]{0,18}$/);
const within = (value: string, max: string) =>
  value.length < max.length || (value.length === max.length && value <= max);
const unsigned = z
  .string()
  .regex(/^[1-9][0-9]{0,19}$/)
  .refine((value) => within(value, "18446744073709551615"));
export const recordSchema = z.object({
  id: recordLocator,
  donor_id: unsigned,
  reference: z.string().min(1).max(64),
  amount_minor: unsigned,
  currency: z.string().regex(/^[A-Z]{3}$/),
  status: z.string().min(1).max(64),
  reservation_state: z.string().min(1).max(64),
  created_at: z.string().datetime({ offset: true }).nullable(),
  is_public_anonymous: z.boolean(),
  project: z.object({ reference: z.string(), title: z.string() }).nullable(),
  is_general: z.boolean(),
  financial: z.object({
    donor_kind: z.enum(['guest', 'registered']),
    payment_status: z.string().nullable(),
    payment_confirmed_at: z.string().datetime({ offset: true }).nullable(),
    collection_recorded: z.boolean(),
    refunded_amount_minor: z.string().regex(/^(0|[1-9][0-9]*)$/),
    receipts: z.array(z.object({ number: z.string(), generation_status: z.string() })),
    pending_mail: z.number().int().nonnegative(),
    failed_mail: z.number().int().nonnegative(),
    delivered_mail: z.number().int().nonnegative(),
    open_reconciliation: z.number().int().nonnegative(),
  }).optional(),
});
export const recordResource = z.object({ data: recordSchema });
export const recordsPage = z
  .object({
    data: recordSchema.array(),
    meta: z.object({
      current_page: z.number().int().positive().max(10000),
      last_page: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
      per_page: z.number().int().positive().max(100),
      total: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
    }),
  })
  .refine((page) => page.data.length <= page.meta.per_page);
export const donationStates = {
  initiated: "طلب مبدئي",
  confirmed: "مؤكد",
  cancelled: "ملغى",
} as const;
export const reservationStates = {
  none: "بدون حجز",
  active: "نشط",
  converted: "محول",
  released: "محرر",
} as const;
const filterId = recordLocator.refine((value) =>
  within(value, "9223372036854775807"),
);
function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = new Date(`${value}T00:00:00Z`);
  return (
    !Number.isNaN(time.getTime()) && time.toISOString().slice(0, 10) === value
  );
}
export const recordQuerySchema = z
  .object({
    page: z
      .string()
      .regex(/^[1-9][0-9]{0,4}$/)
      .refine((value) => within(value, "10000"))
      .optional(),
    per_page: z
      .string()
      .regex(/^[1-9][0-9]{0,2}$/)
      .refine((value) => within(value, "100"))
      .optional(),
    status: z.enum(["initiated", "confirmed", "cancelled"]).optional(),
    reservation_state: z
      .enum(["none", "active", "converted", "released"])
      .optional(),
    currency: z
      .string()
      .regex(/^[A-Z]{3}$/)
      .optional(),
    project_id: filterId.optional(),
    donor_id: filterId.optional(),
    reference: z
      .string()
      .min(1)
      .max(64)
      .regex(/^[A-Za-z0-9][A-Za-z0-9_-]*$/)
      .optional(),
    date_from: z.string().refine(validDate).optional(),
    date_to: z.string().refine(validDate).optional(),
  })
  .strict()
  .superRefine((query, context) => {
    if (!!query.date_from !== !!query.date_to)
      context.addIssue({
        code: "custom",
        path: ["date_to"],
        message: "paired",
      });
    if (
      query.date_from &&
      query.date_to &&
      validDate(query.date_from) &&
      validDate(query.date_to)
    ) {
      const difference =
        (Date.parse(`${query.date_to}T00:00:00Z`) -
          Date.parse(`${query.date_from}T00:00:00Z`)) /
        86400000;
      if (difference < 0 || difference > 366)
        context.addIssue({
          code: "custom",
          path: ["date_to"],
          message: "range",
        });
    }
  });
export type RecordQuery = z.infer<typeof recordQuerySchema>;
export type DonationRecord = z.infer<typeof recordSchema>;
export type RecordsPage = z.infer<typeof recordsPage>;
export type RawRecordQuery = Record<string, string | string[] | undefined>;
export function parseRecordQuery(raw: RawRecordQuery) {
  const normalized = Object.fromEntries(
    Object.entries(raw).filter(
      ([, value]) => value !== undefined && value !== "",
    ),
  );
  const parsed = recordQuerySchema.safeParse(normalized);
  const values: Record<string, string> = {};
  for (const key of Object.keys(recordQuerySchema.shape)) {
    const value = raw[key];
    if (typeof value === "string" && value.length <= 128) values[key] = value;
  }
  return parsed.success
    ? { query: parsed.data, values, invalid: false as const }
    : { values, invalid: true as const };
}
export function recordsHref(query: RecordQuery, page: number) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query))
    if (value !== undefined) params.set(key, value);
  params.set("page", String(page));
  return `/dashboard/donations/records?${params}`;
}
export function safeDonorLocator(value: string) {
  return (
    recordLocator.safeParse(value).success &&
    (value.length < 16 || (value.length === 16 && value <= "9007199254740991"))
  );
}
