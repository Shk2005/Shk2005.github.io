export interface ScreeningFilm {
  id: string;
  index: string;
  title: string;
  category: string;
  roleCredit: string;
  aspect: '16:9' | '9:16';
  duration: string;
  videoSrc: string;
  posterSrc: string;
  instagramUrl?: string;
  specs: { value: string; label: string }[];
  summary: string;
  directionNote: string;
}

export interface FlightGateSpec {
  index: string;
  code: string;
  label: string;
}

export interface SystemLayer {
  index: string;
  id: string;
  title: string;
  summary: string;
  input: string;
  guardrail: string;
  output: string;
  tooling: string;
  metrics: { label: string; before: string; after: string }[];
  links?: { label: string; href: string }[];
}

export interface CreatorSkill {
  id: string;
  name: string;
  role: string;
  status: 'live' | 'ready' | 'upcoming';
  statusLabel: string;
  href?: string;
  primaryLabel?: string;
  secondaryHref?: string;
  secondaryLabel?: string;
}

export interface SocialChannel {
  id: string;
  name: string;
  handle: string;
  role: string;
  href: string;
  keywords: string[];
}

export interface AdditionalRepoSlot {
  id: string;
  name: string;
  summary: string;
  proof: string;
  href: string;
}

export const PROFILE = {
  name: 'Srinath Nanda Kumar',
  shortName: 'Srinath',
  role: 'AI Systems & Marketing Builder',
  thesisLead: 'Systems that turn AI into',
  thesisHighlight: 'real growth.',
  heroSubcopy:
    'I build tested agent workflows, broadcast video QA tools, and AI-native short-form films for teams that care about shipped outcomes.',
  email: 'srinathnandakumar91@gmail.com',
  siteUrl: 'https://shk2005.github.io/',
  links: {
    portfolio: 'https://shk2005.github.io/srinath-portfolio/',
    linkHub: 'https://shk2005.github.io/',
    linkedin: 'https://www.linkedin.com/in/srinath-nanda-kumar-3045a228a/',
    instagram: 'https://www.instagram.com/srinathnkk/',
    github: 'https://github.com/Shk2005',
    agensiStorefront: 'https://www.agensi.io/creators/srinath-nanda-kumar',
    motionPreflightGithub: 'https://github.com/Shk2005/motion-preflight-qa',
    motionPreflightAgensi:
      'https://www.agensi.io/skills/motion-preflight-qa-reels-safe-area-and-ffmpeg-audit',
  },
} as const;

export const HERO_PILLARS = [
  { index: '01', label: 'Agents' },
  { index: '02', label: 'Systems' },
  { index: '03', label: 'Growth' },
] as const;

export const FLIGHT_GATES: FlightGateSpec[] = [
  { index: '01', code: 'yuv420p', label: 'Phone-safe color lock' },
  { index: '02', code: '-14.0 LUFS', label: 'Two-pass audio master' },
  { index: '03', code: 'Safe-Zone', label: 'Reels and Shorts UI clear' },
  { index: '04', code: '60fps Lock', label: 'Smooth frame pacing' },
  { index: '05', code: 'Faststart', label: 'Instant stream header' },
  { index: '06', code: '5.51>3.86MB', label: 'Measured payload drop' },
  { index: '07', code: '8-Gate QA', label: 'Automated FFmpeg audit' },
  { index: '08', code: '100/100', label: 'Broadcast QA pass' },
];

/**
 * Only publicly published commercial reels are displayed here, each with explicit previous in-house
 * role attribution and a direct link to the live official Instagram post.
 * Unpublished production sheets and internal visual tests are excluded and reserved for private 1:1 reviews.
 */
export const SCREENING_FILMS: ScreeningFilm[] = [
  {
    id: 'papaman',
    index: '01',
    title: 'The Adventures of PapaMan',
    category: 'AI-native brand film',
    roleCredit: 'AI direction, prompting, and edit (previous in-house role)',
    aspect: '16:9',
    duration: '0:53',
    videoSrc: 'media/videos/papaman-brand-film.mp4',
    posterSrc: 'media/images/poster-papaman.jpg',
    instagramUrl: 'https://www.instagram.com/reel/DZhBTgjBl-y/',
    specs: [
      { value: '16:9', label: 'Brand film cut' },
      { value: '0:53', label: 'Runtime' },
      { value: 'Live on IG', label: 'Published post' },
    ],
    summary:
      'Character-led AI digital brand film built to hold attention like narrative cinema while fitting a full seasonal campaign arc into under a minute.',
    directionNote:
      'Multi-angle character continuity, warm lighting progression, and dialogue pacing were locked upfront so facial identity and wardrobe stayed consistent across every scene.',
  },
  {
    id: 'organic-reel',
    index: '02',
    title: 'Life: Without Her',
    category: 'Retention-first short-form reel',
    roleCredit: 'Concept, visual direction, and edit (previous in-house role)',
    aspect: '9:16',
    duration: '0:15',
    videoSrc: 'media/videos/organic-short-form.mp4',
    posterSrc: 'media/images/poster-organic.jpg',
    instagramUrl: 'https://www.instagram.com/reel/DbU5vMZsH_N/',
    specs: [
      { value: '9:16', label: 'Vertical reel' },
      { value: '0:15', label: 'Runtime' },
      { value: 'Live on IG', label: 'Published post' },
    ],
    summary:
      'Illustrated split-screen commuter story structured for silent-first scrolling, immediate contrast, and quick repeat watches.',
    directionNote:
      'Opens on a familiar local-train frame inside the first half second, keeping every caption clear of Reels and Shorts interface buttons.',
  },
  {
    id: 'premium-cake-ad',
    index: '03',
    title: 'Premium Studio Cake Ad Edit',
    category: 'Commercial macro reel',
    roleCredit: 'AI visual direction and edit (previous in-house role)',
    aspect: '9:16',
    duration: '0:15',
    videoSrc: 'media/videos/premium-studio-cake-ad.mp4',
    posterSrc: 'media/images/poster-cake-ad.jpg',
    instagramUrl: 'https://www.instagram.com/reel/DapP8sfMqZs/',
    specs: [
      { value: '9:16', label: 'Vertical master' },
      { value: '0:15', label: 'Runtime' },
      { value: 'Live on IG', label: 'Published post' },
    ],
    summary:
      'Dark-studio luxury food commercial cut focused on tight macro textures, crisp specular lighting, and rapid sensory pacing.',
    directionNote:
      'Mastered from a 4K vertical cut down to phone-safe yuv420p streaming with clean first-frame start and leveled -14.0 LUFS web audio.',
  },
  {
    id: 'cake-year-teaser',
    index: '04',
    title: 'Cake of the Year Teaser',
    category: 'Episodic AI brand trailer',
    roleCredit: 'Trailer pacing, AI scenes, and edit (previous in-house role)',
    aspect: '9:16',
    duration: '0:25',
    videoSrc: 'media/videos/cake-of-the-year-teaser.mp4',
    posterSrc: 'media/images/poster-cake-teaser.jpg',
    instagramUrl: 'https://www.instagram.com/reel/DY15gSCIwAQ/',
    specs: [
      { value: '9:16', label: 'Episodic trailer' },
      { value: '0:25', label: 'Runtime' },
      { value: 'Live on IG', label: 'Published post' },
    ],
    summary:
      'Trailer-paced teaser introducing a multi-part AI brand series with dramatic title cards, reveal timing, and tight sound design.',
    directionNote:
      'Structured to turn a product launch into a recurring episodic storyline that brings viewers back across parts one through three.',
  },
  {
    id: 'gravity-explainer',
    index: '05',
    title: 'Gravity: Visual Explainer',
    category: 'AI presenter and motion graphics',
    roleCredit: 'Independent direction, AI visuals, and edit',
    aspect: '16:9',
    duration: '0:50',
    videoSrc: 'media/videos/gravity-explainer.mp4',
    posterSrc: 'media/images/poster-gravity.jpg',
    specs: [
      { value: '16:9', label: 'Widescreen edit' },
      { value: '0:50', label: 'Runtime' },
      { value: 'Independent', label: 'Personal study' },
    ],
    summary:
      'Mixed-media visual explainer pairing a studio-lit AI presenter with hand-painted watercolor illustration and 3D orbital motion graphics.',
    directionNote:
      'Built to keep complex physics concepts visually clear by alternating grounded presenter framing with illustrated historical and planetary cuts.',
  },
  {
    id: 'the-ones-we-walk-past',
    index: '06',
    title: 'The Ones We Walk Past',
    category: 'Short narrative film edit',
    roleCredit: 'Independent concept, pacing, and narrative edit',
    aspect: '16:9',
    duration: '1:08',
    videoSrc: 'media/videos/the-ones-we-walk-past.mp4',
    posterSrc: 'media/images/poster-walk-past.jpg',
    specs: [
      { value: '16:9', label: 'Narrative cut' },
      { value: '1:08', label: 'Runtime' },
      { value: 'Independent', label: 'Personal film' },
    ],
    summary:
      'Atmospheric short narrative edit tracing quiet street life through orbital openers, rain-lit reflections, retro CRT framing, and masked typography.',
    directionNote:
      'Cut for rhythm and emotional restraint, moving from wide urban distance into intimate close-ups without narration overload.',
  },
];

export const SCREENING_RIGHTS_NOTICE =
  'Commercial reels shown here were produced during a previous in-house role and are already published publicly on their official Instagram channels. All brand names, trademarks, and final media belong to their respective owners. Displayed strictly as a personal portfolio record of my production role.';

export const PRIVATE_ARCHIVE_NOTE = {
  title: 'Private 1:1 production archive',
  summary:
    'Character continuity turnaround sheets, prompt breakdowns, and unpublished visual studies are kept off the public web and walked through live during 1:1 conversations.',
  ctaLabel: 'Request 1:1 walkthrough',
} as const;

export interface ProductionStage {
  index: string;
  title: string;
  detail: string;
}

export const PRODUCTION_WORKFLOW: {
  kicker: string;
  title: string;
  stages: ProductionStage[];
} = {
  kicker: 'Production discipline',
  title: 'How each film moves from brief to live post.',
  stages: [
    {
      index: '01',
      title: 'Hook and reference lock',
      detail: 'Lock the opening frame and visual reference sheets before generating a single shot.',
    },
    {
      index: '02',
      title: 'Scene continuity',
      detail: 'Match lighting direction and framing across cuts so AI clips hold together as one film.',
    },
    {
      index: '03',
      title: 'Rhythm and sound',
      detail: 'Assemble the cut around dialogue timing and audio hits while keeping the story clear on mute.',
    },
    {
      index: '04',
      title: 'Feed-ready framing',
      detail: 'Export native 16:9 films and 9:16 reels with captions placed clear of Instagram and Shorts buttons.',
    },
  ],
};

export const SYSTEM_LAYERS: SystemLayer[] = [
  {
    index: '01',
    id: 'ai-infrastructure',
    title: 'AI infrastructure',
    summary:
      'Local model routing and repeatable media pipelines that keep exports consistent before anything reaches a live channel.',
    input: 'Project specs, source media, and model prompts that usually behave differently across machines.',
    guardrail:
      'Code checks file formats, frame timing, and phone color settings automatically so every run produces the same result.',
    output: 'Clean build files ready for downstream agent tools and automated publishing checks.',
    tooling: 'Python, TypeScript, FFmpeg, local LLM routing',
    metrics: [
      { label: 'Phone-safe color profile', before: 'yuv444p', after: 'yuv420p' },
      { label: 'Broadcast loudness target', before: 'Unleveled', after: '-14.0 LUFS' },
    ],
  },
  {
    index: '02',
    id: 'agent-tooling',
    title: 'Agent tooling',
    summary:
      'Motion Preflight QA is an open-source Python and FFmpeg agent skill that catches black-frame phone bugs, cropped captions, and loud audio before a vertical video ships.',
    input: 'Rendered vertical MP4 files exported from motion tools for Reels, TikTok, or Shorts.',
    guardrail:
      'An 8-gate audit verifies phone playback safety, generates 6-frame Reels, TikTok, and Shorts button-overlap sheets, and levels audio in two passes.',
    output: 'A failing export moves from 50/100 FAIL to a verified 100/100 PASS delivery master at a smaller file size.',
    tooling: 'Motion Preflight QA (Python + FFmpeg)',
    metrics: [
      { label: 'Preflight audit score', before: '50/100 FAIL', after: '100/100 PASS' },
      { label: 'Phone-safe color format', before: 'yuv444p', after: 'yuv420p' },
      { label: 'Export file size', before: '5.51 MB', after: '3.86 MB' },
      { label: 'Two-pass audio loudness', before: 'Unleveled', after: '-14.0 LUFS' },
    ],
    links: [
      { label: 'Inspect on GitHub', href: PROFILE.links.motionPreflightGithub },
      { label: 'View on Agensi', href: PROFILE.links.motionPreflightAgensi },
    ],
  },
  {
    index: '03',
    id: 'creative-distribution',
    title: 'Short-form motion systems',
    summary:
      'Reusable vertical storytelling systems built for silent-first mobile feeds without rebuilding layouts from an empty timeline.',
    input: 'Product stories and technical demos that usually lose mobile viewers in the first two seconds.',
    guardrail:
      'Safe-zone framing overlays, crisp visual hooks, and disciplined beat timing keep captions clear of Reels and Shorts UI.',
    output: 'Repeatable vertical series and commercial reels delivered ready for phone playback.',
    tooling: 'AI video direction, vertical safe-zone systems, short-form pacing',
    metrics: [
      { label: 'Caption overlap checks', before: 'Unverified crop', after: '6-frame UI clear' },
      { label: 'Opening visual hook', before: 'Slow fade-in', after: 'Sub-second frame' },
      { label: 'Delivery stream header', before: 'Buffered wait', after: 'Faststart MP4' },
    ],
  },
  {
    index: '04',
    id: 'commercial-growth',
    title: 'AI-native brand film pipelines',
    summary:
      'Character-led AI digital films and episodic teasers engineered to hold consistent identity, lighting, and tone across multi-shot commercial cuts.',
    input: 'Campaign concepts that normally break down when AI shots drift in face, wardrobe, or color grade.',
    guardrail:
      'Multi-view character references, shot-by-shot continuity locks, and two-pass audio mastering hold the full edit together.',
    output: 'Shipped commercial films and episodic trailers published live across brand social channels.',
    tooling: 'AI brand films, continuity workflows, commercial post-production',
    metrics: [
      { label: 'Multi-shot continuity', before: 'Drifting frames', after: 'Locked identity' },
      { label: 'Web video delivery', before: 'Heavy raw export', after: 'Stream-ready yuv420p' },
      { label: 'Dialogue and music balance', before: 'Clipping peaks', after: '-14.0 LUFS master' },
    ],
  },
];

/**
 * Full Agensi.io skill catalog: open-source Motion Preflight QA live today plus six newly packaged
 * deterministic skills across developer reliability, AI search crawlability, motion systems, and 17-style carousels.
 */
export const AGENSI_SKILLS: CreatorSkill[] = [
  {
    id: 'motion-preflight-qa',
    name: 'Motion Preflight QA',
    role: '8-gate FFmpeg video QA, 6-frame safe-zone contact sheets, and -14.0 LUFS mastering.',
    status: 'live',
    statusLabel: 'Live open-source · Free',
    href: PROFILE.links.motionPreflightGithub,
    primaryLabel: 'GitHub',
    secondaryHref: PROFILE.links.motionPreflightAgensi,
    secondaryLabel: 'Agensi',
  },
  {
    id: 'crawl-gate',
    name: 'Crawl Gate',
    role: '8-bot AI search HTTP/WAF diff, raw vs rendered DOM visibility check, Next.js and Cloudflare fix compiler, HTML proof cards, and CI gate.',
    status: 'ready',
    statusLabel: 'Agensi catalog · $19',
    href: PROFILE.links.agensiStorefront,
    primaryLabel: 'Agensi',
  },
  {
    id: 'ship-gate',
    name: 'Ship Gate',
    role: 'Deterministic coding-agent Stop Hook, diff scope guard, 4-language test-tamper scanner, isolated worktree revert-to-red check, and SHA-256 PR receipts.',
    status: 'ready',
    statusLabel: 'Agensi catalog · $15',
    href: PROFILE.links.agensiStorefront,
    primaryLabel: 'Agensi',
  },
  {
    id: 'builder-reliability-pack',
    name: 'Builder Reliability Pack',
    role: 'Ship Gate and Crawl Gate paired in one local Python standard-library bundle with a unified preflight orchestrator.',
    status: 'ready',
    statusLabel: 'Agensi bundle · $29',
    href: PROFILE.links.agensiStorefront,
    primaryLabel: 'Agensi',
  },
  {
    id: 'carousel-motion-forge',
    name: 'Carousel Motion Forge (17 Styles)',
    role: 'One JSON brief compiled across 17 WCAG-verified carousel styles (Swiss, Bento, Editorial, Scrapbook, Brutalist, Bauhaus, Native UI, Dark Glass) plus 9:16 animated Reels and hook audit.',
    status: 'ready',
    statusLabel: 'Agensi catalog · $24',
    href: PROFILE.links.agensiStorefront,
    primaryLabel: 'Agensi',
  },
  {
    id: 'motion-dna-studio',
    name: 'Motion DNA Studio',
    role: '16 WCAG-audited brand motion systems, automatic contrast fixing, 6-axis multi-client differentiation checks, and interactive HTML styleboards.',
    status: 'ready',
    statusLabel: 'Agensi catalog · $19',
    href: PROFILE.links.agensiStorefront,
    primaryLabel: 'Agensi',
  },
  {
    id: 'beat-sync-motion-engine',
    name: 'Beat-Sync Motion Engine',
    role: 'BPM and SRT/Whisper frame compiler, real online SFX intake and CREDITS.md license QC (Mixkit, Freesound CC0, Pixabay, ElevenLabs SFX), -14 LUFS voiceover-ducked mixer, and dual-format 16:9 + 9:16 scaffolder.',
    status: 'ready',
    statusLabel: 'Agensi catalog · $29',
    href: PROFILE.links.agensiStorefront,
    primaryLabel: 'Agensi',
  },
];

/**
 * Drop newly shipped original public repositories here without editing layout files.
 */
export const ADDITIONAL_REPOS: AdditionalRepoSlot[] = [
  {
    id: 'code-motion-studio',
    name: 'Code Motion Studio',
    summary:
      'Deterministic 60fps HTML-to-MP4 agent skill with storyboard approval sheets, browser scrubbing, 2-second safe-zone proof sheets, and multi-worker broadcast rendering.',
    proof: '1080x1920 @ 60fps · yuv420p · bt709 · faststart',
    href: 'https://github.com/Shk2005/code-motion-studio',
  },
];

export const SOCIAL_CHANNELS: SocialChannel[] = [
  {
    id: 'linkedin',
    name: 'LinkedIn',
    handle: 'Srinath Nanda Kumar',
    role: 'Plain-English AI systems and workflow teardowns',
    href: PROFILE.links.linkedin,
    keywords: ['linkedin', 'posts', 'profile', 'social'],
  },
  {
    id: 'instagram',
    name: 'Instagram',
    handle: '@srinathnkk',
    role: 'Short-form motion reels and visual builds',
    href: PROFILE.links.instagram,
    keywords: ['instagram', 'reels', 'video', 'social'],
  },
  {
    id: 'github',
    name: 'GitHub',
    handle: 'github.com/Shk2005',
    role: 'Open-source Python, FFmpeg, and web tools',
    href: PROFILE.links.github,
    keywords: ['github', 'code', 'repos', 'open source'],
  },
  {
    id: 'agensi',
    name: 'Agensi',
    handle: 'Creator storefront',
    role: '7 deterministic local AI agent skills across reliability, crawlability, motion, and 17-style carousels',
    href: PROFILE.links.agensiStorefront,
    keywords: ['agensi', 'skills', 'storefront', 'motion', 'crawl-gate', 'ship-gate', 'carousel'],
  },
];
