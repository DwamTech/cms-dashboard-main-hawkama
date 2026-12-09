import { apiFailure, type ApiErrorCode, type ApiResponse } from "@/core/api/api-response";
import type { ServerApiClient } from "@/core/api/server-api-client.core";
import {
  guideTourCommissionSchema,
  guideTourSchema,
  laravelCollectionSchema,
  laravelResourceSchema,
  tourismGuideSchema,
} from "../domain/tourism.foundation";
import { z } from "zod";

export type TourismAdminBffResponse = { status: number; body: object };

const guideDetailSchema = tourismGuideSchema.passthrough();
const tourUpdateSchema = z
  .object({
    title: z.string().trim().min(1).max(255).optional(),
    description: z.string().nullable().optional(),
    location: z.string().trim().min(1).max(255).optional(),
    capacity: z.coerce.number().int().min(1).max(65535).optional(),
  })
  .refine((value) => Object.keys(value).length > 0, "Update data is required.");
const priceSchema = z.object({
  association_price: z.coerce.number().min(0).max(9999999999.99),
});
const commissionUpdateSchema = z.object({
  proposed_percentage: z.coerce.number().min(0).max(100),
});
const rejectSchema = z.object({ reason: z.string().trim().min(1, "سبب رفض الجولة مطلوب.").max(2000, "سبب رفض الجولة يجب ألا يتجاوز 2000 حرف.") });

function failure(status: number, fieldErrors?: Record<string, string[]>) {
  const code: ApiErrorCode = status === 401 ? "AUTH_SESSION_EXPIRED" : status === 403 ? "AUTH_FORBIDDEN" : status === 400 ? "REQUEST_BODY_INVALID" : "VALIDATION_FAILED";
  return { status, body: apiFailure(code, { status, ...(fieldErrors ? { fieldErrors } : {}) }) } satisfies TourismAdminBffResponse;
}

function result(response: ApiResponse<unknown>, successStatus = 200): TourismAdminBffResponse {
  return { status: response.success ? successStatus : (response.error.status ?? 503), body: response };
}

function id(value: string): string | null {
  return /^[1-9]\d*$/.test(value) ? value : null;
}

function fieldErrors(issues: z.core.$ZodIssue[]): Record<string, string[]> {
  return issues.reduce<Record<string, string[]>>((all, issue) => {
    const key = issue.path.join(".") || "form";
    all[key] = [...(all[key] ?? []), issue.message];
    return all;
  }, {});
}

async function body(request: Request): Promise<unknown> {
  try { return await request.json(); } catch { return undefined; }
}

function query(request: Request, names: string[]) {
  const params = new URL(request.url).searchParams;
  return Object.fromEntries(names.flatMap((name) => {
    const value = params.get(name);
    return value ? [[name, value]] : [];
  }));
}

export async function tourismGetBff(
  path: string,
  schema: z.ZodType,
  client: ServerApiClient,
  token?: string,
  request?: Request,
): Promise<TourismAdminBffResponse> {
  if (!token) return failure(401);
  return result(await client.request(`/admin/tourism/${path}`, {
    authorization: `Bearer ${token}`,
    ...(request ? { query: query(request, ["status", "search", "guide_id"]) } : {}),
    responseSchema: schema,
    cache: "no-store",
  }));
}

export async function tourismMutationBff(
  path: string,
  method: "PATCH" | "POST",
  request: Request,
  schema: z.ZodType,
  input: z.ZodType | undefined,
  client: ServerApiClient,
  token?: string,
): Promise<TourismAdminBffResponse> {
  if (!token) return failure(401);
  const parsed = input?.safeParse(await body(request));
  if (parsed && !parsed.success) return failure(422, fieldErrors(parsed.error.issues));
  return result(await client.request(`/admin/tourism/${path}`, {
    method,
    authorization: `Bearer ${token}`,
    ...(parsed ? { body: parsed.data } : {}),
    responseSchema: schema,
    cache: "no-store",
  }));
}

export const tourismSchemas = {
  guide: laravelResourceSchema(guideDetailSchema),
  tours: laravelCollectionSchema(guideTourSchema),
  tour: laravelResourceSchema(guideTourSchema),
  commissionList: laravelCollectionSchema(guideTourCommissionSchema),
  commission: laravelResourceSchema(guideTourCommissionSchema),
  price: laravelResourceSchema(guideTourSchema),
};
export const tourismInputs = { tourUpdateSchema, priceSchema, commissionUpdateSchema, rejectSchema };

export function validTourismId(value: string): string | null { return id(value); }
export function toTourismHttpResponse(result: TourismAdminBffResponse): Response {
  return Response.json(result.body, { status: result.status, headers: { "cache-control": "no-store" } });
}
