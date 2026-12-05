"use client";

export function CookieSettingsButton({ children }: { children: string }) {
  return (
    <button
      type="button"
      onClick={() =>
        window.dispatchEvent(new Event("bytex:open-cookie-settings"))
      }
      className="border-0 bg-transparent p-0 text-inherit underline underline-offset-4 hover:text-teal"
    >
      {children}
    </button>
  );
}
