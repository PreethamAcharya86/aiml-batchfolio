import type { Metadata } from "next";
import ProfileEditor from "../ProfileEditor";

export const metadata: Metadata = {
  title: "Edit profile",
};

export default function ProfilePage() {
  return <ProfileEditor />;
}
