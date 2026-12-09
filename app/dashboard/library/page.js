"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import ResourceEditor from "@/components/ResourceEditor";
import { getSupabase } from "@/lib/supabaseClient";
import { OTHER_TYPES, RESOURCE_TYPES, typeLabel } from "@/lib/options";

// Plain data helpers (no React state inside).
async function fetchList() {
  const { data } = await getSupabase()
    .from("resources")
    .select("id, type, title, subject, grade_level, language, updated_at")
    .order("updated_at", { ascending: false });
  return data ?? [];
}

async function fetchResource(id) {
  const { data } = await getSupabase().from("resources").select("*").eq("id", id).single();
  return data && { id: data.id, type: data.type, input: data.input, content: data.content };
}

// Item analysis reports open on their own page instead of the generator's editor.
const OWN_PAGE = { item_analysis: (id) => `/dashboard/item-analysis?id=${id}` };

export default function LibraryPage() {
  const router = useRouter();
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState("all");
  const [open, setOpen] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetchList().then((list) => {
      if (!active) return;
      setItems(list);
      setLoading(false);
    });
    // The dashboard links here with ?open=<id>
    const id = new URLSearchParams(window.location.search).get("open");
    if (id)
      fetchResource(id).then((r) => {
        if (!active || !r) return;
        if (OWN_PAGE[r.type]) router.replace(OWN_PAGE[r.type](r.id));
        else setOpen(r);
      });
    return () => {
      active = false;
    };
  }, [router]);

  async function reload() {
    setItems(await fetchList());
  }

  async function openResource(item) {
    if (OWN_PAGE[item.type]) return router.push(OWN_PAGE[item.type](item.id));
    const resource = await fetchResource(item.id);
    if (resource) setOpen(resource);
  }

  async function remove(item) {
    if (!window.confirm(`Delete "${item.title}"? This cannot be undone.`)) return;
    await getSupabase().from("resources").delete().eq("id", item.id);
    reload();
  }

  if (open) {
    return (
      <div className="mx-auto max-w-5xl">
        <ResourceEditor key={open.id} resource={open} onBack={() => { setOpen(null); reload(); }} />
      </div>
    );
  }

  const shown = filter === "all" ? items : items.filter((i) => i.type === filter);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold">My Library</h1>
        <p className="mt-1 text-tinta/60">Everything you&apos;ve saved. Open one to edit or download it again.</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {[{ id: "all", label: "All" }, ...RESOURCE_TYPES, ...OTHER_TYPES].map((t) => (
          <button key={t.id} onClick={() => setFilter(t.id)}
            className={`rounded-[4px] px-4 py-1.5 text-sm font-semibold ${filter === t.id ? "bg-pisara text-white" : "bg-white text-tinta/70"}`}>
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-sm text-tinta/60">Loading…</p>
      ) : shown.length === 0 ? (
        <p className="card text-sm text-tinta/60">No saved resources yet.</p>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {shown.map((item) => (
            <li key={item.id} className="card flex items-start justify-between gap-3">
              <button className="text-left" onClick={() => openResource(item)}>
                <p className="text-xs font-semibold uppercase tracking-wide text-pisara">{typeLabel(item.type)}</p>
                <p className="font-semibold hover:text-pisara">{item.title}</p>
                <p className="text-xs text-tinta/60">
                  {[item.subject, item.grade_level, item.language, new Date(item.updated_at).toLocaleDateString("en-PH")]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </button>
              <button className="btn-ghost text-gumamela" onClick={() => remove(item)}>Delete</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
