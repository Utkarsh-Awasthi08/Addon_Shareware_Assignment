import type { FormFieldConfig } from "@/types/form";
import type { ParticipantRecord } from "@/types/event-management";

export function formatCsvFieldValue(value: unknown): string {
  if (value === null || value === undefined) {
    return "";
  }
  if (Array.isArray(value)) {
    return value
      .map((item) => String(item ?? "").trim())
      .filter(Boolean)
      .join("; ");
  }
  if (typeof value === "object") {
    return JSON.stringify(value);
  }
  return String(value);
}

export function escapeCsvCell(value: unknown): string {
  const str = formatCsvFieldValue(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Generates an RFC 4180 CSV document with fixed attendee columns followed by
 * every dynamic form field configured for the event (plus any legacy keys in submissions).
 */
export function buildParticipantsCsv(
  participants: ParticipantRecord[],
  formFields: FormFieldConfig[]
): string {
  const orderedFields = [...formFields].sort((a, b) => a.order - b.order);
  const dynamicColumns: Array<{ name: string; label: string }> = [];
  const seenNames = new Set<string>();

  for (const field of orderedFields) {
    if (!seenNames.has(field.name)) {
      seenNames.add(field.name);
      dynamicColumns.push({ name: field.name, label: field.label });
    }
  }

  for (const participant of participants) {
    for (const entry of participant.entries) {
      if (!seenNames.has(entry.name)) {
        seenNames.add(entry.name);
        dynamicColumns.push({ name: entry.name, label: entry.label });
      }
    }
  }

  const headers = [
    "Registration ID",
    "Registered At",
    "Ticket Category",
    "Name",
    "Email",
    "Phone",
    ...dynamicColumns.map((col) => col.label),
  ];

  const rows: string[] = [headers.map(escapeCsvCell).join(",")];

  for (const p of participants) {
    const fixedCells = [
      p.registrationCode,
      p.createdAt,
      p.ticketCategoryName ?? "General",
      p.participantName ?? "",
      p.participantEmail ?? "",
      p.participantPhone ?? "",
    ];

    const entryMap = new Map(p.entries.map((entry) => [entry.name, entry.value]));
    const dynamicCells = dynamicColumns.map((col) => {
      if (Object.prototype.hasOwnProperty.call(p.values, col.name)) {
        return p.values[col.name];
      }
      return entryMap.get(col.name) ?? "";
    });

    rows.push([...fixedCells, ...dynamicCells].map(escapeCsvCell).join(","));
  }

  return rows.join("\r\n");
}
