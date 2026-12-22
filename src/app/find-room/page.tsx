import type { Metadata } from "next";
import { RenterApplicationForm } from "@/components/forms";
import { PropertyCard } from "@/components/property-card";
import { rooms } from "@/data/rooms";

export const metadata: Metadata = {
  title: "Find a room",
  description: "Tell Roomito what you are looking for and our team will be in touch.",
};

export default function FindRoomPage() {
  return (
    <main className="form-page">
      <div className="container">
        <section className="explore-section" aria-labelledby="explore-title">
          <header className="form-page-header">
            <span className="eyebrow">Explore Rooms</span>
            <h1>Available rooms in <em>Dehradun.</em></h1>
            <p>View the current Roomito listing and contact our team directly about the room that fits you.</p>
          </header>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-5">
            {rooms.filter((room) => room.available).map((room) => <PropertyCard key={room.listingId} room={room} />)}
          </div>
        </section>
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
