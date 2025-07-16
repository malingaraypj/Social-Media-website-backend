const catchAsync = require("../utils/catchAsync");
const postService = require("./../services/post.services")

/**
 *  @function createPost
 *  @description Create a new post with only data available at the time of post creation by user.
 */

exports.createPost = catchAsync(async (req, res, next) => {
  const postDetails = req.body;
  const user_id = req.user._id;
  const post = await postService.createPost(postDetails,user_id);

  res.status(201).json({
    status: "success",
    post,
  });
});

exports.getAllPosts = catchAsync(async (req,res,next) =>{

  const posts = await postService.getAllPosts()

  res.status(200).json({
    status:"success",
    length:posts.length,
    posts,
  })
})