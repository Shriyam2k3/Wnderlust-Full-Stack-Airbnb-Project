const Notification = require("../models/notification");

module.exports.renderNotifications = async (req, res) => {
    const notifications = await Notification.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.render("notifications/index.ejs", { notifications });
};

module.exports.markAsRead = async (req, res) => {
    const { id } = req.params;
    await Notification.updateOne({ _id: id, user: req.user._id }, { read: true });

    if (req.xhr || req.headers.accept.indexOf("json") > -1) {
        return res.json({ success: true });
    }
    return res.redirect("/notifications");
};

module.exports.markAllAsRead = async (req, res) => {
    await Notification.updateMany({ user: req.user._id, read: false }, { read: true });

    if (req.xhr || req.headers.accept.indexOf("json") > -1) {
        return res.json({ success: true });
    }
    req.flash("success", "All notifications marked as read");
    return res.redirect("/notifications");
};
