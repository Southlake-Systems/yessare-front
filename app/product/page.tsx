import { redirect } from "next/navigation";

export default async function LegacyProductListPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const params = await searchParams;
  const page = Number(params.page) || 1;
  redirect(page > 1 ? `/shop/all?page=${page}` : "/shop/all");
}
