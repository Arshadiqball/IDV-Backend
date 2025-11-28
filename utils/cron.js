const cronController = require('../controllers/cron.controller');
const schedule = require('node-schedule');

const cronFunction = async () => {


    schedule.scheduleJob('* * * * *', () => {
        // cronController.eventStartAfterNotifi();
        // cronController.reviewNotifi();
        // cronController.autoSelectMember();
        // cronController.inviteNotificationBefore24();
        // cronController.invetedMemberLogAfter24();
    });
    schedule.scheduleJob('*/15 * * * * *', () => {
        // cronController.nagativeNumConvertZero();
    });

    // schedule.scheduleJob('0 */6 * * *', () => {
    // cronController.checkRecurringEvents();
    // cronController.checkMonthlyRecurringEvents();
    // });

    schedule.scheduleJob('0 3 * * *', () => {
        // cronController.profileScoreUpdate();
    });
    schedule.scheduleJob('2 0 * * *', () => {
        // cronController.notificationDeleteCron();
    });
}
// cronController.acceptEventRegistrations();

module.exports = cronFunction
