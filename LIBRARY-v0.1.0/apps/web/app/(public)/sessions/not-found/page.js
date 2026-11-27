import { redirect } from "next/navigation";

export default function SessionNotFoundAlias() {
  redirect("/others/404");
}
