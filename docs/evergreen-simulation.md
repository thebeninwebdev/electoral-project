# A voting demonstration that outlasts the election window

**Design and Implementation of a Secure Online Voting System for Nigerian Electoral Processes**
BSc Computer Science, Western Delta University, Nigeria, 2026

## Research question and scope

How can an online system check eligibility, limit repeat participation and show progress without displaying each voter's selection in the results? The undergraduate prototype explores that question across registration, election administration, voting and reporting. It has no affiliation with INEC.

The **later portfolio enhancement** solves a different problem. Scheduled races must close, but future readers still need to examine the interaction. The public walkthrough at `/simulation` runs without a calendar check. It leaves the original election windows intact. No administrator needs to reopen a race or load a new register for a visitor.

## Walkthrough for reviewers

1. Read the three fictional platforms. Select one candidate and choose **Review selected candidate**. Change the choice before confirming.
2. Confirm once. The practice tally displays one vote. The separate 357-vote example stays fixed, so visitors can inspect a completed result without manufacturing participation.
3. Choose **Attempt a second vote**. The same local guard rejects another submission. Reload the tab to check persistence.
4. Choose **Restart simulation**. Only this tab's practice key is removed. An independently opened tab can run its own exercise.

## Architecture and trust boundaries

| Concern | Original undergraduate system | Later demonstration |
| --- | --- | --- |
| Entry | Next.js App Router, Better Auth, registered voter and role checks | Static Next.js page and React client component, no login or session lookup |
| Eligibility | Server checks race, voter geography and voting window | Three fixed, invented choices available at any date |
| Recording | MongoDB participation and ballot collections via Mongoose | One candidate ID in sessionStorage, validated against the candidate list |
| Duplicate handling | Unique compound index on voterId and raceId | Local confirmation handler checks whether a choice already exists |
| Results | Stored tallies and a custom Node.js WebSocket service for change notifications | Derived zero-or-one tally and a separate fixed illustration, no network submission |

See [election service](../lib/elections/service.ts), [race models](../models/race-vote.ts) and [realtime server](../server/realtime.mjs). The index `one_vote_per_voter_race` must exist in the running database. Transactions can group participation and ballot writes on supported deployments. An uncertain standalone write may leave a reservation that needs reconciliation. An interface demonstration cannot verify concurrency or database consistency.

## Privacy and limitations

The original ballot omits a direct voter ID. A privileged reader can still join participation and ballot records by receipt. This design cannot establish cryptographic anonymity. Independent verification, coercion resistance, operational resilience and election certification remain outside this walkthrough.

The simulator stores no voter identity. Same-origin scripts and anyone using the tab can inspect or change the choice. A duplicated tab may inherit an initial copy, and browser session restoration may restore state. Restart before sharing a device. Blocked storage falls back to memory and displays a warning on save or reset. Browser controls cannot enforce one vote per person. Ordinary hosting access logs may still exist.

## Verification and deployment

Configure the application as described in the [README](../README.md). The full build still requires a configured MongoDB URI and auth settings. No seed is needed for these checks. Use disposable configuration, never a live voter database.

```sh
npm ci
npm run lint
npx tsc --noEmit
npm run verify:realtime
npm run build
```

For the build regression test, set `MONGODB_URI=mongodb+srv://cluster.invalid/test` in a temporary local environment. The build should finish with a static simulation and a dynamic admin register. The register checks the administrator before calling listVoters. A successful build does not establish database connectivity. Separately validate the configured cluster hostname, SRV resolution and access from the deployment environment before testing authenticated routes with disposable data. Exercise the custom WebSocket server separately on a host that runs server.mjs.

For optional browser checks, use a local Chrome or Chromium executable. These testing tools are installed locally without changing the project manifest or lockfile. Run the production app on port 3100 and set CHROME_PATH in the test terminal. POSIX example below.

```sh
npm install --no-save --package-lock=false playwright-core@1.66.1 axe-core@4.12.1
PORT=3100 npm start
# In another terminal
CHROME_PATH=/usr/bin/chromium node scripts/verify-simulation.mjs
```

The script checks 360 and 1280 pixel layouts with a 2036 browser clock, keyboard selection, review, correction, confirmation, duplicate rejection, refresh, independent tabs, reset, malformed and blocked storage, and unexpected API requests. Automated axe checks cover the initial, review and duplicate states. Also review with assistive technology, real mobile devices and a slow connection. Verify the deployed preview in a signed-out browser before sharing it.

## Sustainability and SDG 16

Static delivery reuses the existing site and avoids per-visitor database writes, scheduled resets, new accounts and a separate always-on demo service. The tradeoff is a local exercise with no shared tally. No energy or emissions savings have been measured. Maintain the domain, renew hosting, update dependencies and rerun the checks after changes.

The exercise relates to SDG 16 through understandable public procedures, transparent limits and participation without a registration barrier. It illustrates why accountability requires evidence beyond a visible success message. It does not measure electoral outcomes or establish suitability for public elections.
