const AppError = require("../utils/appError");
const catchAsync = require("../utils/catchAsync");
const postService = require("./../services/post.services");
const Factory = require("./../factory/factory");

//importing the models
const User = require("../models/user.model");
const Post = require("../models/post.model");

// Post Creation & Interaction
// Create a new post
exports.createPost = catchAsync(async (req, res, next) => {
  const { content, categories } = req.body;
  const user_id = req.user._id;
  const images = req.files && req.files["image"] ? req.files["image"] : null;
  const videos = req.files && req.files["video"] ? req.files["video"] : null;
  const host = req.protocol + "://" + req.get("host");

  const post = await postService.createPost(
    content,
    categories,
    host,
    images,
    videos,
    user_id
  );

  res.status(201).json({
    status: "success",
    data: post,
  });
});
// Reply to a post
exports.replyPost = catchAsync(async (req, res, next) => {
  const parent_post_id = req.params.parent_post_id;
  const { content } = req.body;

  const images = req.files["image"];
  const videos = req.files["video"];
  const host = req.protocol + "://" + req.get("host");

  const user_id = req.user._id;

  const post = await postService.replyPost(
    parent_post_id,
    content,
    host,
    images,
    videos,
    user_id
  );

  res.status(200).json({
    status: "success",
    data: post,
  });
});

// Like
exports.likePost = catchAsync(async (req, res, next) => {
  const post_id = req.params.post_id;
  const user_id = req.user._id;

  const post = await Post.findById(post_id);
  const isLiked = post.likes.includes(user_id);

  let result;
  if (isLiked) {
    result = await postService.unlikePost(post_id, user_id);
  } else {
    result = await postService.likePost(post_id, user_id);
  }

  res.status(200).json({ result });
});

// Unlike a post
exports.unlikePost = catchAsync(async (req, res, next) => {
  const post_id = req.params.post_id;
  const user_id = req.user._id;

  const result = await postService.unlikePost(post_id, user_id);

  res.status(200).json({ result });
});

// Retweet a post
exports.retweetPost = catchAsync(async (req, res, next) => {
  const post_id = req.params.post_id;
  const user_id = req.user._id;

  const result = await postService.retweetPost(post_id, user_id);

  res.status(200).json({
    status: "success",
    message: result.message,
    data: result.retweet,
  });
});

// save a post
exports.savePost = catchAsync(async (req, res, next) => {
  const user_id = req.user._id;
  const { post_id } = req.params;

  const posts = await postService.savePost(user_id, post_id);

  res.status(200).json({
    status: "success",
    data: posts,
  });
});

// unsave a post
exports.unsavePost = catchAsync(async (req, res, next) => {
  const user_id = req.user._id;
  const { post_id } = req.params;

  const post = await postService.unsavePost(user_id, post_id);

  res.status(200).json({
    status: "success",
    data: post,
  });
});

// sharing a post with multiple users
exports.sharePostToMany = catchAsync(async (req, res, next) => {
  const post_id = req.params.postId;
  const user_id = req.user._id;
  const { users } = req.body;

  const post = await postService.sharePostToMany(post_id, user_id, users);

  res.status(201).json({
    status: "success",
    data: post,
  });
});

//  Post Retrieval

// Get all posts
exports.getAllPosts = catchAsync(async (req, res, next) => {
  const posts = await postService.getAllPosts(req);

  res.status(200).json({
    status: "success",
    length: posts.length,
    data: posts,
  });
});

// get all posts by category
exports.getPostsByCategory = catchAsync(async (req, res, next) => {
  const { categories } = req.query;

  const factory = Factory.getAllFactory(Post, {
    defaultFilter: { categories: { $elemMatch: { $in: categories } } },
  });

  return factory(req, res, next);
});

// Get single post by ID
exports.getPost = catchAsync(async (req, res, next) => {
  const post_id = req.params.post_id;
  const post = await postService.getPost(post_id);

  res.status(200).json({
    status: "success",
    data: post,
  });
});

// Get a user's posts
exports.getUserPosts = catchAsync(async (req, res, next) => {
  const user_id = req.params.user_id;
  const posts = await postService.getUserPosts(user_id);

  res.status(200).json({
    status: "success",
    length: posts.length,
    data: posts,
  });
});

// get user bookmarked posts
exports.getUserBookMarks = catchAsync(async (req, res, next) => {
  const user_id = req.user._id;

  // get the id's of posts bookmarked by user
  const user = await User.findById(user_id);

  if (!user) throw new AppError("user doesn't exist", 400);

  const postsIDs = user.savedPosts.map((item) => item.post_id);
  const factory = Factory.getAllFactory(Post, {
    defaultFilter: { _id: { $in: postsIDs } },
  });

  return factory(req, res, next);
});
// Get all posts liked by loggedIn user
exports.getLikedPosts = catchAsync(async (req, res, next) => {
  const user_id = req.user._id;

  const user = await User.findById(user_id);
  // extract ids of posts liked by user
  const postIDs = user.likedPosts.map((item) => item.post_id);

  const factory = Factory.getAllFactory(Post, {
    defaultFilter: { _id: { $in: postIDs } },
  });

  return factory(req, res, next);
});

// Get my own posts
exports.getMyPosts = catchAsync(async (req, res, next) => {
  const user_id = req.user._id;

  const factory = Factory.getAllFactory(Post, {
    defaultFilter: { user_id: user_id },
  });

  return factory(req, res, next);
});

// Get replies for a post
exports.getPostReplies = catchAsync(async (req, res, next) => {
  const post_id = req.params.post_id;

  const parentPost = await Post.findById(post_id);

  const factory = Factory.getAllFactory(Post, {
    defaultFilter: { _id: { $in: parentPost.replies } },
  });

  return factory(req, res, next);
});

// Get trending posts
exports.getTrendingPosts = catchAsync(async (req, res, next) => {
  const trendingPosts = await postService.getTrendingPosts();

  res.status(200).json({
    status: "success",
    length: trendingPosts.length,
    data: trendingPosts,
  });
});

// Get posts of users I follow
exports.getFollowingPosts = async (req, res, next) => {
  // 1. get the current user
  const user = await User.findById(req.user._id).select("followings").lean();

  // 2. get all posts with filters
  const factory = Factory.getAllFactory(Post, {
    defaultFilter: { user_id: { $in: user.followings } },
  });

  return factory(req, res, next);
};

// get trending hashtags
exports.getTrendingHashtags = catchAsync(async (req, res, next) => {
  const limits = req.query.limit || 5;
  const tags = await postService.getTrendingHashTags(limits);

  res.status(200).json({
    status: "success",
    data: tags,
  });
});

// Post Deletion

// Delete all posts (Admin)
exports.deleteAllPosts = catchAsync(async (req, res, next) => {
  const result = await postService.deleteAllPosts(req.user._id);

  res.status(result.success ? 200 : 400).json({
    status: result.success ? "success" : "error",
    deletedCount: result.deletedCount,
    message: result.success
      ? "All posts deleted successfully"
      : "Failed to delete posts",
  });
});

// Delete all my posts
exports.deleteMyPosts = catchAsync(async (req, res, next) => {
  const result = await postService.deleteMyPosts(req.user._id);

  res.status(result.success ? 200 : 400).json({
    status: result.success ? "success" : "error",
    deletedCount: result.deletedCount,
    message: result.success
      ? "All posts deleted successfully"
      : "Failed to delete posts",
  });
});

// Delete my single post
exports.deleteMyPost = catchAsync(async (req, res, next) => {
  const user_id = req.user._id;
  const post_id = req.params.post_id;
  const result = await postService.deleteMyPost(user_id, post_id);

  if (!result.success) throw new AppError("Error while deleting the post", 400);

  res.status(200).json({
    status: "success",
    message: result.message,
  });
});

// Delete any post by ID
exports.deletePost = catchAsync(async (req, res, next) => {
  const post_id = req.params.post_id;
  const result = await postService.deletePost(post_id);

  if (!result.success) throw new AppError("Error while deleting the post", 400);

  res.status(200).json({
    status: "success",
    message: result.message,
  });
});
