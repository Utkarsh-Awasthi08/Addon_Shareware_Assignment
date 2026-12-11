import { z } from "zod";
import { isOptionFieldType } from "@/lib/form-defaults";
import { FORM_FIELD_TYPES, type FormFieldValidation } from "@/types/form";

const FIELD_NAME_REGEX = /^[a-z][a-z0-9_]{0,63}$/;

export const formFieldValidationSchema = z
  .object({
    minLength: z
      .number({ error: "Minimum length must be a number" })
      .int("Minimum length must be a whole number")
      .min(0, "Minimum length cannot be negative")
      .max(5000, "Minimum length must be 5,000 or fewer")
      .optional(),
    maxLength: z
      .number({ error: "Maximum length must be a number" })
      .int("Maximum length must be a whole number")
      .min(1, "Maximum length must be at least 1")
      .max(5000, "Maximum length must be 5,000 or fewer")
      .optional(),
    min: z
      .number({ error: "Minimum value must be a number" })
      .finite("Minimum value must be a valid number")
      .optional(),
    max: z
      .number({ error: "Maximum value must be a number" })
      .finite("Maximum value must be a valid number")
      .optional(),
  })
  .optional()
  .superRefine((val, ctx) => {
    if (!val) return;
    if (
      val.minLength !== undefined &&
      val.maxLength !== undefined &&
      val.minLength > val.maxLength
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["maxLength"],
        message: "Max length must be greater than or equal to min length.",
      });
    }
    if (
      val.min !== undefined &&
      val.max !== undefined &&
      val.min > val.max
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["max"],
        message: "Max value must be greater than or equal to min value.",
      });
    }
  });

function sanitizeFieldValidation(
  type: (typeof FORM_FIELD_TYPES)[number],
  raw?: FormFieldValidation
): FormFieldValidation | undefined {
  if (!raw) return undefined;

  if (type === "short_text" || type === "long_text") {
    const cleaned: FormFieldValidation = {};
    if (raw.minLength !== undefined) cleaned.minLength = raw.minLength;
    if (raw.maxLength !== undefined) cleaned.maxLength = raw.maxLength;
    return Object.keys(cleaned).length > 0 ? cleaned : undefined;
  }

  if (type === "number") {
    const cleaned: FormFieldValidation = {};
    if (raw.min !== undefined) cleaned.min = raw.min;
    if (raw.max !== undefined) cleaned.max = raw.max;
    return Object.keys(cleaned).length > 0 ? cleaned : undefined;
  }

  return undefined;
}

export const formFieldSchema = z
  .object({
    id: z.string().trim().min(1, "Field ID is required").max(80),
    label: z
      .string()
      .trim()
      .min(1, "Every field must have a label")
      .max(120, "Field label must be 120 characters or fewer"),
    name: z
      .string()
      .trim()
      .regex(
        FIELD_NAME_REGEX,
        "Field key must start with a letter and use lowercase letters, numbers, or underscores"
      ),
    type: z.enum(FORM_FIELD_TYPES, {
      error: "Please select a valid field type",
    }),
    placeholder: z
      .string()
      .trim()
      .max(160, "Placeholder must be 160 characters or fewer")
      .optional()
      .transform((value) => (value && value.length > 0 ? value : undefined)),
    required: z.boolean(),
    options: z
      .array(z.string().trim().max(120))
      .max(50)
      .transform((opts) => opts.filter((o) => o.length > 0)),
    validation: formFieldValidationSchema,
    order: z.number().int().min(0),
  })
  .superRefine((field, ctx) => {
    if (isOptionFieldType(field.type) && field.options.length === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["options"],
        message: `"${field.label}" requires at least one non-empty option.`,
      });
    }
  });

export const formConfigPayloadSchema = z
  .object({
    fields: z
      .array(formFieldSchema)
      .min(1, "Add at least one field to the registration form.")
      .max(40, "Registration forms can contain up to 40 fields."),
  })
  .superRefine((payload, ctx) => {
    const seenLabels = new Set<string>();
    const seenNames = new Set<string>();
    payload.fields.forEach((field, index) => {
      const normalizedLabel = field.label.trim().toLowerCase();
      if (seenLabels.has(normalizedLabel)) {
        ctx.addIssue({
          code: "custom",
          path: ["fields", index, "label"],
          message: `"${field.label.trim()}" field is already added. Each field label must be unique.`,
        });
      }
      seenLabels.add(normalizedLabel);

      if (seenNames.has(field.name)) {
        ctx.addIssue({
          code: "custom",
          path: ["fields", index, "name"],
          message: `Duplicate field key "${field.name}" found for "${field.label}".`,
        });
      }
      seenNames.add(field.name);
    });
  })
  .transform((payload) => ({
    fields: payload.fields.map((field, index) => ({
      ...field,
      options: isOptionFieldType(field.type) ? field.options : [],
      validation: sanitizeFieldValidation(field.type, field.validation),
      order: index,
    })),
  }));

export type ValidatedFormConfigPayload = z.infer<typeof formConfigPayloadSchema>;
