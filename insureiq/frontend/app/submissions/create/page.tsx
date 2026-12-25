"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiFetch } from "@/services/api";
import { useAppStore } from "@/stores/useAppStore";
import { ModuleHeader } from "@/components/layout/ModuleHeader";

const submissionSchema = z.object({
  insured_name: z.string().min(3, "Named insured is required"),
  insured_industry: z.string().min(2, "Industry classification is required"),
  insured_fein: z.string().optional().default(""),
  insured_address: z.string().optional().default(""),
  broker_name: z.string().min(2, "Broker contact name required"),
  broker_agency: z.string().min(2, "Broker agency required"),
  broker_email: z.string().email("Valid broker email required").or(z.literal("")),
  line_of_business: z.string().min(2, "Line of business required"),
  effective_date: z.string().min(8, "Effective date required"),
  expiration_date: z.string().min(8, "Expiration date required"),
  tiv_amount: z.coerce.number().min(0),
  requested_limit: z.coerce.number().min(0),
  premium_estimate: z.coerce.number().min(0),
});

type FormValues = z.infer<typeof submissionSchema>;

export default function CreateSubmissionPage() {
  const router = useRouter();
  const { triggerReaction } = useAppStore();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(submissionSchema),
    defaultValues: {
      line_of_business: "Commercial Property",
      effective_date: "2026-10-01",
      expiration_date: "2027-10-01",
      tiv_amount: 15000000,
      requested_limit: 10000000,
      premium_estimate: 125000,
      broker_email: "",
    },
  });

  async function onSubmit(data: FormValues) {
    const created = await apiFetch<{ id: string; submission_number: string }>("/submissions", {
      method: "POST",
      body: JSON.stringify(data),
    });
    triggerReaction({
      event: "submission_milestone_reached",
      character: "Sinbad",
      franchise: "Sinbad: Legend of the Seven Seas",
      state: "celebration",
      message: `Submission ${created.submission_number} registered! Proceed to Tom & Jerry Document Intake.`,
    });
    router.push(`/documents/intake?sub=${created.id}`);
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <ModuleHeader
        title="Create Commercial Submission"
        subtitle="Guided by Sinbad (Lifecycle), Goofy (Broker Info), and Mickey Mouse (Insured Info)."
        franchise="Sinbad: Legend of the Seven Seas"
        characterName="Sinbad"
        state="assistance"
      />

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-6 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800/80 dark:bg-slate-900/70"
      >
        <div className="grid gap-4 md:grid-cols-2">
          <div className="md:col-span-2">
            <h2 className="text-sm font-bold text-indigo-500">
              1. Insured Information (Mickey Mouse Context)
            </h2>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">Named Insured *</label>
            <input
              {...register("insured_name")}
              placeholder="e.g., Harborstone Manufacturing Inc."
              className="w-full rounded-xl border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700"
            />
            {errors.insured_name && (
              <p className="mt-1 text-xs text-rose-500">{errors.insured_name.message}</p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">Industry / Occupancy *</label>
            <input
              {...register("insured_industry")}
              placeholder="e.g., Precision Electronics Assembly"
              className="w-full rounded-xl border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700"
            />
            {errors.insured_industry && (
              <p className="mt-1 text-xs text-rose-500">{errors.insured_industry.message}</p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">FEIN</label>
            <input
              {...register("insured_fein")}
              placeholder="XX-XXXXXXX"
              className="w-full rounded-xl border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">Primary Address</label>
            <input
              {...register("insured_address")}
              placeholder="Street, City, State, ZIP"
              className="w-full rounded-xl border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700"
            />
          </div>

          <div className="mt-2 md:col-span-2">
            <h2 className="text-sm font-bold text-blue-500">
              2. Broker Registration (Goofy Context)
            </h2>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">Broker Contact *</label>
            <input
              {...register("broker_name")}
              placeholder="Broker full name"
              className="w-full rounded-xl border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">Brokerage Agency *</label>
            <input
              {...register("broker_agency")}
              placeholder="Agency / Wholesaler"
              className="w-full rounded-xl border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700"
            />
          </div>

          <div className="md:col-span-2">
            <label className="mb-1 block text-xs font-medium">Broker Email</label>
            <input
              {...register("broker_email")}
              placeholder="broker@agency.com"
              className="w-full rounded-xl border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700"
            />
          </div>

          <div className="mt-2 md:col-span-2">
            <h2 className="text-sm font-bold text-sky-500">
              3. Policy & Exposure Details
            </h2>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">Line of Business</label>
            <select
              {...register("line_of_business")}
              className="w-full rounded-xl border border-slate-300 bg-slate-950/10 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            >
              <option>Commercial Property</option>
              <option>Commercial General Liability & Tech E&O</option>
              <option>Commercial Package (Property + Inland Marine)</option>
              <option>Workers Compensation</option>
              <option>Cyber & Specialty Liability</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">Total Insured Value (USD)</label>
            <input
              type="number"
              {...register("tiv_amount")}
              className="w-full rounded-xl border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">Effective Date</label>
            <input
              type="date"
              {...register("effective_date")}
              className="w-full rounded-xl border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">Expiration Date</label>
            <input
              type="date"
              {...register("expiration_date")}
              className="w-full rounded-xl border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">Requested Limit (USD)</label>
            <input
              type="number"
              {...register("requested_limit")}
              className="w-full rounded-xl border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">Estimated Premium (USD)</label>
            <input
              type="number"
              {...register("premium_estimate")}
              className="w-full rounded-xl border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700"
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
          <button
            type="button"
            onClick={() => router.back()}
            className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold dark:border-slate-700"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded-xl bg-sky-600 px-5 py-2 text-xs font-semibold text-white hover:bg-sky-500 disabled:opacity-50"
          >
            {isSubmitting ? "Creating..." : "Create Submission & Proceed to Intake"}
          </button>
        </div>
      </form>
    </div>
  );
}
