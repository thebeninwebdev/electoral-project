import { isDemoVoterCard, type DemoVoterCard } from "@/lib/demo/voter-card-types";

export const DEMO_VOTER_CARD_STORAGE_KEY =
  "electoral-project:generated-voter-card:v2";
const LEGACY_STORAGE_KEYS = ["electoral-project:generated-voter-card:v1"];

function getSessionStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

export function readDemoVoterCard(): DemoVoterCard | null {
  const storage = getSessionStorage();
  if (!storage) return null;

  for (const key of [DEMO_VOTER_CARD_STORAGE_KEY, ...LEGACY_STORAGE_KEYS]) {
    const raw = storage.getItem(key);
    if (!raw) continue;
    try {
      const card: unknown = JSON.parse(raw);
      if (!isDemoVoterCard(card)) {
        storage.removeItem(key);
        continue;
      }
      if (key !== DEMO_VOTER_CARD_STORAGE_KEY) {
        storage.setItem(DEMO_VOTER_CARD_STORAGE_KEY, JSON.stringify(card));
        storage.removeItem(key);
      }
      return card;
    } catch {
      storage.removeItem(key);
    }
  }
  return null;
}

export function storeDemoVoterCard(card: DemoVoterCard): boolean {
  const storage = getSessionStorage();
  if (!storage) return false;
  try {
    storage.setItem(DEMO_VOTER_CARD_STORAGE_KEY, JSON.stringify(card));
    for (const key of LEGACY_STORAGE_KEYS) storage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

export function clearDemoVoterCard(expectedVoterId?: string): void {
  const storage = getSessionStorage();
  if (!storage) return;
  if (expectedVoterId) {
    const stored = readDemoVoterCard();
    if (stored && stored.voterId !== expectedVoterId) return;
  }
  for (const key of [DEMO_VOTER_CARD_STORAGE_KEY, ...LEGACY_STORAGE_KEYS]) {
    try {
      storage.removeItem(key);
    } catch {
      return;
    }
  }
}

export function demoVoterCardIsExpired(card: DemoVoterCard, now = Date.now()) {
  return Date.parse(card.expiresAt) <= now;
}
