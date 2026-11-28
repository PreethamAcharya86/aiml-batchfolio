"use client";

import { useCallback, useEffect, useState } from "react";
import { ApiService } from "./api.js";
import type { Student } from "./types";

type Status = "loading" | "ready" | "error";

/** After this long, tell the visitor the free-tier backend is probably waking up. */
const SLOW_AFTER_MS = 4000;

export function useStudents() {
  const [students, setStudents] = useState<Student[]>([]);
  const [status, setStatus] = useState<Status>("loading");
  const [slow, setSlow] = useState(false);

  const load = useCallback(async (force: boolean) => {
    const cached = force ? null : (ApiService.getCachedStudents() as Student[] | null);
    if (cached?.length) {
      setStudents(cached);
      setStatus("ready");
      return;
    }
    setStatus("loading");
    setSlow(false);
    const timer = setTimeout(() => setSlow(true), SLOW_AFTER_MS);
    try {
      setStudents((await ApiService.getStudents(force)) as Student[]);
      setStatus("ready");
    } catch (error) {
      console.error("Failed to load students:", error);
      setStatus("error");
    } finally {
      clearTimeout(timer);
      setSlow(false);
    }
  }, []);

  useEffect(() => {
    void load(false);
  }, [load]);

  const retry = useCallback(() => void load(true), [load]);

  return { students, status, slow, retry };
}
