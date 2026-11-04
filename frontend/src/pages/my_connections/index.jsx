import React, { useEffect } from 'react'
import { useRouter } from 'next/router'
import { useDispatch, useSelector } from 'react-redux'
import { 
  getMyConnectionRequests, 
  acceptConnectionRequest 
} from '@/config/redux/action/authAction'
import { BASE_URL } from '@/config'
import UserLayout from '@/layout/UserLayout'
import DashboardLayout from '@/layout/DashboardLayout'
import styles from './index.module.css'

export default function MyConnectionPage() {
  const router = useRouter()
  const dispatch = useDispatch()
  const authState = useSelector((state) => state.auth)

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (token) {
      dispatch(getMyConnectionRequests(token))
    }
  }, [dispatch])

  const handleAction = (requestId, action_type) => {
    const token = localStorage.getItem('token')
    if (!token) return

    dispatch(
      acceptConnectionRequest({
        token,
        requestId,
        action_type,
      })
    )
  }

  return (
    <UserLayout>
      <DashboardLayout>
        <div className={styles.container}>
          <h1 className={styles.pageTitle}>Connection Requests</h1>

          {authState.connectionRequest && authState.connectionRequest.length > 0 ? (
            <div className={styles.requestList}>
              {authState.connectionRequest.map((request) => {
                const requester = request.userId || {}
                const avatar =
                  requester.profilepicture ||
                  requester.profilePicture ||
                  'default.jpg'

                return (
                  <div key={request._id} className={styles.requestCard}>
                    <div 
                      className={styles.userLeft}
                      onClick={() => {
                        if (requester.username) {
                          router.push(`/view_profile/${requester.username.trim()}`)
                        }
                      }}
                    >
                      <img
                        src={`${BASE_URL}/${avatar}`}
                        alt={requester.name || 'User'}
                        className={styles.avatar}
                        onError={(e) => {
                          e.target.src = `${BASE_URL}/default.jpg`
                        }}
                      />
                      <div className={styles.userInfo}>
                        <h3 className={styles.userName}>
                          {requester.name || 'Member'}
                        </h3>
                        <p className={styles.userHandle}>
                          @{requester.username?.trim()}
                        </p>
                      </div>
                    </div>

                    <div className={styles.actionButtons}>
                      <button
                        type="button"
                        className={styles.acceptBtn}
                        onClick={() => handleAction(request._id, 'accept')}
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        className={styles.rejectBtn}
                        onClick={() => handleAction(request._id, 'reject')}
                      >
                        Ignore
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className={styles.emptyState}>
              <p>No pending connection requests right now.</p>
            </div>
          )}
        </div>
      </DashboardLayout>
    </UserLayout>
  )
}