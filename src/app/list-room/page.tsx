import type { Metadata } from "next";
import { OwnerApplicationForm } from "@/components/forms";

export const metadata: Metadata = {
  title: "List your room",
  description: "Share your property details with Roomito and our team will be in touch.",
};

export default function ListRoomPage() {
  return (
    <main className="form-page">
      <div className="container">
        <header className="form-page-header">
          <span className="eyebrow">For room owners</span>
          <h1>Tell us about your <em>space.</em></h1>
          <p>Share the property details and photographs you would like our team to see. Your name and phone number are never displayed publicly.</p>
        </header>
        <section className="form-card" aria-label="Property application">
          <OwnerApplicationForm />
        </section>
      </div>
    </main>
  );
}
