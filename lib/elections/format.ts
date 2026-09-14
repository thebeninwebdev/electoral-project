export function formatElectionTime(value: Date | string) {
  return (
    new Intl.DateTimeFormat("en-NG", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Africa/Lagos",
    }).format(new Date(value)) + " WAT"
  );
}
export const officeLabels: Record<string, string> = {
  PRESIDENT: "President",
  SENATOR: "Senate",
  HOUSE_OF_REPRESENTATIVES: "House of Representatives",
  GOVERNOR: "Governor",
  STATE_HOUSE_OF_ASSEMBLY: "State House of Assembly",
  LOCAL_GOVERNMENT_CHAIRMAN: "LGA Chairman",
  AREA_COUNCIL_CHAIRMAN: "Area Council Chairman",
  WARD_COUNCILLOR: "Ward Councillor",
};
