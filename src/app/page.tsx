import { redirect } from "next/navigation";

// L'accueil est la liste des incidents ; sans session, elle renvoie elle-même vers /login.
export default function Home() {
  redirect("/incidents");
}
