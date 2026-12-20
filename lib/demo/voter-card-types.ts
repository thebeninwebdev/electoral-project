export type DemoVoterCard = { voterId: string; firstName: string; middleName?: string; surname: string; fullName: string; issuedAt: string; expiresAt: string; state?: string; lga?: string; claimToken?: string };
export type DemoVoterCardDisplay = DemoVoterCard;
export function toDemoVoterCardDisplay(card: DemoVoterCard): DemoVoterCardDisplay { return { ...card }; }
export function restoredDemoVoterCard(display: DemoVoterCardDisplay): DemoVoterCard { return display; }
export type VoterCardFormValues = { firstName: string; middleName: string; surname: string };
export type VoterCardInteractionState = "idle" | "submitting" | "revealing" | "issued" | "expired" | "error";
export function isDemoVoterCard(value: unknown): value is DemoVoterCard {
  if (!value || typeof value !== "object") return false;
  const card = value as Partial<DemoVoterCard>;
  return typeof card.voterId === "string" && card.voterId.startsWith("DEMO-") && typeof card.firstName === "string" && typeof card.surname === "string" && typeof card.fullName === "string" && typeof card.issuedAt === "string" && Number.isFinite(Date.parse(card.issuedAt)) && typeof card.expiresAt === "string" && Number.isFinite(Date.parse(card.expiresAt)) && typeof card.state === "string" && typeof card.lga === "string";
}
