"use client";

import { SignInButton, useClerk } from "@clerk/nextjs";
import { ArrowRight, LogOut } from "lucide-react";

export function SignOutButton({
  className = "quiet",
  label = "Sign out",
}: {
  className?: string;
  label?: string;
}) {
  const { signOut } = useClerk();
  return (
    <button
      type="button"
      className={className}
      onClick={() => signOut({ redirectUrl: "/" })}
    >
      <LogOut />
      {label}
    </button>
  );
}

export function ClerkSignInButton({
  className = "btn",
  label = "Sign in",
}: {
  className?: string;
  label?: string;
}) {
  return (
    <SignInButton mode="modal" forceRedirectUrl="/app">
      <button type="button" className={className}>
        {label}
        <ArrowRight />
      </button>
    </SignInButton>
  );
}
