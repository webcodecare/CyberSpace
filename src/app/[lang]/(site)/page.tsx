import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { formatDay } from "@/lib/format";
import { getDict, isLocale } from "@/lib/i18n";
import { pageMeta } from "@/lib/seo";
import { CACHE_TAGS, serverGet } from "@/lib/server-api";
import { FadeDown, FadeLeft, FadeRight, FadeUp, ZoomIn } from "@/components/Motion";
import PartnersCarousel from "@/components/PartnersCarousel";
import FeaturedProductsSlider from "@/components/FeaturedProductsSlider";
import HomeIndustries from "@/components/industries/HomeIndustries";
import heroSvg from "@/assets/animated-ai-hero.svg";
import logo_akronex from "@/assets/Logo/akronex_logo_-removebg-preview.png";
import logo_canon from "@/assets/Logo/Canon_logo-removebg-preview.png";
import logo_dell from "@/assets/Logo/Dell_logo.png";
import logo_fanvil from "@/assets/Logo/Fanvil-Logo.png";
import logo_hp from "@/assets/Logo/HP Logo.png";
import logo_huawei from "@/assets/Logo/Huawei logo.png";
import logo_huaweiEkit from "@/assets/Logo/Huawei-Ekit.png";
import logo_lenovo from "@/assets/Logo/Lenovo_logo-removebg-preview.png";
import logo_rubezh from "@/assets/Logo/Rubezh.png";
import logo_sauter from "@/assets/Logo/sauter.png";
import logo_schneider from "@/assets/Logo/Schneider_Electric-Logo.wine.png";
import logo_yeastar from "@/assets/Logo/Yeastar.png";

const TESTIMONIALS = [
  {
    quote: {
      en: "Cyberspace delivered and installed our entire server room in under two weeks. The team was professional and the documentation was spotless.",
      az: "Cyberspace bütün server otağımızı iki həftə ərzində çatdırdı və quraşdırdı. Komanda peşəkar idi, sənədlər mükəmməl idi.",
      ru: "Cyberspace смонтировала весь наш серверный зал менее чем за две недели. Команда профессиональна, документация безупречна.",
    },
    name: "Anar Həsənov",
    role: {
      en: "IT Director, Kapital Bank",
      az: "IT Direktoru, Kapital Bank",
      ru: "IT-директор, Kapital Bank",
    },
    initials: "AH",
    bg: "#1457d9",
  },
  {
    quote: {
      en: "Their FortiGate deployment replaced our aging firewall and cut security incidents by 80%. Excellent pre-sales advice and post-sales support.",
      az: "Onların FortiGate yerləşdirilməsi köhnə firewall-umuzu əvəz etdi və təhlükəsizlik insidentlərini 80% azaltdı. Əla satış öncəsi məsləhət və satış sonrası dəstək.",
      ru: "Их развёртывание FortiGate заменило наш устаревший межсетевой экран и сократило число инцидентов безопасности на 80%. Отличные пред- и постпродажные консультации.",
    },
    name: "Günay Əliyeva",
    role: { en: "CTO, AzərGold", az: "CTO, AzərGold", ru: "CTO, AzərGold" },
    initials: "GƏ",
    bg: "#059669",
  },
  {
    quote: {
      en: "We've sourced all our HP and Lenovo workstations through Cyberspace for three years. Pricing is competitive and delivery is always on time.",
      az: "Biz üç ildir bütün HP və Lenovo iş stansiyalarımızı Cyberspace vasitəsilə əldə edirik. Qiymətlər rəqabətlidir və çatdırılma həmişə vaxtındadır.",
      ru: "Три года мы закупаем все рабочие станции HP и Lenovo через Cyberspace. Цены конкурентны, доставка всегда вовремя.",
    },
    name: "Rauf Məmmədov",
    role: {
      en: "Procurement Lead, SOCAR",
      az: "Satınalma Rəhbəri, SOCAR",
      ru: "Руководитель закупок, SOCAR",
    },
    initials: "RM",
    bg: "#7c3aed",
  },
];

const CLIENTS = [
  { name: "Akronex", src: logo_akronex },
  { name: "Canon", src: logo_canon },
  { name: "Dell", src: logo_dell },
  { name: "Fanvil", src: logo_fanvil },
  { name: "HP", src: logo_hp },
  { name: "Huawei", src: logo_huawei },
  { name: "Huawei eKit", src: logo_huaweiEkit },
  { name: "Lenovo", src: logo_lenovo },
  { name: "Rubezh", src: logo_rubezh },
  { name: "Sauter", src: logo_sauter },
  { name: "Schneider Electric", src: logo_schneider },
  { name: "Yeastar", src: logo_yeastar },
];

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = getDict(lang);
  return pageMeta(lang, "", `Cyberspace — ${t.home.heroTitle}`, t.home.heroText);
}

type HomePartner = {
  id: number;
  name: string;
  logoUrl: string | null;
  websiteUrl: string | null;
  descEN: string | null;
  descAZ: string | null;
  descRU: string | null;
  categoryAZ: string | null;
  categoryEN: string | null;
  categoryRU: string | null;
  suppliesAZ: string | null;
  suppliesEN: string | null;
  suppliesRU: string | null;
};
type HomeNews = {
  id: number;
  slug: string;
  imageUrl: string | null;
  publishedAt: string | null;
  translations: { lang: string; title: string; excerpt: string | null }[];
};

const fetchActivePartners = () =>
  serverGet<HomePartner[]>("/partners/active", [], [CACHE_TAGS.partners]);
const fetchPublishedNews = () => serverGet<HomeNews[]>("/news/published", [], [CACHE_TAGS.news]);

export default async function Home({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDict(lang);
  const h = t.home;
  const stats = [
    ["28+", h.statYears],
    ["100+", h.statBrands],
    ["1000+", h.statCustomers],
    ["50+", h.statTeam],
  ];
  const L = lang as "en" | "az" | "ru";

  const [partners, newsItems] = await Promise.all([
    fetchActivePartners(),
    fetchPublishedNews(),
  ]);

  return (
    <>
      {/* ── Hero ── */}
      <section className="hero">
        <div className="container hero__inner">
          <div className="hero__copy">
            <FadeDown>
              <p className="eyebrow">{h.eyebrow}</p>
            </FadeDown>
            <FadeDown delay={0.06}>
              <h1>{h.heroTitle}</h1>
            </FadeDown>
            <FadeUp delay={0.12}>
              <p className="hero__text">{h.heroText}</p>
            </FadeUp>
            <FadeUp delay={0.2} className="hero__cta">
              <Link href={`/${lang}/shop`} className="btn btn--primary btn--lg">
                {h.exploreProducts}
              </Link>
            </FadeUp>
          </div>

          <FadeLeft delay={0.1}>
            <div className="hero__art-wrap">
              <Image
                src={heroSvg}
                alt="Animated AI Technology"
                className="hero__art"
                priority
                unoptimized
              />
            </div>
          </FadeLeft>
        </div>
      </section>

      {/* ── Featured Products (admin-selected) ── */}
      <FeaturedProductsSlider lang={L} />

      {/* ── Client Logos ── */}
      <FadeUp className="client-strip">
        <div className="client-marquee" aria-label="Client list">
          <div className="client-marquee__track">
            {Array.from({ length: 12 }, () => CLIENTS).flat().map((c, i) => (
              <span key={i} className="client-logo">
                <Image src={c.src} alt={c.name} height={28} sizes="120px" />
              </span>
            ))}
          </div>
        </div>
        <div className="client-marquee client-marquee--reverse" aria-hidden="true">
          <div className="client-marquee__track">
            {Array.from({ length: 12 }, () => [...CLIENTS].reverse())
              .flat()
              .map((c, i) => (
                <span key={i} className="client-logo">
                  <Image src={c.src} alt={c.name} height={28} sizes="120px" />
                </span>
              ))}
          </div>
        </div>
      </FadeUp>

      {/* ── Industries We Serve ── */}
      <HomeIndustries lang={L} />

      {/* ── Stats Band ── */}
      <section className="band">
        <div className="container band__inner">
          <FadeRight>
            <h2>{h.aboutTitle}</h2>
            <p>{h.aboutText}</p>
            <Link href={`/${lang}/about`} className="btn btn--primary">
              {h.aboutBtn}
            </Link>
          </FadeRight>
          <FadeLeft delay={0.08}>
            <dl className="stats">
              {stats.map(([n, l]) => (
                <div key={l}>
                  <dt>{n}</dt>
                  <dd>{l}</dd>
                </div>
              ))}
            </dl>
          </FadeLeft>
        </div>
      </section>

      {/* ── Testimonials ── */}
      <section className="testimonials-section">
        <div className="container">
          <FadeUp className="cats-head">
            <div>
              <p className="eyebrow cats-eyebrow">
                {{ en: "Client Stories", az: "Müştəri Hekayələri", ru: "Истории клиентов" }[L]}
              </p>
              <h2>
                {
                  {
                    en: "What our clients say",
                    az: "Müştərilərimiz nə deyir",
                    ru: "Что говорят наши клиенты",
                  }[L]
                }
              </h2>
            </div>
          </FadeUp>
          <div className="testimonial-grid">
            {TESTIMONIALS.map((tm, i) => (
              <FadeUp key={i} delay={i * 0.08} className="testimonial-card">
                <div className="testimonial-card__stars">★★★★★</div>
                <p className="testimonial-card__quote">{tm.quote[L]}</p>
                <div className="testimonial-card__author">
                  <div className="testimonial-card__avatar" style={{ background: tm.bg }}>
                    {tm.initials}
                  </div>
                  <div>
                    <p className="testimonial-card__name">{tm.name}</p>
                    <p className="testimonial-card__role">{tm.role[L]}</p>
                  </div>
                </div>
              </FadeUp>
            ))}
          </div>
        </div>
      </section>

      {/* ── Partners ── */}
      {partners.length > 0 && (
        <section className="partners-section">
          <div className="container">
            <FadeUp className="cats-head">
              <div>
                <p className="eyebrow cats-eyebrow">
                  {
                    {
                      en: "Authorised reseller",
                      az: "Səlahiyyətli distribütor",
                      ru: "Авторизованный реселлер",
                    }[L]
                  }
                </p>
                <h2 className="cats-title">{h.partnersTitle}</h2>
              </div>
            </FadeUp>
            <FadeUp>
              <PartnersCarousel partners={partners} lang={lang} />
            </FadeUp>
          </div>
        </section>
      )}

      {/* ── News ── */}
      {newsItems.length > 0 && (
        <section className="container section">
          <FadeUp className="section__head">
            <h2>{h.newsTitle}</h2>
            <Link href={`/${lang}/news`} className="more">
              {t.common.viewAll} →
            </Link>
          </FadeUp>
          <div className="newsgrid">
            {newsItems.slice(0, 4).map((n, i) => {
              const trans =
                n.translations.find((tr) => tr.lang === L.toUpperCase()) ?? n.translations[0];
              return (
                <FadeUp key={n.id} delay={i * 0.08}>
                  <Link href={`/${lang}/news/${n.slug}`} className="news-full-card">
                    <div className="news-full-card__img-wrap">
                      {n.imageUrl ? (
                        <Image
                          src={n.imageUrl}
                          alt={trans?.title ?? n.slug}
                          width={400}
                          height={220}
                          className="news-full-card__img"
                          unoptimized
                          loading="lazy"
                        />
                      ) : (
                        <div className="news-full-card__img-placeholder" aria-hidden="true" />
                      )}
                    </div>
                    <div className="news-full-card__body">
                      <div className="news-full-card__top">
                        {n.publishedAt && (
                          <time dateTime={n.publishedAt} className="news-full-card__date">
                            {formatDay(n.publishedAt, lang)}
                          </time>
                        )}
                      </div>
                      <h3 className="news-full-card__title">{trans?.title ?? n.slug}</h3>
                    </div>
                  </Link>
                </FadeUp>
              );
            })}
          </div>
        </section>
      )}
    </>
  );
}
