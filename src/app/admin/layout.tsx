import type { Metadata } from "next";
import "./admin.css";

export const metadata: Metadata = {
  title: "BYTEX Admin",
  robots: { index: false, follow: false, noarchive: true },
};

export default function AdminRootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="admin-root" dir="rtl">
      {children}
    </div>
  );
}
