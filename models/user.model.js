const mongoose = require("mongoose");
const validator = require("validator");
const bcrypt = require("bcrypt");

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      minlength: [8, "Username must be at least 8 characters long"],
      maxlength: [30, "username cannot exceed 30 characters"],
      trim: true,
      unique: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      validate: {
        validator: validator.isEmail,
        message: "Invalid email format",
      },
    },
    password: {
      type: String,
      required: true,
      minlength: [8, "Password must be at least 8 characters long"],
      select: false, // Do not return password in queries
    },
    confirmPassword: {
      type: String,
      validate: {
        validator: function (val) {
          return val === this.password;
        },
        message: "Confirm password does not match password",
      },
    },
    DOB: {
      type: Date,
      required: [true, "Please provide your date of Birth."],
    },
    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
      select: false, // Do not return role in queries
    },
    followings: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    followers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    posts: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Post",
      },
    ],
    savedPosts: [
      {
        post_id: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Post",
        },
        savedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    sharedPosts: [
      {
        post: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Post",
        },
        sharedTo: [
          {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
          },
        ],
        sharedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    receivedPosts: [
      {
        post: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Post",
        },
        sharedBy: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
        },
        receivedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    likedPosts: [
      {
        post_id: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Post",
        },
        likedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    profilePicture: {
      type: String,
      default: "images/default_profile.jpg",
    },
    coverPicture: {
      type: String,
      default: "images/default_cover.jpg",
    },
    bio: {
      type: String,
      maxlength: [150, "Bio cannot exceed 160 characters"],
      default: "",
    },
    location: {
      type: String,
      maxlength: [100, "Location cannot exceed 100 characters"],
      default: "",
    },
    website: {
      type: String,
      default: "",
      validate: {
        validator: function (val) {
          if (!val) return true;
          return validator.isURL(val);
        },
        message: "Invalid URL format",
      },
    },
  },
  {
    timestamps: true,
    virtuals: true,
    toJSON: { virtuals: true, getters: true },
    toObject: { virtuals: true, getters: true },
  }
);

// virtuals to add virtual fields
userSchema.virtual("followers_count").get(function () {
  return this.followers?.length || 0;
});

userSchema.virtual("following_count").get(function () {
  return this.followings?.length || 0;
});

userSchema.virtual("post_count").get(function () {
  return this.posts?.length || 0;
});

userSchema.virtual("saved_post_count").get(function () {
  if (!Array.isArray(this.savedPosts)) return 0;

  return this.savedPosts.filter((item) => item.post_id).length;
});

// Middleware to hash password and handle confirmPassword
userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();

  // Hash the password before saving
  this.password = await bcrypt.hash(this.password, 10);

  this.confirmPassword = undefined;
  next();
});

// Instance method to compare passwords
userSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

const User = mongoose.model("User", userSchema);
module.exports = User;
