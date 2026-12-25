"use client";

import React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { ThreePanelWorkspace } from "@/features/ThreePanelWorkspace";

export default function DocumentWorkspacePage({ params }: { params: { docId: string } }) {
  return (
    <AppShell
      title="Flagship Document Intelligence Workspace"
      description="Three-panel evidence verification: document navigation, real PDF/page viewer, and audited field corrections."
    >
      <ThreePanelWorkspace initialDocId={params.docId} />
    </AppShell>
  );
}
