import User from "../models/user.model.js";
import Post from "../models/posts.model.js";
import Comment from "../models/comments.model.js";
import Profile from "../models/profile.model.js";
import { createNotification } from "../utils/createNotification.js";

export const activecheck = async (req, res) => {
  return res.status(200).json({ message: "RUNNING" });
};

export const createPost = async (req, res) => {
  try {
    const { token, body } = req.body || {};

    if (!token) {
      return res.status(400).json({ message: "Token is required" });
    }

    const user = await User.findOne({ token }).select("_id name");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const post = new Post({
      userId: user._id,
      body: body || "",
      media: req.file ? req.file.filename : "",
      filetype: req.file ? req.file.mimetype.split("/")[1] : "",
      likes: [],
    });

    await post.save();

    // Notify accepted connections about the new post
    const authorProfile = await Profile.findOne({ userId: user._id }).select("connections");
    const connectionIds = authorProfile?.connections || [];

    if (connectionIds.length > 0) {
      await Promise.all(
        connectionIds.map((connUserId) =>
          createNotification({
            recipientId: connUserId,
            senderId: user._id,
            type: "NEW_POST",
            title: "New Post from Connection",
            message: `${user.name} published a new post.`,
            link: `/dashboard?postId=${post._id}`,
          })
        )
      );
    }

    return res.status(201).json({ message: "Post created successfully", post });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const getAllPosts = async (req, res) => {
  try {
    const posts = await Post.find()
      .populate("userId", "name username email profilepicture")
      .populate("comments") // 👈 Populates virtual comment count
      .sort({ createdAt: -1 });

    const userIds = posts.map((p) => p.userId?._id).filter(Boolean);
    const profiles = await Profile.find({ userId: { $in: userIds } });
    const profileMap = new Map(profiles.map((prof) => [String(prof.userId), prof]));

    const enrichedPosts = posts.map((post) => {
      const obj = post.toObject();
      const prof = obj.userId?._id ? profileMap.get(String(obj.userId._id)) : null;
      return {
        ...obj,
        userProfile: prof || null,
      };
    });

    return res.json({ posts: enrichedPosts });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const deletePost = async (req, res) => {
  const { token, post_id } = req.body || {};

  try {
    if (!token || !post_id) {
      return res.status(400).json({ message: "Token and post_id are required" });
    }

    const user = await User.findOne({ token }).select("_id");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const post = await Post.findOne({ _id: post_id });
    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    if (post.userId.toString() !== user._id.toString()) {
      return res.status(401).json({ message: "Unauthorized to delete this post" });
    }

    await Post.deleteOne({ _id: post_id });
    return res.status(200).json({ message: "Post deleted successfully" });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const commentPost = async (req, res) => {
  const { token, post_id, commentBody, parentCommentId } = req.body || {};

  try {
    if (!token || !post_id || !commentBody) {
      return res.status(400).json({ message: "All fields are required" });
    }

    const user = await User.findOne({ token }).select("_id name");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const post = await Post.findOne({ _id: post_id });
    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    const comment = new Comment({
      userId: user._id,
      postId: post._id,
      body: commentBody, // 👈 Matches body in CommentSchema
      comment: commentBody, // 👈 Covers both frontend expectations
    });

    await comment.save();

    let parentComment = null;
    if (parentCommentId) {
      parentComment = await Comment.findById(parentCommentId).select("userId");
    }

    const isReply = Boolean(parentComment && parentComment.userId);
    const postLink = `/dashboard?postId=${post._id}&openComments=1`;

    if (isReply) {
      await createNotification({
        recipientId: parentComment.userId,
        senderId: user._id,
        type: "POST_COMMENT",
        title: "New Reply",
        message: `${user.name} replied to your comment: "${commentBody.slice(0, 50)}"`,
        link: postLink,
      });
    }

    if (!isReply || String(post.userId) !== String(parentComment.userId)) {
      await createNotification({
        recipientId: post.userId,
        senderId: user._id,
        type: "POST_COMMENT",
        title: isReply ? "New Reply on Your Post" : "New Comment",
        message: isReply
          ? `${user.name} replied to a comment on your post: "${commentBody.slice(0, 50)}"`
          : `${user.name} commented on your post: "${commentBody.slice(0, 50)}"`,
        link: postLink,
      });
    }

    return res.status(201).json({ message: "Comment created successfully", comment });
  } catch (error) {
    console.error("Backend commentPost crash:", error);
    return res.status(500).json({ message: error.message });
  }
};

export const getCommentsByPost = async (req, res) => {
  const { post_id } = req.query;

  try {
    if (!post_id) {
      return res.status(400).json({ message: "post_id query parameter is required" });
    }

    const comments = await Comment.find({ postId: post_id })
      .populate("userId", "name username email profilepicture")
      .sort({ createdAt: -1 });

    const userIds = comments.map((c) => c.userId?._id).filter(Boolean);
    const profiles = await Profile.find({ userId: { $in: userIds } });
    const profileMap = new Map(profiles.map((prof) => [String(prof.userId), prof]));

    const enrichedComments = comments.map((comm) => {
      const obj = comm.toObject();
      const prof = obj.userId?._id ? profileMap.get(String(obj.userId._id)) : null;
      return {
        ...obj,
        userProfile: prof || null,
      };
    });

    return res.json({ comments: enrichedComments });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const deleteComment = async (req, res) => {
  const { token, comment_id } = req.body || {};

  try {
    const user = await User.findOne({ token }).select("_id");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const comment = await Comment.findOne({ _id: comment_id });
    if (!comment) {
      return res.status(404).json({ message: "Comment not found" });
    }

    if (comment.userId.toString() !== user._id.toString()) {
      return res.status(401).json({ message: "Unauthorized to delete this comment" });
    }

    await Comment.deleteOne({ _id: comment_id });
    return res.json({ message: "Comment deleted successfully" });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const incrementLikes = async (req, res) => {
  const { token, post_id } = req.body || {};

  try {
    if (!token || !post_id) {
      return res.status(400).json({ message: "Token and post_id are required" });
    }

    const user = await User.findOne({ token }).select("_id name");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Check if the user has already liked this post
    const existingPost = await Post.findOne({ _id: post_id, likes: user._id });

    let updatedPost;
    let isLiked = false;

    if (existingPost) {
      // Unlike: atomically remove the user's ID
      updatedPost = await Post.findByIdAndUpdate(
        post_id,
        { $pull: { likes: user._id } },
        { returnDocument: "after" }
      );
      isLiked = false;
    } else {
      // Like: atomically insert the user's ID
      updatedPost = await Post.findByIdAndUpdate(
        post_id,
        { $addToSet: { likes: user._id } },
        { returnDocument: "after" }
      );
      isLiked = true;
    }

    if (!updatedPost) {
      return res.status(404).json({ message: "Post not found" });
    }

    if (isLiked) {
      await createNotification({
        recipientId: updatedPost.userId,
        senderId: user._id,
        type: "POST_LIKE",
        title: "New Like",
        message: `${user.name} liked your post.`,
        link: `/dashboard?postId=${updatedPost._id}`,
      });
    }

    return res.status(200).json({
      message: isLiked ? "Post liked" : "Post unliked",
      likesCount: updatedPost.likes.length,
      likes: updatedPost.likes,
    });
  } catch (error) {
    console.error("Backend incrementLikes crash:", error);
    return res.status(500).json({ message: error.message });
  }
};

export const sharePost = async (req, res) => {
  const { token, post_id, body } = req.body || {};

  try {
    if (!token || !post_id) {
      return res.status(400).json({ message: "Token and post_id are required" });
    }

    const user = await User.findOne({ token }).select("_id name");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const originalPost = await Post.findById(post_id);
    if (!originalPost) {
      return res.status(404).json({ message: "Original post not found" });
    }

    const sharedPost = new Post({
      userId: user._id,
      body: body || originalPost.body || "",
      media: originalPost.media || "",
      filetype: originalPost.filetype || "",
      likes: [],
    });

    await sharedPost.save();

    await createNotification({
      recipientId: originalPost.userId,
      senderId: user._id,
      type: "POST_SHARE",
      title: "Post Shared",
      message: `${user.name} shared your post.`,
      link: `/dashboard?postId=${originalPost._id}`,
    });

    return res.status(201).json({
      message: "Post shared successfully",
      post: sharedPost,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};