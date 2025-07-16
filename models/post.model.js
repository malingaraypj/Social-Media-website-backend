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
    content: {
      type: String,
      required: [true, "Post cannot be empty"],
      maxlength: [280, "Post cannot exceed 280 characters"],
      trim: true,
    },
    parent_post_id: {
      type: Schema.Types.ObjectId,
      ref: "Post",
      default: null,
    },
    retweet_post_id: {
      type: Schema.Types.ObjectId,
      ref: "post",
      default: null,
    },
    visibility: {
      type: String,
      enum: ["public", "private" ],
      default: "public"
    },
    is_edited: {
      type: Boolean,
      default: false
    },
    likes_count: {
      type: Number,
      default: 0,
    },
    retweet_count: {
      type: Number,
      default: 0,
    },
    reply_count: {
      type: Number,
      default: 0,
    },
    media: [{
      url: {
        type: String,
        required: [true, "Media url is required"]
      },
      type: {
        type: String,
        enum: ["image", "video",'gif'],
        required: [true, "Media type is required"]
      }
    }],
    hashtags: [{
      type: String,
      index: true,
    }],
    mentions: [{
      type: Schema.Types.ObjectId,
      ref: 'User'
    }]
  },
  {
    timestamps: true,
  }
);

postSchema.pre('save',function(next){
  if(this.isModified('content')){
    this.is_edited = true;
  }
  next()
})

module.exports = mongoose.model("Post", postSchema);