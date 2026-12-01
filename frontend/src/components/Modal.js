import React, { useLayoutEffect, useRef } from "react";

// Built on the native <dialog>, which keeps keyboard focus inside the window
// and returns it afterwards
export default function Modal({ label, onClose, children }) {
  const ref = useRef(null);

  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog.showModal();

    // Stop the page behind from scrolling
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
      dialog.close();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={label}
      onCancel={(e) => {
        e.preventDefault(); // Escape: let React remove the dialog
        onClose();
      }}
      className="w-[calc(100%-2rem)] max-w-lg max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl bg-transparent p-0 backdrop:bg-ink-dark/30"
    >
      {children}
    </dialog>
  );
}
