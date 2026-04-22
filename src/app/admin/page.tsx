import { isAdminFromServerCookies } from "@/lib/adminAuth";

import { AdminClient } from "./ui";

export default async function AdminPage() {
  const session = await isAdminFromServerCookies();
  const authed = session.ok;

  return (
    <div className="mx-auto w-full max-w-3xl px-6 py-10">
      <AdminClient authed={authed} />
    </div>
  );
}

