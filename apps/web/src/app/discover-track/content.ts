import rawContent from "./content.json";

export interface Blank {
  id: string;
  before: string;
  after: string;
  answer: string;
}

export interface ManualSection {
  heading: string;
  body: string;
  blanks?: Blank[];
}

export interface StepContent {
  title: string;
  intro: string;
  sections: ManualSection[];
}

export interface DiscQuestion {
  id: string;
  text: string;
  trait: "D" | "I" | "S" | "C";
  box: string;
  scale: string[];
}

export interface DiscProfile {
  name: string;
  description: string;
}

export interface GiftQuestion {
  id: string;
  text: string;
  gift: string;
}

export interface Gift {
  name: string;
  description: string;
}

export interface DreamTeam {
  name: string;
  description: string;
  active: boolean;
}

export interface DiscoverTrackContent {
  notes: string[];
  stepOne: StepContent;
  stepTwo: StepContent & {
    disc: {
      instructions: string;
      questions: DiscQuestion[];
      profiles: Record<"D" | "I" | "S" | "C", DiscProfile>;
    };
    spiritualGifts: {
      instructions: string;
      questions: GiftQuestion[];
      gifts: Gift[];
      purposeStatement: string;
    };
  };
  stepThree: StepContent & { leaderDeclaration: string };
  stepFour: StepContent & { dreamTeams: DreamTeam[] };
}

export const content = rawContent as unknown as DiscoverTrackContent;

export const STEPS = [
  { number: 1, key: "stepOne", name: "Discover Your Church", tag: "stepONE" },
  { number: 2, key: "stepTwo", name: "Discover Your Design", tag: "stepTWO" },
  {
    number: 3,
    key: "stepThree",
    name: "Discover Your Leadership",
    tag: "stepTHREE",
  },
  { number: 4, key: "stepFour", name: "Discover Your Team", tag: "stepFOUR" },
] as const;

export type StepNumber = 1 | 2 | 3 | 4;

export function getStep(n: StepNumber): StepContent {
  if (n === 1) return content.stepOne;
  if (n === 2) return content.stepTwo;
  if (n === 3) return content.stepThree;
  return content.stepFour;
}

export function getStepBlanks(n: StepNumber): Blank[] {
  return getStep(n).sections.flatMap((s) => s.blanks ?? []);
}

/** Google Drive teaching video per step (shared anyone-with-the-link). */
export const STEP_VIDEOS: Record<
  StepNumber,
  { fileId: string; title: string }
> = {
  1: {
    fileId: "1mSPdBvAnULzRRvCaNlJOlQ-olBXfIp9C",
    title: "Discover Track — Step 1 Teaching Video",
  },
  2: {
    fileId: "1M3-XM40pD5JN_6EhadvgfVaV0lyZ7Nwg",
    title: "Discover Track — Step 2 Teaching Video",
  },
  3: {
    fileId: "1sZp-o5hCjoU1n6LaVCLokGdamObjwlFZ",
    title: "Discover Track — Step 3 Teaching Video",
  },
  4: {
    fileId: "1RCf1Q0F3g9NrF9zmHcO9nSVH-Huz5BGx",
    title: "Discover Track — Step 4 Teaching Video",
  },
};

export function drivePreviewUrl(fileId: string): string {
  return `https://drive.google.com/file/d/${fileId}/preview`;
}

export function driveViewUrl(fileId: string): string {
  return `https://drive.google.com/file/d/${fileId}/view`;
}

/**
 * Direct media URL for a Drive video file. Unlike the /preview iframe, a
 * native <video> element can play this without third-party cookies — the
 * Drive preview player needs them and fails with a blank frame plus
 * "unable to play video" in Chrome when they are blocked. The file must be
 * shared anyone-with-the-link (all four teaching videos are).
 */
export function driveDirectVideoUrl(fileId: string): string {
  return `https://drive.usercontent.google.com/download?id=${fileId}&export=download&confirm=t`;
}

/** Form for visitors who finish all four steps (8 of 8). Responses go to the
 * church office's "Discover Track Completion (Responses)" Sheet. */
export const COMPLETION_FORM_URL =
  "https://docs.google.com/forms/d/e/1FAIpQLScIQJguxwQLXJBTNzoJobPhNjn6fCeUQGGj_dHMSW6C5xLe9w/viewform";

/** One Google Form per step; responses land in the church office's Sheets. */
export const FORM_LINKS: Record<StepNumber, string> = {
  1: "https://docs.google.com/forms/d/1exRKGPt_L26zpppYiRqEcfTmk6-jVQM-5qQDyCAZ7is/viewform",
  2: "https://docs.google.com/forms/d/1mH1UuqH3nCJjDr9X6vPJlifsw0JSROuojnszlOyA2p4/viewform",
  3: "https://docs.google.com/forms/d/1iErSGYsttltzTNGjdcSy-MJQslCIYJ84eyNnJoQrPQY/viewform",
  4: "https://docs.google.com/forms/d/11dP1PBDZtYNR-8pH_M5ZCQFVc7WC9mOTBN-Dm17nJOI/viewform",
};

export const CHURCH_OFFICE = {
  email: "info@spiritoflifekearney.com",
  phone: "(308) 234-1185",
  phoneHref: "tel:+13082341185",
  address: "3148 Dove Hill Ave, Kearney, NE 68845",
};

export const DISC_SCALE = [
  "Never (1)",
  "Rarely (2)",
  "Sometimes (3)",
  "Often (4)",
  "Always (5)",
];
export const GIFT_SCALE = [
  "Almost never (1)",
  "Sometimes (2)",
  "Almost always (3)",
];
