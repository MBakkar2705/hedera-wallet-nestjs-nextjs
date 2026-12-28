// Reads the access token to know what the page should show. The signature is
// not checked here: the backend verifies the token and the role of every
// request, whatever the page shows. Keycloak writes the roles of a realm as
// { "roles": [...] } under realm_access.
export function hasWriterRole(accessToken: string): boolean {
  try {
    // The claims are the second part of the token, in base64url.
    const claims = JSON.parse(
      atob(accessToken.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")),
    );
    const roles = claims.realm_access?.roles;
    return Array.isArray(roles) && roles.includes("writer");
  } catch {
    return false;
  }
}
