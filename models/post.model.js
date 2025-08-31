const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const postSchema = new Schema(
  {
    user_id: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Post must belong to a user"],
      index: true,
    },
    user_name: {
      type: "String",
      required: [true, "post must belong to a user"],
    },
    content: {
      type: String,
      required: [true, "Post cannot be empty"],
      maxlength: [280, "Post cannot exceed 280 characters"],
      trim: true,
    },
    parent_post: {
      type: Schema.Types.ObjectId,
      ref: "Post",
      default: null,
    },
    retweets: [
      {
        type: Schema.Types.ObjectId,
        ref: "Post",
        default: null,
      },
    ],
    replies: [
      {
        type: Schema.Types.ObjectId,
        ref: "Post",
        default: null,
      },
    ],
    likes: [
      {
        type: Schema.Types.ObjectId,
        ref: "User",
        default: null,
      },
    ],

    visibility: {
      type: String,
      enum: ["public", "private"],
      default: "public",
    },
    is_edited: {
      type: Boolean,
      default: false,
    },
    is_reply: {
      type: Boolean,
      default: false,
    },
    media: [
      {
        url: {
          type: String,
          required: [true, "Media url is required"],
        },
        type: {
          type: String,
          enum: ["image", "video", "gif"],
          required: [true, "Media type is required"],
        },
      },
    ],
    hashtags: [
      {
        type: String,
        index: true,
        default: ["general"],
      },
    ],
    categories: [
      {
        type: String,
        default: "general",
        index: true,
      },
    ],
    mentions: [
      {
        type: Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    savedBy: [
      {
        type: Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    share: [
      {
        sharedBy: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
        },
        sharedTo: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
        },

        sharedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
  },
  {
    timestamps: true,
    virtuals: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// virtual fields
postSchema.virtual("likes_count").get(function () {
  return this.likes.length;
});

postSchema.virtual("retweets_count").get(function () {
  return this.retweets.length;
});

postSchema.virtual("reply_count").get(function () {
  return this.replies.length;
});

postSchema.virtual("saved_count").get(function () {
  return this.savedBy.length;
});

postSchema.virtual("shared_count").get(function () {
  return this.share.length;
});

// pre save middleware
postSchema.pre("save", function (next) {
  if (this.isModified("content")) {
    this.is_edited = true;
  }
  next();
});

module.exports = mongoose.model("Post", postSchema);
