import type { SessionSummary } from "@detecteur/score";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "";

export interface SessionResponse {
  id: string;
  receivedAt: string;
  stored: boolean;
  feedback: string;
  summary: SessionSummary;
}

export async function sendSession(summary: SessionSummary): Promise<SessionResponse> {
  const res = await fetch(`${API_BASE}/api/sessions`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(summary),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`API ${res.status} ${text.slice(0, 200)}`);
  }
  return res.json();
}
