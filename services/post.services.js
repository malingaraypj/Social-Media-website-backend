const Post = require("./../models/post.model");
const AppError = require("../utils/appError");
const User = require("../models/user.model");
const ApiFeatures = require("./../utils/api_features")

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

exports.getAllPosts = async(req) =>{

    const features = new ApiFeatures(Post.find(), req.query).filter().sort().limitFields().paginate();
    const posts = await features.query;

    return posts;
}

exports.getMyPosts = async(user_id, req) => {
    const features = new ApiFeatures(Post.find({user_id}), req.query)
        .filter()
        .sort()
        .limitFields()
        .paginate();
    const posts = await features.query;
    return posts;
}

exports.deleteAllPosts = async(user_id)=>{
    // first, check if the user is an admin
    const user = await User.findById(user_id).select('+role')

    if(!user || user.role!=='admin'){
        throw new AppError('Only administrators can perform this action',403);
    }

    // Delete posts in batches of 100 to prevent memory issues
    const batchSize = 100
    let deletedCount =0;

    while(true){
        const posts = await Post.find().limit(batchSize);
        if(posts.length===0){
            break;
        }
        const ids = posts.map(post => post._id);
        const result = await Post.deleteMany({_id: {$in:ids}});
        deletedCount += result.deletedCount;
    }

    return {
        success: true,
        deletedCount
    };
}