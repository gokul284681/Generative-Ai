"use client";

import React from "react";
import { ModuleHeader } from "@/components/layout/ModuleHeader";
import { DocumentIntakePanel } from "@/components/documents/DocumentIntakePanel";

export default function BatchUploadPage() {
  return (
    <div className="space-y-6">
      <ModuleHeader
        title="Batch Upload & ZIP Archive Processing"
        subtitle="Tom Cat monitors multi-file and ZIP bundle ingestion, unpacking and registering each commercial insurance artifact."
        franchise="Tom & Jerry"
        characterName="Tom Cat"
        state="processing"
      />
      <DocumentIntakePanel mode="batch" />
    </div>
  );
}
