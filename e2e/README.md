# Browser end-to-end tests

Runs the real backend and the production build of this app against a local, disposable PostgreSQL database
and drives them with a real browser. **The database is truncated.** The script refuses any host other than
`localhost` / `127.0.0.1`.

Requirements: Microsoft Edge (or set `E2E_BROWSER_CHANNEL=chrome`), and `cyberspace-backend` checked out next to
this repository with its dependencies installed (or set `E2E_BACKEND_DIR`).

```sh
# 1. once: install the runner and create the schema in an empty local database
npm install --prefix e2e
(cd ../cyberspace-backend && DATABASE_URL=$URL DIRECT_URL=$URL npx prisma migrate deploy)

# 2. build this app against the port the test backend will use
BACKEND_URL=http://127.0.0.1:5123/api npm run build

# 3. run
TEST_DATABASE_URL=$URL npm test --prefix e2e
```

Rebuild without the `BACKEND_URL` override before using the build for anything else.
