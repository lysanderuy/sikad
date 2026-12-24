# Sikad project instructions

Sikad coordinates trisikad pickups in one subdivision. Use the [product requirements](docs/prd.md) for ride behavior and the [brand guide](docs/brand-guidelines.md) for interface changes.

## Working in this repo

- Keep the interface mobile-first. Use the existing Filipino and English labels, pixel-art scenes and concise controls. Check the 320 px layout when verifying UI changes.
- Keep queue rules, ride transitions and role visibility in `src/modules/dispatch/dispatch.rules.ts`. The driver queue and the homeowner waiting list have different ordering rules.
- Use `src/modules/dispatch/dispatch.contract.ts` for shared action and view types. See [architecture](docs/architecture.md) before changing the module layout, Worker, Durable Object or D1 storage.
- Use synthetic accounts and addresses for local work. Keep demo credentials, local logs and temporary preview URLs out of Git.

## Verification

Use pnpm from the repository root. Run `pnpm run typecheck`, `pnpm run lint` and `pnpm run test` after code changes. On Windows, use `pnpm.cmd` if needed.

The [verification guide](docs/verification.md) distinguishes the isolated simulation from tests that change demo data. A browser simulation cannot confirm notification delivery on a locked phone.
