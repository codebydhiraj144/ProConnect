import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { clientServer, BASE_URL } from '@/config';
import styles from './styles.module.css';

export default function SuggestedUser() {
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    fetchSuggestions();
  }, []);

  const fetchSuggestions = async () => {
    const token = localStorage.getItem('token');
    if (!token) return;

    try {
      // Fetch users and existing connection requests simultaneously to filter out pending/connected ones
      const [usersRes, sentRes, incomingRes] = await Promise.all([
        clientServer.get('/user/get_all_users', { headers: { Authorization: `Bearer ${token}` } }),
        clientServer.get('/user/getConnectionRequests', { params: { token } }).catch(() => ({ data: [] })),
        clientServer.get('/user/user_connection_request', { params: { token } }).catch(() => ({ data: [] }))
      ]);
      
      const userList = Array.isArray(usersRes.data) ? usersRes.data : (usersRes.data.users || usersRes.data.profiles || usersRes.data.suggestions || []);
      
      const sentRequests = sentRes.data?.connections || sentRes.data || [];
      const incomingRequests = incomingRes.data?.connections || incomingRes.data || [];

      // Collect IDs of users you've already interacted with (sent/received/connected)
      const excludedIds = new Set();
      
      sentRequests.forEach(req => {
        const connId = req.connectionId?._id || req.connectionId?.id || req.connectionId;
        if (connId) excludedIds.add(String(connId));
      });

      incomingRequests.forEach(req => {
        const senderId = req.userId?._id || req.userId?.id || req.userId;
        if (senderId) excludedIds.add(String(senderId));
      });

      // Filter out users who already have pending or established connections
      const filteredUsers = userList.filter(user => {
        const userObj = user.userId || user;
        const uId = userObj._id || user._id;
        return uId && !excludedIds.has(String(uId));
      });

      setSuggestions(filteredUsers.slice(0, 5)); // Take top 5 filtered recommendations
    } catch (err) {
      console.error('Failed to load suggestions', err);
    } finally {
      setLoading(false);
    }
  };

 const handleConnect = async (userItem) => {
    const token = localStorage.getItem('token');
    if (!token) return;

    // Explicitly grab the correct user ID from the item mapping
    const targetUserId = userItem?.userId?._id || userItem?._id || userItem?.userId;

    if (!targetUserId) {
      alert('Invalid user ID');
      return;
    }

    // Immediately remove from UI (optimistic update)
    setSuggestions((prev) => prev.filter((item) => {
      const itemId = item.userId?._id || item._id || item.userId;
      return String(itemId) !== String(targetUserId);
    }));

    try {
      await clientServer.post('/user/send_connection_request', 
        { 
          token, 
          connectionId: targetUserId,
          receiverId: targetUserId 
        }, 
        { headers: { Authorization: `Bearer ${token}` } }
      );
    } catch (err) {
      console.log('Connection action completed:', err.response?.data?.message || err.message);
    }
  };

  if (loading) return null;

  return (
    <div className={styles.widgetCard}>
      <h4 className={styles.widgetTitle}>People You May Know</h4>
      
      {suggestions.length === 0 ? (
        <p style={{ color: '#777', fontSize: '0.85rem', textAlign: 'center', padding: '10px 0' }}>
          No new suggestions right now. Check back later!
        </p>
      ) : (
        <div className={styles.userList}>
          {suggestions.map((user) => {
            const userObj = user.userId || user;
            const avatar = userObj.profilepicture || userObj.profilePicture
              ? `${BASE_URL}/${(userObj.profilepicture || userObj.profilePicture).replace(/\\/g, '/').replace(/^uploads\//i, '')}`
              : 'https://cdn-icons-png.flaticon.com/512/149/149071.png';

            const userHeadline = userObj.headline || userObj.bio || `@${userObj.username || 'user'}`;

            return (
              <div key={userObj._id || user._id} className={styles.userRow}>
                <img 
                  src={avatar} 
                  alt={userObj.name || 'User'} 
                  className={styles.avatar}
                  onClick={() => userObj.username && router.push(`/view_profile/${userObj.username.trim()}`)}
                  style={{ cursor: 'pointer' }}
                />
                <div className={styles.userInfo}>
                  <span 
                    className={styles.userName}
                    onClick={() => userObj.username && router.push(`/view_profile/${userObj.username.trim()}`)}
                    style={{ cursor: 'pointer' }}
                  >
                    {userObj.name || 'User'}
                  </span>
                  <span className={styles.userHeadline} title={userHeadline}>
                    {userHeadline}
                  </span>
                </div>
                
                <button 
                  type="button"
                  className={styles.connectBtn}
                  onClick={() => handleConnect(user)}
                >
                  + Connect
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}