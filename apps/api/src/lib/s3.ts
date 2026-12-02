import { S3Client, PutObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { HttpError } from "./errors";

const AWS_REGION = process.env.AWS_REGION || "ap-south-1";
const AWS_S3_BUCKET = process.env.AWS_S3_BUCKET?.trim();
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

function requireBucket(): string {
    if (!AWS_S3_BUCKET) {
      throw new HttpError(503, "Media storage is not configured.");
    }
    return AWS_S3_BUCKET;
}

export function resolvePublicMediaUrl(s3Key: string): string {
    const bucket = requireBucket();
    const encodedKey = s3Key.split("/").map(encodeURIComponent).join("/");
  if (AWS_CLOUDFRONT_DOMAIN) {
      return `https://${AWS_CLOUDFRONT_DOMAIN.replace(/^https?:\/\//, "")}/${encodedKey}`;
  }
    return `https://${bucket}.s3.${AWS_REGION}.amazonaws.com/${encodedKey}`;
}

export async function createPresignedUploadUrl(params: {
  s3Key: string;
  contentType: string;
  expiresInSeconds?: number;
}) {
  const bucket = requireBucket();
  const command = new PutObjectCommand({
    Bucket: bucket,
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
    bucket,
  };
}

export async function createPresignedReadUrl(s3Key: string, expiresInSeconds = 3600) {
  const command = new GetObjectCommand({
    Bucket: requireBucket(),
    Key: s3Key,
  });
  return getSignedUrl(s3Client, command, { expiresIn: expiresInSeconds });
}
