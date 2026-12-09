import type { Metadata } from "next";
import { RegisterForm } from "@/components/auth/register-form";

export const metadata: Metadata = {
  title: "Register Organization",
  description:
    "Create your EventCraft organization account to publish event pages and collect registrations.",
};

export default function RegisterPage() {
  return <RegisterForm />;
}
