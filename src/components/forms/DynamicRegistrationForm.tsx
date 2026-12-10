"use client";

import { useState } from "react";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { validateRegistrationForm } from "@/lib/validateRegistrationForm";
import { cn } from "cn";
import type { FormFieldConfig, RegistrationFormData } from "@/types/form";

interface DynamicRegistrationFormProps {
  fields: FormFieldConfig[];
  onSubmit?: (data: RegistrationFormData) => Promise<void> | void;
  isPreview?: boolean;
  submitLabel?: string;
  primaryColor?: string;
  primaryTextColor?: string;
  isDarkSurface?: boolean;
  headerSlot?: React.ReactNode;
}

export function DynamicRegistrationForm({
  fields,
  onSubmit,
  isPreview = false,
  submitLabel = "Submit Registration",
  primaryColor,
  primaryTextColor,
  isDarkSurface = false,
  headerSlot,
}: DynamicRegistrationFormProps) {
  const orderedFields = [...fields].sort((a, b) => a.order - b.order);

  const [values, setValues] = useState<RegistrationFormData>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [previewPassed, setPreviewPassed] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  function setFieldValue(name: string, value: string | string[]) {
    setValues((prev) => ({ ...prev, [name]: value }));
    setPreviewPassed(false);
    setSubmitError(null);
    setErrors((prev) => {
      if (!prev[name]) return prev;
      const next = { ...prev };
      delete next[name];
      return next;
    });
  }

  function toggleCheckboxOption(name: string, option: string, checked: boolean) {
    const current = Array.isArray(values[name]) ? (values[name] as string[]) : [];
    const next = checked
      ? Array.from(new Set([...current, option]))
      : current.filter((item) => item !== option);
    setFieldValue(name, next);
  }

  async function handleFormSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError(null);
    setPreviewPassed(false);

    const validation = validateRegistrationForm(orderedFields, values);
    if (!validation.isValid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});

    if (isPreview || !onSubmit) {
      setPreviewPassed(true);
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit(validation.sanitizedData);
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : "Unable to submit registration. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (orderedFields.length === 0) {
    return (
      <div
        className={cn(
          "rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground",
          isDarkSurface && "dark"
        )}
      >
        No registration fields configured yet.
      </div>
    );
  }

  return (
    <form
      onSubmit={handleFormSubmit}
      noValidate
      className={cn("space-y-5", isDarkSurface && "dark text-foreground")}
    >
      {headerSlot}

      {submitError && (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertTitle>Registration error</AlertTitle>
          <AlertDescription>{submitError}</AlertDescription>
        </Alert>
      )}

      {previewPassed && (
        <Alert className="border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="size-4" />
          <AlertTitle>Preview validation passed</AlertTitle>
          <AlertDescription>
            All fields passed client-side checks. Live attendee submission
            activates once publishing &amp; registration are enabled.
          </AlertDescription>
        </Alert>
      )}

      <div className="space-y-4">
        {orderedFields.map((field) => {
          const inputId = `reg-field-${field.id}`;
          const error = errors[field.name];
          const stringValue =
            typeof values[field.name] === "string"
              ? (values[field.name] as string)
              : "";
          const arrayValue = Array.isArray(values[field.name])
            ? (values[field.name] as string[])
            : [];

          return (
            <div key={field.id} className="space-y-1.5">
              <Label htmlFor={inputId} className="text-sm font-medium">
                {field.label}
                {field.required && (
                  <span className="text-destructive" aria-hidden="true">
                    {" "}
                    *
                  </span>
                )}
              </Label>

              {field.type === "long_text" ? (
                <Textarea
                  id={inputId}
                  name={field.name}
                  rows={3}
                  placeholder={field.placeholder}
                  value={stringValue}
                  onChange={(e) => setFieldValue(field.name, e.target.value)}
                  aria-invalid={Boolean(error)}
                  disabled={isSubmitting}
                />
              ) : field.type === "dropdown" ? (
                <Select
                  value={stringValue}
                  onValueChange={(val) => setFieldValue(field.name, val ?? "")}
                  disabled={isSubmitting}
                >
                  <SelectTrigger
                    id={inputId}
                    className="w-full"
                    aria-invalid={Boolean(error)}
                  >
                    <SelectValue
                      placeholder={field.placeholder || "Select an option"}
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {field.options.map((opt) => (
                      <SelectItem key={opt} value={opt}>
                        {opt}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : field.type === "radio" ? (
                <RadioGroup
                  value={stringValue}
                  onValueChange={(val) =>
                    setFieldValue(field.name, typeof val === "string" ? val : "")
                  }
                  aria-invalid={Boolean(error)}
                  disabled={isSubmitting}
                  className="pt-1"
                >
                  {field.options.map((opt, idx) => {
                    const optId = `${inputId}-opt-${idx}`;
                    return (
                      <div key={opt} className="flex items-center gap-2.5">
                        <RadioGroupItem value={opt} id={optId} />
                        <Label
                          htmlFor={optId}
                          className="cursor-pointer font-normal"
                        >
                          {opt}
                        </Label>
                      </div>
                    );
                  })}
                </RadioGroup>
              ) : field.type === "checkbox" ? (
                <div className="space-y-2 pt-1">
                  {field.options.map((opt, idx) => {
                    const optId = `${inputId}-chk-${idx}`;
                    const checked = arrayValue.includes(opt);
                    return (
                      <div key={opt} className="flex items-center gap-2.5">
                        <Checkbox
                          id={optId}
                          checked={checked}
                          onCheckedChange={(nextChecked) =>
                            toggleCheckboxOption(
                              field.name,
                              opt,
                              Boolean(nextChecked)
                            )
                          }
                          aria-invalid={Boolean(error)}
                          disabled={isSubmitting}
                        />
                        <Label
                          htmlFor={optId}
                          className="cursor-pointer font-normal"
                        >
                          {opt}
                        </Label>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <Input
                  id={inputId}
                  name={field.name}
                  type={
                    field.type === "email"
                      ? "email"
                      : field.type === "phone"
                        ? "tel"
                        : field.type === "number"
                          ? "number"
                          : field.type === "date"
                            ? "date"
                            : "text"
                  }
                  placeholder={field.placeholder}
                  value={stringValue}
                  onChange={(e) => setFieldValue(field.name, e.target.value)}
                  aria-invalid={Boolean(error)}
                  disabled={isSubmitting}
                />
              )}

              {error && (
                <p className="text-xs font-medium text-destructive">{error}</p>
              )}
            </div>
          );
        })}
      </div>

      <Button
        type="submit"
        size="lg"
        disabled={isSubmitting}
        className="w-full font-semibold"
        style={
          primaryColor
            ? {
                backgroundColor: primaryColor,
                color: primaryTextColor ?? "#ffffff",
              }
            : undefined
        }
      >
        {isSubmitting ? (
          <>
            <Loader2 className="size-4 animate-spin" />
            Submitting...
          </>
        ) : isPreview ? (
          `${submitLabel} (Preview Mode)`
        ) : (
          submitLabel
        )}
      </Button>
    </form>
  );
}
