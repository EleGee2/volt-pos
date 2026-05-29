export type ImportEntityType = 'product';

export type QuantityMode = 'set' | 'increment';

export type ChunkerJobData = {
  importJobId: string;
  organizationId: string;
  requestedById: string;
  entityType: ImportEntityType;
  fileUrl: string;
  quantityMode: QuantityMode;
};

export type BatchJobData = {
  importJobId: string;
  organizationId: string;
  entityType: ImportEntityType;
  batchIndex: number;
  rows: ParsedRow[];
};

export type InventoryChunkJobData = {
  importJobId: string;
  organizationId: string;
  fileUrl: string;
  quantityMode: QuantityMode;
};

export type InventoryBatchJobData = {
  importJobId: string;
  organizationId: string;
  batchIndex: number;
  rows: ParsedRow[];
  quantityMode: QuantityMode;
  locationDictionary: Record<string, string>;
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
