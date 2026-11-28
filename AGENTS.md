# Agent Guide

## Purpose and sources of truth

SubDoon is a free movie and series subtitle download website. This repository contains its Persian, RTL administration panel. The public website and the Laravel 13 API live in separate repositories.

- Backend checkout: `C:\Workspace\SubDoon\api.subddon.ir`. The spelling of this directory is intentional.
- Admin contract: `C:\Workspace\SubDoon\api.subddon.ir\docs\api\openapi.yaml`. Check the relevant operations, schemas, permissions, pagination and errors before changing a workflow. Resolve ambiguities against the backend's routes, middleware, requests, resources and actions.
- UI and component reference: `C:\Workspace\30Namatic\panel.30namatic.com`. Copy the corresponding shell, login, layout, controls, styles and interactions from this panel. Adapt branding, Persian labels, navigation and data bindings to SubDoon. Read sibling projects as references and keep their Git history, environment files, credentials and fixtures out of this repository.
- The local API listens at `http://127.0.0.1:8002`. Public and user OpenAPI files describe separate clients.

## Stack and structure

Use Vue 3 Composition API with `<script setup>`, JavaScript, Vue Router, Vite, Tailwind CSS 4 and pnpm. Commit the lockfile with dependency changes.

- `src/components/base/` and `src/components/layout/` hold shared controls and the shell.
- `src/pages/` and `src/router/` own page composition and navigation.
- `src/services/` owns HTTP, session handling and UI feedback. Use `src/composables/` for reactive coordination, `src/utils/` for pure logic, `src/config/` for branding and `src/styles/` for shared CSS.
- Add navigation entries as the corresponding workflows are implemented. SubDoon's admin contract covers catalog titles, subtitle activity, SubSource, comments, blog, contact messages, footer pages, settings, administrators, roles and permissions.

## Shared UI rules

- Preserve the reference's IRANSans typography, Iconsax notice, design tokens, light/dark themes, right sidebar and mobile drawer. Use Persian labels, root `lang="fa" dir="rtl"`, logical CSS properties and local LTR isolation for emails, identifiers and URLs.
- Reuse the reference's base components for controls, notifications, forms and tables. Respect keyboard focus, reduced motion, responsive layouts and table scroll regions.
- Navigate client-side with Vue Router. Keep the shared shell visible during page loads. Show layout-matched skeletons while fetching data and support error/retry, empty and populated states where applicable.
- Keep dialog headers stationary, scroll the body, restore focus and guard pending submissions. Show success after server acknowledgement, surface field errors inline and retain drafts on failure.
- Render remote text safely. Sanitize rich HTML before rendering it and keep operational errors free of raw HTML or secrets.

## API and authentication

- Use documented `/api/admin` operations. Vite proxies same-origin `/api` requests to the backend for local development. Keep backend startup, migrations and seeding separate from the panel.
- Login uses `POST /api/admin/auth/login` with email and password. Read the bearer token, nullable expiry and admin from `data`. Validate the session with `GET /api/admin/auth/me` and revoke it with `POST /api/admin/auth/logout`.
- Use `effective_permissions` for authorization, including role grants and the wildcard. Match the method and route pattern against each operation's permission. The server makes the final authorization decision.
- Keep only the token and expiry in SubDoon-specific session storage keys. Keep profile and permissions in memory, revalidate on reload/focus and discard stale responses after account changes. Clear expired or unauthorized sessions. A 403 is an operation denial.
- Centralize bearer headers, JSON and error handling. Preserve wire types, pagination and timezone semantics. Handle validation errors and rate limits distinctly. Keep server secrets out of public Vite configuration.

## Run and verify

- Use `pnpm install --frozen-lockfile`, `pnpm dev`, `pnpm lint`, `pnpm test` and `pnpm build`. Verify the affected route, RTL layout, responsive behavior and errors when changing the UI.
- Keep dependencies, local configuration, verification artifacts and build output out of Git. Report which checks ran and distinguish mocked sessions from live authenticated verification.

## Git workflow

Review the diff and status, stage related files and commit each completed requested change with a concise message unless the user asks otherwise. Preserve unrelated work.
