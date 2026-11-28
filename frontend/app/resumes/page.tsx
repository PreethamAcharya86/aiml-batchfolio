import type { Metadata } from "next";
import ResumeVault from "./ResumeVault";

export const metadata: Metadata = {
  title: "Resume vault",
  description: "Preview and download resumes from the AIML Class of 2024–2028.",
};

export default function ResumesPage() {
  return <ResumeVault />;
}
