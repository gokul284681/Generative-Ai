"use client";

import React from "react";
import Link from "next/link";
import { Clock, Globe, Instagram, MapPin, Shield } from "lucide-react";

export function FooterBar() {
  return (
    <footer className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex flex-wrap items-center justify-between gap-2 bg-gradient-to-t from-[#140d09]/90 via-[#140d09]/55 to-transparent px-4 py-3 text-[11px] text-[#f0e3cf]/90 sm:px-8 sm:py-4 sm:text-xs">
      <div className="pointer-events-auto flex flex-wrap items-center gap-x-4 gap-y-1">
        <span className="inline-flex items-center gap-1.5">
          <MapPin className="h-3.5 w-3.5 text-[#d8b162]" />
          <span>742 Athangudi Promenade, Karaikudi Quarter</span>
        </span>
        <span className="hidden items-center gap-1.5 sm:inline-flex">
          <Clock className="h-3.5 w-3.5 text-[#d8b162]" />
          <span>Open Daily • 11:30 AM – 11:30 PM</span>
        </span>
      </div>

      <div className="pointer-events-auto flex items-center gap-3">
        <Link
          href="/operations"
          className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/35 px-2.5 py-0.5 text-[10px] text-[#e8c67e] transition-colors hover:border-[#d8b162]"
        >
          <Shield className="h-3 w-3" />
          <span>Staff &amp; Admin Portal</span>
        </Link>
        <a
          href="#instagram"
          aria-label="Restroverse Instagram"
          onClick={(e) => e.preventDefault()}
          className="text-[#f0e3cf]/85 transition-colors hover:text-[#e8c67e]"
        >
          <Instagram className="h-3.5 w-3.5" />
        </a>
        <a
          href="#website"
          aria-label="Restroverse Web"
          onClick={(e) => e.preventDefault()}
          className="text-[#f0e3cf]/85 transition-colors hover:text-[#e8c67e]"
        >
          <Globe className="h-3.5 w-3.5" />
        </a>
        <span className="text-[#d9c7ae]">© 2026 RESTROVERSE</span>
      </div>
    </footer>
  );
}
