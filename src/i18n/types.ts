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
  location: string;
  tagline: string;
  bio: string[];
  email: string;
  resumeHref: string;
  socials: { label: string; href: string }[];
  nav: { label: string; href: string }[];
  values: { index: string; title: string; body: string }[];
  stack: string[];
  resumeHighlights: { label: string; value: string }[];
};

export type UiStrings = {
  meta: { description: string };
  nav: { openMenu: string; toggleTheme: string };
  hero: {
    scrollLabel: string;
    localTimeLabel: string;
    indexLabel: string;
  };
  about: {
    eyebrow: string;
    headingPrefix: string;
    headingEm: string;
    nextEyebrow: string;
    nextLink: string;
  };
  projects: {
    eyebrow: string;
    heading: string;
    imagePlaceholder: string;
    introHint: string;
    scrollCue: string;
    ctaEyebrow: string;
    ctaHeading: string;
    ctaButton: string;
    viewBreakdown: string;
    visitSite: string;
    close: string;
    problemLabel: string;
    solutionLabel: string;
    resultLabel: string;
  };
  resume: {
    eyebrow: string;
    headingPrefix: string;
    headingEm: string;
    copy: string;
    download: string;
    stackLabel: string;
  };
  contact: {
    eyebrow: string;
    backToTop: string;
    madeWith: string;
  };
};

export type Dictionary = {
  profile: Profile;
  projects: Project[];
  ui: UiStrings;
};
