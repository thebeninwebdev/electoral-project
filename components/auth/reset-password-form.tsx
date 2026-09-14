"use client";

import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import { authClient } from "@/lib/auth-client";

type Values = { password: string; confirmPassword: string };

export function ResetPasswordForm({ token, invalid }: { token?: string; invalid: boolean }) {
  const [complete, setComplete] = useState(false);
  const [invalidToken, setInvalidToken] = useState(invalid || !token);
  const { register, handleSubmit, getValues, setError, formState: { errors, isSubmitting } } = useForm<Values>();

  const onSubmit = async ({ password }: Values) => {
    if (!token) return;
    try {
      const { error } = await authClient.resetPassword({ token, newPassword: password });
      if (error) {
        if (error.code === "INVALID_TOKEN") setInvalidToken(true);
        else setError("root", { message: error.status === 429
          ? "Too many requests. Please wait a minute and try again."
          : "Your password could not be reset. Please try again." });
        return;
      }
      window.history.replaceState(null, "", "/reset-password");
      setComplete(true);
    } catch {
      setError("root", { message: "Unable to connect. Please try again." });
    }
  };

  if (complete) return (
    <div className="space-y-5">
      <p role="status" className="text-sm text-green-800">Your password has been reset. Sign in with your new password.</p>
      <Link href="/login" className="font-semibold text-[#007649] hover:underline">Back to sign in</Link>
    </div>
  );

  if (invalidToken) return (
    <div className="space-y-5">
      <p role="alert" className="text-sm text-red-600">This reset link is missing, invalid, or expired. Request a new link to continue.</p>
      <Link href="/forgot-password" className="font-semibold text-[#007649] hover:underline">Request a new reset link</Link>
    </div>
  );

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      <div className="grid gap-2">
        <Label htmlFor="password">New Password</Label>
        <PasswordInput id="password" autoComplete="new-password" required minLength={8} maxLength={128}
          aria-invalid={Boolean(errors.password)} aria-describedby="password-help password-error"
          {...register("password", {
            required: "Password is required.",
            minLength: { value: 8, message: "Use at least 8 characters." },
            maxLength: { value: 128, message: "Use no more than 128 characters." },
          })} />
        <p id="password-help" className="text-xs text-slate-500">Use between 8 and 128 characters.</p>
        {errors.password && <p id="password-error" className="text-xs text-red-600">{errors.password.message}</p>}
      </div>
      <div className="grid gap-2">
        <Label htmlFor="confirmPassword">Confirm New Password</Label>
        <PasswordInput id="confirmPassword" autoComplete="new-password" required
          aria-invalid={Boolean(errors.confirmPassword)} aria-describedby="confirm-password-error"
          {...register("confirmPassword", {
            required: "Confirm your password.",
            validate: value => value === getValues("password") || "Passwords do not match.",
          })} />
        {errors.confirmPassword && <p id="confirm-password-error" className="text-xs text-red-600">{errors.confirmPassword.message}</p>}
      </div>
      {errors.root && <p role="alert" className="text-sm text-red-600">{errors.root.message}</p>}
      <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? "Resetting password..." : "Reset password"}
      </Button>
      <p className="text-center text-sm">
        <Link href="/forgot-password" className="font-semibold text-[#007649] hover:underline">Request a new reset link</Link>
      </p>
    </form>
  );
}
