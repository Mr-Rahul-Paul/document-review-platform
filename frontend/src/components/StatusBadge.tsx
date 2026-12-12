import type { ReviewStatus } from "@/lib/submissions";

const STATUS_STYLES: Record<
  ReviewStatus,
  { container: string; dot: string }
> = {
  Approved: {
    container: "bg-[#F0FDF4] text-[#166534] border-[#BBF7D0]",
    dot: "bg-[#16A34A]",
  },
  "Pending Review": {
    container: "bg-[#EFF6FF] text-[#1E40AF] border-[#BFDBFE]",
    dot: "bg-[#2563EB]",
  },
  "Manual Review": {
    container: "bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]",
    dot: "bg-[#D97706]",
  },
  Incomplete: {
    container: "bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]",
    dot: "bg-[#DC2626]",
  },
};

export function StatusBadge({ status }: { status: ReviewStatus }) {
  const style = STATUS_STYLES[status];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${style.container}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${style.dot}`}
        aria-hidden="true"
      />
      {status}
    </span>
  );
}
