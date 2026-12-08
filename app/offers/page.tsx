import { redirect } from "next/navigation";

export default function OffersPage() {
  redirect("/shop/all?deals=true");
}
