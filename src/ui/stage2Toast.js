import { byId } from "../core/utils.js";

export function createStage2Toast({ onRetry }) {
  const toast = byId("stage2-toast");
  const retryBtn = byId("stage2-retry");
  const dismissBtn = byId("stage2-dismiss");
  const msgEl = byId("stage2-toast-msg");

  if (!toast || !retryBtn || !dismissBtn) {
    return {
      show() {},
      hide() {},
      setRetrying() {},
    };
  }

  let retrying = false;

  const setRetrying = (busy) => {
    retrying = Boolean(busy);
    retryBtn.disabled = retrying;
    retryBtn.textContent = retrying ? "Nouvel essai…" : "Réessayer";
  };

  const hide = () => {
    toast.hidden = true;
    setRetrying(false);
  };

  const show = (message = "Détails lointains indisponibles.") => {
    if (msgEl) msgEl.textContent = message;
    setRetrying(false);
    toast.hidden = false;
  };

  retryBtn.addEventListener("click", () => {
    if (retrying) return;
    setRetrying(true);
    onRetry?.();
  });

  dismissBtn.addEventListener("click", hide);

  return { show, hide, setRetrying };
}
