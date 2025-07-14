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
      required: true,
      validate: {
        validator: function (val) {
          return val === this.password; // Ensure confirmPassword matches password
        },
        message: "Confirm password does not match password",
      },
    },
    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
      select: false, // Do not return role in queries
    },
  },
  {
    timestamps: true, // Automatically add createdAt and updatedAt fields
    toJSON: { virtuals: true, getters: true },
    toObject: { virtuals: true, getters: true },
  }
);

// Middleware to hash password and handle confirmPassword
userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();

  // Hash the password before saving
  this.password = bcrypt.hash(this.password, 10);

  this.confirmPassword = undefined; // Remove confirmPassword from the document
  next();
});

// Instance method to compare passwords
userSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

const User = mongoose.model("User", userSchema);
module.exports = User;
