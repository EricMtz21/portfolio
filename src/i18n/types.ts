export type ProjectProblem = {
  problem: string;
  solution: string;
};

export type Project = {
  index: string;
  title: string;
  year: string;
  category: string;
  tags: string[];
  description: string;
  href: string;
  image?: string;
  problems?: ProjectProblem[];
  result?: string;
};

export type Profile = {
  name: string;
  role: string;
  jobTitle: string; // the role on its own, for search engines
  location: string;
  tagline: string;
  bio: string[];
  email: string;
  resumeHref: string;
  socials: { label: string; href: string }[];
  nav: { label: string; href: string }[];
  values: { index: string; title: string; body: string }[];
  stack: string[];
  experience: { company: string; role: string; period: string; current?: boolean }[]; // newest first
  education: { school: string; degree: string; period: string };
  resumeHighlights: { label: string; value: string }[];
};

export type Mode = "scroll" | "explore" | "simple";
export type Mood = "warm" | "purple" | "white" | "cyber" | "off";

type Choice = { title: string; body: string };

export type UiStrings = {
  meta: { title: string; description: string };
  skip: string;
  loader: string;
  welcome: {
    title: string;
    body: string;
    scroll: Choice;
    explore: Choice;
    how: string;
    light: string;
    simple: string;
    later: string;
    loading: string;
  };
  nav: { label: string; home: string; settings: string; menu: string };
  settings: {
    mode: string;
    modes: Record<Mode, string>;
    light: string;
    music: string;
    musicOn: string;
    musicOff: string;
    language: string;
  };
  moods: Record<Mood, string>;
  room: {
    /** Painted on the hanging sign, next to a drawing of each gesture: keep them short. */
    controls: { tap: string; drag: string; walk: string; wheel: string; pinch: string };
    gestures: { tap: string; drag: string; walk: string; zoom: string }; // the same in one word, for narrow screens
    lights: string;
    lightsHint: string;
    back: string;
    prev: string;
    next: string;
    alt: string;
    house: string; inside: string; // the picture of the plain page
    close: string;
    cat: string[];
    unavailable: string;
  };
  hero: { cta: string; contact: string; scroll: string; time: string };
  about: { heading: string; room: { title: string; body: string[] }; play: { title: string; items: string[] }; next: string; back: string };
  skills: { heading: string; stack: string };
  projects: {
    heading: string;
    breakdown: string;
    visit: string;
    newTab: string;
    close: string;
    problem: string;
    solution: string;
    result: string;
  };
  resume: { heading: string; copy: string; download: string };
  contact: { heading: string; copy: string; copyEmail: string; copied: string };
  lost: { title: string; heading: string; body: string; back: string; on: string; off: string }; // pages/404.astro
};

export type Dictionary = {
  profile: Profile;
  projects: Project[];
  ui: UiStrings;
};
