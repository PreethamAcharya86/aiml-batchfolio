"use client";

import { useEffect, useRef } from "react";
import { XIcon } from "./icons";
import { canMorph, morphDialog } from "./morph";

type DialogProps = {
  open: boolean;
  onClose: () => void;
  labelledBy: string;
  className?: string;
  children: React.ReactNode;
  /** Hide the built-in close button when the content renders its own. */
  hideClose?: boolean;
  /** The button this dialog should grow out of, and shrink back into. */
  getOrigin?: () => HTMLElement | null;
};

/**
 * Thin wrapper over the native <dialog>: focus trapping, Escape and the
 * top layer come from the browser. Clicking the backdrop closes it.
 */
export default function Dialog({ open, onClose, labelledBy, className = "", children, hideClose, getOrigin }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const morph = useRef<ReturnType<typeof morphDialog> | null>(null);
  const closing = useRef(false);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || !open) return;
    closing.current = false;
    dialog.showModal();
    const origin = getOrigin?.();
    if (canMorph(origin)) morph.current = morphDialog(dialog, origin, "open");
    const root = document.documentElement;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = "";
      if (dialog.open) dialog.close();
      morph.current?.cancel();
      morph.current = null;
    };
    // getOrigin is read once, at the moment of opening.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  /** Shrinks back into the button first, when there is one to return to. */
  function requestClose() {
    const dialog = ref.current;
    if (closing.current) return;
    const origin = getOrigin?.();
    if (!dialog || !canMorph(origin)) {
      onClose();
      return;
    }
    closing.current = true;
    morph.current?.cancel();
    morph.current = morphDialog(dialog, origin, "close");
    morph.current.finished.then(onClose, () => {});
  }

  return (
    <dialog
      ref={ref}
      className={`dialog ${getOrigin ? "dialog-morph" : ""} ${className}`}
      aria-labelledby={labelledBy}
      onCancel={(event) => {
        event.preventDefault();
        requestClose();
      }}
      onClose={(event) => {
        // The close event is async: ignore it if the dialog was reopened (e.g. effect re-run) meanwhile.
        if (open && !event.currentTarget.open) onClose();
      }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) requestClose();
      }}
    >
      {open && (
        <>
          {!hideClose && (
            <button type="button" className="icon-btn dialog-close" onClick={requestClose} aria-label="Close">
              <XIcon />
            </button>
          )}
          {children}
        </>
      )}
    </dialog>
  );
}
