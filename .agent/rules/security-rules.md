# Coding & Security Rules

1. Never return passwords or password hashes in any API response.
2. Always validate input fields before saving to the database (non-empty fields, valid email format, password minimum 6 characters).
3. Registration (`POST /api/users/register`) MUST always set role to `CUSTOMER` — never accept role from request body.
4. Never hard-code secrets in source code; read `kartify.jwt.secret` from `application.properties` or environment variables.
5. Use dedicated Request/Response DTOs instead of exposing database entities directly on authentication APIs.
6. All error responses must return JSON with `{ "error": "..." }` and appropriate HTTP status (`400`, `401`, `403`, `404`).
7. Protect all `/admin/**` routes so only users with `ADMIN` role can access them (return `403` otherwise).
