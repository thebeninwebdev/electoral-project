"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { officeLabels } from "@/lib/elections/format";
type Item = {
  id: string;
  title?: string;
  name?: string;
  fullName?: string;
  abbreviation?: string;
  office?: string;
  category?: string;
  status?: string;
  eventId?: string;
  [key: string]: unknown;
};
type Props = {
  events: Item[];
  races: Item[];
  parties: Item[];
  candidates: Item[];
};
const offices: Record<string, string[]> = {
  federal: ["PRESIDENT", "SENATOR", "HOUSE_OF_REPRESENTATIVES"],
  state: ["GOVERNOR", "STATE_HOUSE_OF_ASSEMBLY"],
  local: [
    "LOCAL_GOVERNMENT_CHAIRMAN",
    "AREA_COUNCIL_CHAIRMAN",
    "WARD_COUNCILLOR",
  ],
};
const levels: Record<string, string> = {
  PRESIDENT: "national",
  SENATOR: "senatorial_district",
  HOUSE_OF_REPRESENTATIVES: "federal_constituency",
  GOVERNOR: "state",
  STATE_HOUSE_OF_ASSEMBLY: "state_constituency",
  LOCAL_GOVERNMENT_CHAIRMAN: "local_government_area",
  AREA_COUNCIL_CHAIRMAN: "area_council",
  WARD_COUNCILLOR: "ward",
};
function watInput(value?: unknown) {
  const date = value ? new Date(String(value)) : new Date();
  if (Number.isNaN(date.getTime())) return "";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Lagos",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value;
  return (
    get("year") +
    "-" +
    get("month") +
    "-" +
    get("day") +
    "T" +
    get("hour") +
    ":" +
    get("minute")
  );
}
function Field({
  name,
  label,
  value = "",
  type = "text",
  required = false,
}: {
  name: string;
  label: string;
  value?: unknown;
  type?: string;
  required?: boolean;
}) {
  return (
    <label className="grid gap-2 text-sm font-medium">
      <span>{label}</span>
      <input
        name={name}
        defaultValue={String(value ?? "")}
        type={type}
        required={required}
        className="h-11 w-full min-w-0 rounded border border-slate-300 bg-white px-3"
      />
    </label>
  );
}
const selectClass =
  "h-11 w-full min-w-0 rounded border border-slate-300 bg-white px-3 text-sm";
export function ElectionManager({ events, races, parties, candidates }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [edit, setEdit] = useState<Item | null>(null);
  const [eventId, setEventId] = useState(events.find((e) => !e.catalogueLocked)?.id ?? "");
  const parent = events.find((e) => e.id === eventId);
  const allowed = offices[parent?.category ?? "federal"];
  const [office, setOffice] = useState("PRESIDENT");
  const selectedOffice = allowed.includes(office) ? office : allowed[0];
  const [tab, setTab] = useState<"event" | "race" | "candidate" | "party">(
    "event",
  );
  async function submit(
    url: string,
    body: Record<string, unknown>,
    method = "POST",
  ) {
    setBusy(true);
    setNotice("");
    try {
      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = await response.json().catch(() => null);
      setNotice(
        response.ok
          ? "Saved successfully."
          : (result?.message ?? "The request could not be completed."),
      );
      if (response.ok) {
        setEdit(null);
        router.refresh();
      }
    } catch {
      setNotice(
        "The connection failed. Refresh to check whether the change was saved.",
      );
    } finally {
      setBusy(false);
    }
  }
  function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const v: Record<string, unknown> = Object.fromEntries(
      new FormData(e.currentTarget),
    );
    for (const key of ["startTime", "endTime", "startsAt", "endsAt"]) {
      if (v[key]) v[key] = String(v[key]) + ":00+01:00";
    }
    if (tab === "event") {
      v.electionDate = v.startTime;
      v.isPublished = v.status !== "draft";
      v.timezone = "Africa/Lagos";
    }
    if (tab === "race") {
      v.geographicLevel = levels[selectedOffice];
      v.office = selectedOffice;
      v.displayOrder = Number(v.displayOrder);
      v.electionEventId = eventId;
    }
    if (tab === "candidate") {
      v.ballotPosition = Number(v.ballotPosition);
      v.runningMate = v.runningMateName
        ? { fullName: v.runningMateName, title: v.runningMateTitle }
        : undefined;
      v.isActive = v.isActive === "true";
    }
    const resource = {
      event: "elections",
      race: "races",
      candidate: "candidates",
      party: "parties",
    }[tab];
    void submit(
      "/api/admin/" + resource + (edit && tab !== "party" ? "/" + edit.id : ""),
      v,
      edit && tab !== "party" ? "PATCH" : "POST",
    );
  }
  const change = (kind: typeof tab, item: Item | null = null) => {
    setTab(kind);
    setEdit(item);
    if (item?.eventId) setEventId(item.eventId);
    if (item?.office) setOffice(item.office);
  };
  const input = (
    name: string,
    label: string,
    type = "text",
    required = false,
    fallback: unknown = "",
  ) => (
    <Field
      key={name}
      name={name}
      label={label}
      type={type}
      required={required}
      value={edit?.[name] ?? fallback}
    />
  );
  return (
    <div className="space-y-8">
      <nav aria-label="Configuration forms" className="flex flex-wrap gap-2">
        {(["event", "race", "candidate", "party"] as const).map((t) => (
          <Button
            key={t}
            variant={tab === t ? "default" : "outline"}
            onClick={() => change(t)}
          >
            {
              {
                event: "1. Election event",
                race: "2. Electoral race",
                candidate: "3. Candidate",
                party: "Political party",
              }[t]
            }
          </Button>
        ))}
      </nav>
      {notice && (
        <p role="status" className="portal-panel">
          {notice}
        </p>
      )}
      <section className="portal-panel">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold">
            {edit ? "Edit" : "Create"}{" "}
            {tab === "party" ? "political party" : tab}
          </h2>
          {edit && (
            <Button variant="outline" onClick={() => setEdit(null)}>
              Cancel edit
            </Button>
          )}
        </div>
        <form key={tab + (edit?.id ?? "new") + eventId} onSubmit={save}>
          <fieldset disabled={busy} className="grid gap-5 sm:grid-cols-2">
            <legend className="sr-only">{tab} configuration</legend>
            {tab === "event" && (
              <>
                {input("title", "Election title", "text", true)}
                {input(
                  "slug",
                  "URL slug (lowercase and hyphens)",
                  "text",
                  true,
                )}
                <label className="grid gap-2 text-sm">
                  Category
                  <select
                    name="category"
                    defaultValue={String(edit?.category ?? "federal")}
                    className={selectClass}
                  >
                    {Object.keys(offices).map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </label>
                <label className="grid gap-2 text-sm">
                  Initial status
                  <select
                    name="status"
                    defaultValue={String(edit?.status ?? "draft")}
                    className={selectClass}
                  >
                    <option>draft</option>
                    <option>scheduled</option>
                  </select>
                </label>
                {input(
                  "startTime",
                  "Opens (WAT)",
                  "datetime-local",
                  true,
                  watInput(),
                )}
                {input(
                  "endTime",
                  "Closes (WAT)",
                  "datetime-local",
                  true,
                  watInput(),
                )}
                {input(
                  "electoralAuthority",
                  "Prototype administrator / organiser",
                  "text",
                  true,
                  "Academic project team",
                )}
                {input(
                  "geographicScope",
                  "Geographic scope description",
                  "text",
                  true,
                  "Nigeria",
                )}
                {input("state", "State (state and local events)")}
                {input(
                  "localGovernmentArea",
                  "LGA (local event, if applicable)",
                )}
                {input("areaCouncil", "FCT area council (if applicable)")}
                {input("description", "Description")}
              </>
            )}
            {tab === "race" && (
              <>
                <label className="grid gap-2 text-sm">
                  Parent election
                  <select
                    className={selectClass}
                    value={eventId}
                    onChange={(e) => setEventId(e.target.value)}
                    required
                  >
                    {events.filter((e) => !e.catalogueLocked).map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.title}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="grid gap-2 text-sm">
                  Office
                  <select
                    className={selectClass}
                    value={selectedOffice}
                    onChange={(e) => setOffice(e.target.value)}
                  >
                    {allowed.map((o) => (
                      <option key={o} value={o}>
                        {officeLabels[o]}
                      </option>
                    ))}
                  </select>
                </label>
                {input("title", "Race title", "text", true)}
                <p className="self-center text-sm text-slate-600">
                  Geographic level:{" "}
                  {levels[selectedOffice].replaceAll("_", " ")}
                </p>
                {selectedOffice !== "PRESIDENT" &&
                  input("state", "State", "text", true, parent?.state ?? "")}
                {selectedOffice === "SENATOR" &&
                  input(
                    "senatorialDistrict",
                    "Senatorial district",
                    "text",
                    true,
                  )}
                {selectedOffice === "HOUSE_OF_REPRESENTATIVES" &&
                  input(
                    "federalConstituency",
                    "Federal constituency",
                    "text",
                    true,
                  )}
                {selectedOffice === "STATE_HOUSE_OF_ASSEMBLY" &&
                  input(
                    "stateConstituency",
                    "State constituency",
                    "text",
                    true,
                  )}
                {["LOCAL_GOVERNMENT_CHAIRMAN", "WARD_COUNCILLOR"].includes(
                  selectedOffice,
                ) &&
                  input(
                    "localGovernmentArea",
                    "LGA (outside FCT)",
                    "text",
                    selectedOffice === "LOCAL_GOVERNMENT_CHAIRMAN",
                    parent?.localGovernmentArea ?? "",
                  )}
                {["AREA_COUNCIL_CHAIRMAN", "WARD_COUNCILLOR"].includes(
                  selectedOffice,
                ) &&
                  input(
                    "areaCouncil",
                    "FCT area council",
                    "text",
                    selectedOffice === "AREA_COUNCIL_CHAIRMAN",
                    parent?.areaCouncil ?? "",
                  )}
                {selectedOffice === "WARD_COUNCILLOR" &&
                  input("ward", "Ward", "text", true)}
                {input(
                  "startsAt",
                  "Opens (WAT)",
                  "datetime-local",
                  true,
                  watInput(parent?.startTime),
                )}
                {input(
                  "endsAt",
                  "Closes (WAT)",
                  "datetime-local",
                  true,
                  watInput(parent?.endTime),
                )}
                {input("displayOrder", "Display order", "number", true, 1)}
                {input("description", "Description")}
                <input type="hidden" name="status" value="scheduled" />
              </>
            )}
            {tab === "candidate" && (
              <>
                <label className="grid gap-2 text-sm">
                  Race
                  <select
                    name="electionRaceId"
                    defaultValue={String(edit?.electionRaceId ?? "")}
                    className={selectClass}
                    required
                  >
                    <option value="">Choose a race</option>
                    {races.filter((r) => !r.catalogueLocked).map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.title}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="grid gap-2 text-sm">
                  Political party
                  <select
                    name="partyId"
                    defaultValue={String(edit?.partyId ?? "")}
                    className={selectClass}
                    required
                  >
                    <option value="">Choose a party</option>
                    {parties.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.abbreviation})
                      </option>
                    ))}
                  </select>
                </label>
                {input("fullName", "Full name", "text", true)}
                {input("ballotPosition", "Ballot position", "number", true)}
                {input(
                  "photograph",
                  "Photograph path (local /images/candidate.jpg)",
                )}
                {input(
                  "runningMateName",
                  "Running mate name",
                  "text",
                  false,
                  (edit?.runningMate as { fullName?: string })?.fullName,
                )}
                {input(
                  "runningMateTitle",
                  "Running mate title",
                  "text",
                  false,
                  (edit?.runningMate as { title?: string })?.title,
                )}
                {["biography", "manifesto"].map((name) => (
                  <label className="grid gap-2 text-sm" key={name}>
                    <span className="capitalize">{name}</span>
                    <textarea
                      name={name}
                      defaultValue={String(edit?.[name] ?? "")}
                      rows={4}
                      className="rounded border border-slate-300 p-3"
                    />
                  </label>
                ))}
                <label className="grid gap-2 text-sm">
                  Candidate status
                  <select
                    name="isActive"
                    defaultValue={String(edit?.isActive ?? true)}
                    className={selectClass}
                  >
                    <option value="true">Active</option>
                    <option value="false">Inactive</option>
                  </select>
                </label>
              </>
            )}
            {tab === "party" && (
              <>
                {input("name", "Party name", "text", true)}
                {input("abbreviation", "Abbreviation", "text", true)}
                {input(
                  "color",
                  "Identification colour",
                  "color",
                  true,
                  "#087345",
                )}
                {input("logo", "Logo path")}
              </>
            )}
            <Button
              type="submit"
              disabled={
                busy ||
                (tab === "race" && !events.some((e) => !e.catalogueLocked)) ||
                (tab === "candidate" && (!races.some((r) => !r.catalogueLocked) || !parties.length))
              }
              className="sm:col-span-2"
            >
              {busy ? "Saving..." : "Save " + tab}
            </Button>
          </fieldset>
        </form>
        <p className="mt-4 text-xs leading-6 text-slate-600">
          All date inputs are WAT (UTC+01:00). Race dates must remain inside the
          event window. Candidate and race configuration locks after
          participation begins.
        </p>
      </section>
      <section className="portal-panel">
        <h2 className="text-xl font-semibold">Election events</h2>
        <div className="mt-4 divide-y">
          {events.map((event) => (
            <article key={event.id} className="py-5">
              <div className="flex flex-wrap justify-between gap-3">
                <div>
                  <h3 className="font-semibold">{event.title}</h3>
                  <p className="mt-1 text-sm text-slate-600">
                    {event.catalogueRetired ? "Archived · legacy test data" : event.catalogueLocked ? "Completed · historical research" : event.status} -{" "}
                    {races.filter((r) => r.eventId === event.id).length} races
                  </p>
                </div>
                <Button
                  variant="outline"
                  disabled={busy || Boolean(event.catalogueLocked)}
                  onClick={() =>
                    change("event", {
                      ...event,
                      startTime: watInput(event.startTime),
                      endTime: watInput(event.endTime),
                    })
                  }
                >
                  Edit event
                </Button>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {["scheduled", "ongoing", "completed", "cancelled"].map(
                  (status) => (
                    <Button
                      key={status}
                      variant="outline"
                      disabled={busy || Boolean(event.catalogueLocked)}
                      onClick={() => {
                        if (
                          window.confirm(
                            "Set " +
                              event.title +
                              " to " +
                              status +
                              "? Closed elections cannot reopen.",
                          )
                        )
                          void submit(
                            "/api/admin/elections/" + event.id + "/status",
                            { status },
                            "PATCH",
                          );
                      }}
                    >
                      {
                        (
                          {
                            scheduled: "Schedule",
                            ongoing: "Open",
                            completed: "Close",
                            cancelled: "Cancel",
                          } as Record<string, string>
                        )[status]
                      }
                    </Button>
                  ),
                )}
              </div>
            </article>
          ))}
        </div>
        {!events.length && (
          <p className="mt-4 text-sm text-slate-600">
            Create the first event above.
          </p>
        )}
      </section>
      <section className="portal-panel">
        <h2 className="text-xl font-semibold">Races</h2>
        <div className="mt-4 divide-y">
          {races.map((race) => (
            <div
              key={race.id}
              className="flex flex-wrap justify-between gap-3 py-3"
            >
              <span>{race.title}</span>
              <Button
                variant="outline"
                disabled={busy || Boolean(race.catalogueLocked)}
                onClick={() =>
                  change("race", {
                    ...race,
                    startsAt: watInput(race.startsAt),
                    endsAt: watInput(race.endsAt),
                  })
                }
              >
                Edit race
              </Button>
            </div>
          ))}
        </div>
      </section>
      <section id="candidates" className="portal-panel">
        <h2 className="text-xl font-semibold">Candidates</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {candidates.map((c) => (
            <div
              key={c.id}
              className="flex items-center justify-between gap-3 border-b pb-3"
            >
              <div>
                <p className="font-semibold">{c.fullName}</p>
                <p className="mt-1 text-xs text-slate-600">
                  {races.find((r) => r.id === c.electionRaceId)?.title}
                </p>
              </div>
              <Button variant="outline" disabled={busy || Boolean(races.find((r) => r.id === c.electionRaceId)?.catalogueLocked)} onClick={() => change("candidate", c)}>
                Edit
              </Button>
            </div>
          ))}
        </div>
      </section>
      <section id="parties" className="portal-panel">
        <h2 className="text-xl font-semibold">Political parties</h2>
        <div className="mt-4 flex flex-wrap gap-3">
          {parties.map((p) => (
            <Button
              key={p.id}
              variant="outline"
              onClick={() => change("party", p)}
            >
              {p.abbreviation} - {p.name}
            </Button>
          ))}
        </div>
      </section>
    </div>
  );
}
