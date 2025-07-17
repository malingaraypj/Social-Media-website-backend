const express = require('express')
const postController = require("./../controllers/post.controller")
const protect = require("./../middleware/auth.middleware")

const Router = express.Router();

Router.post('/newPost',protect, postController.createPost);
Router.get('/',protect,postController.getAllPosts);
Router.get('/myPosts',protect,postController.getMyPosts);
Router.delete('/deleteAllPosts',protect,postController.deleteAllPosts);


module.exports = Router;