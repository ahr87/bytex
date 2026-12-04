"use client";

import Link from "next/link";

export function AdminE2ENavigation() {
  return (
    <Link
      aria-hidden="true"
      className="sr-only"
      data-testid="admin-e2e-pages-navigation"
      href="/admin/pages"
      tabIndex={-1}
    >
      Open admin pages for browser test
    </Link>
  );
}
