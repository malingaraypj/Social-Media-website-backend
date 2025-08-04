const User = require("../models/user.model");
const AppError = require("../utils/appError");

exports.getUserById = async (userId) => {
  if (!userId) {
    throw new AppError("User ID is required", 400);
  }

  const user = await User.findById(userId);
  if (!user) {
    throw new AppError("User not found", 404);
  }
  return user;
};
