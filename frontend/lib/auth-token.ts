// The access token that lib/api.ts sends. It lives in memory only: the sign-in
// provider sets it and clears it, and nothing writes it to a storage of the
// browser.
let accessToken: string | null = null;

export function setAccessToken(token: string | null): void {
  accessToken = token;
}

export function getAccessToken(): string | null {
  return accessToken;
}
