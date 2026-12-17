import { Hero } from "@/components/sites/rubup/home/Hero";
import { PromoTiles } from "@/components/sites/rubup/home/HomeParts";
import { LiveFeed } from "@/components/sites/rubup/LiveFeed";
import { Shell } from "@/components/sites/rubup/Shell";

export default function HomePage() {
  return (
    <Shell page="home">
      <div className="hm">
        <h1 className="sr-only">RubUP: акции и бонусы</h1>
        <div className="hm-promo">
          <section className="hpb" aria-label="Акции и бонусы RubUP">
            <div className="hpb__main"><Hero /></div>
            <PromoTiles />
          </section>
        </div>
        <LiveFeed className="hm-live" />
      </div>
    </Shell>
  );
}
