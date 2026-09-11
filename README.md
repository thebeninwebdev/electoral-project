# National Electoral Portal

A Next.js App Router prototype backed by MongoDB and Better Auth.

## Local setup

1. Start the local MongoDB service used by MongoDB Compass.
2. Copy `.env.example` to `.env.local` if needed. The checked local development file points to `mongodb://localhost:27017/` and uses the `electoral_voting` database.
3. Set `ADMIN_NAME`, `ADMIN_EMAIL`, and a unique `ADMIN_PASSWORD` in `.env.local`.
4. Create the first administrator once:

   ```bash
   npm run auth:seed-admin
   ```

5. Start the app:

   ```bash
   npm run dev
   ```

Sign in with the seeded administrator and open `/admin/electoral-register` to add voter records. Both the page and its mutation API require an authenticated Better Auth administrator session. A voter can activate an account at `/register` only when Voter ID and full name match an active, unclaimed record. The stored email address is resolved on the server and used as the Better Auth login email.

## MongoDB collections

- `voters`: electoral-register identity and polling information, activation status, and linked Better Auth user ID.
- `users`, `accounts`, `sessions`, `verifications`: managed by Better Auth. Password hashes are stored only in `accounts`; plaintext passwords are never stored.

The application creates unique indexes for Voter ID, voter email, and linked authentication user ID automatically.

The explicit MongoDB voter model is defined in `models/voter.ts`. Input validation and public voter types are defined separately in `lib/voters/schema.ts`.


## Election management and demonstration data

The election domain uses Mongoose collections for election events, races, political parties, candidates, normalized demonstration geographies, race participation, and anonymous ballots. Voter registration and Better Auth continue to use the existing MongoDB adapter and collections.

Seed the default simultaneous ongoing scenario:

```bash
npm run seed:elections
```

Set `ELECTION_SEED_SCENARIO` to `ongoing`, `multiple_ongoing`, `scheduled`, or `completed` before running the command to test other time states. The seed is idempotent and preserves unrelated records. Validate geographic eligibility, FCT exclusions, race candidate scope, voting windows, and the one-vote-per-race unique index with:

```bash
npm run verify:elections
```

The included geography is a clearly marked demonstration subset for Edo, Lagos, and the FCT. It is structured for a future official full-data import; it must not be treated as a complete authoritative Nigerian boundary dataset. All seeded candidate names are fictional demonstration records.

Participation and ballot selections are stored in separate collections. This reduces direct linkage during normal reads, but because both records share a receipt for rollback and audit safety, the current prototype does not claim cryptographic ballot anonymity. A production election system would require an independently audited anonymous credential and ballot-box design.
"# electoral-project" 
