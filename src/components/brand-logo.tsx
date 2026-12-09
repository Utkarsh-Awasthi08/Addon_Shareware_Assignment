import Link from "next/link";
import { CalendarCheck2 } from "lucide-react";
import { cn } from "cn";

interface BrandLogoProps {
  href?: string;
  className?: string;
  compact?: boolean;
}

export function BrandLogo({
  href = "/",
  className,
  compact = false,
}: BrandLogoProps) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-2.5 font-semibold tracking-tight text-foreground transition-opacity hover:opacity-85",
        className
      )}
    >
      <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
        <CalendarCheck2 className="size-4" />
      </span>
      {!compact && <span className="text-lg">EventCraft</span>}
    </Link>
  );
}
