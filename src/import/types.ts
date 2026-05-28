export type ImportEntityType = 'product';

export type ChunkerJobData = {
  importJobId: string;
  organizationId: string;
  requestedById: string;
  entityType: ImportEntityType;
  fileUrl: string;
};

export type BatchJobData = {
  importJobId: string;
  organizationId: string;
  entityType: ImportEntityType;
  batchIndex: number;
  rows: ParsedRow[];
};

export type ParsedRow = {
  rowNumber: number;
  raw: Record<string, string>;
};

export type BatchResult = {
  created: number;
  updated: number;
  skipped: number;
  errors: Array<{ row: number; sku: string; reason: string }>;
};
