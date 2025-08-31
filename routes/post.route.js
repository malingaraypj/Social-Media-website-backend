const express = require("express");
const postController = require("./../controllers/post.controller");
const protect = require("./../middleware/auth.middleware");
const upload = require("../services/upload.services");

const Router = express.Router();

// all routes will be protected
Router.use(protect);

// post creation and interaction routes
Router.post(
  "/newPost",
  upload.fields([
    { name: "image", maxCount: 5 },
    { name: "video", maxCount: 5 },
  ]),
  postController.createPost
);
Router.post(
  "/replyPost/:parent_post_id",
  upload.fields([
    { name: "image", maxCount: 5 },
    { name: "video", maxCount: 5 },
  ]),
  postController.replyPost
);
Router.post("/retweet/:post_id", postController.retweetPost);

// post following routes
Router.get("/followingPosts", postController.getFollowingPosts);

// post retrieval routes
Router.get("/", postController.getAllPosts);
Router.get("/postsByCategory", postController.getPostsByCategory);
Router.get("/myPosts", postController.getMyPosts);
Router.get("/userPosts", postController.getUserPosts);
Router.get("/trendingPosts", postController.getTrendingPosts);
Router.get("/allSavedPosts", postController.getUserBookMarks);
Router.get("/allLikedPosts", postController.getLikedPosts);
Router.get("/trendingHashtags", postController.getTrendingHashtags);
Router.get("/:post_id", postController.getPost);
Router.get("/:post_id/replies", postController.getPostReplies);

// post interaction routes
Router.patch("/likePost/:post_id", postController.likePost);
Router.patch("/unlikePost/:post_id", postController.unlikePost);
Router.patch("/savePost/:post_id", postController.savePost);
Router.patch("/unsave/:post_id", postController.unsavePost);
Router.patch("/sharePost/:postId", postController.sharePostToMany);

// post deletion routes
Router.delete("/deleteAllPosts", postController.deleteAllPosts);
Router.delete("/deleteMyPosts", postController.deleteMyPosts);
Router.delete("/deleteMyPost/:post_id", postController.deleteMyPost);
Router.delete("/deletePost/:post_id", postController.deletePost);

module.exports = Router;
