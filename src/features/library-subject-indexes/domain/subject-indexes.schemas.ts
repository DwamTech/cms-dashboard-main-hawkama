import { z } from "zod";

const requiredText = z.string().trim().min(1).max(255);
const nullableText = z.preprocess(
  (value) =>
    value === undefined || value === null || value === "" ? null : value,
  z.string().nullable(),
);
const nullableDate = z.string().nullable();
const identifier = z.coerce.number().int().positive();
const nonNegativeInteger = z.coerce.number().int().nonnegative();
const indexNumber = z.preprocess(
  (value) => (typeof value === "number" ? String(value) : value),
  z.string().trim().min(1).max(64),
);
export const libraryIndexTypeSchema = z.enum(["subject_index", "alpha_index"]);
export const DEFAULT_SUBJECT_INDEX_PAGE_SIZE = 500;

export const subjectIndexSchema = z
  .object({
    id: identifier,
    type: libraryIndexTypeSchema,
    number: indexNumber,
    code: requiredText,
    subject: requiredText,
    title_count: nonNegativeInteger,
    volume_count: nonNegativeInteger,
    cover_count: nonNegativeInteger,
    pdf_url: z.string().url().nullable(),
    word_url: z.string().url().nullable().optional(),
    created_at: nullableDate,
    updated_at: nullableDate,
  })
  .passthrough();

export const subjectIndexItemSchema = z
  .object({
    id: identifier,
    title: requiredText,
    attachments: nullableText,
    publisher: nullableText,
    edition: nullableText,
    publication_year: nullableText,
    classification: nullableText,
    notes: nullableText,
    created_at: nullableDate,
    updated_at: nullableDate,
  })
  .passthrough();

const resourceLinksSchema = z
  .object({
    first: z.string().nullable(),
    last: z.string().nullable(),
    prev: z.string().nullable(),
    next: z.string().nullable(),
  })
  .passthrough();

const resourceMetaSchema = z
  .object({
    current_page: z.coerce.number().int().positive(),
    last_page: z.coerce.number().int().positive(),
    per_page: z.coerce.number().int().positive(),
    total: z.coerce.number().int().nonnegative(),
    from: z.coerce.number().int().positive().nullable(),
    to: z.coerce.number().int().positive().nullable(),
  })
  .passthrough();

function resourcePageSchema<T extends z.ZodTypeAny>(item: T) {
  return z
    .object({
      data: z.array(item),
      links: resourceLinksSchema,
      meta: resourceMetaSchema,
    })
    .passthrough();
}

export const subjectIndexesPageSchema = resourcePageSchema(subjectIndexSchema);
export const subjectIndexItemsPageSchema = resourcePageSchema(
  subjectIndexItemSchema,
);

export const subjectIndexDetailResponseSchema = z
  .object({ data: subjectIndexSchema })
  .passthrough()
  .transform(({ data }) => data);

export const subjectIndexItemDetailResponseSchema = z
  .object({ data: subjectIndexItemSchema })
  .passthrough()
  .transform(({ data }) => data);

export const subjectIndexDeleteResponseSchema = z
  .object({ data: z.object({ id: identifier }).passthrough() })
  .passthrough();

export const subjectIndexItemDeleteResponseSchema =
  subjectIndexDeleteResponseSchema;

const optionalSearch = z.string().trim().min(1).max(255).optional();
export const subjectIndexesQuerySchema = z.strictObject({
  type: libraryIndexTypeSchema.default("subject_index"),
  search: optionalSearch,
  page: z.coerce.number().int().positive().default(1),
  per_page: z.coerce.number().int().min(1).max(1000).default(DEFAULT_SUBJECT_INDEX_PAGE_SIZE),
});

export const subjectIndexItemsQuerySchema = z.strictObject({
  type: libraryIndexTypeSchema.default("subject_index"),
  search: z.string().trim().min(1).max(65_535).optional(),
  page: z.coerce.number().int().positive().default(1),
  per_page: z.coerce.number().int().min(1).max(1000).default(DEFAULT_SUBJECT_INDEX_PAGE_SIZE),
});

export const createSubjectIndexSchema = z.strictObject({
  type: libraryIndexTypeSchema,
  number: indexNumber,
  code: requiredText,
  subject: requiredText,
  title_count: nonNegativeInteger.default(0),
  volume_count: nonNegativeInteger.default(0),
  cover_count: nonNegativeInteger.default(0),
});

export const updateSubjectIndexSchema = z
  .strictObject({
    number: indexNumber.optional(),
    code: requiredText.optional(),
    subject: requiredText.optional(),
    title_count: nonNegativeInteger.optional(),
    volume_count: nonNegativeInteger.optional(),
    cover_count: nonNegativeInteger.optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one field is required.",
  });

const itemFields = {
  title: requiredText,
  attachments: nullableText.optional(),
  publisher: nullableText.optional(),
  edition: nullableText.optional(),
  publication_year: nullableText.optional(),
  classification: nullableText.optional(),
  notes: nullableText.optional(),
};

export const createSubjectIndexItemSchema = z.strictObject(itemFields);
export const updateSubjectIndexItemSchema = z
  .strictObject({
    title: requiredText.optional(),
    attachments: nullableText.optional(),
    publisher: nullableText.optional(),
    edition: nullableText.optional(),
    publication_year: nullableText.optional(),
    classification: nullableText.optional(),
    notes: nullableText.optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one field is required.",
  });
