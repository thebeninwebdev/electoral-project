# Engineering report

## Delivered changes

The public portal now explains electronic voting rather than presenting live candidate standings. It has an election centre, deliberate-publication results, educational flow, security explanation, and an academic disclaimer. The original Nigerian navy/green design is inspired by the structural professionalism of [NEIS](https://neis.ng/), without using its identity, assets, or wording.

The voter dashboard shows electoral status, location, available races, and participation. The ballot uses equal candidate treatment and requires selection, review, and explicit confirmation. The success state and participation history omit candidate choices and internal receipts.

Administration now has a responsive shell, operational overview, guided event/race/candidate forms, party and geography management, publication controls, and audit views. Office selection determines geographic level. Forms use labelled WAT inputs. Existing voter editing remains available.

Corrupted question-mark UI labels were replaced with plain-text actions and separators. Shared typography no longer requires a Google font download at build time.

## Security and model changes

- Fixed ongoing-result exposure in public pages and the race results API. Only completed, explicitly published races are aggregated for public output.
- Added race `resultsPublishedAt`, separate from election-notice visibility. Reopening for the requested project test window cleared publication flags.
- Applied parent election lifecycle to ballot routes and writes. Closing time is exclusive: at the deadline, voting is closed.
- Retained database uniqueness for one vote per voter/race; added transaction-aware vote writes and conservative standalone compensation.
- Added minimal voter response types instead of returning the complete register document.
- Added validated identifiers, parent/race date and scope checks, fixed presidential scope validation, and rejected missing constituency information.
- Added same-origin mutation checks, generic client errors, persistent activation attempt limits, and Better Auth login throttling.
- Checked atomic voter linkage and enforced unique authentication email indexing during activation.
- Added administrative audit records and operational reconciliation guidance. No voting choices enter audit metadata.
- Updated Next.js and matching ESLint configuration to 16.3.4, plus compatible transitive dependency security fixes. The old installed version was affected by a [Windows-hosted Next.js advisory](https://github.com/advisories/GHSA-p293-qw3h-jr36).

Key files are `lib/elections/service.ts`, `lib/elections/lifecycle.ts`, `lib/elections/domain.ts`, `lib/audit.ts`, `models/election-domain.ts`, `models/audit-log.ts`, `components/portal.tsx`, and the ballot/admin components.

## Preserved behavior

MongoDB, Mongoose, Better Auth, Next.js App Router, and the race/event architecture remain. Geographic authorization stays server-side. Existing ballots and participation records are retained. Historical election-level models were retained rather than destructively migrating old collections; their mutation endpoint is retired.

## Testing window

The owner's explicit maintenance request reopened all 6 existing events and 22 races through 31 December 2026, 23:59:59 WAT. The update preserved 15,489 ballots and saved a configuration backup under ignored `output/`. Normal administrator lifecycle rules still prohibit reopening a closed event.

## Limitations

This remains an academic prototype. Register matching does not establish email ownership or government-grade identity proof. Internal receipts allow database-level correlation of identity and choice. Standalone MongoDB cannot match transactional isolation and may require reconciliation after interrupted writes. The geographic catalogue is incomplete. Audit records are not tamper-proof. Eligibility denominators are not published because a frozen electoral-roll snapshot is not implemented. No claim is made about coercion resistance, end-to-end verifiability, independent certification, or national-election scale.

Legacy records with duplicate authentication emails can prevent the new unique index from building and require operator review; no records are automatically deleted to resolve duplicates.

## Manual demonstration checks

1. Activate a newly registered test voter, then sign in on a normal mobile viewport.
2. Check eligible races against the registered state, constituency, LGA/area council, and ward.
3. Tab through candidate selection, review, change selection, and explicit confirmation.
4. Refresh after voting and confirm that participation is shown without a candidate choice.
5. Try the same race twice; use a different eligible race to demonstrate legitimate multiple participation.
6. As administrator, create a new draft event, race, party, and candidate before opening voting.
7. Close a test event, confirm public totals remain provisional, then publish a race and inspect totals.
8. Test network interruption during submission and inspect participation before retrying.

## Verification results

| Check | Result |
| --- | --- |
| npm run lint | Passed with no errors or warnings |
| npm run build | Passed, including TypeScript and route generation, Next.js 16.3.4 |
| npm run verify:security | Passed lifecycle boundaries, parent-state enforcement, publication prerequisites, geography, verification, suspension, office validation |
| npm run verify:elections | Passed: 6 events, 22 races, 88 candidates; eligibility counts Edo 7, Lagos 7, FCT 5; duplicate index rejected repeat participation |
| npm audit | Zero vulnerabilities reported |
| Live unauthenticated HTTP checks | Voting returned 401; event, race, candidate, party, and register mutations returned 403 |
| Live public HTTP checks | All 6 events ongoing with the year-end deadline; public ongoing races now expose provisional candidate totals |
| Rendered homepage labels | HTTP 200; no corrupted question marks in link/button labels |
| Desktop browser check | Captured and visually inspected in headless Edge at 1440 x 1100 |
| npm run verify:api | Attempted twice; interrupted by Atlas connection timeouts (ETIMEDOUT / SystemOverloadedError). Do not count the full authenticated API suite as passed. |

The date maintenance operation succeeded after Atlas connectivity recovered. The full authenticated suite remains available for rerun when the connection is stable. The API verification script uses a separate temporary database and does not submit test ballots to the existing election records.

## Public counts

The homepage shows ongoing elections separately from the fixed research example. Public pages and both results APIs use the last quarter hour as the cutoff for recorded ballots. A shared MongoDB snapshot keeps published counts stable between updates. A visible tab requests the next snapshot at the quarter hour. Returning to a hidden tab catches up on missed updates. The server sends no per-vote notifications and omits vote revisions and vote-related modification times from public election and race data.

This reduces the opportunity to associate a person with an immediate change in the tally. If only one person votes in an interval, someone who knows their identity may still infer their choice. Practice ballots stay isolated from public results.

### Earlier live-count implementation

Validation: production build and lifecycle/security checks passed. The public endpoint returned HTTP 200 with Cache-Control: no-store, all 6 events / 22 live races, and 15,489 ballots.

WebSocket validation: production build and lint passed; transport tests passed for broadcasts, reconnects, read-only enforcement, foreign-origin rejection, and change-document privacy. A production server connected to the Atlas change stream. Browser tests with isolated mocked snapshots verified intermediate counting frames, final totals, reduced motion, and mobile overflow. No project ballots were added or modified by these tests.
