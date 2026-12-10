import type { Locale } from "@/lib/i18n";
import { pickLang } from "@/components/projects/types";
import type { SolutionShowcase } from "@/redux/fetchers/solution/solutionApi";

/**
 * Admin-made showcases: image and rich description, swapping sides row by row.
 * The description HTML is sanitized by the backend before it is stored.
 */
export default function ShowcaseZigzag({
  showcases,
  lang,
}: {
  showcases: SolutionShowcase[];
  lang: Locale;
}) {
  if (!showcases.length) return null;
  return (
    <div className="sx-show">
      {showcases.map((s, i) => {
        const html = pickLang(s.translations, lang)?.description ?? "";
        return (
          <section key={s.id} className={`sx-show__row${i % 2 ? " is-flip" : ""}`}>
            <div className="sx-show__media">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.image} alt="" loading={i === 0 ? "eager" : "lazy"} />
            </div>
            <div className="sx-show__text rich-content" dangerouslySetInnerHTML={{ __html: html }} />
          </section>
        );
      })}
    </div>
  );
}
