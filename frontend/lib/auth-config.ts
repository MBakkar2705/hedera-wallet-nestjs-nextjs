// Public values: any visitor of the site can read them. Never a secret.
export const AUTH_AUTHORITY =
  process.env.NEXT_PUBLIC_AUTH_AUTHORITY ??
  "http://localhost:8180/realms/hedera-wallet";

export const AUTH_CLIENT_ID = "hedera-wallet-frontend";
