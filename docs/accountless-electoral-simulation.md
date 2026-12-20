# Accountless electoral simulation

## Purpose and scope

This project is an academic demonstration, not an official identity document or a production government election system. It enforces one vote per temporary simulation credential per race. It does not verify a real-world person or prevent one person from returning later to create another fictional credential.

## Architecture migration

The original public flow created a permanent `voters` record, exposed a private card claim token to the browser, matched registration details, created a Better Auth user, and required password sign-in. Better Auth remains in the application for administrators only. New public voters use a separate `simulation_sessions` collection and an opaque cookie.

```mermaid
flowchart LR
  B[Browser] -->|state and LGA only| I[Card issuance API]
  I --> S[(simulation_sessions)]
  I -->|HttpOnly cookie + display metadata| B
  B -->|names, portrait, card display| IDB[(IndexedDB)]
  B --> V[Vote API]
  V --> S
  V --> P[(race_participation)]
  V --> A[(anonymous_ballots)]
  ADM[Administrator] --> BA[Better Auth]
```

## Issuance and restoration

The server generates 32 random bytes with Node's cryptographic API, hashes the token with SHA-256, and stores only the hash. The cookie is `HttpOnly`, `SameSite=Lax`, scoped to `/`, persistent for exactly 24 hours, and `Secure` in production. Expiration is fixed and never slides. An existing valid cookie restores the same session instead of creating another.

```mermaid
sequenceDiagram
  participant Browser
  participant API
  participant MongoDB
  Browser->>API: POST jurisdiction (no name/photo)
  API->>MongoDB: Find hashed valid cookie
  alt existing session
    MongoDB-->>API: active session
  else new session
    API->>MongoDB: Insert token hash, voter ID, state, LGA, expiry
  end
  API-->>Browser: HttpOnly cookie + public card metadata
  Browser->>Browser: Combine with local personalisation
```

The browser stores names, portraits, drafts, and display-card data locally. Local data never authenticates a visitor. When local details are missing but the cookie is valid, server APIs remain usable with a neutral simulation identity. A network error must not be interpreted as confirmed expiration.

## Database and lifecycle

`simulation_sessions` contains only `tokenHash`, `simulationVoterId`, jurisdiction, creation time, expiry, and optional revocation time. A TTL index removes expired sessions eventually; every authorization query also checks `expiresAt` immediately. Temporary race participation and anonymous ballots carry the same expiry and have TTL indexes. Practice sessions already use TTL records. Fixed election, candidate, party, and research-tally data remain permanent and shared.

Manual termination marks the session revoked before clearing the cookie. The browser clears local card and portrait data only after server confirmation, broadcasts a non-secret termination event to other tabs, and returns home.

## Eligibility, duplicate prevention, and secrecy

The server derives eligibility from the session's stored state and LGA. Client storage cannot expand it. Vote submission rechecks the unexpired, unrevoked session inside the write path. `race_participation` has a unique `(voterId, raceId)` index, so concurrent requests cannot create two accepted participations. Candidate choice is written to `anonymous_ballots`; participation contains only a random receipt, and audit records do not store the selection.

On transaction-capable MongoDB deployments, participation and ballot writes are transactional. The standalone fallback reserves participation first and deliberately retains uncertain reservations rather than risking a double vote. This is a documented availability tradeoff.

## Replay and result limitations

Practice replay creates a separate temporary session and ballot with its own duplicate constraint. It does not modify fixed published research tallies. Votes cast against shared live simulation races can affect their temporary aggregate until TTL cleanup; deployments requiring fully isolated per-visitor results should introduce an explicit simulation-instance key before presenting those aggregates as independent outcomes.

## Privacy and security

Names and photographs stay on the device. A temporary technical record is processed for eligibility and integrity, so the project does not claim zero data collection or absolute anonymity. Infrastructure providers may process ordinary request metadata. Application records do not intentionally retain IP addresses or device fingerprints.

CSRF protection rejects cross-origin state-changing requests. The token is never returned in JSON, URLs, client storage, logs, or analytics. Public registration and voter sign-in endpoints return `410`; legacy pages redirect to card generation or the active dashboard. Administrator routes still require Better Auth role checks.

## Sustainability

The new journey removes account activation, password reset, verification, and permanent public-user writes. Static election datasets are reused. One compact session plus temporary participation records replace a voter, user, account, and long-lived auth session. Portrait processing remains in the browser. No polling, identity API, image service, paid dependency, or per-visitor dataset generation was added.

These are architectural expectations, not measured production claims. Bundle, transfer, storage, and time-to-ballot comparisons must be measured in the deployment environment before quantitative claims are published.

## Deployment and migration

No new environment variable is required. Existing MongoDB and Better Auth variables remain necessary for the database and administrator access. Deploy application code normally; indexes are created lazily on first collection use. Do not delete legacy `voters`, `users`, `accounts`, `sessions`, or historical ballot data during deployment. After verification, legacy public data may be assessed with a separately reviewed, dry-run cleanup script. Never attach TTL indexes to legacy permanent voter records.

Rollback consists of reverting application code; this migration does not drop or rewrite legacy collections. The new temporary collections can remain harmlessly if rolled back.
