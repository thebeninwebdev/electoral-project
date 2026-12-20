import { NextResponse } from "next/server";
export async function POST() { return NextResponse.json({ message: "Public voter accounts have been replaced by temporary simulation sessions. Generate a voter card instead." }, { status: 410 }); }
