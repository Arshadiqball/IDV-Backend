const express = require('express');
const mainRouter = express.Router();


var users = require("./user/user.routes");
mainRouter.use('/user', users);

var userHome = require("./user/userHome.routes");
mainRouter.use('/user/home', userHome);

var event = require("./user/event.routes");
mainRouter.use('/user/event', event);

var venue = require("./user/venue.routes");
mainRouter.use('/user/venue', venue);

var admin = require("./admin/admin.routes");
mainRouter.use('/admin', admin);

var venue = require("./admin/venue.routes");
mainRouter.use('/admin/venue', venue);

var member = require("./admin/member.routes");
mainRouter.use('/admin/member', member);

var guest = require("./admin/guest.routes");
mainRouter.use('/admin/guest', guest);

var event = require("./admin/event.routes");
mainRouter.use('/admin/event', event);

var calendar = require("./admin/calendar.routes");
mainRouter.use('/admin/calendar', calendar);

var offer = require("./admin/offer.routes");
mainRouter.use('/admin/offer', offer);

var setting = require("./admin/setting.routes");
mainRouter.use('/admin/setting', setting);

var exportRoutes = require("./admin/export.routes")
mainRouter.use('/admin/export', exportRoutes);

var category = require('./admin/category.routes');
mainRouter.use('/admin/category', category)

var dressCode = require('./admin/dressCode.routes');
mainRouter.use('/admin/dressCode', dressCode)

var eventDescription = require('./admin/eventDescription.routes');
mainRouter.use('/admin/eventDescription', eventDescription)

module.exports = function (app) {
    app.use('/api/', mainRouter);
};
