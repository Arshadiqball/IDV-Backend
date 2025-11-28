const email_head = MAIL_URL + '/public/images/ehead.png';
const server_name = APP_NAME;
const email_footer = MAIL_URL + '/public/images/envelope.png';

function registerMail(name, otp) {
    let htmlContent = '<div style="margin:0;padding:0;font-family:Lato,Tahoma,Verdana,Segoe,sans-serif;font-size:14px"><table cellspacing="0" cellpadding="0" width="100%" bgcolor="#EEEEEE" style="vertical-align:top;border-collapse:collapse"><tbody><tr style="vertical-align:top;border-collapse:collapse"><td align="center" valign="top" style="vertical-align:top;border-collapse:collapse"><div style="min-width:320px;max-width:600px;width:100%;margin:0 auto"><div style="padding:0"><a href="#"><img align="center" border="0" src="' + email_head + '" alt="" title="" style="max-width:525px;width:87.5%;margin:10px auto 0" class="CToWUd"></a></div><div style="background:#fff;overflow:hidden;padding:0;max-width:525px;width:87.5%;text-align:left"><div style="padding:0 15px;margin-bottom:15px"><div style="font-size:18px;margin:0 0 5px;display:block;color:#000;text-decoration:none;text-align:center"><b>Dear ' + name + '!</b><br><br>Thank you for creating an account with ' + server_name + '.<br><br>To access your account we need you to finalize the verification process.<br><br>Your OTP code is: ' + otp + '<br></div></div><div style="color:#000;display:block;margin:10px 0;font-size:15px;text-align:center;text-decoration:none">Sincerely yours,<br>' + server_name + ' Team</div></div><div style="max-width:600px;margin-bottom:10px"><img src="' + email_footer + '" alt="" style="max-width:100%" class="CToWUd a6T" tabindex="0"><div class="a6S" dir="ltr" style="opacity:.01;left:1032px;top:1949.25px"><div id=":27g" class="T-I J-J5-Ji aQv T-I-ax7 L3 a5q" role="button" tabindex="0" data-tooltip-class="a1V"><div class="aSK J-J5-Ji aYr"></div></div></div></div></div></td></tr></tbody></table></div>';
    return htmlContent;
}

function forgotPasswordMail(name, otp) {
    let htmlContent = '<div style="margin:0;padding:0;font-family:Lato,Tahoma,Verdana,Segoe,sans-serif;font-size:14px"><table cellspacing="0" cellpadding="0" width="100%" bgcolor="#EEEEEE" style="vertical-align:top;border-collapse:collapse"><tbody><tr style="vertical-align:top;border-collapse:collapse"><td align="center" valign="top" style="vertical-align:top;border-collapse:collapse"><div style="min-width:320px;max-width:600px;width:100%;margin:0 auto"><div style="padding:0"><a href="#"><img align="center" border="0" src="' + email_head + '" alt="" title="" style="max-width:525px;width:87.5%;margin:10px auto 0" class="CToWUd"></a></div><div style="background:#fff;overflow:hidden;padding:0;max-width:525px;width:87.5%;text-align:left"><div style="padding:0 15px;margin-bottom:15px"><div style="font-size:18px;margin:0 0 5px;display:block;color:#000;text-decoration:none;text-align:center"><b>Hi ' + name + '!</b><br><br>We\'ve received a request to reset your password. If you didn\'t make the request, just ignore this email.<br>Your reset password OTP code is: ' + otp + '<br><br>If you have any questions or trouble logging on please contact an app administrator.</div></div><div style="color:#000;display:block;margin:10px 0;font-size:15px;text-align:center;text-decoration:none">Sincerely yours,<br>' + server_name + ' Team</div></div><div style="max-width:600px;margin-bottom:10px"><img src="' + email_footer + '" alt="" style="max-width:100%" class="CToWUd a6T" tabindex="0"><div class="a6S" dir="ltr" style="opacity:.01;left:1032px;top:1949.25px"><div id=":27g" class="T-I J-J5-Ji aQv T-I-ax7 L3 a5q" role="button" tabindex="0" data-tooltip-class="a1V"><div class="aSK J-J5-Ji aYr"></div></div></div></div></div></td></tr></tbody></table></div>';
    return htmlContent;
}

async function contactUsMail(name, email, subject, message) {
    let htmlContent = '<div style="margin:0;padding:0;font-family:Lato,Tahoma,Verdana,Segoe,sans-serif;font-size:14px"><table cellspacing="0" cellpadding="0" width="100%" bgcolor="#EEEEEE" style="vertical-align:top;border-collapse:collapse"><tbody><tr style="vertical-align:top;border-collapse:collapse"><td align="center" valign="top" style="vertical-align:top;border-collapse:collapse"><div style="min-width:320px;max-width:600px;width:100%;margin:0 auto"><div style="padding:0"><a href="#"><img align="center" border="0" src="' + email_head + '" style="max-width:525px;width:87.5%;margin:10px auto 0" class="CToWUd"></a></div><div style="background:#fff;overflow:hidden;padding:0;max-width:525px;width:87.5%;text-align:left"><div style="padding:0 15px;margin-bottom:15px"><div style="font-size:18px;margin:0 0 5px;display:block;color:#000;text-decoration:none;text-align:center"><b>User Information</b><br><br>Name : <b>' + name + '</b><br>Email : <b>' + email + '</b><br>Subject : <b>' + subject + '</b><br>Message : <b>' + message + '</b></div></div><div style="color:#000;display:block;margin:10px 0;font-size:15px;text-align:center;text-decoration:none">' + server_name + ' Support Team</div></div><div style="max-width:600px;margin-bottom:10px"><img src="' + email_footer + '" alt="" style="max-width:100%" class="CToWUd a6T" tabindex="0"><div class="a6S" dir="ltr" style="opacity:.01;left:1032px;top:1949.25px"><div id=":27g" class="T-I J-J5-Ji aQv T-I-ax7 L3 a5q" role="button" tabindex="0" data-tooltip-class="a1V"><div class="aSK J-J5-Ji aYr"></div></div></div></div></div></td></tr></tbody></table></div>';
    return htmlContent;
}

// async function venueStatusUpdate(name) {
//     let htmlContent = '<div style="margin:0;padding:0;font-family:Lato,Tahoma,Verdana,Segoe,sans-serif;font-size:14px"><table cellspacing="0" cellpadding="0" width="100%" bgcolor="#EEEEEE" style="vertical-align:top;border-collapse:collapse"><tbody><tr style="vertical-align:top;border-collapse:collapse"><td align="center" valign="top" style="vertical-align:top;border-collapse:collapse"><div style="min-width:320px;max-width:600px;width:100%;margin:0 auto"><div style="padding:0"><a href="#"><img align="center" border="0" src="' + email_head + '" alt="" title="" style="max-width:525px;width:87.5%;margin:10px auto 0" class="CToWUd"></a></div><div style="background:#fff;overflow:hidden;padding:0;max-width:525px;width:87.5%;text-align:left"><div style="padding:0 15px;margin-bottom:15px"><div style="font-size:18px;margin:0 0 5px;display:block;color:#000;text-decoration:none;text-align:center"><b>Dear ' + name + '!</b><br><br>' + message + '</div></div><div style="color:#000;display:block;margin:10px 0;font-size:15px;text-align:center;text-decoration:none">Sincerely yours,<br>' + server_name + ' Team</div></div><div style="max-width:600px;margin-bottom:10px"><img src="' + email_footer + '" alt="" style="max-width:100%" class="CToWUd a6T" tabindex="0"><div class="a6S" dir="ltr" style="opacity:.01;left:1032px;top:1949.25px"><div id=":27g" class="T-I J-J5-Ji aQv T-I-ax7 L3 a5q" role="button" tabindex="0" data-tooltip-class="a1V"><div class="aSK J-J5-Ji aYr"></div></div></div></div></div></td></tr></tbody></table></div>';
//     return htmlContent;
// }


async function sendLoginCredentialsMail(name, email, password) {
    let htmlContent = `
    <div style="margin:0;padding:0;font-family:Lato,Tahoma,Verdana,Segoe,sans-serif;font-size:14px">
        <table cellspacing="0" cellpadding="0" width="100%" bgcolor="#EEEEEE" style="vertical-align:top;border-collapse:collapse">
            <tbody>
                <tr style="vertical-align:top;border-collapse:collapse">
                    <td align="center" valign="top" style="vertical-align:top;border-collapse:collapse">
                        <div style="min-width:320px;max-width:600px;width:100%;margin:0 auto">
                            <div style="padding:0">
                                <a href="#"><img align="center" border="0" src="${email_head}" alt="" title="" style="max-width:525px;width:87.5%;margin:10px auto 0"></a>
                            </div>
                            <div style="background:#fff;overflow:hidden;padding:0;max-width:525px;width:87.5%;text-align:left">
                                <div style="padding:15px;margin-bottom:15px">
                                    <div style="font-size:18px;margin:0 0 5px;display:block;color:#000;text-decoration:none;text-align:center">
                                        <b>Hi ${name}!</b>
                                        <br><br>
                                        Welcome to <b>${server_name}</b>! We’re thrilled to have you as part of our community. Below are your login credentials to get started:
                                        <br><br>
                                        <strong>Email:</strong> ${email}
                                        <br>
                                        <strong>Password:</strong> ${password}
                                        <br><br>
                                        Please keep your login credentials secure. If you have any questions or trouble logging in, please contact our support team.
                                        <br><br>
                                        What’s next?
  <br><br>
  Please download the La Dolce Vita Entertainment application and use the above credentials
    <br><br>
    If you encounter any issues logging in, feel free to reach out to our support team at <a href="mailto:help@ladolcevitaentertainment.com" style="color:#1a73e8;">help@ladolcevitaentertainment.com</a>
        <br><br>
        We’re excited for you to start your journey with us!
         <br><br>
                                    </div>
                                </div>
                                <div style="color:#000;display:block;margin:10px 0;font-size:15px;text-align:center;text-decoration:none">
                                    Sincerely yours,<br>
                                    ${server_name} Team
                                </div>
                            </div>
                            <div style="max-width:600px;margin-bottom:10px">
                                <img src="${email_footer}" alt="" style="max-width:100%">
                            </div>
                        </div>
                    </td>
                </tr>
            </tbody>
        </table>
    </div>`;
    return htmlContent;
}

// function venueLoginCredentialMail(name, email, password) {
//     let htmlContent = `
//         <div style="margin:0;padding:0;font-family:Lato,Tahoma,Verdana,Segoe,sans-serif;font-size:14px">
//             <table cellspacing="0" cellpadding="0" width="100%" bgcolor="#EEEEEE" style="vertical-align:top;border-collapse:collapse">
//                 <tbody>
//                     <tr style="vertical-align:top;border-collapse:collapse">
//                         <td align="center" valign="top" style="vertical-align:top;border-collapse:collapse">
//                             <div style="min-width:320px;max-width:600px;width:100%;margin:0 auto">
//                                 <div style="padding:0">
//                                     <a href="#"><img align="center" border="0" src="${email_head}" alt="Welcome to ${server_name}" title="Welcome to ${server_name}" style="max-width:525px;width:87.5%;margin:10px auto 0"></a>
//                                 </div>
//                                 <div style="background:#fff;overflow:hidden;padding:0;max-width:525px;width:87.5%;text-align:left">
//                                     <div style="padding:0 15px;margin-bottom:15px">
//                                         <div style="font-size:18px;margin:0 0 5px;display:block;color:#000;text-decoration:none;text-align:center">
//                                             <b>Hi ${name},</b>
//                                             <br><br>
//                                             Welcome to <b>${server_name}</b>! We’re thrilled to have you as part of our community. Below are your login credentials to get started:
//                                             <br><br>
//                                             <b>Email:</b> ${email}<br>
//                                             <b>Password:</b> ${password}<br><br>
//                                             Please use these credentials to log in to your account.<br><br>
//                                             If you have any questions or face any issues, feel free to contact our support team.<br><br>
//                                             Welcome aboard! We’re excited to have you with us.
//                                         </div>
//                                     </div>
//                                     <div style="color:#000;display:block;margin:10px 0;font-size:15px;text-align:center;text-decoration:none">
//                                         Sincerely yours,<br>${server_name} Team
//                                     </div>
//                                 </div>
//                                 <div style="max-width:600px;margin-bottom:10px">
//                                     <img src="${email_footer}" alt="" style="max-width:100%">
//                                 </div>
//                             </div>
//                         </td>
//                     </tr>
//                 </tbody>
//             </table>
//         </div>
//     `;
//     return htmlContent;
// }


async function venueLoginCredentialMail(name, email, password) {
    let htmlContent = `
    <div style="margin:0;padding:0;font-family:Lato,Tahoma,Verdana,Segoe,sans-serif;font-size:14px">
    <table cellspacing="0" cellpadding="0" width="100%" bgcolor="#EEEEEE" style="vertical-align:top;border-collapse:collapse">
        <tbody>
            <tr style="vertical-align:top;border-collapse:collapse">
                <td align="center" valign="top" style="vertical-align:top;border-collapse:collapse">
                    <div style="min-width:320px;max-width:600px;width:100%;margin:0 auto">
                        <div style="padding:0">
                            <a href="#"><img align="center" border="0" src="${email_head}" alt="Welcome to ${server_name}" title="Welcome to ${server_name}" style="max-width:525px;width:87.5%;margin:10px auto 0"></a>
                        </div>
                        <div style="background:#fff;overflow:hidden;padding:0;max-width:525px;width:87.5%;text-align:left">
                            <div style="padding:0 15px;margin-bottom:15px">
                                <div style="font-size:18px;margin:0 0 5px;display:block;color:#000;text-decoration:none;text-align:center">
                                    <b>Hi ${name},</b><br><br>
                                    Welcome to La Dolce Vita Entertainment! We’re thrilled to have you as part of our community. Below are your login credentials to get started.<br><br>
                                    <b>Email:</b> ${email}<br>
                                    <b>Password:</b> ${password}<br><br>
                                    
                                    What’s next? <br><br>
                                    Please download the La Dolce Vita Entertainment application and use the above credentials to log in.<br><br>
                                    If you encounter any issues logging in, feel free to reach out to our support team at <a href="mailto:help@ladolcevitaentertainment.com" style="color:#1a73e8;">help@ladolcevitaentertainment.com</a>
                                    <br><br>
                                    We’re excited for you to start your journey with us!
                                </div>
                            </div>
                            <div style="color:#000;display:block;margin:10px 0;font-size:15px;text-align:center;text-decoration:none">
                                Sincerely yours,<br>${server_name} Team
                            </div>
                        </div>
                        <div style="max-width:600px;margin-bottom:10px">
                            <img src="${email_footer}" alt="" style="max-width:100%">
                        </div>
                    </div>
                </td>
            </tr>
        </tbody>
    </table>
</div>`;
    return htmlContent;
}

function memberLoginCredentialMail(name, email, password) {
    let htmlContent = `
    <div style="margin:0;padding:0;font-family:Lato,Tahoma,Verdana,Segoe,sans-serif;font-size:14px">
    <table cellspacing="0" cellpadding="0" width="100%" bgcolor="#EEEEEE" style="vertical-align:top;border-collapse:collapse">
        <tbody>
            <tr style="vertical-align:top;border-collapse:collapse">
                <td align="center" valign="top" style="vertical-align:top;border-collapse:collapse">
                    <div style="min-width:320px;max-width:600px;width:100%;margin:0 auto">
                        <div style="padding:0">
                            <a href="#"><img align="center" border="0" src="${email_head}" alt="Welcome to ${server_name}" title="Welcome to ${server_name}" style="max-width:525px;width:87.5%;margin:10px auto 0"></a>
                        </div>
                        <div style="background:#fff;overflow:hidden;padding:0;max-width:525px;width:87.5%;text-align:left">
                            <div style="padding:0 15px;margin-bottom:15px">
                                <div style="font-size:18px;margin:0 0 5px;display:block;color:#000;text-decoration:none;text-align:center">
                                    <b>Hi ${name},</b><br><br>
                                    Welcome to La Dolce Vita Entertainment! We’re thrilled to have you as part of our community. Below are your login credentials to get started.<br><br>
                                    <b>Email:</b> ${email}<br>
                                    <b>Password:</b> ${password}<br><br>
                                    
                                    What’s next? <br><br>
                                    Please download the La Dolce Vita Entertainment application and use the above credentials to log in.<br><br>
                                    If you encounter any issues logging in, feel free to reach out to our support team at:
                                    <a href="mailto:help@ladolcevitaentertainment.com" style="color:#1a73e8;">help@ladolcevitaentertainment.com</a>
                                     <br><br>
                                    We’re excited for you to start your journey with us!
                                </div>
                            </div>
                            <div style="color:#000;display:block;margin:10px 0;font-size:15px;text-align:center;text-decoration:none">
                                Sincerely yours,<br>${server_name} Team
                            </div>
                        </div>
                        <div style="max-width:600px;margin-bottom:10px">
                            <img src="${email_footer}" alt="" style="max-width:100%">
                        </div>
                    </div>
                </td>
            </tr>
        </tbody>
    </table>
</div>
    `;
    return htmlContent;
}
// async function memberLoginCredentialMail(name, email, password) {
//     let htmlContent = `
//     <div style="margin:0;padding:0;font-family:Lato,Tahoma,Verdana,Segoe,sans-serif;font-size:14px">
//     <table cellspacing="0" cellpadding="0" width="100%" bgcolor="#EEEEEE" style="vertical-align:top;border-collapse:collapse">
//         <tbody>
//             <tr style="vertical-align:top;border-collapse:collapse">
//                 <td align="center" valign="top" style="vertical-align:top;border-collapse:collapse">
//                     <div style="min-width:320px;max-width:600px;width:100%;margin:0 auto">
//                         <div style="padding:0">
//                             <a href="#"><img align="center" border="0" src="${email_head}" alt="" title="" style="max-width:525px;width:87.5%;margin:10px auto 0"></a>
//                         </div>
//                         <div style="background:#fff;overflow:hidden;padding:20px;max-width:525px;width:87.5%;text-align:left">
//                         <h2 style="color:#000;text-align:center;">Hi ${name},</h2>
//                         <p style="color:#000;font-size:18px;line-height:1.6;margin:0 0 15px;text-align:center;">
//                             Welcome to La Dolce Vita Entertainment! We’re thrilled to have you as part of our community.
//                         </p>
//                         <p style="color:#000;font-size:18px;line-height:1.6;margin:0 0 15px;text-align:center;">
//                             Below are your login credentials to get started:
//                         </p>
//                         <table style="width:100%;margin:20px 0;border-collapse:collapse;">
//                             <tbody>
//                                 <tr>
//                                     <td style="text-align:left;padding:8px 0;border-bottom:1px solid #ddd;">
//                                         <strong>Email:</strong>
//                                     </td>
//                                     <td style="text-align:right;padding:8px 0;border-bottom:1px solid #ddd;">
//                                         ${email}
//                                     </td>
//                                 </tr>
//                                 <tr>
//                                     <td style="text-align:left;padding:8px 0;border-bottom:1px solid #ddd;">
//                                         <strong>Password:</strong>
//                                     </td>
//                                     <td style="text-align:right;padding:8px 0;border-bottom:1px solid #ddd;">
//                                         ${password}
//                                     </td>
//                                 </tr>
//                             </tbody>
//                         </table>
//                         <p style="color:#000;font-size:18px;line-height:1.6;margin:0 0 15px;">
//                             What’s next? Please download the La Dolce Vita Entertainment application and use the above credentials to log in.
//                         </p>
//                         <p style="color:#000;font-size:18px;line-height:1.6;margin:0 0 15px;">
//                             If you encounter any issues logging in, feel free to reach out to our support team at <a href="mailto:help@ladolcevitaentertainment.com" style="color:#007bff;">help@ladolcevitaentertainment.com</a>.
//                         </p>
//                         <p style="color:#000;font-size:15px;line-height:1.6;margin:0 0 15px;text-align:center;">
//                             We’re excited for you to start your journey with us!
//                         </p>
//                         <p style="color:#000;font-size:15px;line-height:1.6;margin:0 0 15px;text-align:center;">
//                             Sincerely yours,<br>La Dolce Vita Entertainment Team
//                         </p>
//                     </div>
//                         <div style="max-width:600px;margin-bottom:10px">
//                             <img src="${email_footer}" alt="" style="max-width:100%">
//                         </div>
//                     </div>
//                 </td>
//             </tr>
//         </tbody>
//     </table>
// </div>`;
//     return htmlContent;
// }

async function sendEventInvitationMail(userName, eventName, email) {
    const htmlContent = `
    <div style="font-family: Arial, sans-serif; font-size: 14px; line-height: 1.6; color: #333; background-color: #f9f9f9; padding: 20px;">
        <div style="max-width: 600px; margin: auto; background-color: #ffffff; padding: 20px; border-radius: 8px; box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);">
            <div style="text-align: center;">
                <h2 style="color: #007BFF; margin: 0;">Hello ${userName},</h2>
                <p style="color: #555;">You are invited to <strong>${eventName}</strong>!</p>
            </div>
            <div style="margin: 20px 0; text-align: center;">
                <p style="font-size: 18px; font-weight: bold; color: #333;">To join, please sign up using the details below:</p>
                <p style="font-size: 18px; color: #007BFF; margin: 10px 0;"><strong>${email}</strong></p>
            </div>
            <p style="color: #555; text-align: center;">
                If you have any questions or need assistance, feel free to reach out to our support team at 
                <a href="mailto:support@yourcompany.com" style="color: #007BFF; text-decoration: none;">support@yourcompany.com</a>.
            </p>
            <p style="color: #555; text-align: center; margin-top: 20px;">
                Best regards, <br>
                <strong>The La Dolce Vita Entertainment Team</strong>
            </p>
        </div>
    </div>
    `;

    return htmlContent;
}


//kenil content
// function rejectMail(name, reject_reason) {
//     let htmlContent = `
//     <div style="margin:0;padding:0;font-family:Lato,Tahoma,Verdana,Segoe,sans-serif;font-size:14px">
//     <table cellspacing="0" cellpadding="0" width="100%" bgcolor="#EEEEEE" style="vertical-align:top;border-collapse:collapse">
//         <tbody>
//             <tr style="vertical-align:top;border-collapse:collapse">
//                 <td align="center" valign="top" style="vertical-align:top;border-collapse:collapse">
//                     <div style="min-width:320px;max-width:600px;width:100%;margin:0 auto">
//                         <div style="padding:0">
//                             <a href="#"><img align="center" border="0" src="${email_head}" alt="Welcome to ${server_name}" title="Welcome to ${server_name}" style="max-width:525px;width:87.5%;margin:10px auto 0"></a>
//                         </div>
//                         <div style="background:#fff;overflow:hidden;padding:0;max-width:525px;width:87.5%;text-align:left">
//                             <div style="padding:0 15px;margin-bottom:15px">
//                                 <div style="font-size:18px;margin:0 0 5px;display:block;color:#000;text-decoration:none;text-align:center">
//                                     <b>Hi ${name},</b><br><br>
//                                     Thank you for your interest in joining La Dolce Vita Entertainment. After reviewing your application, we have the following update:<br>
//                                     <br>
//                                     If there is a personal message included below, your application requires updates before it can be approved. Please follow the instructions in the message and resubmit your application for further review.<br>
//                                     <br>
//                                    If no personal message is provided, we regret to inform you that your application has not been successful at this time.<br>
// <br>
//                     <b>${reject_reason}</b>
// <br>


// <br>                                    We appreciate the time and effort you put into applying and wish you the best in your endeavors.
// <br>                                 </div>                             </div>                             <div style="color:#000;display:block;margin:10px 0;font-size:15px;text-align:center;text-decoration:none">                                 Sincerely,<br>${server_name} Team                             </div>                         </div>                         <div style="max-width:600px;margin-bottom:10px">                             <img src="${email_footer}" alt="" style="max-width:100%">                         </div>                     </div>                 </td>             </tr>         </tbody>     </table> </div>     `;
//     return htmlContent;
// }

//client content
function rejectMail(name, reject_reason) {
    let htmlContent = `
    <div style="margin:0;padding:0;font-family:Lato,Tahoma,Verdana,Segoe,sans-serif;font-size:14px;text-align:center;">
    <table cellspacing="0" cellpadding="0" width="100%" bgcolor="#EEEEEE" style="vertical-align:top;border-collapse:collapse;">
        <tbody>
            <tr style="vertical-align:top;border-collapse:collapse;">
                <td align="center" valign="top" style="vertical-align:top;border-collapse:collapse;">
                    <div style="min-width:320px;max-width:600px;width:100%;margin:0 auto;">
                        <div style="padding:0;text-align:center;">
                            <a href="#">
                                <img align="center" border="0" src="${email_head}" 
                                     alt="La Dolce Vita Entertainment" 
                                     title="La Dolce Vita Entertainment" 
                                     style="max-width:525px;width:87.5%;margin:10px auto 0;">
                            </a>
                        </div>
                        <div style="background:#fff;overflow:hidden;padding:20px;max-width:484px;width:87.5%;text-align:center;margin:0px auto;">
                            <h2 style="color:#000;text-align:center;">Dear ${name},</h2>
                            <p style="color:#000;font-size:18px;line-height:1.6;margin:0 0 15px;">
                                Thank you for applying to join La Dolce Vita Entertainment.
                            </p>
                            <p style="color:#000;font-size:18px;line-height:1.6;margin:0 0 15px;">
                                After reviewing your application, we regret to inform you that it has not been successful at this time.
                            </p>
                            <p style="color:#000;font-size:18px;line-height:1.6;margin:0 0 15px;">
                                <b>${reject_reason}</b>
                            </p>
                            <p style="color:#000;font-size:18px;line-height:1.6;margin:0 0 15px;">
                                If you have any questions or would like feedback, feel free to reach out to us.
                            </p>
                            <p style="color:#000;font-size:15px;line-height:1.6;margin:0 0 15px;text-align:center;">
                                Best regards,<br>The La Dolce Vita Entertainment Team
                            </p>
                        </div>
                        <div style="max-width:600px;margin:0px auto 0;text-align:center;">
                            <img src="${email_footer}" alt="" style="max-width:100%;">
                        </div>
                    </div>
                </td>
            </tr>
        </tbody>
    </table>
</div>
   `;
    return htmlContent;
}

function EventAssignedMail(name) {
    let htmlContent = `<div style="margin:0;padding:0;font-family:Lato,Tahoma,Verdana,Segoe,sans-serif;font-size:14px">
    <table cellspacing="0" cellpadding="0" width="100%" bgcolor="#EEEEEE" style="vertical-align:top;border-collapse:collapse">
        <tbody>
            <tr style="vertical-align:top;border-collapse:collapse">
                <td align="center" valign="top" style="vertical-align:top;border-collapse:collapse">
                    <div style="min-width:320px;max-width:600px;width:100%;margin:0 auto">
                        <div style="padding:0">
                            <a href="#">
                                <img align="center" border="0" src="${email_head}" alt="Welcome to ${server_name}" 
                                     title="Welcome to ${server_name}" style="max-width:525px;width:87.5%;margin:10px auto 0">
                            </a>
                        </div>
                        <div style="background:#fff;overflow:hidden;padding:0;max-width:525px;width:87.5%;text-align:left">
                            <div style="padding:20px;text-align:center">
                                <h2 style="color:#000;margin-bottom:15px;">Hi ${name},</h2>
                                <p style="color:#000;font-size:18px;line-height:1.6;margin:0 0 15px;">
                                    We are pleased to inform you that an event has been assigned to your venue.
                                </p>
                               
                                <p style="color:#000;font-size:18px;line-height:1.6;margin:0 0 15px;">
                                    Please make the necessary arrangements to ensure a smooth execution of the event. If you have any questions or need assistance, feel free to contact us.
                                </p>
                                <p style="color:#000;font-size:18px;line-height:1.6;margin:0 0 15px;">
                                    Thank you for your cooperation and dedication to making this event a success!
                                </p>
                            </div>
                            <div style="color:#000;display:block;margin:10px 0;font-size:15px;text-align:center;text-decoration:none">
                                Sincerely,<br>${server_name} Team
                            </div>
                        </div>
                        <div style="max-width:600px;margin-bottom:10px">
                            <img src="${email_footer}" alt="" style="max-width:100%">
                        </div>
                    </div>
                </td>
            </tr>
        </tbody>
    </table>
</div>
    `;
    return htmlContent;
}

//kenil content
// function RegistrationApprovalMail(name) {
//     let htmlContent = `<div style="margin:0;padding:0;font-family:Lato,Tahoma,Verdana,Segoe,sans-serif;font-size:14px">
//     <table cellspacing="0" cellpadding="0" width="100%" bgcolor="#EEEEEE" style="vertical-align:top;border-collapse:collapse">
//         <tbody>
//             <tr style="vertical-align:top;border-collapse:collapse">
//                 <td align="center" valign="top" style="vertical-align:top;border-collapse:collapse">
//                     <div style="min-width:320px;max-width:600px;width:100%;margin:0 auto">
//                         <div style="padding:0">
//                             <a href="#">
//                                 <img align="center" border="0" src="${email_head}" alt="Welcome to ${server_name}" 
//                                      title="Welcome to ${server_name}" style="max-width:525px;width:87.5%;margin:10px auto 0">
//                             </a>
//                         </div>
//                         <div style="background:#fff;overflow:hidden;padding:0;max-width:525px;width:87.5%;text-align:left">
//                             <div style="padding:20px;text-align:center">
//                                 <h2 style="color:#000;margin-bottom:15px;">Hi ${name},</h2>
//                                 <p style="color:#000;font-size:18px;line-height:1.6;margin:0 0 15px;">
//                                     We are delighted to inform you that your registration has been approved by our admin team.
//                                 </p>
//                                 <p style="color:#000;font-size:18px;line-height:1.6;margin:0 0 15px;">
//                                     You now have access to our platform and all its features. We encourage you to log in to your account and explore the services available to you.
//                                 </p>
//                                 <p style="color:#000;font-size:18px;line-height:1.6;margin:0 0 15px;">
//                                     If you have any questions or need assistance, please do not hesitate to contact us. Our support team is here to help!
//                                 </p>
//                                 <p style="color:#000;font-size:15px;line-height:1.6;margin:20px 0 0;">
//                                     Thank you for joining ${server_name}. We look forward to serving you!
//                                 </p>
//                             </div>
//                             <div style="color:#000;display:block;margin:10px 0;font-size:15px;text-align:center;text-decoration:none">
//                                 Sincerely,<br>${server_name} Team
//                             </div>
//                         </div>
//                         <div style="max-width:600px;margin-bottom:10px">
//                             <img src="${email_footer}" alt="" style="max-width:100%">
//                         </div>
//                     </div>
//                 </td>
//             </tr>
//         </tbody>
//     </table>
// </div>`;
//     return htmlContent;
// }

function RegistrationApprovalMail(name) {
    let htmlContent = `
    <div style="margin:0;padding:0;font-family:Lato,Tahoma,Verdana,Segoe,sans-serif;font-size:14px">
    <table cellspacing="0" cellpadding="0" width="100%" bgcolor="#EEEEEE" style="vertical-align:top;border-collapse:collapse">
        <tbody>
            <tr style="vertical-align:top;border-collapse:collapse">
                <td align="center" valign="top" style="vertical-align:top;border-collapse:collapse">
                    <div style="min-width:320px;max-width:600px;width:100%;margin:0 auto">
                        <div style="padding:0">
                            <a href="#">
                                <img align="center" border="0" src="${email_head}" 
                                     alt="Welcome to La Dolce Vita Entertainment" 
                                     title="Welcome to La Dolce Vita Entertainment" 
                                     style="max-width:525px;width:87.5%;margin:10px auto 0">
                            </a>
                        </div>
                        <div style="background:#fff;overflow:hidden;padding:20px;max-width:485px;width:87.5%;text-align:center">
                            <h2 style="color:#000;text-align:center;">Dear ${name},</h2>
                            <p style="color:#000;font-size:18px;line-height:1.6;margin:0 0 15px;">
                                We are delighted to inform you that your registration has been approved by our admin team!
                            </p>
                            <p style="color:#000;font-size:18px;line-height:1.6;margin:0 0 15px;">
                                You can now log in to your account using the same email and password you registered with to access our platform and explore all its features.
                            </p>
                            <p style="color:#000;font-size:18px;line-height:1.6;margin:0 0 15px;">
                                If you’ve forgotten your password, simply use the “Forgot Password” option on the login screen to reset it.
                            </p>
                            <p style="color:#000;font-size:18px;line-height:1.6;margin:0 0 15px;">
                                Thank you for joining <strong>La Dolce Vita Entertainment</strong>. We look forward to having you as part of our community!
                            </p>
                            <p style="color:#000;font-size:15px;line-height:1.6;margin:0 0 15px;text-align:center;">
                                Best regards,<br>
                                <strong>The La Dolce Vita Entertainment Team</strong>
                            </p>
                        </div>
                        <div style="max-width:600px;margin-bottom:10px">
                            <img src="${email_footer}" alt="" style="max-width:100%">
                        </div>
                    </div>
                </td>
            </tr>
        </tbody>
    </table>
</div>
    `;
    return htmlContent;
}

function passwordUpdatedMail(name, email, password) {
    let htmlContent = `
    <div style="margin:0;padding:0;font-family:Lato,Tahoma,Verdana,Segoe,sans-serif;font-size:14px">
        <table cellspacing="0" cellpadding="0" width="100%" bgcolor="#EEEEEE" style="vertical-align:top;border-collapse:collapse">
            <tbody>
                <tr style="vertical-align:top;border-collapse:collapse">
                    <td align="center" valign="top" style="vertical-align:top;border-collapse:collapse">
                        <div style="min-width:320px;max-width:600px;width:100%;margin:0 auto">
                            <div style="padding:0">
                                <a href="#">
                                    <img align="center" border="0" src="${email_head}" 
                                         alt="Password Updated" 
                                         title="Password Updated" 
                                         style="max-width:525px;width:87.5%;margin:10px auto 0">
                                </a>
                            </div>
                            <div style="background:#fff;overflow:hidden;padding:20px;max-width:525px;width:87.5%;text-align:center">
                                <h2 style="color:#000;text-align:center;">Hi ${name},</h2>
                                <p style="color:#000;font-size:18px;line-height:1.6;margin:0 0 15px;">
                                    We wanted to let you know that your account password has been updated by the admin.
                                </p>
                                <p style="color:#000;font-size:18px;line-height:1.6;margin:0 0 15px;">
                                    Here are your updated login details:
                                </p>
                                <table style="width:100%;margin:20px 0;border-collapse:collapse;">
                                    <tbody>
                                        <tr>
                                            <td style="text-align:left;padding:8px 0;border-bottom:1px solid #ddd;">
                                                <strong>Email:</strong>
                                            </td>
                                            <td style="text-align:right;padding:8px 0;border-bottom:1px solid #ddd;">
                                                ${email}
                                            </td>
                                        </tr>
                                        <tr>
                                            <td style="text-align:left;padding:8px 0;border-bottom:1px solid #ddd;">
                                                <strong>New Password:</strong>
                                            </td>
                                            <td style="text-align:right;padding:8px 0;border-bottom:1px solid #ddd;">
                                                ${password}
                                            </td>
                                        </tr>
                                    </tbody>
                                </table>
                                <p style="color:#000;font-size:18px;line-height:1.6;margin:0 0 15px;">
                                    For security reasons, we recommend changing your password after your next login.
                                </p>
                                <p style="color:#000;font-size:18px;line-height:1.6;margin:0 0 15px;">
                                    If you did not request this change, please contact us immediately.
                                </p>
                                <p style="color:#000;font-size:15px;line-height:1.6;margin:0 0 15px;text-align:center;">
                                    Thank you,<br>${server_name} Team
                                </p>
                            </div>
                            <div style="max-width:600px;margin-bottom:10px">
                                <img src="${email_footer}" alt="" style="max-width:100%">
                            </div>
                        </div>
                    </td>
                </tr>
            </tbody>
        </table>
    </div>`;
    return htmlContent;
}

function freezeMailSend(name, reason) {
    let htmlContent = `
    <div style="margin:0;padding:0;font-family:Lato,Tahoma,Verdana,Segoe,sans-serif;font-size:14px">
        <table cellspacing="0" cellpadding="0" width="100%" bgcolor="#EEEEEE" style="vertical-align:top;border-collapse:collapse">
            <tbody>
                <tr style="vertical-align:top;border-collapse:collapse">
                    <td align="center" valign="top" style="vertical-align:top;border-collapse:collapse">
                        <div style="min-width:320px;max-width:600px;width:100%;margin:0 auto">
                            <div style="padding:0">
                                <a href="#">
                                    <img align="center" border="0" src="${email_head}" 
                                         alt="Account Suspended" 
                                         title="Account Suspended" 
                                         style="max-width:525px;width:87.5%;margin:10px auto 0">
                                </a>
                            </div>
                            <div style="background:#fff;overflow:hidden;padding:20px;max-width:484px;width:87.5%;text-align:center">
                                <h2 style="color:#000;text-align:center;">Hi ${name},</h2>
                                <p style="color:#000;font-size:18px;line-height:1.6;margin:0 0 15px;">
                                    Your account has been temporarily suspended for the following reason:
                                </p>
                                <p >
                                    <b>${reason}</b>
                                </p>
                                <p style="color:#000;font-size:18px;line-height:1.6;margin:0 0 15px;">
                                    If you have any questions or need further assistance, please contact us at 
                                    <a href="mailto:help@ladolcevitaentertainment.com" 
                                       style="color:#007BFF;text-decoration:none;">
                                       help@ladolcevitaentertainment.com
                                    </a>
                                </p>
                                <p style="color:#000;font-size:15px;line-height:1.6;margin:0 0 15px;text-align:center;">
                                    Thank you,<br>La Dolce Vita Entertainment Team
                                </p>
                            </div>
                            <div style="max-width:600px;margin-bottom:10px">
                                <img src="${email_footer}" alt="" style="max-width:100%">
                            </div>
                        </div>
                    </td>
                </tr>
            </tbody>
        </table>
    </div>`;
    return htmlContent;
}

function unFreezeMailSend(name) {
    let htmlContent = `
    <div style="margin:0;padding:0;font-family:Lato,Tahoma,Verdana,Segoe,sans-serif;font-size:14px">
    <table cellspacing="0" cellpadding="0" width="100%" bgcolor="#EEEEEE" style="vertical-align:top;border-collapse:collapse">
        <tbody>
            <tr style="vertical-align:top;border-collapse:collapse">
                <td align="center" valign="top" style="vertical-align:top;border-collapse:collapse">
                    <div style="min-width:320px;max-width:600px;width:100%;margin:0 auto">
                        <div style="padding:0">
                            <a href="#">
                                <img align="center" border="0" src="${email_head}" 
                                     alt="Account Unfrozen" 
                                     title="Account Unfrozen" 
                                     style="max-width:525px;width:87.5%;margin:10px auto 0">
                            </a>
                        </div>
                        <div style="background:#fff;overflow:hidden;padding:20px;max-width:484px;width:87.5%;text-align:left">
                            <h2 style="color:#000;text-align:center;">Dear ${name},</h2>
                            <p style="color:#000;font-size:18px;line-height:1.6;margin:0 0 15px;">
                                We’re pleased to inform you that your account has been unfrozen and is now fully accessible.
                            </p>
                            <p style="color:#000;font-size:18px;line-height:1.6;margin:0 0 15px;">
                                Your email and password have not been changed. You can use them to log back in and resume using your account.
                            </p>
                            <p style="color:#000;font-size:18px;line-height:1.6;margin:0 0 15px;">
                                If you have any questions or need further assistance, please contact us at 
                                <a href="mailto:help@ladolcevitaentertainment.com" style="color:#007bff;text-decoration:none;">help@ladolcevitaentertainment.com</a>
                            </p>
                            <p style="color:#000;font-size:15px;line-height:1.6;margin:0 0 15px;text-align:center;">
                                Best regards,<br>La Dolce Vita Entertainment Team
                            </p>
                        </div>
                        <div style="max-width:600px;margin-bottom:10px">
                            <img src="${email_footer}" alt="" style="max-width:100%">
                        </div>
                    </div>
                </td>
            </tr>
        </tbody>
    </table>
</div>`;
    return htmlContent;
}

function deleteAccountMailSend(name, reason) {
    let htmlContent = `
    <div style="margin:0;padding:0;font-family:Lato,Tahoma,Verdana,Segoe,sans-serif;font-size:14px">
        <table cellspacing="0" cellpadding="0" width="100%" bgcolor="#EEEEEE" style="vertical-align:top;border-collapse:collapse">
            <tbody>
                <tr style="vertical-align:top;border-collapse:collapse">
                    <td align="center" valign="top" style="vertical-align:top;border-collapse:collapse">
                        <div style="min-width:320px;max-width:600px;width:100%;margin:0 auto">
                            <div style="padding:0">
                                <a href="#">
                                    <img align="center" border="0" src="${email_head}" 
                                         alt="Account Deletion Notice" 
                                         title="Account Deletion Notice" 
                                         style="max-width:525px;width:87.5%;margin:10px auto 0">
                                </a>
                            </div>
                            <div style="background:#fff;overflow:hidden;padding:20px;max-width:484px;width:87.5%;text-align:center">
                                <h2 style="color:#000;text-align:center;">Dear ${name},</h2>
                                <p style="color:#000;font-size:18px;line-height:1.6;margin:0 0 15px;">
                                    We regret to inform you that your account has been permanently deleted.
                                </p>
                                <p style="color:#000;font-size:18px;line-height:1.6;margin:0 0 15px;">
                                    Reason for deletion: <b>${reason}</b>
                                </p>
                                <p style="color:#000;font-size:18px;line-height:1.6;margin:0 0 15px;">
                                    If you have any questions or require further assistance, please reach out to us at
                                    <a href="mailto:help@ladolcevitaentertainment.com" style="color:#007bff;text-decoration:none;">
                                        help@ladolcevitaentertainment.com
                                    </a>
                                </p>
                                <p style="color:#000;font-size:15px;line-height:1.6;margin:0 0 15px;text-align:center;">
                                    Best regards,<br>La Dolce Vita Entertainment Team
                                </p>
                            </div>
                            <div style="max-width:600px;margin-bottom:10px">
                                <img src="${email_footer}" alt="" style="max-width:100%">
                            </div>
                        </div>
                    </td>
                </tr>
            </tbody>
        </table>
    </div>`;
    return htmlContent;
}

function restoreAccountMailSend(name) {
    let htmlContent = `
    <div style="margin:0;padding:0;font-family:Lato,Tahoma,Verdana,Segoe,sans-serif;font-size:14px">
        <table cellspacing="0" cellpadding="0" width="100%" bgcolor="#EEEEEE" style="vertical-align:top;border-collapse:collapse">
            <tbody>
                <tr style="vertical-align:top;border-collapse:collapse">
                    <td align="center" valign="top" style="vertical-align:top;border-collapse:collapse">
                        <div style="min-width:320px;max-width:600px;width:100%;margin:0 auto">
                            <div style="padding:0">
                                <a href="#">
                                    <img align="center" border="0" src="${email_head}" 
                                         alt="Account Restored" 
                                         title="Account Restored" 
                                         style="max-width:525px;width:87.5%;margin:10px auto 0">
                                </a>
                            </div>
                            <div style="background:#fff;overflow:hidden;padding:20px;max-width:484px;width:87.5%;text-align:center">
                                <h2 style="color:#000;text-align:center;">Hi ${name},</h2>
                                <p style="color:#000;font-size:18px;line-height:1.6;margin:0 0 15px;">
                                    We are happy to inform you that your account has been successfully restored and is now fully accessible.
                                </p>
                                <p style="color:#000;font-size:18px;line-height:1.6;margin:0 0 15px;">
                                    You can use your previous email and password to log back in and continue using your account.
                                </p>
                                <p style="color:#000;font-size:18px;line-height:1.6;margin:0 0 15px;">
                                    If you have any questions or need further assistance, please don't hesitate to contact us at 
                                    <a href="mailto:help@ladolcevitaentertainment.com" style="color:#1a73e8;">help@ladolcevitaentertainment.com</a>
                                </p>
                                <p style="color:#000;font-size:15px;line-height:1.6;margin:0 0 15px;text-align:center;">
                                    Thank you,<br>
                                    La Dolce Vita Entertainment Team
                                </p>
                            </div>
                            <div style="max-width:600px;margin-bottom:10px">
                                <img src="${email_footer}" alt="" style="max-width:100%">
                            </div>
                        </div>
                    </td>
                </tr>
            </tbody>
        </table>
    </div>`;
    return htmlContent;
}

function rejectVenueMail(name, reject_reason) {
    let htmlContent = `
    <div style="margin:0;padding:0;font-family:Lato,Tahoma,Verdana,Segoe,sans-serif;font-size:14px;text-align:center;">
    <table cellspacing="0" cellpadding="0" width="100%" bgcolor="#EEEEEE" style="vertical-align:top;border-collapse:collapse;">
        <tbody>
            <tr style="vertical-align:top;border-collapse:collapse;">
                <td align="center" valign="top" style="vertical-align:top;border-collapse:collapse;">
                    <div style="min-width:320px;max-width:600px;width:100%;margin:0 auto;">
                        <div style="padding:0;text-align:center;">
                            <a href="#">
                                <img align="center" border="0" src="${email_head}" 
                                     alt="La Dolce Vita Entertainment" 
                                     title="La Dolce Vita Entertainment" 
                                     style="max-width:525px;width:87.5%;margin:10px auto 0;">
                            </a>
                        </div>
                        <div style="background:#fff;overflow:hidden;padding:20px;max-width:484px;width:87.5%;text-align:center;margin:0px auto;">
                            <h2 style="color:#000;text-align:center;">Dear ${name},</h2>
                            <p style="color:#000;font-size:18px;line-height:1.6;margin:0 0 15px;">
                                Thank you for applying to join La Dolce Vita Entertainment.
                            </p>
                            <p style="color:#000;font-size:18px;line-height:1.6;margin:0 0 15px;">
                                After reviewing your application, we regret to inform you that it has not been successful at this time.
                            </p>
                            <p style="color:#000;font-size:18px;line-height:1.6;margin:0 0 15px;">
                                <b>${reject_reason}</b>
                            </p>
                            <p style="color:#000;font-size:18px;line-height:1.6;margin:0 0 15px;">
                                If you have any questions or would like feedback, feel free to reach out to us: 
                                <a href="mailto:Sales@ladolcevitaentertainment.com" style="color:#1a73e8;">Sales@ladolcevitaentertainment.com</a>
                            </p>
                            <p style="color:#000;font-size:15px;line-height:1.6;margin:0 0 15px;text-align:center;">
                                Best regards,<br>The La Dolce Vita Entertainment Team
                            </p>
                        </div>
                        <div style="max-width:600px;margin:0px auto 0;text-align:center;">
                            <img src="${email_footer}" alt="" style="max-width:100%;">
                        </div>
                    </div>
                </td>
            </tr>
        </tbody>
    </table>
</div>
   `;
    return htmlContent;
}

function EventFullMail(user_name,event) {
    let htmlContent = `
    <div style="margin:0;padding:0;font-family:Lato,Tahoma,Verdana,Segoe,sans-serif;font-size:14px">
    <table cellspacing="0" cellpadding="0" width="100%" bgcolor="#EEEEEE" style="vertical-align:top;border-collapse:collapse">
        <tbody>
            <tr style="vertical-align:top;border-collapse:collapse">
                <td align="center" valign="top" style="vertical-align:top;border-collapse:collapse">
                    <div style="min-width:320px;max-width:600px;width:100%;margin:0 auto">
                        <div style="padding:0">
                            <a href="#">
                                <img align="center" border="0" src="${email_head}" 
                                     alt="Welcome to La Dolce Vita Entertainment" 
                                     title="Welcome to La Dolce Vita Entertainment" 
                                     style="max-width:525px;width:87.5%;margin:10px auto 0">
                            </a>
                        </div>
                        <div style="background:#fff;overflow:hidden;padding:20px;max-width:485px;width:87.5%;text-align:center">
                            <h2 style="color:#000;text-align:center;">Dear ${user_name},</h2>
                            <p style="color:#000;font-size:18px;line-height:1.6;margin:0 0 15px;">
                               Thank you for your interest in our upcoming event
                            </p>
                            <p style="color:#000;font-size:18px;line-height:1.6;margin:0 0 15px;">
                               Event Name:  ${event.event_name} <br>
                               Category:  ${event.category} <br>
                               Location:  ${event.event_location} <br>
                               Date:  ${event.event_date} <br>

                            </p>
                            <p style="color:#000;font-size:18px;line-height:1.6;margin:0 0 15px;">
                                Unfortunately, the event is now fully booked, and we regret to inform you that your request to attend was unsuccessful. You will also receive a notification in the "Alerts" section of our app
                            </p>
                            <p style="color:#000;font-size:18px;line-height:1.6;margin:0 0 15px;">
                                We host new events daily, so be sure to keep an eye on the app for exciting upcoming opportunities!
                            </p>
                            <p style="color:#000;font-size:15px;line-height:1.6;margin:0 0 15px;text-align:center;">
                                Best regards,<br>
                                <strong>The La Dolce Vita Entertainment Team</strong>
                            </p>
                        </div>
                        <div style="max-width:600px;margin-bottom:10px">
                            <img src="${email_footer}" alt="" style="max-width:100%">
                        </div>
                    </div>
                </td>
            </tr>
        </tbody>
    </table>
</div>
    `;
    return htmlContent;
}

function GuestAcceptMail(user_name,event) {
    let htmlContent = `
    <div style="margin:0;padding:0;font-family:Lato,Tahoma,Verdana,Segoe,sans-serif;font-size:14px">
    <table cellspacing="0" cellpadding="0" width="100%" bgcolor="#EEEEEE" style="vertical-align:top;border-collapse:collapse">
        <tbody>
            <tr style="vertical-align:top;border-collapse:collapse">
                <td align="center" valign="top" style="vertical-align:top;border-collapse:collapse">
                    <div style="min-width:320px;max-width:600px;width:100%;margin:0 auto">
                        <div style="padding:0">
                            <a href="#">
                                <img align="center" border="0" src="${email_head}" 
                                     alt="Welcome to La Dolce Vita Entertainment" 
                                     title="Welcome to La Dolce Vita Entertainment" 
                                     style="max-width:525px;width:87.5%;margin:10px auto 0">
                            </a>
                        </div>
                        <div style="background:#fff;overflow:hidden;padding:20px;max-width:485px;width:87.5%;text-align:center">
                            <h2 style="color:#000;text-align:center;">Dear ${user_name},</h2>
                            <p style="color:#000;font-size:18px;line-height:1.6;margin:0 0 15px;">
                               We’re thrilled to invite you to the following event:
                            </p>
                            <p style="color:#000;font-size:18px;line-height:1.6;margin:0 0 15px;">
                               Event Name:  ${event.event_name} <br>
                               Category:  ${event.category} <br>
                               Location:  ${event.event_location} <br>
                               Date:  ${event.event_date} <br>
                            </p>
                            <p style="color:#000;font-size:18px;line-height:1.6;margin:0 0 15px;">
                               To view your invitation, simply log into the application and go to the "Invites" section, where you'll find all the details for the venue and event.
                            </p>
                            <p style="color:#000;font-size:18px;line-height:1.6;margin:0 0 15px;">
                               <b>Important:</b> If you are unable to attend, you have up to 6 hours before the event to cancel, and you can do so directly within the invitation. <br>
                               We hope you have a fantastic time!
                            </p>
                            <p style="color:#000;font-size:15px;line-height:1.6;margin:0 0 15px;text-align:center;">
                                Best regards,<br>
                                <strong>The La Dolce Vita Entertainment Team</strong>
                            </p>
                        </div>
                        <div style="max-width:600px;margin-bottom:10px">
                            <img src="${email_footer}" alt="" style="max-width:100%">
                        </div>
                    </div>
                </td>
            </tr>
        </tbody>
    </table>
</div>
    `;
    return htmlContent;
}








module.exports = { 
    contactUsMail, forgotPasswordMail, registerMail, sendLoginCredentialsMail, memberLoginCredentialMail, sendEventInvitationMail,
    venueLoginCredentialMail, rejectMail, EventAssignedMail, RegistrationApprovalMail, passwordUpdatedMail, freezeMailSend, unFreezeMailSend,
    deleteAccountMailSend, restoreAccountMailSend, rejectVenueMail, EventFullMail, GuestAcceptMail 
}