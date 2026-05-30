export enum QueueName {
    Cron = 'cron',
    Download = 'download',
    Import = 'import',
    ImportBatch = 'import-batch',
}

export enum CronJob {
    Init = 'init'
}

export enum DownloadJob {
    ExportProduct  = 'export-product',
    ExportCustomer = 'export-customer',
}

export enum ImportJob {
    ImportProduct = 'import-product',
    ImportProductBatch = 'import-product-batch',
    ImportInventoryChunk = 'import-inventory-chunk',
    ImportInventoryBatch = 'import-inventory-batch',
}
