const catchAsync = require("../utils/catchAsync");
const postService = require("./../services/post.services")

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

  const posts = await postService.getAllPosts(req)

  res.status(200).json({
    status:"success",
    length:posts.length,
    data: posts,
  })
})

exports.getPost = catchAsync(async (req,res,next) =>{
  const post_id = req.params.post_id;

  const post = await postService.getPost(post_id);

  res.status(200).json({
    status:"success",
    data: post,
  })
})

exports.getMyPosts = catchAsync(async (req,res,next) =>{
  const user_id = req.user._id;

  const posts = await postService.getMyPosts(user_id,req);

  res.status(200).json({
    status:"success",
    length:posts.length,
    data: posts,
  })
})

exports.replyPost = catchAsync(async (req,res,next) =>{
  const parent_post_id = req.params.parent_post_id;
  const replyDetails = req.body;
  const user_id = req.user._id;

  const post = await postService.replyPost(parent_post_id,replyDetails,user_id);

  res.status(200).json({
    status:"success",
    data:post,
  })
})

exports.likePost = catchAsync(async (req, res, next) =>{
  const post_id = req.params.post_id;
  const user_id = req.user._id;

  const result = await postService.likePost(post_id,user_id);

  res.status(200).json({
    result,
  })
})

// to delete posts of all user
exports.deleteAllPosts = catchAsync(async (req,res,next)=>{
  const result = await postService.deleteAllPosts(req.user._id);

  if(result.success){
    res.status(200).json({
      status:"success",
      deletedCount: result.deletedCount,
      message:"All posts deleted successfully",
    })
  }else{
    res.status(400).json({
      status:"error",
      message:"Failed to delete posts",
    })
  }
})

exports.deleteMyPosts = catchAsync(async (req, res, next)=>{
  const result = await postService.deleteMyPosts(req.user._id);

  if(result.success){
    res.status(200).json({
      status:"success",
      deletedCount: result.length,
      message:"All posts deleted successfully",
    })
  }else{
    res.status(400).json({
      status:"error",
      message:"Failed to delete posts",
    })
  }
})