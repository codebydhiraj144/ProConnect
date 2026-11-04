import React from 'react';
import { useRouter } from 'next/router';
import { useSelector, useDispatch } from 'react-redux';
import { reset } from '@/config/redux/reducer/AuthReducer'; // adjust import path if needed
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