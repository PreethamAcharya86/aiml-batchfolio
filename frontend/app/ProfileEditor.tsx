"use client";

import Link from "next/link";
import {
  ChangeEvent,
  DragEvent,
  FormEvent,
  KeyboardEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { DateField } from "@/components/ui/date-field";
import Avatar from "./components/Avatar";
import Dialog from "./components/Dialog";
import { useAuth } from "./components/AuthProvider";
import {
  AlertIcon,
  CheckIcon,
  CropIcon,
  ExternalIcon,
  EyeIcon,
  LockIcon,
  LogOutIcon,
  UploadIcon,
  XIcon,
} from "./components/icons";
import { OtpForm, useOtpFlow } from "./OtpVerificationModal";
import { ApiService, getToken, isOtpVerified } from "./lib/api.js";

type StudentProfile = {
  id: number;
  name: string;
  dob: string | null;
  usn: string;
  phone_no: string | null;
  dept: string;
  bio: string | null;
  skills: string[];
  email: string | null;
  profile_picture_url: string | null;
  github_url: string | null;
  linkedin_url: string | null;
  instagram_url: string | null;
  portfolio_website_url: string | null;
  resume_url: string | null;
  created_at: string | null;
  updated_at: string | null;
};

const POPULAR_SKILLS = [
  "Python",
  "Machine Learning",
  "Deep Learning",
  "Artificial Intelligence",
  "PyTorch",
  "TensorFlow",
  "Scikit-Learn",
  "Computer Vision",
  "Natural Language Processing (NLP)",
  "Large Language Models (LLMs)",
  "Generative AI",
  "Data Science",
  "Pandas",
  "NumPy",
  "OpenCV",
  "Keras",
  "MLOps",
  "SQL",
  "PostgreSQL",
  "MongoDB",
  "Data Engineering",
  "Docker",
  "Kubernetes",
  "Git",
  "GitHub",
  "FastAPI",
  "Flask",
  "React",
  "Next.js",
  "Node.js",
  "TypeScript",
  "JavaScript",
  "C++",
  "Java",
  "AWS",
  "Google Cloud (GCP)",
  "Microsoft Azure",
  "Linux",
  "REST APIs",
  "Prompt Engineering",
  "Reinforcement Learning",
  "Neural Networks",
  "Hugging Face",
  "LangChain",
  "RAG",
  "Data Visualization",
  "Matplotlib",
  "Seaborn",
  "Tailwind CSS",
];

function isStudentProfile(value: unknown): value is StudentProfile {
  if (typeof value !== "object" || value === null) return false;
  const profile = value as Record<string, unknown>;
  return (
    typeof profile.id === "number" &&
    typeof profile.name === "string" &&
    typeof profile.usn === "string" &&
    typeof profile.dept === "string" &&
    Array.isArray(profile.skills)
  );
}

function asInputValue(value: string | null) {
  return value ?? "";
}

export default function ProfileEditor() {
  const { user, openLogin, logout, refreshUser } = useAuth();
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [skillsList, setSkillsList] = useState<string[]>([]);
  const [skillInput, setSkillInput] = useState("");
  const [isSkillDropdownOpen, setIsSkillDropdownOpen] = useState(false);

  const [profilePictureUrl, setProfilePictureUrl] = useState<string | null>(null);
  const [resumeUrl, setResumeUrl] = useState<string | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [isUploadingResume, setIsUploadingResume] = useState(false);

  const [isDraggingAvatar, setIsDraggingAvatar] = useState(false);
  const [isDraggingResume, setIsDraggingResume] = useState(false);

  // Crop modal state
  const [cropSrc, setCropSrc] = useState<string | null>(null);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [isOtpVerifiedState, setIsOtpVerifiedState] = useState<boolean>(false);

  useEffect(() => {
    setIsOtpVerifiedState(isOtpVerified());
  }, []);

  // Auto-dismiss top popup notification after 4 seconds
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => {
      setNotice("");
    }, 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const resumeInputRef = useRef<HTMLInputElement | null>(null);
  const skillDropdownRef = useRef<HTMLDivElement | null>(null);
  const formRef = useRef<HTMLFormElement | null>(null);

  useEffect(() => {
    let active = true;
    setError("");

    if (!getToken()) {
      setProfile(null);
      setError("Log in with your USN and date of birth to view your profile.");
      setIsLoading(false);
      return () => {
        active = false;
      };
    }

    ApiService.getMyProfile()
      .then((result: unknown) => {
        if (!isStudentProfile(result)) {
          throw new Error("The server returned an invalid student profile.");
        }
        if (active) {
          setProfile(result);
          setSkillsList(result.skills || []);
          setProfilePictureUrl(result.profile_picture_url);
          setResumeUrl(result.resume_url);
        }
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Could not load your profile.",
          );
        }
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [user?.usn]);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        skillDropdownRef.current &&
        !skillDropdownRef.current.contains(event.target as Node)
      ) {
        setIsSkillDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // ── Skill Tag Management ───────────────────────────────────────────────────
  function addSkill(skillName: string) {
    const trimmed = skillName.trim();
    if (!trimmed) return;
    const exists = skillsList.some(
      (s) => s.toLowerCase() === trimmed.toLowerCase(),
    );
    if (!exists) {
      setSkillsList((prev) => [...prev, trimmed]);
    }
    setSkillInput("");
    setIsSkillDropdownOpen(false);
  }

  function removeSkill(skillToRemove: string) {
    setSkillsList((prev) => prev.filter((s) => s !== skillToRemove));
  }

  function handleSkillKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      if (skillInput.trim()) {
        addSkill(filteredSuggestions[0] || skillInput.trim());
      }
    } else if (event.key === "Backspace" && !skillInput && skillsList.length > 0) {
      removeSkill(skillsList[skillsList.length - 1]);
    }
  }

  const filteredSuggestions = POPULAR_SKILLS.filter(
    (skill) =>
      skill.toLowerCase().includes(skillInput.trim().toLowerCase()) &&
      !skillsList.some((s) => s.toLowerCase() === skill.toLowerCase()),
  ).slice(0, 8);

  const isExactMatch = POPULAR_SKILLS.some(
    (s) => s.toLowerCase() === skillInput.trim().toLowerCase(),
  );

  // ── Avatar Upload Handlers ──────────────────────────────────────────────────
  // Opens the crop modal; actual upload happens after the user confirms the crop
  function handleAvatarFile(file: File) {
    if (!profile) return;
    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file (JPEG, PNG, WebP, or GIF).");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Profile image must be less than 5MB.");
      return;
    }
    setError("");
    setNotice("");
    const reader = new FileReader();
    reader.onload = (e) => {
      if (e.target?.result) setCropSrc(e.target.result as string);
    };
    reader.readAsDataURL(file);
  }

  // Called by ImageCropModal with the cropped Blob
  async function handleCroppedBlob(blob: Blob) {
    if (!profile) return;
    setCropSrc(null);
    setError("");
    setNotice("");
    setIsUploadingAvatar(true);
    try {
      const file = new File([blob], "profile.jpg", { type: "image/jpeg" });
      const res = await ApiService.uploadProfilePicture(profile.usn, file);
      const newUrl = res.url || res.student?.profile_picture_url;
      setProfilePictureUrl(newUrl);
      setProfile({ ...profile, profile_picture_url: newUrl });
      setNotice("Profile photo updated.");
      void refreshUser();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to upload profile picture.");
    } finally {
      setIsUploadingAvatar(false);
    }
  }

  function handleAvatarInputChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) {
      handleAvatarFile(file);
    }
    event.target.value = "";
  }

  function handleAvatarDragOver(event: DragEvent<HTMLElement>) {
    event.preventDefault();
    event.stopPropagation();
    setIsDraggingAvatar(true);
  }

  function handleAvatarDragLeave(event: DragEvent<HTMLElement>) {
    event.preventDefault();
    event.stopPropagation();
    setIsDraggingAvatar(false);
  }

  function handleAvatarDrop(event: DragEvent<HTMLElement>) {
    event.preventDefault();
    event.stopPropagation();
    setIsDraggingAvatar(false);
    const file = event.dataTransfer.files?.[0];
    if (file) {
      handleAvatarFile(file);
    }
  }

  async function handleRemoveAvatar() {
    if (!profile) return;
    setError("");
    setNotice("");
    setIsUploadingAvatar(true);

    try {
      await ApiService.removeProfilePicture(profile.usn);
      setProfilePictureUrl(null);
      setProfile({ ...profile, profile_picture_url: null });
      setNotice("Profile photo removed.");
      void refreshUser();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to remove profile picture.",
      );
    } finally {
      setIsUploadingAvatar(false);
    }
  }

  // ── Resume Upload Handlers ──────────────────────────────────────────────────
  async function handleResumeFile(file: File) {
    if (!profile) return;
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setError("Please upload a PDF document for your resume.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError("Resume file must be less than 10MB.");
      return;
    }

    setError("");
    setNotice("");
    setIsUploadingResume(true);

    try {
      const res = await ApiService.uploadResume(profile.usn, file);
      const newUrl = res.url || res.student?.resume_url;
      setResumeUrl(newUrl);
      if (profile) {
        setProfile({ ...profile, resume_url: newUrl });
      }
      setNotice("Resume uploaded.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to upload resume.",
      );
    } finally {
      setIsUploadingResume(false);
    }
  }

  function handleResumeInputChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) {
      void handleResumeFile(file);
    }
    event.target.value = "";
  }

  function handleResumeDragOver(event: DragEvent<HTMLElement>) {
    event.preventDefault();
    event.stopPropagation();
    setIsDraggingResume(true);
  }

  function handleResumeDragLeave(event: DragEvent<HTMLElement>) {
    event.preventDefault();
    event.stopPropagation();
    setIsDraggingResume(false);
  }

  function handleResumeDrop(event: DragEvent<HTMLElement>) {
    event.preventDefault();
    event.stopPropagation();
    setIsDraggingResume(false);
    const file = event.dataTransfer.files?.[0];
    if (file) {
      void handleResumeFile(file);
    }
  }

  async function handleRemoveResume() {
    if (!profile) return;
    setError("");
    setNotice("");
    setIsUploadingResume(true);

    try {
      await ApiService.removeResume(profile.usn);
      setResumeUrl(null);
      setProfile({ ...profile, resume_url: null });
      setNotice("Resume removed.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to remove resume.",
      );
    } finally {
      setIsUploadingResume(false);
    }
  }

  // ── Form Submit ─────────────────────────────────────────────────────────────
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!profile) return;

    setError("");
    setNotice("");
    setIsSaving(true);

    const formData = new FormData(event.currentTarget);
    const emailVal = String(formData.get("email") ?? "").trim();
    if (!emailVal) {
      setError("Email address is required. Please provide a valid email.");
      setIsSaving(false);
      return;
    }
    const updates = {
      name: String(formData.get("name") ?? "").trim(),
      email: String(formData.get("email") ?? "").trim() || null,
      dob: String(formData.get("dob") ?? "") || null,
      phone_no: String(formData.get("phone_no") ?? "").trim() || null,
      bio: String(formData.get("bio") ?? "").trim() || null,
      skills: skillsList,
      profile_picture_url: profilePictureUrl,
      github_url: String(formData.get("github_url") ?? "").trim() || null,
      linkedin_url: String(formData.get("linkedin_url") ?? "").trim() || null,
      instagram_url: String(formData.get("instagram_url") ?? "").trim() || null,
      portfolio_website_url:
        String(formData.get("portfolio_website_url") ?? "").trim() || null,
      resume_url: resumeUrl,
    };

    try {
      await ApiService.updateProfile(profile.usn, updates);
      const updatedProfile: unknown = await ApiService.getMyProfile();
      if (!isStudentProfile(updatedProfile)) {
        throw new Error(
          "Profile saved, but the refreshed profile response was invalid.",
        );
      }
      setProfile(updatedProfile);
      setSkillsList(updatedProfile.skills || []);
      setProfilePictureUrl(updatedProfile.profile_picture_url);
      setResumeUrl(updatedProfile.resume_url);
      setNotice("Profile saved.");
      void refreshUser();
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Could not save your profile.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  const isFirstSetup = !profile?.email;

  if (isLoading) {
    return (
      <div className="container" aria-busy="true">
        <header className="page-header"><div className="skeleton" style={{ width: 220, height: 32 }} /></header>
        <div className="editor-layout" aria-hidden="true">
          <div className="card editor-aside">
            <span className="skeleton" style={{ display: "block", width: 120, height: 120, borderRadius: "50%", margin: "0 auto" }} />
          </div>
          <div className="card editor-section">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="skeleton" style={{ height: 40, marginBottom: 16 }} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="container">
        <section className="card auth-gate" aria-labelledby="gate-title">
          <div className="dialog-icon"><LockIcon /></div>
          <h1 id="gate-title" style={{ fontSize: 20 }}>Edit your profile</h1>
          <p style={{ marginTop: 6, color: "var(--text-2)", fontSize: 14 }}>
            {getToken() ? error : "Log in with your USN and date of birth to edit your profile."}
          </p>
          <div className="stack-sm" style={{ marginTop: 22 }}>
            <button type="button" className="btn btn-primary btn-lg btn-block" onClick={openLogin}>
              Student login
            </button>
            <Link className="btn btn-ghost btn-block" href="/">Back to home</Link>
          </div>
        </section>
      </div>
    );
  }

  if (profile.email && !isOtpVerifiedState) {
    return (
      <div className="container">
        <ProfileInlineOtp studentName={profile.name} onVerified={() => setIsOtpVerifiedState(true)} />
      </div>
    );
  }

  const busyAvatar = isUploadingAvatar;

  return (
    <div className="container page-enter">
      {notice && (
        <div className="toast" role="status" aria-live="polite">
          <CheckIcon />
          <span>{notice}</span>
          <button type="button" className="icon-btn" style={{ width: 28, height: 28 }} onClick={() => setNotice("")} aria-label="Dismiss">
            <XIcon />
          </button>
        </div>
      )}

      <header className="page-header" style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-end", justifyContent: "space-between", gap: 16 }}>
        <div>
          <p className="eyebrow">Your account</p>
          <h1>Edit profile</h1>
          <p>Your photo, bio, skills, links and resume appear on your public profile.</p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <Link className="btn btn-secondary" href={`/students/${profile.usn}`}>
            <EyeIcon /> View public profile
          </Link>
          <button className="btn btn-ghost" onClick={logout} type="button">
            <LogOutIcon /> Log out
          </button>
        </div>
      </header>

      {isFirstSetup && (
        <div className="alert alert-warning" style={{ marginBottom: 16 }}>
          <AlertIcon />
          <span>
            <strong>Add your email to finish setting up.</strong> It&apos;s used to send a verification code
            whenever you edit your profile.
          </span>
        </div>
      )}

      <div className="editor-layout">
        <aside className="card editor-aside" aria-label="Profile photo">
          <input
            accept="image/jpeg,image/png,image/webp,image/gif"
            aria-label="Upload profile photo"
            onChange={handleAvatarInputChange}
            ref={avatarInputRef}
            hidden
            type="file"
          />
          <button
            className="editor-avatar-btn"
            disabled={busyAvatar}
            onClick={() => (profilePictureUrl ? setCropSrc(profilePictureUrl) : avatarInputRef.current?.click())}
            onDragOver={handleAvatarDragOver}
            onDragLeave={handleAvatarDragLeave}
            onDrop={handleAvatarDrop}
            type="button"
            aria-label={profilePictureUrl ? "Crop profile photo" : "Upload profile photo"}
            style={isDraggingAvatar ? { outline: "2px dashed var(--accent)", outlineOffset: 4 } : undefined}
          >
            <Avatar name={profile.name} src={profilePictureUrl} size={120} decorative priority />
            <span className={`editor-avatar-overlay${busyAvatar ? " is-busy" : ""}`} aria-hidden="true">
              {busyAvatar ? (
                <><span className="spinner" /> Uploading…</>
              ) : profilePictureUrl ? (
                <><CropIcon /> Crop</>
              ) : (
                <><UploadIcon /> Upload</>
              )}
            </span>
          </button>
          <div>
            <h2>{profile.name}</h2>
            <span className="usn mono">{profile.usn}</span>
            <div className="stack-sm">
              <button className="btn btn-secondary btn-sm" disabled={busyAvatar} onClick={() => avatarInputRef.current?.click()} type="button">
                <UploadIcon /> {profilePictureUrl ? "Change photo" : "Upload photo"}
              </button>
              {profilePictureUrl && !busyAvatar && (
                <button className="btn btn-danger btn-sm" onClick={handleRemoveAvatar} type="button">
                  Remove photo
                </button>
              )}
            </div>
            <p className="field-hint" style={{ marginTop: 12 }}>JPEG, PNG, WebP or GIF, up to 5 MB.</p>
          </div>
        </aside>

        <form onSubmit={handleSubmit} ref={formRef} noValidate={false}>
          <section className="card editor-section" aria-labelledby="sec-basic">
            <div className="editor-section-head">
              <h2 id="sec-basic">Basic information</h2>
              <p>Your name is shown publicly. Date of birth and phone number are private.</p>
            </div>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="profile-name">Full name</label>
                <input className="input" defaultValue={profile.name} id="profile-name" name="name" required />
              </div>
              <div className="field">
                <label htmlFor="profile-usn">USN</label>
                <input className="input mono" id="profile-usn" readOnly value={profile.usn} />
              </div>
              <div className="field">
                <label htmlFor="profile-email">
                  Email <span className="required" aria-hidden="true">*</span>
                </label>
                <input
                  className="input"
                  defaultValue={asInputValue(profile.email)}
                  id="profile-email"
                  name="email"
                  type="email"
                  required
                  placeholder="you@example.com"
                  aria-describedby="profile-email-hint"
                />
                <p className="field-hint" id="profile-email-hint">Used for verification codes. Shown on your profile.</p>
              </div>
              <div className="field">
                <label htmlFor="profile-phone">Mobile number</label>
                <input className="input" defaultValue={asInputValue(profile.phone_no)} id="profile-phone" name="phone_no" type="tel" />
              </div>
              <div className="field">
                <label htmlFor="profile-dob">Date of birth</label>
                <DateField
                  key={profile.dob ?? "none"}
                  defaultValue={profile.dob}
                  id="profile-dob"
                  name="dob"
                  required
                  aria-describedby="profile-dob-hint"
                />
                <p className="field-hint" id="profile-dob-hint">This is also your login password.</p>
              </div>
              <div className="field span-2">
                <label htmlFor="profile-bio">Bio</label>
                <textarea
                  className="textarea"
                  defaultValue={asInputValue(profile.bio)}
                  id="profile-bio"
                  name="bio"
                  placeholder="A sentence or two about what you build and what you're interested in."
                  rows={4}
                />
              </div>
            </div>
          </section>

          <section className="card editor-section" aria-labelledby="sec-skills">
            <div className="editor-section-head">
              <h2 id="sec-skills">Skills</h2>
              <p>Pick from suggestions or press Enter to add your own. Backspace removes the last one.</p>
            </div>
            <div className="tag-box" aria-live="polite">
              {skillsList.length === 0 ? (
                <span className="field-hint" style={{ alignSelf: "center" }}>No skills added yet.</span>
              ) : (
                skillsList.map((skill) => (
                  <span className="tag" key={skill}>
                    {skill}
                    <button aria-label={`Remove ${skill}`} onClick={() => removeSkill(skill)} type="button">×</button>
                  </span>
                ))
              )}
            </div>
            <div className="combo" ref={skillDropdownRef}>
              <label htmlFor="skills-search-input" className="sr-only">Add a skill</label>
              <input
                autoComplete="off"
                className="input"
                id="skills-search-input"
                role="combobox"
                aria-expanded={isSkillDropdownOpen}
                aria-controls="skills-listbox"
                aria-autocomplete="list"
                onChange={(e) => {
                  setSkillInput(e.target.value);
                  setIsSkillDropdownOpen(true);
                }}
                onFocus={() => setIsSkillDropdownOpen(true)}
                onKeyDown={handleSkillKeyDown}
                placeholder="Add a skill — Python, PyTorch, React, SQL…"
                value={skillInput}
              />
              {isSkillDropdownOpen && (filteredSuggestions.length > 0 || skillInput.trim()) && (
                <ul className="combo-list" id="skills-listbox" role="listbox">
                  {filteredSuggestions.map((suggestion) => (
                    <li
                      className="combo-option"
                      key={suggestion}
                      role="option"
                      aria-selected={false}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => addSkill(suggestion)}
                    >
                      <span>{suggestion}</span>
                      <span className="plus" aria-hidden="true">+</span>
                    </li>
                  ))}
                  {skillInput.trim() &&
                    !isExactMatch &&
                    !skillsList.some((s) => s.toLowerCase() === skillInput.trim().toLowerCase()) && (
                      <li
                        className="combo-option is-custom"
                        role="option"
                        aria-selected={false}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => addSkill(skillInput.trim())}
                      >
                        <span>Add “{skillInput.trim()}”</span>
                        <span className="plus" aria-hidden="true">+</span>
                      </li>
                    )}
                </ul>
              )}
            </div>
          </section>

          <section className="card editor-section" aria-labelledby="sec-links">
            <div className="editor-section-head">
              <h2 id="sec-links">Links</h2>
              <p>Shown on your public profile. Leave blank to hide.</p>
            </div>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="profile-github">GitHub</label>
                <input className="input" defaultValue={asInputValue(profile.github_url)} id="profile-github" name="github_url" type="url" placeholder="https://github.com/username" />
              </div>
              <div className="field">
                <label htmlFor="profile-linkedin">LinkedIn</label>
                <input className="input" defaultValue={asInputValue(profile.linkedin_url)} id="profile-linkedin" name="linkedin_url" type="url" placeholder="https://linkedin.com/in/username" />
              </div>
              <div className="field">
                <label htmlFor="profile-portfolio">Portfolio website</label>
                <input className="input" defaultValue={asInputValue(profile.portfolio_website_url)} id="profile-portfolio" name="portfolio_website_url" type="url" placeholder="https://" />
              </div>
              <div className="field">
                <label htmlFor="profile-instagram">Instagram</label>
                <input className="input" defaultValue={asInputValue(profile.instagram_url)} id="profile-instagram" name="instagram_url" type="url" placeholder="https://instagram.com/username" />
              </div>
            </div>
          </section>

          <section className="card editor-section" aria-labelledby="sec-resume">
            <div className="editor-section-head">
              <h2 id="sec-resume">Resume</h2>
              <p>PDF up to 10 MB. Visible to anyone browsing the resume vault.</p>
            </div>
            <input accept="application/pdf" aria-label="Upload resume PDF" onChange={handleResumeInputChange} ref={resumeInputRef} hidden type="file" />
            {resumeUrl && (
              <div className="resume-tile">
                <span className="file-icon" aria-hidden="true">PDF</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <strong>Resume attached</strong>
                  <a href={resumeUrl} target="_blank" rel="noopener noreferrer" className="link-arrow" style={{ fontSize: 12 }}>
                    Open current file <ExternalIcon />
                  </a>
                </div>
                <button className="btn btn-danger btn-sm" disabled={isUploadingResume} onClick={handleRemoveResume} type="button">
                  Remove
                </button>
              </div>
            )}
            <button
              type="button"
              className={`dropzone${isDraggingResume ? " is-dragging" : ""}`}
              onClick={() => resumeInputRef.current?.click()}
              onDragEnter={handleResumeDragOver}
              onDragLeave={handleResumeDragLeave}
              onDragOver={handleResumeDragOver}
              onDrop={handleResumeDrop}
              disabled={isUploadingResume}
            >
              <span className="stat-icon">{isUploadingResume ? <span className="spinner" style={{ width: 16, height: 16 }} /> : <UploadIcon />}</span>
              <span>
                <strong>{isUploadingResume ? "Uploading resume…" : resumeUrl ? "Replace resume" : "Upload resume"}</strong>
                <span>Drag a PDF here, or click to choose a file</span>
              </span>
            </button>
          </section>

          <div className="editor-footer">
            {error && (
              <div className="alert alert-error" role="alert">
                <AlertIcon />
                <span>{error}</span>
              </div>
            )}
            <Link className="btn btn-ghost" href={`/students/${profile.usn}`}>Cancel</Link>
            <button className="btn btn-primary" disabled={isSaving} type="submit">
              {isSaving ? "Saving…" : "Save changes"}
            </button>
          </div>
        </form>
      </div>

      {cropSrc && (
        <ImageCropModal src={cropSrc} onCancel={() => setCropSrc(null)} onConfirm={(blob) => void handleCroppedBlob(blob)} />
      )}
    </div>
  );
}


/* ── Image Crop Modal (canvas-based, no external deps) ─────────────────────── */
function ImageCropModal({
  src,
  onCancel,
  onConfirm,
}: {
  src: string;
  onCancel: () => void;
  onConfirm: (blob: Blob) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  // Crop state: offset (px) and scale relative to the 300px canvas
  const CANVAS_SIZE = 300;
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [scale, setScale] = useState(1);
  const dragging = useRef(false);
  const lastPos = useRef({ x: 0, y: 0 });

  // Load image and auto-fit (handles both data URL and remote HTTP URLs safely)
  useEffect(() => {
    let active = true;
    let objectUrl = "";

    async function initImage() {
      let finalSrc = src;
      if (src.startsWith("http://") || src.startsWith("https://")) {
        try {
          const res = await fetch(src);
          if (res.ok) {
            const blob = await res.blob();
            objectUrl = URL.createObjectURL(blob);
            finalSrc = objectUrl;
          }
        } catch {
          // Fall back to direct src if fetch fails
          finalSrc = src;
        }
      }

      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        if (!active) return;
        imgRef.current = img;
        const fit = Math.max(CANVAS_SIZE / img.naturalWidth, CANVAS_SIZE / img.naturalHeight);
        setScale(fit);
        setOffset({
          x: (CANVAS_SIZE - img.naturalWidth * fit) / 2,
          y: (CANVAS_SIZE - img.naturalHeight * fit) / 2,
        });
      };
      img.src = finalSrc;
    }

    void initImage();

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [src]);

  // Draw on every state change
  useEffect(() => {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    // Draw image
    ctx.drawImage(
      img,
      offset.x,
      offset.y,
      img.naturalWidth * scale,
      img.naturalHeight * scale,
    );

    // Dark overlay ONLY outside the circle (even-odd fill rule — leaves circle clear)
    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,0.62)";
    ctx.beginPath();
    ctx.rect(0, 0, CANVAS_SIZE, CANVAS_SIZE);           // outer rectangle
    ctx.arc(CANVAS_SIZE / 2, CANVAS_SIZE / 2, CANVAS_SIZE / 2 - 2, 0, Math.PI * 2, true); // CCW = hole
    ctx.fill("evenodd");
    ctx.restore();

    // Circle border
    ctx.save();
    ctx.strokeStyle = "rgba(255,255,255,0.85)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(CANVAS_SIZE / 2, CANVAS_SIZE / 2, CANVAS_SIZE / 2 - 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }, [offset, scale]);

  // Mouse drag
  function onMouseDown(e: React.MouseEvent) {
    dragging.current = true;
    lastPos.current = { x: e.clientX, y: e.clientY };
  }
  function onMouseMove(e: React.MouseEvent) {
    if (!dragging.current) return;
    const dx = e.clientX - lastPos.current.x;
    const dy = e.clientY - lastPos.current.y;
    lastPos.current = { x: e.clientX, y: e.clientY };
    setOffset((p) => ({ x: p.x + dx, y: p.y + dy }));
  }
  function onMouseUp() { dragging.current = false; }

  // Touch drag
  function onTouchStart(e: React.TouchEvent) {
    const t = e.touches[0];
    dragging.current = true;
    lastPos.current = { x: t.clientX, y: t.clientY };
  }
  function onTouchMove(e: React.TouchEvent) {
    if (!dragging.current) return;
    const t = e.touches[0];
    const dx = t.clientX - lastPos.current.x;
    const dy = t.clientY - lastPos.current.y;
    lastPos.current = { x: t.clientX, y: t.clientY };
    setOffset((p) => ({ x: p.x + dx, y: p.y + dy }));
  }
  function onTouchEnd() { dragging.current = false; }

  // Zoom via slider
  function onZoomChange(e: React.ChangeEvent<HTMLInputElement>) {
    const newScale = parseFloat(e.target.value);
    setScale(newScale);
  }

  // Export cropped circle as JPEG blob
  function handleConfirm() {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img) return;

    const out = document.createElement("canvas");
    out.width = CANVAS_SIZE;
    out.height = CANVAS_SIZE;
    const ctx = out.getContext("2d");
    if (!ctx) return;

    // Clip to circle
    ctx.beginPath();
    ctx.arc(CANVAS_SIZE / 2, CANVAS_SIZE / 2, CANVAS_SIZE / 2, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(img, offset.x, offset.y, img.naturalWidth * scale, img.naturalHeight * scale);

    out.toBlob(
      (blob) => { if (blob) onConfirm(blob); },
      "image/jpeg",
      0.92,
    );
  }

  const minScale = imgRef.current
    ? Math.max(CANVAS_SIZE / imgRef.current.naturalWidth, CANVAS_SIZE / imgRef.current.naturalHeight) * 0.8
    : 0.5;

  return (
    <Dialog open onClose={onCancel} labelledBy="crop-title">
      <div className="dialog-body">
        <div className="dialog-head">
          <h2 id="crop-title">Crop photo</h2>
          <p>Drag to reposition. Use the slider to zoom.</p>
        </div>
        <canvas
          ref={canvasRef}
          width={CANVAS_SIZE}
          height={CANVAS_SIZE}
          className="crop-canvas"
          onMouseDown={onMouseDown}
          onMouseMove={onMouseMove}
          onMouseUp={onMouseUp}
          onMouseLeave={onMouseUp}
          onTouchStart={onTouchStart}
          onTouchMove={onTouchMove}
          onTouchEnd={onTouchEnd}
        />
        <div className="crop-zoom">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <circle cx="11" cy="11" r="7" /><path d="M8 11h6" />
          </svg>
          <input
            aria-label="Zoom"
            type="range"
            min={minScale}
            max={minScale * 4}
            step={0.01}
            value={scale}
            onChange={onZoomChange}
          />
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <circle cx="11" cy="11" r="7" /><path d="M8 11h6M11 8v6" />
          </svg>
        </div>
        <div className="btn-row" style={{ marginTop: 22 }}>
          <button className="btn btn-secondary" onClick={onCancel} type="button">Cancel</button>
          <button className="btn btn-primary" onClick={handleConfirm} type="button">Crop and upload</button>
        </div>
      </div>
    </Dialog>
  );
}


/* ── OTP gate shown when /profile is opened directly ── */
function ProfileInlineOtp({ studentName, onVerified }: { studentName: string; onVerified: () => void }) {
  const flow = useOtpFlow(true, onVerified);
  return (
    <section className="card auth-gate" aria-labelledby="otp-gate-title">
      <div className="dialog-head">
        <div className="dialog-icon"><LockIcon /></div>
        <h1 id="otp-gate-title" style={{ fontSize: 20 }}>Verify it&apos;s you</h1>
        <p>
          Hi {studentName.split(" ")[0]}, enter the 6-digit code sent to{" "}
          <strong>{flow.maskedEmail || "your email"}</strong> to edit your profile.
        </p>
      </div>
      <OtpForm
        flow={flow}
        submitLabel="Verify and continue"
        footer={<Link className="btn btn-ghost btn-block" href="/">Cancel</Link>}
      />
    </section>
  );
}
