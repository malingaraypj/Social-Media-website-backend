const express = require('express')
const postController = require("./../controllers/post.controller")
const protect = require("./../middleware/auth.middleware")

const Router = express.Router();

// all routes will be protected
Router.use(protect)

Router.post('/newPost', postController.createPost);
Router.post('/replyPost/:parent_post_id', postController.replyPost);

Router.get('/',postController.getAllPosts);
Router.get('/myPosts',postController.getMyPosts);
Router.get('/:post_id',postController.getPost);

Router.patch('/likePost/:post_id',postController.likePost);

Router.delete('/deleteAllPosts',postController.deleteAllPosts);
Router.delete('/deleteMyPosts',postController.deleteMyPosts);



module.exports = Router;