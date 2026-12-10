import type { FormFieldConfig, FormFieldType } from "@/types/form";

export const FIELD_TYPE_META: Record<
  FormFieldType,
  { label: string; requiresOptions: boolean }
> = {
  short_text: { label: "Short Text", requiresOptions: false },
  long_text: { label: "Long Text", requiresOptions: false },
  email: { label: "Email", requiresOptions: false },
  phone: { label: "Phone Number", requiresOptions: false },
  number: { label: "Number", requiresOptions: false },
  dropdown: { label: "Dropdown", requiresOptions: true },
  radio: { label: "Radio Buttons", requiresOptions: true },
  checkbox: { label: "Checkboxes", requiresOptions: true },
  date: { label: "Date", requiresOptions: false },
  file: { label: "File Upload (PDF / Image)", requiresOptions: false },
};

export function isOptionFieldType(type: FormFieldType): boolean {
  return FIELD_TYPE_META[type].requiresOptions;
}

export function createFormFieldId(prefix = "fld"): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Derives a clean, key-safe snake_case identifier from a human-readable label.
 * Appends a numeric suffix when needed to guarantee uniqueness across fields.
 */
export function deriveFieldName(
  label: string,
  existingNames: Iterable<string> = []
): string {
  const used = new Set(existingNames);
  let base = label
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 48);

  if (!base || !/^[a-z]/.test(base)) {
    base = `field_${base || "input"}`;
  }

  if (!used.has(base)) {
    return base;
  }

  let counter = 2;
  while (used.has(`${base}_${counter}`)) {
    counter += 1;
  }
  return `${base}_${counter}`;
}

export function createDefaultFormFields(): FormFieldConfig[] {
  return [
    {
      id: "fld_full_name",
      label: "Full Name",
      name: "full_name",
      type: "short_text",
      placeholder: "Enter your full name",
      required: true,
      options: [],
      order: 0,
    },
    {
      id: "fld_email",
      label: "Email",
      name: "email",
      type: "email",
      placeholder: "you@example.com",
      required: true,
      options: [],
      order: 1,
    },
    {
      id: "fld_phone",
      label: "Phone",
      name: "phone",
      type: "phone",
      placeholder: "+91 98765 43210",
      required: true,
      options: [],
      order: 2,
    },
  ];
}

export interface FieldPreset {
  label: string;
  type: FormFieldType;
  placeholder?: string;
  required: boolean;
  options: string[];
}

export const COMMON_FIELD_PRESETS: FieldPreset[] = [
  {
    label: "Full Name",
    type: "short_text",
    placeholder: "Enter your full name",
    required: true,
    options: [],
  },
  {
    label: "Email",
    type: "email",
    placeholder: "you@example.com",
    required: true,
    options: [],
  },
  {
    label: "Phone",
    type: "phone",
    placeholder: "+91 98765 43210",
    required: true,
    options: [],
  },
  {
    label: "College / University",
    type: "short_text",
    placeholder: "Enter your college or university",
    required: false,
    options: [],
  },
  {
    label: "Course / Branch",
    type: "short_text",
    placeholder: "e.g., B.Tech Computer Science",
    required: false,
    options: [],
  },
  {
    label: "Year of Study",
    type: "dropdown",
    placeholder: "Select your year",
    required: false,
    options: ["1st Year", "2nd Year", "3rd Year", "4th Year", "Postgraduate", "Other"],
  },
  {
    label: "Company",
    type: "short_text",
    placeholder: "Your company or organization",
    required: false,
    options: [],
  },
  {
    label: "Designation",
    type: "short_text",
    placeholder: "e.g., Software Engineer",
    required: false,
    options: [],
  },
  {
    label: "Age",
    type: "number",
    placeholder: "e.g., 21",
    required: false,
    options: [],
  },
  {
    label: "Gender",
    type: "radio",
    required: false,
    options: ["Male", "Female", "Non-binary", "Prefer not to say"],
  },
  {
    label: "Address",
    type: "long_text",
    placeholder: "Street, City, State, Postal Code",
    required: false,
    options: [],
  },
];
