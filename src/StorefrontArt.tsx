export function CounterIllustration(props: { primary?: string; soft?: string }) {
  const accent = () => props.primary || '#0f766e';
  return (
    <svg
      viewBox="0 0 360 170"
      fill="none"
      class="sf-art-svg"
      aria-hidden="true"
    >
      {/* Subtle pharmacy shelves */}
      <rect x="18" y="18" width="128" height="8" rx="4" fill="currentColor" opacity="0.22" />
      <rect x="28" y="2" width="16" height="16" rx="3" fill="currentColor" opacity="0.28" />
      <rect x="50" y="6" width="12" height="12" rx="2" fill="currentColor" opacity="0.2" />
      <rect x="68" y="2" width="18" height="16" rx="3" fill="#5eead4" opacity="0.55" />
      <rect x="92" y="4" width="14" height="14" rx="2" fill="currentColor" opacity="0.26" />
      <rect x="112" y="0" width="20" height="18" rx="3" fill="#fde68a" opacity="0.55" />

      <rect x="18" y="54" width="128" height="8" rx="4" fill="currentColor" opacity="0.22" />
      <rect x="26" y="34" width="14" height="20" rx="3" fill="#99f6e4" opacity="0.5" />
      <rect x="46" y="38" width="22" height="16" rx="3" fill="currentColor" opacity="0.24" />
      <rect x="74" y="32" width="16" height="22" rx="3" fill="currentColor" opacity="0.3" />
      <rect x="96" y="36" width="18" height="18" rx="3" fill="#fef08a" opacity="0.45" />
      <rect x="120" y="40" width="16" height="14" rx="3" fill="currentColor" opacity="0.2" />

      {/* Right shelves */}
      <rect x="218" y="18" width="124" height="8" rx="4" fill="currentColor" opacity="0.22" />
      <rect x="226" y="2" width="16" height="16" rx="3" fill="#5eead4" opacity="0.45" />
      <rect x="248" y="5" width="18" height="13" rx="2" fill="currentColor" opacity="0.24" />
      <rect x="272" y="2" width="14" height="16" rx="3" fill="#fde68a" opacity="0.5" />
      <rect x="292" y="4" width="22" height="14" rx="3" fill="currentColor" opacity="0.22" />

      <rect x="218" y="54" width="124" height="8" rx="4" fill="currentColor" opacity="0.22" />
      <rect x="228" y="34" width="20" height="20" rx="3" fill="currentColor" opacity="0.26" />
      <rect x="254" y="36" width="14" height="18" rx="3" fill="#99f6e4" opacity="0.5" />
      <rect x="276" y="32" width="18" height="22" rx="3" fill="currentColor" opacity="0.2" />
      <rect x="302" y="38" width="26" height="16" rx="3" fill="#bae6fd" opacity="0.45" />

      {/* Center pharmacist silhouette */}
      <circle cx="180" cy="48" r="22" fill="#ffffff" opacity="0.92" />
      <path
        d="M161 44c2-11 10-16 19-16 9 0 17 5 19 16-4-4-10-6-19-6s-15 2-19 6Z"
        fill={accent()}
        opacity="0.7"
      />
      <path
        d="M142 112c0-20 17-34 38-34s38 14 38 34v12h-76v-12Z"
        fill="#ffffff"
        opacity="0.95"
      />
      <path d="M168 80l12 18 12-18" stroke={accent()} stroke-width="3" stroke-linecap="round" stroke-linejoin="round" opacity="0.55" />

      {/* Pharmacy counter desk */}
      <rect x="10" y="106" width="340" height="14" rx="5" fill="#ffffff" opacity="0.92" />
      <rect x="20" y="120" width="320" height="44" rx="8" fill="#ffffff" opacity="0.18" />

      {/* Cross emblem on counter */}
      <circle cx="180" cy="142" r="16" fill="#ffffff" opacity="0.95" />
      <rect x="176" y="132" width="8" height="20" rx="2" fill={accent()} />
      <rect x="170" y="138" width="20" height="8" rx="2" fill={accent()} />

      {/* Prescription bottle & medicine box on counter */}
      <rect x="64" y="84" width="22" height="22" rx="4" fill="#fde68a" opacity="0.92" />
      <rect x="67" y="79" width="16" height="5" rx="2" fill="#ffffff" opacity="0.9" />
      <rect x="92" y="90" width="28" height="16" rx="3" fill="#99f6e4" opacity="0.92" />

      {/* Mini QR card on counter */}
      <rect x="258" y="80" width="30" height="26" rx="4" fill="#ffffff" opacity="0.95" />
      <rect x="263" y="85" width="8" height="8" rx="1" fill={accent()} />
      <rect x="275" y="85" width="8" height="8" rx="1" fill={accent()} opacity="0.5" />
      <rect x="263" y="95" width="8" height="6" rx="1" fill={accent()} opacity="0.5" />
      <rect x="275" y="95" width="8" height="6" rx="1" fill={accent()} />
    </svg>
  );
}

export function MedicalCrossCrest(props: { size?: number }) {
  const s = () => props.size ?? 44;
  return (
    <svg viewBox="0 0 48 48" width={s()} height={s()} fill="none" aria-hidden="true">
      <rect x="4" y="4" width="40" height="40" rx="12" fill="currentColor" opacity="0.16" />
      <rect x="8" y="8" width="32" height="32" rx="9" stroke="currentColor" stroke-width="1.5" opacity="0.45" />
      <rect x="20" y="13" width="8" height="22" rx="2" fill="currentColor" />
      <rect x="13" y="20" width="22" height="8" rx="2" fill="currentColor" />
    </svg>
  );
}

export function EmptyShelfArt() {
  return (
    <svg viewBox="0 0 88 64" width="88" height="64" fill="none" aria-hidden="true">
      <rect x="8" y="44" width="72" height="6" rx="3" fill="currentColor" opacity="0.18" />
      <rect x="18" y="18" width="20" height="26" rx="4" stroke="currentColor" stroke-width="2" opacity="0.35" />
      <rect x="22" y="12" width="12" height="6" rx="2" fill="currentColor" opacity="0.22" />
      <rect x="24" y="27" width="8" height="8" rx="1.5" fill="currentColor" opacity="0.2" />
      <rect x="44" y="24" width="26" height="20" rx="4" stroke="currentColor" stroke-width="2" opacity="0.35" />
      <line x1="51" y1="34" x2="63" y2="34" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity="0.3" />
    </svg>
  );
}
