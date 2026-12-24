# Store JWT sessions in HTTP-only cookies

JobConnect needs authenticated sessions for three roles without storing credentials or tokens where client-side scripts can read them. We will issue a signed JWT (`sub`, `iat`, `exp`; default 1-day lifetime) and deliver it only as the `jobconnect_token` cookie with `HttpOnly`, `SameSite=Lax`, `Path=/`, and `Secure` in production. The SPA and API share one origin (Vite proxy in development, Express static serving in production), and every authenticated request loads the User fresh from MongoDB so role and suspension changes take effect immediately.

**Considered Options**

- **Bearer token in `localStorage`:** simpler for cross-origin APIs, but any XSS can exfiltrate long-lived tokens and attach them to requests from anywhere.
- **Server-side sessions in MongoDB/Redis:** allows revocation, but adds a session store and dependency not required by the proposal; a standalone local MongoDB setup is simpler with stateless JWTs.
- **Access + refresh token rotation:** stronger for a public production product, but adds token storage, rotation, and reuse-detection complexity that is out of scope for the MVP and still needs email/account recovery flows we are not building.

**Consequences**

- Client code never touches the token; the session is restored via `/auth/me`.
- CSRF risk is reduced by `SameSite=Lax`, JSON-only mutating requests (`415` for form content types), and no cross-origin CORS; moving the API to a different origin requires `SameSite=None; Secure` plus CORS allowlisting and CSRF tokens.
- Logout clears the cookie but cannot revoke an already copied JWT before expiry; account suspension is still immediate because `requireAuth` checks the database status on every request.
- A 1-day expiry limits exposure; shortening it or adding a session store is future hardening.
