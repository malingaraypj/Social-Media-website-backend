const express = require("express");
const Router = express.Router();
const notificationController = require("../controllers/notification.controller");
const protect = require("../middleware/auth.middleware");

Router.use(protect);
Router.post("/send/:receiverId", notificationController.sendNotification);

module.exports = Router;
