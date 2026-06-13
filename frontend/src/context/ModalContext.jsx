import { createContext, useCallback, useContext, useState } from "react";
import AlertModal from "../components/AlertModal";

const ModalContext = createContext(null);

export function ModalProvider({ children }) {
  const [modal, setModal] = useState(null);

  const close = useCallback(() => setModal(null), []);

  const showAlert = useCallback((opts) => {
    setModal({ type: "info", confirmLabel: "Got it", ...opts });
  }, []);

  return (
    <ModalContext.Provider value={{ showAlert, close }}>
      {children}
      <AlertModal
        open={!!modal}
        onClose={close}
        type={modal?.type}
        title={modal?.title}
        message={modal?.message}
        confirmLabel={modal?.confirmLabel}
        cancelLabel={modal?.cancelLabel}
        onConfirm={modal?.onConfirm}
      />
    </ModalContext.Provider>
  );
}

export function useModal() {
  const ctx = useContext(ModalContext);
  if (!ctx) throw new Error("useModal must be used within ModalProvider");
  return ctx;
}
