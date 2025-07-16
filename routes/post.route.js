const express = require('express')
const postController = require("./../controllers/post.controller")
const protect = require("./../middleware/auth.middleware")

const Router = express.Router();

Router.post('/newPost',protect, postController.createPost);
Router.get('/',protect,postController.getAllPosts);

module.exports = Router;