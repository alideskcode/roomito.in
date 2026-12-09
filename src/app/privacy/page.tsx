import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy",
  description: "How Roomito handles renter and property enquiries.",
};

export default function PrivacyPage() {
  return (
    <main className="privacy-page">
      <article className="container privacy-content">
        <span className="eyebrow">Privacy at Roomito</span>
        <h1>Your details stay <em>private.</em></h1>
        <p>Roomito collects only the details you choose to provide in a renter or property application so our team can respond to your enquiry.</p>
        <h2>How we use your information</h2>
        <p>Your name, phone number, preferences, property details, and any photographs you submit are forwarded to Roomito through Telegram. The information is used by our team to follow up about your request.</p>
        <h2>No public owner profiles</h2>
        <p>Owner names, phone numbers, and submitted property information are not published as public listings on this website.</p>
        <h2>No permanent website storage</h2>
        <p>Roomito does not store submitted application details or photographs in a website database or permanent website file storage. Information is transmitted to the configured Roomito Telegram chat and may remain there under that chat’s retention settings.</p>
        <h2>Questions</h2>
        <p>If you have a question about an application, use the same contact details you provided in the form and our team will be glad to help.</p>
      </article>
    </main>
  );
}
