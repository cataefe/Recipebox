// Íconos de trazo del diseño (SVG inline, heredan el color del texto).
const base = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
}

export const IconSearch = ({ size = 22 }) => (
  <svg {...base} width={size} height={size} strokeWidth="2.2">
    <circle cx="11" cy="11" r="7" />
    <path d="M20 20l-3.5-3.5" />
  </svg>
)
export const IconPlus = ({ size = 22, w = 2.6 }) => (
  <svg {...base} width={size} height={size} strokeWidth={w}>
    <path d="M12 5v14M5 12h14" />
  </svg>
)
export const IconBack = ({ size = 22 }) => (
  <svg {...base} width={size} height={size} strokeWidth="2.4">
    <path d="M15 18l-6-6 6-6" />
  </svg>
)
export const IconChevronDown = ({ size = 22 }) => (
  <svg {...base} width={size} height={size} strokeWidth="2.4">
    <path d="M6 9l6 6 6-6" />
  </svg>
)
export const IconLink = ({ size = 24 }) => (
  <svg {...base} width={size} height={size} strokeWidth="2.1">
    <path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1" />
    <path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1" />
  </svg>
)
export const IconCamera = ({ size = 24 }) => (
  <svg {...base} width={size} height={size} strokeWidth="2.1">
    <path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2l1.5-2.5h6L16.5 7h2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z" />
    <circle cx="12" cy="12.5" r="3.5" />
  </svg>
)
export const IconPlusCircle = ({ size = 24 }) => (
  <svg {...base} width={size} height={size} strokeWidth="2.1">
    <circle cx="12" cy="12" r="9" />
    <path d="M12 8v8M8 12h8" />
  </svg>
)
export const IconFilter = ({ size = 20 }) => (
  <svg {...base} width={size} height={size} strokeWidth="2.2">
    <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
    <circle cx="16" cy="7" r="2" />
    <circle cx="10" cy="17" r="2" />
  </svg>
)
export const IconSparkle = ({ size = 20 }) => (
  <svg {...base} width={size} height={size} strokeWidth="2">
    <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" />
    <path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z" />
  </svg>
)
/** Gorro de chef con destello (asistente). */
export const IconChefAI = ({ size = 22 }) => (
  <svg {...base} width={size} height={size} strokeWidth="1.9">
    <path d="M5 15.5v-3a3 3 0 1 1 1.6-5.6 3.4 3.4 0 0 1 6.5 0 3 3 0 1 1 1.6 5.6v3" />
    <path d="M5 15.5h9.7v3a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1z" />
    <path d="M19.3 1.8l.75 2.1 2.1.75-2.1.75-.75 2.1-.75-2.1-2.1-.75 2.1-.75z" fill="currentColor" strokeWidth="1.2" />
  </svg>
)
export const IconClose = ({ size = 22 }) => (
  <svg {...base} width={size} height={size} strokeWidth="2.4">
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
)
export const IconArrowUpRight = ({ size = 20 }) => (
  <svg {...base} width={size} height={size} strokeWidth="2.4">
    <path d="M7 17L17 7M9 7h8v8" />
  </svg>
)
export const IconArrowRight = ({ size = 22, w = 2.6 }) => (
  <svg {...base} width={size} height={size} strokeWidth={w}>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
)
export const IconPencil = ({ size = 18, w = 2.2, extra = false }) => (
  <svg {...base} width={size} height={size} strokeWidth={w}>
    <path d="M4 20h4L19 9l-4-4L4 16z" />
    {extra && <path d="M13.5 6.5l4 4" />}
  </svg>
)
export const IconCutlery = ({ size = 18 }) => (
  <svg {...base} width={size} height={size} strokeWidth="2.2">
    <path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 21V3c-2 1-3 4-3 8h3" />
  </svg>
)
export const IconCheck = ({ size = 14, w = 3 }) => (
  <svg {...base} width={size} height={size} strokeWidth={w}>
    <path d="M5 12.5l4 4 10-10" />
  </svg>
)
export const IconAlert = ({ size = 16 }) => (
  <svg {...base} width={size} height={size} strokeWidth="2.4">
    <circle cx="12" cy="12" r="9" />
    <path d="M12 8v5M12 16h.01" />
  </svg>
)
export const IconTrash = ({ size = 19 }) => (
  <svg {...base} width={size} height={size} strokeWidth="2.2">
    <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
  </svg>
)
export const IconTimer = ({ size = 22 }) => (
  <svg {...base} width={size} height={size} strokeWidth="2.2">
    <circle cx="12" cy="13" r="8" />
    <path d="M12 9v4l2 2M10 2h4" />
  </svg>
)
export const IconPhoto = ({ size = 24 }) => (
  <svg {...base} width={size} height={size} strokeWidth="2">
    <rect x="3" y="5" width="18" height="14" rx="3" />
    <circle cx="9" cy="10" r="2" />
    <path d="M21 16l-5-5-8 8" />
  </svg>
)
export const IconHand = ({ size = 18 }) => (
  <svg {...base} width={size} height={size} strokeWidth="2">
    <path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V11M11 10.5V4a1.5 1.5 0 0 1 3 0v6.5M14 10.5V5.5a1.5 1.5 0 0 1 3 0V12M17 9.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-1a6 6 0 0 1-5-2.7L5.2 14a1.5 1.5 0 0 1 2.5-1.7L8 13" />
  </svg>
)
export const IconPlay = ({ size = 20 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true">
    <path d="M8 5v14l11-7z" />
  </svg>
)
export const IconLogout = ({ size = 20 }) => (
  <svg {...base} width={size} height={size} strokeWidth="2.2">
    <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l-5-5 5-5M5 12h11" />
  </svg>
)

export const IconDotsVertical = ({ size = 22 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true">
    <circle cx="12" cy="5" r="2" />
    <circle cx="12" cy="12" r="2" />
    <circle cx="12" cy="19" r="2" />
  </svg>
)
export const IconShare = ({ size = 20 }) => (
  <svg {...base} width={size} height={size} strokeWidth="2.2">
    <path d="M12 15V3M8 7l4-4 4 4" />
    <path d="M5 12v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />
  </svg>
)

export const IconHome = ({ size = 24 }) => (
  <svg {...base} width={size} height={size} strokeWidth="2.1">
    <path d="M4 10.5L12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5H15v-6h-6v6H5.5A1.5 1.5 0 0 1 4 19z" />
  </svg>
)
export const IconCompass = ({ size = 24 }) => (
  <svg {...base} width={size} height={size} strokeWidth="2.1">
    <circle cx="12" cy="12" r="9" />
    <path d="M15.5 8.5l-2 5-5 2 2-5z" />
  </svg>
)
export const IconCart = ({ size = 24 }) => (
  <svg {...base} width={size} height={size} strokeWidth="2.1">
    <path d="M3 4h2l2.2 10.5a1.5 1.5 0 0 0 1.5 1.2h8.6a1.5 1.5 0 0 0 1.5-1.1L20.5 8H6.2" />
    <circle cx="9.5" cy="19.5" r="1.3" />
    <circle cx="17" cy="19.5" r="1.3" />
  </svg>
)
export const IconBook = ({ size = 24 }) => (
  <svg {...base} width={size} height={size} strokeWidth="2.1">
    <path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5z" />
    <path d="M5 19.5A1.5 1.5 0 0 0 6.5 21H19v-3M9 7h6" />
  </svg>
)
export const IconUsers = ({ size = 20 }) => (
  <svg {...base} width={size} height={size} strokeWidth="2.1">
    <circle cx="9" cy="8" r="3.2" />
    <path d="M3 19c.6-3.2 3-5 6-5s5.4 1.8 6 5M15.5 4.8a3.2 3.2 0 0 1 0 6.4M17.5 14.3c1.8.6 3 2.2 3.5 4.7" />
  </svg>
)
export const IconBookmark = ({ size = 18, filled = false }) => (
  <svg {...base} width={size} height={size} strokeWidth="2.2" fill={filled ? 'currentColor' : 'none'}>
    <path d="M6 4h12v16l-6-4-6 4z" />
  </svg>
)

export const IconUser = ({ size = 22 }) => (
  <svg {...base} width={size} height={size} strokeWidth="2.1">
    <circle cx="12" cy="8" r="4" />
    <path d="M4.5 20c.8-3.6 3.7-6 7.5-6s6.7 2.4 7.5 6" />
  </svg>
)

/** Reloj relleno de los chips "90 min". */
export const ClockBadge = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12" r="10" fill="#121212" />
    <path d="M12 7v5l3 2" fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
)
