import Link from "next/link";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-dot-grid">
      <header className="border-b border-[#EAEAE6] bg-white">
        <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-center px-6">
          <span className="text-[14px] font-semibold tracking-[-0.01em] text-[#111214]">
            Document Review
          </span>
        </div>
      </header>

      <main className="relative flex flex-1 flex-col items-center justify-center overflow-hidden px-4 py-16 sm:px-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-20 left-8 hidden h-20 w-20 -rotate-12 items-center justify-center rounded-2xl border border-[#EAEAE6] bg-white shadow-[0_8px_24px_-8px_rgba(0,0,0,0.08)] lg:flex xl:left-24"
        >
          <svg
            className="h-8 w-8 text-[#111214]"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M14.5 2H7a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V6.5L14.5 2Z" />
            <path d="M14 2v5h5" />
            <path d="M9 13h6" />
            <path d="M9 17h4" />
          </svg>
        </div>

        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-8 bottom-20 hidden h-20 w-20 rotate-12 items-center justify-center rounded-2xl border border-[#EAEAE6] bg-white shadow-[0_8px_24px_-8px_rgba(0,0,0,0.08)] lg:flex xl:right-24"
        >
          <svg
            className="h-8 w-8 text-[#111214]"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M9 12.75 11.25 15 15 9.75" />
            <path d="M12 3a9 9 0 1 0 9 9 9 9 0 0 0-9-9Z" />
          </svg>
        </div>

        <div className="relative z-10 mx-auto flex max-w-3xl flex-col items-center text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#E2E2DE] bg-white px-3.5 py-1.5 text-[12.5px] font-medium text-[#111214] shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full bg-[#111214]"
            />
            Document review platform
          </div>

          <h1 className="mt-6 text-4xl font-bold tracking-[-0.03em] leading-[1.08] text-[#111214] sm:text-5xl md:text-[54px]">
            Document upload form.
            <br />
            Automated review status.
          </h1>

          <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-[#6B6E75] sm:text-base">
            Submit financial, administrative, or technical documents in seconds.
            Track your review status cleanly from one place.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/signup"
              className="inline-flex h-11 items-center justify-center rounded-[10px] border border-[#E2E2DE] bg-white px-5 text-[14px] font-medium text-[#111214] shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-all duration-150 ease-out hover:border-[#C9C9C3] hover:bg-[#FAFAF9] active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111214]"
            >
              Sign up
            </Link>
            <Link
              href="/signin"
              className="inline-flex h-11 items-center justify-center rounded-[10px] border border-[#E2E2DE] bg-white px-5 text-[14px] font-medium text-[#111214] shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-all duration-150 ease-out hover:border-[#C9C9C3] hover:bg-[#FAFAF9] active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111214]"
            >
              Sign in
            </Link>
            <Link
              href="/form"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-[10px] bg-[#111214] px-5 text-[14px] font-medium text-white shadow-[0_1px_2px_rgba(0,0,0,0.12),inset_0_1px_0_rgba(255,255,255,0.12)] transition-all duration-150 ease-out hover:bg-[#232529] active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111214]"
            >
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="17 8 12 3 7 8" />
                <line x1="12" x2="12" y1="3" y2="15" />
              </svg>
              Upload
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
