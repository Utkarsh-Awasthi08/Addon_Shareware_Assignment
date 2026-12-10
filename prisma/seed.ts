import { EventStatus, PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

function addDaysUtc(base: Date, days: number): Date {
  const result = new Date(base);
  result.setUTCDate(result.getUTCDate() + days);
  return result;
}

function atUtcTime(day: Date, hours: number, minutes: number): Date {
  return new Date(
    Date.UTC(
      day.getUTCFullYear(),
      day.getUTCMonth(),
      day.getUTCDate(),
      hours,
      minutes,
      0,
      0
    )
  );
}

async function seedAdmin() {
  const email = (
    process.env.ADMIN_EMAIL?.trim() || "admin@eventcraft.local"
  ).toLowerCase();
  const password = process.env.ADMIN_PASSWORD?.trim() || "Admin@12345";
  const name = process.env.ADMIN_NAME?.trim() || "Platform Admin";

  if (password.length < 8) {
    throw new Error("ADMIN_PASSWORD must be at least 8 characters long.");
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const admin = await prisma.admin.upsert({
    where: { email },
    update: {
      name,
      passwordHash,
    },
    create: {
      name,
      email,
      passwordHash,
    },
    select: {
      id: true,
      name: true,
      email: true,
    },
  });

  console.log(`Seeded platform admin: ${admin.email} (id: ${admin.id})`);
  return admin;
}

async function seedDemoOrganizationAndEvent() {
  const orgEmail = (
    process.env.DEMO_ORG_EMAIL?.trim() || "demo@techsociety.org"
  ).toLowerCase();
  const orgPassword = process.env.DEMO_ORG_PASSWORD?.trim() || "DemoOrg@12345";
  const orgName = process.env.DEMO_ORG_NAME?.trim() || "Tech Society";

  if (orgPassword.length < 8) {
    throw new Error("DEMO_ORG_PASSWORD must be at least 8 characters long.");
  }

  const orgPasswordHash = await bcrypt.hash(orgPassword, 12);

  const org = await prisma.organization.upsert({
    where: { email: orgEmail },
    update: {
      name: orgName,
      passwordHash: orgPasswordHash,
      isActive: true,
    },
    create: {
      name: orgName,
      email: orgEmail,
      phone: "+91 98765 43210",
      passwordHash: orgPasswordHash,
      description:
        "Student-led engineering community hosting annual conferences, hands-on workshops, and hackathons.",
      isActive: true,
    },
    select: {
      id: true,
      name: true,
      email: true,
    },
  });

  console.log(`Seeded demo organization: ${org.email} (id: ${org.id})`);

  const now = new Date();
  const eventDay = addDaysUtc(now, 45);
  const eventDate = atUtcTime(eventDay, 0, 0);
  const startTime = atUtcTime(eventDay, 9, 30);
  const endTime = atUtcTime(eventDay, 17, 30);
  const registrationStartDate = addDaysUtc(now, -2);
  const registrationEndDate = atUtcTime(eventDay, 8, 30);

  const formFields = [
    {
      id: "fld_full_name",
      label: "Full Name",
      name: "full_name",
      type: "short_text",
      placeholder: "Enter your full name",
      required: true,
      options: [],
      validation: { minLength: 2, maxLength: 80 },
      order: 0,
    },
    {
      id: "fld_email",
      label: "Email",
      name: "email",
      type: "email",
      placeholder: "you@example.com",
      required: true,
      options: [],
      order: 1,
    },
    {
      id: "fld_phone",
      label: "Phone",
      name: "phone",
      type: "phone",
      placeholder: "+91 98765 43210",
      required: true,
      options: [],
      order: 2,
    },
    {
      id: "fld_college",
      label: "College / Organization",
      name: "college_organization",
      type: "short_text",
      placeholder: "e.g., IIT Delhi or Acme Tech",
      required: true,
      options: [],
      validation: { minLength: 2, maxLength: 120 },
      order: 3,
    },
    {
      id: "fld_track",
      label: "Preferred Track",
      name: "preferred_track",
      type: "dropdown",
      placeholder: "Select a session track",
      required: true,
      options: [
        "AI & Machine Learning",
        "Cloud & Distributed Systems",
        "Full-Stack Product Engineering",
      ],
      order: 4,
    },
    {
      id: "fld_workshops",
      label: "Hands-on Workshops",
      name: "hands_on_workshops",
      type: "checkbox",
      required: false,
      options: [
        "Morning System Design Lab",
        "Afternoon LLM Deployment Workshop",
      ],
      order: 5,
    },
  ];

  const landingPageConfig = {
    template: "modern",
    theme: {
      primaryColor: "#2563eb",
      backgroundColor: "#ffffff",
      fontFamily: "sans",
    },
    hero: {
      heading: "TechFest 2027: AI & Cloud Engineering Summit",
      subheading:
        "A full-day developer summit featuring architecture deep-dives, live engineering workshops, and builder networking.",
      bannerUrl: null,
      ctaText: "Reserve Your Free Seat",
    },
    sections: [
      {
        id: "sec_about",
        type: "about",
        enabled: true,
        title: "About the Summit",
        data: {
          description:
            "Join engineers, students, and technical founders for an interactive day of practical engineering talks, live coding sessions, and community mentorship.",
          highlights: [
            "6 practitioner talks across AI, cloud infrastructure, and web platforms",
            "Two interactive coding labs with take-home reference repositories",
            "Verified digital ticket pass with instant QR check-in",
          ],
        },
      },
      {
        id: "sec_schedule",
        type: "schedule",
        enabled: true,
        title: "Event Schedule",
        data: {
          items: [
            {
              id: "sch_1",
              time: "09:30 AM",
              title: "Registration & Morning Coffee",
              description: "Check in with your QR ticket and meet fellow builders.",
            },
            {
              id: "sch_2",
              time: "10:15 AM",
              title: "Keynote: Designing Resilient Multi-Tenant Systems",
              description:
                "Practical database isolation, transactions, and zero-downtime migrations.",
            },
            {
              id: "sch_3",
              time: "01:30 PM",
              title: "Hands-on LLM & Cloud Deployment Labs",
              description:
                "Guided afternoon breakout workshops across three tracks.",
            },
          ],
        },
      },
      {
        id: "sec_speakers",
        type: "speakers",
        enabled: true,
        title: "Featured Speakers",
        data: {
          items: [
            {
              id: "spk_1",
              name: "Ananya Verma",
              role: "Principal Systems Architect",
              bio: "Leads high-throughput Postgres and distributed backend infrastructure teams.",
              imageUrl: null,
            },
            {
              id: "spk_2",
              name: "Rohan Kulkarni",
              role: "Staff AI Platform Engineer",
              bio: "Builds evaluation pipelines and low-latency inference gateways in production.",
              imageUrl: null,
            },
          ],
        },
      },
      {
        id: "sec_venue",
        type: "venue",
        enabled: true,
        title: "Venue & Check-in",
        data: {
          venueName: "Main Innovation Auditorium",
          addressOrLink: "Tech Park Campus, Gate 2, Bengaluru",
          notes:
            "Doors open at 09:00 AM. Carry your digital QR registration ticket on your phone.",
          mapUrl: "",
        },
      },
      {
        id: "sec_faqs",
        type: "faqs",
        enabled: true,
        title: "Frequently Asked Questions",
        data: {
          items: [
            {
              id: "faq_1",
              question: "Is there any registration fee?",
              answer:
                "No. All ticket categories for TechFest 2027 are completely free, subject to available seat capacity.",
            },
            {
              id: "faq_2",
              question: "Can I attend workshops with a Student Pass?",
              answer:
                "Yes, every registered pass grants access to all main tracks and selected workshops.",
            },
          ],
        },
      },
      {
        id: "sec_contact",
        type: "contact",
        enabled: true,
        title: "Contact Organizers",
        data: {
          email: "events@techsociety.org",
          phone: "+91 98765 43210",
          websiteUrl: "",
          note: "Reach out for accessibility requests or student group inquiries.",
        },
      },
    ],
  };

  const eventSlug = "techfest-2027";
  const event = await prisma.event.upsert({
    where: { slug: eventSlug },
    update: {
      organizationId: org.id,
      date: eventDate,
      startTime,
      endTime,
      registrationStartDate,
      registrationEndDate,
      status: EventStatus.PUBLISHED,
      isTakenDown: false,
      takedownReason: null,
    },
    create: {
      organizationId: org.id,
      name: "TechFest 2027: AI & Cloud Summit",
      slug: eventSlug,
      description:
        "A full-day community engineering summit featuring system architecture keynotes, live AI/Cloud workshops, and builder networking.",
      category: "Conference",
      date: eventDate,
      startTime,
      endTime,
      isOnline: false,
      venue: "Main Innovation Auditorium, Tech Park Campus, Bengaluru",
      organizerName: org.name,
      contactEmail: "events@techsociety.org",
      contactPhone: "+91 98765 43210",
      bannerUrl: null,
      logoUrl: null,
      galleryUrls: [],
      promoVideoUrl: null,
      landingPageConfig,
      formFields,
      maxRegistrations: 150,
      registrationStartDate,
      registrationEndDate,
      status: EventStatus.PUBLISHED,
      isTakenDown: false,
    },
    select: {
      id: true,
      slug: true,
      name: true,
    },
  });

  const ticketSpecs = [
    {
      name: "General Admission",
      description: "Full access to keynotes, sessions, and networking booths.",
      quantity: 100,
      order: 0,
    },
    {
      name: "Student Pass",
      description: "Reserved seats for students with valid college ID.",
      quantity: 35,
      order: 1,
    },
    {
      name: "VIP Access",
      description: "Priority front-row seating and speaker lounge access.",
      quantity: 15,
      order: 2,
    },
  ];

  const categoriesByName = new Map<string, { id: string; name: string }>();
  for (const spec of ticketSpecs) {
    const existing = await prisma.ticketCategory.findFirst({
      where: { eventId: event.id, name: spec.name },
      select: { id: true, name: true },
    });

    const saved = existing
      ? await prisma.ticketCategory.update({
          where: { id: existing.id },
          data: {
            description: spec.description,
            quantity: spec.quantity,
            order: spec.order,
          },
          select: { id: true, name: true },
        })
      : await prisma.ticketCategory.create({
          data: {
            eventId: event.id,
            name: spec.name,
            description: spec.description,
            quantity: spec.quantity,
            order: spec.order,
          },
          select: { id: true, name: true },
        });

    categoriesByName.set(saved.name, saved);
  }

  const sampleRegistrations = [
    {
      registrationCode: "REG-DEMO01",
      categoryName: "General Admission",
      participantName: "Aarav Sharma",
      participantEmail: "aarav.sharma@example.com",
      participantPhone: "+91 98111 22334",
      college: "Acme Cloud Systems",
      track: "Cloud & Distributed Systems",
      workshops: ["Morning System Design Lab"],
      createdAt: addDaysUtc(now, -2),
    },
    {
      registrationCode: "REG-DEMO02",
      categoryName: "Student Pass",
      participantName: "Meera Nair",
      participantEmail: "meera.nair@example.edu",
      participantPhone: "+91 98222 33445",
      college: "NIT Surathkal",
      track: "AI & Machine Learning",
      workshops: [
        "Morning System Design Lab",
        "Afternoon LLM Deployment Workshop",
      ],
      createdAt: addDaysUtc(now, -1),
    },
    {
      registrationCode: "REG-DEMO03",
      categoryName: "VIP Access",
      participantName: "Kabir Malhotra",
      participantEmail: "kabir.malhotra@example.com",
      participantPhone: "+91 98333 44556",
      college: "Vertex Labs",
      track: "Full-Stack Product Engineering",
      workshops: ["Afternoon LLM Deployment Workshop"],
      createdAt: now,
    },
  ];

  for (const sample of sampleRegistrations) {
    const category = categoriesByName.get(sample.categoryName);
    const values: Record<string, string | string[]> = {
      full_name: sample.participantName,
      email: sample.participantEmail,
      phone: sample.participantPhone,
      college_organization: sample.college,
      preferred_track: sample.track,
      hands_on_workshops: sample.workshops,
    };

    const formData = {
      entries: formFields.map((field) => ({
        fieldId: field.id,
        name: field.name,
        label: field.label,
        type: field.type,
        value: values[field.name] ?? "",
      })),
      values,
    };

    await prisma.registration.upsert({
      where: { registrationCode: sample.registrationCode },
      update: {
        eventId: event.id,
        ticketCategoryId: category?.id ?? null,
        ticketCategoryName: category?.name ?? sample.categoryName,
        participantName: sample.participantName,
        participantEmail: sample.participantEmail,
        participantPhone: sample.participantPhone,
        formData,
      },
      create: {
        registrationCode: sample.registrationCode,
        eventId: event.id,
        ticketCategoryId: category?.id ?? null,
        ticketCategoryName: category?.name ?? sample.categoryName,
        participantName: sample.participantName,
        participantEmail: sample.participantEmail,
        participantPhone: sample.participantPhone,
        formData,
        createdAt: sample.createdAt,
      },
    });
  }

  console.log(
    `Seeded sample event: /event/${event.slug} (${ticketSpecs.length} ticket tiers, ${sampleRegistrations.length} registrations)`
  );
}

async function main() {
  await seedAdmin();
  await seedDemoOrganizationAndEvent();
}

main()
  .catch((error) => {
    console.error("Prisma seed failed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
