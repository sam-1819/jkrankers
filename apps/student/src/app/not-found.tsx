import Link from "next/link";

export default function NotFound() {
  return (
    <main className="min-h-screen flex items-center justify-center px-6 text-center">
      <div className="max-w-md space-y-4">
        <p className="text-sm font-semibold text-[#873BFA]">404</p>
        <h1 className="text-3xl font-bold">Page not found</h1>
        <p className="text-zinc-600 dark:text-white/70">
          The page you are looking for does not exist.
        </p>
        <Link
          href="/"
          className="inline-flex items-center justify-center rounded-xl bg-[#873BFA] px-5 py-3 text-sm font-semibold text-white"
        >
          Back to home
        </Link>
      </div>
    </main>
  );
}
