import { StatusBadge } from "@/components/StatusBadge";
import { formatTime } from "@/lib/date";
import type { SubmitResult } from "@/lib/submissions";

export function SubmissionReceipt({
  result,
  onDismiss,
}: {
  result: SubmitResult;
  onDismiss: () => void;
}) {
  const { record, isPreview } = result;

  return (
    <section
      role="status"
      aria-live="polite"
      className="receipt-enter rounded-2xl border border-[#EAEAE6] bg-white p-6 shadow-[0_1px_2px_rgba(0,0,0,0.03),0_8px_24px_-12px_rgba(0,0,0,0.04)]"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-[15px] font-semibold text-[#111214]">
              Document submitted
            </h2>
            <StatusBadge status={record.status} />
            {isPreview && (
              <span className="rounded-md bg-[#F4F3EF] px-2 py-0.5 text-[11.5px] text-[#6B6E75]">
                Preview mode
              </span>
            )}
          </div>
          <p className="text-[13.5px] text-[#6B6E75]">{record.title}</p>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          className="rounded-md px-2 py-1 text-xs font-medium text-[#6B6E75] transition-colors hover:bg-[#F4F3EF] hover:text-[#111214] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111214]"
        >
          Dismiss
        </button>
      </div>

      <dl className="mt-4 grid grid-cols-1 gap-x-6 gap-y-2.5 border-t border-[#EEEEEC] pt-4 text-[13px] sm:grid-cols-3">
        <div>
          <dt className="text-xs text-[#7A7D85]">Category</dt>
          <dd className="mt-0.5 font-medium text-[#111214]">
            {record.category}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-[#7A7D85]">Reference number</dt>
          <dd className="mt-0.5 font-medium text-[#111214]">
            {record.reference_number ?? "Not provided"}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-[#7A7D85]">Recorded at</dt>
          <dd className="mt-0.5 font-medium text-[#111214]">
            {formatTime(record.created_at)}
          </dd>
        </div>
        {record.notes && (
          <div className="pt-1 sm:col-span-3">
            <dt className="text-xs text-[#7A7D85]">Additional notes</dt>
            <dd className="mt-0.5 text-[#111214]">{record.notes}</dd>
          </div>
        )}
      </dl>
    </section>
  );
}
