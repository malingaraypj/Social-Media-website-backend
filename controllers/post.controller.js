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
  const { content, visibility, retweet_post } = req.body;
  const user_id = req.user._id;
  const file = req.file;

  const post = await postService.createPost(
    content,
    file,
    visibility,
    retweet_post,
    user_id
  );

  res.status(201).json({
    status: "success",
    post,
  });
});

// Reply to a post
exports.replyPost = catchAsync(async (req, res, next) => {
  const parent_post_id = req.params.parent_post_id;
  const replyDetails = req.body;
  const user_id = req.user._id;

  const post = await postService.replyPost(
    parent_post_id,
    replyDetails,
    user_id
  );

  res.status(200).json({
    status: "success",
    data: post,
  });
});

// Like / Unlike a post
exports.likePost = catchAsync(async (req, res, next) => {
  const post_id = req.params.post_id;
  const user_id = req.user._id;

  const result = await postService.likePost(post_id, user_id);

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

// Get my own posts
exports.getMyPosts = catchAsync(async (req, res, next) => {
  const user_id = req.user._id;
  const posts = await postService.getMyPosts(user_id, req);

  res.status(200).json({
    status: "success",
    length: posts.length,
    data: posts,
  });
});

// Get replies for a post
exports.getPostReplies = catchAsync(async (req, res, next) => {
  const post_id = req.params.post_id;
  const replies = await postService.getPostReplies(post_id);

  res.status(200).json({
    status: "success",
    length: replies.length,
    data: replies,
  });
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
    defaultFilter: { user: { $in: user.followings } },
  });

  return factory(req, res, next);
};

// get trending hashtags
exports.getTrendingHashtags = catchAsync(async (req, res, next) => {
  const limits = req.query.limit || 10;
  const tags = await postService.getTrendingHashTags(limits);

  res.status(200).json({
    status: "success",
    data: tags,
  });
});

exports.getSuggestionsToFollow = catchAsync(async (req, res, next) => {
  const user_id = req.user._id;
  const limit = req.query.limit || 10;

  const suggestions = await postService.suggestToFollow(user_id, limit);

  res.status(200).json({
    status: "success",
    data: suggestions,
  });
});

//  Follow Management
// Start following a user
exports.startFollowing = catchAsync(async (req, res, next) => {
  const user_id = req.user._id;
  const account_id = req.params.id;

  const user = await postService.startsFollowing(user_id, account_id);

  res.status(200).json({
    status: "success",
    message: `You started following ${account_id}`,
    data: user,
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
