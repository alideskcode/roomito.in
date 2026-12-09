import type { Metadata } from "next";
import { RenterApplicationForm } from "@/components/forms";

export const metadata: Metadata = {
  title: "Find a room",
  description: "Tell Roomito what you are looking for and our team will be in touch.",
};

export default function FindRoomPage() {
  return (
    <main className="form-page">
      <div className="container">
        <header className="form-page-header">
          <span className="eyebrow">Find your next place</span>
          <h1>A room that fits <em>your life.</em></h1>
          <p>Share a few details about what you need. A Roomito team member will contact you to help with your search.</p>
        </header>
        <section className="form-card" aria-label="Renter application">
          <RenterApplicationForm />
        </section>
      </div>
    </main>
  );
}
