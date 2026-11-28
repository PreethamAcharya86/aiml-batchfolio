import { Suspense } from "react";
import type { Metadata } from "next";
import StudentDirectory from "./StudentDirectory";

export const metadata: Metadata = {
  title: "Students",
  description: "Search the AIML Class of 2024–2028 by name, USN or skill.",
};

export default function StudentsPage() {
  return (
    <Suspense>
      <StudentDirectory />
    </Suspense>
  );
}
