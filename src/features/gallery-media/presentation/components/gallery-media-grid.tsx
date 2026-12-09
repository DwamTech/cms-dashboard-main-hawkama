"use client";
import type { ComponentProps } from "react";
import { useTouristMecca } from "@/features/website/deployment-context";
import { GalleryMediaGrid as Tourist } from "./touristmecca-gallery-media-grid";
import { GalleryMediaGrid as Shared } from "./shared-gallery-media-grid";
export { GalleryMediaFilters } from "./shared-gallery-media-grid";
export function GalleryMediaGrid(props: ComponentProps<typeof Tourist>) {
  return useTouristMecca() ? <Tourist {...props} /> : <Shared {...props} />;
}
