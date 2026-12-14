// Every Vercel Preview of this branch is a fictional-data-only review space.
export function isIsolatedPreview() {
  return (
    process.env.VERCEL_ENV === "preview" ||
    process.env.BOSTONS_PREVIEW_ONLY === "1"
  );
}
