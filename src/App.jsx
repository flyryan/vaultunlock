import React, { useEffect, useMemo, useRef, useState } from "react";

// Keypad unlock with admin gate protected by a password
// Hold on the logo to open an auth prompt for admin. You can also open with #admin, which still requires the password
// The unlock code and admin password are stored in localStorage

const DEFAULT_CODE = "24681357"; // eight digits
const STORAGE_KEY = "secret_code";
const ADMIN_KEY = "admin_password";
const DEFAULT_ADMIN = "1234"; // change this after first run

function getStoredCode(): string {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    if (!v) return DEFAULT_CODE;
    if (!isEightDigits(v)) return DEFAULT_CODE;
    return v;
  } catch {
    return DEFAULT_CODE;
  }
}

function setStoredCode(next: string) {
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {}
}

function getAdminPassword(): string {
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

function setAdminPassword(next: string) {
  try {
    localStorage.setItem(ADMIN_KEY, next);
  } catch {}
}

function isDigit(ch: string) {
  return ch >= "0" && ch <= "9";
}

function onlyDigits(s: string) {
  let out = "";
  for (const ch of s) if (isDigit(ch)) out += ch;
  return out;
}

function isEightDigits(s: string) {
  if (s.length !== 8) return false;
  for (const ch of s) if (!isDigit(ch)) return false;
  return true;
}

export default function KeypadUnlockApp() {
  const [digits, setDigits] = useState<string[]>([]);
  const [status, setStatus] = useState<"idle" | "success" | "error">("idle");
  const [message, setMessage] = useState("Enter code");
  const [secret, setSecret] = useState<string>(getStoredCode());
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [showAuth, setShowAuth] = useState<boolean>(false);
  const isLocked = status !== "success";
  const resetTimer = useRef<number | null>(null);

  // if hash includes admin, still require password
  useEffect(() => {
    const onHash = () => {
      if (window.location.hash === "#admin") setShowAuth(true);
    };
    onHash();
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  // Background color based on status
  const bgClass = useMemo(() => {
    if (status === "success") return "bg-green-600";
    if (status === "error") return "bg-red-700";
    return "bg-black";
  }, [status]);

  useEffect(() => {
    return () => {
      if (resetTimer.current) window.clearTimeout(resetTimer.current);
    };
  }, []);

  const handleDigit = (d: string) => {
    if (!isLocked) return;
    if (status === "error") return;
    if (digits.length >= 8) return;

    const next = [...digits, d];
    setDigits(next);

    if (next.length === 8) {
      checkCode(next.join(""));
    }
  };

  const backspace = () => {
    if (!isLocked) return;
    if (status === "error") return;
    if (digits.length === 0) return;
    setDigits((prev) => prev.slice(0, -1));
  };

  const clearAll = () => {
    if (!isLocked) return;
    if (status === "error") return;
    setDigits([]);
  };

  async function checkCode(input: string) {
    const ok = input === secret;
    if (ok) {
      setStatus("success");
      setMessage("Unlocked");
    } else {
      setStatus("error");
      setMessage("Incorrect combination");
      resetTimer.current = window.setTimeout(() => {
        setDigits([]);
        setStatus("idle");
        setMessage("Enter code");
      }, 5000);
    }
  }

  const keypad = [
    "1", "2", "3",
    "4", "5", "6",
    "7", "8", "9",
    "bksp", "0", "clear",
  ];

  return (
    <div className={`${bgClass} min-h-screen text-white flex items-center justify-center p-6`}>
      <div className="w-full max-w-sm sm:max-w-md md:max-w-lg">
        <header className="mb-6">
          <LogoBar onLongPress={() => setShowAuth(true)} />
          <h1 className="mt-4 text-center text-3xl font-semibold tracking-tight select-none">{message}</h1>
          {isAdmin && (
            <p className="mt-2 text-center text-white/70 text-sm">Admin mode</p>
          )}
        </header>

        {status === "success" && !isAdmin && (
          <div className="mb-6">
            <ResetBar
              onLongPress={() => {
                setDigits([]);
                setStatus("idle");
                setMessage("Enter code");
              }}
            />
          </div>
        )}

        {!isAdmin && (
          <>
            {/* Display boxes */}
            <div className="grid grid-cols-8 gap-2 mb-6">
              {Array.from({ length: 8 }).map((_, i) => {
                const filled = i < digits.length;
                const char = filled ? digits[i] : "";
                return (
                  <div
                    key={i}
                    className={`h-14 rounded-xl flex items-center justify-center text-2xl font-medium bg-white/10 backdrop-blur-sm border border-white/20`}
                    aria-label={`Digit ${i + 1} ${filled ? char : "empty"}`}
                  >
                    <span className="select-none">{char}</span>
                  </div>
                );
              })}
            </div>

            {/* Keypad */}
            <div className="grid grid-cols-3 gap-3">
              {keypad.map((k) => {
                const isAction = k === "bksp" || k === "clear";
                const label = k === "bksp" ? "Backspace" : k === "clear" ? "Clear" : k;
                const onClick = () => {
                  if (k === "bksp") backspace();
                  else if (k === "clear") clearAll();
                  else handleDigit(k);
                };
                return (
                  <button
                    key={k}
                    onClick={onClick}
                    disabled={!isLocked && !isAction}
                    className={`h-16 rounded-2xl border border-white/20 bg-white/10 text-2xl font-semibold flex items-center justify-center active:scale-95 transition disabled:opacity-50 disabled:cursor-not-allowed`}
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
    </div>
  );
}

function useLongPress(callback: () => void, ms = 1200) {
  const timer = useRef<number | null>(null);
  const start = () => {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      callback();
    }, ms);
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
  } as const;
}

function LogoBar({ onLongPress }: { onLongPress: () => void }) {
  const handlers = useLongPress(onLongPress, 1200);
  return (
    <div
      className="w-full h-16 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center select-none"
      {...handlers}
      aria-label="Logo"
      title="Press and hold to open admin"
    >
      <span className="font-bold tracking-widest">LOGO</span>
    </div>
  );
}

function ResetBar({ onLongPress }: { onLongPress: () => void }) {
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

function AuthModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const [pwd, setPwd] = useState("");
  const [msg, setMsg] = useState<string>("Enter admin password");
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    inputRef.current?.focus();
    const onEsc = (e: KeyboardEvent) => {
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
          <button onClick={tryOpen} className="flex-1 h-12 rounded-xl border border-white/20 bg-white/10 text-lg font-semibold">Open</button>
          <button onClick={onClose} className="flex-1 h-12 rounded-xl border border-white/20 bg-white/10 text-lg font-semibold">Cancel</button>
        </div>
      </div>
    </div>
  );
}

function AdminPanel({ secret, onSetSecret, onExit }: { secret: string; onSetSecret: (s: string) => void; onExit: () => void }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirmNext, setConfirmNext] = useState("");
  const [msg, setMsg] = useState<string>("Enter current code and new code");

  const save = () => {
    if (!isEightDigits(current) || !isEightDigits(next) || !isEightDigits(confirmNext)) {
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
          <button type="submit" className="flex-1 h-12 rounded-xl border border-white/20 bg-white/10 text-lg font-semibold">Save</button>
          <button onClick={onExit} className="flex-1 h-12 rounded-xl border border-white/20 bg-white/10 text-lg font-semibold">Exit</button>
        </div>
      </form>

      <AdminPasswordPanel />
    </div>
  );
}

function AdminPasswordPanel() {
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [note, setNote] = useState("Change admin password");

  const savePwd = () => {
    const real = getAdminPassword();
    if (cur !== real) {
      setNote("Current password is wrong");
      return;
    }
    if (next.length < 4) {
      setNote("Use at least four characters");
      return;
    }
    if (next !== confirm) {
      setNote("New passwords do not match");
      return;
    }
    setAdminPassword(next);
    setCur("");
    setNext("");
    setConfirm("");
    setNote("Saved new admin password");
  };

  return (
    <div className="mt-6 border-t border-white/20 pt-4">
      <h3 className="text-lg font-semibold mb-2">Admin password</h3>
      <p className="text-sm text-white/70 mb-3">{note}</p>
      <div className="grid gap-3">
        <TextField label="Current password" value={cur} onChange={setCur} password />
        <TextField label="New password" value={next} onChange={setNext} password />
        <TextField label="Confirm new password" value={confirm} onChange={setConfirm} password />
        <div className="flex gap-3">
          <button onClick={savePwd} className="flex-1 h-12 rounded-xl border border-white/20 bg-white/10 text-lg font-semibold">Save password</button>
        </div>
      </div>
    </div>
  );
}

function Field({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="block">
      <span className="text-sm text-white/80">{label}</span>
      <input
        className="mt-1 w-full h-12 bg-black/40 border border-white/20 rounded-xl px-3 tracking-widest text-lg outline-none"
        inputMode="numeric"
        maxLength={8}
        value={value}
        onChange={(e) => {
          const only = onlyDigits(e.target.value).slice(0, 8);
          onChange(only);
        }}
        placeholder="Eight digits"
      />
    </label>
  );
}

function TextField({ label, value, onChange, password }: { label: string; value: string; onChange: (v: string) => void; password?: boolean }) {
  return (
    <label className="block">
      <span className="text-sm text-white/80">{label}</span>
      <input
        className="mt-1 w-full h-12 bg-black/40 border border-white/20 rounded-xl px-3 text-lg outline-none"
        type={password ? "password" : "text"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}
