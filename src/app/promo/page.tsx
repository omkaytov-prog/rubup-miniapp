import PromoContent from "@/components/sites/rubup/PromoContent";
import { Shell } from "@/components/sites/rubup/Shell";

export const metadata = { title: "RubUP" };

export default function PromoPage() {
  return (
    <Shell page="home">
      <PromoContent />
    </Shell>
  );
}
