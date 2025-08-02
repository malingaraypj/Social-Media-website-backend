const Post = require("./../models/post.model");
const AppError = require("../utils/appError");
const User = require("../models/user.model");
const ApiFeatures = require("./../utils/api_features");

// Helper functions to extract hash tags and mentions from the post content
function extractedHashtags(content) {
  const extractedHashtags = content.match(/#[a-zA-Z0-9_]+/g) || [];
  return extractedHashtags.map((tag) => tag.slice(1)); // Remove # symbol
}

async function extractMentions(content) {
  // Extract mentions and resolve to user IDs
  const extractedMentions = content.match(/@[a-zA-Z0-9_]+/g) || [];

  let mentioned_users_name = [];
  let mentioned_users = [];
  if (extractedMentions) {
    mentioned_users_name = extractedMentions.map((mention) => {
      const username = mention.slice(1); // Remove @ symbol
      return username;
    });
  }
  // finding the users
  if (mentioned_users_name.length > 0) {
    mentioned_users = await Promise.all(
      mentioned_users_name.map(async (mentioned_user) => {
        const user = await User.findOne({ username: mentioned_user });
        if (!user) {
          throw new AppError(
            `Mentioned user @${mentioned_user} does not exist`,
            400
          );
        }
        return user;
      })
    );
  }

  return mentioned_users.map((user) => user._id);
}

// creating a new post
exports.createPost = async (
  content,
  file,
  visibility,
  retweet_post,
  user_id
) => {
  if (!content && !file) {
    throw new AppError("Content or media is required to create a post", 400);
  }

  // check if file has been uploaded
  let media = null;
  if (file) {
    const type = file.mimetype.startsWith("image") ? "image" : "video";

    media = {
      url: file.path,
      type,
    };
  }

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
    visibility: visibility ?? "public",
    retweet_post: retweet_post ?? null,
  });
  if (!post) {
    throw new AppError("Post creation failed", 500);
  }
  return post;
};

// replying to a existing post
exports.replyPost = async (parent_post_id, replyDetails, user_id) => {
  const { content, media } = replyDetails;
  const hashtags = extractedHashtags(content);
  // finding mentioned user ids
  const mentions = await extractMentions(content);
  const post = await Post.create({
    user: user_id,
    content,
    media: media ?? "image",
    hashtags,
    mentions,
    visibility: replyDetails.visibility ?? "public",
    parent_post: parent_post_id,
  });
  if (!post) {
    throw new AppError("Post creation failed", 500);
  }
  // updating parent post
  await Post.findOneAndUpdate(
    { _id: parent_post_id },
    {
      $push: {
        replies: post._id,
      },
    }
  );

  return post;
};

exports.retweetPost = async (post_id, user_id) => {
  if (!post_id || !user_id) {
    throw new AppError("post id or user id is missing", 400);
  }

  //find the original post
  const originalPost = await Post.findById(post_id);
  if (!originalPost) throw new AppError("Post not found", 404);

  // Check if user has already retweeted this post
  const existingRetweet = await Post.findOne({
    user: user_id,
    retweet_post: post_id,
  });

  if (existingRetweet) {
    // If already retweeted, remove the retweet
    await Post.findByIdAndDelete(existingRetweet._id);
    await Post.findByIdAndUpdate(post_id, {
      $pull: { retweets: existingRetweet._id },
    });
  }

  //create new retweet post
  const retweet = await Post.create({
    user: user_id,
    content: originalPost.content,
    media: originalPost.media,
    hashtags: originalPost.hashtags,
    mentions: originalPost.mentions,
    visibility: originalPost.visibility,
    parent_post: post_id,
  });

  // update original post's retweets array
  await Post.findByIdAndUpdate(post_id, {
    $push: { retweets: retweet._id },
  });

  return {
    success: true,
    message: "Post retweeted successfully",
    retweet,
  };
};

exports.getAllPosts = async (req) => {
  const features = new ApiFeatures(Post.find(), req.query)
    .filter()
    .sort()
    .limitFields()
    .paginate();
  const posts = await features.query;

  return posts;
};

exports.getPostReplies = async (post_id) => {
  if (!post_id) throw new AppError("Post id is missing", 400);
  const post = await Post.findById(post_id);
  if (!post) {
    throw new AppError("Post not found", 404);
  }
  // populating replies
  await post.populate({
    path: "replies",
    populate: {
      path: "user",
      model: "User",
    },
  });
  return post.replies;
};

exports.getTrendingPosts = async () => {
  const trendingPosts = await Post.aggregate([
    {
      $addFields: {
        engagement: {
          $sum: [
            { $size: "$likes" },
            { $size: "$retweets" },
            { $size: "$replies" },
          ],
        },
      },
    },
    {
      $sort: { engagement: -1 },
    },
    { $limit: 10 },
    { $unwind: "$user" },
  ]);

  if (trendingPosts.length === 0) {
    throw new AppError("No trending posts found", 404);
  }

  return trendingPosts;
};

exports.likePost = async (post_id, user_id) => {
  if (!post_id || !user_id) {
    throw new AppError("Post id or user id is missing", 400);
  }
  const post = await Post.findById(post_id);
  if (!post) {
    throw new AppError("Post not found", 404);
  }
  // Checking if user has already liked the post.
  if (post.likes.includes(user_id)) {
    //unlike the post
    await Post.findByIdAndUpdate(post_id, { $pull: { likes: user_id } });
    return {
      success: true,
      message: "Post unliked successfully",
    };
  } else {
    await Post.findByIdAndUpdate(post_id, { $push: { likes: user_id } });
    return {
      success: true,
      message: "Post liked successfully",
    };
  }
};

exports.getPost = async (post_id) => {
  const post = await Post.findById(post_id);
  if (!post) {
    throw new AppError("Post not found", 404);
  }

  // populating user and parent_post
  await post.populate("user");
  await post.populate("parent_post");
  // populating replies
  await post.populate({
    path: "replies",
    populate: {
      path: "user",
      model: "User",
    },
  });
  // populating retweets
  await post.populate({
    path: "retweets",
    populate: {
      path: "user",
      model: "User",
    },
  });
  await post.populate({
    path: "mentions",
  });
  return post;
};

exports.getMyPosts = async (user_id, req) => {
  const features = new ApiFeatures(Post.find({ user: user_id }), req.query)
    .filter()
    .sort()
    .limitFields()
    .paginate();
  const posts = await features.query;
  return posts;
};

// post delete methods
exports.deleteAllPosts = async (user_id) => {
  // first, check if the user is an admin
  const user = await User.findById(user_id).select("+role");

  if (!user || user.role !== "admin") {
    throw new AppError("Only administrators can perform this action", 403);
  }

  // Delete posts in batches of 100 to prevent memory issues
  const batchSize = 100;
  let deletedCount = 0;

  while (true) {
    const posts = await Post.find().limit(batchSize);
    if (posts.length === 0) {
      break;
    }
    const ids = posts.map((post) => post._id);
    const result = await Post.deleteMany({ _id: { $in: ids } });
    deletedCount += result.deletedCount;
  }

  return {
    success: true,
    deletedCount,
  };
};

exports.deleteMyPosts = async (user_id) => {
  try {
    const result = await Post.deleteMany({ user: user_id });
    return {
      success: true,
      deletedCount: result.deletedCount,
    };
  } catch (err) {
    throw new AppError(err.message, 500);
  }
};

exports.deleteMyPost = async (user_id, post_id) => {
  if (!user_id || !post_id) {
    throw new AppError("Provide valid details", 400);
  }

  const result = await Post.deleteOne({ user: user_id, _id: post_id });

  if (result.deletedCount == 0) {
    throw new AppError(
      "Post not found or you don't have permission to delete it",
      404
    );
  }

  return {
    success: true,
    message: "Post deleted successfully",
  };
};

exports.deletePost = async (post_id) => {
  if (!post_id) throw new AppError("Please provide proper post id to delete");

  const result = await Post.deleteOne({ _id: post_id });

  if (result.deletedCount === 0) {
    throw new AppError("Could not find the post with that Id.", 404);
  }

  return {
    success: true,
    message: "Post deleted Successfully",
  };
};

// managa following and followers functions
exports.getFollowingPosts = async (user_id) => {
  const user = await User.findById(user_id).select("followings");

  console.log(user);

  if (!user || user.followings.length === 0) return [];

  const posts = await Post.find({ user: user.followings._id });

  return posts || [];
};

exports.startsFollowing = async (user_id, account_id) => {
  if (!account_id) throw new AppError("provide the account id to follow", 400);
  if (user_id === account_id)
    throw new AppError("you cannot follow yourself", 400);

  // 1. update current user's following list
  const updatedUser = await User.findOneAndUpdate(
    user_id,
    { $addToSet: { followings: account_id } },
    { new: true }
  );

  // 2. update target user's followers list
  await User.findOneAndUpdate(
    { _id: account_id },
    { $addToSet: { followers: user_id } },
    { new: true }
  );

  return updatedUser;
};
