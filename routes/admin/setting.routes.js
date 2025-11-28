const settingController = require('../../controllers/admin/setting.controller');
const express = require('express');
const routeMiddlewares = require('../routeMiddlewares');
const settingValidation = require('../../validations/admin/setting.validation');
const router = express.Router();
const multer = require('multer');
const fs = require('fs');

const multerStorage = multer.diskStorage({
    destination: (req, file, cb) => {
        if (file.fieldname == 'template_image') {
            if (!fs.existsSync('public/template_image')) {
                fs.mkdirSync('public/template_image');
            }
            cb(null, "public/template_image");
        }

    },
    filename: (req, file, cb) => {
        const ext = file.mimetype.split("/")[1];
        const unique = Math.floor(Math.random() * (9999 - 1000 + 1)) + 1000
        cb(null, `img_${Date.now()}${unique}.${ext}`);
    },
});
let upload = multer({ storage: multerStorage });

router.post(
    '/createSubAdmin',
    upload.none(),
    routeMiddlewares.adminAuth,
    routeMiddlewares.validateRequest(settingValidation.createSubAdmin),
    settingController.createSubAdmin
);
router.post(
    '/getSubAdmin',
    upload.none(),
    routeMiddlewares.adminAuth,
    routeMiddlewares.validateRequest(settingValidation.getSubAdmin),
    settingController.getSubAdmin
);
router.post(
    '/deleteSubAdmin',
    upload.none(),
    routeMiddlewares.adminAuth,
    routeMiddlewares.validateRequest(settingValidation.deleteSubAdmin),
    settingController.deleteSubAdmin
);
router.post(
    '/editSubAdmin',
    upload.none(),
    routeMiddlewares.adminAuth,
    routeMiddlewares.validateRequest(settingValidation.editSubAdmin),
    settingController.editSubAdmin
);
router.post(
    '/addTemplate',
    upload.any(),
    routeMiddlewares.adminAuth,
    routeMiddlewares.validateRequest(settingValidation.addTemplate),
    settingController.addTemplate
);
router.post(
    '/editTemplate',
    upload.any(),
    routeMiddlewares.adminAuth,
    routeMiddlewares.validateRequest(settingValidation.editTemplate),
    settingController.editTemplate
);
router.post(
    '/deleteTemplate',
    upload.none(),
    routeMiddlewares.adminAuth,
    routeMiddlewares.validateRequest(settingValidation.deleteTemplate),
    settingController.deleteTemplate
);
router.post(
    '/getTemplates',
    upload.none(),
    routeMiddlewares.adminAuth,
    routeMiddlewares.validateRequest(settingValidation.getSubAdmin),
    settingController.getTemplates
);
router.post(
    '/getCustomTemplates',
    upload.none(),
    routeMiddlewares.adminAuth,
    routeMiddlewares.validateRequest(settingValidation.getCustomTemplates),
    settingController.getCustomTemplates
);
router.post(
    '/sendTemplateMessage',
    upload.none(),
    routeMiddlewares.adminAuth,
    routeMiddlewares.validateRequest(settingValidation.sendTemplateMessage),
    settingController.sendTemplateMessage
);
router.post(
    '/addConfig',
    upload.none(),
    routeMiddlewares.adminAuth,
    routeMiddlewares.validateRequest(settingValidation.addConfig),
    settingController.addConfig
);

module.exports = router;