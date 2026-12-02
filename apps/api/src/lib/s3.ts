import { S3Client, PutObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const AWS_REGION = process.env.AWS_REGION || "ap-south-1";
const AWS_S3_BUCKET = process.env.AWS_S3_BUCKET || "jkrankers-media-ap-south-1";
const AWS_CLOUDFRONT_DOMAIN = process.env.AWS_CLOUDFRONT_DOMAIN || "";

const s3Client = new S3Client({
  region: AWS_REGION,
  ...(process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY
    ? {
        credentials: {
          accessKeyId: process.env.AWS_ACCESS_KEY_ID,
          secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
        },
      }
    : {}),
});

export function resolvePublicMediaUrl(s3Key: string): string {
  if (AWS_CLOUDFRONT_DOMAIN) {
    return `https://${AWS_CLOUDFRONT_DOMAIN.replace(/^https?:\/\//, "")}/${s3Key}`;
  }
  return `https://${AWS_S3_BUCKET}.s3.${AWS_REGION}.amazonaws.com/${s3Key}`;
}

export async function createPresignedUploadUrl(params: {
  s3Key: string;
  contentType: string;
  expiresInSeconds?: number;
}) {
  const command = new PutObjectCommand({
    Bucket: AWS_S3_BUCKET,
    Key: params.s3Key,
    ContentType: params.contentType,
  });

  const uploadUrl = await getSignedUrl(s3Client, command, {
    expiresIn: params.expiresInSeconds ?? 900,
  });

  return {
    uploadUrl,
    s3Key: params.s3Key,
    publicUrl: resolvePublicMediaUrl(params.s3Key),
    region: AWS_REGION,
    bucket: AWS_S3_BUCKET,
  };
}

export async function createPresignedReadUrl(s3Key: string, expiresInSeconds = 3600) {
  const command = new GetObjectCommand({
    Bucket: AWS_S3_BUCKET,
    Key: s3Key,
  });
  return getSignedUrl(s3Client, command, { expiresIn: expiresInSeconds });
}
