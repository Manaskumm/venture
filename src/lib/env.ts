export function isClerkServerConfigured(): boolean {
  const pubKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.trim() || "";
  const secretKey = process.env.CLERK_SECRET_KEY?.trim() || "";
  return (
    (pubKey.startsWith("pk_test_") || pubKey.startsWith("pk_live_")) &&
    pubKey.length > 20 &&
    (secretKey.startsWith("sk_test_") || secretKey.startsWith("sk_live_")) &&
    secretKey.length > 20
  );
}

export function isDatabaseConfigured(): boolean {
  const url = process.env.DATABASE_URL?.trim() || "";
  return url.startsWith("postgres://") || url.startsWith("postgresql://");
}
