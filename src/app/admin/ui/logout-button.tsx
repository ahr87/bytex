"use client";

import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export default function AdminLogoutButton() {
  const router = useRouter();

  async function logout() {
    await authClient.signOut();
    router.replace("/admin/login");
    router.refresh();
  }

  return (
    <button
      className="admin-button admin-button-secondary admin-small-button"
      onClick={logout}
      type="button"
    >
      تسجيل الخروج
    </button>
  );
}
