const Post = require("./../models/post.model");
const AppError = require("../utils/appError");
const User = require("../models/user.model");
const ApiFeatures = require("./../utils/api_features");
const mongoose = require("mongoose");

// Helper functions to extract hashtags and mentions
function extractedHashtags(content) {
  const extractedHashtags = content.match(/#[a-zA-Z0-9_]+/g) || [];
  return extractedHashtags.map((tag) => tag.slice(1)); // Remove #
}

async function extractMentions(content) {
  const extractedMentions = content.match(/@[a-zA-Z0-9_]+/g) || [];
  const mentioned_users_name = extractedMentions.map((mention) =>
    mention.slice(1)
  ); // remove @

  const mentioned_users = await Promise.all(
    mentioned_users_name.map(async (username) => {
      const user = await User.findOne({ username });
      if (!user)
        throw new AppError(`Mentioned user @${username} does not exist`, 400);
      return user._id;
    })
  );

  return mentioned_users;
}

const encodeUrl = (url) => {
  return encodeURIComponent(url);
};

// Create a new post
exports.createPost = async (
  content,
  categories,
  host,
  images = [],
  videos = [],
  user_id,
  type
) => {
  if (!content && !(images || videos))
    throw new AppError("Content or media is required", 400);

  if (!categories) categories = ["general"];

  // Prepare media array
  const media = [];
  if (images && images.length > 0) {
    images.map((image) => {
      const safeFilename = encodeUrl(image.filename); // escape spaces
      const fileUrl = `${host}/uploads/images/${safeFilename}`;
      media.push({
        url: fileUrl,
        type: image.mimetype.startsWith("image") ? "image" : null,
      });
    });
  }

  if (videos) {
    videos.map((video) => {
      media.push({
        url: `uploads/videos/${video.filename}`,
        type: video.mimetype.startsWith("video") ? "video" : null,
      });
    });
  }

  const hashtags = extractedHashtags(content || "");
  const mentions = await extractMentions(content || "");

  const user = await User.findById(user_id);

  const post = await Post.create({
    user_id: user_id,
    user_name: user.username,
    content,
    media,
    categories,
    hashtags,
    mentions,
    is_reply: type === "reply",
    visibility: "public",
    parent_post: null,
  });

  if (!post) throw new AppError("Post creation failed", 500);

  // Push to user's posts array
  await User.findByIdAndUpdate(
    user_id,
    { $push: { posts: post._id } },
    { new: true, runValidators: true }
  );

  return post;
};

// Reply to a post
exports.replyPost = async (
  parent_post_id,
  categories,
  content,
  host,
  images,
  videos,
  user_id
) => {
  const post = await this.createPost(
    content,
    categories,
    host,
    images,
    videos,
    user_id,
    "reply"
  );

  // update parent post's reply list
  const updatedPost = await Post.findByIdAndUpdate(
    parent_post_id,
    { $push: { replies: post._id } },
    { new: true, runValidators: true }
  );

  return updatedPost;
};

// user interactions

// Retweet a post
exports.retweetPost = async (post_id, user_id) => {
  if (!post_id || !user_id)
    throw new AppError("Post id or user id is missing", 400);

  const originalPost = await Post.findById(post_id);
  if (!originalPost) throw new AppError("Post not found", 404);

  // Check if already retweeted
  const existingRetweet = await Post.findOne({
    user: user_id,
    parent_post: post_id,
  });
  if (existingRetweet) {
    await Post.findByIdAndDelete(existingRetweet._id);
    await Post.findByIdAndUpdate(post_id, {
      $pull: { retweets: existingRetweet._id },
    });
    return { success: true, message: "Retweet removed successfully" };
  }

  // Create new retweet
  const retweet = await Post.create({
    user: user_id,
    content: originalPost.content,
    media: originalPost.media,
    hashtags: originalPost.hashtags,
    mentions: originalPost.mentions,
    visibility: originalPost.visibility,
    parent_post: post_id,
  });

  await Post.findByIdAndUpdate(post_id, { $push: { retweets: retweet._id } });

  return { success: true, message: "Post retweeted successfully", retweet };
};

// Like a post
exports.likePost = async (post_id, user_id) => {
  if (!post_id || !user_id)
    throw new AppError("Post id or user id is missing", 400);

  const post = await Post.findById(post_id);
  if (!post) throw new AppError("Post not found", 404);

  if (post.likes.includes(user_id)) {
    throw new AppError("You have already liked this post", 400);
  }
  // update post and user
  await User.findByIdAndUpdate(
    user_id,
    {
      $addToSet: { likedPosts: { post_id: post._id } },
    },
    {
      runValidators: true,
    }
  );

  const updatedPost = await Post.findByIdAndUpdate(
    post_id,
    {
      $addToSet: { likes: user_id },
    },
    {
      runValidators: true,
    }
  );

  return {
    success: true,
    message: "Post liked successfully",
    data: updatedPost,
  };
};

// unlike a post
exports.unlikePost = async (post_id, user_id) => {
  if (!post_id || !user_id) {
    throw new AppError("Post id or user id is missing", 400);
  }

  const user = await User.findById(user_id);
  if (!user) throw new AppError("User not found", 404);

  if (!user.likedPosts.some((like) => like.post_id.toString() === post_id)) {
    throw new AppError("You have not liked this post", 400);
  }

  // update post and user
  await User.findByIdAndUpdate(user_id, {
    $pull: { likedPosts: { post_id: post_id } },
  });

  const updatedPost = await Post.findByIdAndUpdate(post_id, {
    $pull: { likes: user_id },
  });

  return {
    success: true,
    message: "Post unliked successfully",
    data: updatedPost,
  };
};

// save a post
exports.savePost = async (user_id, post_id) => {
  if (!user_id || !post_id)
    throw new AppError("userid or postid is missing", 400);

  const userObjectId = new mongoose.Types.ObjectId(user_id);
  const postObjectId = new mongoose.Types.ObjectId(post_id);

  // update post
  const post = await Post.findByIdAndUpdate(
    postObjectId,
    { $addToSet: { savedBy: userObjectId } },
    { new: true, runValidators: true }
  );

  if (!post) throw new AppError("Post doesn't exist", 404);

  // update user
  const user = await User.findByIdAndUpdate(
    userObjectId,
    { $addToSet: { savedPosts: { post_id: postObjectId } } },
    { new: true, runValidators: true, projection: { savedPosts: 1 } }
  );

  if (!user) throw new AppError("User not found", 404);

  return user.savedPosts;
};

exports.unsavePost = async (user_id, post_id) => {
  if (!user_id || !post_id) {
    throw new AppError("Both user_id and post_id are required", 400);
  }

  const postObjectId = mongoose.Types.ObjectId.createFromHexString(post_id);

  // Check if post exists first
  const post = await Post.findById(postObjectId);
  if (!post) throw new AppError("Post not found", 404);

  // Check if user exists
  const user = await User.findById(user_id);
  if (!user) throw new AppError("User not found", 404);

  // Update post's savedBy array
  const updatedPost = await Post.findByIdAndUpdate(
    postObjectId,
    { $pull: { savedBy: user_id } },
    { new: true, runValidators: true }
  );

  // Update user's savedPosts array
  await User.findByIdAndUpdate(
    user_id,
    {
      $pull: {
        savedPosts: { post_id: postObjectId },
      },
    },
    { runValidators: true }
  );

  return updatedPost;
};

// share post to multiple users
exports.sharePostToMany = async (post_id, user_id, users) => {
  // console.log(post_id, user_id, users);
  if (!post_id || !user_id || !users || !Array.isArray(users))
    throw new AppError("Please provide valid inputs");

  if (users.length == 0)
    throw new AppError("Select some users to send the post");

  const postId = mongoose.Types.ObjectId.createFromHexString(post_id);

  // check if post exists are not
  const isPostExist = await Post.exists({ _id: postId });
  if (!isPostExist) throw new AppError("post does not exist");

  // checking if sender exist
  const user = await User.findById(user_id);
  if (!user) throw new AppError("user does not exist");

  const sharedObject = users.map((uid) => ({
    sharedBy: user_id,
    sharedTo: uid,
    sharedAt: new Date(),
  }));

  const updatedPost = await Post.findByIdAndUpdate(
    postId,
    {
      $addToSet: {
        share: sharedObject,
      },
    },
    {
      new: true,
      runValidators: true,
    }
  );

  // update senders sharedposts array
  await User.findByIdAndUpdate(user_id, {
    $addToSet: {
      sharedPosts: {
        post: postId,
        sharedTo: users,
        sharedAt: new Date(),
      },
    },
  });

  // Add the post to each recipient's receivedPosts array
  await User.updateMany(
    { _id: { $in: users } },
    {
      $addToSet: {
        receivedPosts: {
          post: postId,
          sharedBy: user_id,
          receivedAt: new Date(),
        },
      },
    }
  );

  return updatedPost;
};

// Get all posts with filters
exports.getAllPosts = async (req) => {
  const features = new ApiFeatures(Post.find(), req.query)
    .filter()
    .sort()
    .limitFields()
    .paginate();
  return await features.query;
};

// Get a single post with full population
exports.getPost = async (post_id) => {
  const post = await Post.findById(post_id);
  if (!post) throw new AppError("Post not found", 404);

  await post.populate("user_id parent_post mentions");
  await post.populate({ path: "replies", populate: { path: "user_id" } });
  await post.populate({ path: "retweets" });

  return post;
};

// Get replies of a post
exports.getPostReplies = async (post_id) => {
  if (!post_id) throw new AppError("Post id is missing", 400);

  const post = await Post.findById(post_id);
  if (!post) throw new AppError("Post not found", 404);

  await post.populate({ path: "replies", populate: { path: "user" } });
  return post.replies;
};

// Get user's posts
exports.getUserPosts = async (user_id) => {
  if (!user_id) throw new AppError("User id is not provided");

  const posts = await Post.find({ user: user_id }).sort({ createdAt: -1 });
  return posts;
};

exports.getUserBookmarks = async (user_id) => {
  if (!user_id) throw new AppError("User id is not provided");

  // get the id's of posts bookmarked by user
  const user = await User.findById(user_id);

  const postsIDs = user.map((item) => item.savedPosts);

  const posts = await Post.find({ _id: { $in: postsIDs } }).sort({
    createdAt: -1,
  });
  return posts;
};

// Get following users' posts
exports.getFollowingPosts = async (user_id) => {
  const user = await User.findById(user_id).select("followings").lean();
  if (!user || user.followings.length === 0) return [];

  const api_features = new ApiFeatures(
    Post.find({ user: { $in: user.followings } }, req.query)
  )
    .filter()
    .limitFields()
    .paginate()
    .sort();

  const posts = await api_features.query;
  return posts || [];
};

// Get trending posts
exports.getTrendingPosts = async () => {
  const trendingPosts = await Post.aggregate([
    {
      $addFields: {
        engagement: {
          $sum: [
            { $size: "$likes" },
            { $size: "$retweets" },
            { $size: "$replies" },
          ],
        },
      },
    },
    { $sort: { engagement: -1 } },
    { $limit: 10 },
  ]);

  return trendingPosts;
};

// Get trending hashtags
exports.getTrendingHashTags = async (limit) => {
  limit = parseInt(limit);
  const trendingHashtags = await Post.aggregate([
    { $unwind: "$hashtags" },
    {
      $group: {
        _id: { $toLower: "$hashtags" },
        count: { $sum: 1 },
      },
    },
    { $sort: { count: -1 } },
    { $limit: limit },
    {
      $project: {
        hashtag: "$_id",
        count: 1,
      },
    },
  ]);

  return trendingHashtags;
};

//  Post Deletion

// Delete all posts (Admin)
exports.deleteAllPosts = async (user_id) => {
  const user = await User.findById(user_id).select("+role");
  if (!user || user.role !== "admin")
    throw new AppError("Only administrators can perform this action", 403);

  const result = await Post.deleteMany({});
  return { success: true, deletedCount: result.deletedCount };
};

// Delete all my posts
exports.deleteMyPosts = async (user_id) => {
  const result = await Post.deleteMany({ user: user_id });
  return { success: true, deletedCount: result.deletedCount };
};

// Delete my single post
exports.deleteMyPost = async (user_id, post_id) => {
  if (!user_id || !post_id) throw new AppError("Provide valid details", 400);

  const result = await Post.deleteOne({ user: user_id, _id: post_id });
  if (result.deletedCount === 0)
    throw new AppError("Post not found or you don't have permission", 404);

  return { success: true, message: "Post deleted successfully" };
};

// Delete any post (Admin or general)
exports.deletePost = async (post_id) => {
  if (!post_id) throw new AppError("Please provide proper post id to delete");

  const result = await Post.deleteOne({ _id: post_id });
  if (result.deletedCount === 0)
    throw new AppError("Could not find the post with that Id.", 404);

  return { success: true, message: "Post deleted Successfully" };
};
