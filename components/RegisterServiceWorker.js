"use client";
// Turns on the service worker (public/sw.js) on the live site.
// It shows a friendly offline page instead of a browser error when there is no internet.
import { useEffect } from "react";

export default function RegisterServiceWorker() {
  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);
  return null;
}
