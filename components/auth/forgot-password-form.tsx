"use client";

import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";

export function ForgotPasswordForm() {
  const [sent, setSent] = useState(false);
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } =
    useForm<{ email: string }>();

  const onSubmit = async ({ email }: { email: string }) => {
    try {
      const { error } = await authClient.requestPasswordReset({
        email: email.trim(),
        redirectTo: "/reset-password",
      });
      if (error) {
        setError("root", { message: error.status === 429
          ? "Too many requests. Please wait a minute and try again."
          : "We could not send a reset link. Please try again shortly." });
        return;
      }
      setSent(true);
    } catch {
      setError("root", { message: "Unable to connect. Please try again." });
    }
  };

  return (
    <div className="space-y-5">
      {sent ? (
        <p role="status" className="rounded border border-green-200 bg-green-50 p-4 text-sm text-green-800">
          If an account exists for that email, a password reset link has been sent.
          Check your inbox and spam folder. The link expires in 30 minutes.
        </p>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div className="grid gap-2">
            <Label htmlFor="email">Email Address</Label>
            <Input id="email" type="email" autoComplete="email" required
              aria-invalid={Boolean(errors.email)} aria-describedby="email-error"
              {...register("email", { required: "Email address is required." })} />
            {errors.email && <p id="email-error" className="text-xs text-red-600">{errors.email.message}</p>}
          </div>
          {errors.root && <p role="alert" className="text-sm text-red-600">{errors.root.message}</p>}
          <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? "Sending reset link..." : "Send reset link"}
          </Button>
        </form>
      )}
      <p className="text-center text-sm">
        <Link href="/login" className="font-semibold text-[#007649] hover:underline">Back to sign in</Link>
      </p>
    </div>
  );
}
