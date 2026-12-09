import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, CalendarPlus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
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

export const metadata: Metadata = {
  title: "Create New Event",
  description: "Event creation wizard coming in Module 3.",
};

export default function CreateEventPlaceholderPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <Card className="border-dashed">
        <CardHeader className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <CalendarPlus className="size-5" />
            </div>
            <Badge variant="secondary">Coming in Module 3</Badge>
          </div>
          <CardTitle className="text-xl">Create New Event</CardTitle>
          <CardDescription>
            This route is wired into the organization dashboard and ready for
            the Event Creation module.
          </CardDescription>
        </CardHeader>

        <CardContent className="text-sm leading-relaxed text-muted-foreground">
          In Module 3, this page will host the full event setup form including
          event details, schedule, online/offline venue settings, banner and
          logo media uploads.
        </CardContent>

        <CardFooter>
          <Link
            href="/dashboard"
            className={cn(buttonVariants({ variant: "outline" }), "gap-2")}
          >
            <ArrowLeft className="size-4" />
            Back to Dashboard
          </Link>
        </CardFooter>
      </Card>
    </div>
  );
}
