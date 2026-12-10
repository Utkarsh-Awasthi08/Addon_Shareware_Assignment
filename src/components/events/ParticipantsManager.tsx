"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Calendar,
  Download,
  ExternalLink,
  Eye,
  FileText,
  FilterX,
  Loader2,
  Mail,
  Phone,
  RefreshCw,
  Search,
  Ticket,
  User,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type {
  EventParticipantsResponse,
  ParticipantRecord,
} from "@/types/event-management";

interface ParticipantsManagerProps {
  eventId: string;
  eventSlug: string;
  categories: Array<{ id: string; name: string }>;
  initialData: EventParticipantsResponse;
}

function formatRegisteredDateTime(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
}

function formatEntryValue(value: string | string[]): string {
  if (Array.isArray(value)) {
    return value.length > 0 ? value.join(", ") : "—";
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : "—";
}

function extractDownloadFilename(
  header: string | null,
  fallbackSlug: string
): string {
  if (header) {
    const match = header.match(/filename="?([^"]+)"?/i);
    if (match?.[1]) {
      return match[1];
    }
  }
  return `${fallbackSlug}-participants.csv`;
}

export function ParticipantsManager({
  eventId,
  eventSlug,
  categories,
  initialData,
}: ParticipantsManagerProps) {
  const [fetchedData, setFetchedData] =
    useState<EventParticipantsResponse | null>(null);

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [ticketCategoryId, setTicketCategoryId] = useState("ALL");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const [isLoading, setIsLoading] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedParticipant, setSelectedParticipant] =
    useState<ParticipantRecord | null>(null);

  const isFirstRender = useRef(true);

  const activeData = fetchedData ?? initialData;
  const participants = activeData.participants;
  const totalRegistrations = activeData.stats.totalRegistrations;

  const selectedCategoryLabel =
    ticketCategoryId === "ALL"
      ? "All Categories"
      : ticketCategoryId === "__none__"
        ? "No Category Assigned"
        : categories.find((cat) => cat.id === ticketCategoryId)?.name ??
          "All Categories";

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const queryString = useMemo(() => {
    const params = new URLSearchParams();
    if (debouncedSearch) params.set("search", debouncedSearch);
    if (ticketCategoryId && ticketCategoryId !== "ALL") {
      params.set("ticketCategoryId", ticketCategoryId);
    }
    if (dateFrom) params.set("dateFrom", dateFrom);
    if (dateTo) params.set("dateTo", dateTo);
    return params.toString();
  }, [debouncedSearch, ticketCategoryId, dateFrom, dateTo]);

  const hasActiveFilters = Boolean(
    debouncedSearch ||
      (ticketCategoryId && ticketCategoryId !== "ALL") ||
      dateFrom ||
      dateTo
  );

  const fetchParticipants = useCallback(
    async (qs: string) => {
      setIsLoading(true);
      setError(null);

      try {
        const url = qs
          ? `/api/events/${eventId}/participants?${qs}`
          : `/api/events/${eventId}/participants`;
        const response = await fetch(url, { cache: "no-store" });
        const payload = (await response.json()) as EventParticipantsResponse & {
          error?: string;
        };

        if (!response.ok || !Array.isArray(payload.participants)) {
          setError(payload.error ?? "Unable to load participants.");
          return;
        }

        setFetchedData({
          stats: payload.stats,
          participants: payload.participants,
          totalMatchingCount: payload.totalMatchingCount,
        });
      } catch {
        setError("Network error while loading participants. Please retry.");
      } finally {
        setIsLoading(false);
      }
    },
    [eventId]
  );

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    void fetchParticipants(queryString);
  }, [fetchParticipants, queryString]);

  function handleClearFilters() {
    setSearchInput("");
    setDebouncedSearch("");
    setTicketCategoryId("ALL");
    setDateFrom("");
    setDateTo("");
  }

  async function handleExportCsv() {
    if (isExporting) return;
    setIsExporting(true);

    try {
      const exportUrl = queryString
        ? `/api/events/${eventId}/participants/export?${queryString}`
        : `/api/events/${eventId}/participants/export`;

      const response = await fetch(exportUrl);
      if (!response.ok) {
        const errPayload = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        toast.error(errPayload?.error ?? "Unable to export participants CSV.");
        return;
      }

      const blob = await response.blob();
      const filename = extractDownloadFilename(
        response.headers.get("content-disposition"),
        eventSlug
      );

      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(objectUrl);

      toast.success("Participants CSV downloaded!");
    } catch {
      toast.error("Network error while exporting CSV.");
    } finally {
      setIsExporting(false);
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 border-b pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Users className="size-4 text-primary" />
            <CardTitle>Participants</CardTitle>
            <Badge variant="secondary" className="tabular-nums">
              {hasActiveFilters
                ? `${participants.length} of ${totalRegistrations}`
                : totalRegistrations}
            </Badge>
          </div>
          <CardDescription>
            Search attendees, filter by ticket pass or registration date, inspect
            full form submissions, or export to CSV.
          </CardDescription>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleExportCsv}
          disabled={isExporting}
          className="gap-1.5 self-start sm:self-auto"
        >
          {isExporting ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Download className="size-4" />
          )}
          {isExporting ? "Exporting..." : "Export CSV"}
        </Button>
      </CardHeader>

      <CardContent className="space-y-4 pt-5">
        {/* Search & Filter Toolbar */}
        <div className="grid gap-3 md:grid-cols-12 md:items-end">
          <div className="space-y-1.5 md:col-span-4">
            <Label htmlFor="participant-search" className="text-xs">
              Search Attendees
            </Label>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="participant-search"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search by name, email, or phone..."
                className="pr-8 pl-8"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput("");
                    setDebouncedSearch("");
                  }}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-2 -translate-y-1/2 rounded-xs p-0.5 text-muted-foreground hover:text-foreground"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="space-y-1.5 md:col-span-3">
            <Label htmlFor="filter-category" className="text-xs">
              Ticket Category
            </Label>
            <Select
              value={ticketCategoryId}
              onValueChange={(value) => setTicketCategoryId(value ?? "ALL")}
            >
              <SelectTrigger id="filter-category" className="w-full">
                <SelectValue>{selectedCategoryLabel}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Categories</SelectItem>
                {categories.map((cat) => (
                  <SelectItem key={cat.id} value={cat.id}>
                    {cat.name}
                  </SelectItem>
                ))}
                <SelectItem value="__none__">No Category Assigned</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5 md:col-span-2">
            <Label htmlFor="filter-date-from" className="text-xs">
              Registered From
            </Label>
            <Input
              id="filter-date-from"
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
            />
          </div>

          <div className="space-y-1.5 md:col-span-2">
            <Label htmlFor="filter-date-to" className="text-xs">
              Registered To
            </Label>
            <Input
              id="filter-date-to"
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
            />
          </div>

          <div className="md:col-span-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleClearFilters}
              disabled={!hasActiveFilters && !searchInput}
              className="w-full gap-1 px-2 text-xs text-muted-foreground"
              title="Clear all filters"
            >
              <FilterX className="size-3.5" />
              <span className="md:sr-only lg:not-sr-only">Clear</span>
            </Button>
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <Alert variant="destructive">
            <AlertCircle className="size-4" />
            <AlertTitle>Unable to load participants</AlertTitle>
            <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
              <span>{error}</span>
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={() => void fetchParticipants(queryString)}
                className="gap-1 bg-background text-foreground"
              >
                <RefreshCw className="size-3" />
                Retry
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {/* Loading Skeletons */}
        {isLoading ? (
          <div className="space-y-2 rounded-xl border p-4">
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : participants.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed bg-muted/20 px-6 py-12 text-center">
            <div className="mb-3 flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Users className="size-5" />
            </div>
            <h3 className="text-sm font-semibold text-foreground">
              {hasActiveFilters
                ? "No matching participants found"
                : "No registrations yet"}
            </h3>
            <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">
              {hasActiveFilters
                ? "Try clearing or broadening your search text, ticket category filter, or registration date range."
                : "Once visitors register via your public event page, their submissions and ticket details will appear here."}
            </p>
            {hasActiveFilters && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleClearFilters}
                className="mt-4 gap-1.5"
              >
                <FilterX className="size-3.5" />
                Clear Filters
              </Button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Registration ID</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>Ticket Category</TableHead>
                  <TableHead>Registered Date</TableHead>
                  <TableHead className="text-right">Details</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {participants.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="font-mono text-xs font-semibold">
                      {p.registrationCode}
                    </TableCell>
                    <TableCell className="font-medium">
                      {p.participantName || "Participant"}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {p.participantEmail || "—"}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {p.participantPhone || "—"}
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">
                        {p.ticketCategoryName || "General"}
                      </Badge>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                      <time dateTime={p.createdAt} suppressHydrationWarning>
                        {formatRegisteredDateTime(p.createdAt)}
                      </time>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        onClick={() => setSelectedParticipant(p)}
                        className="gap-1"
                      >
                        <Eye className="size-3.5" />
                        View Details
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>

      {/* Participant Full Form Submission Modal */}
      <Dialog
        open={Boolean(selectedParticipant)}
        onOpenChange={(open) => {
          if (!open) setSelectedParticipant(null);
        }}
      >
        <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-lg">
          {selectedParticipant && (
            <>
              <DialogHeader>
                <div className="flex flex-wrap items-center gap-2 pr-6">
                  <Badge variant="outline" className="font-mono text-xs">
                    {selectedParticipant.registrationCode}
                  </Badge>
                  <Badge variant="secondary" className="gap-1">
                    <Ticket className="size-3" />
                    {selectedParticipant.ticketCategoryName || "General"}
                  </Badge>
                </div>
                <DialogTitle className="pt-1">
                  {selectedParticipant.participantName || "Participant Details"}
                </DialogTitle>
                <DialogDescription className="flex items-center gap-1.5 text-xs">
                  <Calendar className="size-3.5" />
                  <time
                    dateTime={selectedParticipant.createdAt}
                    suppressHydrationWarning
                  >
                    Registered{" "}
                    {formatRegisteredDateTime(selectedParticipant.createdAt)}
                  </time>
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 py-1">
                {/* Summary Contact Strip */}
                <div className="grid gap-2 rounded-lg border bg-muted/30 p-3 text-xs sm:grid-cols-3">
                  <div className="min-w-0 space-y-0.5">
                    <p className="flex items-center gap-1 text-muted-foreground">
                      <User className="size-3" />
                      Name
                    </p>
                    <p className="truncate font-medium text-foreground">
                      {selectedParticipant.participantName || "—"}
                    </p>
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <p className="flex items-center gap-1 text-muted-foreground">
                      <Mail className="size-3" />
                      Email
                    </p>
                    <p className="truncate font-medium text-foreground">
                      {selectedParticipant.participantEmail || "—"}
                    </p>
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <p className="flex items-center gap-1 text-muted-foreground">
                      <Phone className="size-3" />
                      Phone
                    </p>
                    <p className="truncate font-medium text-foreground">
                      {selectedParticipant.participantPhone || "—"}
                    </p>
                  </div>
                </div>

                {/* All Dynamic Form Answers */}
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Submitted Registration Form Data
                  </h4>

                  {selectedParticipant.entries.length === 0 ? (
                    <p className="rounded-lg border border-dashed p-4 text-center text-xs text-muted-foreground">
                      No custom form responses recorded.
                    </p>
                  ) : (
                    <div className="divide-y rounded-xl border bg-background">
                      {selectedParticipant.entries.map((entry) => {
                        const isUploadedFile =
                          (entry.type === "file" ||
                            (typeof entry.value === "string" &&
                              entry.value.startsWith(
                                "/api/uploads/registrations/"
                              ))) &&
                          typeof entry.value === "string" &&
                          entry.value.trim().length > 0;

                        return (
                          <div
                            key={entry.name}
                            className="flex flex-col gap-1 px-3.5 py-2.5 sm:flex-row sm:items-start sm:justify-between sm:gap-4"
                          >
                            <span className="text-xs font-medium text-muted-foreground">
                              {entry.label}
                            </span>
                            {isUploadedFile ? (
                              <a
                                href={entry.value as string}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 text-sm font-medium text-primary underline underline-offset-4 hover:opacity-85"
                              >
                                <FileText className="size-3.5" />
                                View / Download File
                                <ExternalLink className="size-3.5" />
                              </a>
                            ) : (
                              <span className="text-left text-sm font-medium break-words text-foreground sm:text-right">
                                {formatEntryValue(entry.value)}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              <DialogFooter showCloseButton />
            </>
          )}
        </DialogContent>
      </Dialog>
    </Card>
  );
}
