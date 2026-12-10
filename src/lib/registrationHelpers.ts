import { randomInt } from "node:crypto";
import type {
  FormFieldConfig,
  FormFieldType,
  RegistrationFormData,
} from "@/types/form";

const CODE_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

export function generateRegistrationCode(): string {
  let suffix = "";
  for (let i = 0; i < 6; i += 1) {
    suffix += CODE_ALPHABET[randomInt(0, CODE_ALPHABET.length)];
  }
  return `REG-${suffix}`;
}

export interface ExtractedParticipantSummary {
  participantName: string | null;
  participantEmail: string | null;
  participantPhone: string | null;
}

function getStringValue(
  data: RegistrationFormData,
  fieldName: string
): string | null {
  const val = data[fieldName];
  if (typeof val !== "string") return null;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : null;
}

/**
 * Extracts standard participant name, email, and phone columns from dynamic form answers.
 */
export function extractParticipantSummary(
  fields: FormFieldConfig[],
  sanitizedData: RegistrationFormData
): ExtractedParticipantSummary {
  const ordered = [...fields].sort((a, b) => a.order - b.order);

  // Email
  let participantEmail: string | null = null;
  const emailField =
    ordered.find(
      (f) => f.type === "email" && getStringValue(sanitizedData, f.name)
    ) ??
    ordered.find(
      (f) =>
        /email/i.test(f.name) && getStringValue(sanitizedData, f.name)
    );
  if (emailField) {
    participantEmail = getStringValue(sanitizedData, emailField.name);
  }

  // Phone
  let participantPhone: string | null = null;
  const phoneField =
    ordered.find(
      (f) => f.type === "phone" && getStringValue(sanitizedData, f.name)
    ) ??
    ordered.find(
      (f) =>
        /(phone|mobile|contact)/i.test(f.name) &&
        getStringValue(sanitizedData, f.name)
    );
  if (phoneField) {
    participantPhone = getStringValue(sanitizedData, phoneField.name);
  }

  // Name
  let participantName: string | null = null;
  const nameField =
    ordered.find(
      (f) =>
        f.type === "short_text" &&
        /(full_name|^name$|participant_name|your_name)/i.test(f.name) &&
        getStringValue(sanitizedData, f.name)
    ) ??
    ordered.find(
      (f) =>
        f.type === "short_text" &&
        /name/i.test(f.label) &&
        !/(college|university|company|school|org)/i.test(f.label) &&
        getStringValue(sanitizedData, f.name)
    ) ??
    ordered.find(
      (f) => f.type === "short_text" && getStringValue(sanitizedData, f.name)
    );
  if (nameField) {
    participantName = getStringValue(sanitizedData, nameField.name);
  }

  return {
    participantName,
    participantEmail,
    participantPhone,
  };
}

export interface StoredFormEntry {
  fieldId: string;
  name: string;
  label: string;
  type: FormFieldType;
  value: string | string[];
}

export interface StoredRegistrationFormData {
  entries: StoredFormEntry[];
  values: RegistrationFormData;
}

export function buildStoredFormData(
  fields: FormFieldConfig[],
  sanitizedData: RegistrationFormData
): StoredRegistrationFormData {
  const ordered = [...fields].sort((a, b) => a.order - b.order);
  const entries: StoredFormEntry[] = ordered.map((field) => ({
    fieldId: field.id,
    name: field.name,
    label: field.label,
    type: field.type,
    value: sanitizedData[field.name] ?? (field.type === "checkbox" ? [] : ""),
  }));

  return {
    entries,
    values: sanitizedData,
  };
}

export function parseStoredFormEntries(
  rawFormData: unknown
): StoredFormEntry[] {
  if (!rawFormData || typeof rawFormData !== "object") {
    return [];
  }

  const record = rawFormData as Record<string, unknown>;
  if (Array.isArray(record.entries)) {
    return record.entries
      .filter((entry): entry is StoredFormEntry => {
        if (!entry || typeof entry !== "object") return false;
        const e = entry as Record<string, unknown>;
        return typeof e.label === "string" && typeof e.name === "string";
      })
      .map((entry) => ({
        fieldId: entry.fieldId ?? entry.name,
        name: entry.name,
        label: entry.label,
        type: entry.type ?? "short_text",
        value: entry.value ?? "",
      }));
  }

  return Object.entries(record).map(([key, val]) => ({
    fieldId: key,
    name: key,
    label: key.replace(/_/g, " "),
    type: Array.isArray(val) ? "checkbox" : "short_text",
    value: Array.isArray(val)
      ? val.map(String)
      : typeof val === "string"
        ? val
        : String(val ?? ""),
  }));
}

export function extractStoredFormValues(
  rawFormData: unknown
): Record<string, unknown> {
  if (!rawFormData || typeof rawFormData !== "object") {
    return {};
  }

  const record = rawFormData as Record<string, unknown>;
  if (
    "values" in record &&
    record.values &&
    typeof record.values === "object" &&
    !Array.isArray(record.values)
  ) {
    return record.values as Record<string, unknown>;
  }

  const result: Record<string, unknown> = {};
  for (const entry of parseStoredFormEntries(rawFormData)) {
    result[entry.name] = entry.value;
  }
  return result;
}
