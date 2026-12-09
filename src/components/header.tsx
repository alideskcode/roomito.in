import Image from "next/image";
import Link from "next/link";
import { HeaderNav } from "@/components/header-nav";

export function Header() {
  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link href="/" className="brand">
          <Image className="brand-logo" src="/roomito-logo.png" alt="Roomito" width={256} height={141} priority />
        </Link>
        <HeaderNav />
      </div>
    </header>
  );
}
