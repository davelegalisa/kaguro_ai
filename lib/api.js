// Browser helper: sends the generator form to /api/generate with the teacher's access token.
import { getSupabase } from "./supabaseClient";

export async function generateResource(form) {
  const { data } = await getSupabase().auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error("Please log in again.");

  const response = await fetch("/api/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(form),
  });

  const json = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(json.error || `The server took too long or failed (error ${response.status}). Try again.`);
  }
  return json; // { content, input, usage }
}
