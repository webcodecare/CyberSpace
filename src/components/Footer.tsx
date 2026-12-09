import Link from "next/link";
import { getDict, type Locale } from "@/lib/i18n";
import { directionsUrl, isOfficeLocation, localizeOffice } from "@/lib/office";
import { CACHE_TAGS, serverGet } from "@/lib/server-api";
import Logo from "./Logo";

// About Us and Contact Us lead the list.
const LINKS = [
  ["about", "/about"],
  ["contact", "/contact"],
  ["home", ""],
  ["team", "/team"],
  ["products", "/shop"],
  ["solutions", "/solutions"],
  ["projects", "/projects"],
  ["news", "/news"],
  ["careers", "/careers"],
] as const;

const PHONE = "+994 12 404 74 45";
const EMAIL = "info@cyberspace.az";

const icon = {
  viewBox: "0 0 24 24",
  width: 18,
  height: 18,
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.7,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

export default async function Footer({ lang }: { lang: Locale }) {
  const t = getDict(lang);
  const f = t.footer;

  // Same admin-managed office as the Contact page; falls back to the static city line.
  const saved = await serverGet<unknown>("/settings/office", null, [CACHE_TAGS.office]);
  const office = isOfficeLocation(saved) ? saved : null;
  const address = office ? localizeOffice(office, lang).address : f.address;

  return (
    <footer className="footer">
      <div className="container footer__grid">
        <div className="footer__brand">
          <Logo light />
          <p className="footer__about">{f.about}</p>
        </div>

        <nav aria-label={f.quick} className="footer__quick">
          <h2 className="footer__h">{f.quick}</h2>
          <ul className="footer__list footer__list--cols">
            {LINKS.map(([key, href]) => (
              <li key={key}>
                <Link href={`/${lang}${href}`}>
                  {key === "about" ? f.aboutUs : key === "contact" ? f.contactUs : t.nav[key]}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <h2 className="footer__h">{f.contact}</h2>
          <ul className="footer__contact">
            <li>
              <span className="footer__ico"><svg {...icon}>
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                <circle cx="12" cy="10" r="3" />
              </svg></span>
              <span>
                <strong>Cyberspace.az</strong>
                {address}
                {office && (
                  <a
                    className="footer__dir"
                    href={directionsUrl(office)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {f.getDirections} →
                  </a>
                )}
              </span>
            </li>
            <li>
              <span className="footer__ico"><svg {...icon}>
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 12a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.62 1h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 8.6a16 16 0 0 0 6.29 6.29l.97-.97a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" />
              </svg></span>
              <a href={`tel:${PHONE.replace(/\s/g, "")}`}>{PHONE}</a>
            </li>
            <li>
              <span className="footer__ico"><svg {...icon}>
                <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                <polyline points="22,6 12,13 2,6" />
              </svg></span>
              <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
            </li>
          </ul>
        </div>
      </div>
      <div className="container footer__legal">
        © {new Date().getFullYear()} Cyberspace.az. {f.rights}
      </div>
    </footer>
  );
}
