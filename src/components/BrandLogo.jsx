import React, { useState } from "react";

export default function BrandLogo({
  src,
  alt,
  fallbackLabel,
  className = "brand-logo-img",
}) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <span className="logo-placeholder" title={alt} aria-label={alt}>
        {fallbackLabel || alt}
      </span>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      onError={() => setFailed(true)}
    />
  );
}

