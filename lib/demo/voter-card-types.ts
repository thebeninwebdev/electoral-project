export type DemoVoterCard = {
  voterId: string;
  firstName: string;
  middleName?: string;
  surname: string;
  fullName: string;
  issuedAt: string;
  expiresAt: string;
  claimToken: string;
};

export type DemoVoterCardDisplay = Omit<DemoVoterCard, "claimToken">;

export function toDemoVoterCardDisplay(card: DemoVoterCard): DemoVoterCardDisplay {
  return {
    voterId: card.voterId,
    firstName: card.firstName,
    middleName: card.middleName,
    surname: card.surname,
    fullName: card.fullName,
    issuedAt: card.issuedAt,
    expiresAt: card.expiresAt,
  };
}

export function restoredDemoVoterCard(display: DemoVoterCardDisplay): DemoVoterCard {
  return { ...display, claimToken: "" };
}

export type VoterCardFormValues = {
  firstName: string;
  middleName: string;
  surname: string;
};

export type VoterCardInteractionState =
  | "idle"
  | "submitting"
  | "revealing"
  | "issued"
  | "expired"
  | "error";

export function isDemoVoterCard(value: unknown): value is DemoVoterCard {
  if (!value || typeof value !== "object") return false;
  const card = value as Partial<DemoVoterCard>;
  return (
    typeof card.voterId === "string" &&
    card.voterId.startsWith("SIM-") &&
    typeof card.firstName === "string" &&
    typeof card.surname === "string" &&
    typeof card.fullName === "string" &&
    typeof card.issuedAt === "string" &&
    Number.isFinite(Date.parse(card.issuedAt)) &&
    typeof card.expiresAt === "string" &&
    Number.isFinite(Date.parse(card.expiresAt)) &&
    typeof card.claimToken === "string" &&
    card.claimToken.length >= 32
  );
}
