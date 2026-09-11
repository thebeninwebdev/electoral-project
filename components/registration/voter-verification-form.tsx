"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type VerificationFormValues = {
  voterId: string;
  fullName: string;
  password: string;
  confirmPassword: string;
};

type FormFieldProps = {
  id: keyof VerificationFormValues;
  label: string;
  error?: string;
  helperText?: string;
  children: React.ReactNode;
};

function FormField({ id, label, error, helperText, children }: FormFieldProps) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {helperText ? <p id={`${id}-description`} className="text-xs leading-5 text-slate-500">{helperText}</p> : null}
      <p id={`${id}-error`} aria-live="polite" className={error ? "text-xs text-red-600" : "sr-only"}>
        {error ?? `No ${label.toLowerCase()} error.`}
      </p>
    </div>
  );
}

export function VoterVerificationForm() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const {
    register,
    handleSubmit,
    watch,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<VerificationFormValues>();

  const password = watch("password");

  const onSubmit = async (values: VerificationFormValues) => {
    const response = await fetch("/api/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });

    if (!response.ok) {
      const result = await response.json().catch(() => null);
      setError("root.server", {
        message: result?.message ?? "Account activation failed. Please try again.",
      });
      return;
    }

    router.push("/dashboard");
    router.refresh();
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
      <FormField id="voterId" label="Voter Identification Number" error={errors.voterId?.message}>
        <Input id="voterId" type="text" autoComplete="off" placeholder="Enter your Voter ID Number" aria-invalid={Boolean(errors.voterId)} aria-describedby="voterId-error" {...register("voterId", { required: "Voter ID Number is required." })} />
      </FormField>

      <FormField id="fullName" label="Full Name" error={errors.fullName?.message} helperText="Include your first name, middle name (if registered), and surname. Name order and capitalization do not matter.">
        <Input id="fullName" type="text" autoComplete="name" placeholder="Enter your full name" aria-invalid={Boolean(errors.fullName)} aria-describedby="fullName-description fullName-error" {...register("fullName", { required: "Full name is required." })} />
      </FormField>

      <FormField id="password" label="Password" error={errors.password?.message} helperText="Use at least 8 characters.">
        <div className="relative">
          <Input id="password" type={showPassword ? "text" : "password"} autoComplete="new-password" className="pr-11" aria-invalid={Boolean(errors.password)} aria-describedby="password-description password-error" {...register("password", { required: "Password is required.", minLength: { value: 8, message: "Password must be at least 8 characters." } })} />
          <button type="button" onClick={() => setShowPassword((value) => !value)} className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-lg text-slate-500 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#008753]" aria-label={showPassword ? "Hide password" : "Show password"}>
            {showPassword ? <EyeOff className="size-4.5" aria-hidden="true" /> : <Eye className="size-4.5" aria-hidden="true" />}
          </button>
        </div>
      </FormField>

      <FormField id="confirmPassword" label="Verify Password" error={errors.confirmPassword?.message}>
        <Input id="confirmPassword" type={showPassword ? "text" : "password"} autoComplete="new-password" aria-invalid={Boolean(errors.confirmPassword)} aria-describedby="confirmPassword-error" {...register("confirmPassword", { required: "Confirm your password.", validate: (value) => value === password || "Passwords do not match." })} />
      </FormField>

      {errors.root?.server ? (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">{errors.root.server.message}</div>
      ) : null}

      <div className="space-y-4 pt-2">
        <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? <><LoaderCircle className="size-5 animate-spin" aria-hidden="true" />Verifying and creating account...</> : "Verify Information & Create Account"}
        </Button>
        <p className="text-center text-sm text-slate-600">
          Already have an account?{" "}<Link href="/login" className="font-semibold text-[#007649] underline-offset-4 hover:underline focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#008753]/30">Sign in</Link>
        </p>
      </div>
    </form>
  );
}
