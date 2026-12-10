import type { Locale } from "@/lib/i18n";
import { SOLUTION_LABELS } from "@/lib/solutions-text";
import type { SolutionCategoryDetail } from "@/redux/fetchers/solution/solutionApi";
import BundleCard from "./BundleCard";
import SolutionIcon from "./SolutionIcon";
import { sectionText } from "./types";

const isPhoto = (icon: string | null | undefined) => !!icon && /^(https?:)?\/\//.test(icon);

/**
 * Every section is always open (no accordion).
 * A section with an uploaded image is a zigzag row: image and content swap sides row by row.
 * A section without one keeps the earlier card look: header bar on top, bundles centred below.
 */
export default function SectionZigzag({
  sections,
  lang,
}: {
  sections: SolutionCategoryDetail["sections"];
  lang: Locale;
}) {
  const L = SOLUTION_LABELS[lang];
  let photoIndex = 0;

  return (
    <div className="solx-sections">
      {sections.map((s) => {
        const x = sectionText(s, lang);
        const photo = isPhoto(s.icon) ? s.icon : null;
        // A lone bundle in a section without an image spans the full card width.
        const single = !photo && s.bundles.length === 1;
        const bundles = (
          <div className={`solx-bundles${single ? " solx-bundles--single" : ""}`}>
            {s.bundles.map((b) => (
              <BundleCard key={b.id} bundle={b} lang={lang} />
            ))}
          </div>
        );

        if (!photo) {
          return (
            <section key={s.id} className="solx-section-card">
              <header className="solx-section-card__bar">
                <span className="solx-section-card__icon">
                  <SolutionIcon icon={s.icon} size={20} />
                </span>
                <span className="solx-section-card__text">
                  <span className="solx-section-card__title">
                    {x.title}
                    <span className="solx-pill">{L.bundleCount(s.bundles.length)}</span>
                  </span>
                  {x.description && <span className="solx-section-card__desc">{x.description}</span>}
                </span>
              </header>
              <div className="solx-section-card__body">{bundles}</div>
            </section>
          );
        }

        const flip = photoIndex++ % 2 === 1;
        return (
          <section key={s.id} className={`solx-zz${flip ? " is-flip" : ""}`}>
            <div className="solx-zz__media">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo} alt={x.title} loading="lazy" />
            </div>
            <div className="solx-zz__content">
              <h2 className="solx-zz__title">
                {x.title}
                <span className="solx-pill">{L.bundleCount(s.bundles.length)}</span>
              </h2>
              {x.description && <p className="solx-zz__desc">{x.description}</p>}
              {bundles}
            </div>
          </section>
        );
      })}
    </div>
  );
}
