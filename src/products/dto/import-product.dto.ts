import { IsUrl } from 'class-validator';

export class ImportProductDto {
  @IsUrl({ require_tld: true, protocols: ['https'] })
  fileUrl!: string;
}
