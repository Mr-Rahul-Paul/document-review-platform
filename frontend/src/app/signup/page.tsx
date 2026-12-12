import type { Metadata } from "next";
import { AuthForm } from "@/components/AuthForm";

export const metadata: Metadata = {
  title: "Sign up | Document Review",
  description: "Create an account on the Document Review platform.",
};

export default function SignupPage() {
  return (
    <main className="flex min-h-screen w-full flex-col items-center justify-center px-4 py-12 sm:px-6">
      <AuthForm mode="signup" />
    </main>
  );
}
