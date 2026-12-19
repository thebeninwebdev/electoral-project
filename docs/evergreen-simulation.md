# Evergreen voting simulation (phase 1)

The public `/simulation` page is a permanent, clearly labelled **educational walkthrough**, independent of election dates, MongoDB, administrator accounts, and the legacy demo seed.

## What works
- A visitor can select one of three explicitly fictional presidential candidates.
- A review/confirm step records one practice vote in that visitor's browser using `localStorage`.
- A second attempt demonstrates the interface's duplicate-vote guard.
- Starting a new practice session explicitly resets the local state.
- A fixed, read-only example result is always available and marked as fabricated.
- No personal data, real ballots, or production database records are created or altered.

## Security boundary — essential disclosure

The simulation is **not** the authenticated election backend and does not prove duplicate-vote security. Browser local storage is editable and clearable by visitors, and does not establish identity, ballot secrecy, independently auditable counting, or tamper resistance. For genuine duplicate-vote enforcement, see the database-backed `lib/elections/service.ts` and `models/race-vote.ts`; they use server validation and unique indexes and have separate stated privacy limitations.

This is intentional: scholarship reviewers can interact with a stable walkthrough without a time-limited election or shared database.

## Manual acceptance checklist

1. Open `/simulation` without an account or MongoDB connection.
2. Verify an always-available fictional candidate ballot and completed example results appear.
3. Select a candidate, review the ballot, and confirm once.
4. Verify the local tally is exactly one and the ballot cannot be submitted again.
5. Reload the page: the practice vote should persist in the same browser (where storage is enabled).
6. Select **Attempt a second vote**: the explanatory block should say it was blocked locally.
7. Open in another browser/private profile: the practice tally should start at zero.
8. Select **Start a new practice session**: the ballot becomes available and tally resets.
9. Verify existing `/elections`, `/results`, and voter/API routes are unchanged.

## Future hardening

Phase 2 may add isolated, expiring **server-side** demonstration sessions and integration tests, without exposing real authentication or elections to anonymous users. For scholarship documentation, distinguish the 2026 undergraduate prototype from later simulation enhancements, and do not claim cryptographic anonymity or real-world electoral certification.

## Local verification

```bash
npm ci
npm run lint
npm run build
npm run dev
```

The walkthrough needs no new environment variables, data seed, or manual end-date extension. Hosting and dependency upkeep are still required over time.
