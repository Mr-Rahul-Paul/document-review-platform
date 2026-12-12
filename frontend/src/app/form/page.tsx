import type { Metadata } from "next";
import { DocumentSubmissionForm } from "@/components/DocumentSubmissionForm";

export const metadata: Metadata = {
  title: "Document submission | Document Review",
  description: "Submit document metadata for automated review routing.",
};

export default function FormPage() {
  return (
    <main className="flex min-h-screen w-full flex-col items-center justify-center px-4 py-12 sm:px-6">
      <DocumentSubmissionForm />
    </main>
  );
}
