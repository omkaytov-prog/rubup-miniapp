import { ChannelIcon, DuneIcon, GithubIcon, LogoFull, RateGemIcon, TwitterIcon, VkIcon } from "./icons";
import Link from "next/link";
import s from "./getgems.module.css";

const SOURCE = "https://getgems.io";
const ext = { target: "_blank", rel: "noreferrer" } as const;

const SOCIAL = [
  { label: "Канал", href: "https://t.me/getgemsrus", Icon: ChannelIcon },
  { label: "Twitter", href: "https://twitter.com/getgemsdotio", Icon: TwitterIcon },
  { label: "GitHub", href: "https://github.com/getgems-io", Icon: GithubIcon },
  { label: "ВКонтакте", href: "https://vk.com/getgems", Icon: VkIcon },
  { label: "Dune", href: "https://dune.com/the_open_platform/getgems", Icon: DuneIcon },
];

const MARKET = [
  ["Стикеры", `${SOURCE}/sticker-pack`],
  ["Бандлы", `${SOURCE}/nftbundles`],
  ["Pearls", `${SOURCE}/pearls`],
  ["Бренд", "https://www.figma.com/deck/NRE4WYiDv0lRhCn8Blf7r4"],
  ["Авторам NFT", `${SOURCE}/creators`],
  ["Условия", `${SOURCE}/terms-of-service`],
  ["Политика конфиденциальности", `${SOURCE}/privacy-policy`],
];

const CONTACTS = [
  ["Бот Поддержки", "https://t.me/nfton_bot"],
  ["support@getgems.io", "mailto:support@getgems.io"],
  ["LLMs.txt", `${SOURCE}/llms.txt`],
];

export function Footer() {
  return (
    <footer className={s.footer}>
      <div className={s.footerTop}>
        <div className={s.footerInfo}>
          <Link href="/" className={s.logo} aria-label="Getgems">
            <LogoFull />
          </Link>
          <div className={s.footerSub}>
            Getgems — дом NFT проектов на The Open Network. Cоздавайте, продавайте или коллекционируйте NFT на маркетплейсе.
          </div>
          <div className={s.footerSocial}>
            {SOCIAL.map(({ label, href, Icon }) => (
              <a key={label} href={href} {...ext} className={s.socialBtn}>
                <Icon width={20} height={20} />
                {label}
              </a>
            ))}
          </div>
        </div>
        <div className={s.footerCols}>
          <div className={s.footerCol}>
            <div className={s.footerColTitle}>Маркетплейс</div>
            {MARKET.map(([label, href]) => (
              <a key={label} href={href} {...ext} className={s.footerLink}>
                {label}
              </a>
            ))}
          </div>
          <div className={s.footerCol}>
            <div className={s.footerColTitle}>Контакты</div>
            {CONTACTS.map(([label, href]) => (
              <a key={label} href={href} {...ext} className={s.footerLink}>
                {label}
              </a>
            ))}
          </div>
        </div>
      </div>
      <div className={s.footerBottom}>
        <a href="https://ton.org/" {...ext}>
          На основе <RateGemIcon /> TON
        </a>
      </div>
    </footer>
  );
}
