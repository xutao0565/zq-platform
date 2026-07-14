# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

ZQ Platform is a full-stack enterprise low-code/no-code development platform.

- **Backend**: FastAPI (Python 3.12+) with SQLAlchemy 2.0 async ORM
- **Frontend**: Vue 3 + Element Plus + Vben Admin 5.x (TypeScript, Vite, pnpm monorepo)
- **Database**: PostgreSQL 16+ / MySQL 8+
- **Cache**: Redis 7+
- **Architecture**: Decoupled frontend-backend, REST API + WebSocket

## Commands

### Backend

```bash
cd backend
pip install -r requirements.txt
cp env/example.env env/dev.env   # edit with your DB/Redis credentials
alembic upgrade head             # run migrations
uvicorn main:app --reload --port 8000
```

### Frontend

```bash
cd web
pnpm install
pnpm dev          # dev server at http://localhost:5777
pnpm build        # production build
pnpm lint         # ESLint + Stylelint
pnpm format       # Prettier
pnpm check:type   # TypeScript type check
pnpm test:unit    # Vitest
pnpm test:e2e     # Playwright
```

### Docker (full stack)

```bash
docker compose up -d     # postgres + redis + backend + nginx
docker compose logs -f backend
```

## Architecture

### Backend Structure

```
backend/
├── app/                  # Base classes, config, integrations
│   ├── base_model.py     # BaseModel: NanoId PK, soft delete, audit fields
│   ├── base_service.py   # Generic CRUD with data scope + permissions
│   ├── base_schema.py    # PaginatedResponse, common schemas
│   ├── config.py         # Pydantic Settings (DB, Redis, JWT, OAuth...)
│   └── database.py       # Async SQLAlchemy engine + session
├── core/                 # Business modules (auth, user, role, dept, menu,
│                         # permission, dict, file_manager, chat, message,
│                         # oauth, code_generator, data_source, ...)
├── online_dev/           # No-code: form_manager, form_data_manager, page_manager
├── scheduler/            # APScheduler task management
├── utils/                # auth_middleware, security, redis, permission,
│                         # context, data_scope_helper
├── alembic/              # Database migrations
├── main.py               # FastAPI app entrypoint
└── env/                  # Environment configs (dev.env, example.env)
```

### Frontend Structure

```
web/
├── apps/web-ele/         # Element Plus app (Vite)
│   └── src/
│       ├── api/          # Axios API clients
│       ├── views/        # Pages (core/ + online-dev/)
│       ├── router/       # Dynamic menu-based routing
│       ├── store/        # Pinia stores
│       └── locales/      # i18n (zh-CN, en, zh-TW)
├── packages/             # Shared: @core, hooks, request, stores, styles, types
├── internal/             # Build tooling: vite-config, tsconfig, tailwind, lint
├── turbo.json            # Turborepo tasks
└── pnpm-workspace.yaml   # Workspace packages
```

### Communication

- **HTTP**: Frontend → Backend via `/basic-api/*` (Vite dev proxy → `localhost:8002`, Nginx prod proxy → `backend:8000`)
- **WebSocket**: `/ws/*` proxied the same way
- **Response format**: `{ "code": 0, "message": "success", "data": {...} }`

### Authentication

JWT access + refresh tokens. Backend validates JWT signature **and** checks Redis whitelist (`access_token:{user_id}:{device_id}`). Frontend stores tokens in Pinia store + localStorage (`vben-shared-auth-tokens`) for cross-tab sync. Auto-refresh on 401 via Axios interceptor.

### Permission Model

RBAC (User → Role → Permission) with data scope filtering (department/user-based) and field-level permissions. `BaseService` enforces permissions automatically.

### Key Patterns

- **BaseModel**: All entities inherit from it. Uses NanoId (21 chars) for PKs, soft delete (`is_deleted`), audit fields (`sys_creator_id`, `sys_create_datetime`, etc.).
- **BaseService**: Generic service with auto CRUD, data scope, and permission checking. Extend it for new modules.
- **Soft delete**: Use `is_deleted` flag, never hard delete.
- **Context propagation**: Current user info is stored in a context variable for the service layer (`utils/context.py`).

## Development Notes

- Backend env config: `backend/env/dev.env` (copy from `env/example.env`)
- Frontend dev env: `web/apps/web-ele/.env.development` (API proxy to port 8002)
- Docker env: `.env` at project root (for docker compose)
- Database migrations: `alembic upgrade head` (backend), new migration with `alembic revision --autogenerate -m "description"`
- File storage supports: local, MinIO, Aliyun OSS, Azure Blob (configured via `FILE_STORAGE_TYPE`)
- Git hooks: Lefthook runs Prettier + ESLint + Stylelint + commitlint on pre-commit (configured in `web/lefthook.yml`)
- API tokens use prefix `zqpat_*`
- i18n: Three locales supported (zh-CN, en, zh-TW) via vue-i18n
