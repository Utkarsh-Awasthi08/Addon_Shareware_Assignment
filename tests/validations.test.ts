import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  createEventSchema,
  updateEventStatusSchema,
} from "@/lib/validations/event";
import { formConfigPayloadSchema } from "@/lib/validations/form";
import { landingPageConfigSchema } from "@/lib/validations/landing-page";
import { ticketsConfigPayloadSchema } from "@/lib/validations/tickets";

describe("Event & Publishing Schemas", () => {
  it("validates valid event inputs and enforces endTime > startTime", () => {
    const valid = createEventSchema.safeParse({
      name: "TechFest 2027",
      category: "Conference",
      description: "An annual multi-track technology conference for builders.",
      date: "2027-05-15",
      startTime: "09:30",
      endTime: "17:00",
      isOnline: false,
      venue: "Main Auditorium",
      organizerName: "Tech Society",
      contactEmail: "team@techsociety.org",
    });
    assert.equal(valid.success, true);

    const invalidTime = createEventSchema.safeParse({
      name: "TechFest 2027",
      category: "Conference",
      description: "An annual multi-track technology conference for builders.",
      date: "2027-05-15",
      startTime: "17:00",
      endTime: "09:30",
      isOnline: false,
      venue: "Main Auditorium",
      organizerName: "Tech Society",
      contactEmail: "team@techsociety.org",
    });
    assert.equal(invalidTime.success, false);
  });

  it("supports PUBLISHED, DRAFT, CLOSED, and CANCELLED statuses plus safe slugs", () => {
    for (const status of ["DRAFT", "PUBLISHED", "CLOSED", "CANCELLED"] as const) {
      const parsed = updateEventStatusSchema.safeParse({
        status,
        slug: "techfest-2027",
      });
      assert.equal(parsed.success, true);
    }

    const badSlug = updateEventStatusSchema.safeParse({
      status: "PUBLISHED",
      slug: "Invalid Slug!",
    });
    assert.equal(badSlug.success, false);
  });
});

describe("Ticket & Capacity Schema", () => {
  it("rejects category seat sums exceeding maxRegistrations", () => {
    const res = ticketsConfigPayloadSchema.safeParse({
      maxRegistrations: 3,
      registrationStartDate: null,
      registrationEndDate: null,
      ticketCategories: [
        { name: "General", quantity: 2, order: 0 },
        { name: "VIP", quantity: 2, order: 1 },
      ],
    });
    assert.equal(res.success, false);
    assert(res.error.issues[0]?.message.includes("cannot exceed"));
  });

  it("accepts valid categories within maxRegistrations and enforces date window order", () => {
    const ok = ticketsConfigPayloadSchema.safeParse({
      maxRegistrations: 3,
      registrationStartDate: "2027-01-01T10:00:00.000Z",
      registrationEndDate: "2027-01-10T10:00:00.000Z",
      ticketCategories: [
        { name: "General", quantity: 2, order: 0 },
        { name: "VIP", quantity: 1, order: 1 },
      ],
    });
    assert.equal(ok.success, true);

    const badDates = ticketsConfigPayloadSchema.safeParse({
      maxRegistrations: 10,
      registrationStartDate: "2027-01-10T10:00:00.000Z",
      registrationEndDate: "2027-01-01T10:00:00.000Z",
      ticketCategories: [],
    });
    assert.equal(badDates.success, false);
  });
});

describe("Dynamic Form & Landing Page Schemas", () => {
  it("validates option requirements and custom validation bounds", () => {
    const invalidMinMax = formConfigPayloadSchema.safeParse({
      fields: [
        {
          id: "f1",
          label: "Age",
          name: "age",
          type: "number",
          required: true,
          options: [],
          validation: { min: 50, max: 18 },
          order: 0,
        },
      ],
    });
    assert.equal(invalidMinMax.success, false);

    const validForm = formConfigPayloadSchema.safeParse({
      fields: [
        {
          id: "f1",
          label: "Full Name",
          name: "full_name",
          type: "short_text",
          required: true,
          options: [],
          validation: { minLength: 3, maxLength: 80 },
          order: 0,
        },
        {
          id: "f2",
          label: "Resume",
          name: "resume",
          type: "file",
          required: false,
          options: [],
          order: 1,
        },
      ],
    });
    assert.equal(validForm.success, true);

    const duplicateLabelForm = formConfigPayloadSchema.safeParse({
      fields: [
        {
          id: "f1",
          label: "Full Name",
          name: "full_name",
          type: "short_text",
          required: true,
          options: [],
          order: 0,
        },
        {
          id: "f2",
          label: " full name ",
          name: "full_name_2",
          type: "short_text",
          required: true,
          options: [],
          order: 1,
        },
      ],
    });
    assert.equal(duplicateLabelForm.success, false);
    assert(duplicateLabelForm.error.issues[0]?.message.includes("already added"));
  });

  it("accepts modern, classic, and minimal landing page templates", () => {
    for (const template of ["modern", "classic", "minimal"] as const) {
      const parsed = landingPageConfigSchema.safeParse({
        template,
        theme: {
          primaryColor: "#2563eb",
          backgroundColor: "#ffffff",
          fontFamily: "sans",
        },
        hero: {
          heading: "TechFest 2027",
          subheading: "Join us live",
          bannerUrl: null,
          ctaText: "Register Now",
        },
        sections: [],
      });
      assert.equal(parsed.success, true);
    }
  });
});
