# NestJS + Prisma AI SaaS Starter Kit

Multi-tenant AI SaaS backend built with **NestJS**, **TypeScript**, **PostgreSQL**, **Prisma**, **JWT + RBAC**, **Server-Sent Events (SSE) streaming**, and **GitHub Actions CI**.

## Architecture

```mermaid
flowchart LR
    Client[Client App] --> Auth[JWT Auth + RBAC Guard]
    Auth --> Tenants[Workspace & Member Mgmt]
    Auth --> AI[AI Docs & SSE Stream Controller]
    AI --> OpenAI[LLM Stream / Fallback]
    AI --> Prisma[(PostgreSQL via Prisma)]
```

## Key Engineering Capabilities
- **Multi-Tenant RBAC:** Organization registration, JWT authentication, and `OWNER` / `ADMIN` / `MEMBER` guards with tenant-scoped queries.
- **Workspace AI & SSE Streaming:** Tenant knowledge document management, real-time Server-Sent Events streaming (`/v1/ai/stream`), and persisted `AiRun` token telemetry.
- **Validation & CI/CD:** Global `ValidationPipe` DTO enforcement, Jest unit tests, Docker Compose setup, and GitHub Actions workflow.

## Quickstart

```bash
cp .env.example .env
# Optionally set OPENAI_API_KEY in .env
docker compose up --build -d
```

Run tests locally:

```bash
npm install
npx prisma generate
npm run build
npm test
```
