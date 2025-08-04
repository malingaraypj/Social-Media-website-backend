const Post = require("./../models/post.model");
const AppError = require("../utils/appError");
const User = require("../models/user.model");
const ApiFeatures = require("./../utils/api_features");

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

//  Post Creation & Interaction (CRUD)

// Create a new post
exports.createPost = async (
  content,
  file,
  visibility,
  retweet_post,
  user_id
) => {
  if (!content && !file)
    throw new AppError("Content or media is required", 400);

  // Prepare media array
  const media = [];
  if (file) {
    const type = file.mimetype.startsWith("image")
      ? "image"
      : file.mimetype.startsWith("video")
      ? "video"
      : "gif";

    media.push({ url: file.path, type });
  }

  const hashtags = extractedHashtags(content || "");
  const mentions = await extractMentions(content || "");

  const user = await User.findById(user_id);

  const post = await Post.create({
    user_id: user_id,
    user_name: user.username,
    content,
    media,
    hashtags,
    mentions,
    visibility: visibility || "public",
    parent_post: retweet_post || null,
  });

  if (!post) throw new AppError("Post creation failed", 500);

  // Push to user's posts array
  await User.findByIdAndUpdate(
    user_id,
    { $push: { posts: post._id } },
    { new: true }
  );

  return post;
};

// Reply to a post
exports.replyPost = async (parent_post_id, replyDetails, user_id) => {
  const { content, media } = replyDetails;
  const hashtags = extractedHashtags(content);
  const mentions = await extractMentions(content);

  const post = await Post.create({
    user: user_id,
    content,
    media: media ?? [],
    hashtags,
    mentions,
    visibility: replyDetails.visibility ?? "public",
    parent_post: parent_post_id,
  });

  if (!post) throw new AppError("Post creation failed", 500);

  // Update parent post's replies
  await Post.findByIdAndUpdate(parent_post_id, {
    $push: { replies: post._id },
  });

  return post;
};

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

// Like / Unlike a post
exports.likePost = async (post_id, user_id) => {
  if (!post_id || !user_id)
    throw new AppError("Post id or user id is missing", 400);

  const post = await Post.findById(post_id);
  if (!post) throw new AppError("Post not found", 404);

  if (post.likes.includes(user_id)) {
    await Post.findByIdAndUpdate(post_id, { $pull: { likes: user_id } });
    return { success: true, message: "Post unliked successfully" };
  } else {
    await Post.findByIdAndUpdate(post_id, { $push: { likes: user_id } });
    return { success: true, message: "Post liked successfully" };
  }
};

//  Post Retrieval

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

  await post.populate("user parent_post mentions");
  await post.populate({ path: "replies", populate: { path: "user" } });
  await post.populate({ path: "retweets", populate: { path: "user" } });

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

// Get logged-in user's posts with filters
exports.getMyPosts = async (user_id, req) => {
  const features = new ApiFeatures(Post.find({ user: user_id }), req.query)
    .filter()
    .sort()
    .limitFields()
    .paginate();

  return await features.query;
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

  const posts = await ApiFeatures.query;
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

  if (trendingPosts.length === 0)
    throw new AppError("No trending posts found", 404);

  return trendingPosts;
};

// Get trending hashtags
exports.getTrendingHashTags = async (limit) => {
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

  if (!trendingHashtags || trendingHashtags.length == 0) {
    throw new AppError("There are not hashtags available");
  }
  return trendingHashtags;
};

// suggest loggedIn user to follow other users
exports.suggestToFollow = async (user_id, limit) => {
  if (!user_id) throw new AppError("please provide userId");

  // 1. Get the logged in user's followings list
  const me = await User.findById(user_id).select("followings");
  if (!me) throw new AppError("User not found", 404);

  const myFollowings = me.followings || [];

  // aggregate suggestions
  const suggestions = User.aggregate([
    { $match: { _id: { $in: myFollowings } } }, // only considering the people user follow
    { $unwind: "$followings" }, // unwind the following
    {
      $group: {
        _id: "$followings",
        count: { $sum: 1 }, // counts how many mutuals follow them
      },
    },
    {
      $match: {
        _id: { $nin: [...myFollowings, user_id] }, // exclude user and others whom he already follow
      },
    },
    { $sort: { count: -1 } },
    { $limit: limit },
    {
      $lookup: {
        from: "users",
        localField: "_id",
        foreignField: "_id",
        as: "user",
      },
    },
    { $unwind: "$user" },
    {
      $project: {
        _id: 0,
        userId: "$_id",
        username: "$user.username",
        mutualCount: "$count",
      },
    },
  ]);

  return suggestions;
};

//   Follow Management
exports.startsFollowing = async (user_id, account_id) => {
  if (!account_id) throw new AppError("Provide the account id to follow", 400);
  if (user_id === account_id)
    throw new AppError("You cannot follow yourself", 400);

  // Update both users
  const updatedUser = await User.findByIdAndUpdate(
    user_id,
    { $addToSet: { followings: account_id } },
    { new: true }
  );

  await User.findByIdAndUpdate(
    account_id,
    { $addToSet: { followers: user_id } },
    { new: true }
  );

  return updatedUser;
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
