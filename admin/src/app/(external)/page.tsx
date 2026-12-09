import { redirect } from "next/navigation";

import { LOGIN_PATH } from "@/lib/session";

// The proxy sends signed-in users straight to /dashboard; everyone else lands on the login page.
export default function Page() {
  redirect(LOGIN_PATH);
}
