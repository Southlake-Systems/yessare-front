"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import GoogleSignIn from "@/app/components/auth/GoogleSignIn";

function LoginContent() {
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/account";

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center px-4 py-16">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <p className="text-xs font-black uppercase tracking-[0.2em] text-yellow-600">
          Yessare Account
        </p>
        <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-900">
          Sign in to continue
        </h1>
        <p className="mt-3 text-sm leading-6 text-slate-500">
          An account is required to place an order, track deliveries and
          manage returns. Continue with your Google account.
        </p>

        <div className="mt-8">
          <GoogleSignIn nextPath={nextPath} />
        </div>

        <p className="mt-8 text-center text-xs leading-5 text-slate-400">
          By continuing you agree to our{" "}
          <Link href="/privacy-policy" className="underline hover:text-slate-600">
            privacy policy
          </Link>
          .
        </p>
      </div>
    </div>
  );
}

export default function AccountLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[70vh] items-center justify-center text-sm text-slate-500">
          Loading…
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
