const express = require("express");
const userController = require("../controllers/user.controller");
const protect = require("../middleware/auth.middleware");
const upload = require("../services/upload.services");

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

// user interactions
Router.patch("/unsaveAllPosts", userController.unsaveAllPosts);

// User profile picture upload
// Router.patch("/editProfile", userController.editProfile);
// Router.patch(
//   "/uploadProfilePicture",
//   upload.single("file"),
//   userController.uploadProfilePicture
// );
// Router.patch(
//   "/uploadCoverPicture",
//   upload.single("file"),
//   userController.uploadCoverPicture
// );

module.exports = Router;
