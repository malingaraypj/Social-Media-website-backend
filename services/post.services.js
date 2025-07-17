const Post = require("./../models/post.model");
const AppError = require("../utils/appError");
const User = require("../models/user.model");
const ApiFeatures = require("./../utils/api_features")

function extractedHashtags(content){
    const extractedHashtags = content.match(/#[a-zA-Z0-9_]+/g) || [];
    return extractedHashtags.map(tag => tag.slice(1)); // Remove # symbol
}

async function extractMentions(content){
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

     return mentioned_users.map(user => user._id);

}

exports.createPost = async (postDetails,user_id) => {
    const {content,media} = postDetails;

    // Extract hashtags and mentions from content
    const hashtags = extractedHashtags(content);
    // finding mentioned user ids
    const mentions = await extractMentions(content);

    const post = await Post.create({
        user: user_id,
        content,
        media: media ?? "image",
        hashtags,
        mentions,
        visibility: postDetails.visibility ?? 'public',
        retweet_post: postDetails.retweet_post_id ?? null,
    });
    if(!post){
        throw new AppError("Post creation failed", 500);
    }
    return post;
};

exports.replyPost = async(parent_post_id,replyDetails,user_id) =>{
    const {content,media} = replyDetails;
    const hashtags = extractedHashtags(content);
    // finding mentioned user ids
    const mentions = await extractMentions(content);
    const post = await Post.create({
        user:user_id,
        content,
        media: media ?? "image",
        hashtags,
        mentions,
        visibility: replyDetails.visibility ?? 'public',
        parent_post: parent_post_id,
    });
    if(!post){
        throw new AppError("Post creation failed", 500);
    }
    // updating parent post
    await Post.findOneAndUpdate({_id: parent_post_id},{
        $push: {
            replies: post._id,
        }
    })

    return post;
}

exports.getAllPosts = async(req) =>{

    const features = new ApiFeatures(Post.find(), req.query).filter().sort().limitFields().paginate();
    const posts = await features.query;

    return posts;
}

exports.likePost = async(post_id, user_id) => {
    if(!post_id || !user_id){
        throw new AppError("Post id or user id is missing", 400);
    }
    const post = await Post.findById(post_id);
    if(!post){
        throw new AppError("Post not found", 404);
    }
    // Checking if user has already liked the post.
    if(post.likes.includes(user_id)){
        //unlike the post
        await Post.findByIdAndUpdate(post_id,{$pull:{likes:user_id}})
        return {
            success: true,
            message: 'Post unliked successfully',
        }
    }else{
        await Post.findByIdAndUpdate(post_id,{$push:{likes:user_id}})
        return {
            success: true,
            message: 'Post liked successfully',
        }
    }   
}

exports.getPost = async(post_id) =>{
    const post = await Post.findById(post_id);
    if(!post){
        throw new AppError("Post not found", 404);
    }

    // populating user and parent_post
    await post.populate('user');
    await post.populate('parent_post');
    // populating replies
    await post.populate({
        path: 'replies',
        populate: {
            path: 'user',
            model: 'User',
        },
    });
    // populating retweets
    await post.populate({
        path: 'retweets',
        populate: {
            path: 'user',
            model: 'User',
        },
    });
    return post;
}

exports.getMyPosts = async(user_id, req) => {
    const features = new ApiFeatures(Post.find({user: user_id}), req.query)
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

exports.deleteMyPosts = async(user_id) =>{
    try{
        const result = await Post.deleteMany({user: user_id});
        return {
            success: true,
            deletedCount: result.deletedCount,
        }
    }catch(err){
        throw new AppError(err.message, 500);
    }
}