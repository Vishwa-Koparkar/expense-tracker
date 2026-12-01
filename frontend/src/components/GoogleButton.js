import React, { useEffect, useRef, useState } from "react";

const CLIENT_ID = process.env.REACT_APP_GOOGLE_CLIENT_ID;
const SCRIPT_SRC = "https://accounts.google.com/gsi/client";

export const googleEnabled = Boolean(CLIENT_ID);

// Loads Google's sign-in script once, only when the button is needed
let scriptPromise;
function loadGoogle() {
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = SCRIPT_SRC;
      script.async = true;
      script.onload = () => resolve(window.google);
      script.onerror = () => {
        script.remove();
        scriptPromise = undefined; // allow another try later
        reject(new Error("Could not load Google sign-in"));
      };
      document.head.appendChild(script);
    });
  }
  return scriptPromise;
}

export default function GoogleButton({ onCredential }) {
  const containerRef = useRef(null);
  const callbackRef = useRef(onCredential);
  callbackRef.current = onCredential;
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    loadGoogle()
      .then((google) => {
        const container = containerRef.current;
        if (cancelled || !container) return;
        google.accounts.id.initialize({
          client_id: CLIENT_ID,
          callback: (response) => callbackRef.current(response.credential),
        });
        // Google draws the button; its width must be between 200 and 400 pixels
        google.accounts.id.renderButton(container, {
          theme: "outline",
          size: "large",
          text: "continue_with",
          width: Math.max(200, Math.min(container.offsetWidth, 400)),
        });
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, []);

  if (failed) {
    return (
      <p className="text-xs text-ink-light font-sans text-center">
        Google sign-in couldn't load. Check your connection or ad blocker, then refresh.
      </p>
    );
  }
  return <div ref={containerRef} className="flex justify-center min-h-[40px]" />;
}
