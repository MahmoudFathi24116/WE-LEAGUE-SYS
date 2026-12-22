import React from "react";
import BrandLogo from "./BrandLogo";

export default function UpperBrandRibbon() {
  return (
    <div className="upper-ribbon no-print" aria-label="شريط الجهات والشعارات المؤسسية">
      <div className="ribbon-logos">
        <BrandLogo
          src="/logos/we-schools.png"
          alt="WE ومدارس WE للتكنولوجيا التطبيقية"
          fallbackLabel="WE Schools"
        />
        <span className="ribbon-divider" />
        <BrandLogo
          src="/logos/moete.png"
          alt="وزارة التربية والتعليم والتعليم الفني"
          fallbackLabel="MOETE"
        />
        <span className="ribbon-divider" />
        <BrandLogo
          src="/logos/mcit.png"
          alt="وزارة الاتصالات وتكنولوجيا المعلومات"
          fallbackLabel="MCIT"
        />
        <span className="ribbon-divider" />
        <BrandLogo
          src="/logos/gfd.png"
          alt="Galaxy for Development"
          fallbackLabel="GFD"
        />
      </div>

      <span className="badge badge-purple">دوري مدارس WE — المجموعة (5)</span>
    </div>
  );
}
