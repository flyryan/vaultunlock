import React, { useEffect, useRef, useState } from "react";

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

export default function App() {
  const [code, setCode] = useState(getStoredCode());
  const [adminPw, setAdminPw] = useState(getAdminPassword());
  const [input, setInput] = useState("");
  const [masked, setMasked] = useState("");
  const [showAdmin, setShowAdmin] = useState(false);
  const maskTimer = useRef(null);

  useEffect(() => {
    return () => {
      if (maskTimer.current) clearTimeout(maskTimer.current);
    };
  }, []);

  function pushDigit(d) {
    const next = (input + d).slice(0, 8);
    setInput(next);
    setMasked(prev => {
      const raw = prev.replace(/./g, "•") + d;
      const capped = raw.slice(0, next.length);
      if (maskTimer.current) clearTimeout(maskTimer.current);
      maskTimer.current = setTimeout(() => {
        setMasked("•".repeat(next.length));
      }, MASK_DELAY_MS);
      return capped;
    });
  }

  function clearInput() {
    setInput("");
    setMasked("");
  }

  function checkCode() {
    if (input === code) {
      alert("Unlocked");
      clearInput();
    } else {
      alert("Incorrect");
      clearInput();
    }
  }

  function toggleAdmin() {
    setShowAdmin(s => !s);
  }

  function saveNewCode(e) {
    e.preventDefault();
    const next = e.target.elements.newcode.value.trim();
    if (!/^[0-9]{8}$/.test(next)) {
      alert("Code must be eight digits");
      return;
    }
    setCode(next);
    setStoredCode(next);
    alert("Code updated");
  }

  function saveNewAdmin(e) {
    e.preventDefault();
    const a = e.target.elements.apw.value.trim();
    if (a.length < 3) {
      alert("Admin password too short");
      return;
    }
    setAdminPw(a);
    setAdminPassword(a);
    alert("Admin password updated");
  }

  async function exitFullscreen() {
    try {
      if (document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
        return;
      }
      const anyDoc = document;
      if (anyDoc.webkitFullscreenElement && anyDoc.webkitExitFullscreen) {
        await anyDoc.webkitExitFullscreen();
        return;
      }
      if (anyDoc.msFullscreenElement && anyDoc.msExitFullscreen) {
        await anyDoc.msExitFullscreen();
        return;
      }
      alert("Could not exit fullscreen from script. If Chromium started in kiosk mode this is expected.");
    } catch (err) {
      alert("Exit fullscreen failed: " + String(err));
    }
  }

  return (
    <div style={{ maxWidth: 420, margin: "2rem auto", fontFamily: "system-ui, sans-serif" }}>
      <h1>Vault Unlock v4</h1>

      <div style={{
        marginBottom: "0.5rem",
        fontSize: "1.5rem",
        letterSpacing: "0.2rem",
        border: "1px solid #ccc",
        padding: "0.5rem",
        textAlign: "center"
      }}>
        {masked || "________"}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "0.5rem" }}>
        {[1,2,3,4,5,6,7,8,9].map(n => (
          <button key={n} onClick={() => pushDigit(String(n))} style={{ padding: "1rem", fontSize: "1.25rem" }}>{n}</button>
        ))}
        <button onClick={clearInput} style={{ padding: "1rem" }}>Clear</button>
        <button onClick={() => pushDigit("0")} style={{ padding: "1rem", fontSize: "1.25rem" }}>0</button>
        <button onClick={checkCode} style={{ padding: "1rem" }}>Enter</button>
      </div>

      <div style={{ marginTop: "1rem" }}>
        <button onClick={toggleAdmin}>{showAdmin ? "Close Admin" : "Open Admin"}</button>
      </div>

      {showAdmin && (
        <div style={{
          marginTop: "1rem",
          border: "1px solid #ddd",
          padding: "1rem",
          borderRadius: 8
        }}>
          <h2>Admin Panel v4</h2>

          <form onSubmit={saveNewCode} style={{ marginBottom: "1rem" }}>
            <label>
              New unlock code
              <input
                name="newcode"
                defaultValue={code}
                maxLength={8}
                pattern="[0-9]{8}"
                style={{ marginLeft: "0.5rem" }}
              />
            </label>
            <button type="submit" style={{ marginLeft: "0.5rem" }}>Save</button>
          </form>

          <form onSubmit={saveNewAdmin} style={{ marginBottom: "1rem" }}>
            <label>
              New admin password
              <input
                name="apw"
                type="password"
                defaultValue={adminPw}
                style={{ marginLeft: "0.5rem" }}
              />
            </label>
            <button type="submit" style={{ marginLeft: "0.5rem" }}>Save</button>
          </form>

          <div style={{ marginTop: "1rem" }}>
            <button
              id="exit-fullscreen-btn"
              onClick={exitFullscreen}
              style={{ padding: "0.75rem 1rem", fontSize: "1rem" }}
            >
              Exit Fullscreen v4
            </button>
          </div>

          <p style={{ fontSize: "0.9rem", color: "#555", marginTop: "0.5rem" }}>
            This works when the page entered fullscreen itself.
            If Chromium was started in kiosk mode it will be ignored.
          </p>
        </div>
      )}
    </div>
  );
}
