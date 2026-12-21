# National Electoral Portal

Academic prototype for the design and implementation of a secure online voting system for Nigerian electoral processes. **Not affiliated with INEC.**

The existing stack is preserved: Next.js App Router, React, TypeScript, Tailwind CSS, Better Auth, MongoDB, and Mongoose.

## Try the research demonstration

Open **`/simulation`** on the running site. No registration, seed data or scheduled election is needed for the walkthrough. Select a fictional candidate, review your ballot, confirm, then attempt a second vote. Restart before sharing the device.

The 2026 Western Delta University project uses authenticated, database-backed elections. The later [evergreen walkthrough and testing guide](docs/evergreen-simulation.md) explains what the browser can demonstrate and where the security boundary lies.

## Run locally

1. Install the locked dependencies with `npm ci`.
2. Copy `.env.example` to `.env.local`. Configure `MONGODB_URI`, `MONGODB_DB`, `BETTER_AUTH_URL`, and a strong `BETTER_AUTH_SECRET`. Atlas must allow your machine's IP. A standalone local MongoDB also works.
3. Set `ADMIN_NAME`, `ADMIN_EMAIL`, and a unique `ADMIN_PASSWORD` (at least 12 characters). Run `npm run auth:seed-admin` once.
4. Run `npm run dev`, sign in, and open `/admin`.

On Windows PowerShell with script restrictions, use `npm.cmd` and `npx.cmd`.

## Realtime public counts

Run `npm run dev` for development or `npm run build` followed by `npm start` for production. Restart an older running dev server after this change. These commands use `server.mjs`, which serves Next.js and the same-origin `/ws/results` WebSocket on one port. Set `PORT` if needed and keep `BETTER_AUTH_URL` equal to the public browser origin.

MongoDB change streams watch committed ballot and election configuration changes. Atlas/replica-set MongoDB supports this; standalone MongoDB uses the 30-second HTTP recovery refresh. The database account needs change-stream/read privileges for this database. The socket sends only batched invalidation notices; clients fetch the public aggregate endpoint, never ballot documents. Reconnection fetches a full snapshot to recover missed changes. Counts animate over 750ms and respect reduced-motion preferences.

Deploy as a persistent Node.js service with WebSocket upgrade forwarding for `/ws/results` and HTTPS/WSS at the reverse proxy. The custom server is not a static export or a standalone Next.js output deployment. Each server instance watches the database independently. Slow sockets are disconnected and idle connections are checked with ping/pong.

References: [Next.js custom servers](https://nextjs.org/docs/app/guides/custom-server), [MongoDB change streams](https://www.mongodb.com/docs/manual/changeStreams/), [ws server integration](https://github.com/websockets/ws#external-https-server).

## Demonstrate the system

1. In Electoral Register, create an active voter with the relevant state, LGA/area council, ward, and constituency fields.
2. At `/voter-card`, generate a fictional or locally personalised card. Issuance automatically creates a 24-hour temporary simulation session; no public account or sign-in is required.
3. Create a draft election event, its races, political parties, and candidates. Date inputs use WAT. Race windows must fit within the event window. Configure candidates before opening voting.
4. Schedule the event. Its dates determine when voting opens; an explicit ongoing status cannot bypass the start time.
5. The voter dashboard lists eligible races. Select a candidate, review, explicitly confirm, then check participation.
6. Close the event. Provisional totals remain public; publish each reviewed final race through `/admin/results`.

Completed/cancelled events cannot normally reopen. Candidate and race changes are restricted once voting or participation begins. Existing ballots must never be reset merely to demonstrate another vote; replay a completed fictional election.

## Permanent historical research catalogue

The original 6-event, 22-race demo is still public, permanently closed and available for eligible practice voting. Its six reserved slugs are retired from live voting, not removed from the catalogue. Existing original results retain their recorded publication state; practice ballots are stored separately. The blanket year-end reopening script has been disabled.

The optional expanded catalogue is `research-nationwide-v1`: 66 fictional events and 529 races (one presidential, 28 governorship and 500 local/area council races). The fixed scenario is **15 September 2026, 08:00–17:00 WAT**. These events cannot reopen through the app, even if outdated database metadata says they are ongoing. Replay uses separate temporary sessions and ballots and does not affect original results. Research totals come exclusively from the complete authored fixture, never from visitor ballots.

Normal, separately created events may still open and close according to their own scheduled dates and appear for eligible visitors in the dashboard. The public catalogue displays both the original closed demo and the optional research fixture. The six retired slugs and research namespace are reserved and cannot be reused in the admin interface.

### Deploy and check existing data

**No import or migration is required to display and replay the original demo.** Known legacy demo events are projected as completed, even if an older migration unpublished them or a stale schedule has not ended. Their existing IDs, dates, candidates and ballots are preserved. The national fixture is an optional additional dataset. Its offline manifest preview is `npm run research:seed:plan`.

From the branch containing this change, configure the local environment for the intended academic demo database. Do not copy secrets into source control. For an existing demo, first read-only inspect the target:

```bash
npm run research:seed:inspect -- --into-existing-demo --database=<exact MONGODB_DB>
```

Then set `RESEARCH_SEED_APPLY=YES` in your local shell and run:

```bash
npm run research:seed:apply -- --into-existing-demo --database=<exact MONGODB_DB>
```

The coexistence import requires an explicit database name, rejects unrecognised or non-demo election records and conflicting research party identifiers, and inserts only missing fixture rows. It does not reset the original election windows, candidates, users or ballots. It can be retried after an interrupted import. Run the reconciliation preview below and verify `ready: true` (66 research events, 529 research races, 529 complete tally sets) if importing the optional nationwide fixture.

To inspect and, optionally, reconcile the stored election/race metadata (for example after an older extension script was used):

```bash
npm run catalogue:reconcile
npm run catalogue:reconcile -- --apply --database=<exact MONGODB_DB>
```

Review the preview before applying. Apply backs up election/race configuration in the ignored `output/` directory, closes and republishes the six known demo events, and restores fixed research metadata only if the expanded fixture is complete. Incomplete research data is left untouched. It never modifies candidates, tally rows, visitor sessions or cast ballots. Run only against the intended demo database; deployment itself does not apply the migration.

The destructive original `seed:elections` command is now for explicitly opted-in, isolated test databases only (`LEGACY_TEST_SEED=YES`, test/verify/sandbox database name). It is not part of the public demo setup.

## Architecture

- `lib/auth.ts`, `lib/auth/authorization.ts`: Better Auth sessions, register matching, login/activation throttling, and administrator checks.
- `models/election-domain.ts`, `lib/elections/domain.ts`: events, races, candidates, parties, geography, and validated inputs.
- `lib/elections/lifecycle.ts`, `race-eligibility.ts`: shared lifecycle and geographic rules.
- `lib/elections/service.ts`: voter queries, ballot submission, aggregation, controlled publication, and validated mutations.
- `models/race-vote.ts`: separate participation and ballot collections; unique voter/race participation and receipt indexes.
- `lib/audit.ts`, `models/audit-log.ts`: administrator identity, action, entity, time, and outcome. No ballot selections.
- `components/portal.tsx`, `app/globals.css`: shared public and application shells and visual primitives.

The older election-level repository/models remain as historical compatibility code. The legacy vote endpoint returns 410; active voting uses race IDs. The dynamic segment is now `[raceId]`; its actual URL shape is unchanged.

## Vote safety and privacy

The server revalidates the voter, geographic eligibility, candidate/race relationship, and parent/race windows immediately before writing. A unique `{ voterId, raceId }` index prevents duplicates.

Replica sets/sharded clusters use a MongoDB transaction. Transactional write guards conflict with concurrent event/race changes and voter suspension. Transaction operations run sequentially.

Standalone MongoDB uses a unique participation reservation followed by the ballot write. A confirmed validation failure can release only that request's reservation. A lost acknowledgement is checked by receipt; an uncertain write retains the reservation instead of risking another vote. An unresolved reservation appears as pending participation and blocks publication. Standalone writes cannot provide the same multi-document isolation as a transaction.

Internal receipts are not returned to voters. Participation pages never display candidate choices. **The shared internal receipt still permits database operators to correlate identity and selection. This is not cryptographic ballot anonymity.**

## Recovery

For an unresolved standalone reservation, stop voting writes and allow in-flight requests to finish. Back up the database. Compare the participation receipt with the ballot receipt and race. Retain any reservation with a matching ballot. Only an operator who has established that no write remains in flight and no matching ballot exists should release an orphan reservation. Never infer failure solely from a client timeout. Record maintenance actions without candidate selections.

Audit entries are written before mutations. A crash can leave a requested entry; a saved mutation whose audit confirmation fails must be checked before retrying. The audit collection is not tamper-proof against database administrators.

## Verification

```bash
npm run lint
npm run build
npm run verify:security
npm run verify:realtime
npm run verify:elections
npm run verify:api
npm audit
```

- `verify:security`: database-independent lifecycle, geography, verification, and office validation.
- `verify:elections`: original demo verification; inserts and removes only its own generated participation.
- `verify:api`: requires a production build and database credentials permitted to create/drop an isolated `electoral_verify_*` database. Starts a private test server on port 3101, checks real HTTP flows, and cleans up only its own database.

See [the engineering report](docs/engineering-report.md) for validation results, limitations, and manual checks.

## Password reset email

Set `RESEND_API_KEY`, `EMAIL_FROM_NAME`, and `EMAIL_FROM_ADDRESS` in `.env.local`. The configured sender can use your existing Swiftdu verified domain; the electoral app does not need its own email domain. The Resend key must permit sending from that address. No credentials are exposed to the browser.

Keep `BETTER_AUTH_URL=http://localhost:3000` for local development (adjust the port if needed). Reset links open that app origin, so open them on the computer running the app. For remote demonstrations, use an accessible app URL and update `BETTER_AUTH_URL`. Restart the server after environment changes.

Use **Forgot password?** on the login form with an activated account email. Links expire after 30 minutes and are single-use; resetting revokes existing sessions. Unknown emails receive the same confirmation. If delivery fails, verify the key and sender in Resend. Test expired/reused links and mismatched passwords as well as successful reset and sign-in.

## Accountless simulation

Public visitors now generate a temporary voter card that automatically creates a 24-hour server-verified simulation session. Names and portraits remain in browser storage; no email, password, or permanent voter account is required. Administrator authentication remains unchanged.

See [docs/accountless-electoral-simulation.md](docs/accountless-electoral-simulation.md) for the security model, data lifecycle, migration guidance, limitations, and Mermaid diagrams.
