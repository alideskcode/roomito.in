import Image from "next/image";
import Link from "next/link";
import { ArrowDownRight, ArrowRight, ShieldCheck } from "lucide-react";
import { rooms } from "@/data/rooms";
import { PropertyCard } from "@/components/property-card";

const heroPhoto = "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1600&q=85";
const detailPhoto = "https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1300&q=85";

export default function HomePage() {
  return (
    <main>
      <section className="hero">
        <div className="container">
          <div className="hero-layout">
            <div className="hero-copy">
              <span className="eyebrow">A more thoughtful way to rent</span>
              <h1>Find a place to feel <em>at home.</em></h1>
              <p>Roomito brings people looking for a room together with the people who have one to share. Simple, personal, and built around a real conversation.</p>
              <div className="hero-actions">
                <Link className="button button-primary" href="/find-room">Find a room <ArrowRight aria-hidden="true" /></Link>
                <Link className="button button-outline" href="/list-room">List your room <ArrowRight aria-hidden="true" /></Link>
              </div>
              <div className="hero-note"><ShieldCheck size={16} aria-hidden="true" /> Your enquiry goes directly to the Roomito team.</div>
            </div>
            <div className="hero-photo">
              <Image src={heroPhoto} alt="Warm, sunlit living room with calm natural tones" fill priority sizes="(max-width: 700px) 100vw, 58vw" unoptimized />
              <div className="photo-caption"><b>A room of your own</b>Start with what matters to you.</div>
            </div>
          </div>
          <div className="hero-bottom"><span>Roomito — find your next place, simply.</span><span>Find a room · List a room</span></div>
        </div>
      </section>

      <section className="available-section" aria-labelledby="available-title">
        <div className="container">
          <div className="section-heading">
            <span className="eyebrow">Available Rooms</span>
            <h2 id="available-title">Find a space that <em>feels like yours.</em></h2>
            <p>Explore available rooms near Graphic Era University and connect directly with the Roomito team.</p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-5">
            {rooms.filter((room) => room.available).map((room) => <PropertyCard key={room.listingId} room={room} />)}
          </div>
        </div>
      </section>

      <section className="services" aria-labelledby="services-title">
        <div className="container">
          <div className="section-heading">
            <span className="eyebrow">Two simple ways to begin</span>
            <h2 id="services-title">What brings you <em>here?</em></h2>
            <p>Tell us what you are looking for, or share a room you have available. Our team will take it from there.</p>
          </div>
          <div className="service-grid">
            <Link href="/find-room" className="service-card">
              <div className="service-top"><span className="service-index">01</span><ArrowDownRight size={20} aria-hidden="true" /></div>
              <div><h3>Find a room</h3><p>Share your preferred location, room type, and budget. We’ll be in touch with options that fit.</p><span className="service-link">Send a renter enquiry <ArrowRight size={15} aria-hidden="true" /></span></div>
            </Link>
            <Link href="/list-room" className="service-card">
              <div className="service-top"><span className="service-index">02</span><ArrowDownRight size={20} aria-hidden="true" /></div>
              <div><h3>List your room</h3><p>Tell us about your property and add a few photographs. Our team will contact you about the next steps.</p><span className="service-link">Share your property <ArrowRight size={15} aria-hidden="true" /></span></div>
            </Link>
          </div>
        </div>
      </section>

      <section className="how-section" id="how-it-works" aria-labelledby="how-title">
        <div className="container how-layout">
          <div className="how-intro">
            <span className="eyebrow">How Roomito works</span>
            <h2 id="how-title">A good match starts with a <em>conversation.</em></h2>
            <p>No accounts, complicated searches, or public listings to sort through. Just tell us what you need and our team will follow up.</p>
          </div>
          <div className="steps">
            <article className="step"><span className="step-number">01</span><div><h3>Share the details</h3><p>Send your requirements or property information through a short form.</p></div></article>
            <article className="step"><span className="step-number">02</span><div><h3>Our team receives it</h3><p>Your enquiry is forwarded privately to Roomito so we can understand what you need.</p></div></article>
            <article className="step"><span className="step-number">03</span><div><h3>We’ll be in touch</h3><p>A Roomito team member will contact you using the phone number you provide.</p></div></article>
          </div>
        </div>
      </section>

      <section className="about-section" id="about" aria-labelledby="about-title">
        <div className="container about-layout">
          <div className="about-photo">
            <Image src={detailPhoto} alt="Quiet, thoughtfully furnished room with natural textures" fill sizes="(max-width: 700px) 100vw, 50vw" unoptimized />
          </div>
          <div className="about-copy">
            <span className="eyebrow">A little about us</span>
            <h2 id="about-title">Finding a place. <em>Made simpler.</em></h2>
            <p>Roomito is a Dehradun-based digital rental platform built to simplify the way people discover and rent accommodation. We connect students, working professionals, and room seekers with property owners, offering access to PGs, hostels, and rooms for rent.</p>
            <p>We believe finding a place to live should be simple, transparent, and hassle-free. Through our digital platform and personalized rental assistance, we help individuals find accommodation that matches their lifestyle, requirements, and budget.</p>

            <div className="about-details">
              <div>
                <h3>Our Mission</h3>
                <p>To simplify the rental experience by bridging the gap between room seekers and property owners through technology, transparency, and reliable assistance.</p>
              </div>
              <div>
                <h3>Our Vision</h3>
                <p>To build a trusted rental ecosystem where finding the right accommodation is effortless, accessible, and convenient for everyone.</p>
              </div>
              <div>
                <h3>What We Offer</h3>
                <ul>
                  <li>Easy room, PG, and hostel discovery.</li>
                  <li>Personalized rental assistance.</li>
                  <li>Connections with property owners and managers.</li>
                  <li>Accommodation near universities and key locations across Dehradun.</li>
                  <li>A convenient and transparent rental experience.</li>
                </ul>
              </div>
              <div className="founder-card">
                <h3>Meet Our Founder</h3>
                <strong>Syed Ali Mohammad</strong>
                <span>Founder &amp; CEO, Roomito</span>
                <p>Roomito was founded with a simple vision: to transform the traditional room-finding experience into a smarter, more connected digital journey. By combining technology with local rental expertise, Roomito aims to make accommodation discovery easier for everyone.</p>
              </div>
            </div>
            <p className="about-tagline">Roomito — More than a room. A place to belong.</p>
          </div>
        </div>
      </section>
    </main>
  );
}
