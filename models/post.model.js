const { default: mongoose } = require("mongoose");

const postSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Post must belong to a user"],
    },
    content: {
      type: String,
      required: [true, "Post cannot be empty"],
      maxlength: [280, "Post cannot exceed 280 characters"], // Twitter's limit
    },
    media: [
      {
        url: String,
        mediaType: {
          type: String,
          enum: ["image", "video", "gif"],
          default: "image",
        },
      },
    ],
    status: {
      type: String,
      enum: ["published", "draft", "deleted"],
      default: "published",
    },
    likes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    retweets: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    replies: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Post",
      },
    ],
    replyTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Post",
    },
    isRetweet: {
      type: Boolean,
      default: false,
    },
    retweetedPost: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Post",
    },
    hashtags: [String],
    mentions: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
  },
  {
    timestamps: true, // Adds createdAt and updatedAt
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Indexes for faster queries
postSchema.index({ user: 1, createdAt: -1 });
postSchema.index({ hashtags: 1 });
postSchema.index({ content: "text" });

// virtual populate for reply count
postSchema.virtual("replyCount").get(function () {
  return this.replies?.length || 0;
});

const Post = mongoose.model("Post", postSchema);
module.exports = Post;
