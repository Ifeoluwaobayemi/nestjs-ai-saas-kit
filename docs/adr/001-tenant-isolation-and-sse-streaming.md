# ADR 001: Tenant-Scoped Queries & SSE AI Streaming in NestJS + Prisma

## Context
Multi-tenant AI SaaS products require strict tenant isolation on all workspace records, role-based access control for administrative actions, and real-time streaming responses without holding open polling connections.

## Decision
1. Scope all `User`, `Document`, and `AiRun` queries by `tenantId` derived from the verified JWT payload rather than trusting client-supplied tenant IDs.
2. Enforce `OWNER`, `ADMIN`, and `MEMBER` roles via a NestJS `RolesGuard` decorator.
3. Stream AI responses over Server-Sent Events (`@Sse`) and persist completed runs with token usage telemetry in PostgreSQL via Prisma.

## Consequences
- Prevents cross-tenant data leakage across API endpoints.
- Delivers responsive token-by-token streaming with full run auditing.
