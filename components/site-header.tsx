"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { Brand } from "./brand";
import { SoundToggle } from "./sound-toggle";

function NavLinks({ home, onNavigate }: { home: boolean; onNavigate?: () => void }) {
  const prefix = home ? "" : "/";
  return (
    <nav aria-label="Main navigation" onClick={onNavigate}>
      <a href={prefix + "#work"}>Selected work</a>
      <a href={prefix + "#principle"}>The principle</a>
      <a href={prefix + "#about"}>About</a>
      <a className="contact-nav" href={prefix + "#contact"}>
        Let’s talk <ArrowUpRight size={15} />
      </a>
    </nav>
  );
}

export function SiteHeader() {
  const header = useRef<HTMLElement>(null);
  const menu = useRef<HTMLDetailsElement>(null);
  const home = usePathname() === "/";
  const close = () => {
    if (menu.current) menu.current.open = false;
  };

  useEffect(() => {
    const bar = header.current;
    const disclosure = menu.current;
    if (!bar || !disclosure) return;
    let lastY = window.scrollY;
    const desktop = matchMedia("(min-width: 821px)");
    const onScroll = () => {
      const nextY = window.scrollY;
      if (Math.abs(lastY - nextY) < 8) return;
      bar.toggleAttribute(
        "data-hidden",
        !disclosure.open && nextY > window.innerHeight * 0.7 && nextY > lastY
      );
      lastY = nextY;
    };
    const leave = (event: Event) => {
      if (disclosure.open && event.target instanceof Node && !disclosure.contains(event.target)) close();
    };
    const dismiss = (event: KeyboardEvent) => {
      if (disclosure.open && event.key === "Escape") {
        close();
        disclosure.querySelector("summary")?.focus();
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    desktop.addEventListener("change", close);
    document.addEventListener("keydown", dismiss);
    document.addEventListener("pointerdown", leave);
    document.addEventListener("focusin", leave);
    return () => {
      window.removeEventListener("scroll", onScroll);
      desktop.removeEventListener("change", close);
      document.removeEventListener("keydown", dismiss);
      document.removeEventListener("pointerdown", leave);
      document.removeEventListener("focusin", leave);
    };
  }, []);

  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header className="site-header" ref={header}>
        <div className="container header-inner">
          <a aria-label="02/ONE home" href={home ? "#top" : "/"} onClick={close}>
            <Brand />
          </a>
          <NavLinks home={home} />
          <SoundToggle />
          <details className="mobile-menu" ref={menu}>
            <summary aria-label="Main menu">
              <Menu className="menu-icon" />
              <X className="close-icon" />
            </summary>
            <NavLinks home={home} onNavigate={close} />
          </details>
        </div>
      </header>
    </>
  );
}
