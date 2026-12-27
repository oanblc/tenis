import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';

import { DeleteObjectCommand, GetObjectCommand, HeadBucketCommand, HeadObjectCommand, ListObjectsV2Command, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

/** Bağlantıların saniye olarak geçerlilik süresi. */
const YUKLEME_SN = 15 * 60;
const OKUMA_SN = 60 * 60;

export function depo({ ad: Bucket, endpoint, region, accessKeyId, secretAccessKey }) {
  const s3 = new S3Client({ endpoint, region, credentials: { accessKeyId, secretAccessKey }, requestChecksumCalculation: 'WHEN_REQUIRED', responseChecksumValidation: 'WHEN_REQUIRED' });
  return {
    hazirMi: () => s3.send(new HeadBucketCommand({ Bucket })),
    /** Telefon dosyayı doğrudan depoya gönderir. Tür ve boyut imzaya girdiği için başka bir dosya yüklenemez. */
    yuklemeBaglantisi: (Key, tur, boyut) =>
      getSignedUrl(s3, new PutObjectCommand({ Bucket, Key, ContentType: tur, ContentLength: boyut }), { expiresIn: YUKLEME_SN, signableHeaders: new Set(['host', 'content-type', 'content-length']) }),
    okumaBaglantisi: (Key) => getSignedUrl(s3, new GetObjectCommand({ Bucket, Key }), { expiresIn: OKUMA_SN }),
    /** Dosya yoksa null. */
    async bilgi(Key) {
      try {
        const y = await s3.send(new HeadObjectCommand({ Bucket, Key }));
        return { boyut: y.ContentLength, tur: y.ContentType };
      } catch (e) {
        if (e.$metadata?.httpStatusCode === 404) return null;
        throw e;
      }
    },
    sil: (Key) => s3.send(new DeleteObjectCommand({ Bucket, Key })),
    async dosyaYaz(Key, yol) {
      await s3.send(new PutObjectCommand({ Bucket, Key, Body: createReadStream(yol), ContentLength: (await stat(yol)).size, ContentType: 'application/gzip' }));
    },
    oku: async (Key) => (await s3.send(new GetObjectCommand({ Bucket, Key }))).Body,
    async liste(Prefix) {
      const adlar = [];
      let ContinuationToken;
      do {
        const y = await s3.send(new ListObjectsV2Command({ Bucket, Prefix, ContinuationToken }));
        adlar.push(...(y.Contents ?? []).map((o) => o.Key));
        ContinuationToken = y.NextContinuationToken;
      } while (ContinuationToken);
      return adlar;
    },
  };
}
