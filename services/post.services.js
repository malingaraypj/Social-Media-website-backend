const Post = require("./../models/post.model");
const AppError = require("../utils/appError");
const User = require("../models/user.model");


exports.createPost = async (postDetails,user_id) => {
    const {content,media} = postDetails;

    // Extract hashtags and mentions from content
    const extractedHashtags = content.match(/#[a-zA-Z0-9_]+/g) || [];
    const hashtags = extractedHashtags.map(tag => tag.slice(1)); // Remove # symbol

    // Extract mentions and resolve to user IDs
    const extractedMentions = content.match(/@[a-zA-Z0-9_]+/g) || [];

    let mentioned_users_name = []
    let mentioned_users = []
    if(extractedMentions){
        mentioned_users_name = extractedMentions.map(mention => {
            const username = mention.slice(1); // Remove @ symbol
            return username;
        });
    }
    // finding the users 
    if(mentioned_users_name.length>0){
        mentioned_users = await Promise.all(mentioned_users_name.map(async mentioned_user => {
            return await User.findOne({username:mentioned_user});
        }))
    }
    // finding mentioned user ids
    const mentions = mentioned_users.map(user => user._id)

    const post = await Post.create({
        user_id,
        content,
        media: media ?? "image",
        hashtags,
        mentions,
        visibility: postDetails.visibility ?? 'public',
        retweet_post_id: postDetails.retweet_post_id ?? null,
    });
    if(!post){
        throw new AppError("Post creation failed", 500);
    }
    return post;
};

exports.getAllPosts = async() =>{

    const posts = await Post.find()
    if(posts.length ==0) throw new AppError("No posts yet!.")

    return posts;
}
