import React, { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/router'
import { useDispatch, useSelector } from 'react-redux'
import {
  getAllposts,
  createPost,
  deletePost,
  incrementLikes,
  getAllComments,
  postComment
} from '@/config/redux/action/postAction'
import { resetpostId } from '@/config/redux/reducer/postReducer'
import { getAboutUser, getAllUsers } from '@/config/redux/action/authAction'
import { BASE_URL } from '@/config'
import UserLayout from '@/layout/UserLayout'
import DashboardLayout from '@/layout/DashboardLayout'
import styles from './index.module.css'

export default function Dashboard() {
  const router = useRouter()
  const dispatch = useDispatch()
  const authState = useSelector((state) => state.auth)
  const postsState = useSelector((state) => state.post)

  const [isTokenThere, setIsTokenThere] = useState(false)
  const [postContent, setPostContent] = useState("")
  const [fileContent, setFileContent] = useState(null)
  const [commentText, setCommentText] = useState("")
  const [replyTarget, setReplyTarget] = useState(null) // { commentId, name }
  const [replyText, setReplyText] = useState("")
  const postRefs = useRef({})
  const replyInputRef = useRef(null)

  const targetPostId = router.query.postId ? String(router.query.postId) : ""
  const openComments = router.query.openComments === "1"

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) {
      router.push('/login')
    } else {
      setIsTokenThere(true)
    }
  }, [router])

  useEffect(() => {
    if (isTokenThere) {
      const token = localStorage.getItem('token')
      if (token) {
        dispatch(getAllposts())
        dispatch(getAboutUser({ token }))
        dispatch(getAllUsers())
      }
    }
  }, [isTokenThere, dispatch])

  useEffect(() => {
    if (!router.isReady || !targetPostId || !postsState.posts?.length) return

    const exists = postsState.posts.some((p) => String(p._id) === targetPostId)
    if (!exists) return

    if (openComments) {
      dispatch(getAllComments({ post_id: targetPostId }))
    }

    const scrollTimer = setTimeout(() => {
      const el = postRefs.current[targetPostId]
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" })
      }
    }, 150)

    const cleanUrlTimer = setTimeout(() => {
      const nextQuery = { ...router.query }
      delete nextQuery.postId
      delete nextQuery.openComments
      router.replace(
        { pathname: router.pathname, query: nextQuery },
        undefined,
        { shallow: true }
      )
    }, 1800)

    return () => {
      clearTimeout(scrollTimer)
      clearTimeout(cleanUrlTimer)
    }
  }, [router.isReady, targetPostId, openComments, postsState.posts, dispatch, router])

  useEffect(() => {
    if (replyTarget && replyInputRef.current) {
      replyInputRef.current.focus()
    }
  }, [replyTarget])

  const handleOpenProfile = (user) => {
    const username = user?.username?.trim()
    const userId = user?._id || user?.id

    if (username) {
      router.push(`/view_profile/${username}`)
    } else if (userId) {
      router.push(`/view_profile/${userId}`)
    }
  }

  const handleUpload = async () => {
    await dispatch(createPost({ file: fileContent, body: postContent }))
    setPostContent("")
    setFileContent(null)
    dispatch(getAllposts())
  }

  const handleDeletePost = async (postId) => {
    await dispatch(deletePost({ post_id: postId }))
    dispatch(getAllposts())
  }

  const handleAddComment = async () => {
    if (!commentText.trim() || !postsState.postId) return
    await dispatch(postComment({ post_id: postsState.postId, commentBody: commentText }))
    setCommentText("")
    dispatch(getAllComments({ post_id: postsState.postId }))
    dispatch(getAllposts())
  }

  const handleAddReply = async () => {
    if (!replyText.trim() || !postsState.postId || !replyTarget?.commentId) return
    await dispatch(
      postComment({
        post_id: postsState.postId,
        commentBody: replyText.trim(),
        parentCommentId: replyTarget.commentId,
      })
    )
    setReplyText("")
    setReplyTarget(null)
    dispatch(getAllComments({ post_id: postsState.postId }))
    dispatch(getAllposts())
  }

  const closeCommentsModal = () => {
    setReplyTarget(null)
    setReplyText("")
    dispatch(resetpostId())
  }

  const currentUser = authState.user?.profile || authState.user || authState.profile

  if (currentUser) {
    const userAvatar =
      currentUser?.userId?.profilepicture ||
      currentUser?.profilepicture ||
      'default.jpg'

    const currentLoggedInId =
      currentUser?.userId?._id ||
      currentUser?._id ||
      currentUser?.userId

    return (
      <UserLayout>
        <DashboardLayout>
          {/* Main Scroll Component / Feed */}
          <div className={styles.scrollComponent}>
            {/* Create Post Bar */}
            <div className={styles.createPostContainer}>
              <img
                className={styles.userprofile}
                src={`${BASE_URL}/${userAvatar}`}
                alt="profile"
              />

              <textarea
                onChange={(e) => setPostContent(e.target.value)}
                value={postContent}
                placeholder="What's in your mind ?"
                className={styles.textArea}
              />

              <label htmlFor="fileUpload">
                <div className={styles.fab}>
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" width="24" height="24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                  </svg>
                </div>
              </label>

              <input
                onChange={(e) => setFileContent(e.target.files[0])}
                type="file"
                hidden
                id="fileUpload"
              />

              {postContent.length > 0 && (
                <div onClick={handleUpload} className={styles.uploadButton}>
                  Post
                </div>
              )}
            </div>

            {/* Posts Feed */}
            <div className={styles.postsContainer}>
              {postsState.posts?.map((post) => {
                const pic = post.userId?.profilepicture || post.userId?.profilePicture || 'default.jpg'
                const postOwnerId = post.userId?._id || post.userId
                const isOwner = String(postOwnerId) === String(currentLoggedInId)
                const isHighlighted = targetPostId && String(post._id) === targetPostId

                const isLikedByMe = Array.isArray(post.likes) && post.likes.some(
                  (id) => String(id) === String(currentLoggedInId)
                )

                const likesCount = Array.isArray(post.likes)
                  ? post.likes.length
                  : (post.likes || 0)

                const commentsCount = typeof post.comments === "number"
                  ? post.comments
                  : Array.isArray(post.comments)
                  ? post.comments.length
                  : 0

                return (
                  <div
                    key={post._id}
                    id={`post-${post._id}`}
                    ref={(node) => {
                      if (node) {
                        postRefs.current[String(post._id)] = node
                      }
                    }}
                    className={styles.singleCard}
                    style={
                      isHighlighted
                        ? {
                            outline: "2px solid #0a66c2",
                            boxShadow: "0 0 0 4px rgba(10, 102, 194, 0.12)",
                          }
                        : undefined
                    }
                  >
                    {/* Top profile header: Avatar + Name + Info */}
                    <div className={styles.singleCard__profileContainer}>
                      <img
                        className={styles.userProfile}
                        src={`${BASE_URL}/${pic}`}
                        alt="profile"
                        onClick={() => handleOpenProfile(post.userId)}
                        style={{ cursor: "pointer" }}
                      />

                      <div style={{ width: "100%" }}>
                        {/* Name & Trash Row */}
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%" }}>
                          <p
                            style={{ fontWeight: "bold", margin: 0, cursor: "pointer" }}
                            onClick={() => handleOpenProfile(post.userId)}
                          >
                            {post.userId?.name}
                          </p>

                          {isOwner && (
                            <div
                              onClick={() => handleDeletePost(post._id)}
                              style={{ cursor: "pointer", display: "flex", alignItems: "center" }}
                            >
                              <svg
                                style={{ height: "20px", color: "red" }}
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

                        <p style={{ color: "#4b5563", margin: "2px 0 0 0", fontSize: "0.85rem", fontWeight: "400" }}>
                          {post.userProfile?.currentPost ||
                            post.userProfile?.bio ||
                            post.userProfile?.headline ||
                            post.userId?.currentPost ||
                            post.userId?.bio ||
                            post.userId?.headline ||
                            ''}
                        </p>
                        <p style={{ paddingTop: "0.8rem", margin: 0 }}>{post.body}</p>
                      </div>
                    </div>

                    {/* Post Image */}
                    {post.media && (
                      <div className={styles.singleCard__image}>
                        <img src={`${BASE_URL}/${post.media}`} alt="post-media" />
                      </div>
                    )}

                    {/* Options Row: Like, Comment, Share */}
                    <div className={styles.optionsContainer}>
                      {/* Like Action */}
                      <div
                        onClick={async () => {
                          await dispatch(incrementLikes({ post_id: post._id }))
                          dispatch(getAllposts())
                        }}
                        className={styles.singleoption__optioncontainer}
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          fill={isLikedByMe ? "currentColor" : "none"}
                          viewBox="0 0 24 24"
                          strokeWidth={1.5}
                          stroke="currentColor"
                          style={{ color: isLikedByMe ? "#0a66c2" : "inherit" }}
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" d="M6.633 10.25c.806 0 1.533-.446 2.031-1.08a9.041 9.041 0 0 1 2.861-2.4c.723-.384 1.35-.956 1.653-1.715a4.498 4.498 0 0 0 .322-1.672V2.75a.75.75 0 0 1 .75-.75 2.25 2.25 0 0 1 2.25 2.25c0 1.152-.26 2.243-.723 3.218-.266.558.107 1.282.725 1.282m0 0h3.126c1.026 0 1.945.694 2.054 1.715.045.422.068.85.068 1.285a11.95 11.95 0 0 1-2.649 7.521c-.388.482-.987.729-1.605.729H13.48c-.483 0-.964-.078-1.423-.23l-3.114-1.04a4.501 4.501 0 0 0-1.423-.23H5.904m10.598-9.75H14.25M5.904 18.5c.083.205.173.405.27.602.197.4-.078.898-.523.898h-.908c-.889 0-1.713-.518-1.972-1.368a12 12 0 0 1-.521-3.507c0-1.553.295-3.036.831-4.398C3.387 9.953 4.167 9.5 5 9.5h1.053c.472 0 .745.556.5.96a8.958 8.958 0 0 0-1.302 4.665c0 1.194.232 2.333.654 3.375Z" />
                        </svg>
                        <p>{likesCount}</p>
                      </div>

                      {/* Comment Action with Count */}
                      <div
                        onClick={() => {
                          dispatch(getAllComments({ post_id: post._id }))
                        }}
                        className={styles.singleoption__optioncontainer}
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M12 20.25c4.97 0 9-3.694 9-8.25s-4.03-8.25-9-8.25S3 7.444 3 12c0 2.104.859 4.023 2.273 5.48.432.447.74 1.04.586 1.641a4.483 4.483 0 0 1-.923 1.785A5.969 5.969 0 0 0 6 21c1.282 0 2.47-.402 3.445-1.087.81.22 1.668.337 2.555.337Z" />
                        </svg>
                        <p>{commentsCount}</p>
                      </div>

                      {/* Share Action */}
                      <div
                        onClick={async () => {
                          const postUrl = `${window.location.origin}/dashboard?postId=${post._id}`
                          if (navigator.share) {
                            try {
                              await navigator.share({
                                title: 'CareerLoop Post',
                                text: post.body,
                                url: postUrl,
                              })
                            } catch (err) {}
                          } else {
                            await navigator.clipboard.writeText(postUrl)
                            alert("Post link copied to clipboard!")
                          }
                        }}
                        className={styles.singleoption__optioncontainer}
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M7.217 10.907a2.25 2.25 0 1 0 0 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186 9.566-5.314m-9.566 7.5 9.566 5.314m0 0a2.25 2.25 0 1 0 3.935 2.186 2.25 2.25 0 0 0-3.935-2.186Zm0-12.814a2.25 2.25 0 1 0 3.933-2.185 2.25 2.25 0 0 0-3.933 2.185Z" />
                        </svg>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Comments Modal / Overlay */}
          {postsState.postId !== "" && (
            <div
              onClick={closeCommentsModal}
              className={styles.commentsContainer}
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className={styles.allCommentsContainer}
              >
                <div className={styles.commentsHeader}>
                  <h3>Comments</h3>
                  <button
                    onClick={closeCommentsModal}
                    className={styles.closeCommentBtn}
                  >
                    ✕
                  </button>
                </div>

                {/* Comment Input */}
                <div className={styles.commentInputRow}>
                  <input
                    type="text"
                    placeholder="Add a comment..."
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleAddComment()
                    }}
                    className={styles.commentInputField}
                  />
                  <button
                    onClick={handleAddComment}
                    className={styles.commentSubmitBtn}
                  >
                    Post
                  </button>
                </div>

                {/* Top Reply Composer (appears under top comment box when Reply is clicked) */}
                {replyTarget && (
                  <div
                    style={{
                      backgroundColor: "#f0f7ff",
                      border: "1px solid #bfdbfe",
                      borderRadius: "10px",
                      padding: "0.55rem 0.7rem",
                      marginBottom: "0.75rem",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: "0.4rem",
                        fontSize: "0.8rem",
                        color: "#1e40af",
                        fontWeight: 600,
                      }}
                    >
                      <span>Replying to {replyTarget.name}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setReplyTarget(null)
                          setReplyText("")
                        }}
                        style={{
                          background: "none",
                          border: "none",
                          color: "#1e40af",
                          cursor: "pointer",
                          fontWeight: 700,
                          padding: 0,
                        }}
                      >
                        ✕
                      </button>
                    </div>
                    <div style={{ display: "flex", gap: "0.4rem", alignItems: "center" }}>
                      <input
                        ref={replyInputRef}
                        type="text"
                        placeholder={`Write a reply to ${replyTarget.name}...`}
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") handleAddReply()
                        }}
                        className={styles.commentInputField}
                        style={{ padding: "0.45rem 0.7rem", fontSize: "0.85rem" }}
                      />
                      <button
                        type="button"
                        onClick={handleAddReply}
                        className={styles.commentSubmitBtn}
                        style={{ padding: "0.45rem 0.85rem", fontSize: "0.85rem" }}
                      >
                        Reply
                      </button>
                    </div>
                  </div>
                )}

                {/* Comments List */}
                <div className={styles.commentsList}>
                  {postsState.comments && postsState.comments.length > 0 ? (
                    postsState.comments.map((comm) => {
                      const commenter = comm.userId || {}
                      const commenterName = commenter.name || "User"
                      const commenterHeadline =
                        comm.userProfile?.currentPost ||
                        comm.userProfile?.headline ||
                        commenter.currentPost ||
                        commenter.headline ||
                        ""
                      const isSelectedForReply =
                        replyTarget && String(replyTarget.commentId) === String(comm._id)

                      return (
                        <div key={comm._id} className={styles.singleCommentItem}>
                          <img
                            src={`${BASE_URL}/${commenter.profilepicture || 'default.jpg'}`}
                            alt={commenterName}
                            className={styles.commentUserAvatar}
                            onClick={() => handleOpenProfile(commenter)}
                            style={{ cursor: "pointer" }}
                          />
                          <div className={styles.commentContentBubble} style={{ flex: 1, minWidth: 0 }}>
                            <div
                              className={styles.commentUserInfo}
                              style={{
                                display: "flex",
                                flexDirection: "column",
                                alignItems: "flex-start",
                                gap: "1px",
                              }}
                            >
                              <button
                                type="button"
                                onClick={() => handleOpenProfile(commenter)}
                                style={{
                                  background: "none",
                                  border: "none",
                                  padding: 0,
                                  margin: 0,
                                  fontWeight: 700,
                                  fontSize: "0.9rem",
                                  color: "#0f172a",
                                  cursor: "pointer",
                                  textAlign: "left",
                                }}
                              >
                                {commenterName}
                              </button>
                              {commenterHeadline && (
                                <span
                                  className={styles.commentUserHandle}
                                  style={{
                                    fontSize: '0.75rem',
                                    color: '#6b7280',
                                    maxWidth: '100%',
                                    whiteSpace: 'nowrap',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                  }}
                                  title={commenterHeadline}
                                >
                                  {commenterHeadline}
                                </span>
                              )}
                            </div>

                            <p className={styles.commentBodyText} style={{ marginTop: "0.35rem" }}>
                              {comm.comment || comm.body}
                            </p>

                            <div style={{ marginTop: "0.35rem" }}>
                              <button
                                type="button"
                                onClick={() => {
                                  if (isSelectedForReply) {
                                    setReplyTarget(null)
                                    setReplyText("")
                                  } else {
                                    setReplyTarget({ commentId: comm._id, name: commenterName })
                                    setReplyText("")
                                  }
                                }}
                                style={{
                                  background: "none",
                                  border: "none",
                                  padding: 0,
                                  fontSize: "0.78rem",
                                  fontWeight: 600,
                                  color: isSelectedForReply ? "#0a66c2" : "#475569",
                                  cursor: "pointer",
                                }}
                              >
                                Reply
                              </button>
                            </div>
                          </div>
                        </div>
                      )
                    })
                  ) : (
                    <p className={styles.noCommentsText}>No comments yet. Be the first to comment!</p>
                  )}
                </div>
              </div>
            </div>
          )}
        </DashboardLayout>
      </UserLayout>
    )
  }

  return (
    <UserLayout>
      <DashboardLayout>
        <h2>Loading...</h2>
      </DashboardLayout>
    </UserLayout>
  )
}