type Props = { slug: string; className?: string };

const paths: Record<string, React.ReactNode> = {
  cpu: (
    <>
      <rect x="7" y="7" width="10" height="10" rx="1.5" />
      <path d="M10 1.5v3M14 1.5v3M10 19.5v3M14 19.5v3M1.5 10h3M1.5 14h3M19.5 10h3M19.5 14h3" />
    </>
  ),
  cooler: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 9c1-4-2-6-4-6 2 2 1 4 4 6ZM12 15c-1 4 2 6 4 6-2-2-1-4-4-6ZM9 12c-4-1-6 2-6 4 2-2 4-1 6-4ZM15 12c4 1 6-2 6-4-2 2-4 1-6 4Z" />
    </>
  ),
  motherboard: (
    <>
      <rect x="3.5" y="3.5" width="17" height="17" rx="1.5" />
      <rect x="6.5" y="6.5" width="6" height="6" rx="1" />
      <path d="M15 7h3M15 10h3M7 16h10" />
    </>
  ),
  memory: (
    <>
      <rect x="2.5" y="7" width="19" height="8" rx="1" />
      <path d="M6 15v2M10 15v2M14 15v2M18 15v2M6 9v3M10 9v3M14 9v3M18 9v3" />
    </>
  ),
  storage: (
    <>
      <rect x="3.5" y="4.5" width="17" height="15" rx="1.5" />
      <path d="M8 4.5v15" />
      <circle cx="15" cy="8" r="0.6" fill="currentColor" />
    </>
  ),
  gpu: (
    <>
      <rect x="2.5" y="7" width="19" height="10" rx="1.5" />
      <circle cx="9" cy="12" r="2.5" />
      <circle cx="15.5" cy="12" r="2" />
    </>
  ),
  case: (
    <>
      <rect x="6" y="3" width="12" height="18" rx="1.5" />
      <path d="M9 6h6M9 9h6" />
      <circle cx="12" cy="16" r="1.6" />
    </>
  ),
  psu: (
    <>
      <rect x="3.5" y="6" width="17" height="12" rx="1.5" />
      <circle cx="9" cy="12" r="2.5" />
      <path d="M15 10h3M15 13h3" />
    </>
  ),
  os: (
    <>
      <rect x="3.5" y="4.5" width="17" height="12" rx="1.5" />
      <path d="M8 20h8M12 16.5v3.5" />
    </>
  ),
  monitor: (
    <>
      <rect x="2.5" y="4" width="19" height="12" rx="1.5" />
      <path d="M8 20h8M12 16v4" />
    </>
  ),
  fans: (
    <>
      <circle cx="12" cy="12" r="2" />
      <path d="M12 10c1-4-2-6-4-6 2 2 1 4 4 6ZM12 14c-1 4 2 6 4 6-2-2-1-4-4-6ZM10 12c-4-1-6 2-6 4 2-2 4-1 6-4ZM14 12c4 1 6-2 6-4-2 2-4 1-6 4Z" />
    </>
  ),
  keyboard: (
    <>
      <rect x="2.5" y="6.5" width="19" height="11" rx="1.5" />
      <path d="M6 10h.01M9 10h.01M12 10h.01M15 10h.01M18 10h.01M8 14h8" />
    </>
  ),
  mouse: (
    <>
      <rect x="7.5" y="3.5" width="9" height="17" rx="4.5" />
      <path d="M12 4v5" />
    </>
  ),
  headset: (
    <>
      <path d="M5 13v-1a7 7 0 0 1 14 0v1" />
      <rect x="3.5" y="13" width="3.5" height="6" rx="1.5" />
      <rect x="17" y="13" width="3.5" height="6" rx="1.5" />
    </>
  ),
  speakers: (
    <>
      <rect x="6" y="3" width="12" height="18" rx="2" />
      <circle cx="12" cy="15" r="3" />
      <circle cx="12" cy="7" r="1.2" />
    </>
  ),
  webcam: (
    <>
      <circle cx="12" cy="11" r="6.5" />
      <circle cx="12" cy="11" r="2.5" />
      <path d="M8 20h8" />
    </>
  ),
};

export function CategoryIcon({ slug, className }: Props) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      {paths[slug] ?? <rect x="4" y="4" width="16" height="16" rx="2" />}
    </svg>
  );
}
