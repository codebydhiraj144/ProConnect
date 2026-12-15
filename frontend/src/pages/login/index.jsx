import UserLayout from '@/layout/UserLayout'
import React, { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import { useDispatch, useSelector } from 'react-redux'
import { loginUser, registerUser } from '@/config/redux/action/authAction'
import { emptyMessage } from '@/config/redux/reducer/AuthReducer'
import styles from './style.module.css'

function LoginComponent() {
  const authState = useSelector((state) => state.auth)
  const router = useRouter()

  const [isLoginMethod, setIsLoginMethod] = useState(false)
  const [errorMessage, setErrorMessage] = useState("")

  const dispatch = useDispatch()

  const [role, setRole] = useState("student") // "student" | "recruiter"
  const [companyName, setCompanyName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [username, setUsername] = useState("")
  const [name, setName] = useState("")

  const getUserRole = () => {
    const reduxRole =
      authState?.user?.role ||
      authState?.user?.userId?.role ||
      authState?.role

    if (reduxRole) return reduxRole

    try {
      const savedUser = JSON.parse(localStorage.getItem("user") || "null")
      if (savedUser?.role) return savedUser.role
    } catch (_) {}

    return localStorage.getItem("role") || "student"
  }

  // Auto-redirect if logged in or token exists in localStorage
  useEffect(() => {
    const token = localStorage.getItem("token")
    if (authState?.loggedIn || token) {
      const activeRole = getUserRole()
      if (activeRole === "recruiter") {
        router.push("/recruiter/dashboard")
      } else {
        router.push("/dashboard")
      }
    }
  }, [authState?.loggedIn, authState?.user, router])

  // Clear messages when switching between Sign In and Sign Up
  useEffect(() => {
    dispatch(emptyMessage())
    setErrorMessage("")
  }, [isLoginMethod, dispatch])

  const handleRegister = () => {
    if (!name || !username || !email || !password) {
      setErrorMessage("All fields are required")
      return
    }
    if (role === "recruiter" && !companyName.trim()) {
      setErrorMessage("Company name is required for recruiters")
      return
    }
    setErrorMessage("")
    dispatch(
      registerUser({
        name,
        username,
        email,
        password,
        role,
        companyName: role === "recruiter" ? companyName.trim() : "",
      })
    )
  }

  const handleLogin = () => {
    if (!email || !password) {
      setErrorMessage("All fields are required")
      return
    }
    setErrorMessage("")
    dispatch(loginUser({ email, password }))
  }

  return (
    <UserLayout>
      <div className={styles.container}>
        <div className={styles.cardContainer}>
          <div className={styles.cardContainer__left}>
            <p className={styles.cardleft__heading}>{isLoginMethod ? "Sign In" : "Sign Up"}</p>

            {/* Error / Feedback display area */}
            <p style={{ color: errorMessage || authState?.isError ? "red" : "green", minHeight: "20px" }}>
              {errorMessage ? errorMessage : (typeof authState?.message === 'string' ? authState?.message : authState?.message?.message)}
            </p>

            <div className={styles.inputContainers}>
              {!isLoginMethod && (
                <>
                  {/* Role Switcher: Student vs Recruiter */}
                  <div style={{ display: "flex", gap: "10px", marginBottom: "4px" }}>
                    <button
                      type="button"
                      onClick={() => setRole("student")}
                      style={{
                        flex: 1,
                        padding: "8px 12px",
                        borderRadius: "8px",
                        border: role === "student" ? "2px solid #0a66c2" : "1px solid #ccc",
                        background: role === "student" ? "#eef6ff" : "#fff",
                        color: role === "student" ? "#0a66c2" : "#333",
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      Student / Fresher
                    </button>
                    <button
                      type="button"
                      onClick={() => setRole("recruiter")}
                      style={{
                        flex: 1,
                        padding: "8px 12px",
                        borderRadius: "8px",
                        border: role === "recruiter" ? "2px solid #0a66c2" : "1px solid #ccc",
                        background: role === "recruiter" ? "#eef6ff" : "#fff",
                        color: role === "recruiter" ? "#0a66c2" : "#333",
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      Recruiter
                    </button>
                  </div>

                  <div className={styles.inputRow}>
                    <input 
                      value={username} 
                      onChange={(e) => {
                        setUsername(e.target.value)
                        if (errorMessage) setErrorMessage("")
                      }} 
                      className={styles.inputField} 
                      type="text" 
                      placeholder="Username" 
                    />
                    <input 
                      value={name} 
                      onChange={(e) => {
                        setName(e.target.value)
                        if (errorMessage) setErrorMessage("")
                      }} 
                      className={styles.inputField} 
                      type="text" 
                      placeholder="Name" 
                    />
                  </div>

                  {role === "recruiter" && (
                    <input
                      value={companyName}
                      onChange={(e) => {
                        setCompanyName(e.target.value)
                        if (errorMessage) setErrorMessage("")
                      }}
                      className={styles.inputField}
                      type="text"
                      placeholder="Company Name"
                    />
                  )}
                </>
              )}

              <input 
                value={email} 
                onChange={(e) => {
                  setEmail(e.target.value)
                  if (errorMessage) setErrorMessage("")
                }} 
                className={styles.inputField} 
                type="text" 
                placeholder="Email" 
              />
              <input 
                value={password} 
                onChange={(e) => {
                  setPassword(e.target.value)
                  if (errorMessage) setErrorMessage("")
                }} 
                className={styles.inputField} 
                type="password" 
                placeholder="Password" 
              />

              <div 
                onClick={() => {
                  if (isLoginMethod) {
                    handleLogin()
                  } else {
                    handleRegister()
                  }
                }} 
                className={styles.buttonWithOutline}
              >
                <p>{isLoginMethod ? "Sign In" : "Sign Up"}</p>
              </div>
            </div>
          </div>

          <div className={styles.cardContainer__right}>
            <div>
              {isLoginMethod ? (
                <p>Don't have an account?</p>
              ) : (
                <p>Already Have an Account?</p>
              )}

              <div 
                onClick={() => setIsLoginMethod(!isLoginMethod)} 
                style={{ color: "black", cursor: "pointer" }} 
                className={styles.buttonWithOutline}
              >
                <p>{isLoginMethod ? "Sign Up" : "Sign In"}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </UserLayout>
  )
}

export default LoginComponent