"use client";

import { AlertCircle, RefreshCw } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

export default function DashboardError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <Alert variant="destructive" className="max-w-xl">
      <AlertCircle className="size-4" />
      <AlertTitle>Unable to load organization dashboard</AlertTitle>
      <AlertDescription className="mt-2 space-y-3">
        <p>
          Something went wrong while fetching your organization&apos;s metrics
          and events. Please try again.
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => reset()}
          className="gap-1.5"
        >
          <RefreshCw className="size-3.5" />
          Try again
        </Button>
      </AlertDescription>
    </Alert>
  );
}
