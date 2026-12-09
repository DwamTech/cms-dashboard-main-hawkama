"use client";
import type { ComponentProps } from "react";
import { useTouristMecca } from "@/features/website/deployment-context";
import { ArticlesListView as Tourist } from "./touristmecca-articles-list-view";
import { ArticlesListView as Shared } from "./shared-articles-list-view";
export function ArticlesListView(props: ComponentProps<typeof Tourist>) {
  return useTouristMecca() ? <Tourist {...props} /> : <Shared {...props} />;
}
