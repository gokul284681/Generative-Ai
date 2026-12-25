"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function HomePage() {
  const router = useRouter();
  useEffect(() => {
    const tok = localStorage.getItem("insureiq_token");
    router.replace(tok ? "/dashboard" : "/login");
  }, [router]);

  return (
    <div className="flex min-h-[60vh] items-center justify-center text-sm text-slate-400">
      Loading InsureIQ Unified Platform...
    </div>
  );
}
