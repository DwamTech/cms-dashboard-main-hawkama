"use client";

import { mapTourismError } from "../domain/tourism.foundation";

export type TourismGuide = Record<string, unknown> & { id: number; name: string; title?: string; tourism_status?: string; is_active?: boolean; tours_count?: number; package_assignments_count?: number; weekly_availabilities_count?: number; upcoming_slots_count?: number; confirmed_bookings_count?: number; tours?: TourismTour[]; weekly_availability?: TourismAvailability[]; package_assignments?: TourismAssignment[] };
export type TourismTour = Record<string, unknown> & { id: number; title: string; description?: string | null; location?: string | null; capacity: number; association_price?: number | null; commission_status?: string | null; proposed_percentage?: number | null; rejection_reason?: string | null; is_ready_for_booking?: boolean; status: string; guide?: { id: number; name: string }; commission_requests?: TourismCommission[]; slots?: TourismSlot[] };
export type TourismCommission = Record<string, unknown> & { id: number; guide_tour_id: number; guide_id?: number; guide?: { id: number; name: string }; tour?: { id: number; title: string; association_price: number | null }; proposed_percentage: number; status: string; created_at?: string | null; approved_at?: string | null };
export type TourismAvailability = Record<string, unknown>;
export type TourismAssignment = Record<string, unknown>;
export type TourismSlot = Record<string, unknown>;

type Success<T> = { success: true; data: T };
type Failure = { success: false; error?: { message?: string; fieldErrors?: Record<string, string[]> } };

export class TourismAdminClientError extends Error {
  constructor(public readonly status: number, public readonly fieldErrors?: Record<string, string[]>, message?: string) {
    super(mapTourismError(status, { message }).message);
    this.name = "TourismAdminClientError";
  }
}

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  let response: Response;
  try { response = await fetch(url, { ...options, credentials: "same-origin", headers: { ...(options?.body ? { "content-type": "application/json" } : {}), ...options?.headers } }); }
  catch { throw new TourismAdminClientError(503); }
  const payload = await response.json().catch(() => null) as Success<T> | Failure | null;
  if (!response.ok || !payload || payload.success !== true) {
    const failure = payload as Failure | null;
    throw new TourismAdminClientError(response.status, failure?.error?.fieldErrors, failure?.error?.message);
  }
  const value = payload.data as T | { data: T };
  return value && typeof value === "object" && "data" in value ? value.data : value;
}

const encoded = (id: string | number) => encodeURIComponent(String(id));
export const listTourismGuides = (signal?: AbortSignal, search = "") => {
  const params = new URLSearchParams();
  if (search.trim()) params.set("search", search.trim());
  return request<TourismGuide[]>(`/api/tourism/guides${params.size ? `?${params}` : ""}`, signal ? { signal } : {});
};
export const getTourismGuide = (id: string | number, signal?: AbortSignal) => request<TourismGuide>(`/api/tourism/guides/${encoded(id)}`, signal ? { signal } : {});
export const listGuideTours = (guide: string | number, query: { status?: string; search?: string } = {}, signal?: AbortSignal) => {
  const params = new URLSearchParams(); if (query.status) params.set("status", query.status); if (query.search) params.set("search", query.search);
  return request<TourismTour[]>(`/api/tourism/guides/${encoded(guide)}/tours${params.size ? `?${params}` : ""}`, signal ? { signal } : {});
};
export const listAllGuideTours = (query: { guide_id?: string; status?: string; search?: string } = {}, signal?: AbortSignal) => {
  const params = new URLSearchParams(); if (query.guide_id) params.set("guide_id", query.guide_id); if (query.status) params.set("status", query.status); if (query.search) params.set("search", query.search);
  return request<TourismTour[]>(`/api/tourism/tours${params.size ? `?${params}` : ""}`, signal ? { signal } : {});
};
export const getGuideTour = (id: string | number, signal?: AbortSignal) => request<TourismTour>(`/api/tourism/tours/${encoded(id)}`, signal ? { signal } : {});
export const updateGuideTour = (id: string | number, value: Partial<Pick<TourismTour, "title" | "description" | "location" | "capacity">>) => request<TourismTour>(`/api/tourism/tours/${encoded(id)}`, { method: "PATCH", body: JSON.stringify(value) });
export const setGuideTourPrice = (id: string | number, association_price: number) => request<TourismTour>(`/api/tourism/tours/${encoded(id)}/price`, { method: "PATCH", body: JSON.stringify({ association_price }) });
export const approveGuideTour = (id: string | number) => request<TourismTour>(`/api/tourism/tours/${encoded(id)}/approve`, { method: "POST" });
export const rejectGuideTour = (id: string | number, reason: string) => request<TourismTour>(`/api/tourism/tours/${encoded(id)}/reject`, { method: "POST", body: JSON.stringify({ reason }) });
export const listCommissions = (signal?: AbortSignal) => request<TourismCommission[]>("/api/tourism/commissions", signal ? { signal } : {});
export const updateCommission = (id: string | number, proposed_percentage: number) => request<TourismCommission>(`/api/tourism/commissions/${encoded(id)}`, { method: "PATCH", body: JSON.stringify({ proposed_percentage }) });
export const approveCommission = (id: string | number) => request<TourismCommission>(`/api/tourism/commissions/${encoded(id)}/approve`, { method: "POST" });
export const rejectCommission = (id: string | number) => request<TourismCommission>(`/api/tourism/commissions/${encoded(id)}/reject`, { method: "POST" });
