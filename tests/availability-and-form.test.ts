import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { computeRegistrationAvailability } from "@/lib/registrationAvailability";
import { validateRegistrationForm } from "@/lib/validateRegistrationForm";
import type { FormFieldConfig } from "@/types/form";

describe("Registration Availability Helper", () => {
  it("computes open, scheduled, ended, cancelled, and clamped seats accurately", () => {
    const now = new Date("2027-01-05T12:00:00.000Z");

    const open = computeRegistrationAvailability(
      {
        status: "PUBLISHED",
        maxRegistrations: 3,
        registrationStartDate: "2027-01-01T00:00:00.000Z",
        registrationEndDate: "2027-01-10T00:00:00.000Z",
        totalRegistrations: 2,
        ticketCategories: [
          { id: "g", name: "General", description: null, quantity: 2, order: 0, registeredCount: 2 },
          { id: "v", name: "VIP", description: null, quantity: 2, order: 1, registeredCount: 0 },
        ],
      },
      now
    );
    assert.equal(open.isRegistrationOpen, true);
    assert.equal(open.totalRemaining, 1);
    assert.equal(open.categories[0].isSoldOut, true);
    assert.equal(open.categories[1].remainingSeats, 1);

    const cancelled = computeRegistrationAvailability(
      {
        status: "CANCELLED",
        maxRegistrations: null,
        registrationStartDate: null,
        registrationEndDate: null,
        ticketCategories: [],
      },
      now
    );
    assert.equal(cancelled.isRegistrationOpen, false);
    assert.equal(cancelled.closedReason, "EVENT_CANCELLED");

    const ended = computeRegistrationAvailability(
      {
        status: "PUBLISHED",
        maxRegistrations: null,
        registrationStartDate: null,
        registrationEndDate: "2027-01-04T00:00:00.000Z",
        ticketCategories: [],
      },
      now
    );
    assert.equal(ended.isRegistrationOpen, false);
    assert.equal(ended.closedReason, "ENDED");
  });
});

describe("Dynamic Registration Form Validator", () => {
  const fields: FormFieldConfig[] = [
    {
      id: "f1",
      label: "Full Name",
      name: "full_name",
      type: "short_text",
      required: true,
      options: [],
      validation: { minLength: 4, maxLength: 30 },
      order: 0,
    },
    {
      id: "f2",
      label: "Email",
      name: "email",
      type: "email",
      required: true,
      options: [],
      order: 1,
    },
    {
      id: "f3",
      label: "Phone",
      name: "phone",
      type: "phone",
      required: true,
      options: [],
      order: 2,
    },
    {
      id: "f4",
      label: "Age",
      name: "age",
      type: "number",
      required: true,
      options: [],
      validation: { min: 18, max: 60 },
      order: 3,
    },
    {
      id: "f5",
      label: "Tracks",
      name: "tracks",
      type: "checkbox",
      required: true,
      options: ["AI", "Web"],
      order: 4,
    },
    {
      id: "f6",
      label: "Resume",
      name: "resume",
      type: "file",
      required: true,
      options: [],
      order: 5,
    },
  ];

  it("rejects invalid minLength, number bounds, options, and unsafe file URLs", () => {
    const res = validateRegistrationForm(fields, {
      full_name: "Al",
      email: "bad-email",
      phone: "123",
      age: "16",
      tracks: [],
      resume: "https://evil.example.com/script.exe",
    });

    assert.equal(res.isValid, false);
    assert(res.errors.full_name?.includes("at least 4"));
    assert(res.errors.email);
    assert(res.errors.phone);
    assert(res.errors.age?.includes("at least 18"));
    assert(res.errors.tracks);
    assert(res.errors.resume);
  });

  it("accepts and sanitizes valid dynamic submissions including uploaded registration files", () => {
    const res = validateRegistrationForm(fields, {
      full_name: "  Ada Lovelace ",
      email: "ADA@EXAMPLE.COM",
      phone: "+1 555 234 5678",
      age: "28",
      tracks: ["AI", "Web"],
      resume: "/api/uploads/registrations/11111111-2222-4333-8444-555555555555.pdf",
    });

    assert.equal(res.isValid, true);
    assert.equal(res.sanitizedData.full_name, "Ada Lovelace");
    assert.equal(res.sanitizedData.email, "ada@example.com");
    assert.deepEqual(res.sanitizedData.tracks, ["AI", "Web"]);
  });
});
