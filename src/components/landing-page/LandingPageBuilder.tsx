"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  GripVertical,
  Loader2,
  Monitor,
  Palette,
  PenLine,
  Plus,
  Save,
  Smartphone,
  Sparkles,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { BuilderImageUploader } from "@/components/landing-page/BuilderImageUploader";
import { EventLandingPageRenderer } from "@/components/landing-page/EventLandingPageRenderer";
import { SectionEditorForm } from "@/components/landing-page/SectionEditorForm";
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  BACKGROUND_PRESETS,
  createDefaultSection,
  PRIMARY_COLOR_PRESETS,
  SECTION_TYPE_META,
} from "@/lib/landing-page-defaults";
import { landingPageConfigSchema } from "@/lib/validations/landing-page";
import { cn } from "cn";
import type { FormFieldConfig } from "@/types/form";
import type {
  LandingPageConfig,
  LandingPageEventContext,
  LandingPageFontFamily,
  LandingPageSection,
  LandingPageSectionType,
  LandingPageTemplate,
} from "@/types/landing-page";
import type { RegistrationAvailability } from "@/types/tickets";

interface LandingPageBuilderProps {
  event: LandingPageEventContext;
  initialConfig: LandingPageConfig;
  initialIsDefault: boolean;
  formFields: FormFieldConfig[];
  availability: RegistrationAvailability;
}

const SECTION_TYPES = Object.keys(
  SECTION_TYPE_META
) as LandingPageSectionType[];

const FONT_OPTIONS: Array<{
  value: LandingPageFontFamily;
  label: string;
  sampleClass: string;
}> = [
  { value: "sans", label: "Modern Sans", sampleClass: "font-sans" },
  { value: "serif", label: "Editorial Serif", sampleClass: "font-serif" },
  { value: "mono", label: "Tech Mono", sampleClass: "font-mono" },
];

export function LandingPageBuilder({
  event,
  initialConfig,
  initialIsDefault,
  formFields,
  availability,
}: LandingPageBuilderProps) {
  const router = useRouter();

  const [config, setConfig] = useState<LandingPageConfig>(initialConfig);
  const [savedSnapshot, setSavedSnapshot] = useState<string>(() =>
    JSON.stringify(initialConfig)
  );
  const [isDefault, setIsDefault] = useState(initialIsDefault);

  const [expandedSectionId, setExpandedSectionId] = useState<string | null>(
    initialConfig.sections[0]?.id ?? null
  );
  const [isFullPreview, setIsFullPreview] = useState(false);
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "mobile">(
    "desktop"
  );
  const [mobilePanel, setMobilePanel] = useState<"editor" | "preview">("editor");

  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const hasUnsavedChanges = JSON.stringify(config) !== savedSnapshot;

  function addSection(type: LandingPageSectionType) {
    const newSection = createDefaultSection(type, event);
    setConfig((prev) => ({
      ...prev,
      sections: [...prev.sections, newSection],
    }));
    setExpandedSectionId(newSection.id);
    toast.success(`Added "${SECTION_TYPE_META[type].label}" section`);
  }

  function reorderSection(fromIndex: number, toIndex: number) {
    if (
      fromIndex === toIndex ||
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= config.sections.length ||
      toIndex >= config.sections.length
    ) {
      return;
    }

    setConfig((prev) => {
      const next = [...prev.sections];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return { ...prev, sections: next };
    });
  }

  function moveSection(index: number, direction: -1 | 1) {
    reorderSection(index, index + direction);
  }

  function removeSection(id: string) {
    setConfig((prev) => ({
      ...prev,
      sections: prev.sections.filter((s) => s.id !== id),
    }));
    if (expandedSectionId === id) {
      setExpandedSectionId(null);
    }
  }

  function updateSection(updated: LandingPageSection) {
    setConfig((prev) => ({
      ...prev,
      sections: prev.sections.map((s) => (s.id === updated.id ? updated : s)),
    }));
  }

  async function handleSave() {
    if (isSaving) return;
    setSaveError(null);

    const parsed = landingPageConfigSchema.safeParse(config);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      const message = firstIssue
        ? `${firstIssue.message}`
        : "Please check your landing page fields for validation errors.";
      setSaveError(message);
      toast.error(message);
      return;
    }

    setIsSaving(true);
    try {
      const response = await fetch(`/api/events/${event.id}/landing-page`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });

      const payload = (await response.json()) as {
        config?: LandingPageConfig;
        error?: string;
        issues?: Array<{ path: string; message: string }>;
      };

      if (!response.ok || !payload.config) {
        const message =
          payload.issues?.[0]?.message ??
          payload.error ??
          "Failed to save landing page.";
        setSaveError(message);
        toast.error(message);
        return;
      }

      setConfig(payload.config);
      setSavedSnapshot(JSON.stringify(payload.config));
      setIsDefault(false);
      toast.success("Landing page saved!");
      router.refresh();
    } catch {
      const msg = "Network error while saving landing page.";
      setSaveError(msg);
      toast.error(msg);
    } finally {
      setIsSaving(false);
    }
  }

  const editorPanel = (
    <div className="space-y-4">
      {saveError && (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertTitle>Validation or save error</AlertTitle>
          <AlertDescription>{saveError}</AlertDescription>
        </Alert>
      )}

      <Tabs defaultValue="content" className="w-full space-y-4">
        <TabsList className="w-full grid grid-cols-2">
          <TabsTrigger value="content" className="gap-1.5">
            <PenLine className="size-3.5" />
            Content &amp; Sections
          </TabsTrigger>
          <TabsTrigger value="appearance" className="gap-1.5">
            <Palette className="size-3.5" />
            Appearance &amp; Template
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: Content & Sections */}
        <TabsContent value="content" className="space-y-5">
          {/* Hero Editor Card */}
          <Card>
            <CardHeader className="border-b pb-3">
              <CardTitle className="text-base">Hero Banner &amp; CTA</CardTitle>
              <CardDescription>
                Customize the top headline, tagline, banner image, and button.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 pt-4">
              <div className="space-y-1.5">
                <Label htmlFor="hero-heading" className="text-xs">
                  Hero Heading *
                </Label>
                <Input
                  id="hero-heading"
                  value={config.hero.heading}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      hero: { ...prev.hero, heading: e.target.value },
                    }))
                  }
                  placeholder="Event title"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="hero-subheading" className="text-xs">
                  Subheading / Tagline
                </Label>
                <Input
                  id="hero-subheading"
                  value={config.hero.subheading}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      hero: { ...prev.hero, subheading: e.target.value },
                    }))
                  }
                  placeholder="Hosted by your organization..."
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="hero-cta" className="text-xs">
                  CTA Button Text *
                </Label>
                <Input
                  id="hero-cta"
                  value={config.hero.ctaText}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      hero: { ...prev.hero, ctaText: e.target.value },
                    }))
                  }
                  placeholder="Register Now"
                />
              </div>

              <BuilderImageUploader
                label="Hero Banner Image"
                kind="banner"
                value={config.hero.bannerUrl}
                onChange={(url) =>
                  setConfig((prev) => ({
                    ...prev,
                    hero: { ...prev.hero, bannerUrl: url },
                  }))
                }
              />
            </CardContent>
          </Card>

          {/* Section Manager Card */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2 border-b pb-3">
              <div>
                <CardTitle className="text-base">Page Sections</CardTitle>
                <CardDescription>
                  Add, remove, edit, and reorder sections below.
                </CardDescription>
              </div>

              <DropdownMenu>
                <DropdownMenuTrigger className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-medium text-primary-foreground shadow-xs transition-opacity hover:opacity-90">
                  <Plus className="size-3.5" />
                  Add Section
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-64">
                  <DropdownMenuGroup>
                    <DropdownMenuLabel>Choose a section type</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    {SECTION_TYPES.map((type) => (
                      <DropdownMenuItem
                        key={type}
                        onClick={() => addSection(type)}
                        className="flex flex-col items-start gap-0.5 py-2"
                      >
                        <span className="text-xs font-semibold">
                          {SECTION_TYPE_META[type].label}
                        </span>
                        <span className="text-[11px] text-muted-foreground">
                          {SECTION_TYPE_META[type].description}
                        </span>
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuGroup>
                </DropdownMenuContent>
              </DropdownMenu>
            </CardHeader>

            <CardContent className="space-y-3 pt-4">
              {config.sections.length === 0 ? (
                <div className="rounded-lg border border-dashed bg-muted/20 p-6 text-center text-xs text-muted-foreground">
                  No sections yet. Click &ldquo;Add Section&rdquo; above to add
                  About, Schedule, Speakers, Sponsors, Venue, FAQs, or Contact.
                </div>
              ) : (
                config.sections.map((section, index) => {
                  const isExpanded = expandedSectionId === section.id;
                  const meta = SECTION_TYPE_META[section.type];

                  const isDragging = draggedIndex === index;
                  const isDropTarget =
                    dragOverIndex === index &&
                    draggedIndex !== null &&
                    draggedIndex !== index;

                  return (
                    <div
                      key={section.id}
                      onDragOver={(e) => {
                        e.preventDefault();
                        if (draggedIndex !== null && dragOverIndex !== index) {
                          setDragOverIndex(index);
                        }
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        if (draggedIndex !== null) {
                          reorderSection(draggedIndex, index);
                        }
                        setDraggedIndex(null);
                        setDragOverIndex(null);
                      }}
                      className={cn(
                        "overflow-hidden rounded-xl border bg-background transition-all",
                        isDragging && "opacity-50",
                        isDropTarget &&
                          "border-primary ring-2 ring-primary/30 bg-primary/[0.02]"
                      )}
                    >
                      <div
                        draggable
                        onDragStart={(e) => {
                          setDraggedIndex(index);
                          e.dataTransfer.effectAllowed = "move";
                          e.dataTransfer.setData("text/plain", section.id);
                        }}
                        onDragEnd={() => {
                          setDraggedIndex(null);
                          setDragOverIndex(null);
                        }}
                        className="flex items-center justify-between gap-2 px-3 py-2.5"
                      >
                        <span
                          title="Drag to reorder section"
                          aria-label="Drag handle"
                          className="cursor-grab text-muted-foreground hover:text-foreground active:cursor-grabbing"
                        >
                          <GripVertical className="size-4" />
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedSectionId(isExpanded ? null : section.id)
                          }
                          className="flex min-w-0 flex-1 items-center gap-2 text-left"
                        >
                          <Badge
                            variant="secondary"
                            className="shrink-0 text-[10px] uppercase"
                          >
                            {section.type}
                          </Badge>
                          <span
                            className={cn(
                              "truncate text-sm font-medium",
                              !section.enabled &&
                                "text-muted-foreground line-through"
                            )}
                          >
                            {section.title || meta.label}
                          </span>
                        </button>

                        <div className="flex shrink-0 items-center gap-0.5">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            aria-label="Move section up"
                            disabled={index === 0}
                            onClick={() => moveSection(index, -1)}
                          >
                            <ArrowUp className="size-3.5" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            aria-label="Move section down"
                            disabled={index === config.sections.length - 1}
                            onClick={() => moveSection(index, 1)}
                          >
                            <ArrowDown className="size-3.5" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            aria-label={
                              section.enabled
                                ? "Hide section"
                                : "Show section"
                            }
                            onClick={() =>
                              updateSection({
                                ...section,
                                enabled: !section.enabled,
                              })
                            }
                          >
                            {section.enabled ? (
                              <Eye className="size-3.5 text-emerald-600" />
                            ) : (
                              <EyeOff className="size-3.5 text-muted-foreground" />
                            )}
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            aria-label="Delete section"
                            onClick={() => removeSection(section.id)}
                            className="text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            aria-label={
                              isExpanded ? "Collapse editor" : "Expand editor"
                            }
                            onClick={() =>
                              setExpandedSectionId(
                                isExpanded ? null : section.id
                              )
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

                      {isExpanded && (
                        <SectionEditorForm
                          section={section}
                          onChange={updateSection}
                        />
                      )}
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 2: Appearance & Template */}
        <TabsContent value="appearance" className="space-y-5">
          {/* Template Picker */}
          <Card>
            <CardHeader className="border-b pb-3">
              <CardTitle className="text-base">Layout Template</CardTitle>
              <CardDescription>
                Choose how your hero and section headings are framed.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3 pt-4 sm:grid-cols-3">
              {(
                [
                  {
                    id: "modern",
                    name: "Modern Full-Bleed",
                    desc: "Immersive dark-scrimmed hero banner with floating metadata pills.",
                  },
                  {
                    id: "classic",
                    name: "Classic Split Card",
                    desc: "Balanced editorial layout pairing crisp typography beside a framed visual.",
                  },
                  {
                    id: "minimal",
                    name: "Minimal Editorial",
                    desc: "Centered typographic hero, clean hairline dividers, and focused hierarchy.",
                  },
                ] as Array<{
                  id: LandingPageTemplate;
                  name: string;
                  desc: string;
                }>
              ).map((tpl) => {
                const selected = config.template === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() =>
                      setConfig((prev) => ({ ...prev, template: tpl.id }))
                    }
                    className={cn(
                      "flex flex-col items-start gap-2 rounded-xl border p-3.5 text-left transition-all",
                      selected
                        ? "border-primary bg-primary/[0.04] ring-2 ring-primary/20"
                        : "hover:bg-muted/40"
                    )}
                  >
                    <div className="w-full overflow-hidden rounded-md border bg-muted/40 p-2">
                      {tpl.id === "modern" ? (
                        <div className="space-y-1.5">
                          <div className="h-8 rounded bg-zinc-900 p-1.5">
                            <div className="h-2 w-12 rounded bg-white/80" />
                          </div>
                          <div className="grid grid-cols-2 gap-1">
                            <div className="h-4 rounded bg-background" />
                            <div className="h-4 rounded bg-background" />
                          </div>
                        </div>
                      ) : tpl.id === "classic" ? (
                        <div className="space-y-1.5">
                          <div className="grid grid-cols-2 gap-1.5">
                            <div className="space-y-1 rounded bg-background p-1.5">
                              <div className="h-2 w-10 rounded bg-foreground/70" />
                              <div className="h-1.5 w-8 rounded bg-muted-foreground/40" />
                            </div>
                            <div className="h-8 rounded bg-primary/20" />
                          </div>
                          <div className="h-4 rounded bg-background" />
                        </div>
                      ) : (
                        <div className="space-y-1.5">
                          <div className="flex flex-col items-center gap-1 rounded bg-background p-1.5">
                            <div className="h-1.5 w-8 rounded-full bg-primary/50" />
                            <div className="h-2 w-14 rounded bg-foreground/80" />
                            <div className="h-2 w-10 rounded-full bg-primary/30" />
                          </div>
                          <div className="h-px w-full bg-border" />
                          <div className="h-3 rounded bg-background/70" />
                        </div>
                      )}
                    </div>

                    <div>
                      <p className="text-sm font-semibold">{tpl.name}</p>
                      <p className="text-xs leading-snug text-muted-foreground">
                        {tpl.desc}
                      </p>
                    </div>
                  </button>
                );
              })}
            </CardContent>
          </Card>

          {/* Colors & Theme */}
          <Card>
            <CardHeader className="border-b pb-3">
              <CardTitle className="text-base">Colors &amp; Surface</CardTitle>
              <CardDescription>
                Pick an accent color and background surface theme.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5 pt-4">
              <div className="space-y-2">
                <Label className="text-xs">Primary Accent Color</Label>
                <div className="flex flex-wrap items-center gap-2">
                  {PRIMARY_COLOR_PRESETS.map((preset) => {
                    const active =
                      config.theme.primaryColor.toLowerCase() ===
                      preset.value.toLowerCase();
                    return (
                      <button
                        key={preset.value}
                        type="button"
                        title={preset.name}
                        aria-label={`Select ${preset.name}`}
                        onClick={() =>
                          setConfig((prev) => ({
                            ...prev,
                            theme: { ...prev.theme, primaryColor: preset.value },
                          }))
                        }
                        className={cn(
                          "size-7 rounded-full border transition-transform hover:scale-105",
                          active && "ring-2 ring-foreground ring-offset-2"
                        )}
                        style={{ backgroundColor: preset.value }}
                      />
                    );
                  })}

                  <div className="ml-auto flex items-center gap-2">
                    <input
                      type="color"
                      aria-label="Custom accent color picker"
                      value={config.theme.primaryColor}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          theme: { ...prev.theme, primaryColor: e.target.value },
                        }))
                      }
                      className="size-8 cursor-pointer rounded border bg-transparent p-0.5"
                    />
                    <Input
                      value={config.theme.primaryColor}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          theme: { ...prev.theme, primaryColor: e.target.value },
                        }))
                      }
                      className="w-24 font-mono text-xs"
                      maxLength={7}
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-xs">Background Theme</Label>
                <div className="grid grid-cols-3 gap-2.5">
                  {BACKGROUND_PRESETS.map((bg) => {
                    const active =
                      config.theme.backgroundColor.toLowerCase() ===
                      bg.value.toLowerCase();
                    return (
                      <button
                        key={bg.value}
                        type="button"
                        onClick={() =>
                          setConfig((prev) => ({
                            ...prev,
                            theme: { ...prev.theme, backgroundColor: bg.value },
                          }))
                        }
                        className={cn(
                          "flex flex-col items-center gap-1.5 rounded-xl border p-3 text-xs font-medium transition-all",
                          bg.previewClass,
                          active && "ring-2 ring-primary ring-offset-1"
                        )}
                      >
                        <span className="size-4 rounded-full border border-current/20" />
                        {bg.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-xs">Font Family</Label>
                <div className="grid grid-cols-3 gap-2.5">
                  {FONT_OPTIONS.map((font) => {
                    const active = config.theme.fontFamily === font.value;
                    return (
                      <button
                        key={font.value}
                        type="button"
                        onClick={() =>
                          setConfig((prev) => ({
                            ...prev,
                            theme: { ...prev.theme, fontFamily: font.value },
                          }))
                        }
                        className={cn(
                          "flex flex-col items-center gap-1 rounded-xl border p-3 text-center transition-all",
                          active
                            ? "border-primary bg-primary/[0.04] ring-2 ring-primary/20"
                            : "hover:bg-muted/40"
                        )}
                      >
                        <span className={cn("text-lg font-bold", font.sampleClass)}>
                          Aa
                        </span>
                        <span className="text-xs font-medium">{font.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );

  const previewFrame = (
    <div className="flex flex-col overflow-hidden rounded-xl border bg-background shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-muted/50 px-3.5 py-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-rose-400" />
            <span className="size-2.5 rounded-full bg-amber-400" />
            <span className="size-2.5 rounded-full bg-emerald-400" />
          </div>
          <span className="truncate rounded-md border bg-background px-2.5 py-0.5 font-mono text-[11px] text-muted-foreground">
            {`/event/${event.slug}`}
          </span>
        </div>

        <div className="flex items-center gap-1 rounded-lg border bg-background p-0.5">
          <button
            type="button"
            onClick={() => setPreviewDevice("desktop")}
            aria-label="Desktop preview"
            className={cn(
              "inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors",
              previewDevice === "desktop"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Monitor className="size-3.5" />
            Desktop
          </button>
          <button
            type="button"
            onClick={() => setPreviewDevice("mobile")}
            aria-label="Mobile preview"
            className={cn(
              "inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors",
              previewDevice === "mobile"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Smartphone className="size-3.5" />
            Mobile
          </button>
        </div>
      </div>

      <div className="max-h-[calc(100vh-14rem)] overflow-y-auto bg-muted/30 p-2 sm:p-4">
        <div
          className={cn(
            "mx-auto overflow-hidden rounded-lg border shadow-xs transition-all duration-200",
            previewDevice === "mobile" ? "max-w-[390px]" : "w-full"
          )}
        >
          <EventLandingPageRenderer
            event={event}
            config={config}
            formFields={formFields}
            availability={availability}
            isPreview
          />
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-5">
      {/* Top Toolbar */}
      <div className="sticky top-16 z-20 flex flex-col gap-3 rounded-xl border bg-background/95 p-4 shadow-xs backdrop-blur-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-1">
          <Link
            href={`/dashboard/events/${event.id}`}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
            Back to Event
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="truncate text-lg font-semibold tracking-tight sm:text-xl">
              {event.name} — Landing Page Builder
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
                Starter draft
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

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setIsFullPreview((prev) => !prev)}
            className="gap-1.5"
          >
            {isFullPreview ? (
              <>
                <PenLine className="size-4" />
                Back to Editor
              </>
            ) : (
              <>
                <Eye className="size-4" />
                Full Preview
              </>
            )}
          </Button>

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

      {/* Main Workspace */}
      {isFullPreview ? (
        previewFrame
      ) : (
        <>
          {/* Mobile/Tablet View Switcher */}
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
              Editor Controls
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

          <div className="grid items-start gap-6 lg:grid-cols-12">
            <div
              className={cn(
                "lg:col-span-5",
                mobilePanel === "preview" && "hidden lg:block"
              )}
            >
              {editorPanel}
            </div>

            <div
              className={cn(
                "lg:sticky lg:top-36 lg:col-span-7",
                mobilePanel === "editor" && "hidden lg:block"
              )}
            >
              {previewFrame}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
