export interface ImportJobData {
  organizationId: string;
  requesterId: string;
  fileUrl: string; // S3 URL — worker fetches from here
}

export interface ImportRowError {
  row: number;
  sku: string;
  reason: string;
}

export interface ImportProgress {
  processed: number;
  total: number;
  created: number;
  updated: number;
  skipped: number;
  errors: ImportRowError[];
}

export interface ImportJobResult extends ImportProgress {
  completedAt: string;
}
