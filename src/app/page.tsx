import Link from "next/link";

export default function Home() {
  return (
    <div className="flex flex-1 items-center justify-center bg-zinc-50 px-6 py-16">
      <main className="w-full max-w-3xl rounded-2xl border bg-white p-10 shadow-sm">
        <h1 className="text-3xl font-semibold tracking-tight">
          Secure URL shortener
        </h1>
        <p className="mt-3 text-zinc-600">
          Redirects live at <span className="font-mono">/:code</span>. Manage
          links in the admin UI.
        </p>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link
            className="inline-flex items-center justify-center rounded-lg bg-black px-4 py-2 text-sm font-medium text-white"
            href="/admin"
          >
            Open admin
          </Link>
        </div>
      </main>
    </div>
  );
}
