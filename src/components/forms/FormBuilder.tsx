"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Loader2,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { DynamicRegistrationForm } from "@/components/forms/DynamicRegistrationForm";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  COMMON_FIELD_PRESETS,
  createFormFieldId,
  deriveFieldName,
  FIELD_TYPE_META,
  isOptionFieldType,
  type FieldPreset,
} from "@/lib/form-defaults";
import { formConfigPayloadSchema } from "@/lib/validations/form";
import { cn } from "cn";
import {
  FORM_FIELD_TYPES,
  type FormFieldConfig,
  type FormFieldType,
} from "@/types/form";

interface FormBuilderProps {
  eventId: string;
  eventName: string;
  initialFields: FormFieldConfig[];
  initialIsDefault: boolean;
}

export function FormBuilder({
  eventId,
  eventName,
  initialFields,
  initialIsDefault,
}: FormBuilderProps) {
  const router = useRouter();

  const [fields, setFields] = useState<FormFieldConfig[]>(initialFields);
  const [savedSnapshot, setSavedSnapshot] = useState<string>(() =>
    JSON.stringify(initialFields)
  );
  const [isDefault, setIsDefault] = useState(initialIsDefault);

  const [expandedFieldId, setExpandedFieldId] = useState<string | null>(
    initialFields[0]?.id ?? null
  );
  const [mobilePanel, setMobilePanel] = useState<"editor" | "preview">("editor");
  const [previewResetKey, setPreviewResetKey] = useState(0);

  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [presetNotice, setPresetNotice] = useState<string | null>(null);

  const hasUnsavedChanges = JSON.stringify(fields) !== savedSnapshot;

  function reindexFields(nextFields: FormFieldConfig[]): FormFieldConfig[] {
    return nextFields.map((field, idx) => ({ ...field, order: idx }));
  }

  function findFieldByLabel(label: string, excludeId?: string) {
    const normalized = label.trim().toLowerCase();
    if (!normalized) return undefined;
    return fields.find(
      (f) => f.id !== excludeId && f.label.trim().toLowerCase() === normalized
    );
  }

  function addPresetField(preset: FieldPreset) {
    const existing = findFieldByLabel(preset.label);
    if (existing) {
      const message = `"${preset.label}" field is already added to your form.`;
      setPresetNotice(message);
      setExpandedFieldId(existing.id);
      toast.error(message);
      return;
    }

    const existingNames = fields.map((f) => f.name);
    const newField: FormFieldConfig = {
      id: createFormFieldId(),
      label: preset.label,
      name: deriveFieldName(preset.label, existingNames),
      type: preset.type,
      placeholder: preset.placeholder,
      required: preset.required,
      options: [...preset.options],
      order: fields.length,
    };

    setFields((prev) => reindexFields([...prev, newField]));
    setExpandedFieldId(newField.id);
    setSaveError(null);
    setPresetNotice(null);
    toast.success(`Added "${preset.label}" field`);
  }

  function addCustomField() {
    const existingNames = fields.map((f) => f.name);
    const existingLabels = new Set(
      fields.map((f) => f.label.trim().toLowerCase())
    );
    let num = fields.length + 1;
    while (existingLabels.has(`custom field ${num}`)) {
      num += 1;
    }
    const label = `Custom Field ${num}`;
    const newField: FormFieldConfig = {
      id: createFormFieldId(),
      label,
      name: deriveFieldName(label, existingNames),
      type: "short_text",
      placeholder: "",
      required: false,
      options: [],
      order: fields.length,
    };

    setFields((prev) => reindexFields([...prev, newField]));
    setExpandedFieldId(newField.id);
    setSaveError(null);
    setPresetNotice(null);
  }

  function updateField(id: string, updater: (field: FormFieldConfig) => FormFieldConfig) {
    setSaveError(null);
    setFields((prev) =>
      reindexFields(prev.map((f) => (f.id === id ? updater(f) : f)))
    );
  }

  function handleLabelChange(id: string, nextLabel: string) {
    setSaveError(null);
    setPresetNotice(null);
    setFields((prev) => {
      const otherNames = prev.filter((f) => f.id !== id).map((f) => f.name);
      return reindexFields(
        prev.map((f) => {
          if (f.id !== id) return f;
          const nextName =
            nextLabel.trim().length > 0
              ? deriveFieldName(nextLabel, otherNames)
              : f.name;
          return {
            ...f,
            label: nextLabel,
            name: nextName,
          };
        })
      );
    });
  }

  function handleTypeChange(id: string, nextType: FormFieldType) {
    updateField(id, (field) => {
      const needsOptions = isOptionFieldType(nextType);
      const nextOptions =
        needsOptions && field.options.length === 0
          ? ["Option 1", "Option 2"]
          : needsOptions
            ? field.options
            : [];
      return {
        ...field,
        type: nextType,
        options: nextOptions,
        validation:
          nextType === field.type ? field.validation : undefined,
      };
    });
  }

  function moveField(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= fields.length) return;

    setFields((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return reindexFields(next);
    });
  }

  function deleteField(id: string) {
    setSaveError(null);
    setPresetNotice(null);
    setFields((prev) => reindexFields(prev.filter((f) => f.id !== id)));
    if (expandedFieldId === id) {
      setExpandedFieldId(null);
    }
  }

  async function handleSave() {
    if (isSaving) return;
    setSaveError(null);

    const parsed = formConfigPayloadSchema.safeParse({ fields });
    if (!parsed.success) {
      const message =
        parsed.error.issues[0]?.message ??
        "Please fix the highlighted form configuration errors.";
      setSaveError(message);
      toast.error(message);
      return;
    }

    setIsSaving(true);
    try {
      const response = await fetch(`/api/events/${eventId}/form`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fields: parsed.data.fields }),
      });

      const payload = (await response.json()) as {
        fields?: FormFieldConfig[];
        error?: string;
        issues?: Array<{ path: string; message: string }>;
      };

      if (!response.ok || !payload.fields) {
        const message =
          payload.issues?.[0]?.message ??
          payload.error ??
          "Failed to save registration form.";
        setSaveError(message);
        toast.error(message);
        return;
      }

      setFields(payload.fields);
      setSavedSnapshot(JSON.stringify(payload.fields));
      setIsDefault(false);
      toast.success("Registration form saved!");
      router.refresh();
    } catch {
      const msg = "Network error while saving registration form.";
      setSaveError(msg);
      toast.error(msg);
    } finally {
      setIsSaving(false);
    }
  }

  const editorPanel = (
    <div className="space-y-5">
      {saveError && (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertTitle>Form configuration error</AlertTitle>
          <AlertDescription>{saveError}</AlertDescription>
        </Alert>
      )}

      {/* Quick-Add Common Presets */}
      <Card>
        <CardHeader className="flex flex-col gap-3 border-b pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-base">Quick-Add Presets</CardTitle>
            <CardDescription>
              Click any common participant field to add it to your form.
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addCustomField}
            className="gap-1.5 self-start sm:self-auto"
          >
            <Plus className="size-3.5" />
            Add Custom Field
          </Button>
        </CardHeader>

        <CardContent className="space-y-3 pt-4">
          <div className="flex flex-wrap gap-2">
            {COMMON_FIELD_PRESETS.map((preset) => {
              const isAdded = Boolean(findFieldByLabel(preset.label));
              return (
                <Button
                  key={preset.label}
                  type="button"
                  variant={isAdded ? "outline" : "secondary"}
                  size="xs"
                  onClick={() => addPresetField(preset)}
                  title={
                    isAdded
                      ? `${preset.label} is already in your form`
                      : `Add ${preset.label}`
                  }
                  className={cn(
                    "gap-1 rounded-full px-3",
                    isAdded && "text-muted-foreground"
                  )}
                >
                  {isAdded ? (
                    <Check className="size-3 text-emerald-600" />
                  ) : (
                    <Plus className="size-3" />
                  )}
                  {preset.label}
                </Button>
              );
            })}
          </div>
          {presetNotice && (
            <p className="flex items-center gap-1.5 text-xs font-medium text-destructive">
              <AlertCircle className="size-3.5 shrink-0" />
              {presetNotice}
            </p>
          )}
        </CardContent>
      </Card>

      {/* Configured Fields List */}
      <Card>
        <CardHeader className="border-b pb-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base">Form Fields</CardTitle>
              <CardDescription>
                Configure labels, types, options, requiredness, and display
                order.
              </CardDescription>
            </div>
            <Badge variant="outline" className="tabular-nums">
              {fields.length} {fields.length === 1 ? "field" : "fields"}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-3 pt-4">
          {fields.length === 0 ? (
            <div className="rounded-xl border border-dashed bg-muted/20 p-8 text-center">
              <ClipboardList className="mx-auto mb-2 size-6 text-muted-foreground" />
              <p className="text-sm font-medium text-foreground">
                No fields configured yet
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Use the preset chips above or click &ldquo;Add Custom
                Field&rdquo; to build your registration form.
              </p>
            </div>
          ) : (
            fields.map((field, index) => {
              const isExpanded = expandedFieldId === field.id;
              const typeMeta = FIELD_TYPE_META[field.type];
              const needsOptions = isOptionFieldType(field.type);
              const duplicateLabelField = findFieldByLabel(
                field.label,
                field.id
              );

              return (
                <div
                  key={field.id}
                  className="overflow-hidden rounded-xl border bg-background"
                >
                  {/* Field Row Header */}
                  <div className="flex items-center justify-between gap-2 px-3.5 py-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedFieldId(isExpanded ? null : field.id)
                      }
                      className="flex min-w-0 flex-1 items-center gap-2 text-left"
                    >
                      <span className="flex size-5 shrink-0 items-center justify-center rounded bg-muted font-mono text-[11px] font-semibold text-muted-foreground">
                        {index + 1}
                      </span>
                      <span className="truncate text-sm font-medium text-foreground">
                        {field.label || "Untitled field"}
                      </span>
                      <Badge
                        variant="secondary"
                        className="hidden shrink-0 text-[10px] sm:inline-flex"
                      >
                        {typeMeta.label}
                      </Badge>
                      {field.required && (
                        <Badge
                          variant="outline"
                          className="shrink-0 border-primary/30 text-[10px] text-primary"
                        >
                          Required
                        </Badge>
                      )}
                    </button>

                    <div className="flex shrink-0 items-center gap-0.5">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        aria-label="Move field up"
                        disabled={index === 0}
                        onClick={() => moveField(index, -1)}
                      >
                        <ArrowUp className="size-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        aria-label="Move field down"
                        disabled={index === fields.length - 1}
                        onClick={() => moveField(index, 1)}
                      >
                        <ArrowDown className="size-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        aria-label="Delete field"
                        onClick={() => deleteField(field.id)}
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        aria-label={
                          isExpanded ? "Collapse field" : "Expand field"
                        }
                        onClick={() =>
                          setExpandedFieldId(isExpanded ? null : field.id)
                        }
                      >
                        {isExpanded ? (
                          <ChevronUp className="size-3.5" />
                        ) : (
                          <ChevronDown className="size-3.5" />
                        )}
                      </Button>
                    </div>
                  </div>

                  {/* Expanded Field Editor */}
                  {isExpanded && (
                    <div className="space-y-4 border-t bg-muted/15 p-4">
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div className="space-y-1.5">
                          <Label
                            htmlFor={`lbl-${field.id}`}
                            className="text-xs"
                          >
                            Field Label *
                          </Label>
                          <Input
                            id={`lbl-${field.id}`}
                            value={field.label}
                            aria-invalid={Boolean(duplicateLabelField)}
                            onChange={(e) =>
                              handleLabelChange(field.id, e.target.value)
                            }
                            placeholder="e.g., College / University"
                          />
                          {duplicateLabelField && (
                            <p className="text-xs text-destructive">
                              &ldquo;{field.label.trim()}&rdquo; is already
                              used by another field.
                            </p>
                          )}
                        </div>

                        <div className="space-y-1.5">
                          <Label
                            htmlFor={`typ-${field.id}`}
                            className="text-xs"
                          >
                            Field Type *
                          </Label>
                          <Select
                            value={field.type}
                            onValueChange={(val) => {
                              if (val) {
                                handleTypeChange(
                                  field.id,
                                  val as FormFieldType
                                );
                              }
                            }}
                          >
                            <SelectTrigger
                              id={`typ-${field.id}`}
                              className="w-full"
                            >
                              <SelectValue>
                                {FIELD_TYPE_META[field.type]?.label ??
                                  field.type}
                              </SelectValue>
                            </SelectTrigger>
                            <SelectContent>
                              {FORM_FIELD_TYPES.map((t) => (
                                <SelectItem key={t} value={t}>
                                  {FIELD_TYPE_META[t].label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2 sm:items-end">
                        {field.type !== "radio" && field.type !== "checkbox" ? (
                          <div className="space-y-1.5">
                            <Label
                              htmlFor={`ph-${field.id}`}
                              className="text-xs"
                            >
                              Placeholder (Optional)
                            </Label>
                            <Input
                              id={`ph-${field.id}`}
                              value={field.placeholder ?? ""}
                              onChange={(e) =>
                                updateField(field.id, (f) => ({
                                  ...f,
                                  placeholder: e.target.value,
                                }))
                              }
                              placeholder="Helper text shown inside input"
                            />
                          </div>
                        ) : (
                          <div className="text-xs text-muted-foreground">
                            Field key:{" "}
                            <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px]">
                              {field.name}
                            </code>
                          </div>
                        )}

                        <div className="flex items-center justify-between rounded-lg border bg-background px-3 py-2">
                          <Label
                            htmlFor={`req-${field.id}`}
                            className="text-xs font-medium"
                          >
                            Mandatory Field
                          </Label>
                          <Switch
                            id={`req-${field.id}`}
                            checked={field.required}
                            onCheckedChange={(checked) =>
                              updateField(field.id, (f) => ({
                                ...f,
                                required: checked,
                              }))
                            }
                          />
                        </div>
                      </div>

                      {field.type !== "radio" && field.type !== "checkbox" && (
                        <p className="text-[11px] text-muted-foreground">
                          Field key:{" "}
                          <code className="rounded bg-muted px-1.5 py-0.5 font-mono">
                            {field.name}
                          </code>
                        </p>
                      )}

                      {/* Custom Validation Rules for text / number, or File Upload info */}
                      {(field.type === "short_text" ||
                        field.type === "long_text") && (
                        <div className="grid gap-3 rounded-lg border bg-background p-3 sm:grid-cols-2">
                          <div className="space-y-1.5">
                            <Label
                              htmlFor={`minlen-${field.id}`}
                              className="text-xs"
                            >
                              Min Length (Optional)
                            </Label>
                            <Input
                              id={`minlen-${field.id}`}
                              type="number"
                              min={0}
                              max={5000}
                              placeholder="e.g., 3"
                              value={field.validation?.minLength ?? ""}
                              onChange={(e) => {
                                const val =
                                  e.target.value === ""
                                    ? undefined
                                    : Number.parseInt(e.target.value, 10);
                                updateField(field.id, (f) => ({
                                  ...f,
                                  validation: {
                                    ...f.validation,
                                    minLength:
                                      val !== undefined && Number.isFinite(val)
                                        ? val
                                        : undefined,
                                  },
                                }));
                              }}
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label
                              htmlFor={`maxlen-${field.id}`}
                              className="text-xs"
                            >
                              Max Length (Optional)
                            </Label>
                            <Input
                              id={`maxlen-${field.id}`}
                              type="number"
                              min={1}
                              max={5000}
                              placeholder="e.g., 200"
                              value={field.validation?.maxLength ?? ""}
                              onChange={(e) => {
                                const val =
                                  e.target.value === ""
                                    ? undefined
                                    : Number.parseInt(e.target.value, 10);
                                updateField(field.id, (f) => ({
                                  ...f,
                                  validation: {
                                    ...f.validation,
                                    maxLength:
                                      val !== undefined && Number.isFinite(val)
                                        ? val
                                        : undefined,
                                  },
                                }));
                              }}
                            />
                          </div>
                        </div>
                      )}

                      {field.type === "number" && (
                        <div className="grid gap-3 rounded-lg border bg-background p-3 sm:grid-cols-2">
                          <div className="space-y-1.5">
                            <Label
                              htmlFor={`minval-${field.id}`}
                              className="text-xs"
                            >
                              Minimum Value (Optional)
                            </Label>
                            <Input
                              id={`minval-${field.id}`}
                              type="number"
                              placeholder="e.g., 1"
                              value={field.validation?.min ?? ""}
                              onChange={(e) => {
                                const val =
                                  e.target.value === ""
                                    ? undefined
                                    : Number(e.target.value);
                                updateField(field.id, (f) => ({
                                  ...f,
                                  validation: {
                                    ...f.validation,
                                    min:
                                      val !== undefined && Number.isFinite(val)
                                        ? val
                                        : undefined,
                                  },
                                }));
                              }}
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label
                              htmlFor={`maxval-${field.id}`}
                              className="text-xs"
                            >
                              Maximum Value (Optional)
                            </Label>
                            <Input
                              id={`maxval-${field.id}`}
                              type="number"
                              placeholder="e.g., 100"
                              value={field.validation?.max ?? ""}
                              onChange={(e) => {
                                const val =
                                  e.target.value === ""
                                    ? undefined
                                    : Number(e.target.value);
                                updateField(field.id, (f) => ({
                                  ...f,
                                  validation: {
                                    ...f.validation,
                                    max:
                                      val !== undefined && Number.isFinite(val)
                                        ? val
                                        : undefined,
                                  },
                                }));
                              }}
                            />
                          </div>
                        </div>
                      )}

                      {field.type === "file" && (
                        <p className="rounded-lg border border-dashed bg-background px-3 py-2 text-xs text-muted-foreground">
                          Attendees can upload a PDF, PNG, JPG, or WebP document
                          (up to 5 MB). Saved files appear in the participant
                          details view.
                        </p>
                      )}

                      {/* Options Manager for dropdown / radio / checkbox */}
                      {needsOptions && (
                        <div className="space-y-2 rounded-lg border bg-background p-3">
                          <div className="flex items-center justify-between">
                            <Label className="text-xs font-semibold">
                              Options ({field.options.length})
                            </Label>
                            <Button
                              type="button"
                              variant="outline"
                              size="xs"
                              onClick={() =>
                                updateField(field.id, (f) => ({
                                  ...f,
                                  options: [
                                    ...f.options,
                                    `Option ${f.options.length + 1}`,
                                  ],
                                }))
                              }
                              className="gap-1"
                            >
                              <Plus className="size-3" />
                              Add Option
                            </Button>
                          </div>

                          {field.options.length === 0 ? (
                            <p className="text-xs text-destructive">
                              Add at least one option for this field.
                            </p>
                          ) : (
                            <div className="space-y-2">
                              {field.options.map((opt, optIdx) => (
                                <div
                                  key={`${field.id}-opt-${optIdx}`}
                                  className="flex gap-2"
                                >
                                  <Input
                                    value={opt}
                                    placeholder={`Option ${optIdx + 1}`}
                                    onChange={(e) => {
                                      const nextOptions = [...field.options];
                                      nextOptions[optIdx] = e.target.value;
                                      updateField(field.id, (f) => ({
                                        ...f,
                                        options: nextOptions,
                                      }));
                                    }}
                                  />
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon-sm"
                                    aria-label="Remove option"
                                    disabled={field.options.length <= 1}
                                    onClick={() =>
                                      updateField(field.id, (f) => ({
                                        ...f,
                                        options: f.options.filter(
                                          (_, i) => i !== optIdx
                                        ),
                                      }))
                                    }
                                    className="shrink-0 text-muted-foreground hover:text-destructive"
                                  >
                                    <Trash2 className="size-3.5" />
                                  </Button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </CardContent>
      </Card>
    </div>
  );

  const previewPanel = (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2 border-b pb-4">
        <div>
          <CardTitle className="text-base">Live Form Preview</CardTitle>
          <CardDescription>
            Submit with sample values to test validation rules live.
          </CardDescription>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="xs"
          onClick={() => setPreviewResetKey((k) => k + 1)}
          className="gap-1 text-muted-foreground"
        >
          <RotateCcw className="size-3" />
          Reset
        </Button>
      </CardHeader>

      <CardContent className="pt-5">
        <DynamicRegistrationForm
          key={previewResetKey}
          fields={fields}
          isPreview
          submitLabel="Test Registration Form"
        />
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-5">
      {/* Top Toolbar */}
      <div className="sticky top-16 z-20 flex flex-col gap-3 rounded-xl border bg-background/95 p-4 shadow-xs backdrop-blur-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-1">
          <Link
            href={`/dashboard/events/${eventId}`}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
            Back to Event
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="truncate text-lg font-semibold tracking-tight sm:text-xl">
              {eventName} — Registration Form Builder
            </h2>
            {hasUnsavedChanges ? (
              <Badge
                variant="outline"
                className="border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400"
              >
                Unsaved changes
              </Badge>
            ) : isDefault ? (
              <Badge variant="secondary" className="gap-1">
                <Sparkles className="size-3" />
                Default fields
              </Badge>
            ) : (
              <Badge
                variant="outline"
                className="border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
              >
                Saved
              </Badge>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            onClick={handleSave}
            disabled={isSaving}
            className="gap-1.5"
          >
            {isSaving ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="size-4" />
                Save Changes
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Mobile View Switcher */}
      <div className="flex rounded-lg border bg-background p-1 lg:hidden">
        <button
          type="button"
          onClick={() => setMobilePanel("editor")}
          className={cn(
            "flex-1 rounded-md py-1.5 text-xs font-semibold transition-colors",
            mobilePanel === "editor"
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground"
          )}
        >
          Form Editor
        </button>
        <button
          type="button"
          onClick={() => setMobilePanel("preview")}
          className={cn(
            "flex-1 rounded-md py-1.5 text-xs font-semibold transition-colors",
            mobilePanel === "preview"
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground"
          )}
        >
          Live Preview
        </button>
      </div>

      {/* Split-Screen Desktop Layout */}
      <div className="grid items-start gap-6 lg:grid-cols-12">
        <div
          className={cn(
            "lg:col-span-7",
            mobilePanel === "preview" && "hidden lg:block"
          )}
        >
          {editorPanel}
        </div>

        <div
          className={cn(
            "lg:sticky lg:top-36 lg:col-span-5",
            mobilePanel === "editor" && "hidden lg:block"
          )}
        >
          {previewPanel}
        </div>
      </div>
    </div>
  );
}
