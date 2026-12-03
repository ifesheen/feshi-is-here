// Site identity and content. Personal fields copied verbatim from ../project/profile.json.
// Projects are PLACEHOLDERS until Feshi supplies real work.

export const SITE = {
  brand: 'Feshi is here',
  name: 'Feshi Shahrabi',
  role: 'Product designer',
  tagline: 'Product Designer from the FUTURE',
  about: // Feshi's approved bio (Version B, 2026-11-30)
    'Experience is my passion. I’m a creative product designer who loves learning, trying things, and building experiences people can feel. My core strength is making experiences that are close and human, always centred on the user. With full command of AI, I can design across any digital medium, from products and interfaces to video and photography, backed by solid UI/UX skills end to end.',
  email: 'ifesheen@gmail.com',
  // Contact options, in this order. Fill in the Telegram and Behance addresses (until then they show as small, inactive options).
  links: [
    { label: 'Telegram', url: 'https://t.me/ifeshi' },
    { label: 'LinkedIn', url: 'https://www.linkedin.com/in/iamfatemeshahrabi/' },
    { label: 'Behance', url: '' },
  ],
};

// hue: 0..1 colour seed for generated placeholder artwork.
export const PROJECTS = [
  { slug: 'project-01', title: 'Orbit Bank', kind: 'Fintech app', year: '2026', role: 'Product design', hue: 0.93, placeholder: true },
  { slug: 'project-02', title: 'Neon Health', kind: 'Healthcare platform', year: '2025', role: 'UX · UI', hue: 0.96, placeholder: true },
  { slug: 'project-03', title: 'Signal OS', kind: 'Design system', year: '2025', role: 'Systems design', hue: 0.9, placeholder: true },
  { slug: 'project-04', title: 'Drift Mobility', kind: 'Mobility service', year: '2024', role: 'End-to-end product', hue: 0.98, placeholder: true },
  { slug: 'project-05', title: 'Echo AI', kind: 'AI assistant', year: '2024', role: 'Product · prototyping', hue: 0.88, placeholder: true },
  { slug: 'project-06', title: 'Prism Retail', kind: 'Commerce experience', year: '2023', role: 'UX research · UI', hue: 0.95, placeholder: true },
];

export const SERVICES = ['Creative Product Designer', 'Experience-driven', 'UX research', 'Interface design', 'AI-assisted workflows']; // Feshi, 2026-11-30
