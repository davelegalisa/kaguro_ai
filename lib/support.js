// The email address teachers write to for help and account deletion.
// Set NEXT_PUBLIC_SUPPORT_EMAIL in .env.local and on Vercel.
export const SUPPORT_EMAIL = process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "";

export function deletionRequestLink() {
  const subject = encodeURIComponent("Delete my KaGuro AI account");
  const body = encodeURIComponent(
    "Please delete my KaGuro AI account and all of its data.\n\nThe email address I signed up with: "
  );
  return `mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`;
}
