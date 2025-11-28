const express = require('express');
const memberController = require('../../controllers/admin/member.controller');
const memberValidation = require('../../validations/admin/member.validation');
const routeMiddlewares = require('../routeMiddlewares');
const multer = require('multer');
const router = express.Router();
const fs = require('fs');

const multerStorage = multer.diskStorage({
    destination: (req, file, cb) => {
        if (file.fieldname == 'images' || file.fieldname == 'profile') {
            if (!fs.existsSync('public/profile')) {
                fs.mkdirSync('public/profile');
            }
            cb(null, "public/profile");
        }

    },
    filename: (req, file, cb) => {
        const ext = file.mimetype.split("/")[1];
        const unique = Math.floor(Math.random() * (9999 - 1000 + 1)) + 1000
        cb(null, `img_${Date.now()}${unique}.${ext}`);
    },
});
let upload = multer({ storage: multerStorage });

router.post('/getMemberList',
    routeMiddlewares.adminAuth,
    routeMiddlewares.validateRequest(memberValidation.getAllMemberSchema),
    memberController.getMemberList);

router.post('/notInvitedMemberList',
    routeMiddlewares.adminAuth,
    routeMiddlewares.validateRequest(memberValidation.notInvitedMemberListSchema),
    memberController.notInvitedMemberList);

// Accept or Reject Member
router.post(
    '/memberAcceptReject',
    routeMiddlewares.adminAuth,
    routeMiddlewares.validateRequest(memberValidation.memberAcceptRejectSchema),
    memberController.memberAcceptReject
);

router.post('/getHistory', routeMiddlewares.adminAuth, routeMiddlewares.validateRequest(memberValidation.getHistorySchema), memberController.getHistory);

router.post('/freezeUnfreeze', routeMiddlewares.adminAuth, routeMiddlewares.validateRequest(memberValidation.freezeUnfreezeSchema), memberController.freezeUnfreeze);

router.post('/favUnfav', routeMiddlewares.adminAuth, routeMiddlewares.validateRequest(memberValidation.favUnfavSchema), memberController.favUnfav);

router.post('/restoreDeletedMember', routeMiddlewares.adminAuth, routeMiddlewares.validateRequest(memberValidation.restoreDeletedMemberSchema), memberController.restoreDeletedMember);

router.post('/getMemberDetails', routeMiddlewares.adminAuth, routeMiddlewares.validateRequest(memberValidation.getMemberDetails), memberController.getMemberDetails);

router.post('/getMemberHistory', routeMiddlewares.adminAuth, routeMiddlewares.validateRequest(memberValidation.getMemberHistory), memberController.getMemberHistory)

router.post('/editScore', routeMiddlewares.adminAuth, routeMiddlewares.validateRequest(memberValidation.editScore), memberController.editScore);

router.post('/updateMemberInfo', upload.single("profile"), routeMiddlewares.adminAuth, routeMiddlewares.validateRequest(memberValidation.updateMemberInfo), memberController.updateMemberInfo);

router.post('/deleteMember', routeMiddlewares.adminAuth, routeMiddlewares.validateRequest(memberValidation.deleteMember), memberController.deleteMember);

router.post('/createMember', upload.single("profile"), routeMiddlewares.adminAuth, routeMiddlewares.validateRequest(memberValidation.createMember), memberController.createMember);


module.exports = router;
