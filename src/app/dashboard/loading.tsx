import { Skeleton } from "@/components/ui/skeleton";

export default function DashboardLoading() {
  return (
    <div className="flex min-h-screen bg-muted/30">
      <aside className="hidden w-64 shrink-0 flex-col border-r bg-background p-4 md:flex">
        <Skeleton className="mb-6 h-8 w-36" />
        <Skeleton className="mb-6 h-16 w-full rounded-lg" />
        <div className="space-y-2">
          <Skeleton className="h-9 w-full rounded-lg" />
          <Skeleton className="h-24 w-full rounded-lg" />
        </div>
      </aside>

      <div className="flex flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b bg-background px-6">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-9 w-36 rounded-lg" />
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 space-y-6 p-6 lg:p-8">
          <Skeleton className="h-36 w-full rounded-xl" />
          <div className="grid gap-6 md:grid-cols-2">
            <Skeleton className="h-56 w-full rounded-xl" />
            <Skeleton className="h-56 w-full rounded-xl" />
          </div>
        </main>
      </div>
    </div>
  );
}
