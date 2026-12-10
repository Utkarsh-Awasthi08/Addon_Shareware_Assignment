export const FORM_FIELD_TYPES = [
  "short_text",
  "long_text",
  "email",
  "phone",
  "number",
  "dropdown",
  "radio",
  "checkbox",
  "date",
  "file",
] as const;

export type FormFieldType = (typeof FORM_FIELD_TYPES)[number];

export interface FormFieldValidation {
  minLength?: number;
  maxLength?: number;
  min?: number;
  max?: number;
}

export interface FormFieldConfig {
  id: string;
  label: string;
  name: string;
  type: FormFieldType;
  placeholder?: string;
  required: boolean;
  options: string[];
  validation?: FormFieldValidation;
  order: number;
}

export type RegistrationFormData = Record<string, string | string[]>;
