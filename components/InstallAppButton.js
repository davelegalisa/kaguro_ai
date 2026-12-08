"use client";
// "Download App" button. On Android and computers it opens the browser's Install window.
// On iPhone, and in Facebook or Messenger, it shows the steps to install instead,
// because those browsers don't let a website start the install.
import { useState, useSyncExternalStore } from "react";
import {
  detectPlatform,
  forgetOffer,
  getOffer,
  isInstalledApp,
  subscribeToDisplayMode,
  subscribeToOffer,
} from "@/lib/installPrompt";

const STEPS = {
  android: {
    title: "Install KaGuro AI",
    steps: [
      <>Tap the <b>⋮</b> menu at the top right of Chrome.</>,
      <>Tap <b>Install app</b> or <b>Add to Home screen</b>.</>,
      <>Tap <b>Install</b>.</>,
    ],
    note: "If you don't see Install app, KaGuro AI may already be on your phone. Check your home screen or app list.",
  },
  samsung: {
    title: "Install KaGuro AI",
    steps: [
      <>Tap the <b>≡</b> menu at the bottom right.</>,
      <>Tap <b>Add page to</b>, then <b>Home screen</b>.</>,
      <>Tap <b>Add</b>.</>,
    ],
  },
  ios: {
    title: "Add KaGuro AI to your iPhone",
    steps: [
      <>In Safari, tap <b>⋯</b> at the bottom of the screen, then tap <b>Share</b>. (On some iPhones the Share button is already there.)</>,
      <>Scroll down and tap <b>Add to Home Screen</b>.</>,
      <>Keep <b>Open as Web App</b> turned on, then tap <b>Add</b>.</>,
    ],
    note: "iPhones don't allow one-tap installs from websites, so these steps are needed.",
  },
  inapp: {
    title: "Open KaGuro AI in Chrome first",
    steps: [
      <>You opened this link inside Facebook or Messenger, which can&apos;t install apps.</>,
      <>Tap <b>⋮</b> or <b>⋯</b> at the top right, then tap <b>Open in Chrome</b> or <b>Open in browser</b>.</>,
      <>In Chrome, tap <b>Download App</b> again.</>,
    ],
    copyLink: true,
  },
  "inapp-ios": {
    title: "Open KaGuro AI in Safari first",
    steps: [
      <>You opened this link inside Facebook or Messenger, which can&apos;t install apps.</>,
      <>Tap <b>⋯</b> and choose <b>Open in Safari</b> or <b>Open in external browser</b>.</>,
      <>In Safari, tap <b>Download App</b> again.</>,
    ],
    copyLink: true,
  },
  desktop: {
    title: "Install KaGuro AI on this computer",
    steps: [
      <>Use Chrome or Microsoft Edge.</>,
      <>Click the install icon at the right end of the address bar.</>,
      <>Click <b>Install</b>.</>,
    ],
    note: "To use KaGuro AI on your phone, open this website on your phone and tap Download App there.",
  },
  installed: {
    title: "KaGuro AI is installed!",
    steps: [<>Look for the <b>KaGuro</b> icon on your home screen or in your app list.</>],
  },
};

const noOffer = () => null;
const notInstalled = () => false;

function DownloadIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 4v11" />
      <path d="m7 10 5 5 5-5" />
      <path d="M5 20h14" />
    </svg>
  );
}

export default function InstallAppButton({ className = "btn-primary", label = "Download App", showIcon = true }) {
  const offer = useSyncExternalStore(subscribeToOffer, getOffer, noOffer);
  const installed = useSyncExternalStore(subscribeToDisplayMode, isInstalledApp, notInstalled);
  const [help, setHelp] = useState(null);
  const [copied, setCopied] = useState(false);

  // Already inside the installed app: nothing to download.
  if (installed) return null;

  async function handleClick() {
    if (offer) {
      offer.prompt();
      const { outcome } = await offer.userChoice;
      forgetOffer();
      if (outcome === "accepted") setHelp("installed");
      return;
    }
    if (typeof navigator.install === "function") {
      try {
        await navigator.install();
        setHelp("installed");
        return;
      } catch (error) {
        if (error?.name === "AbortError") return; // the teacher pressed Cancel
      }
    }
    setHelp(detectPlatform());
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  const info = help ? STEPS[help] : null;

  return (
    <>
      <button type="button" onClick={handleClick} className={className}>
        {showIcon && <DownloadIcon />}
        {label}
      </button>

      {info && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-tinta/40 p-4 sm:items-center"
          onClick={() => setHelp(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="install-help-title"
            className="w-full max-w-md rounded-md bg-white p-6 text-left text-tinta shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="install-help-title" className="font-display text-xl font-semibold">{info.title}</h2>
            <ol className="mt-4 space-y-3 text-sm">
              {info.steps.map((step, i) => (
                <li key={i} className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[3px] bg-pisara text-xs font-semibold text-white">
                    {i + 1}
                  </span>
                  <span className="pt-0.5">{step}</span>
                </li>
              ))}
            </ol>
            {info.note && <p className="mt-4 text-xs text-tinta/60">{info.note}</p>}
            <div className="mt-6 flex flex-wrap justify-end gap-3">
              {info.copyLink && (
                <button type="button" onClick={copyLink} className="btn-secondary">
                  {copied ? "Link copied!" : "Copy link"}
                </button>
              )}
              <button type="button" onClick={() => setHelp(null)} className="btn-primary">
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
