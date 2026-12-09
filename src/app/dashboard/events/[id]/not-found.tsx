import Link from "next/link";
import { ArrowLeft, CalendarX2 } from "lucide-react";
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

export default function EventNotFoundPage() {
  return (
    <div className="mx-auto max-w-lg py-10">
      <Card>
        <CardHeader className="space-y-2 text-center">
          <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <CalendarX2 className="size-6" />
          </div>
          <CardTitle>Event not found</CardTitle>
          <CardDescription>
            This event does not exist or belongs to another organization.
          </CardDescription>
        </CardHeader>
        <CardContent className="text-center text-xs text-muted-foreground">
          Only events created by your currently signed-in organization can be
          viewed and managed here.
        </CardContent>
        <CardFooter className="justify-center">
          <Link
            href="/dashboard"
            className={cn(buttonVariants({ variant: "outline" }), "gap-2")}
          >
            <ArrowLeft className="size-4" />
            Return to Dashboard
          </Link>
        </CardFooter>
      </Card>
    </div>
  );
}
