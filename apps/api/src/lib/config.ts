const isProduction = process.env.NODE_ENV === "production";

export const useLocalJsonDb = process.env.USE_LOCAL_JSON_DB === "true";

export function getAllowedOrigins(): string[] {
  const configured = process.env.CORS_ORIGINS
    ?.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (configured?.length) return configured;
  if (isProduction) return [];
  return [
    "http://localhost:3000",
    "http://localhost:3001",
    "http://localhost:3010",
    "http://localhost:5173",
  ];
}

export function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("JWT_SECRET must be configured with at least 32 characters.");
  }
  return secret;
}

export function validateRuntimeConfig(): void {
  if (!Number.isInteger(Number(process.env.API_PORT || 4000))) {
    throw new Error("API_PORT must be a valid integer.");
  }
  if (useLocalJsonDb && isProduction) {
    throw new Error("USE_LOCAL_JSON_DB cannot be enabled in production.");
  }
  if (!useLocalJsonDb && !process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is required unless USE_LOCAL_JSON_DB=true.");
  }
  if (isProduction && getAllowedOrigins().length === 0) {
    throw new Error("CORS_ORIGINS must list allowed app origins in production.");
  }
  getJwtSecret();
}
