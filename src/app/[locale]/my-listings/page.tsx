import { redirect } from "next/navigation";

// Legacy route — the user panel now lives at /dashboard
export default function MyListingsPage() {
  redirect("/dashboard");
}
