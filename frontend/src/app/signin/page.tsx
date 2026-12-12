import type { Metadata } from "next";
import { AuthForm } from "@/components/AuthForm";

export const metadata: Metadata = {
  title: "Sign in | Document Review",
  description: "Sign in to submit and track your documents.",
};

export default function SigninPage() {
  return (
    <main className="flex min-h-screen w-full flex-col items-center justify-center px-4 py-12 sm:px-6">
      <AuthForm mode="signin" />
    </main>
  );
}
