export type LibraryIndexType = "subject_index" | "alpha_index";

export type SubjectIndex = {
  id: number;
  type?: LibraryIndexType;
  number: string;
  code: string;
  subject: string;
  title_count: number;
  volume_count: number;
  cover_count: number;
  pdf_url: string | null;
  word_url?: string | null | undefined;
  created_at: string | null;
  updated_at: string | null;
};

export type SubjectIndexItem = {
  id: number;
  title: string;
  attachments: string | null;
  publisher: string | null;
  edition: string | null;
  publication_year: string | null;
  classification: string | null;
  notes: string | null;
  created_at: string | null;
  updated_at: string | null;
};

export type ResourcePagination<T> = {
  data: T[];
  links: {
    first: string | null;
    last: string | null;
    prev: string | null;
    next: string | null;
  };
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
  };
};

export type SubjectIndexesQuery = {
  type?: LibraryIndexType | undefined;
  search?: string | undefined;
  page: number;
  per_page: number;
};

export type SubjectIndexItemsQuery = SubjectIndexesQuery;

export type SubjectIndexFormValues = {
  number: string;
  code: string;
  subject: string;
  title_count: string;
  volume_count: string;
  cover_count: string;
};

export type SubjectIndexItemFormValues = {
  title: string;
  attachments: string;
  publisher: string;
  edition: string;
  publication_year: string;
  classification: string;
  notes: string;
};

export const emptySubjectIndexForm: SubjectIndexFormValues = {
  number: "",
  code: "",
  subject: "",
  title_count: "0",
  volume_count: "0",
  cover_count: "0",
};

export const emptySubjectIndexItemForm: SubjectIndexItemFormValues = {
  title: "",
  attachments: "",
  publisher: "",
  edition: "",
  publication_year: "",
  classification: "",
  notes: "",
};
