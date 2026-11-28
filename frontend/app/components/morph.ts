/**
 * Grows a dialog out of the button that opened it, and shrinks it back.
 * The dialog is moved over the button and clipped to the button's pill shape, then
 * released; clipping (rather than scaling) keeps its text from stretching.
 */
const OPEN_MS = 680;
const CLOSE_MS = 460;
const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

export function canMorph(origin: HTMLElement | null | undefined): origin is HTMLElement {
  return Boolean(
    origin?.isConnected &&
      origin.getBoundingClientRect().width > 0 &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
}

/** The dialog's state when it looks exactly like the button. */
function asButton(dialog: HTMLElement, origin: HTMLElement): Keyframe {
  const to = dialog.getBoundingClientRect();
  const from = origin.getBoundingClientRect();
  const x = from.left + from.width / 2 - (to.left + to.width / 2);
  const y = from.top + from.height / 2 - (to.top + to.height / 2);
  const insetX = Math.max(0, (to.width - from.width) / 2);
  const insetY = Math.max(0, (to.height - from.height) / 2);
  const radius = Math.min(parseFloat(getComputedStyle(origin).borderRadius) || 0, from.height / 2);
  return {
    transform: `translate(${x}px, ${y}px)`,
    clipPath: `inset(${insetY}px ${insetX}px ${insetY}px ${insetX}px round ${radius}px)`,
  };
}

function asDialog(dialog: HTMLElement): Keyframe {
  return {
    transform: "translate(0px, 0px)",
    clipPath: `inset(0px 0px 0px 0px round ${getComputedStyle(dialog).borderRadius})`,
  };
}

/** A copy of the button's face that covers the dialog while it is button-sized. */
function makeGhost(origin: HTMLElement) {
  const style = getComputedStyle(origin);
  const label = origin.textContent?.trim() ?? "";
  const ghost = document.createElement("div");
  ghost.className = "morph-ghost";
  ghost.setAttribute("aria-hidden", "true");
  ghost.textContent = label.length <= 24 ? label : "";
  ghost.style.color = style.color;
  ghost.style.font = style.font;
  return ghost;
}

function fadeBackdrop(dialog: HTMLElement, from: number, to: number, duration: number) {
  try {
    return dialog.animate([{ opacity: from }, { opacity: to }], {
      duration,
      easing: "ease-out",
      fill: "forwards",
      pseudoElement: "::backdrop",
    });
  } catch {
    return null; // Older browsers can't animate ::backdrop; the CSS fade still applies.
  }
}

export function morphDialog(dialog: HTMLElement, origin: HTMLElement, direction: "open" | "close") {
  const opening = direction === "open";
  const duration = opening ? OPEN_MS : CLOSE_MS;
  const frames = [asButton(dialog, origin), asDialog(dialog)];
  const ghost = makeGhost(origin);
  dialog.appendChild(ghost);
  origin.style.visibility = "hidden";

  const shape = dialog.animate(opening ? frames : [frames[1], frames[0]], {
    duration,
    easing: EASE,
    fill: opening ? "backwards" : "forwards",
  });
  const face = ghost.animate(
    opening
      ? [{ opacity: 1 }, { opacity: 1, offset: 0.12 }, { opacity: 0, offset: 0.55 }, { opacity: 0 }]
      : [{ opacity: 0 }, { opacity: 0, offset: 0.2 }, { opacity: 1, offset: 0.7 }, { opacity: 1 }],
    { duration, fill: "both" },
  );
  const backdrop = opening ? null : fadeBackdrop(dialog, 1, 0, duration);

  function restore() {
    ghost.remove();
    origin.style.visibility = "";
  }
  // Opening: bring the button back (behind the backdrop) once the dialog has left it.
  if (opening) shape.finished.then(restore, () => {});

  return {
    finished: shape.finished,
    cancel() {
      shape.cancel();
      face.cancel();
      backdrop?.cancel();
      restore();
    },
  };
}
