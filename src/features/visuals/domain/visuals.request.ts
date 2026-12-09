import type {
  CreateVisualInput,
  UpdateVisualInput,
  VisualListQuery,
} from "./visuals.contracts";

export function compactVisualQuery(query: VisualListQuery) {
  return Object.fromEntries(
    Object.entries(query).filter(([, value]) => value !== undefined),
  );
}

function appendOptional(
  form: FormData,
  key: string,
  value: string | number | undefined,
) {
  if (value !== undefined && value !== "") form.append(key, String(value));
}

export function createVisualFormData(
  input: CreateVisualInput | UpdateVisualInput,
): FormData {
  const form = new FormData();
  form.append("title", input.title);
  form.append("type", input.type);
  appendOptional(form, "media_type", input.media_type);
  appendOptional(form, "description", input.description);
  appendOptional(form, "url", input.url);
  appendOptional(form, "section_id", input.section_id);
  appendOptional(form, "keywords", input.keywords);
  appendOptional(form, "rating", input.rating);
  if (input.file !== undefined) form.append("file", input.file);
  if (input.thumbnail !== undefined) form.append("thumbnail", input.thumbnail);
  return form;
}
