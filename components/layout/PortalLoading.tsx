export function PortalLoading({ label }: { label: string }) {
  return (
    <main
      aria-busy="true"
      className="flex min-h-screen items-center justify-center bg-slate-50 px-6"
    >
      <p className="font-heading text-sm font-semibold text-slate-500">
        {label}
      </p>
    </main>
  );
}
