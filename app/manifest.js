// Tells phones and computers how to install KaGuro AI as an app:
// its name, icon, colors, and which page opens first.
export default function manifest() {
  return {
    id: "/",
    name: "KaGuro AI",
    short_name: "KaGuro",
    description:
      "AI learning assistant for Filipino teachers: MATATAG-aligned lesson plans, quizzes, and slides in English and Filipino.",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#0038a8",
    lang: "en-PH",
    categories: ["education", "productivity"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
