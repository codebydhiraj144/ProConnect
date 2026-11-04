import React, { useEffect } from 'react'
import styles from "./index.module.css"
import { useRouter } from 'next/router'
import { useDispatch, useSelector } from 'react-redux'
import { getAllUsers, getAboutUser } from '@/config/redux/action/authAction'
import { BASE_URL } from '@/config'

export default function DashboardLayout({ children }) {
  const router = useRouter()
  const dispatch = useDispatch()
  const authState = useSelector((state) => state.auth)

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) {
      router.push('/login')
    } else {
      dispatch(getAllUsers())
      if (!authState.user) {
        dispatch(getAboutUser({ token }))
      }
    }
  }, [router, dispatch, authState.user])

  const profilesList = Array.isArray(authState?.all_users)
    ? authState.all_users
    : authState?.all_users?.profiles || []

  // Current logged in user ID
  const currentLoggedInId = 
    authState.user?.userId?._id || 
    authState.user?._id || 
    authState.user?.userId

  return (
    <div className={styles.container}>
      <div className={styles.homecontainer}>
        {/* Left Sidebar Navigation */}
        <div className={styles.homecontainer__leftBar}>
          <div 
            onClick={() => router.push("/dashboard")} 
            className={styles.sidebaroption}
            style={{ cursor: "pointer" }}
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" width="24" height="24">
              <path strokeLinecap="round" strokeLinejoin="round" d="m2.25 12 8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
            </svg>
            <p>Scroll</p>
          </div>

          <div 
            onClick={() => router.push("/discover")} 
            className={styles.sidebaroption}
            style={{ cursor: "pointer" }}
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" width="24" height="24">
              <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
            </svg>
            <p>Discover</p>
          </div>

          <div 
            onClick={() => router.push("/my_connections")} 
            className={styles.sidebaroption}
            style={{ cursor: "pointer" }}
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" width="24" height="24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z" />
            </svg>
            <p>My Connections</p>
          </div>
        </div>

        {/* Central Feed Section */}
        <div className={styles.homecontainer__feedcontainer}>
          {children}
        </div>

        {/* Right Extra Sidebar: Top Profiles (Shown ONLY on /dashboard) */}
        {router.pathname === '/dashboard' && (
          <div className={styles.homecontainer__extracontainer}>
            <h3>Top Profiles</h3>
            {profilesList.length > 0 ? (
              profilesList
                .filter((profile) => {
                  if (!profile || !profile.userId) return false
                  const profileId = profile.userId._id || profile.userId
                  // Hides logged-in user from the recommendations list
                  return String(profileId) !== String(currentLoggedInId)
                })
                .map((profile) => {
                  const user = profile.userId
                  const avatar = user?.profilepicture || user?.profilePicture || 'default.jpg'

                  return (
                    <div 
                      key={profile._id} 
                      className={styles.extracontainer_profile}
                      onClick={() => {
                        if (user?.username) {
                          router.push(`/view_profile/${user.username.trim()}`)
                        }
                      }}
                      style={{ 
                        display: 'flex', 
                        alignItems: 'center', 
                        gap: '10px', 
                        marginBottom: '12px',
                        cursor: 'pointer'
                      }}
                    >
                      <img 
                        src={`${BASE_URL}/${avatar}`} 
                        alt={user?.name || "User"} 
                        onError={(e) => {
                          e.target.src = `${BASE_URL}/default.jpg`
                        }}
                        style={{ 
                          width: '38px', 
                          height: '38px', 
                          borderRadius: '50%', 
                          objectFit: 'cover' 
                        }}
                      />
                      <div>
                        <p style={{ margin: 0, fontWeight: 600, fontSize: '0.92rem', color: '#111' }}>
                          {user?.name}
                        </p>
                        <p style={{ margin: 0, color: '#777', fontSize: '0.78rem' }}>
                          @{user?.username?.trim()}
                        </p>
                      </div>
                    </div>
                  )
                })
            ) : (
              <p style={{ color: '#888', fontSize: '0.85rem' }}>No profiles found</p>
            )}
          </div>
        )}
      </div>
    </div>
  )
}