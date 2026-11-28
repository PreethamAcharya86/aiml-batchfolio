import StudentProfile from "./StudentProfile";

export default async function StudentProfilePage({ params }: { params: Promise<{ usn: string }> }) {
  const { usn } = await params;
  return <StudentProfile usn={decodeURIComponent(usn).toUpperCase()} />;
}
