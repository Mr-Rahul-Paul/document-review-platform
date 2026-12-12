import type { Metadata } from "next";
import { ProfileSubmissions } from "@/components/ProfileSubmissions";

export const metadata: Metadata = {
  title: "My submissions | Document Review",
  description: "View your previous document submissions and review status.",
};

export default function ProfilePage() {
  return (
    <main className="flex min-h-screen w-full flex-col items-center justify-center px-4 py-12 sm:px-6">
      <ProfileSubmissions />
    </main>
  );
}
