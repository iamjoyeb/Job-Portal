# Separate SPA and REST API inside one modular monolith

The proposal specifies a MERN stack with React and Express, and JobConnect has a small domain, one development team, and a single-server demo target. We will keep a React SPA in `client/` and a JSON REST API in `server/` under `/api/v1`, organized internally as feature modules, and deploy them as **one Node.js service** where Express serves both the built SPA and the API on the same origin. Microservices, server-side rendering, and separately hosted client/API origins are rejected for the MVP because they add deployment, CORS, and cookie complexity without helping the internship goals.

**Considered Options**

- **Separate frontend and backend deployments (e.g., Vercel + Render):** common for MERN, but cross-site cookies, CORS allowlists, and CSRF handling complicate auth for a student project.
- **Next.js/full-stack framework:** would replace parts of the proposed stack (Vite, separate Express) and add concepts not needed for the learning outcomes.
- **Microservices:** independent deployables would multiply infrastructure while the domain is still one bounded context.

**Consequences**

- One deployable and one origin simplify cookies, security headers, and local development (Vite proxy in dev, Express static serving in production).
- Client and server must be built and released together; API changes are coordinated in the same phase.
- Module boundaries inside `server/src/modules` are conventions enforced by review and tests, not network boundaries.
