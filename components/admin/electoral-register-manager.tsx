"use client";

import { useRouter } from "next/navigation";
import { LoaderCircle, Pencil, Search, Trash2, UserPlus } from "lucide-react";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { VoterInput, VoterRecord } from "@/lib/voters/schema";

const emptyVoter: VoterInput = {
  voterId: "",
  firstName: "",
  middleName: "",
  surname: "",
  dateOfBirth: "",
  email: "",
  phoneNumber: "",
  state: "",
  lga: "",
  pollingUnit: "",
  ward: "",
  senatorialDistrict: "",
  federalConstituency: "",
  stateConstituency: "",
  isEligible: true,
  status: "active",
};

export function ElectoralRegisterManager({
  voters,
}: {
  voters: VoterRecord[];
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState<{
    kind: "success" | "error";
    text: string;
  }>();
  const [deletingId, setDeletingId] = useState<string>();
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<VoterInput>({ defaultValues: emptyVoter });

  const filteredVoters = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return voters;
    return voters.filter((voter) =>
      [voter.voterId, voter.firstName, voter.surname, voter.email].some(
        (value) => value.toLowerCase().includes(normalized),
      ),
    );
  }, [query, voters]);

  const onSubmit = async (values: VoterInput) => {
    setNotice(undefined);
    const response = await fetch("/api/voters", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    const result = await response.json();
    if (!response.ok) {
      if (result.errors)
        Object.entries(result.errors as Record<string, string[]>).forEach(
          ([field, messages]) =>
            setError(field as keyof VoterInput, { message: messages[0] }),
        );
      setNotice({
        kind: "error",
        text: result.message ?? "The voter record could not be saved.",
      });
      return;
    }
    setNotice({
      kind: "success",
      text: "The electoral register has been updated.",
    });
    reset(emptyVoter);
    router.refresh();
  };

  const editVoter = (voter: VoterRecord) => {
    reset({
      voterId: voter.voterId,
      firstName: voter.firstName,
      middleName: voter.middleName,
      surname: voter.surname,
      dateOfBirth: voter.dateOfBirth,
      email: voter.email,
      phoneNumber: voter.phoneNumber,
      state: voter.state,
      lga: voter.lga,
      areaCouncil: voter.areaCouncil,
      pollingUnit: voter.pollingUnit,
      ward: voter.ward,
      senatorialDistrict: voter.senatorialDistrict,
      federalConstituency: voter.federalConstituency,
      stateConstituency: voter.stateConstituency,
      isEligible: voter.isEligible,
      status: voter.status,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const removeVoter = async (voter: VoterRecord) => {
    if (!window.confirm(`Remove ${voter.voterId} from the electoral register?`))
      return;
    setDeletingId(voter.id);
    const response = await fetch(
      `/api/voters?id=${encodeURIComponent(voter.id)}`,
      { method: "DELETE" },
    );
    const result = await response.json();
    setDeletingId(undefined);
    setNotice(
      response.ok
        ? { kind: "success", text: "Voter record removed." }
        : {
            kind: "error",
            text: result.message ?? "The record could not be removed.",
          },
    );
    if (response.ok) router.refresh();
  };

  const field = (name: keyof VoterInput, label: string, type = "text") => (
    <div className="grid gap-2">
      <Label htmlFor={name}>{label}</Label>
      <Input
        id={name}
        type={type}
        aria-invalid={Boolean(errors[name])}
        {...register(name, {
          required: [
            "voterId",
            "firstName",
            "surname",
            "dateOfBirth",
            "email",
            "state",
            "lga",
            "pollingUnit",
          ].includes(name)
            ? `${label} is required.`
            : false,
        })}
      />
      {errors[name] ? (
        <p className="text-xs text-red-600">{errors[name]?.message}</p>
      ) : null}
    </div>
  );

  return (
    <div className="space-y-8">
      <Card>
        <CardHeader className="border-b border-slate-100 pb-5">
          <CardTitle className="flex items-center gap-2 text-xl">
            <UserPlus className="size-5 text-[#008753]" />
            Add or update a voter
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-6">
          <form
            onSubmit={handleSubmit(onSubmit)}
            className="space-y-6"
            noValidate
          >
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {field("voterId", "Voter ID Number")}
              {field("firstName", "First Name")}
              {field("middleName", "Middle Name")}
              {field("surname", "Surname")}
              {field("dateOfBirth", "Date of Birth", "date")}
              {field("email", "Email Address", "email")}
              {field("phoneNumber", "Phone Number", "tel")}
              {field("state", "State")}
              {field("lga", "Local Government Area")}
              {field("areaCouncil", "FCT Area Council (if applicable)")}
              {field("ward", "Ward")}
              {field("senatorialDistrict", "Senatorial District")}
              {field("federalConstituency", "Federal Constituency")}
              {field("stateConstituency", "State Constituency")}
              <div className="sm:col-span-2 lg:col-span-2">
                {field("pollingUnit", "Polling Unit")}
              </div>
              <div className="grid gap-2">
                <Label htmlFor="status">Record Status</Label>
                <select
                  id="status"
                  className="h-11 rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:border-[#008753] focus:ring-3 focus:ring-[#008753]/15"
                  {...register("status")}
                >
                  <option value="active">Active</option>
                  <option value="suspended">Suspended</option>
                </select>
              </div>
              <label className="flex items-center gap-2 self-end pb-3 text-sm font-medium">
                <input
                  type="checkbox"
                  className="size-4 accent-[#008753]"
                  {...register("isEligible")}
                />
                Eligible to vote
              </label>
            </div>
            {notice ? (
              <div
                role="status"
                className={
                  notice.kind === "success"
                    ? "rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800"
                    : "rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                }
              >
                {notice.text}
              </div>
            ) : null}
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <LoaderCircle className="size-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  "Save voter record"
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  reset(emptyVoter);
                  setNotice(undefined);
                }}
              >
                Clear form
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-xl">Registered voters</CardTitle>
            <p className="mt-1 text-sm text-slate-500">
              {voters.length} voter records
            </p>
          </div>
          <div className="relative w-full sm:max-w-xs">
            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="pl-9"
              placeholder="Search voter records"
              aria-label="Search voter records"
            />
          </div>
        </CardHeader>
        <CardContent className="overflow-x-auto px-0 pb-0">
          <ul className="divide-y md:hidden">
            {filteredVoters.map((voter) => (
              <li key={voter.id} className="space-y-3 p-5">
                <h3 className="font-semibold">
                  {voter.firstName} {voter.surname}
                </h3>
                <p className="break-all text-sm text-slate-600">
                  {voter.voterId}
                </p>
                <p className="text-sm">
                  {voter.lga}, {voter.state}
                </p>
                <p className="text-sm">
                  {voter.status} /{" "}
                  {voter.authUserId ? "Activated" : "Not activated"}
                </p>
                <div className="flex gap-3">
                  <Button variant="outline" onClick={() => editVoter(voter)}>
                    Edit record
                  </Button>
                  <Button
                    variant="outline"
                    disabled={
                      Boolean(voter.authUserId) || deletingId === voter.id
                    }
                    onClick={() => removeVoter(voter)}
                  >
                    Remove
                  </Button>
                </div>
              </li>
            ))}
          </ul>
          <table className="hidden w-full min-w-200 text-left text-sm md:table">
            <thead className="bg-slate-50 text-xs tracking-wide text-slate-500 uppercase">
              <tr>
                <th className="px-6 py-3">Voter</th>
                <th className="px-4 py-3">Voter ID</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Account</th>
                <th className="px-6 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredVoters.map((voter) => (
                <tr key={voter.id} className="hover:bg-slate-50/70">
                  <td className="px-6 py-4">
                    <p className="font-medium text-slate-900">
                      {voter.firstName} {voter.surname}
                    </p>
                    <p className="text-xs text-slate-500">{voter.email}</p>
                  </td>
                  <td className="px-4 py-4 font-mono text-xs">
                    {voter.voterId}
                  </td>
                  <td className="px-4 py-4 text-slate-600">
                    {voter.lga}, {voter.state}
                  </td>
                  <td className="px-4 py-4">
                    <span
                      className={
                        voter.status === "active"
                          ? "rounded-full bg-emerald-100 px-2 py-1 text-xs font-medium text-emerald-800"
                          : "rounded-full bg-amber-100 px-2 py-1 text-xs font-medium text-amber-800"
                      }
                    >
                      {voter.status}
                    </span>
                  </td>
                  <td className="px-4 py-4 text-xs text-slate-600">
                    {voter.authUserId ? "Activated" : "Not activated"}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex justify-end gap-1">
                      <button
                        onClick={() => editVoter(voter)}
                        className="rounded-md p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                        aria-label={`Edit ${voter.voterId}`}
                      >
                        <Pencil className="size-4" />
                      </button>
                      <button
                        onClick={() => removeVoter(voter)}
                        disabled={
                          Boolean(voter.authUserId) || deletingId === voter.id
                        }
                        className="rounded-md p-2 text-slate-500 hover:bg-red-50 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-30"
                        aria-label={`Delete ${voter.voterId}`}
                      >
                        {deletingId === voter.id ? (
                          <LoaderCircle className="size-4 animate-spin" />
                        ) : (
                          <Trash2 className="size-4" />
                        )}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {!filteredVoters.length ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-6 py-12 text-center text-slate-500"
                  >
                    No voter records match your search.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
