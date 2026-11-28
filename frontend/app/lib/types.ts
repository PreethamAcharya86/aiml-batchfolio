/** Frontend shape produced by normalizeStudent() in api.js. */
export type Student = {
  id: number;
  usn: string;
  fullName: string;
  email: string | null;
  branch: string;
  batch: string;
  /** Uploaded photo URL, or null when the student has none. */
  photo: string | null;
  skills: string[];
  bio: string;
  social: {
    github: string | null;
    linkedin: string | null;
    instagram: string | null;
    email: string | null;
    portfolio: string | null;
  };
  resumeUrl: string | null;
  updatedAt: string | null;
};

export type CurrentUser = {
  name: string;
  usn: string;
  email: string | null;
  photo: string | null;
};
