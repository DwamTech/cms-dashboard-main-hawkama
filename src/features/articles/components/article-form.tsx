"use client";
import type { ComponentProps } from "react";
import { useTouristMecca } from "@/features/website/deployment-context";
import { ArticleForm as Tourist } from "./touristmecca-article-form";
import { ArticleForm as Shared } from "./shared-article-form";
export function ArticleForm(props: ComponentProps<typeof Tourist>) {
  return useTouristMecca() ? <Tourist {...props} /> : <Shared {...props} />;
}
