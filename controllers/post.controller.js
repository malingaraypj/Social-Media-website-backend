const catchAsync = require("../utils/catchAsync");

exports.createPost = catchAsync(async (req, res, next) => {
  const postDetails = req.body;

  const post = await postService.createPost(postDetails);

  res.status(201).json({
    status: "success",
    post,
  });
});
