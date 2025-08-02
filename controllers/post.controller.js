const AppError = require("../utils/appError");
const catchAsync = require("../utils/catchAsync");
const postService = require("./../services/post.services");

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

exports.getAllPosts = catchAsync(async (req, res, next) => {
  const posts = await postService.getAllPosts(req);

  res.status(200).json({
    status: "success",
    length: posts.length,
    data: posts,
  });
});

exports.getPost = catchAsync(async (req, res, next) => {
  const post_id = req.params.post_id;

  const post = await postService.getPost(post_id);

  res.status(200).json({
    status: "success",
    data: post,
  });
});

exports.getMyPosts = catchAsync(async (req, res, next) => {
  const user_id = req.user._id;

  const posts = await postService.getMyPosts(user_id, req);

  res.status(200).json({
    status: "success",
    length: posts.length,
    data: posts,
  });
});

exports.getPostReplies = catchAsync(async (req, res, next) => {
  const post_id = req.params.post_id;
  const replies = await postService.getPostReplies(post_id);

  res.status(200).json({
    status: "success",
    length: replies.length,
    data: replies,
  });
});

exports.getTrendingPosts = catchAsync(async (req, res, next) => {
  const trendingPosts = await postService.getTrendingPosts();

  res.status(200).json({
    status: "success",
    length: trendingPosts.length,
    data: trendingPosts,
  });
});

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

exports.likePost = catchAsync(async (req, res, next) => {
  const post_id = req.params.post_id;
  const user_id = req.user._id;

  const result = await postService.likePost(post_id, user_id);

  res.status(200).json({
    result,
  });
});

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
// to delete posts of all user
exports.deleteAllPosts = catchAsync(async (req, res, next) => {
  const result = await postService.deleteAllPosts(req.user._id);

  if (result.success) {
    res.status(200).json({
      status: "success",
      deletedCount: result.deletedCount,
      message: "All posts deleted successfully",
    });
  } else {
    res.status(400).json({
      status: "error",
      message: "Failed to delete posts",
    });
  }
});

exports.deleteMyPosts = catchAsync(async (req, res, next) => {
  const result = await postService.deleteMyPosts(req.user._id);

  if (result.success) {
    res.status(200).json({
      status: "success",
      deletedCount: result.length,
      message: "All posts deleted successfully",
    });
  } else {
    res.status(400).json({
      status: "error",
      message: "Failed to delete posts",
    });
  }
});

exports.deleteMyPost = catchAsync(async (req, res, next) => {
  const user_id = req.user._id;
  const post_id = req.params.post_id;
  const result = await postService.deleteMyPost(user_id, post_id);

  if (result.success) {
    res.status(200).json({
      status: "success",
      message: result.message,
    });
  } else {
    throw new AppError("Error while deleting the post", 400);
  }
});

exports.deletePost = catchAsync(async (req, res, next) => {
  const post_id = req.params.post_id;

  const result = await postService.deletePost(post_id);

  if (result.success) {
    res.status(200).json({
      status: "success",
      message: result.message,
    });
  } else {
    next(new AppError("Error while deleting the post", 400));
  }
});

// handling the following and followers methods
exports.getFollowingPosts = catchAsync(async (req, res, next) => {
  const user_id = req.user._id;

  const posts = await postService.getFollowingPosts(user_id);

  res.status(200).json({
    status: "success",
    length: posts.length,
    data: posts,
  });
});

exports.startFollowing = catchAsync(async (req, res, next) => {
  const user_id = req.user._id;
  const account_id = req.params.id;

  const user = await postService.startsFollowing(user_id, account_id);

  res.status(200).json({
    status: "success",
    message: `you started following ${account_id}`,
    data: user,
  });
});
