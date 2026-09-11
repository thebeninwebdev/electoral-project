import { NextResponse } from "next/server";
export async function POST() {
  return NextResponse.json({ message: "This legacy election-level voting endpoint is retired. Submit votes to a specific eligible race." }, { status: 410 });
}
