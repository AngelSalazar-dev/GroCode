"use client"

import Link from "next/link"
import { useState } from "react"
import { Menu, X } from "lucide-react"

const links = [
  { href: "/feed", label: "Dashboard" },
  { href: "/mentors", label: "Mentores" },
  { href: "/roadmap", label: "Roadmap" },
  { href: "/collaboration", label: "Colaborar" },
  { href: "/chat", label: "Chat" },
]

export default function MobileNavMenu() {
  const [open, setOpen] = useState(false)

  return (
    <div className="relative md:hidden">
      <button
        type="button"
        onClick={() => setOpen(value => !value)}
        className="p-2 rounded-lg text-muted hover:bg-muted/10 hover:text-foreground"
        aria-label={open ? "Cerrar menú" : "Abrir menú"}
        aria-expanded={open}
      >
        {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-2 w-48 gro-card shadow-2xl p-2 z-50">
          {links.map(link => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setOpen(false)}
              className="block rounded-lg px-3 py-2.5 text-sm font-semibold text-muted hover:bg-muted/10 hover:text-foreground"
            >
              {link.label}
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
