import { BinaryToTextEncoding, CipherGCMTypes } from 'crypto';

export interface EncryptionArg {
  data: string;
  salt: string;
  algorithm?: CipherGCMTypes;
  encoding?: BufferEncoding;
}

export interface CreateHmacArg {
  data: string;
  key: string;
  algorithm?: 'sha256' | 'sha512'; // TODO: look for the proper type.
  encoding?: BinaryToTextEncoding;
}
