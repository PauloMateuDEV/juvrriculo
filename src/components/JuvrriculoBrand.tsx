import React from "react";

export const BRAND_IDENTITY_IMAGE_URL =
  "/assets/aistudio/Gemini_Generated_Image_pktvwgpktvwgpktv_cd4747e0.jpeg";

export const MAIN_LOGO_IMAGE_URL =
  "/assets/aistudio/juvrriculo_logo_principal.png";

export const MAIN_LOGO_WHITE_IMAGE_URL =
  "/assets/aistudio/juvrriculo_logo_principal_white.png";

export const WORDMARK_IMAGE_URL =
  "/assets/aistudio/juvrriculo_wordmark.png";

export const WORDMARK_WHITE_IMAGE_URL =
  "/assets/aistudio/juvrriculo_wordmark_white.png";

/**
 * Official Juvrrículo Small Circular Blue Emblem Icon ("A logo pequena azul"):
 * A smiling curriculum sheet with folded corner & lines, launched by a paper airplane
 * with motion lines and hand-drawn stars/sparkles on the official Royal Blue circle.
 */
export function JuvrriculoMarkSvg({
  className = "w-10 h-10",
  variant = "blue-circle",
}: {
  className?: string;
  variant?: "blue-circle" | "navy-line" | "white-line";
}) {
  if (variant === "blue-circle") {
    return (
      <svg
        viewBox="0 0 120 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-hidden="true"
      >
        {/* Variation 1: Royal Blue Circle Background */}
        <circle cx="60" cy="60" r="56" fill="#0647F7" stroke="#0A2246" strokeWidth="4" />

        {/* Top-left 5-point hand-drawn star */}
        <path
          d="M27 32L29.2 37.5L35 38L30.5 41.8L31.8 47.5L27 44.2L22.2 47.5L23.5 41.8L19 38L24.8 37.5L27 32Z"
          fill="#FFFFFF"
          stroke="#0A2246"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        {/* Tiny sparkle cross top */}
        <path
          d="M44 23V29M41 26H47"
          stroke="#FFFFFF"
          strokeWidth="2.4"
          strokeLinecap="round"
        />

        {/* Right small star & medium star */}
        <path
          d="M95 53L96.2 56L99.5 56.3L97 58.4L97.8 61.5L95 59.7L92.2 61.5L93 58.4L90.5 56.3L93.8 56L95 53Z"
          fill="#FFFFFF"
        />
        <path
          d="M92 67L94 72L99.2 72.5L95.2 75.8L96.5 81L92 78L87.5 81L88.8 75.8L84.8 72.5L90 72L92 67Z"
          fill="#FFFFFF"
          stroke="#0A2246"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />

        {/* Tilted Curriculum Document Sheet */}
        <path
          d="M57 22L83 31L90 43L71 91L40 76L57 22Z"
          fill="#FFFFFF"
          stroke="#0A2246"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        {/* Folded top-right corner of the sheet */}
        <path
          d="M83 31L79 41L90 43"
          fill="#E2E8F0"
          stroke="#0A2246"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Cute Smiling Face inside the Curriculum */}
        <circle cx="63" cy="36" r="2.6" fill="#0A2246" />
        <circle cx="72" cy="39.5" r="2.6" fill="#0A2246" />
        <path
          d="M61.5 42.5C63.5 46.5 68.5 48 72.5 45.5"
          stroke="#0A2246"
          strokeWidth="3.2"
          strokeLinecap="round"
        />

        {/* Curriculum Horizontal Text Lines */}
        <path
          d="M56 51L76 60"
          stroke="#0A2246"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <path
          d="M62 61L74 67"
          stroke="#0A2246"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <path
          d="M60 69L71 75"
          stroke="#0A2246"
          strokeWidth="3.5"
          strokeLinecap="round"
        />

        {/* Paper Airplane Launching from Bottom-Left across the Curriculum */}
        <path
          d="M23 64L67 55L49 89L42 73L23 64Z"
          fill="#FFFFFF"
          stroke="#0A2246"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        {/* Paper Airplane Inner Fold Crease */}
        <path
          d="M67 55L42 73L40 86L49 80"
          fill="#DBEAFE"
          stroke="#0A2246"
          strokeWidth="3.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Speed / Motion Lines at Bottom-Left */}
        <path
          d="M24 85C27 80 31 77 35 75"
          stroke="#FFFFFF"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <path
          d="M29 91C32 87 35 85 38 83"
          stroke="#FFFFFF"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  const strokeColor = variant === "white-line" ? "#FFFFFF" : "#0A2246";
  const fillSheet = variant === "white-line" ? "#0647F7" : "#FFFFFF";
  const accentStar = variant === "white-line" ? "#FFD21A" : "#FFFFFF";

  return (
    <svg
      viewBox="0 0 120 110"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M26 24L28.5 30L35 30.6L30 34.8L31.5 41L26 37.5L20.5 41L22 34.8L17 30.6L23.5 30L26 24Z"
        fill={accentStar}
        stroke={strokeColor}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M44 15V22M40.5 18.5H47.5"
        stroke={strokeColor}
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <path
        d="M97 46L98.5 49.5L102 50L99.2 52.2L100 55.8L97 53.8L94 55.8L94.8 52.2L92 50L95.5 49.5L97 46Z"
        fill={strokeColor}
      />
      <path
        d="M94 61L96.2 66.5L102 67L97.5 70.8L99 76.5L94 73.2L89 76.5L90.5 70.8L86 67L91.8 66.5L94 61Z"
        fill={accentStar}
        stroke={strokeColor}
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
      <path
        d="M57 14L84 24L91 37L71 86L39 71L57 14Z"
        fill={fillSheet}
        stroke={strokeColor}
        strokeWidth="4.2"
        strokeLinejoin="round"
      />
      <path
        d="M84 24L79.5 34.5L91 37"
        fill={variant === "white-line" ? "#0047BA" : "#F1F5F9"}
        stroke={strokeColor}
        strokeWidth="3.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="63" cy="29" r="2.8" fill={strokeColor} />
      <circle cx="72.5" cy="32.5" r="2.8" fill={strokeColor} />
      <path
        d="M61 36C63 40 68.5 41.5 72.5 39"
        stroke={strokeColor}
        strokeWidth="3.4"
        strokeLinecap="round"
      />
      <path
        d="M56 44L76 53"
        stroke={strokeColor}
        strokeWidth="3.8"
        strokeLinecap="round"
      />
      <path
        d="M62 54L74 60"
        stroke={strokeColor}
        strokeWidth="3.8"
        strokeLinecap="round"
      />
      <path
        d="M60 62L71 68"
        stroke={strokeColor}
        strokeWidth="3.8"
        strokeLinecap="round"
      />
      <path
        d="M21 57L67 48L48 83L41 66L21 57Z"
        fill={fillSheet}
        stroke={strokeColor}
        strokeWidth="4.2"
        strokeLinejoin="round"
      />
      <path
        d="M67 48L41 66L39 80L48 74"
        fill={variant === "white-line" ? "#FFD21A" : "#DBEAFE"}
        stroke={strokeColor}
        strokeWidth="3.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M21 82C25 76 30 72 35 69"
        stroke={strokeColor}
        strokeWidth="3.6"
        strokeLinecap="round"
      />
      <path
        d="M28 87C31 83 34 80 38 78"
        stroke={strokeColor}
        strokeWidth="3.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Official Juvrrículo Brand Lockup:
 * - "stacked": Renders the official full Main Logo (Smiling Curriculum + Paper Airplane + Hand-lettered JUVRRÍCULO)
 * - "horizontal": Pairs the Small Circular Blue Logo ("A logo pequena azul") with the official JUVRRÍCULO hand-lettered wordmark
 * - "red-stamp": Renders the Red Stamp variation
 */
export function JuvrriculoWordmark({
  layout = "horizontal",
  theme = "light",
  size = "md",
  showSublabel = false,
}: {
  layout?: "horizontal" | "stacked" | "red-stamp";
  theme?: "light" | "dark";
  size?: "sm" | "md" | "lg" | "xl";
  showSublabel?: boolean;
}) {
  if (layout === "red-stamp") {
    return (
      <div className="inline-flex items-center justify-center bg-[#F23814] text-white px-4 py-2 rounded-lg border-2 border-[#0A2246] sticker-shadow-sm -rotate-1 select-none">
        <img
          src={WORDMARK_WHITE_IMAGE_URL}
          alt="JUVRRÍCULO"
          className="h-5 sm:h-6 w-auto object-contain block"
        />
      </div>
    );
  }

  if (layout === "stacked") {
    const heightClass =
      size === "xl"
        ? "h-28 sm:h-36"
        : size === "lg"
          ? "h-24 sm:h-28"
          : size === "sm"
            ? "h-14 sm:h-16"
            : "h-20 sm:h-24";

    return (
      <div className="inline-flex flex-col items-center select-none">
        <img
          src={theme === "dark" ? MAIN_LOGO_WHITE_IMAGE_URL : MAIN_LOGO_IMAGE_URL}
          alt="Logo Principal Juvrrículo"
          className={`${heightClass} w-auto object-contain block`}
        />
        {showSublabel && (
          <span
            className={`text-[10px] font-extrabold uppercase tracking-widest mt-1 ${
              theme === "dark" ? "text-[#FFD21A]" : "text-[#0647F7]"
            }`}
          >
            SEJUVIR · Carutapera - MA
          </span>
        )}
      </div>
    );
  }

  // Horizontal layout: Small Circular Blue Logo + Official Hand-Lettered JUVRRÍCULO Wordmark
  const iconSizeClass =
    size === "sm"
      ? "w-8 h-8"
      : size === "lg"
        ? "w-12 h-12"
        : "w-10 h-10 sm:w-11 sm:h-11";
  const wordmarkHeightClass =
    size === "sm"
      ? "h-5"
      : size === "lg"
        ? "h-8 sm:h-9"
        : "h-6 sm:h-7";

  return (
    <div className="inline-flex items-center gap-2.5 select-none group">
      <div className="shrink-0 transition-transform duration-200 group-hover:-rotate-6 group-hover:scale-105">
        <JuvrriculoMarkSvg className={iconSizeClass} variant="blue-circle" />
      </div>
      <div className="flex flex-col text-left">
        <img
          src={theme === "dark" ? WORDMARK_WHITE_IMAGE_URL : WORDMARK_IMAGE_URL}
          alt="JUVRRÍCULO"
          className={`${wordmarkHeightClass} w-auto object-contain block`}
        />
        {showSublabel && (
          <span
            className={`text-[10px] font-extrabold uppercase tracking-wider leading-none mt-1 ${
              theme === "dark" ? "text-[#FFD21A]" : "text-[#0647F7]"
            }`}
          >
            SEJUVIR · Carutapera
          </span>
        )}
      </div>
    </div>
  );
}

/**
 * Hand-drawn Doodles from Section 3 of the Official Brand Identity Sheet
 */
export function JuvrriculoBrandDoodles({ className = "w-36 h-24" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 180 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M42 22L46.5 35.5L60 40L46.5 44.5L42 58L37.5 44.5L24 40L37.5 35.5L42 22Z"
        fill="#FFD21A"
        stroke="#0A2246"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      <path
        d="M42 10V15M42 65V70M12 40H17M67 40H72M22 20L26 24M58 56L62 60M62 20L58 24M26 56L22 60"
        stroke="#0A2246"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M84 52C95 48 106 38 102 30C98 24 89 31 92 42C95 53 108 55 116 46"
        stroke="#0A2246"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M145 16L149 27L161 28L152 35.5L155 47L145 40L135 47L138 35.5L129 28L141 27L145 16Z"
        fill="#FFFFFF"
        stroke="#0A2246"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      <path
        d="M28 72C20 80 22 96 33 94C41 92 40 82 33 83C26 84 26 102 40 105C49 107 56 101 60 95"
        stroke="#0A2246"
        strokeWidth="3.4"
        strokeLinecap="round"
      />
      <path
        d="M84 94C84 94 73 86 73 79C73 75 76 72.5 79 72.5C81.5 72.5 83 74 84 76C85 74 86.5 72.5 89 72.5C92 72.5 95 75 95 79C95 86 84 94 84 94Z"
        fill="#FFFFFF"
        stroke="#0A2246"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M114 98C126 102 140 94 138 83C136 75 127 78 129 86C131 94 146 92 154 78L159 66"
        stroke="#0A2246"
        strokeWidth="3.4"
        strokeLinecap="round"
      />
      <path
        d="M148 71L159 65L163 77"
        stroke="#0A2246"
        strokeWidth="3.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
