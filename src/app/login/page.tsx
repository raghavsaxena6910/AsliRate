import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/login-form";
import { SiteFooter, SiteHeader } from "@/components/site/site-chrome";

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <div className="mx-auto grid max-w-5xl gap-12 px-4 py-12 sm:px-6 lg:grid-cols-[1fr_0.9fr] lg:py-16">
          <div className="max-w-lg">
            <h1 className="t-h1">Log in</h1>
            <p className="mt-2 mb-8 text-lg text-ink-2">Go back to your saved comparisons.</p>
            <Suspense fallback={<div className="h-72" aria-hidden />}>
              <LoginForm />
            </Suspense>
          </div>
          <aside className="self-start rounded-xl bg-paper-2 p-7">
            <h2 className="t-h3">Only need a quick answer?</h2>
            <p className="mt-2 leading-relaxed text-ink-2">
              You can type in two to four quotes and see them ranked without logging in. Nothing you type there is saved.
            </p>
            <Link
              href="/tools/quote-comparison"
              className="mt-4 inline-block font-semibold text-brand underline underline-offset-4 hover:text-brand-deep"
            >
              Compare quotes without an account
            </Link>
          </aside>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
