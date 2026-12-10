"use client";

import { Plus, Trash2 } from "lucide-react";
import { BuilderImageUploader } from "@/components/landing-page/BuilderImageUploader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { createSectionId } from "@/lib/landing-page-defaults";
import type { LandingPageSection } from "@/types/landing-page";

interface SectionEditorFormProps {
  section: LandingPageSection;
  onChange: (updated: LandingPageSection) => void;
}

export function SectionEditorForm({
  section,
  onChange,
}: SectionEditorFormProps) {
  function updateTitle(title: string) {
    onChange({ ...section, title });
  }

  function updateEnabled(enabled: boolean) {
    onChange({ ...section, enabled });
  }

  return (
    <div className="space-y-4 border-t bg-muted/15 p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex-1 space-y-1.5">
          <Label htmlFor={`sec-title-${section.id}`} className="text-xs">
            Section Heading
          </Label>
          <Input
            id={`sec-title-${section.id}`}
            value={section.title}
            onChange={(e) => updateTitle(e.target.value)}
            placeholder="Section title"
          />
        </div>

        <div className="flex items-center gap-2 pb-1">
          <Switch
            id={`sec-enabled-${section.id}`}
            checked={section.enabled}
            onCheckedChange={updateEnabled}
          />
          <Label
            htmlFor={`sec-enabled-${section.id}`}
            className="text-xs text-muted-foreground"
          >
            {section.enabled ? "Visible on page" : "Hidden"}
          </Label>
        </div>
      </div>

      {section.type === "about" && (
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor={`about-desc-${section.id}`} className="text-xs">
              Description
            </Label>
            <Textarea
              id={`about-desc-${section.id}`}
              rows={4}
              value={section.data.description}
              onChange={(e) =>
                onChange({
                  ...section,
                  data: { ...section.data, description: e.target.value },
                })
              }
              placeholder="Share the story, goals, and key details of your event..."
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-xs">Event Highlights</Label>
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={() =>
                  onChange({
                    ...section,
                    data: {
                      ...section.data,
                      highlights: [...section.data.highlights, ""],
                    },
                  })
                }
                className="gap-1"
              >
                <Plus className="size-3" />
                Add highlight
              </Button>
            </div>

            {section.data.highlights.length === 0 && (
              <p className="text-xs italic text-muted-foreground">
                No highlights added yet.
              </p>
            )}

            <div className="space-y-2">
              {section.data.highlights.map((hl, idx) => (
                <div key={`${section.id}-hl-${idx}`} className="flex gap-2">
                  <Input
                    value={hl}
                    placeholder={`Highlight #${idx + 1}`}
                    onChange={(e) => {
                      const next = [...section.data.highlights];
                      next[idx] = e.target.value;
                      onChange({
                        ...section,
                        data: { ...section.data, highlights: next },
                      });
                    }}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Remove highlight"
                    onClick={() => {
                      const next = section.data.highlights.filter(
                        (_, i) => i !== idx
                      );
                      onChange({
                        ...section,
                        data: { ...section.data, highlights: next },
                      });
                    }}
                    className="shrink-0 text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {section.type === "schedule" && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label className="text-xs">Schedule Sessions</Label>
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={() =>
                onChange({
                  ...section,
                  data: {
                    items: [
                      ...section.data.items,
                      {
                        id: createSectionId("sched"),
                        time: "11:00 AM",
                        title: "New Session",
                        description: "",
                      },
                    ],
                  },
                })
              }
              className="gap-1"
            >
              <Plus className="size-3" />
              Add session
            </Button>
          </div>

          {section.data.items.map((item, idx) => (
            <div
              key={item.id}
              className="space-y-2.5 rounded-lg border bg-background p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-muted-foreground">
                  Session #{idx + 1}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={() =>
                    onChange({
                      ...section,
                      data: {
                        items: section.data.items.filter(
                          (x) => x.id !== item.id
                        ),
                      },
                    })
                  }
                  className="text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-3">
                <Input
                  value={item.time}
                  placeholder="Time (e.g. 10:00 AM)"
                  onChange={(e) => {
                    const next = section.data.items.map((x) =>
                      x.id === item.id ? { ...x, time: e.target.value } : x
                    );
                    onChange({ ...section, data: { items: next } });
                  }}
                />
                <Input
                  className="sm:col-span-2"
                  value={item.title}
                  placeholder="Session title *"
                  onChange={(e) => {
                    const next = section.data.items.map((x) =>
                      x.id === item.id ? { ...x, title: e.target.value } : x
                    );
                    onChange({ ...section, data: { items: next } });
                  }}
                />
              </div>

              <Textarea
                rows={2}
                value={item.description}
                placeholder="Brief session summary (optional)"
                onChange={(e) => {
                  const next = section.data.items.map((x) =>
                    x.id === item.id
                      ? { ...x, description: e.target.value }
                      : x
                  );
                  onChange({ ...section, data: { items: next } });
                }}
              />
            </div>
          ))}
        </div>
      )}

      {section.type === "speakers" && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label className="text-xs">Speakers &amp; Guests</Label>
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={() =>
                onChange({
                  ...section,
                  data: {
                    items: [
                      ...section.data.items,
                      {
                        id: createSectionId("spk"),
                        name: "Guest Speaker",
                        role: "Keynote Speaker",
                        bio: "",
                        imageUrl: null,
                      },
                    ],
                  },
                })
              }
              className="gap-1"
            >
              <Plus className="size-3" />
              Add speaker
            </Button>
          </div>

          {section.data.items.map((speaker, idx) => (
            <div
              key={speaker.id}
              className="space-y-3 rounded-lg border bg-background p-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-muted-foreground">
                  Speaker #{idx + 1}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={() =>
                    onChange({
                      ...section,
                      data: {
                        items: section.data.items.filter(
                          (x) => x.id !== speaker.id
                        ),
                      },
                    })
                  }
                  className="text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                <Input
                  value={speaker.name}
                  placeholder="Full name *"
                  onChange={(e) => {
                    const next = section.data.items.map((x) =>
                      x.id === speaker.id ? { ...x, name: e.target.value } : x
                    );
                    onChange({ ...section, data: { items: next } });
                  }}
                />
                <Input
                  value={speaker.role}
                  placeholder="Role / Organization"
                  onChange={(e) => {
                    const next = section.data.items.map((x) =>
                      x.id === speaker.id ? { ...x, role: e.target.value } : x
                    );
                    onChange({ ...section, data: { items: next } });
                  }}
                />
              </div>

              <Textarea
                rows={2}
                value={speaker.bio}
                placeholder="Short speaker bio"
                onChange={(e) => {
                  const next = section.data.items.map((x) =>
                    x.id === speaker.id ? { ...x, bio: e.target.value } : x
                  );
                  onChange({ ...section, data: { items: next } });
                }}
              />

              <BuilderImageUploader
                label="Speaker Photo"
                kind="speaker"
                value={speaker.imageUrl}
                previewClassName="size-20 rounded-full"
                onChange={(url) => {
                  const next = section.data.items.map((x) =>
                    x.id === speaker.id ? { ...x, imageUrl: url } : x
                  );
                  onChange({ ...section, data: { items: next } });
                }}
              />
            </div>
          ))}
        </div>
      )}

      {section.type === "sponsors" && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label className="text-xs">Sponsors &amp; Partners</Label>
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={() =>
                onChange({
                  ...section,
                  data: {
                    items: [
                      ...section.data.items,
                      {
                        id: createSectionId("spn"),
                        name: "Partner Name",
                        tier: "Gold Sponsor",
                        logoUrl: null,
                        websiteUrl: "",
                      },
                    ],
                  },
                })
              }
              className="gap-1"
            >
              <Plus className="size-3" />
              Add sponsor
            </Button>
          </div>

          {section.data.items.map((sponsor, idx) => (
            <div
              key={sponsor.id}
              className="space-y-3 rounded-lg border bg-background p-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-muted-foreground">
                  Sponsor #{idx + 1}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={() =>
                    onChange({
                      ...section,
                      data: {
                        items: section.data.items.filter(
                          (x) => x.id !== sponsor.id
                        ),
                      },
                    })
                  }
                  className="text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                <Input
                  value={sponsor.name}
                  placeholder="Sponsor name *"
                  onChange={(e) => {
                    const next = section.data.items.map((x) =>
                      x.id === sponsor.id ? { ...x, name: e.target.value } : x
                    );
                    onChange({ ...section, data: { items: next } });
                  }}
                />
                <Input
                  value={sponsor.tier}
                  placeholder="Tier (e.g., Gold, Community)"
                  onChange={(e) => {
                    const next = section.data.items.map((x) =>
                      x.id === sponsor.id ? { ...x, tier: e.target.value } : x
                    );
                    onChange({ ...section, data: { items: next } });
                  }}
                />
              </div>

              <Input
                type="url"
                value={sponsor.websiteUrl}
                placeholder="Website URL (https://...)"
                onChange={(e) => {
                  const next = section.data.items.map((x) =>
                    x.id === sponsor.id
                      ? { ...x, websiteUrl: e.target.value }
                      : x
                  );
                  onChange({ ...section, data: { items: next } });
                }}
              />

              <BuilderImageUploader
                label="Sponsor Logo"
                kind="sponsor"
                value={sponsor.logoUrl}
                previewClassName="h-20 w-40"
                onChange={(url) => {
                  const next = section.data.items.map((x) =>
                    x.id === sponsor.id ? { ...x, logoUrl: url } : x
                  );
                  onChange({ ...section, data: { items: next } });
                }}
              />
            </div>
          ))}
        </div>
      )}

      {section.type === "venue" && (
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label className="text-xs">Venue Name / Platform</Label>
            <Input
              value={section.data.venueName}
              placeholder="e.g., Main Auditorium or Zoom Live"
              onChange={(e) =>
                onChange({
                  ...section,
                  data: { ...section.data, venueName: e.target.value },
                })
              }
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">Address or Joining Details</Label>
            <Input
              value={section.data.addressOrLink}
              placeholder="Full street address or online link info"
              onChange={(e) =>
                onChange({
                  ...section,
                  data: { ...section.data, addressOrLink: e.target.value },
                })
              }
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">Directions / Arrival Notes</Label>
            <Textarea
              rows={2}
              value={section.data.notes}
              placeholder="Parking, entry gate, or check-in instructions..."
              onChange={(e) =>
                onChange({
                  ...section,
                  data: { ...section.data, notes: e.target.value },
                })
              }
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">Google Maps URL (Optional)</Label>
            <Input
              type="url"
              value={section.data.mapUrl}
              placeholder="https://maps.google.com/..."
              onChange={(e) =>
                onChange({
                  ...section,
                  data: { ...section.data, mapUrl: e.target.value },
                })
              }
            />
          </div>
        </div>
      )}

      {section.type === "faqs" && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label className="text-xs">FAQ Items</Label>
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={() =>
                onChange({
                  ...section,
                  data: {
                    items: [
                      ...section.data.items,
                      {
                        id: createSectionId("faq"),
                        question: "New question?",
                        answer: "Answer goes here.",
                      },
                    ],
                  },
                })
              }
              className="gap-1"
            >
              <Plus className="size-3" />
              Add FAQ
            </Button>
          </div>

          {section.data.items.map((faq, idx) => (
            <div
              key={faq.id}
              className="space-y-2.5 rounded-lg border bg-background p-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-muted-foreground">
                  Question #{idx + 1}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={() =>
                    onChange({
                      ...section,
                      data: {
                        items: section.data.items.filter(
                          (x) => x.id !== faq.id
                        ),
                      },
                    })
                  }
                  className="text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>

              <Input
                value={faq.question}
                placeholder="Question *"
                onChange={(e) => {
                  const next = section.data.items.map((x) =>
                    x.id === faq.id ? { ...x, question: e.target.value } : x
                  );
                  onChange({ ...section, data: { items: next } });
                }}
              />

              <Textarea
                rows={2}
                value={faq.answer}
                placeholder="Answer *"
                onChange={(e) => {
                  const next = section.data.items.map((x) =>
                    x.id === faq.id ? { ...x, answer: e.target.value } : x
                  );
                  onChange({ ...section, data: { items: next } });
                }}
              />
            </div>
          ))}
        </div>
      )}

      {section.type === "contact" && (
        <div className="space-y-3">
          <div className="grid gap-2.5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label className="text-xs">Contact Email</Label>
              <Input
                type="email"
                value={section.data.email}
                placeholder="events@org.com"
                onChange={(e) =>
                  onChange({
                    ...section,
                    data: { ...section.data, email: e.target.value },
                  })
                }
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Contact Phone</Label>
              <Input
                type="tel"
                value={section.data.phone}
                placeholder="+91 98765 43210"
                onChange={(e) =>
                  onChange({
                    ...section,
                    data: { ...section.data, phone: e.target.value },
                  })
                }
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">Website / Social URL (Optional)</Label>
            <Input
              type="url"
              value={section.data.websiteUrl}
              placeholder="https://organization.org"
              onChange={(e) =>
                onChange({
                  ...section,
                  data: { ...section.data, websiteUrl: e.target.value },
                })
              }
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">Custom Note</Label>
            <Textarea
              rows={2}
              value={section.data.note}
              placeholder="Support hours or special instructions..."
              onChange={(e) =>
                onChange({
                  ...section,
                  data: { ...section.data, note: e.target.value },
                })
              }
            />
          </div>
        </div>
      )}
    </div>
  );
}
