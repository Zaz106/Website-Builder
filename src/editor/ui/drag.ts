/** Shows the closed-hand cursor everywhere (see `html[data-grabbing]` in editor.css). */
export function setGrabbing(on: boolean) {
  if (on) document.documentElement.dataset.grabbing = "";
  else delete document.documentElement.dataset.grabbing;
}

/** The click that follows a drop would otherwise select whatever is under the pointer. */
export function swallowNextClick() {
  const stop = (e: MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
  };
  window.addEventListener("click", stop, { capture: true, once: true });
  setTimeout(() => window.removeEventListener("click", stop, { capture: true }), 0);
}
