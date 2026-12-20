"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type FormEvent, type TouchEvent } from "react";
import { Check, ChevronLeft, ChevronRight, CircleAlert, LoaderCircle, MapPin, X } from "lucide-react";
import type { RoomListing } from "@/data/rooms";

type ModalState = "closed" | "enquiry" | "success";
type ApiResult = { message?: string; error?: string };

function formatAmount(amount: number) {
  return amount.toLocaleString("en-IN");
}

function normalizePhone(value: string) {
  const digits = value.replace(/\D/g, "");
  const national = digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits;
  return /^[6-9]\d{9}$/.test(national) ? national : null;
}

export function PropertyCard({ room }: { room: RoomListing }) {
  const [activeImage, setActiveImage] = useState(0);
  const [modal, setModal] = useState<ModalState>("closed");
  const [viewerOpen, setViewerOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const requestId = useRef<string | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const touchStartX = useRef(0);

  useEffect(() => {
    if (modal === "closed") return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogRef.current?.focus();
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape" && !busy) setModal("closed");
    }
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [modal, busy]);

  useEffect(() => {
    if (!viewerOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setViewerOpen(false);
    }
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [viewerOpen]);

  function navigateImage(direction: number) {
    setActiveImage((current) => (current + direction + room.images.length) % room.images.length);
  }

  function handleTouchStart(event: TouchEvent<HTMLDivElement>) {
    touchStartX.current = event.touches[0]?.clientX ?? 0;
  }

  function handleTouchEnd(event: TouchEvent<HTMLDivElement>) {
    const endX = event.changedTouches[0]?.clientX ?? touchStartX.current;
    const distance = touchStartX.current - endX;
    if (Math.abs(distance) > 50) navigateImage(distance > 0 ? 1 : -1);
  }

  function openEnquiry() {
    setError("");
    setModal("enquiry");
  }

  async function submitEnquiry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    if (!form.reportValidity()) return;

    const formData = new FormData(form);
    const phone = normalizePhone(String(formData.get("phone") ?? ""));
    if (!phone) {
      setError("Enter a valid 10-digit Indian phone number.");
      return;
    }

    setBusy(true);
    setError("");
    try {
      requestId.current ??= window.crypto.randomUUID();
      const payload = new FormData();
      payload.set("applicationType", "property-enquiry");
      payload.set("deliveryPhase", "application");
      payload.set("requestId", requestId.current);
      payload.set("listingId", room.listingId);
      payload.set("name", String(formData.get("name") ?? ""));
      payload.set("phone", phone);
      payload.set("requirements", String(formData.get("requirements") ?? ""));
      payload.set("website", "");

      const response = await fetch("/api/submit-application", { method: "POST", body: payload });
      let data: ApiResult;
      try {
        data = await response.json() as ApiResult;
      } catch {
        data = { error: "The service could not be reached. Please try again." };
      }
      if (!response.ok) throw new Error(data.error || "Your enquiry could not be sent. Please try again.");
      requestId.current = null;
      form.reset();
      setModal("success");
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Your enquiry could not be sent. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <article className="property-card">
        <div className="property-gallery">
          <div className="property-main-photo">
            <button className="property-main-button" type="button" onClick={() => setViewerOpen(true)} aria-label={`Open full-screen room photograph ${activeImage + 1}`}>
              <Image key={room.images[activeImage]} className="property-main-image" src={room.images[activeImage]} alt={`${room.title} — actual room photograph ${activeImage + 1}`} fill sizes="(max-width: 620px) 100vw, (max-width: 850px) 80vw, 52vw" quality={90} priority />
              <span className="property-availability">Available</span>
            </button>
            <button className="gallery-arrow gallery-arrow-left" type="button" onClick={() => navigateImage(-1)} aria-label="Previous room photograph"><ChevronLeft size={21} /></button>
            <button className="gallery-arrow gallery-arrow-right" type="button" onClick={() => navigateImage(1)} aria-label="Next room photograph"><ChevronRight size={21} /></button>
            <span className="property-image-counter" aria-live="polite">{activeImage + 1}/{room.images.length}</span>
          </div>
          <div className="property-thumbnails" aria-label="Room photographs">
            {room.images.map((image, index) => (
              <button key={image} type="button" className={activeImage === index ? "property-thumb is-active" : "property-thumb"} onClick={() => setActiveImage(index)} aria-label={`Show room photograph ${index + 1}`} aria-pressed={activeImage === index}>
                <Image src={image} alt="" fill sizes="(max-width: 620px) 18vw, 90px" quality={90} />
              </button>
            ))}
          </div>
        </div>
        <div className="property-content">
          <div className="property-heading">
            <div>
              <span className="property-label">{room.propertyType} property</span>
              <h3>{room.title}</h3>
            </div>
            <span className="listing-id">{room.listingId}</span>
          </div>
          <p className="property-location"><MapPin size={16} aria-hidden="true" />{room.displayLocation}</p>
          <div className="property-facts">
            <div><span>Monthly rent</span><strong>₹{formatAmount(room.monthlyRent)}</strong></div>
            <div><span>Security deposit</span><strong>₹{formatAmount(room.securityDeposit)}</strong></div>
            <div><span>Room type</span><strong>{room.roomType}</strong></div>
            <div><span>Property type</span><strong>{room.propertyType}</strong></div>
          </div>
          <button className="button button-primary property-contact" type="button" onClick={openEnquiry}>Contact Roomito</button>
          <p className="property-brokerage">One-time brokerage: {room.brokeragePercentage}% of monthly rent (₹{formatAmount(room.brokerageAmount)}).</p>
        </div>
      </article>

      {viewerOpen && (
        <div className="image-viewer-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setViewerOpen(false);
        }}>
          <div className="image-viewer" role="dialog" aria-modal="true" aria-label="Room photograph viewer" onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd}>
            <button className="image-viewer-close" type="button" onClick={() => setViewerOpen(false)} aria-label="Close full-screen image viewer"><X size={24} /></button>
            <button className="image-viewer-arrow image-viewer-arrow-left" type="button" onClick={() => navigateImage(-1)} aria-label="Previous room photograph"><ChevronLeft size={30} /></button>
            <div className="image-viewer-stage">
              <Image key={room.images[activeImage]} className="image-viewer-photo" src={room.images[activeImage]} alt={`${room.title} — actual room photograph ${activeImage + 1}`} fill sizes="100vw" quality={90} />
            </div>
            <button className="image-viewer-arrow image-viewer-arrow-right" type="button" onClick={() => navigateImage(1)} aria-label="Next room photograph"><ChevronRight size={30} /></button>
            <span className="image-viewer-counter" aria-live="polite">{activeImage + 1}/{room.images.length}</span>
          </div>
        </div>
      )}

      {modal !== "closed" && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget && !busy) setModal("closed");
        }}>
          <div className="enquiry-modal" role="dialog" aria-modal="true" aria-labelledby="enquiry-modal-title" tabIndex={-1} ref={dialogRef}>
            {modal === "enquiry" ? (
              <>
                <button className="modal-close" type="button" onClick={() => setModal("closed")} disabled={busy} aria-label="Close enquiry form"><X size={20} /></button>
                <span className="eyebrow">Contact Roomito</span>
                <h2 id="enquiry-modal-title">Enquire about this room</h2>
                <div className="modal-property-summary">
                  <div className="modal-summary-photo"><Image src={room.images[0]} alt="" fill sizes="100px" /></div>
                  <div><strong>{room.title}</strong><span>{room.displayLocation}</span><b>₹{formatAmount(room.monthlyRent)} / month</b></div>
                </div>
                <p className="modal-brokerage">Applicable one-time brokerage: <strong>50% of monthly rent (₹{formatAmount(room.brokerageAmount)})</strong></p>
                <form className="enquiry-form" onSubmit={(event) => void submitEnquiry(event)}>
                  <fieldset disabled={busy}>
                    <label>Full Name<input name="name" autoComplete="name" maxLength={100} required /></label>
                    <label>Phone Number<span className="modal-phone"><span>+91</span><input name="phone" type="tel" inputMode="numeric" autoComplete="tel-national" pattern="[6-9][0-9]{9}" maxLength={10} placeholder="10-digit mobile number" required /></span></label>
                    <label>Additional Requirements <small>Optional</small><textarea name="requirements" maxLength={1000} placeholder="Anything else you would like Roomito to know?" /></label>
                    {error && <p className="modal-error" role="alert"><CircleAlert size={17} aria-hidden="true" />{error}</p>}
                    <button className="button button-primary button-full" type="submit" disabled={busy}>
                      {busy ? <>Submitting <LoaderCircle className="spinner" aria-hidden="true" /></> : "Submit Enquiry"}
                    </button>
                  </fieldset>
                </form>
              </>
            ) : (
              <div className="success-modal">
                <div className="success-check" aria-hidden="true"><Check size={34} /></div>
                <h2 id="enquiry-modal-title">Enquiry Submitted Successfully!</h2>
                <p>Thank you for choosing Roomito. Our team will connect with you shortly regarding your selected room.</p>
                <button className="button button-primary" type="button" onClick={() => setModal("closed")}>Continue Exploring</button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
