import { createContext, useContext, useState, useCallback, useMemo, useRef } from "react";

const ToastContext = createContext();

// eslint-disable-next-line react-refresh/only-export-components
export const useToast = () => useContext(ToastContext);

const ICON_MAP = {
  success: "bi-check-circle-fill",
  error: "bi-exclamation-triangle-fill",
  info: "bi-info-circle-fill",
  warning: "bi-lightning-fill",
};

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);
  const idCounter = useRef(0);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message, options = {}) => {
      const { type = "success", title = "", duration = 2800 } =
        typeof options === "string" ? { type: options } : options;
      const id = ++idCounter.current;

      setToasts((prev) => [...prev.slice(-3), { id, message, title, type }]);

      if (duration > 0) {
        setTimeout(() => dismiss(id), duration);
      }
      return id;
    },
    [dismiss]
  );

  const value = useMemo(() => ({ showToast, dismiss }), [showToast, dismiss]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="ch-toast-container" role="status" aria-live="polite">
        {toasts.map((toast) => (
          <div key={toast.id} className={`ch-toast ch-toast--${toast.type}`}>
            <i className={`bi ${ICON_MAP[toast.type] || ICON_MAP.info} ch-toast__icon`}></i>
            <div className="ch-toast__body">
              {toast.title && <div className="ch-toast__title">{toast.title}</div>}
              <div className="ch-toast__msg">{toast.message}</div>
            </div>
            <button
              className="ch-toast__close"
              onClick={() => dismiss(toast.id)}
              aria-label="Dismiss notification"
            >
              <i className="bi bi-x"></i>
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};
