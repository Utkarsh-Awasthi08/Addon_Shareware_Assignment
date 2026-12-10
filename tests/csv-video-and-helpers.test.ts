import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildParticipantsCsv, escapeCsvCell } from "@/lib/csv";
import {
  buildStoredFormData,
  extractParticipantSummary,
  generateRegistrationCode,
  parseStoredFormEntries,
} from "@/lib/registrationHelpers";
import { getVideoEmbedInfo } from "@/lib/video-embed";
import type { FormFieldConfig } from "@/types/form";

describe("CSV Escaping & Dynamic Columns", () => {
  it("escapes quotes, commas, and newlines per RFC 4180", () => {
    assert.equal(escapeCsvCell('Acme, "Global" Labs'), '"Acme, ""Global"" Labs"');
    assert.equal(escapeCsvCell("Line 1\nLine 2"), '"Line 1\nLine 2"');
    assert.equal(escapeCsvCell(["A", "B"]), "A; B");
  });

  it("includes standard columns followed by every dynamic form field", () => {
    const fields: FormFieldConfig[] = [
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
        label: "Company",
        name: "company",
        type: "short_text",
        required: false,
        options: [],
        order: 1,
      },
    ];

    const csv = buildParticipantsCsv(
      [
        {
          id: "reg_1",
          registrationCode: "REG-ABC123",
          participantName: "Alice",
          participantEmail: "alice@example.com",
          participantPhone: "+15551112222",
          ticketCategoryId: "cat_1",
          ticketCategoryName: "VIP",
          createdAt: "2027-01-01T12:00:00.000Z",
          entries: [
            { fieldId: "f1", name: "full_name", label: "Full Name", type: "short_text", value: "Alice" },
            { fieldId: "f2", name: "company", label: "Company", type: "short_text", value: 'Acme, "Corp"' },
          ],
          values: { full_name: "Alice", company: 'Acme, "Corp"' },
        },
      ],
      fields
    );

    const lines = csv.split("\r\n");
    assert.equal(lines.length, 2);
    assert.equal(
      lines[0],
      "Registration ID,Registered At,Ticket Category,Name,Email,Phone,Full Name,Company"
    );
    assert(lines[1].includes('"Acme, ""Corp"""'));
  });
});

describe("Promotional Video Embed Helper", () => {
  it("converts YouTube and Vimeo links to safe embed URLs", () => {
    const yt = getVideoEmbedInfo("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
    assert.equal(yt?.type, "iframe");
    if (yt?.type === "iframe") {
      assert.equal(yt.embedUrl, "https://www.youtube.com/embed/dQw4w9WgXcQ");
    }

    const vimeo = getVideoEmbedInfo("https://vimeo.com/76979871");
    assert.equal(vimeo?.type, "iframe");
    if (vimeo?.type === "iframe") {
      assert.equal(vimeo.embedUrl, "https://player.vimeo.com/video/76979871");
    }

    assert.equal(getVideoEmbedInfo("javascript:alert(1)"), null);
  });
});

describe("Registration Helpers", () => {
  it("generates readable REG codes and extracts participant summaries cleanly", () => {
    const code = generateRegistrationCode();
    assert.match(code, /^REG-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{6}$/);

    const fields: FormFieldConfig[] = [
      { id: "1", label: "Full Name", name: "full_name", type: "short_text", required: true, options: [], order: 0 },
      { id: "2", label: "Email", name: "email", type: "email", required: true, options: [], order: 1 },
      { id: "3", label: "Phone", name: "phone", type: "phone", required: true, options: [], order: 2 },
    ];
    const summary = extractParticipantSummary(fields, {
      full_name: "Jane Doe",
      email: "jane@example.com",
      phone: "+15559876543",
    });
    assert.deepEqual(summary, {
      participantName: "Jane Doe",
      participantEmail: "jane@example.com",
      participantPhone: "+15559876543",
    });

    const stored = buildStoredFormData(fields, {
      full_name: "Jane Doe",
      email: "jane@example.com",
      phone: "+15559876543",
    });
    const parsedEntries = parseStoredFormEntries(stored);
    assert.equal(parsedEntries.length, 3);
  });
});
