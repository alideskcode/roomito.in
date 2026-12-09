"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { ArrowRight, Check, CircleAlert, ImagePlus, LoaderCircle, LockKeyhole, Trash2 } from "lucide-react";
import { FACILITIES, FURNISHING_STATUSES, ROOM_TYPES } from "@/lib/constants";

const SUCCESS_MESSAGE = "Application submitted successfully. Our Roomito team will contact you shortly.";
const MAX_PHOTOS = 6;
const MAX_ORIGINAL_SIZE = 8 * 1024 * 1024;
const MAX_COMPRESSED_SIZE = 450 * 1024;

type Notice = { message: string; error: boolean };
type Photo = { file: File; preview: string };
type PendingDelivery = { requestId: string; deliveryToken: string; photos: Photo[] };
type ApiResult = {
  message?: string;
  error?: string;
  deliveryToken?: string;
  failedImageIndexes?: number[];
};

async function compressPhoto(file: File): Promise<File> {
  const sourceUrl = URL.createObjectURL(file);
  try {
    const image = new window.Image();
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error("A selected photograph could not be opened."));
      image.src = sourceUrl;
    });

    const scale = Math.min(1, 1500 / image.naturalWidth, 1500 / image.naturalHeight);
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Photograph processing is unavailable in this browser.");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    for (const quality of [0.82, 0.7, 0.58, 0.46, 0.34]) {
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
      if (blob && blob.size <= MAX_COMPRESSED_SIZE) {
        return new File([blob], "room-photo.jpg", { type: "image/jpeg" });
      }
    }
    throw new Error("A photograph could not be reduced enough to send. Please choose another image.");
  } finally {
    URL.revokeObjectURL(sourceUrl);
  }
}

async function sendToRoomito(payload: FormData): Promise<{ response: Response; data: ApiResult }> {
  const response = await fetch("/api/submit-application", { method: "POST", body: payload });
  let data: ApiResult;
  try {
    data = await response.json() as ApiResult;
  } catch {
    data = { error: "The service could not be reached. Please try again." };
  }
  return { response, data };
}

function NoticeMessage({ notice }: { notice: Notice | null }) {
  if (!notice) return null;
  return (
    <p className={notice.error ? "form-error" : "form-success"} role={notice.error ? "alert" : "status"}>
      {notice.error ? <CircleAlert size={17} aria-hidden="true" /> : <Check size={17} aria-hidden="true" />}
      {notice.message}
    </p>
  );
}

function PhoneField() {
  return (
    <label>
      Phone number
      <span className="phone-input">
        <span aria-hidden="true">+91</span>
        <input name="phone" type="tel" inputMode="numeric" autoComplete="tel-national" pattern="[6-9][0-9]{9}" maxLength={10} placeholder="10-digit mobile number" required title="Enter a valid 10-digit Indian mobile number." />
      </span>
      <small>We’ll use this to contact you about your enquiry.</small>
    </label>
  );
}

function PrivacyNotice() {
  return (
    <p className="form-privacy">
      <LockKeyhole size={16} aria-hidden="true" />
      Your information and any photographs are forwarded to Roomito through Telegram so our team can respond. They are not permanently stored on this website.
    </p>
  );
}

export function RenterApplicationForm() {
  const [notice, setNotice] = useState<Notice | null>(null);
  const [busy, setBusy] = useState(false);
  const requestId = useRef<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    setBusy(true);
    setNotice(null);
    try {
      requestId.current ??= window.crypto.randomUUID();
      const payload = new FormData(form);
      payload.set("applicationType", "renter");
      payload.set("requestId", requestId.current);
      payload.set("deliveryPhase", "application");
      const { response, data } = await sendToRoomito(payload);
      if (!response.ok) throw new Error(data.error || "Your application could not be sent. Please try again.");
      setNotice({ message: SUCCESS_MESSAGE, error: false });
      requestId.current = null;
      form.reset();
    } catch (issue) {
      setNotice({ message: issue instanceof Error ? issue.message : "Your application could not be sent. Please try again.", error: true });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="form-stack" onSubmit={(event) => void submit(event)}>
      <fieldset className="form-fields" disabled={busy}>
        <div className="form-grid">
          <label>Full name<input name="name" autoComplete="name" maxLength={100} required /></label>
          <PhoneField />
        </div>
        <div className="form-grid">
          <label>Preferred location<input name="location" autoComplete="address-level2" placeholder="Area, neighbourhood, or landmark" maxLength={160} required /></label>
          <label>Room type<select name="roomType" defaultValue="" required><option value="" disabled>Select a room type</option>{ROOM_TYPES.map((roomType) => <option key={roomType}>{roomType}</option>)}</select></label>
        </div>
        <label>Monthly budget (₹)<input name="budget" type="number" min="1" max="50000000" step="1" inputMode="numeric" placeholder="e.g. 12,000" required /></label>
        <label>Additional requirements <small>Optional</small><textarea name="requirements" maxLength={1000} placeholder="Anything else that would help us find a suitable room?" /></label>
        <input className="honeypot" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
        <button className="button button-primary button-full" type="submit" disabled={busy}>
          {busy ? <>Sending <LoaderCircle className="spinner" aria-hidden="true" /></> : <>Send my enquiry <ArrowRight aria-hidden="true" /></>}
        </button>
      </fieldset>
      <NoticeMessage notice={notice} />
      <PrivacyNotice />
    </form>
  );
}

export function OwnerApplicationForm() {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [pendingDelivery, setPendingDelivery] = useState<PendingDelivery | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [busy, setBusy] = useState(false);
  const requestId = useRef<string | null>(null);
  const previewUrls = useRef(new Set<string>());

  useEffect(() => () => {
    previewUrls.current.forEach((url) => URL.revokeObjectURL(url));
    previewUrls.current.clear();
  }, []);

  function releasePreview(url: string) {
    URL.revokeObjectURL(url);
    previewUrls.current.delete(url);
  }

  function clearPhotos() {
    photos.forEach(({ preview }) => releasePreview(preview));
    setPhotos([]);
    setPendingDelivery(null);
  }

  async function addPhotos(event: ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = "";
    setNotice(null);
    if (photos.length + selected.length > MAX_PHOTOS) {
      setNotice({ message: `Choose up to ${MAX_PHOTOS} photographs.`, error: true });
      return;
    }
    for (const file of selected) {
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
        setNotice({ message: "Use JPG, PNG, or WebP photographs only.", error: true });
        return;
      }
      if (file.size > MAX_ORIGINAL_SIZE) {
        setNotice({ message: "Each photograph must be 8 MB or smaller.", error: true });
        return;
      }
    }
    try {
      const compressed = await Promise.all(selected.map(compressPhoto));
      const additions = compressed.map((file) => {
        const preview = URL.createObjectURL(file);
        previewUrls.current.add(preview);
        return { file, preview };
      });
      setPhotos((current) => [...current, ...additions]);
    } catch (issue) {
      setNotice({ message: issue instanceof Error ? issue.message : "The selected photographs could not be prepared.", error: true });
    }
  }

  function removePhoto(index: number) {
    const photo = photos[index];
    if (photo) releasePreview(photo.preview);
    setPhotos((current) => current.filter((_, photoIndex) => photoIndex !== index));
  }

  function makeApplicationPayload(form: HTMLFormElement, id: string) {
    const payload = new FormData(form);
    payload.delete("images");
    payload.set("applicationType", "owner");
    payload.set("requestId", id);
    payload.set("deliveryPhase", "application");
    payload.set("imageIndexes", JSON.stringify(photos.map((_, index) => index)));
    photos.forEach(({ file }) => payload.append("images", file, "room-photo.jpg"));
    return payload;
  }

  function makePhotoRetryPayload(delivery: PendingDelivery) {
    const payload = new FormData();
    payload.set("applicationType", "owner");
    payload.set("requestId", delivery.requestId);
    payload.set("deliveryToken", delivery.deliveryToken);
    payload.set("deliveryPhase", "photos");
    const indexes = delivery.photos.map(({ file }) => photos.findIndex((photo) => photo.file === file));
    payload.set("imageIndexes", JSON.stringify(indexes));
    delivery.photos.forEach(({ file }) => payload.append("images", file, "room-photo.jpg"));
    return payload;
  }

  function handlePartialDelivery(data: ApiResult, submittedPhotos: Photo[], id: string) {
    if (!data.deliveryToken || !Array.isArray(data.failedImageIndexes)) return false;
    const remaining = data.failedImageIndexes.map((index) => submittedPhotos[index]).filter((photo): photo is Photo => Boolean(photo));
    setPendingDelivery({ requestId: id, deliveryToken: data.deliveryToken, photos: remaining });
    setNotice({ message: data.error || "Your application was sent, but some photographs could not be delivered. Please retry the photographs.", error: true });
    return true;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || pendingDelivery) return;
    const form = event.currentTarget;
    setBusy(true);
    setNotice(null);
    try {
      requestId.current ??= window.crypto.randomUUID();
      const id = requestId.current;
      const { response, data } = await sendToRoomito(makeApplicationPayload(form, id));
      if (!response.ok) {
        if (handlePartialDelivery(data, photos, id)) return;
        throw new Error(data.error || "Your application could not be sent. Please try again.");
      }
      setNotice({ message: SUCCESS_MESSAGE, error: false });
      requestId.current = null;
      form.reset();
      clearPhotos();
    } catch (issue) {
      setNotice({ message: issue instanceof Error ? issue.message : "Your application could not be sent. Please try again.", error: true });
    } finally {
      setBusy(false);
    }
  }

  async function retryPhotos() {
    if (!pendingDelivery || busy) return;
    setBusy(true);
    setNotice(null);
    try {
      const { response, data } = await sendToRoomito(makePhotoRetryPayload(pendingDelivery));
      if (!response.ok) {
        if (handlePartialDelivery(data, photos, pendingDelivery.requestId)) return;
        throw new Error(data.error || "The remaining photographs could not be sent. Please try again.");
      }
      const form = document.getElementById("owner-application-form");
      if (form instanceof HTMLFormElement) form.reset();
      clearPhotos();
      requestId.current = null;
      setNotice({ message: SUCCESS_MESSAGE, error: false });
    } catch (issue) {
      setNotice({ message: issue instanceof Error ? issue.message : "The remaining photographs could not be sent. Please try again.", error: true });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form id="owner-application-form" className="form-stack" onSubmit={(event) => void submit(event)}>
      <fieldset className="form-fields" disabled={busy || Boolean(pendingDelivery)}>
        <div className="form-grid">
          <label>Owner name<input name="ownerName" autoComplete="name" maxLength={100} required /></label>
          <PhoneField />
        </div>
        <label>Property title<input name="title" placeholder="A short name for your property" maxLength={120} required /></label>
        <div className="form-grid">
          <label>Property location<input name="location" placeholder="Area, neighbourhood, or landmark" maxLength={160} required /></label>
          <label>Room type<select name="roomType" defaultValue="" required><option value="" disabled>Select a room type</option>{ROOM_TYPES.map((roomType) => <option key={roomType}>{roomType}</option>)}</select></label>
        </div>
        <div className="form-grid">
          <label>Monthly rent (₹)<input name="rent" type="number" min="1" max="50000000" step="1" inputMode="numeric" required /></label>
          <label>Security deposit (₹)<input name="deposit" type="number" min="0" max="50000000" step="1" inputMode="numeric" defaultValue="0" required /></label>
        </div>
        <div className="form-grid">
          <label>Furnishing status<select name="furnishing" defaultValue="" required><option value="" disabled>Select furnishing</option>{FURNISHING_STATUSES.map((status) => <option key={status}>{status}</option>)}</select></label>
          <label>Available from<input name="availableFrom" type="date" required /></label>
        </div>
        <fieldset className="checkbox-field">
          <legend>Facilities</legend>
          <div className="check-grid">{FACILITIES.map((facility) => <label key={facility}><input type="checkbox" name="facilities" value={facility} />{facility}</label>)}</div>
        </fieldset>
        <label>Additional description <small>Optional</small><textarea name="description" maxLength={1200} placeholder="Share any useful details about the room or property." /></label>
        <label className="upload-field">
          <span className="upload-title"><ImagePlus size={18} aria-hidden="true" /> Room photographs <span className="photo-hint">(optional, up to {MAX_PHOTOS})</span></span>
          <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(event) => void addPhotos(event)} />
          <small>JPG, PNG, or WebP · up to 8 MB each. Photos are resized before sending.</small>
        </label>
        {photos.length > 0 && (
          <div className="preview-grid" aria-label="Photograph previews">
            {photos.map((photo, index) => (
              <div className="preview-item" key={photo.preview}>
                <Image src={photo.preview} alt={`Property photograph ${index + 1}`} width={180} height={140} unoptimized />
                <button className="preview-remove" type="button" onClick={() => removePhoto(index)} aria-label={`Remove photograph ${index + 1}`}><Trash2 size={15} /></button>
              </div>
            ))}
          </div>
        )}
        <input className="honeypot" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
        <button className="button button-primary button-full" type="submit" disabled={busy || Boolean(pendingDelivery)}>
          {busy ? <>Sending <LoaderCircle className="spinner" aria-hidden="true" /></> : <>Send property details <ArrowRight aria-hidden="true" /></>}
        </button>
      </fieldset>
      {pendingDelivery && pendingDelivery.photos.length > 0 && (
        <div className="retry-card">
          <p>Your property application has been delivered. Retry only the photographs that are still pending.</p>
          <button className="button button-outline" type="button" onClick={() => void retryPhotos()} disabled={busy}>
            {busy ? <>Retrying <LoaderCircle className="spinner" aria-hidden="true" /></> : <>Retry {pendingDelivery.photos.length} photo{pendingDelivery.photos.length === 1 ? "" : "s"} <ArrowRight aria-hidden="true" /></>}
          </button>
        </div>
      )}
      <NoticeMessage notice={notice} />
      <PrivacyNotice />
    </form>
  );
}
