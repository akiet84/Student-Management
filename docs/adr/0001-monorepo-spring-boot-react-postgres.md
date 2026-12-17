# Monorepo with Spring Boot 3, React/Vite, and PostgreSQL

We use a single monorepo (`backend/`, `frontend/`, `docs/`, `docker-compose.yml`) backed by Java 17/21 + Spring Boot 3 (JPA, Flyway, Spring Security JWT), React + Vite + TypeScript + Tailwind/shadcn/ui (Vietnamese UI), and PostgreSQL 16. Code, APIs, and database identifiers use English for maintainability while the user interface is localized in Vietnamese for training staff and students.

## Consequences

- Database schema and demo seed data are strictly versioned through Flyway migrations against PostgreSQL.
- Local development requires Docker Compose to run PostgreSQL 16 consistently across environments.
