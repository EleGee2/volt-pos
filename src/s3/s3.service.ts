import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { S3Client, GetObjectCommand } from '@aws-sdk/client-s3';
import { Upload } from '@aws-sdk/lib-storage';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { PassThrough } from 'stream';
import { EnvConfig } from '../config/env.config';

@Injectable()
export class S3Service {
  private readonly client: S3Client;
  readonly bucket: string;

  constructor(private config: ConfigService<EnvConfig>) {
    const aws = config.get('aws', { infer: true })!;
    this.bucket = aws.s3.bucket;
    this.client = new S3Client({
      region: aws.s3.region,
      credentials: {
        accessKeyId: aws.s3.accessKeyId,
        secretAccessKey: aws.s3.secretAccessKey,
      },
    });
  }

  createUploadStream(key: string, contentType = 'text/csv; charset=utf-8') {
    const passThrough = new PassThrough();
    const upload = new Upload({
      client: this.client,
      params: {
        Bucket: this.bucket,
        Key: key,
        Body: passThrough,
        ContentType: contentType,
      },
      queueSize: 4,
      partSize: 5 * 1024 * 1024,
    });
    return { passThrough, upload };
  }

  async getPresignedUrl(key: string, expiresIn = 86400): Promise<string> {
    return getSignedUrl(
      this.client,
      new GetObjectCommand({ Bucket: this.bucket, Key: key }),
      { expiresIn },
    );
  }
}
