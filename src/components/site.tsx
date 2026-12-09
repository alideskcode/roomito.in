import Image from "next/image";
import Link from "next/link";

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-main">
        <div>
          <Link href="/" className="brand footer-brand"><Image className="brand-logo" src="/roomito-logo.png" alt="Roomito" width={256} height={141} /></Link>
          <p>A thoughtful way to find or offer a room.</p>
        </div>
        <div className="footer-links">
          <Link href="/find-room">Find a room</Link>
          <Link href="/list-room">List your room</Link>
          <Link href="/#how-it-works">How it works</Link>
          <Link href="/privacy">Privacy</Link>
        </div>
      </div>
      <div className="container footer-bottom">
        <p>Your information stays private and is used only to respond to your enquiry.</p>
        <span>© {new Date().getFullYear()} Roomito</span>
      </div>
    </footer>
  );
}
