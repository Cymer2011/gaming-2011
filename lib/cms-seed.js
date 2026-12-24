export const SEED_DEVLOGS = [
  {
    id: "11111111-1111-4111-8111-111111111101",
    gameSlug: "cyberpunk",
    version: "v0.4.2",
    title: "Arena Combat Readability & Reactive Lighting Pass",
    summary:
      "Refined melee parry windows, added dynamic neon rim-light feedback on enemy stagger, and tightened camera shake decay in close quarters.",
    changes: [
      { type: "added", text: "Added directional hit-stop sparks and color-coded unblockable telegraph cues." },
      { type: "improved", text: "Reduced frame-time spikes during multi-enemy shader bursts by 28%." },
      { type: "fixed", text: "Fixed dash momentum clipping near corner pillars on upper arena ledges." },
    ],
    mediaUrl: "/cyberpunk.jpg",
    archived: false,
    publishedAt: "2026-12-18T14:00:00.000Z",
  },
  {
    id: "11111111-1111-4111-8111-111111111102",
    gameSlug: "racer",
    version: "v0.3.5",
    title: "Baku Night Circuit Drift Physics & Telemetry",
    summary:
      "Tuned rear-tire slip curves for tighter hairpin recoveries and added live split-delta indicators for short-track time trials.",
    changes: [
      { type: "added", text: "Added ghost lap playback and sector split delta HUD." },
      { type: "improved", text: "Rebalanced handbrake entry grip on wet cobblestone corners." },
      { type: "fixed", text: "Resolved checkpoint trigger miss when crossing the chicane apex curb." },
    ],
    mediaUrl: "/baku.jpg",
    archived: false,
    publishedAt: "2026-12-12T10:30:00.000Z",
  },
  {
    id: "11111111-1111-4111-8111-111111111103",
    gameSlug: "traversal",
    version: "v0.2.9",
    title: "Pendulum Swing Momentum & Rooftop Landmarks",
    summary:
      "Introduced speed-preserving grapple releases and high-contrast skyline beacons so players can read traversal routes at top speed.",
    changes: [
      { type: "added", text: "Added vault-boost chaining when landing near rooftop edges." },
      { type: "improved", text: "Adjusted FOV scaling curve between 40% and 100% terminal swing speed." },
      { type: "fixed", text: "Fixed anchor raycast attaching behind thin billboard geometry." },
    ],
    mediaUrl: "/spider.png",
    archived: false,
    publishedAt: "2026-12-05T16:15:00.000Z",
  },
  {
    id: "11111111-1111-4111-8111-111111111104",
    gameSlug: "block",
    version: "v0.2.1",
    title: "Modular Blueprint Snapping & Material Palette",
    summary:
      "Added symmetry placement guides and 14 new modular wall/beam presets for rapid biome blockouts.",
    changes: [
      { type: "added", text: "Added mirror-plane snapping and blueprint undo history stack." },
      { type: "improved", text: "Batched static prop instances for smoother WebGL framerate." },
      { type: "fixed", text: "Fixed voxel seam lighting artifacts along diagonal roof tiles." },
    ],
    mediaUrl: "/minecraft.jpg",
    archived: false,
    publishedAt: "2026-11-28T11:45:00.000Z",
  },
];

export const SEED_PLAYTESTS = [
  {
    id: "22222222-2222-4222-8222-222222222201",
    gameSlug: "cyberpunk",
    title: "Parry window feels 2 frames tight at 60 FPS",
    description:
      "During wave 3 in the vertical-slice arena, heavy drone lunges land slightly earlier than the audio cue peak.",
    mediaUrl: "/cyberpunk.jpg",
    timestampMmss: "02:14",
    status: "confirmed",
    archived: false,
    createdAt: "2026-12-19T09:10:00.000Z",
  },
  {
    id: "22222222-2222-4222-8222-222222222202",
    gameSlug: "racer",
    title: "Lap split timer persists after quick restart",
    description:
      "Using instant retry inside Sector 2 keeps the previous run delta visible until passing the first gate.",
    mediaUrl: "/baku.jpg",
    timestampMmss: "01:08",
    status: "fixed",
    archived: false,
    createdAt: "2026-12-15T15:40:00.000Z",
  },
  {
    id: "22222222-2222-4222-8222-222222222203",
    gameSlug: "coop",
    title: "Ping wheel stays open if teammate disconnects mid-wave",
    description:
      "Reproduced once in 4-player lobby test when host migration triggers while holding the tactical wheel key.",
    mediaUrl: "/group.png",
    timestampMmss: "04:52",
    status: "open",
    archived: false,
    createdAt: "2026-12-20T18:25:00.000Z",
  },
];

export const SEED_TIER_LISTS = [
  {
    id: "studio-tier-prototypes",
    shareSlug: "studio-vertical-slices-2026",
    title: "Studio Prototype Readiness Tier List",
    authorName: "Gaming Studio",
    isPublic: true,
    isSeed: true,
    tiers: {
      S: ["racer", "traversal"],
      A: ["cyberpunk", "ghost"],
      B: ["coop", "block"],
      C: [],
      D: [],
    },
    createdAt: "2026-12-16T12:00:00.000Z",
  },
  {
    id: "studio-tier-webgl",
    shareSlug: "best-webgl-browser-concepts",
    title: "Best Concepts for Instant WebGL Playtests",
    authorName: "QA & Design Team",
    isPublic: true,
    isSeed: true,
    tiers: {
      S: ["cyberpunk", "traversal"],
      A: ["block", "racer"],
      B: ["coop"],
      C: ["ghost"],
      D: [],
    },
    createdAt: "2026-12-10T10:00:00.000Z",
  },
];

export const SEED_CREDITS = [
  { id: "33333333-3333-4333-8333-333333333301", gameSlug: "cyberpunk", role: "Combat Design & Systems", name: "Aydin Mammadov", profileUrl: "/portfolio" },
  { id: "33333333-3333-4333-8333-333333333302", gameSlug: "cyberpunk", role: "Unreal Lighting & Shaders", name: "Leyla Aliyeva", profileUrl: "/portfolio" },
  { id: "33333333-3333-4333-8333-333333333303", gameSlug: "cyberpunk", role: "Gameplay Engineering", name: "Rashad Hasanov", profileUrl: null },
  { id: "33333333-3333-4333-8333-333333333304", gameSlug: "block", role: "World & Voxel Architecture", name: "Tural Karimov", profileUrl: "/portfolio" },
  { id: "33333333-3333-4333-8333-333333333305", gameSlug: "block", role: "WebGL Performance", name: "Nigar Safarova", profileUrl: null },
  { id: "33333333-3333-4333-8333-333333333306", gameSlug: "ghost", role: "Narrative & Audio Direction", name: "Samira Guliyeva", profileUrl: "/portfolio" },
  { id: "33333333-3333-4333-8333-333333333307", gameSlug: "racer", role: "Vehicle Physics & Telemetry", name: "Kamran Valiyev", profileUrl: "/portfolio" },
  { id: "33333333-3333-4333-8333-333333333308", gameSlug: "racer", role: "Track Environment Art", name: "Leyla Aliyeva", profileUrl: "/portfolio" },
  { id: "33333333-3333-4333-8333-333333333309", gameSlug: "traversal", role: "Movement & Grapple Mechanics", name: "Aydin Mammadov", profileUrl: "/portfolio" },
  { id: "33333333-3333-4333-8333-333333333310", gameSlug: "coop", role: "Netcode & Lobby Replication", name: "Rashad Hasanov", profileUrl: "/portfolio" },
];

export const SEED_QA = [
  {
    id: "44444444-4444-4444-8444-444444444401",
    gameSlug: "cyberpunk",
    question: "Will the parry timing window have an accessibility or practice slider in the next build?",
    upvotes: 14,
    authorName: "Playtester",
    createdAt: "2026-12-18T11:00:00.000Z",
    replies: [
      {
        id: "55555555-5555-4555-8555-555555555501",
        answer: "Yes — v0.4.3 adds a combat timing option in the Arena practice menu plus clearer audio/rim-light cues before heavy attacks.",
        authorName: "Studio Team",
        isDeveloper: true,
        createdAt: "2026-12-18T14:30:00.000Z",
      },
    ],
  },
  {
    id: "44444444-4444-4444-8444-444444444402",
    gameSlug: "cyberpunk",
    question: "Does the WebGL prototype support 60 FPS on integrated laptop GPUs?",
    upvotes: 7,
    authorName: "Community",
    createdAt: "2026-12-15T09:15:00.000Z",
    replies: [
      {
        id: "55555555-5555-4555-8555-555555555502",
        answer: "Yes, after the shader pass in v0.4.2, medium presets hold a steady 60 FPS on Intel Iris Xe and Apple M-series browsers.",
        authorName: "Studio Team",
        isDeveloper: true,
        createdAt: "2026-12-15T12:10:00.000Z",
      },
    ],
  },
  {
    id: "44444444-4444-4444-8444-444444444403",
    gameSlug: "racer",
    question: "Can players share ghost laps from the Baku night circuit?",
    upvotes: 9,
    authorName: "TimeTrialFan",
    createdAt: "2026-12-14T17:00:00.000Z",
    replies: [
      {
        id: "55555555-5555-4555-8555-555555555503",
        answer: "Ghost replay export landed in v0.3.5; leaderboard ghost sharing is queued for the next milestone.",
        authorName: "Studio Team",
        isDeveloper: true,
        createdAt: "2026-12-14T19:20:00.000Z",
      },
    ],
  },
];

