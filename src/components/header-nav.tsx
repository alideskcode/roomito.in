"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu, X } from "lucide-react";

export function HeaderNav() {
  const [open, setOpen] = useState(false);
  const closeMenu = () => setOpen(false);

  return (
    <>
      <button className="menu-toggle" type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={open ? "Close menu" : "Open menu"}>
        {open ? <X size={22} /> : <Menu size={22} />}
      </button>
      <nav className={open ? "main-nav is-open" : "main-nav"}>
        <Link href="/find-room" onClick={closeMenu}>Find a room</Link>
        <Link href="/#how-it-works" onClick={closeMenu}>How it works</Link>
        <Link href="/#about" onClick={closeMenu}>About</Link>
        <Link href="/list-room" className="nav-apply" onClick={closeMenu}>List your room</Link>
      </nav>
    </>
  );
}
