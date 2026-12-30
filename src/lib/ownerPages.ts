// Pages the owner writes and switches on when ready. Their words and photo are
// stored in the database (see 20270103_private_pages.sql), never in the code.
export type OwnerPageContent = {
  shown: boolean;
  title: string;
  lead: string;
  band?: string;
  photo?: string | null;
  photoAlt?: string;
  // Words between [[ and ]] aren't settled yet, and are highlighted.
  sections: { heading: string; paragraphs: string[]; write?: boolean }[];
};

export const PAGES_CHANGED = "courtingly:pages-changed";
