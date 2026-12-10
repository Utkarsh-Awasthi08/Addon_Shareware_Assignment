import { z } from "zod";
import { isOptionFieldType } from "@/lib/form-defaults";
import { FORM_FIELD_TYPES } from "@/types/form";

const FIELD_NAME_REGEX = /^[a-z][a-z0-9_]{0,63}$/;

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
    const seenNames = new Set<string>();
    payload.fields.forEach((field, index) => {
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
      order: index,
    })),
  }));

export type ValidatedFormConfigPayload = z.infer<typeof formConfigPayloadSchema>;
