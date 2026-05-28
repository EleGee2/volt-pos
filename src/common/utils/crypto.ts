import { createHmac } from 'crypto';
import { CreateHmacArg } from './types';

export const generateHmac = ({
  data,
  key,
  algorithm = 'sha512',
  encoding = 'hex',
}: CreateHmacArg) =>
  new Promise<string>((resolve, reject) => {
    try {
      const hmac = createHmac(algorithm, key).update(data).digest(encoding);
      resolve(hmac);
    } catch (error) {
      reject(error);
    }
  });
