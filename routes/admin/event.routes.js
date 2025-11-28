const express = require('express');
const eventController = require('../../controllers/admin/event.controller');
const eventCtrl = require('../../controllers/user/event.controller');
const eventValidation = require('../../validations/admin/event.validation');
const routeMiddlewares = require('../routeMiddlewares');
const fs = require('fs');
const router = express.Router();
const multer = require('multer');

const multerStorage = multer.diskStorage({
    destination: (req, file, cb) => {
        if (file.fieldname == 'event_image') {
            if (!fs.existsSync('public/eventImage')) {
                fs.mkdirSync('public/eventImage');
            }
            cb(null, "public/eventImage");
        }

    },
    filename: (req, file, cb) => {
        const ext = file.mimetype.split("/")[1];
        const unique = Math.floor(Math.random() * (9999 - 1000 + 1)) + 1000
        cb(null, `img_${Date.now()}${unique}.${ext}`);
    },
});

const upload = multer({ storage: multerStorage });


router.post('/deleteEvent', routeMiddlewares.adminAuth, routeMiddlewares.validateRequest(eventValidation.deleteEvent), eventController.deleteEvent);

router.post('/bulkDeleteEvents', routeMiddlewares.adminAuth, routeMiddlewares.validateRequest(eventValidation.bulkDeleteEvents), eventController.bulkDeleteEvents);

router.post('/getEventDetail', routeMiddlewares.adminAuth, routeMiddlewares.validateRequest(eventValidation.getEventDetail), eventController.getEventDetail);

router.post('/cancelGuest', routeMiddlewares.adminAuth, routeMiddlewares.validateRequest(eventValidation.cancelGuest), eventController.cancelGuest);

router.post('/editEvent', upload.any(), routeMiddlewares.adminAuth, routeMiddlewares.validateRequest(eventValidation.editEvent), eventController.editEvent);

router.post('/createEvent', upload.any(), routeMiddlewares.adminAuth, routeMiddlewares.validateRequest(eventValidation.createEvent), eventController.createEvent);

router.post('/getVenueList', routeMiddlewares.adminAuth, routeMiddlewares.validateRequest(eventValidation.getMemberList), eventController.getVenueList);

router.post('/getMemberList', routeMiddlewares.adminAuth, routeMiddlewares.validateRequest(eventValidation.getListCommon), eventController.getMemberList);

router.post('/inviteMember', routeMiddlewares.adminAuth, routeMiddlewares.validateRequest(eventValidation.inviteMember), eventController.inviteMember);

router.post('/inviteVIPMember', routeMiddlewares.adminAuth, routeMiddlewares.validateRequest(eventValidation.inviteVIPMember), eventController.inviteVIPMember);

router.post('/createEventOffer', routeMiddlewares.adminAuth, routeMiddlewares.validateRequest(eventValidation.createEventOffer), eventController.createEventOffer);

router.post('/eventOfferList', routeMiddlewares.adminAuth, eventController.eventOfferList);

router.post('/updateEventOffer', routeMiddlewares.adminAuth, routeMiddlewares.validateRequest(eventValidation.updateEventOffer), eventController.updateEventOffer);

router.post('/deleteEventOffer', routeMiddlewares.adminAuth, routeMiddlewares.validateRequest(eventValidation.deleteEventOffer), eventController.deleteEventOffer);


router.post('/updateConfig', routeMiddlewares.adminAuth, routeMiddlewares.validateRequest(eventValidation.updateConfig), eventController.updateConfig);
router.post('/getConfig', routeMiddlewares.adminAuth, eventController.getConfig);

router.post('/closeEvent', routeMiddlewares.adminAuth, routeMiddlewares.validateRequest(eventValidation.getEventDetail), eventController.closeEvent);
router.post('/reOpenEvent', routeMiddlewares.adminAuth, routeMiddlewares.validateRequest(eventValidation.getEventDetail), eventController.reOpenEvent);

router.post("/duplicateEvent", routeMiddlewares.adminAuth, routeMiddlewares.validateRequest(eventValidation.duplicateEventSchema), eventCtrl.duplicateEvent);

router.post("/stillHaveSpaceMsg", routeMiddlewares.adminAuth, routeMiddlewares.validateRequest(eventValidation.stillHaveSpaceMsgSchema), eventController.stillHaveSpaceMsg);

router.post("/notInvliteMemberList", routeMiddlewares.adminAuth, routeMiddlewares.validateRequest(eventValidation.notInvliteMemberListSchema), eventController.notInvliteMemberList);

router.post('/eventLogList', routeMiddlewares.adminAuth, routeMiddlewares.validateRequest(eventValidation.eventLogSchema), eventController.eventLogList)

router.post('/notifyRejectedMember', routeMiddlewares.adminAuth, routeMiddlewares.validateRequest(eventValidation.notifyRejectedMemberSchema), eventController.notifyRejectedMember)

router.post('/onSessionList', routeMiddlewares.adminAuth, routeMiddlewares.validateRequest(eventValidation.onSessionListSchema), eventController.onSessionList)

router.post('/endAdminSession', routeMiddlewares.adminAuth, routeMiddlewares.validateRequest(eventValidation.endAdminSessionSchema), eventController.endAdminSession)

router.post('/getGroupMessages', routeMiddlewares.adminAuth, routeMiddlewares.validateRequest(eventValidation.getGroupMessagesSchema), eventController.getGroupMessages)

router.post('/inviteRejectedMembers', routeMiddlewares.adminAuth, routeMiddlewares.validateRequest(eventValidation.inviteRejectedMembersSchema), eventController.inviteRejectedMembers)
module.exports = router;
