# Every address points at nothing: a build or e2e run can't reach the real database or storage (docs/refactor-plan.md).
# Use: source scripts/test-env.sh && pnpm exec playwright test
export DATABASE_URL=postgres://u:p@127.0.0.1:9/x DATABASE_URL_UNPOOLED=postgres://u:p@127.0.0.1:9/x
export NEON_AUTH_BASE_URL=http://127.0.0.1:9 NEON_AUTH_JWKS_URL=http://127.0.0.1:9/jwks
export NEON_AUTH_COOKIE_SECRET=0123456789012345678901234567890123456789
export AWS_ACCESS_KEY_ID=x AWS_SECRET_ACCESS_KEY=x AWS_REGION=eu-central-1
export NEON_STORAGE_ENDPOINT=http://127.0.0.1:9 NEON_STORAGE_REGION=x NEON_STORAGE_ACCESS_KEY_ID=x NEON_STORAGE_SECRET_ACCESS_KEY=x
export NEXT_TELEMETRY_DISABLED=1
# the page of parts, /dev/parts: only in `next dev` and in a test build (next.config.ts)
export NEXT_PUBLIC_DEV_PARTS=1
