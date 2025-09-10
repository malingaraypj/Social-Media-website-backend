const catchAsync = require("../utils/catchAsync");
const notificationService = require("../services/notification.services");

module.exports.sendNotification = catchAsync(async (req, res, next) => {
  const { type, post_id } = req.body;
  const sender_id = req.user._id;
  const receiver_id = req.params.receiverId;

  const notification = await notificationService.sendNotification({
    sender_id,
    receiver_id,
    type,
    post_id,
  });

  res.status(200).json({
    status: "success",
    data: notification,
  });
});
