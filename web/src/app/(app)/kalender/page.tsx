import { redirect } from "next/navigation";

// The calendar is a view of the Task page now; old links and bookmarks land there.
export default function Kalender() {
  redirect("/tugas?view=kalender");
}
