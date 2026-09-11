"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Item = { id: string; title?: string; name?: string; abbreviation?: string; office?: string; status?: string; eventId?: string };
type Props = { events: Item[]; races: Item[]; parties: Item[]; candidates: Item[] };
const nowLocal = (offsetHours = 0) => { const date = new Date(Date.now() + offsetHours * 3_600_000); return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16); };
const fieldClass = "grid gap-1.5";
const selectClass = "h-11 rounded-lg border border-slate-300 bg-white px-3 text-sm";

export function ElectionManager({ events, races, parties, candidates }: Props) {
  const router = useRouter();
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(url: string, body: Record<string, unknown>, method = "POST") {
    setBusy(true); setNotice("");
    const response = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const result = await response.json().catch(() => null);
    setBusy(false);
    if (!response.ok) return setNotice(result?.message ?? "The request failed.");
    setNotice("Saved successfully."); router.refresh();
  }
  const values = (form: HTMLFormElement) => Object.fromEntries(new FormData(form).entries());
  return <div className="space-y-8">
    {notice ? <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm">{notice}</div> : null}
    <div className="grid gap-6 xl:grid-cols-2">
      <Card><CardHeader><CardTitle>Create election event</CardTitle></CardHeader><CardContent><form className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); const v=values(e.currentTarget); submit("/api/admin/elections", { ...v, electionDate:v.startTime, isPublished:v.status!=="draft" }); }}>
        <div className={fieldClass}><Label>Title</Label><Input name="title" required /></div><div className={fieldClass}><Label>Slug</Label><Input name="slug" pattern="[a-z0-9-]+" required /></div>
        <div className={fieldClass}><Label>Category</Label><select name="category" className={selectClass}><option value="federal">Federal</option><option value="state">State</option><option value="local">Local</option></select></div>
        <div className={fieldClass}><Label>Status</Label><select name="status" className={selectClass}><option>draft</option><option>scheduled</option><option>ongoing</option><option>completed</option><option>cancelled</option></select></div>
        <div className={fieldClass}><Label>Starts</Label><Input name="startTime" type="datetime-local" defaultValue={nowLocal()} required /></div><div className={fieldClass}><Label>Ends</Label><Input name="endTime" type="datetime-local" defaultValue={nowLocal(8)} required /></div>
        <div className={fieldClass}><Label>Authority</Label><Input name="electoralAuthority" defaultValue="INEC" required /></div><div className={fieldClass}><Label>Geographic scope</Label><Input name="geographicScope" defaultValue="Nigeria" required /></div>
        <div className={fieldClass}><Label>State (if applicable)</Label><Input name="state" /></div><div className={fieldClass}><Label>LGA / Area Council</Label><Input name="localGovernmentArea" /></div>
        <div className="sm:col-span-2"><Label>Description</Label><Input name="description" /></div><input type="hidden" name="timezone" value="Africa/Lagos" /><Button disabled={busy} className="sm:col-span-2">Create event</Button>
      </form></CardContent></Card>
      <Card><CardHeader><CardTitle>Create political party</CardTitle></CardHeader><CardContent><form className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); const v=values(e.currentTarget); submit("/api/admin/parties", { ...v, isActive:true }); }}>
        <div className={fieldClass}><Label>Name</Label><Input name="name" required /></div><div className={fieldClass}><Label>Abbreviation</Label><Input name="abbreviation" required /></div><div className={fieldClass}><Label>Brand color</Label><Input name="color" type="color" defaultValue="#008753" required /></div><div className={fieldClass}><Label>Logo URL</Label><Input name="logo" /></div><Button disabled={busy} className="sm:col-span-2">Save party</Button>
      </form></CardContent></Card>
      <Card><CardHeader><CardTitle>Create electoral race</CardTitle></CardHeader><CardContent><form className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); const v=values(e.currentTarget); submit("/api/admin/races", { ...v, displayOrder:Number(v.displayOrder), isDemo:false }); }}>
        <div className={fieldClass}><Label>Election event</Label><select name="electionEventId" className={selectClass} required>{events.map(x=><option key={x.id} value={x.id}>{x.title}</option>)}</select></div>
        <div className={fieldClass}><Label>Office</Label><select name="office" className={selectClass}>{["PRESIDENT","SENATOR","HOUSE_OF_REPRESENTATIVES","GOVERNOR","STATE_HOUSE_OF_ASSEMBLY","LOCAL_GOVERNMENT_CHAIRMAN","AREA_COUNCIL_CHAIRMAN","WARD_COUNCILLOR"].map(x=><option key={x}>{x}</option>)}</select></div>
        <div className={fieldClass}><Label>Title</Label><Input name="title" required /></div><div className={fieldClass}><Label>Geographic level</Label><select name="geographicLevel" className={selectClass}>{["national","state","senatorial_district","federal_constituency","state_constituency","local_government_area","area_council","ward"].map(x=><option key={x}>{x}</option>)}</select></div>
        {["state","senatorialDistrict","federalConstituency","stateConstituency","localGovernmentArea","areaCouncil","ward"].map(x=><div className={fieldClass} key={x}><Label>{x}</Label><Input name={x} /></div>)}
        <div className={fieldClass}><Label>Starts</Label><Input name="startsAt" type="datetime-local" defaultValue={nowLocal()} required /></div><div className={fieldClass}><Label>Ends</Label><Input name="endsAt" type="datetime-local" defaultValue={nowLocal(8)} required /></div>
        <input type="hidden" name="status" value="scheduled" /><input type="hidden" name="description" value="" /><Input name="displayOrder" type="number" defaultValue="1" min="0" /><Button disabled={busy}>Create race</Button>
      </form></CardContent></Card>
      <Card><CardHeader><CardTitle>Add candidate</CardTitle></CardHeader><CardContent><form className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); const v=values(e.currentTarget); submit("/api/admin/candidates", { ...v, ballotPosition:Number(v.ballotPosition), isActive:true, runningMate:v.runningMateName?{fullName:v.runningMateName,title:v.runningMateTitle}:undefined }); }}>
        <div className={fieldClass}><Label>Race</Label><select name="electionRaceId" className={selectClass} required>{races.map(x=><option key={x.id} value={x.id}>{x.title}</option>)}</select></div><div className={fieldClass}><Label>Party</Label><select name="partyId" className={selectClass} required>{parties.map(x=><option key={x.id} value={x.id}>{x.name} ({x.abbreviation})</option>)}</select></div>
        <div className={fieldClass}><Label>Full name</Label><Input name="fullName" required /></div><div className={fieldClass}><Label>Ballot position</Label><Input name="ballotPosition" type="number" min="1" required /></div>
        <div className={fieldClass}><Label>Running mate name</Label><Input name="runningMateName" /></div><div className={fieldClass}><Label>Running mate title</Label><Input name="runningMateTitle" /></div>
        <input type="hidden" name="photograph" value="" /><input type="hidden" name="biography" value="" /><input type="hidden" name="manifesto" value="" /><Button disabled={busy} className="sm:col-span-2">Add candidate</Button>
      </form></CardContent></Card>
    </div>
    <Card><CardHeader><CardTitle>Election events</CardTitle></CardHeader><CardContent><div className="divide-y divide-slate-100">{events.map(event=><div key={event.id} className="flex flex-wrap items-center justify-between gap-3 py-4"><div><p className="font-semibold">{event.title}</p><p className="text-xs text-slate-500">{event.status}</p></div><div className="flex flex-wrap gap-2">{["scheduled","ongoing","completed","cancelled"].map(status=><Button key={status} variant="outline" disabled={busy} onClick={()=>submit(`/api/admin/elections/${event.id}/status`,{status},"PATCH")}>{status}</Button>)}</div></div>)}</div><p className="mt-4 text-xs text-slate-500">{races.length} races, {candidates.length} candidates, {parties.length} parties.</p></CardContent></Card>
  </div>;
}
