# Digital polling station design references

The redesigned voter journey uses three reference groups without reproducing another product's visual language.

- Apple’s [Apple Pay guidance](https://developer.apple.com/design/human-interface-guidelines/apple-pay/) informed the single cohesive flow, explicit review before an irreversible action, authoritative transaction result, and dedicated completion state. Its feedback guidance also supports reserving a strong confirmation moment for a significant completed action.
- The U.S. Election Assistance Commission’s [election design guidance](https://www.eac.gov/election-officials/design) informed the plain language, one-contest focus, strong information hierarchy, consistent candidate treatment, and clear selection feedback. The interface uses equal candidate cards and the authoritative ballot position rather than party-driven prominence.
- W3C’s [WCAG 2.2 focus appearance guidance](https://www.w3.org/WAI/WCAG22/Understanding/focus-appearance) informed the high-contrast focus outline, semantic radio group, keyboard-accessible sheets, and focus restoration. The submission ceremony has an immediate reduced-motion path.

The original visual direction translates physical election materials into a warm digital system: neutral civic line artwork for election cards, an ivory reviewed ballot, and a forest-green ballot-box ceremony. Candidate choice and voter identity remain visually separate throughout.

## Integrity boundaries

The interface does not claim cryptographic anonymity. Server-side election lifecycle, eligibility, candidate membership, session ownership, and duplicate-vote checks remain authoritative. Practice ballots are isolated from published fictional results, and practice-session expiry is capped by the parent simulation session.
