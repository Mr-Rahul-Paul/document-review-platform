import type { DocumentCategory } from "@/lib/submissions";

export function CategoryIcon({
  category,
  selected,
}: {
  category: DocumentCategory;
  selected: boolean;
}) {
  const strokeClass = selected ? "text-[#111214]" : "text-[#7A7D85]";

  switch (category) {
    case "Financial":
      return (
        <svg
          className={`h-4 w-4 shrink-0 transition-colors duration-150 ${strokeClass}`}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.65"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M3 10h18" />
          <path d="M5 10v8" />
          <path d="M19 10v8" />
          <path d="M9.5 10v8" />
          <path d="M14.5 10v8" />
          <path d="M2 20h20" />
          <path d="m12 3 9 5H3l9-5Z" />
        </svg>
      );
    case "Administrative":
      return (
        <svg
          className={`h-4 w-4 shrink-0 transition-colors duration-150 ${strokeClass}`}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.65"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M14.5 2H7a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V6.5L14.5 2Z" />
          <path d="M14 2v5h5" />
          <path d="M9 13h6" />
          <path d="M9 17h4" />
        </svg>
      );
    case "Technical":
      return (
        <svg
          className={`h-4 w-4 shrink-0 transition-colors duration-150 ${strokeClass}`}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.65"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="m8 9-4 3 4 3" />
          <path d="m16 9 4 3-4 3" />
          <path d="m13.5 7-3 10" />
        </svg>
      );
  }
}
