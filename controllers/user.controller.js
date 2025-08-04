const catchAsync = require("../utils/catchAsync");
const userService = require("../services/user.services");
const userFactory = require("../factory/factory");
const User = require("./../models/user.model");

// get all the users
exports.getAllUsers = userFactory.getAllFactory(User);

// get the user's whom the loggedIn user follows
exports.getAllFollowedUsers = async (req, res, next) => {
  const user_id = req.user._id;

  // 1. Get the current user with user_id
  const user = await User.findById(user_id);

  // 2. use factory with applied filters
  const factory = userFactory.getAllFactory(User, {
    defaultFilter: { _id: { $in: user.followings } },
  });

  return factory(req, res, next);
};

exports.getAllFollowers = async (req, res, next) => {
  // get the current user
  const user_id = req.user._id;
  const user = User.findById(user_id);

  // use factory functions with applied filters
  const factory = userFactory.getAllFactory(User, {
    defaultFilter: { _id: { $in: user.followers } },
  });

  return factory;
};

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
