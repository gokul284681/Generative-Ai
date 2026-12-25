"use client";

import React from "react";
import { ModuleHeader } from "@/components/layout/ModuleHeader";
import { DocumentIntakePanel } from "@/components/documents/DocumentIntakePanel";

export default function DocumentIntakePage() {
  return (
    <div className="space-y-6">
      <ModuleHeader
        title="Document Intake"
        subtitle="Tom & Jerry oversee commercial document intake, SHA-256 deduplication, and automated classification."
        franchise="Tom & Jerry"
        characterName="Jerry Mouse"
        state="assistance"
      />
      <DocumentIntakePanel mode="single" />
    </div>
  );
}
