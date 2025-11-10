import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";

const DEFAULT_CODE = "24681357";
const STORAGE_KEY = "secret_code";
const ADMIN_KEY = "admin_password";
const DEFAULT_ADMIN = "1234";
const MASK_DELAY_MS = 800;

function getStoredCode() {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    if (!v) return DEFAULT_CODE;
    if (!/^[0-9]{8}$/.test(v)) return DEFAULT_CODE;
    return v;
  } catch {
    return DEFAULT_CODE;
  }
}

function setStoredCode(next) {
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {}
}

function getAdminPassword() {
  try {
    const v = localStorage.getItem(ADMIN_KEY);
    if (!v) {
      localStorage.setItem(ADMIN_KEY, DEFAULT_ADMIN);
      return DEFAULT_ADMIN;
    }
    return v;
  } catch {
    return DEFAULT_ADMIN;
  }
}

function setAdminPassword(next) {
  try {
    localStorage.setItem(ADMIN_KEY, next);
  } catch {}
}

export default function KeypadUnlockApp() {
  const [digits, setDigits] = useState([]);
  const [masked, setMasked] = useState([]);
  const [status, setStatus] = useState("idle");
  const [message, setMessage] = useState("Enter code");
  const [secret, setSecret] = useState(getStoredCode());
  const [isAdmin, setIsAdmin] = useState(false);
  const [showAuth, setShowAuth] = useState(false);
  const [showVideo, setShowVideo] = useState(false);
  const isLocked = status !== "success";
  const resetTimer = useRef(null);
  const maskTimers = useRef([]);

  useEffect(() => {
    const onHash = () => {
      if (window.location.hash === "#admin") setShowAuth(true);
    };
    onHash();
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const bgClass = useMemo(() => {
    if (status === "success") return "bg-green-600";
    if (status === "error") return "bg-red-700";
    return "bg-black";
  }, [status]);

  useEffect(() => {
    return () => {
      if (resetTimer.current) window.clearTimeout(resetTimer.current);
      maskTimers.current.forEach((t) => t && clearTimeout(t));
    };
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (typeof document === "undefined") return;
    try {
      if (!document.fullscreenElement) {
        document.documentElement?.requestFullscreen?.().catch?.(() => {});
      } else {
        document.exitFullscreen?.().catch?.(() => {});
      }
    } catch (err) {
      console.error("Fullscreen toggle failed", err);
    }
  }, []);

  const handleDigit = (d) => {
    if (!isLocked || status === "error" || digits.length >= 8) return;

    const nextDigits = [...digits, d];
    const idx = nextDigits.length - 1;

    setDigits(nextDigits);
    setMasked((prev) => {
      const m = prev.slice();
      m[idx] = false;
      return m;
    });

    if (maskTimers.current[idx]) clearTimeout(maskTimers.current[idx]);
    maskTimers.current[idx] = setTimeout(() => {
      setMasked((prev) => {
        const m = prev.slice();
        m[idx] = true;
        return m;
      });
    }, MASK_DELAY_MS);

    if (nextDigits.length === 8) checkCode(nextDigits.join(""));
  };

  const backspace = () => {
    if (!isLocked || status === "error" || digits.length === 0) return;
    const next = digits.slice(0, -1);
    const idx = digits.length - 1;
    if (maskTimers.current[idx]) {
      clearTimeout(maskTimers.current[idx]);
      maskTimers.current[idx] = null;
    }
    setDigits(next);
    setMasked((prev) => prev.slice(0, next.length));
  };

  const clearAll = () => {
    if (!isLocked || status === "error") return;
    maskTimers.current.forEach((t) => t && clearTimeout(t));
    maskTimers.current = [];
    setDigits([]);
    setMasked([]);
  };

  function checkCode(input) {
    const ok = input === secret;
    if (ok) {
      setStatus("success");
      setMessage("Unlocked");
      setShowVideo(true);
    } else {
      setStatus("error");
      setMessage("Incorrect combination");

      // Play audio when incorrect code is entered
      try {
        const audio = new Audio("/safe-locked.mp3");
        audio.play().catch(() => {});
      } catch (e) {
        console.error("Audio playback failed:", e);
      }

      resetTimer.current = window.setTimeout(() => {
        clearAll();
        setStatus("idle");
        setMessage("Enter code");
      }, 5000);
    }
  }

  const keypad = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "bksp", "0", "clear"];
  const backspaceHandlers = usePressActions({
    onShortPress: backspace,
    onLongPress: toggleFullscreen,
    delay: 1200,
  });

  return (
    <div className={`${bgClass} min-h-screen text-white flex items-center justify-center p-6`}>
      <div className="w-full max-w-sm sm:max-w-md md:max-w-lg">
        <header className="mb-6">
          <LogoBar onLongPress={() => setShowAuth(true)} />
          <h1 className="mt-4 text-center text-3xl font-semibold tracking-tight select-none">
            {message}
          </h1>
          {isAdmin && (
            <p className="mt-2 text-center text-white/70 text-sm">Admin mode</p>
          )}
        </header>

        {status === "success" && !isAdmin && (
          <div className="mb-6">
            <ResetBar
              onLongPress={() => {
                clearAll();
                setStatus("idle");
                setMessage("Enter code");
              }}
            />
          </div>
        )}

        {!isAdmin && (
          <>
            <div className="grid grid-cols-8 gap-2 mb-6">
              {Array.from({ length: 8 }).map((_, i) => {
                const filled = i < digits.length;
                const char = filled ? (masked[i] ? "*" : digits[i]) : "";
                return (
                  <div
                    key={i}
                    className="h-14 rounded-xl flex items-center justify-center text-2xl font-medium bg-white/10 backdrop-blur-sm border border-white/20"
                    aria-label={`Digit ${i + 1} ${filled ? "set" : "empty"}`}
                  >
                    <span className="select-none">{char}</span>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-3 gap-3">
              {keypad.map((k) => {
                const isAction = k === "bksp" || k === "clear";
                const isBackspace = k === "bksp";
                const label = k === "bksp" ? "Backspace" : k === "clear" ? "Clear" : k;
                const onClick = () => {
                  if (k === "bksp") backspace();
                  else if (k === "clear") clearAll();
                  else handleDigit(k);
                };
                const actionProps = isBackspace ? backspaceHandlers : { onClick };
                return (
                  <button
                    key={k}
                    {...actionProps}
                    disabled={!isLocked && !isAction}
                    className="h-16 rounded-2xl border border-white/20 bg-white/10 text-2xl font-semibold flex items-center justify-center active:scale-95 transition disabled:opacity-50 disabled:cursor-not-allowed"
                    aria-label={label}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </>
        )}

        {isAdmin && (
          <AdminPanel
            secret={secret}
            onSetSecret={(next) => {
              setSecret(next);
              setStoredCode(next);
            }}
            onExit={() => {
              setIsAdmin(false);
              window.location.hash = "";
            }}
          />
        )}
      </div>

      {showAuth && (
        <AuthModal
          onClose={() => setShowAuth(false)}
          onSuccess={() => {
            setIsAdmin(true);
            setShowAuth(false);
          }}
        />
      )}

      {showVideo && (
        <VideoPlayer
          src="/correct.webm"
          onEnded={() => setShowVideo(false)}
        />
      )}
    </div>
  );
}

function useLongPress(callback, ms = 1200) {
  const timer = useRef(null);
  const start = () => {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(callback, ms);
  };
  const clear = () => {
    if (timer.current) {
      window.clearTimeout(timer.current);
      timer.current = null;
    }
  };
  return {
    onMouseDown: start,
    onMouseUp: clear,
    onMouseLeave: clear,
    onTouchStart: start,
    onTouchEnd: clear,
    onTouchCancel: clear,
  };
}

function usePressActions({ onShortPress, onLongPress, delay = 1200 }) {
  const timer = useRef(null);
  const longPressTriggered = useRef(false);
  const suppressClick = useRef(false);

  useEffect(() => {
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, []);

  const clearTimer = () => {
    if (timer.current) {
      window.clearTimeout(timer.current);
      timer.current = null;
    }
  };

  const start = () => {
    if (timer.current) window.clearTimeout(timer.current);
    longPressTriggered.current = false;
    timer.current = window.setTimeout(() => {
      longPressTriggered.current = true;
      suppressClick.current = true;
      onLongPress?.();
    }, delay);
  };

  const end = () => {
    if (!timer.current) return;
    clearTimer();
    if (!longPressTriggered.current) {
      suppressClick.current = true;
      onShortPress?.();
    }
    longPressTriggered.current = false;
  };

  const cancel = () => {
    clearTimer();
    longPressTriggered.current = false;
  };

  return {
    onMouseDown: start,
    onTouchStart: start,
    onMouseUp: end,
    onTouchEnd: end,
    onMouseLeave: cancel,
    onTouchCancel: cancel,
    onClick: (event) => {
      if (suppressClick.current) {
        suppressClick.current = false;
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      onShortPress?.();
    },
  };
}

function LogoBar({ onLongPress }) {
  const handlers = useLongPress(onLongPress, 1200);
  return (
    <div
      className="w-full h-20 flex items-center justify-center select-none"
      {...handlers}
      aria-label="Logo"
      title="Press and hold to open admin"
    >
      <img src="/trend.png" alt="VaultUnlock Logo" className="h-16 object-contain" />
    </div>
  );
}

function ResetBar({ onLongPress }) {
  const handlers = useLongPress(onLongPress, 1200);
  return (
    <button
      className="w-full h-12 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center text-lg font-semibold tracking-wide"
      {...handlers}
      aria-label="Reset"
      title="Press and hold to reset"
    >
      HOLD TO RESET
    </button>
  );
}

function AuthModal({ onClose, onSuccess }) {
  const [pwd, setPwd] = useState("");
  const [msg, setMsg] = useState("Enter admin password");
  const inputRef = useRef(null);

  useEffect(() => {
    inputRef.current?.focus();
    const onEsc = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, [onClose]);

  const tryOpen = () => {
    const real = getAdminPassword();
    if (pwd === real) {
      setMsg("Access granted");
      onSuccess();
    } else {
      setMsg("Wrong password");
      setPwd("");
      inputRef.current?.focus();
    }
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-black border border-white/20 rounded-2xl p-5 text-white">
        <h2 className="text-xl font-semibold mb-2">Admin auth</h2>
        <p className="text-sm text-white/70 mb-4">{msg}</p>
        <label className="block mb-3">
          <span className="text-sm text-white/80">Password</span>
          <input
            ref={inputRef}
            className="mt-1 w-full h-12 bg-black/40 border border-white/20 rounded-xl px-3 text-lg outline-none"
            type="password"
            value={pwd}
            onChange={(e) => setPwd(e.target.value)}
            placeholder="Enter password"
            onKeyDown={(e) => {
              if (e.key === "Enter") tryOpen();
            }}
          />
        </label>
        <div className="flex gap-3">
          <button
            onClick={tryOpen}
            className="flex-1 h-12 rounded-xl border border-white/20 bg-white/10 text-lg font-semibold"
          >
            Open
          </button>
          <button
            onClick={onClose}
            className="flex-1 h-12 rounded-xl border border-white/20 bg-white/10 text-lg font-semibold"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

function AdminPanel({ secret, onSetSecret, onExit }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirmNext, setConfirmNext] = useState("");
  const [msg, setMsg] = useState("Enter current code and new code");

  const save = () => {
    if (![current, next, confirmNext].every((c) => /^[0-9]{8}$/.test(c))) {
      setMsg("All fields must be eight digits");
      return;
    }
    if (current !== secret) {
      setMsg("Current code does not match");
      return;
    }
    if (next !== confirmNext) {
      setMsg("New codes do not match");
      return;
    }
    onSetSecret(next);
    setMsg("Saved new code");
  };

  return (
    <div className="bg-white/10 rounded-2xl p-4 border border-white/20">
      <h2 className="text-xl mb-3 font-semibold">Admin settings</h2>
      <p className="mb-4 text-sm text-white/70">{msg}</p>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <Field label="Current code" value={current} onChange={setCurrent} />
        <Field label="New code" value={next} onChange={setNext} />
        <Field label="Confirm new code" value={confirmNext} onChange={setConfirmNext} />
        <div className="flex gap-3 pt-2">
          <button
            type="submit"
            className="flex-1 h-12 rounded-xl border border-white/20 bg-white/10 text-lg font-semibold"
          >
            Save
          </button>
          <button
            onClick={onExit}
            className="flex-1 h-12 rounded-xl border border-white/20 bg-white/10 text-lg font-semibold"
          >
            Exit
          </button>
        </div>
      </form>
    </div>
  );
}

function Field({ label, value, onChange }) {
  return (
    <label className="block">
      <span className="text-sm text-white/80">{label}</span>
      <input
        className="mt-1 w-full h-12 bg-black/40 border border-white/20 rounded-xl px-3 tracking-widest text-lg outline-none"
        inputMode="numeric"
        maxLength={8}
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 8))}
        placeholder="Eight digits"
      />
    </label>
  );
}

function VideoPlayer({ src, onEnded }) {
  const videoRef = useRef(null);

  useEffect(() => {
    const playVideo = async () => {
      try {
        if (videoRef.current) {
          await videoRef.current.play();
        }
      } catch (err) {
        console.error("Video playback failed:", err);
      }
    };
    playVideo();
  }, []);

  return (
    <div className="fixed inset-0 bg-black z-50 flex items-center justify-center">
      <video
        ref={videoRef}
        src={src}
        className="w-full h-full object-contain"
        onEnded={onEnded}
        playsInline
      />
    </div>
  );
}
