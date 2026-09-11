import { NextResponse } from "next/server";
import { listElectionEvents } from "@/lib/elections/service";
export async function GET(){ return NextResponse.json({ events: await listElectionEvents("completed") }); }
