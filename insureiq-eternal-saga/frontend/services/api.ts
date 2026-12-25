"use client";

import { useSagaStore } from "@/stores/useSagaStore";

export function getApiBase(): string {
  if (process.env.NEXT_PUBLIC_API_URL) {
    return process.env.NEXT_PUBLIC_API_URL.replace(/\/$/, "");
  }
  if (typeof window !== "undefined") {
    const host = window.location.hostname || "localhost";
    const port = window.location.port === "3010" ? "8010" : "8000";
    return `http://${host}:${port}/api/v1`;
  }
  return "http://localhost:8000/api/v1";
}

export const API_BASE = getApiBase();

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function apiFetch<T = any>(path: string, init: RequestInit = {}): Promise<T> {
  const token = useSagaStore.getState().token;
  const headers = new Headers(init.headers || {});
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  if (!(init.body instanceof FormData) && !headers.has("Content-Type") && init.body) {
    headers.set("Content-Type", "application/json");
  }

  const res = await fetch(`${getApiBase()}${path}`, {
    ...init,
    headers,
  });

  if (res.status === 401 && path !== "/auth/login" && path !== "/auth/mfa/verify") {
    useSagaStore.getState().logout();
  }

  const text = await res.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { detail: text };
  }

  if (!res.ok) {
    throw new ApiError(res.status, data?.detail || `Request failed (${res.status})`);
  }
  return data as T;
}

export function documentDownloadUrl(documentId: string): string {
  const token = useSagaStore.getState().token || "";
  return `${getApiBase()}/documents/${documentId}/file?token=${encodeURIComponent(token)}`;
}
