import { Skeleton } from "@/components/ui/skeleton";

export default function PublicEventLoading() {
  return (
    <div className="min-h-screen bg-background">
      <Skeleton className="h-80 w-full rounded-none" />
      <div className="mx-auto max-w-5xl space-y-6 px-5 py-12">
        <Skeleton className="h-44 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    </div>
  );
}
