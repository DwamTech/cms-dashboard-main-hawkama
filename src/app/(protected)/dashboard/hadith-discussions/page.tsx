import { ScientificPublicationPage, type PublicationQuery } from "@/features/hadith-discussions/scientific-publication-page";

export default function Page({ searchParams }: { searchParams: Promise<PublicationQuery> }) {
  return <ScientificPublicationPage kind="hadith-discussions" searchParams={searchParams} />;
}
