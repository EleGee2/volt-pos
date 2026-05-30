export type ExportEntityType = 'product' | 'customer';

export type ExportFilters = {
  locationId?: string;
  isActive?: boolean;
  dateFrom?: string;
  dateTo?: string;
};

export type DownloadJobData = {
  downloadId: string;
  organizationId: string;
  requestedById: string;
  entityType: ExportEntityType;
  filters: ExportFilters;
  columns: string[];
};

export type ExportPageResult = {
  rows: Record<string, string>[];
  nextCursor: string | undefined;
};

export interface IExportHandler {
  getAllColumns(): string[];
  count(organizationId: string, filters: ExportFilters): Promise<number>;
  queryPage(
    organizationId: string,
    filters: ExportFilters,
    cursor?: string,
  ): Promise<ExportPageResult>;
}
