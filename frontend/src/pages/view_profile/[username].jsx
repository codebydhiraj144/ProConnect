import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { useDispatch, useSelector } from 'react-redux';
import { 
  getAllposts, 
  deletePost, 
  incrementLikes, 
  getAllComments, 
  postComment 
} from '@/config/redux/action/postAction';
import { resetpostId } from '@/config/redux/reducer/postReducer';
import { clientServer, BASE_URL } from '@/config';
import UserLayout from '@/layout/UserLayout';
import DashboardLayout from '@/layout/DashboardLayout';
import styles from './index.module.css';

export default function ViewProfile() {
  const router = useRouter();
  const { username } = router.query;

  const dispatch = useDispatch();
  const authState = useSelector((state) => state.auth);
  const postsState = useSelector((state) => state.post);

  const [userProfile, setUserProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [connectStatus, setConnectStatus] = useState('Connect');
  const [isSending, setIsSending] = useState(false);
  const [commentText, setCommentText] = useState('');
const [isExpanded, setIsExpanded] = useState(false);
const [expandedProjects, setExpandedProjects] = useState({});
  // Currently logged-in user details
  const loggedInUser = authState.user?.profile || authState.user || authState.profile;
  const currentLoggedInId = loggedInUser?.userId?._id || loggedInUser?._id || loggedInUser?.userId;

  // 1. Fetch target user's profile and global posts feed whenever username changes
  useEffect(() => {
    if (!router.isReady || !username) return;

    const fetchUserProfile = async () => {
      try {
        setLoading(true);
        setErrorMsg('');

        // Fetch posts for the posts section
        dispatch(getAllposts());

        const response = await clientServer.get('/user/get_user_profile_and_user_based_username', {
          params: { username },
        });

        const profileData = response.data.profile || response.data.user || response.data;
        
        if (!profileData) {
          setErrorMsg('Profile not found');
        } else {
          setUserProfile(profileData);
        }
      } catch (err) {
        console.error('Error fetching user profile:', err);
        setErrorMsg(err.response?.data?.message || 'Profile not found');
      } finally {
        setLoading(false);
      }
    };

    fetchUserProfile();
  }, [router.isReady, username, dispatch]);

  const user = userProfile?.userId || userProfile || {};
  const avatar = user?.profilepicture || user?.profilePicture || 'default.jpg';
  
  // Define bioText safely here so it is available across the component
  const bioText = userProfile?.bio || userProfile?.currentPost || user?.bio || '';

  // Robust targetUserId extraction handling objects, nested fields, strings, and own ID fallback
  const targetUserId = 
    userProfile?.userId?._id || 
    userProfile?.userId?.id || 
    (typeof userProfile?.userId === 'string' ? userProfile?.userId : null) || 
    userProfile?._id || 
    userProfile?.id || 
    user?._id || 
    user?.id ||
    userProfile?.user?._id ||
    userProfile?.user?.id;

  // 2. Check connection status accurately (Connect vs Pending vs Connected)
  useEffect(() => {
    const checkExistingConnection = async () => {
      const token = localStorage.getItem('token');
      if (!token || !targetUserId) return;

      try {
        // A. Check outgoing requests (requests you sent)
        const sentRes = await clientServer.get('/user/getConnectionRequests', {
          params: { token },
        });
        const sentRequests = sentRes.data?.connections || sentRes.data || [];

        const outgoingReq = sentRequests.find((req) => {
          const connId = req.connectionId?._id || req.connectionId?.id || req.connectionId;
          return String(connId) === String(targetUserId);
        });

        if (outgoingReq) {
          setConnectStatus(outgoingReq.status_accepted === true ? 'Connected' : 'Pending');
          return;
        }

        // B. Check incoming requests (requests they sent to you)
        const incomingRes = await clientServer.get('/user/user_connection_request', {
          params: { token },
        });
        const incomingRequests = incomingRes.data?.connections || incomingRes.data || [];

        const incomingReq = incomingRequests.find((req) => {
          const senderId = req.userId?._id || req.userId?.id || req.userId;
          return String(senderId) === String(targetUserId);
        });

        if (incomingReq) {
          setConnectStatus(incomingReq.status_accepted === true ? 'Connected' : 'Accept Request');
          return;
        }

        // C. Default: no relationship yet
        setConnectStatus('Connect');
      } catch (e) {
        console.error('Could not check connection status', e);
      }
    };

    checkExistingConnection();
  }, [targetUserId]);

  // 3. Handle sending connection requests cleanly
  const handleSendConnection = async () => {
    const token = localStorage.getItem('token');
    if (!token || !targetUserId || isSending) return;

    if (connectStatus === 'Accept Request') {
      router.push('/my_connections');
      return;
    }

    try {
      setIsSending(true);
      await clientServer.post('/user/send_connection_request', {
        token,
        connectionId: targetUserId,
        receiverId: targetUserId,
      });
      setConnectStatus('Pending');
    } catch (err) {
      const msg = err.response?.data?.message;
      if (msg === 'Request already sent' || err.response?.status === 400) {
        setConnectStatus('Pending');
      } else {
        alert(msg || 'Unable to send request');
      }
    } finally {
      setIsSending(false);
    }
  };

  // Updated ATS Resume Download Handler
  const handleDownloadResume = () => {
    const profileUsername = username || user?.username;

    if (!profileUsername) {
      alert("Username not found");
      return;
    }

    router.push(`/resume-preview/${profileUsername}`);
  };

  // Post Actions
  const handleDeletePost = async (postId) => {
    await dispatch(deletePost({ post_id: postId }));
    dispatch(getAllposts());
  };

  const handleAddComment = async () => {
    if (!commentText.trim() || !postsState.postId) return;
    await dispatch(postComment({ post_id: postsState.postId, commentBody: commentText }));
    setCommentText('');
    dispatch(getAllComments({ post_id: postsState.postId }));
    dispatch(getAllposts());
  };

  // Robust User Posts Filter for View Profile Page
  const profileUserId = userProfile?.userId?._id || userProfile?.userId || userProfile?._id || user?._id;
  const userPosts = (postsState.posts || []).filter((p) => {
    const postAuthorId = p.userId?._id || p.userId?.id || (typeof p.userId === 'string' ? p.userId : null) || p.user?._id || p.user;
    return profileUserId && postAuthorId && String(postAuthorId).trim() === String(profileUserId).trim();
  });

  const isDisabled =
    connectStatus === 'Pending' ||
    connectStatus === 'Connected' ||
    isSending;

  return (
    <UserLayout>
      <DashboardLayout>
        <div className={styles.profileFeedContainer}>
          {loading ? (
            <p style={{ textAlign: 'center', color: '#666', marginTop: '2rem' }}>
              Loading profile...
            </p>
          ) : errorMsg ? (
            <div style={{ textAlign: 'center', padding: '2rem' }}>
              <p style={{ color: '#ef4444' }}>{errorMsg}</p>
              <button 
                type="button" 
                onClick={() => router.push('/discover')}
                className={styles.connectBtn}
                style={{ marginTop: '0.8rem' }}
              >
                Back to Discover
              </button>
            </div>
          ) : (
            <div className={styles.profileCard}>
              {/* Banner + Overlapping Avatar */}
              <div className={styles.banner}>
                <img
                  src={
                    user?.coverPicture 
                      ? `${BASE_URL}/${user.coverPicture.replace(/\\/g, '/').replace(/^uploads\//i, '')}` 
                      : "https://images.unsplash.com/photo-1579546929518-9e396f3cc809?auto=format&fit=crop&w=800&q=80"
                  }
                  alt="Banner"
                  className={styles.bannerImg}
                  onError={(e) => {
                    e.target.src = "https://images.unsplash.com/photo-1579546929518-9e396f3cc809?auto=format&fit=crop&w=800&q=80";
                  }}
                />
                <div className={styles.avatarWrapper}>
                  <img
                    src={`${BASE_URL}/${avatar}`}
                    alt={user?.name || 'User'}
                    className={styles.avatarImg}
                    onError={(e) => {
                      e.target.src = `${BASE_URL}/default.jpg`;
                    }}
                  />
                </div>
              </div>

            {/* Profile Body */}
      <div 
  className={styles.profileBody} 
  style={{ 
    marginTop: '-24px',          /* Pulls the white card up to overlap the avatar */
    position: 'relative', 
    background: '#fff', 
    borderRadius: '12px', 
    padding: '24px', 
    boxShadow: '0 1px 3px rgba(0,0,0,0.1)' 
  }}
>
    <div className={styles.headerRow} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
                  <div>
                    <h2 className={styles.name} style={{ margin: 0, fontSize: '1.75rem', fontWeight: 'bold', color: '#1f2937' }}>
                      {user?.name || 'Member'}
                    </h2>

                    {/* Professional Headline (LinkedIn Style) */}
                    {(userProfile?.currentPost || userProfile?.headline || user?.currentPost || user?.headline) && (
                      <p style={{ fontSize: '0.95rem', color: '#4b5563', margin: '4px 0 0 0', fontWeight: '500' }}>
                        {userProfile?.currentPost || userProfile?.headline || user?.currentPost || user?.headline}
                      </p>
                    )}
                  </div>

                  <div className={styles.btnGroup} style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                    <button
                      type="button"
                      disabled={isDisabled}
                      onClick={handleSendConnection}
                      className={
                        connectStatus === 'Connected' || connectStatus === 'Pending'
                          ? styles.requestedBtn
                          : styles.connectBtn
                      }
                      style={{ padding: '8px 16px', borderRadius: '6px', fontWeight: 500, cursor: 'pointer' }}
                    >
                      {isSending ? 'Sending...' : connectStatus}
                    </button>

                    {connectStatus === 'Connected' && targetUserId && (
                      <button
                        type="button"
                        onClick={() => router.push(`/messages?userId=${targetUserId}`)}
                        style={{
                          background: '#ffffff',
                          color: '#0a66c2',
                          border: '1px solid #0a66c2',
                          padding: '8px 16px',
                          borderRadius: '6px',
                          cursor: 'pointer',
                          fontWeight: 600,
                        }}
                      >
                        Message
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={handleDownloadResume}
                      className={styles.resumeBtn}
                      style={{ background: '#0a66c2', color: '#fff', border: 'none', padding: '8px 16px', borderRadius: '6px', cursor: 'pointer', fontWeight: 500 }}
                    >
                      Download Resume
                    </button>
                  </div>
                </div>

       {/* About Section */}
<div className={styles.section} style={{ marginTop: '24px', borderTop: '1px solid #e5e7eb', paddingTop: '20px' }}>
  <h3 style={{ margin: '0 0 10px 0', fontSize: '1.2rem', color: '#1f2937' }}>About</h3>
  
  {(() => {
    const bioString = bioText || 'No bio provided yet.';
    const isLongBio = bioString.length > 220;
    const displayedText = isExpanded || !isLongBio 
      ? bioString 
      : `${bioString.substring(0, 220)}...`;

    return (
      <div>
        <p style={{ margin: 0, color: '#4b5563', lineHeight: '1.6', fontSize: '0.95rem', whiteSpace: 'pre-line' }}>
          {displayedText}
        </p>
        {isLongBio && (
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            style={{
              background: 'none',
              border: 'none',
              color: '#0a66c2',
              fontWeight: 600,
              cursor: 'pointer',
              padding: 0,
              marginTop: '6px',
              fontSize: '0.9rem'
            }}
          >
            {isExpanded ? '...less' : '...more'}
          </button>
        )}
      </div>
    );
  })()}
</div>                {/* Experience Section */}
                {userProfile?.pastWork && userProfile.pastWork.length > 0 && (
                  <div className={styles.section} style={{ marginTop: '24px', borderTop: '1px solid #e5e7eb', paddingTop: '20px' }}>
                    <h3 style={{ margin: '0 0 12px 0', fontSize: '1.2rem', color: '#1f2937' }}>Experience</h3>
                    {userProfile.pastWork.map((work, idx) => (
                      <div key={idx} className={styles.singleCard} style={{ border: '1px solid #e5e7eb', borderRadius: '10px', padding: '16px', marginBottom: '12px', background: '#fff' }}>
                        <strong style={{ fontSize: '1rem', color: '#1f2937' }}>{work.position}</strong>
                        <p style={{ margin: '4px 0', color: '#4b5563', fontSize: '0.9rem' }}>{work.company}</p>
                        <div style={{ fontSize: '0.85rem', color: '#6b7280' }}>
                          {work.years ? `${work.years} yrs` : ''} {work.description ? `• ${work.description}` : ''}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Education Section */}
                {userProfile?.education && userProfile.education.length > 0 && (
                  <div className={styles.section} style={{ marginTop: '24px', borderTop: '1px solid #e5e7eb', paddingTop: '20px' }}>
                    <h3 style={{ margin: '0 0 12px 0', fontSize: '1.2rem', color: '#1f2937' }}>Education</h3>
                    {userProfile.education.map((edu, idx) => (
                      <div key={idx} className={styles.singleCard} style={{ border: '1px solid #e5e7eb', borderRadius: '10px', padding: '16px', marginBottom: '12px', background: '#fff' }}>
                        <strong style={{ fontSize: '1rem', color: '#1f2937' }}>{edu.school}</strong>
                        <p style={{ margin: '4px 0', color: '#4b5563', fontSize: '0.9rem' }}>{edu.degree}</p>
                        <div style={{ fontSize: '0.85rem', color: '#6b7280' }}>
                          {edu.year ? `${edu.year}` : ''} {edu.percentage ? `• Grade/Score: ${edu.percentage}` : ''}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Certifications Section */}
                {userProfile?.certifications && userProfile.certifications.length > 0 && (
                  <div className={styles.section} style={{ marginTop: '24px', borderTop: '1px solid #e5e7eb', paddingTop: '20px' }}>
                    <h3 style={{ margin: '0 0 12px 0', fontSize: '1.2rem', color: '#1f2937' }}>Certifications & Licenses</h3>
                    {userProfile.certifications.map((cert, idx) => (
                      <div key={idx} className={styles.singleCard} style={{ border: '1px solid #e5e7eb', borderRadius: '10px', padding: '16px', marginBottom: '12px', background: '#fff' }}>
                        <strong style={{ fontSize: '1rem', color: '#1f2937' }}>{typeof cert === 'string' ? cert : cert.title}</strong>
                        <div style={{ fontSize: '0.85rem', color: '#6b7280', marginTop: '4px' }}>
                          {cert.issuer || 'apna college'} {cert.issueDate || cert.year ? `• ${cert.issueDate || cert.year}` : ''}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

               {/* Projects Section */}
{userProfile?.projects && userProfile.projects.length > 0 && (
  <div className={styles.section} style={{ marginTop: '24px', borderTop: '1px solid #e5e7eb', paddingTop: '20px' }}>
    <h3 style={{ margin: '0 0 12px 0', fontSize: '1.2rem', color: '#1f2937' }}>Projects</h3>
    {userProfile.projects.map((proj, idx) => {
      let rawDesc = proj.description || "";
      let descList = [];

      if (Array.isArray(rawDesc)) {
        descList = rawDesc.flatMap(item => 
          typeof item === 'string' ? item.split(/(?:\r?\n)+|\.\s+/) : [item]
        );
      } else if (typeof rawDesc === 'string') {
        descList = rawDesc.split(/(?:\r?\n)+|\.\s+/);
      }

      descList = descList.map(s => (s != null ? String(s).trim() : '')).filter(Boolean);

      // Truncation logic: show first 2 points unless expanded
      const isProjectExpanded = expandedProjects[idx] || false;
      const hasManyPoints = descList.length > 2;
      const visiblePoints = isProjectExpanded || !hasManyPoints ? descList : descList.slice(0, 2);

      return (
        <div key={idx} className={styles.singleCard} style={{ border: '1px solid #e5e7eb', borderRadius: '10px', padding: '16px', marginBottom: '16px', background: '#fff' }}>
          <strong style={{ fontSize: '1.05rem', color: '#1f2937', display: 'block', marginBottom: '4px' }}>{proj.title}</strong>
          
          {proj.techStack && (
            <p style={{ fontSize: '0.85rem', color: '#4b5563', margin: '0 0 8px 0' }}>
              <strong style={{ color: '#1f2937' }}>Tech Stack:</strong> {proj.techStack}
            </p>
          )}

          {descList.length > 0 ? (
            <div>
              <ul style={{ margin: '6px 0 6px 20px', padding: 0, fontSize: '0.9rem', color: '#374151', lineHeight: '1.5' }}>
                {visiblePoints.map((point, pIdx) => {
                  const cleaned = String(point).replace(/\.$/, '');
                  return (
                    <li key={pIdx} style={{ marginBottom: '4px' }}>
                      {cleaned}.
                    </li>
                  );
                })}
              </ul>

              {hasManyPoints && (
                <button
                  type="button"
                  onClick={() => setExpandedProjects(prev => ({ ...prev, [idx]: !isProjectExpanded }))}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#0a66c2',
                    fontWeight: 600,
                    cursor: 'pointer',
                    padding: 0,
                    marginTop: '2px',
                    fontSize: '0.85rem'
                  }}
                >
                  {isProjectExpanded ? '...less' : '...more'}
                </button>
              )}
            </div>
          ) : (
            <p style={{ margin: '6px 0', fontSize: '0.9rem', color: '#374151', lineHeight: '1.5' }}>
              {proj.description || ''}
            </p>
          )}

          {proj.link && (
            <a
              href={proj.link.startsWith('http') ? proj.link : `https://${proj.link}`}
              target="_blank"
              rel="noreferrer"
              style={{ fontSize: '0.85rem', color: '#0a66c2', textDecoration: 'none', fontWeight: 600, display: 'inline-block', marginTop: '6px' }}
            >
              View Project ↗
            </a>
          )}
        </div>
      );
    })}
  </div>
)}

                {/* Skills Section */}
                {userProfile?.skills && userProfile.skills.length > 0 && (
                  <div className={styles.section}>
                    <h3>Skills</h3>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                      {userProfile.skills.map((skill, idx) => (
                        <span
                          key={idx}
                          style={{
                            background: '#f1f5f9',
                            color: '#1e293b',
                            padding: '0.3rem 0.7rem',
                            borderRadius: '16px',
                            fontSize: '0.85rem',
                            fontWeight: 500,
                          }}
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Activity & Posts Section */}
                <div className={styles.section}>
                  <h3>Posts ({userPosts.length})</h3>

                  <div className={styles.postsContainer}>
                    {userPosts.length > 0 ? (
                      userPosts.map((post) => {
                        const isOwner = String(post.userId?._id || post.userId) === String(currentLoggedInId);
                        const isLikedByMe = Array.isArray(post.likes) && post.likes.some(
                          (id) => String(id) === String(currentLoggedInId)
                        );

                        const likesCount = Array.isArray(post.likes) ? post.likes.length : (post.likes || 0);
                        const commentsCount = typeof post.comments === 'number'
                          ? post.comments
                          : Array.isArray(post.comments)
                          ? post.comments.length
                          : 0;

                        return (
                          <div key={post._id} className={styles.singleCard}>
                            {/* Author Header & Body Text */}
                            <div className={styles.singleCard__profileContainer}>
                              <img 
                                className={styles.userProfile} 
                                src={`${BASE_URL}/${avatar}`} 
                                alt="profile"
                                style={{
                                  borderRadius: '50%',
                                  width: '48px',
                                  height: '48px',
                                  objectFit: 'cover'
                                }}
                              />

                              <div style={{ width: '100%' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                                  <p style={{ fontWeight: 'bold', margin: 0 }}>{user?.name}</p>

                                  {isOwner && (
                                    <div 
                                      onClick={() => handleDeletePost(post._id)}
                                      style={{ cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                                    >
                                      <svg 
                                        style={{ height: '20px', color: 'red' }} 
                                        xmlns="http://www.w3.org/2000/svg" 
                                        fill="none" 
                                        viewBox="0 0 24 24" 
                                        strokeWidth={1.5} 
                                        stroke="currentColor"
                                      >
                                        <path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
                                      </svg>
                                    </div>
                                  )}
                                </div>

                                <p style={{ color: 'grey', margin: 0, fontSize: '0.85rem' }}>@{user?.username}</p>
                                <p style={{ paddingTop: '0.8rem', margin: 0 }}>{post.body}</p>
                              </div>
                            </div>

                            {/* Post Media image strictly constrained */}
                            {post.media && (
                              <div className={styles.singleCard__image}>
                                <img 
                                  src={`${BASE_URL}/${post.media.replace(/\\/g, '/').replace(/^uploads\//i, '')}`} 
                                  alt="post-media" 
                                  onError={(e) => {
                                    e.target.style.display = 'none';
                                  }}
                                />
                              </div>
                            )}

                            {/* Options Row with Correct SVGs */}
                            <div className={styles.optionsContainer}>
                              {/* Like Action */}
                              <div 
                                onClick={async () => {
                                  await dispatch(incrementLikes({ post_id: post._id }));
                                  dispatch(getAllposts());
                                }}
                                className={styles.singleoption__optioncontainer}
                              >
                                <svg 
                                  xmlns="http://www.w3.org/2000/svg" 
                                  fill={isLikedByMe ? 'currentColor' : 'none'} 
                                  viewBox="0 0 24 24" 
                                  strokeWidth={1.5} 
                                  stroke="currentColor"
                                  style={{ color: isLikedByMe ? '#0a66c2' : 'inherit', height: '20px', width: '20px' }}
                                >
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M6.633 10.25c.806 0 1.533-.446 2.031-1.08a9.041 9.041 0 0 1 2.861-2.4c.723-.384 1.35-.956 1.653-1.715a4.498 4.498 0 0 0 .322-1.672V2.75a.75.75 0 0 1 .75-.75 2.25 2.25 0 0 1 2.25 2.25c0 1.152-.26 2.243-.723 3.218-.266.558.107 1.282.725 1.282m0 0h3.126c1.026 0 1.945.694 2.054 1.715.045.422.068.85.068 1.285a11.95 11.95 0 0 1-2.649 7.521c-.388.482-.987.729-1.605.729H13.48c-.483 0-.964-.078-1.423-.23l-3.114-1.04a4.501 4.501 0 0 0-1.423-.23H5.904m10.598-9.75H14.25M5.904 18.5c.083.205.173.405.27.602.197.4-.078.898-.523.898h-.908c-.889 0-1.713-.518-1.972-1.368a12 12 0 0 1-.521-3.507c0-1.553.295-3.036.831-4.398C3.387 9.953 4.167 9.5 5 9.5h1.053c.472 0 .745.556.5.96a8.958 8.958 0 0 0-1.302 4.665c0 1.194.232 2.333.654 3.375Z" />
                                </svg>
                                <p>{likesCount}</p>
                              </div>

                              {/* Comment Action */}
                              <div 
                                onClick={() => {
                                  dispatch(getAllComments({ post_id: post._id }));
                                }} 
                                className={styles.singleoption__optioncontainer}
                              >
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" style={{ height: '20px', width: '20px' }}>
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 20.25c4.97 0 9-3.694 9-8.25s-4.03-8.25-9-8.25S3 7.444 3 12c0 2.104.859 4.023 2.273 5.48.432.447.74 1.04.586 1.641a4.483 4.483 0 0 1-.923 1.785A5.969 5.969 0 0 0 6 21c1.282 0 2.47-.402 3.445-1.087.81.22 1.668.337 2.555.337Z" />
                                </svg>
                                <p>{commentsCount}</p>
                              </div>

                              {/* Share Action */}
                              <div 
                                onClick={async () => {
                                  const postUrl = `${window.location.origin}/dashboard#${post._id}`;
                                  if (navigator.share) {
                                    try {
                                      await navigator.share({
                                        title: 'CareerLoop Post',
                                        text: post.body,
                                        url: postUrl,
                                      });
                                    } catch (err) {}
                                  } else {
                                    await navigator.clipboard.writeText(postUrl);
                                    alert('Post link copied to clipboard!');
                                  }
                                }}
                                className={styles.singleoption__optioncontainer}
                              >
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" style={{ height: '20px', width: '20px' }}>
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M7.217 10.907a2.25 2.25 0 1 0 0 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186 9.566-5.314m-9.566 7.5 9.566 5.314m0 0a2.25 2.25 0 1 0 3.935 2.186 2.25 2.25 0 0 0-3.935-2.186Zm0-12.814a2.25 2.25 0 1 0 3.933-2.185 2.25 2.25 0 0 0-3.933 2.185Z" />
                                </svg>
                              </div>
                            </div>
                          </div>
                        );
                      })
                    ) : (
                      <p style={{ color: '#64748b', fontSize: '0.9rem' }}>
                        No posts created by this user yet.
                      </p>
                    )}
                  </div>
                </div>

              <button
                  type="button"
                  onClick={() => router.back()}
                  className={styles.backBtn}
                  style={{ marginTop: '1.5rem' }}
                >
                  Back
                </button>
              </div>
            </div>
          )}

          {/* Comments Modal Overlay */}
          {postsState.postId !== '' && (
            <div
              onClick={() => dispatch(resetpostId())}
              className={styles.commentsContainer}
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className={styles.allCommentsContainer}
              >
                <div className={styles.commentsHeader}>
                  <h3>Comments</h3>
                  <button
                    type="button"
                    onClick={() => dispatch(resetpostId())}
                    className={styles.closeCommentBtn}
                  >
                    ✕
                  </button>
                </div>

                <div className={styles.commentInputRow}>
                  <input
                    type="text"
                    placeholder="Add a comment..."
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleAddComment();
                    }}
                    className={styles.commentInputField}
                  />
                  <button
                    type="button"
                    onClick={handleAddComment}
                    className={styles.commentSubmitBtn}
                  >
                    Post
                  </button>
                </div>

                <div className={styles.commentsList}>
                  {postsState.comments && postsState.comments.length > 0 ? (
                    postsState.comments.map((comm) => (
                      <div key={comm._id} className={styles.singleCommentItem}>
                        <img
                          src={`${BASE_URL}/${comm.userId?.profilepicture || 'default.jpg'}`}
                          alt="avatar"
                          className={styles.commentUserAvatar}
                          onError={(e) => {
                            e.target.onerror = null;
                            e.target.src = `${BASE_URL}/default.jpg`;
                          }}
                        />
                        <div className={styles.commentContentBubble}>
                          <div className={styles.commentUserInfo}>
                            <span className={styles.commentUserName}>
                              {comm.userId?.name || 'User'}
                            </span>
                            <span className={styles.commentUserHandle}>
                              @{comm.userId?.username?.trim()}
                            </span>
                          </div>
                          <p className={styles.commentBodyText}>
                            {comm.comment || comm.body}
                          </p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className={styles.noCommentsText}>No comments yet.</p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </DashboardLayout>
    </UserLayout>
  );
}