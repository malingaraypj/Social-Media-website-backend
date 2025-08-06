const express = require("express");
const userController = require("../controllers/user.controller");
const protect = require("../middleware/auth.middleware");

const Router = express.Router();

// User routes
Router.use(protect);
Router.get("/", userController.getAllUsers);
Router.get("/followedUsers", userController.getAllFollowedUsers);
Router.get("/followers", userController.getAllFollowers);
Router.get("/getUser/:userId", userController.getUserById);
Router.get("/getMe", userController.getMe);

// Follow management
Router.patch("/startFollowing/:id", userController.startFollowing);
Router.patch("/stopFollowing/:id", userController.stopFollowing);
Router.get("/suggestionToFollow", userController.getSuggestionsToFollow);

module.exports = Router;
