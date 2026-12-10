import Link from "next/link";
import { Home, TicketX } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "cn";

export default function ConfirmationNotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col bg-muted/30">
      <header className="border-b bg-background px-4 py-4 sm:px-6">
        <div className="mx-auto max-w-4xl">
          <BrandLogo />
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <Card className="w-full max-w-md text-center shadow-sm">
          <CardHeader className="space-y-3">
            <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <TicketX className="size-6" />
            </div>
            <CardTitle className="text-xl">Registration not found</CardTitle>
            <CardDescription>
              We couldn&apos;t find a registration matching that confirmation ID
              for this event.
            </CardDescription>
          </CardHeader>

          <CardContent className="text-xs text-muted-foreground">
            Double-check your confirmation code or return to the event page.
          </CardContent>

          <CardFooter className="justify-center">
            <Link
              href="/"
              className={cn(buttonVariants({ variant: "outline" }), "gap-2")}
            >
              <Home className="size-4" />
              Back to Home
            </Link>
          </CardFooter>
        </Card>
      </main>
    </div>
  );
}
