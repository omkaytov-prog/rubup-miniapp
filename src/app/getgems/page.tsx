import { AuthProvider } from "@/components/sites/getgems/auth";
import { Footer } from "@/components/sites/getgems/Footer";
import { Header } from "@/components/sites/getgems/Header";
import { Banners, Catalog, Faq, Featured, LuckyBuys, TopAuctions, TopList } from "@/components/sites/getgems/Sections";
import { topCollections, topGifts, topStickers } from "@/components/sites/getgems/data";
import s from "@/components/sites/getgems/getgems.module.css";

export default function Home() {
  return (
    <AuthProvider>
    <div className={s.page}>
      <Header />
      <main className={s.main}>
        <Banners />
        <LuckyBuys />
        <TopList
          title="Топ коллекций"
          items={topCollections}
          tip="Рейтинг коллекций по объёму торгов за выбранный период."
        />
        <Featured />
        <TopList title="Топ подарков Телеграм" items={topGifts} />
        <TopList title="Топ стикеров" items={topStickers} withCreator />
        <TopAuctions />
        <Catalog />
        <Faq />
      </main>
      <Footer />
    </div>
    </AuthProvider>
  );
}
