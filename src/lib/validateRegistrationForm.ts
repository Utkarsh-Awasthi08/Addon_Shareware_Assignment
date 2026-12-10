import type { FormFieldConfig, RegistrationFormData } from "@/types/form";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_ALLOWED_CHARS_REGEX = /^[+]?[\d\s\-().]{7,25}$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const REGISTRATION_FILE_URL_REGEX =
  /^\/api\/uploads\/registrations\/[0-9a-f-]{36}\.(pdf|png|jpg|jpeg|webp)$/i;

function isValidCalendarDate(dateStr: string): boolean {
  if (!DATE_REGEX.test(dateStr)) return false;
  const [year, month, day] = dateStr.split("-").map(Number);
  const candidate = new Date(Date.UTC(year, month - 1, day));
  return (
    candidate.getUTCFullYear() === year &&
    candidate.getUTCMonth() === month - 1 &&
    candidate.getUTCDate() === day
  );
}

export interface FormValidationResult {
  isValid: boolean;
  errors: Record<string, string>;
  sanitizedData: RegistrationFormData;
}

/**
 * Pure validator shared between client DynamicRegistrationForm and backend registration APIs.
 * Validates requiredness, email/phone/number/date formats, and valid choice options.
 */
export function validateRegistrationForm(
  fields: FormFieldConfig[],
  submittedData: Record<string, unknown>
): FormValidationResult {
  const errors: Record<string, string> = {};
  const sanitizedData: RegistrationFormData = {};
  const orderedFields = [...fields].sort((a, b) => a.order - b.order);

  for (const field of orderedFields) {
    const rawValue = submittedData[field.name];

    if (field.type === "checkbox") {
      const selected = Array.isArray(rawValue)
        ? rawValue
            .filter((item): item is string => typeof item === "string")
            .map((item) => item.trim())
            .filter(Boolean)
        : [];

      const uniqueValid = Array.from(
        new Set(selected.filter((item) => field.options.includes(item)))
      );

      if (selected.length !== uniqueValid.length) {
        errors[field.name] = `Invalid option selected for ${field.label}.`;
        continue;
      }

      if (field.required && uniqueValid.length === 0) {
        errors[field.name] = `Please select at least one option for ${field.label}.`;
        continue;
      }

      sanitizedData[field.name] = uniqueValid;
      continue;
    }

    const stringValue = typeof rawValue === "string" ? rawValue.trim() : "";

    if (field.required && stringValue.length === 0) {
      errors[field.name] = `${field.label} is required.`;
      continue;
    }

    if (stringValue.length === 0) {
      sanitizedData[field.name] = "";
      continue;
    }

    switch (field.type) {
      case "email": {
        if (!EMAIL_REGEX.test(stringValue)) {
          errors[field.name] = "Please enter a valid email address.";
          continue;
        }
        sanitizedData[field.name] = stringValue.toLowerCase();
        break;
      }

      case "phone": {
        const digitsCount = stringValue.replace(/\D/g, "").length;
        if (
          !PHONE_ALLOWED_CHARS_REGEX.test(stringValue) ||
          digitsCount < 10 ||
          digitsCount > 15
        ) {
          errors[field.name] =
            "Please enter a valid phone number (10–15 digits).";
          continue;
        }
        sanitizedData[field.name] = stringValue;
        break;
      }

      case "number": {
        const numeric = Number(stringValue);
        if (!Number.isFinite(numeric)) {
          errors[field.name] = `${field.label} must be a valid number.`;
          continue;
        }
        if (
          field.validation?.min !== undefined &&
          numeric < field.validation.min
        ) {
          errors[field.name] =
            `${field.label} must be at least ${field.validation.min}.`;
          continue;
        }
        if (
          field.validation?.max !== undefined &&
          numeric > field.validation.max
        ) {
          errors[field.name] =
            `${field.label} must be ${field.validation.max} or less.`;
          continue;
        }
        sanitizedData[field.name] = stringValue;
        break;
      }

      case "date": {
        if (!isValidCalendarDate(stringValue)) {
          errors[field.name] = "Please enter a valid date.";
          continue;
        }
        sanitizedData[field.name] = stringValue;
        break;
      }

      case "file": {
        if (!REGISTRATION_FILE_URL_REGEX.test(stringValue)) {
          errors[field.name] = `Please upload a valid file for ${field.label}.`;
          continue;
        }
        sanitizedData[field.name] = stringValue;
        break;
      }

      case "dropdown":
      case "radio": {
        if (!field.options.includes(stringValue)) {
          errors[field.name] = `Please select a valid option for ${field.label}.`;
          continue;
        }
        sanitizedData[field.name] = stringValue;
        break;
      }

      case "short_text":
      case "long_text":
      default: {
        if (
          field.validation?.minLength !== undefined &&
          stringValue.length < field.validation.minLength
        ) {
          errors[field.name] =
            `${field.label} must be at least ${field.validation.minLength} characters.`;
          continue;
        }
        if (
          field.validation?.maxLength !== undefined &&
          stringValue.length > field.validation.maxLength
        ) {
          errors[field.name] =
            `${field.label} must be ${field.validation.maxLength} characters or fewer.`;
          continue;
        }
        sanitizedData[field.name] = stringValue;
        break;
      }
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    sanitizedData,
  };
}
