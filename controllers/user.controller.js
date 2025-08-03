const catchAsync = require("../utils/catchAsync");
const userService = require("../services/user.services");

exports.signup = catchAsync(async (req, res, next) => {
  const userData = req.body;
  const user = await userService.createUser(userData);

  res.status(201).json({
    status: "success",
    user,
  });
});

exports.getAllUser = catchAsync(async (req, res, next) => {
  const users = await userService.getAllUsers();

  res.status(200).json({
    status: "success",
    results: users.length,
    users,
  });
});

exports.getUserById = catchAsync(async (req, res, next) => {
  const userId = req.params.userId;

  const user = await userService.getUserById(userId);
  res.status(200).json({
    status: "success",
    user,
  });
});

exports.getMe = catchAsync(async (req, res, next) => {
  const user_id = req.user._id;

  const user = await userService.getUserById(user_id);

  res.status(200).json({
    status: "success",
    data: user,
  });
});
