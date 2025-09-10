const AppError = require("../utils/appError");

module.exports.sendNotification = async ({
  sender_id,
  receiver_id,
  type,
  post_id,
}) => {
  if (!sender_id || !receiver_id || !type || !post_id)
    throw new AppError("please provide valid details");
  const notification = await Notification.create({
    sender: sender_id,
    receiver: receiver_id,
    type,
    post: post_id,
  });

  if (!notification) throw new AppError("notification not created", 400);

  return notification;
};
