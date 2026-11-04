import React, { useEffect } from 'react'
import { useRouter } from 'next/router'
import { useDispatch, useSelector } from 'react-redux'
import { getAllUsers } from '@/config/redux/action/authAction'
import { BASE_URL } from '@/config'
import UserLayout from '@/layout/UserLayout'
import DashboardLayout from '@/layout/DashboardLayout'
import styles from './index.module.css'

export default function Discoverpage() {
  const router = useRouter()
  const dispatch = useDispatch()
  const authState = useSelector((state) => state.auth)

  useEffect(() => {
    if (!authState.all_profiles_fetched) {
      dispatch(getAllUsers())
    }
  }, [authState.all_profiles_fetched, dispatch])

  // Get current logged-in user id to filter out own account
  const currentLoggedInId =
    authState.user?.userId?._id ||
    authState.user?._id ||
    authState.user?.userId

  const handleProfileClick = (e, userInfo) => {
    if (e && e.stopPropagation) {
      e.stopPropagation()
    }
    if (userInfo?.username) {
      // 👈 Make sure this matches your folder name "view_profile"
      router.push(`/view_profile/${userInfo.username.trim()}`)
    }
  }

  return (
    <UserLayout>
      <DashboardLayout>
        <div className={styles.discoverContainer}>
          <h1 className={styles.pageTitle}>Discover People</h1>

          <div className={styles.allUserProfile}>
            {authState.all_profiles_fetched &&
              authState.all_users
                ?.filter((user) => {
                  const id = user.userId?._id || user.userId
                  return String(id) !== String(currentLoggedInId)
                })
                .map((user) => {
                  const userInfo = user.userId || {}
                  const pic = userInfo.profilepicture || userInfo.profilePicture || 'default.jpg'

                  return (
                    <div 
                      key={user._id} 
                      className={styles.userCard}
                      onClick={(e) => handleProfileClick(e, userInfo)}
                    >
                      <div className={styles.userLeft}>
                        <img 
                          src={`${BASE_URL}/${pic}`} 
                          alt={userInfo.name || "profile"} 
                          onError={(e) => {
                            e.target.src = `${BASE_URL}/default.jpg`
                          }}
                        />
                        <div className={styles.userInfo}>
                          <h3>{userInfo.name || "Member"}</h3>
                          <p>@{userInfo.username?.trim()}</p>
                        </div>
                      </div>

                      <button 
                        type="button" 
                        className={styles.connectBtn}
                        onClick={(e) => handleProfileClick(e, userInfo)}
                      >
                        View Profile
                      </button>
                    </div>
                  )
                })}
          </div>
        </div>
      </DashboardLayout>
    </UserLayout>
  )
}