"use client";
import { Button } from "@/components/ui/button";
export default function ErrorState({ reset }: { error: Error; reset: () => void }) { return <main className="grid min-h-screen place-items-center bg-slate-50 p-6"><div className="max-w-md text-center"><h1 className="text-2xl font-bold">Elections could not be loaded</h1><p className="mt-2 text-sm text-slate-600">Please try again. Your voting information has not been changed.</p><Button className="mt-5" onClick={reset}>Try again</Button></div></main>; }
