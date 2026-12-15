import React, { useEffect, useState } from 'react'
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

  const [searchTerm, setSearchTerm] = useState('')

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
      router.push(`/view_profile/${userInfo.username.trim()}`)
    }
  }

  // Filter users by current user check + search term query
  const filteredUsers = authState.all_users?.filter((user) => {
    const userInfo = user.userId || user
    const id = userInfo._id || user._id || user.userId

    // 1. Filter out logged-in user
    if (String(id) === String(currentLoggedInId)) return false

    // 2. Search query filter (Name, Username, Headline, Profession, or Skills)
    const query = searchTerm.toLowerCase().trim()
    if (!query) return true

    const nameMatch = userInfo.name?.toLowerCase().includes(query)
    const usernameMatch = userInfo.username?.toLowerCase().includes(query)
    const headlineMatch = (userInfo.headline || userInfo.bio || user.currentPost || '').toLowerCase().includes(query)

    let skillsMatch = false
    if (Array.isArray(userInfo.skills)) {
      skillsMatch = userInfo.skills.some(skill => 
        (typeof skill === 'string' ? skill : skill.name || '').toLowerCase().includes(query)
      )
    } else if (typeof userInfo.skills === 'string') {
      skillsMatch = userInfo.skills.toLowerCase().includes(query)
    }

    return nameMatch || usernameMatch || headlineMatch || skillsMatch
  }) || []

  return (
    <UserLayout>
      <DashboardLayout>
        <div className={styles.discoverContainer}>
          <h1 className={styles.pageTitle}>Discover People</h1>

          {/* Search Input Bar */}
          <div style={{ marginBottom: '20px' }}>
            <input
              type="text"
              placeholder="Search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                width: '100%',
                padding: '12px 18px',
                fontSize: '0.95rem',
                borderRadius: '24px',
                border: '1px solid #d0d5dd',
                outline: 'none',
                boxSizing: 'border-box',
                backgroundColor: '#fff',
                boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
              }}
            />
          </div>

          <div className={styles.allUserProfile}>
            {authState.all_profiles_fetched && filteredUsers.length === 0 ? (
              <p style={{ textAlign: 'center', color: '#666', padding: '20px 0' }}>
                No professionals found matching "{searchTerm}"
              </p>
            ) : (
              filteredUsers.map((user) => {
                const userInfo = user.userId || {}
                const pic = userInfo.profilepicture || userInfo.profilePicture || 'default.jpg'

                return (
                  <div 
                    key={user._id || userInfo._id} 
                    className={styles.userCard}
                    onClick={(e) => handleProfileClick(e, userInfo)}
                  >
                    <div className={styles.userLeft}>
                      <img 
                        src={`${BASE_URL}/${pic.replace(/\\/g, '/').replace(/^uploads\//i, '')}`} 
                        alt={userInfo.name || "profile"} 
                        onError={(e) => {
                          e.target.src = `${BASE_URL}/default.jpg`
                        }}
                      />
                      <div className={styles.userInfo}>
                        <h3>{userInfo.name || user.name || "Member"}</h3>
                        <p style={{ fontSize: '0.85rem', color: '#4b5563', margin: '2px 0 0 0', fontWeight: '400' }}>
                          {user.currentPost || user.headline || userInfo.currentPost || userInfo.headline || user.bio || userInfo.bio || 'Member'}
                        </p>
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
              })
            )}
          </div>
        </div>
      </DashboardLayout>
    </UserLayout>
  )
}