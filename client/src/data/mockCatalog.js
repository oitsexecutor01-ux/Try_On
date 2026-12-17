// Transparent-background SVG data URIs to demonstrate transparent PNG/WebP product rendering over studio surfaces.
const svgToDataUri = (svg) => `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;

export const CATEGORIES = [
  {
    id: 'outerwear',
    name: 'Outerwear',
    slug: 'outerwear',
    count: 14,
    description: 'Tailored coats, technical shells, and structured layers.',
    accent: 'from-stone-100 to-stone-200/70',
  },
  {
    id: 'footwear',
    name: 'Footwear',
    slug: 'footwear',
    count: 19,
    description: 'Minimalist leather sneakers, loafers, and everyday boots.',
    accent: 'from-slate-100 to-zinc-200/70',
  },
  {
    id: 'accessories',
    name: 'Accessories',
    slug: 'accessories',
    count: 23,
    description: 'Sculpted eyewear, leather goods, and everyday carry.',
    accent: 'from-amber-50/80 to-stone-200/60',
  },
  {
    id: 'essentials',
    name: 'Essentials',
    slug: 'essentials',
    count: 31,
    description: 'Heavyweight organic cotton tees, knitwear, and denim.',
    accent: 'from-neutral-100 to-stone-200/70',
  },
];

export const SAMPLE_PRODUCTS = [
  {
    id: '1',
    name: 'Merino Wool Overshirt',
    category: 'Outerwear',
    price: 185,
    badge: 'New Arrival',
    description:
      'Relaxed-fit overshirt crafted from double-faced Italian merino wool with concealed horn buttons.',
    image: svgToDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 260" fill="none">
        <path d="M84 44 L108 32 Q130 42 152 32 L176 44 L218 82 L196 116 L176 100 L176 222 L84 222 L84 100 L64 116 L42 82 Z" fill="#1F2937"/>
        <path d="M108 32 L130 56 L152 32" stroke="#9CA3AF" stroke-width="3" fill="none"/>
        <line x1="130" y1="56" x2="130" y2="222" stroke="#374151" stroke-width="2.5"/>
        <rect x="94" y="102" width="26" height="30" rx="3" fill="#273244" stroke="#4B5563" stroke-width="1.5"/>
        <rect x="140" y="102" width="26" height="30" rx="3" fill="#273244" stroke="#4B5563" stroke-width="1.5"/>
      </svg>
    `),
  },
  {
    id: '2',
    name: 'Court Low Leather Sneaker',
    category: 'Footwear',
    price: 220,
    badge: 'Bestseller',
    description:
      'Hand-stitched full-grain calfskin upper paired with a tonal natural rubber cupsole.',
    image: svgToDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 260" fill="none">
        <path d="M40 162 C42 132 68 118 92 98 L122 104 C138 122 158 134 196 138 C218 140 228 152 226 168 L40 168 Z" fill="#F9FAFB" stroke="#D1D5DB" stroke-width="2"/>
        <path d="M38 168 L228 168 C228 180 220 188 208 188 L52 188 C42 188 38 180 38 168 Z" fill="#E5E7EB" stroke="#CBD5E1" stroke-width="2"/>
        <path d="M112 108 L138 122 M122 118 L148 130 M132 128 L158 138" stroke="#9CA3AF" stroke-width="3" stroke-linecap="round"/>
      </svg>
    `),
  },
  {
    id: '3',
    name: 'Structured Leather Tote',
    category: 'Accessories',
    price: 295,
    badge: 'Limited',
    description:
      'Architectural everyday tote in vegetable-tanned leather with suede interior pocket.',
    image: svgToDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 260" fill="none">
        <path d="M92 96 C92 52 168 52 168 96" stroke="#78350F" stroke-width="8" stroke-linecap="round"/>
        <path d="M62 96 L198 96 L186 216 L74 216 Z" fill="#92400E"/>
        <path d="M62 96 L198 96 L195 112 L65 112 Z" fill="#78350F"/>
        <rect x="114" y="132" width="32" height="10" rx="5" fill="#D97706" opacity="0.6"/>
      </svg>
    `),
  },
  {
    id: '4',
    name: 'Heavyweight Boxy Tee',
    category: 'Essentials',
    price: 68,
    badge: null,
    description:
      '300gsm organic combed cotton jersey with a clean mock-rib collar and dropped shoulder.',
    image: svgToDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 260" fill="none">
        <path d="M84 48 Q130 68 176 48 L224 86 L200 122 L178 104 L178 218 L82 218 L82 104 L60 122 L36 86 Z" fill="#D6D3D1"/>
        <path d="M98 46 Q130 74 162 46" stroke="#A8A29E" stroke-width="6" fill="none" stroke-linecap="round"/>
      </svg>
    `),
  },
  {
    id: '5',
    name: 'Acetate Frame Sunglasses',
    category: 'Accessories',
    price: 160,
    badge: 'New Arrival',
    description:
      'Hand-polished Japanese acetate frames with anti-reflective CR-39 polarized lenses.',
    image: svgToDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 260" fill="none">
        <rect x="34" y="100" width="84" height="58" rx="16" fill="#111827" stroke="#374151" stroke-width="6"/>
        <rect x="142" y="100" width="84" height="58" rx="16" fill="#111827" stroke="#374151" stroke-width="6"/>
        <path d="M118 118 Q130 110 142 118" stroke="#374151" stroke-width="7" stroke-linecap="round"/>
        <line x1="48" y1="114" x2="72" y2="114" stroke="#6B7280" stroke-width="3" stroke-linecap="round"/>
        <line x1="156" y1="114" x2="180" y2="114" stroke="#6B7280" stroke-width="3" stroke-linecap="round"/>
      </svg>
    `),
  },
  {
    id: '6',
    name: 'Minimalist Chronograph Watch',
    category: 'Accessories',
    price: 340,
    badge: 'Featured',
    description:
      'Brushed 316L stainless steel case with sapphire crystal and Italian calfskin strap.',
    image: svgToDataUri(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 260" fill="none">
        <rect x="108" y="28" width="44" height="54" rx="6" fill="#292524"/>
        <rect x="108" y="178" width="44" height="54" rx="6" fill="#292524"/>
        <circle cx="130" cy="130" r="54" fill="#E7E5E4" stroke="#78716C" stroke-width="6"/>
        <circle cx="130" cy="130" r="44" fill="#FAFAF9"/>
        <line x1="130" y1="130" x2="130" y2="98" stroke="#1C1917" stroke-width="3.5" stroke-linecap="round"/>
        <line x1="130" y1="130" x2="152" y2="140" stroke="#1C1917" stroke-width="2.5" stroke-linecap="round"/>
        <circle cx="130" cy="130" r="4" fill="#1C1917"/>
      </svg>
    `),
  },
];
