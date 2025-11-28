const nodemailer = require('nodemailer');

const transport = nodemailer.createTransport({
    host: 'smtp.elasticemail.com',
    port: 465,
    secure: true,
    auth: {
        user: "admin@api.ladolcevitaentertainment.com",
        pass: "C6CCA5EF8ED2DEB0F33C8CF2A11557A8D927"
    },
    tls: {
        rejectUnauthorized: false
    }
});
const sendMail = function (to, subject, body) {
    const appName = process.env.APPNAME || "La Dolce Vita Entertainment";
    const message = {
        from: `${appName} <admin@api.ladolcevitaentertainment.com>`,
        to: to,
        subject: subject,
        html: body,
    }
    transport.sendMail(message, function (err, info) {
        if (err) {
            console.log("Email Error",err)
        } else {
            console.log("Email Log",info);
        }
    })
};

// const { MailtrapClient } = require("mailtrap");
// const sendMail = async (to, subject, body) => {
//     const client = new MailtrapClient({ token: "9c1bf423e21d80ac6b7b51f9d6962479" });

//     await client.send({
//         from: { email: "info@demomailtrap.com" },
//         to: [{ email: "kenil.kmphitech@gmail.com" }],
//         subject: subject,
//         html: body
//     })
//         .then((response) => console.log(response))
//         .catch((err) => console.log("====================", err.message))
// }
module.exports = sendMail;
