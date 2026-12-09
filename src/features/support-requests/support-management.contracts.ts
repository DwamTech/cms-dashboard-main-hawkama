import { z } from "zod";
export const supportManagementSchema = z.object({
  available: z.boolean(),
  types: z.array(z.enum(["individual", "institutional"])),
  storage: z.boolean(),
  reports: z.boolean(),
  single_pdf_attachments: z.boolean(),
  admin_creation: z.boolean().optional(),
  operation_receipts: z.boolean().optional(),
  admin_delivery: z.boolean().optional(),
  currency: z
    .string()
    .regex(/^[A-Z]{3}$/)
    .nullable(),
  timezone: z.string(),
});
export type SupportManagement = z.infer<typeof supportManagementSchema>;
export const unavailableSupportManagement: SupportManagement = {
  available: false,
  types: [],
  storage: false,
  reports: false,
  single_pdf_attachments: false,
  currency: null,
  timezone: "UTC",
};
