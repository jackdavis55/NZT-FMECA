import { notFound } from "next/navigation";
import { Workspace } from "@/components/workspace";
import { loadReference } from "@/lib/reference";
import { calendarDate } from "@/lib/reliability";
import { routes, type View } from "@/lib/routes";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ view: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function isView(view: string): view is View {
  return Object.hasOwn(routes, view);
}

export async function generateMetadata({ params }: Props) {
  const { view } = await params;
  return isView(view) ? { title: routes[view] } : {};
}

export default async function Page({ params, searchParams }: Props) {
  const { view } = await params;
  if (!isView(view)) notFound();
  const query = await searchParams;
  const filters = Object.fromEntries(Object.entries(query).filter((entry): entry is [string, string] => typeof entry[1] === "string"));
  const reference = await loadReference();
  return <Workspace key={view + JSON.stringify(filters)} view={view} initial={filters} today={calendarDate()} {...reference} />;
}
