import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { FACILITIES, FURNISHING_STATUSES, ROOM_TYPES } from "@/lib/constants";
import { getBrokerageAmount, getRoomById } from "@/data/rooms";

export const runtime = "nodejs";
export const maxDuration = 30;

const MAX_PHOTOS = 6;
const MAX_PHOTO_SIZE = 450 * 1024;
const MAX_TOTAL_PHOTO_SIZE = 3 * 1024 * 1024;
const MAX_BODY_SIZE = 4 * 1024 * 1024;
const RATE_WINDOW_MS = 15 * 60 * 1000;
const RATE_LIMIT = 12;
const DELIVERY_TTL_MS = 24 * 60 * 60 * 1000;

type DeliveryState = {
  updatedAt: number;
  messageDelivered: boolean;
  messagePromise: Promise<boolean> | null;
  complete: boolean;
  deliveredImageIndexes: Set<number>;
  photoPromise: Promise<number[]> | null;
};

type RateState = { startedAt: number; count: number };

const deliveries = new Map<string, DeliveryState>();
const requestRates = new Map<string, RateState>();

function jsonResponse(body: object, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

function pruneMemory(now: number) {
  for (const [id, state] of deliveries) {
    if (now - state.updatedAt > DELIVERY_TTL_MS) deliveries.delete(id);
  }
  for (const [key, state] of requestRates) {
    if (now - state.startedAt > RATE_WINDOW_MS) requestRates.delete(key);
  }
  while (deliveries.size > 5000) deliveries.delete(deliveries.keys().next().value as string);
  while (requestRates.size > 5000) requestRates.delete(requestRates.keys().next().value as string);
}

function isRateLimited(request: Request, now: number) {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const address = request.headers.get("x-real-ip") || forwarded || "unknown";
  const key = createHash("sha256").update(address).digest("hex");
  const current = requestRates.get(key);
  if (!current || now - current.startedAt > RATE_WINDOW_MS) {
    requestRates.set(key, { startedAt: now, count: 1 });
    return false;
  }
  current.count += 1;
  return current.count > RATE_LIMIT;
}

function cleanText(value: string) {
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();
}

function readText(form: FormData, key: string, maximum: number, optional = false) {
  const value = form.get(key);
  if (typeof value !== "string") return optional ? "" : null;
  const cleaned = cleanText(value);
  if (cleaned.length > maximum || (!optional && cleaned.length === 0)) return null;
  return cleaned;
}

function readAmount(form: FormData, key: string, allowZero = false) {
  const value = form.get(key);
  if (typeof value !== "string" || !/^\d{1,8}$/.test(value)) return null;
  const amount = Number(value);
  if (!Number.isSafeInteger(amount) || amount > 50_000_000 || (!allowZero && amount < 1)) return null;
  return amount;
}

function normalizeIndianPhone(value: string) {
  const digits = value.replace(/\D/g, "");
  const national = digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits;
  return /^[6-9]\d{9}$/.test(national) ? `+91 ${national.slice(0, 5)} ${national.slice(5)}` : null;
}

function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

function dateLabel(value: string) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value}T00:00:00.000Z`));
}

function submissionDate() {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(new Date());
}

function formatAmount(amount: number) {
  return amount.toLocaleString("en-IN");
}

function readFacilities(form: FormData) {
  const values = form.getAll("facilities");
  if (values.length > FACILITIES.length || values.some((value) => typeof value !== "string" || !FACILITIES.includes(value))) return null;
  const facilities = values as string[];
  return new Set(facilities).size === facilities.length ? facilities : null;
}

function isRequestId(value: string | null) {
  return value !== null && /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i.test(value);
}

function makeDeliveryToken(requestId: string, botToken: string) {
  const expiresAt = Date.now() + DELIVERY_TTL_MS;
  const signature = createHmac("sha256", botToken).update(`${requestId}.${expiresAt}`).digest("base64url");
  return `${expiresAt}.${signature}`;
}

function validDeliveryToken(value: string | null, requestId: string, botToken: string) {
  if (!value) return false;
  const [expiresText, signature] = value.split(".");
  const expiresAt = Number(expiresText);
  if (!Number.isSafeInteger(expiresAt) || expiresAt <= Date.now() || expiresAt > Date.now() + DELIVERY_TTL_MS + 1000 || !signature) return false;
  const expected = createHmac("sha256", botToken).update(`${requestId}.${expiresAt}`).digest();
  let actual: Buffer;
  try {
    actual = Buffer.from(signature, "base64url");
  } catch {
    return false;
  }
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

function telegramUrl(method: string, token: string) {
  return `https://api.telegram.org/bot${token}/${method}`;
}

async function telegramSendMessage(token: string, chatId: string, text: string) {
  const response = await fetch(telegramUrl("sendMessage", token), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text }),
    signal: AbortSignal.timeout(15_000),
    cache: "no-store",
  });
  if (!response.ok) return false;
  const result: unknown = await response.json();
  return typeof result === "object" && result !== null && "ok" in result && result.ok === true;
}

async function telegramSendPhoto(token: string, chatId: string, photo: File, index: number) {
  const image = new FormData();
  image.append("chat_id", chatId);
  image.append("photo", new Blob([await photo.arrayBuffer()], { type: photo.type }), `room-photo-${index + 1}.jpg`);
  const response = await fetch(telegramUrl("sendPhoto", token), {
    method: "POST",
    body: image,
    signal: AbortSignal.timeout(15_000),
    cache: "no-store",
  });
  if (!response.ok) return false;
  const result: unknown = await response.json();
  return typeof result === "object" && result !== null && "ok" in result && result.ok === true;
}

async function telegramSendMediaGroup(token: string, chatId: string, photos: { file: File; index: number }[]) {
  const media = new FormData();
  media.append("chat_id", chatId);
  media.append("media", JSON.stringify(photos.map(({ index }, position) => ({
    type: "photo",
    media: `attach://photo${position}`,
    caption: `Roomito property photo ${index + 1}`,
  }))));
  for (const [position, { file, index }] of photos.entries()) {
    media.append(`photo${position}`, new Blob([await file.arrayBuffer()], { type: file.type }), `room-photo-${index + 1}.jpg`);
  }
  const response = await fetch(telegramUrl("sendMediaGroup", token), {
    method: "POST",
    body: media,
    signal: AbortSignal.timeout(15_000),
    cache: "no-store",
  });
  if (!response.ok) return false;
  const result: unknown = await response.json();
  return typeof result === "object" && result !== null && "ok" in result && result.ok === true;
}

async function telegramSendPhotos(token: string, chatId: string, photos: { file: File; index: number }[]) {
  try {
    if (photos.length === 1) {
      return await telegramSendPhoto(token, chatId, photos[0].file, photos[0].index) ? [] : [photos[0].index];
    }
    return await telegramSendMediaGroup(token, chatId, photos) ? [] : photos.map(({ index }) => index);
  } catch {
    return photos.map(({ index }) => index);
  }
}

async function deliverPhotos(state: DeliveryState, token: string, chatId: string, images: { file: File; index: number }[]) {
  if (state.photoPromise) return state.photoPromise;
  const pending = images.filter(({ index }) => !state.deliveredImageIndexes.has(index));
  if (pending.length === 0) return [];

  const delivery = (async () => {
    const failed = await telegramSendPhotos(token, chatId, pending);
    const failedIndexes = new Set(failed);
    for (const { index } of pending) {
      if (!failedIndexes.has(index)) state.deliveredImageIndexes.add(index);
    }
    state.updatedAt = Date.now();
    return failed;
  })();
  state.photoPromise = delivery;
  try {
    return await delivery;
  } finally {
    if (state.photoPromise === delivery) state.photoPromise = null;
  }
}

function parseImages(form: FormData, phase: string) {
  const entries = form.getAll("images");
  if (entries.length > MAX_PHOTOS || entries.some((entry) => !(entry instanceof File))) return null;
  const files = entries as File[];
  const totalSize = files.reduce((total, file) => total + file.size, 0);
  if (files.some((file) => !["image/jpeg", "image/png"].includes(file.type) || file.size < 1 || file.size > MAX_PHOTO_SIZE) || totalSize > MAX_TOTAL_PHOTO_SIZE) return null;

  const rawIndexes = form.get("imageIndexes");
  let indexes: unknown;
  try {
    indexes = typeof rawIndexes === "string" ? JSON.parse(rawIndexes) : files.map((_, index) => index);
  } catch {
    return null;
  }
  if (!Array.isArray(indexes) || indexes.length !== files.length || indexes.some((index) => !Number.isInteger(index) || index < 0 || index >= MAX_PHOTOS) || new Set(indexes).size !== indexes.length) return null;
  if (phase === "application" && indexes.some((index, position) => index !== position)) return null;

  return files.map((file, position) => ({ file, index: indexes[position] as number }));
}

async function validImageSignature(file: File) {
  const header = new Uint8Array(await file.slice(0, 8).arrayBuffer());
  const jpeg = header.length >= 3 && header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff;
  const png = header.length >= 8 && header[0] === 0x89 && header[1] === 0x50 && header[2] === 0x4e && header[3] === 0x47 && header[4] === 0x0d && header[5] === 0x0a && header[6] === 0x1a && header[7] === 0x0a;
  return (file.type === "image/jpeg" && jpeg) || (file.type === "image/png" && png);
}

function buildMessage(form: FormData, applicationType: string) {
  const phoneValue = readText(form, "phone", 20);
  const phone = phoneValue && normalizeIndianPhone(phoneValue);
  if (!phone) return { error: "Enter a valid 10-digit Indian phone number." };

  if (applicationType === "renter") {
    const name = readText(form, "name", 100);
    const location = readText(form, "location", 160);
    const roomType = readText(form, "roomType", 40);
    const budget = readAmount(form, "budget");
    const requirements = readText(form, "requirements", 1000, true);
    if (!name || !location || !roomType || !budget || requirements === null) return { error: "Check the required renter details and try again." };
    if (!ROOM_TYPES.includes(roomType)) return { error: "Choose a valid room type." };
    const text = [
      "🔔 NEW RENTER APPLICATION",
      "",
      "━━━━━━━━━━━━━━━━━━",
      "",
      `👤 Name: ${name}`,
      `📞 Phone: ${phone}`,
      `📍 Location: ${location}`,
      `🏠 Room Type: ${roomType}`,
      `💰 Budget: ₹${formatAmount(budget)}`,
      `📝 Requirements: ${requirements || "None"}`,
      "",
      "━━━━━━━━━━━━━━━━━━",
      "",
      "Received via Roomito",
      `Date: ${submissionDate()}`,
    ].join("\n");
    return { text };
  }

  if (applicationType === "property-enquiry") {
    const name = readText(form, "name", 100);
    const listingId = readText(form, "listingId", 40);
    const requirements = readText(form, "requirements", 1000, true);
    if (!name || !listingId || requirements === null) return { error: "Check the required enquiry details and try again." };
    const room = getRoomById(listingId);
    if (!room) return { error: "The selected property is no longer available." };
    const brokerageAmount = getBrokerageAmount(room);
    if (room.listingId === "RMT-002") {
      const text = [
        "🔔 NEW PROPERTY ENQUIRY",
        "",
        "━━━━━━━━━━━━━━━━━━",
        "",
        "👤 CUSTOMER DETAILS",
        "",
        `Name: ${name}`,
        `Phone: ${phone}`,
        `Requirements: ${requirements || "None"}`,
        "",
        "🏠 PROPERTY DETAILS",
        "",
        `Listing ID: ${room.listingId}`,
        `Property: ${room.title}`,
        `Location: ${room.displayLocation}`,
        `Room Type: ${room.roomType}`,
        `Property Type: ${room.propertyType}`,
        `Monthly Rent: ₹${formatAmount(room.monthlyRent)}`,
        `Security Deposit: ₹${formatAmount(room.securityDeposit)}`,
        `Brokerage: ₹${formatAmount(brokerageAmount)} (${room.brokeragePercentage}%)`,
        "",
        "━━━━━━━━━━━━━━━━━━",
        "",
        "Source: Roomito Website",
        `Date & Time: ${submissionDate()}`,
      ].join("\n");
      return { text };
    }
    const text = [
      "🔔 NEW PROPERTY ENQUIRY",
      "",
      "━━━━━━━━━━━━━━━━━━",
      "",
      "CUSTOMER DETAILS",
      "",
      `👤 Name: ${name}`,
      `📞 Phone: ${phone}`,
      `📝 Requirements: ${requirements || "None"}`,
      "",
      "PROPERTY DETAILS",
      "",
      `🆔 Listing ID: ${room.listingId}`,
      `🏠 Property: ${room.title}`,
      `📍 Location: ${room.displayLocation}`,
      `💰 Monthly Rent: ₹${formatAmount(room.monthlyRent)}`,
      `🔐 Security Deposit: ₹${formatAmount(room.securityDeposit)}`,
      `🏡 Property Type: ${room.propertyType}`,
      `🤝 Brokerage: ₹${formatAmount(brokerageAmount)} (${room.brokeragePercentage}%)`,
      "",
      "━━━━━━━━━━━━━━━━━━",
      "",
      "Source: Roomito Website",
      `Date & Time: ${submissionDate()}`,
    ].join("\n");
    return { text };
  }

  if (applicationType !== "owner") return { error: "Choose a valid application type." };
  const ownerName = readText(form, "ownerName", 100);
  const title = readText(form, "title", 120);
  const location = readText(form, "location", 160);
  const roomType = readText(form, "roomType", 40);
  const rent = readAmount(form, "rent");
  const deposit = readAmount(form, "deposit", true);
  const furnishing = readText(form, "furnishing", 30);
  const availableFrom = readText(form, "availableFrom", 10);
  const description = readText(form, "description", 1200, true);
  const facilities = readFacilities(form);
  if (!ownerName || !title || !location || !roomType || !rent || deposit === null || !furnishing || !availableFrom || description === null || !facilities) {
    return { error: "Check the required property details and try again." };
  }
  if (!ROOM_TYPES.includes(roomType)) return { error: "Choose a valid room type." };
  if (!FURNISHING_STATUSES.includes(furnishing)) return { error: "Choose a valid furnishing status." };
  if (!validDate(availableFrom)) return { error: "Enter a valid availability date." };
  const text = [
    "🏠 NEW PROPERTY APPLICATION",
    "",
    "━━━━━━━━━━━━━━━━━━",
    "",
    `👤 Owner: ${ownerName}`,
    `📞 Phone: ${phone}`,
    `🏡 Property: ${title}`,
    `📍 Location: ${location}`,
    `🛏 Room Type: ${roomType}`,
    `💰 Monthly Rent: ₹${formatAmount(rent)}`,
    `🔐 Security Deposit: ₹${formatAmount(deposit)}`,
    `🛋 Furnishing: ${furnishing}`,
    `✨ Facilities: ${facilities.length ? facilities.join(", ") : "None"}`,
    `📅 Available From: ${dateLabel(availableFrom)}`,
    `📝 Description: ${description || "None"}`,
    "",
    "━━━━━━━━━━━━━━━━━━",
    "",
    "Received via Roomito",
    `Date: ${submissionDate()}`,
  ].join("\n");
  return { text };
}

export async function POST(request: Request) {
  const now = Date.now();
  pruneMemory(now);
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) return jsonResponse({ error: "This request could not be verified." }, 403);
  if (isRateLimited(request, now)) return jsonResponse({ error: "Too many submissions. Please wait a little before trying again." }, 429);

  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > MAX_BODY_SIZE) return jsonResponse({ error: "The photographs are too large to send. Choose smaller images and try again." }, 413);

  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!botToken || !chatId) return jsonResponse({ error: "Roomito cannot receive applications right now. Please try again later." }, 503);

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return jsonResponse({ error: "The submitted form could not be read. Please try again." }, 400);
  }

  const trap = form.get("website");
  if (typeof trap === "string" && trap.trim()) return jsonResponse({ error: "The submitted form could not be verified." }, 400);

  const applicationType = form.get("applicationType");
  const phase = form.get("deliveryPhase");
  const requestId = form.get("requestId");
  if ((applicationType !== "renter" && applicationType !== "owner" && applicationType !== "property-enquiry") || (phase !== "application" && phase !== "photos") || !isRequestId(typeof requestId === "string" ? requestId : null)) {
    return jsonResponse({ error: "The submitted form is invalid. Check the information and try again." }, 400);
  }
  const id = requestId as string;
  const images = parseImages(form, phase);
  if (!images) return jsonResponse({ error: "Use up to 6 valid JPG or PNG photographs, each no larger than 450 KB." }, 400);
  if (applicationType !== "owner" && images.length > 0) return jsonResponse({ error: "Photographs are only accepted with property applications." }, 400);
  if (!(await Promise.all(images.map(({ file }) => validImageSignature(file)))).every(Boolean)) {
    return jsonResponse({ error: "One or more photographs are not valid JPG or PNG images." }, 400);
  }

  let state = deliveries.get(id);
  if (state?.complete) return jsonResponse({ message: "Application submitted successfully. Our Roomito team will contact you shortly." });

  if (phase === "photos") {
    const deliveryToken = form.get("deliveryToken");
    if (applicationType !== "owner" || !validDeliveryToken(typeof deliveryToken === "string" ? deliveryToken : null, id, botToken)) {
      return jsonResponse({ error: "The photo retry expired. Please submit the property application again." }, 400);
    }
    if (images.length === 0) return jsonResponse({ error: "Select the remaining photographs and try again." }, 400);
    if (!state) {
      state = { updatedAt: now, messageDelivered: true, messagePromise: null, complete: false, deliveredImageIndexes: new Set(), photoPromise: null };
      deliveries.set(id, state);
    }
  }

  if (phase === "application") {
    if (applicationType === "renter" && images.length > 0) return jsonResponse({ error: "Renter applications cannot include photographs." }, 400);
    const application = buildMessage(form, applicationType);
    if ("error" in application) return jsonResponse({ error: application.error }, 400);
    state ??= { updatedAt: now, messageDelivered: false, messagePromise: null, complete: false, deliveredImageIndexes: new Set(), photoPromise: null };
    deliveries.set(id, state);
    if (!state.messageDelivered) {
      state.messagePromise ??= telegramSendMessage(botToken, chatId, application.text);
      try {
        const delivered = await state.messagePromise;
        if (!delivered) {
          state.messagePromise = null;
          return jsonResponse({ error: "We could not deliver your application right now. Please try again." }, 502);
        }
        state.messageDelivered = true;
        state.messagePromise = null;
      } catch {
        state.messagePromise = null;
        return jsonResponse({ error: "We could not deliver your application right now. Please try again." }, 502);
      }
    }
  }

  if (!state?.messageDelivered) return jsonResponse({ error: "Your application could not be confirmed. Please submit it again." }, 502);
  state.updatedAt = Date.now();

  const failedImageIndexes = await deliverPhotos(state, botToken, chatId, images);
  if (failedImageIndexes.length > 0) {
    return jsonResponse({
      error: "Your application was sent, but some photographs could not be delivered. Retry only the remaining photos.",
      deliveryToken: makeDeliveryToken(id, botToken),
      failedImageIndexes,
    }, 502);
  }

  if (phase === "application" || images.length > 0) state.complete = true;
  return jsonResponse({ message: "Application submitted successfully. Our Roomito team will contact you shortly." });
}
