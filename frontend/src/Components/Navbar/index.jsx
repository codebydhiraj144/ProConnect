import React from 'react';
import { useRouter } from 'next/router';
import { useSelector, useDispatch } from 'react-redux';
import { reset } from '@/config/redux/reducer/AuthReducer';
import styles from "./styles.module.css";

export default function NavBarComponent() {
  const router = useRouter();
  const dispatch = useDispatch();
  const authState = useSelector((state) => state.auth);

  const handleLogout = () => {
    localStorage.removeItem("token");
    dispatch(reset());
    router.push("/login");
  };

  const handleLogoClick = () => {
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    if (token || authState?.profileFetched) {
      router.push("/dashboard");
    } else {
      router.push("/");
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.navbar}>
        <h1
          style={{ cursor: "pointer", margin: 0 }}
          onClick={handleLogoClick}
        >
          CareerLoop
        </h1>

        <div className={styles.navbarOptionContainer}>
          {/* Show user controls if logged in */}
          {authState?.profileFetched ? (
            <div style={{ display: "flex", gap: "1.2rem", alignItems: "center" }}>
              <button
                type="button"
                aria-label="Notifications"
                title="Notifications"
                onClick={() => router.push("/Notifications")}
                style={{
                  background: "transparent",
                  border: "none",
                  padding: "4px",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: router.pathname === "/Notifications" ? "#0a66c2" : "#1e293b",
                }}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                  <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                </svg>
              </button>

              <p
                style={{ fontWeight: "bold", cursor: "pointer", margin: 0 }}
                onClick={() => router.push("/profile")}
              >
                Profile
              </p>
              <p
                style={{ fontWeight: "bold", cursor: "pointer", margin: 0, color: "#d9534f" }}
                onClick={handleLogout}
              >
                Logout
              </p>
            </div>
          ) : (
            /* Show "Be a part" ONLY if NOT logged in */
            <div
              onClick={() => router.push("/login")}
              className={styles.buttonJoin}
            >
              <p style={{ margin: 0 }}>Be a part</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}