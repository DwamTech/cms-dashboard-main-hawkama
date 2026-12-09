"use client";
import { mapTourismError } from "../domain/tourism.foundation";
export type Package={id:number;name:string;cover_image?:string|null;description?:string|null;itinerary?:string|null;starts_on:string;ends_on:string;adult_price:number;child_price:number;status:string;guide_assignments_count:number;assignments?:Assignment[]};
export type Assignment={id:number;guide_id:number;status:string;invited_at?:string|null;responded_at?:string|null;guide_note?:string|null;guide?:{id:number;name:string}};
export type Slot={id:number;package_id:number;guide_assignment_id:number;guide_id:number;replacement_assignment_id?:number|null;historical_booking_guide_ids?:number[];starts_at:string;ends_at:string;capacity:number;booked_seats:number;status:string;replacement_required:boolean};
type Success<T>={success:true;data:T}; type Failure={success:false;error?:{message?:string;fieldErrors?:Record<string,string[]>}};
export class PackageError extends Error { constructor(public status:number, public fieldErrors?:Record<string,string[]>, message?:string){super(mapTourismError(status,{message}).message);} }
async function request<T>(url:string,init?:RequestInit):Promise<T>{let r:Response;try{r=await fetch(url,{...init,credentials:"same-origin",headers:{...(init?.body&&!(init.body instanceof FormData)?{"content-type":"application/json"}:{}),...init?.headers}})}catch{throw new PackageError(503)}const p=await r.json().catch(()=>null) as Success<T>|Failure|null;if(!r.ok||!p||p.success!==true){const f=p as Failure|null;throw new PackageError(r.status,f?.error?.fieldErrors,f?.error?.message)}const value=p.data as T | {data:T};return value && typeof value==="object" && "data" in value ? value.data : value}
export const listPackageGuides=()=>request<{id:number;name:string;is_active:boolean;tourism_status:string}[]>("/api/tourism/guides");
const id=(v:number|string)=>encodeURIComponent(String(v));
export const listPackages=()=>request<Package[]>("/api/tourism/packages");
export const getPackage=(v:number|string)=>request<Package>(`/api/tourism/packages/${id(v)}`);
export const savePackage=(data:FormData,v?:number|string)=>{const cover=data.get("cover_image");const hasCover=cover instanceof File&&cover.size>0;const url=`/api/tourism/packages${v?"/"+id(v):""}`;const method=v?"PATCH":"POST";if(hasCover)return request<Package>(url,{method,body:data});const json=Object.fromEntries([...data.entries()].filter(([key])=>key!=="cover_image").map(([key,value])=>[key,String(value)]));return request<Package>(url,{method,body:JSON.stringify(json)});};
export const deletePackage=(v:number|string)=>request<void>(`/api/tourism/packages/${id(v)}`,{method:"DELETE"});
export const assignGuide=(p:number|string,guide_id:number)=>request<unknown>(`/api/tourism/packages/${id(p)}/guides`,{method:"POST",body:JSON.stringify({guide_id})});
export const slots=(p:number|string)=>request<Slot[]>(`/api/tourism/packages/${id(p)}/slots`);
export const editSlot=(s:number|string,data:Partial<Pick<Slot,"starts_at"|"ends_at"|"capacity">>)=>request<Slot>(`/api/tourism/package-slots/${id(s)}`,{method:"PATCH",body:JSON.stringify(data)});
export const slotAction=(s:number|string,a:"approve"|"reject"|"confirm-replacement")=>request<Slot>(`/api/tourism/package-slots/${id(s)}/${a}`,{method:"POST",body:JSON.stringify({})});
export const replaceGuide=(s:number|string,guide_id:number)=>request<unknown>(`/api/tourism/package-slots/${id(s)}/replace-guide`,{method:"POST",body:JSON.stringify({guide_id})});
export const packageAction=(p:number|string,a:"publish"|"archive")=>request<Package>(`/api/tourism/packages/${id(p)}/${a}`,{method:"POST",body:JSON.stringify({})});
