const User = require("../models/user.model");
const AppError = require("../utils/appError");

exports.getAllUsers = async () => {
  const users = await User.find();

  if (!users || users.length === 0) {
    throw new AppError("No users found", 404);
  }

  return users;
};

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
