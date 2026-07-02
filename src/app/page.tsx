import { HomeFaqJsonLd } from "@/widgets/page-home/HomeFaqJsonLd";
import { HomePageClient } from "@/widgets/page-home/HomePageClient";
import { HomeProductJsonLd } from "@/widgets/page-home/HomeProductJsonLd";

export const revalidate = 3600;

export default function HomePage() {
  return (
    <>
      <HomeFaqJsonLd />
      <HomeProductJsonLd />
      <HomePageClient />
    </>
  );
}
