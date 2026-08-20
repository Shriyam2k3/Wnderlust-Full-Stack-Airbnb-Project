const Notification = require("./models/notification");

module.exports.createNotification = async (userId, message, type = "system", link = "") => {
    try {
        if (!userId) return;
        const notification = new Notification({
            user: userId,
            message,
            type,
            link,
        });
        await notification.save();
    } catch (err) {
        console.error("Failed to create notification:", err);
    }
};
