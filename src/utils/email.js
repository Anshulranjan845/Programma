import sgMail from "@sendgrid/mail";
import { config } from "../config/index.js";
import { logger } from "../config/logger.js";

sgMail.setApiKey(config.SENDGRID_API_KEY);
const minutes = (config.OTP_TTL || 300) / 60;
export async function sendOtpEmail(email, otp) {
  const msg = {
    to: email,
    from: `${config.MAIL_SEND}`,
    subject: "Your Programa verification code",
    html: `
     <div style="
          font-family: Arial, sans-serif; 
          max-width: 420px; 
          margin: auto; 
          padding: 20px; 
          border: 1px solid #e5e5e5; 
          border-radius: 10px; 
          background: #ffffff;
      box-shadow: 0 4px 10px rgba(0,0,0,0.05);
     ">
          <div style="text-align: center; margin-bottom: 20px;">
               <h2 style="color: #0052CC; margin: 0;">Programma</h2>
          </div>

          <p style="font-size: 16px; color: #333;">
               Hi,
          </p>

          <p style="font-size: 16px; color: #333;">
               Welcome to <strong>Programma</strong> 👋  
               Use the verification code below to complete your sign up:
          </p>

          <div style="
               text-align: center; 
               margin: 30px 0;
          ">
               <div style="
                    display: inline-block; 
                    padding: 14px 26px; 
                    font-size: 32px; 
                    letter-spacing: 8px; 
                    font-weight: bold; 
                    background: #F4F4FF; 
                    border-radius: 8px; 
                    color:  #0052CC;
                    border: 1px solid #e0e0ff;
               ">
                    ${otp}
               </div>
          </div>

          <p style="font-size: 15px; color: #555;">
               This code will expire in <strong>${minutes} minutes</strong>.
          </p>

          <p style="font-size: 15px; color: #555;">
               If this wasn’t you, please ignore this email.
          </p>

          <hr style="border: none; border-top: 1px solid #eee; margin: 25px 0;" />

          <p style="font-size: 14px; color: #888; text-align: center;">
               Happy Grinding 🎉<br/>
               <strong>Team Programma</strong>
          </p>
     </div>`,
  };

  await sgMail.send(msg);
}

export async function verifyOtpEmail(meta) {
  const msg = {
    to: meta.email,
    from: `${config.MAIL_SEND}`,
    subject: "Welcome to Programma, Email Verified",
    html: `
     <div style="
          font-family: Arial, sans-serif; 
          max-width: 420px; 
          margin: auto; 
          padding: 20px; 
          border: 1px solid #e5e5e5; 
          border-radius: 10px; 
          background: #ffffff;
          box-shadow: 0 4px 10px rgba(0,0,0,0.05);
     ">
          <div style="text-align: center; margin-bottom: 20px;">
               <h2 style="color: #a53b9e; margin: 0;">Programma</h2>
          </div>

          <p style="font-size: 16px; color: #333;">
               Hi <strong>${meta.firstname}</strong>
          </p>

          <p style="font-size: 16px; color: #333;">
               Welcome to <strong>Programma</strong> 👋  
               Your account has been successfully created and verified.
          </p>

          <div style="
               text-align: center; 
               margin: 25px 0;
          ">   
               <a href="https://designkarle.com/login" 
                    style="
                    display: inline-block;
                    padding: 12px 22px;
                    background: #a53b9e;
                    color: white;
                    font-size: 16px;
                    font-weight: bold;
                    text-decoration: none;
                    border-radius: 6px;
               ">
                    Login to Your Account
               </a>
          </div>

          <p style="font-size: 15px; color: #555;">
               If you did not create this account, please contact our support team immediately.
          </p>

          <hr style="border: none; border-top: 1px solid #eee; margin: 25px 0;" />

          <p style="font-size: 14px; color: #888; text-align: center;">
               Happy Learning 🎉<br/>
               <strong>Team Programma</strong>
          </p>
     </div>`,
  };

  await sgMail.send(msg);
}

const FROM_EMAIL = config.MAIL_SEND || "noreply@programma.dev";
const FROM_NAME = process.env.FROM_NAME || "Programma";
const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:3000";

// ─────────────────────────────────────────────
//  Send password reset email
// ─────────────────────────────────────────────
export const sendPasswordResetEmail = async ({ to, name, resetToken }) => {
  const resetUrl = `${CLIENT_URL}/reset-password?token=${resetToken}`;

  const msg = {
    to,
    from: { email: FROM_EMAIL, name: FROM_NAME },
    subject: "Reset your Programma password",
    text: `Hi ${name},\n\nYou requested a password reset. Click the link below to reset your password:\n\n${resetUrl}\n\nThis link expires in 15 minutes.\n\nIf you didn't request this, you can safely ignore this email.\n\n— The Programma Team`,
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="UTF-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
          <title>Reset your password</title>
        </head>
        <body style="margin:0;padding:0;background:#0a0c10;font-family:'Segoe UI',Arial,sans-serif;">
          <table width="100%" cellpadding="0" cellspacing="0" style="background:#0a0c10;padding:40px 0;">
            <tr>
              <td align="center">
                <table width="560" cellpadding="0" cellspacing="0" style="background:#111318;border-radius:12px;border:1px solid #1e2330;overflow:hidden;">
                  <!-- Header -->
                  <tr>
                    <td style="background:#111318;padding:32px 40px 24px;border-bottom:1px solid #1e2330;">
                      <span style="font-size:22px;font-weight:800;color:#ffffff;letter-spacing:-0.5px;">
                        Programma<span style="color:#00e5a0;">.</span>
                      </span>
                    </td>
                  </tr>
                  <!-- Body -->
                  <tr>
                    <td style="padding:40px;">
                      <p style="margin:0 0 8px;font-size:24px;font-weight:700;color:#e2e8f0;">Reset your password</p>
                      <p style="margin:0 0 28px;font-size:15px;color:#8892a4;line-height:1.6;">
                        Hi ${name}, we received a request to reset your password. Click the button below to choose a new one.
                      </p>
                      <table cellpadding="0" cellspacing="0" style="margin-bottom:28px;">
                        <tr>
                          <td style="background:#00e5a0;border-radius:8px;">
                            <a href="${resetUrl}"
                               style="display:inline-block;padding:14px 32px;font-size:15px;font-weight:700;color:#000000;text-decoration:none;letter-spacing:0.2px;">
                              Reset Password
                            </a>
                          </td>
                        </tr>
                      </table>
                      <p style="margin:0 0 8px;font-size:13px;color:#4a5168;line-height:1.6;">
                        Or copy and paste this link into your browser:
                      </p>
                      <p style="margin:0 0 28px;font-size:12px;color:#5b8cff;word-break:break-all;">${resetUrl}</p>
                      <table width="100%" cellpadding="0" cellspacing="0">
                        <tr>
                          <td style="background:#0d1017;border-radius:8px;padding:16px 20px;border:1px solid #1e2330;">
                            <p style="margin:0;font-size:13px;color:#8892a4;line-height:1.6;">
                              ⏱ This link expires in <strong style="color:#e2e8f0;">15 minutes</strong>.<br/>
                              🔒 If you didn't request a password reset, you can safely ignore this email.
                            </p>
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                  <!-- Footer -->
                  <tr>
                    <td style="padding:20px 40px;border-top:1px solid #1e2330;">
                      <p style="margin:0;font-size:12px;color:#4a5168;text-align:center;">
                        © ${new Date().getFullYear()} Programma. All rights reserved.
                      </p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </body>
      </html>
    `,
  };

  try {
    await sgMail.send(msg);
    logger.info("Password reset email sent", { to });
  } catch (err) {
    logger.error("SendGrid error (reset email)", { err: err.message, to });
    throw new InternalError(
      "Failed to send password reset email. Please try again.",
    );
  }
};

// ─────────────────────────────────────────────
//  Send password changed confirmation email
// ─────────────────────────────────────────────
export const sendPasswordChangedEmail = async ({ to, name }) => {
  const msg = {
    to,
    from: { email: FROM_EMAIL, name: FROM_NAME },
    subject: "Your Programma password was changed",
    text: `Hi ${name},\n\nYour password was successfully changed.\n\nIf you didn't make this change, please contact support immediately.\n\n— The Programma Team`,
    html: `
      <!DOCTYPE html>
      <html>
        <head><meta charset="UTF-8"/></head>
        <body style="margin:0;padding:0;background:#0a0c10;font-family:'Segoe UI',Arial,sans-serif;">
          <table width="100%" cellpadding="0" cellspacing="0" style="background:#0a0c10;padding:40px 0;">
            <tr>
              <td align="center">
                <table width="560" cellpadding="0" cellspacing="0" style="background:#111318;border-radius:12px;border:1px solid #1e2330;">
                  <tr>
                    <td style="padding:32px 40px 24px;border-bottom:1px solid #1e2330;">
                      <span style="font-size:22px;font-weight:800;color:#ffffff;">
                        Programma<span style="color:#00e5a0;">.</span>
                      </span>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:40px;">
                      <p style="margin:0 0 8px;font-size:24px;font-weight:700;color:#e2e8f0;">Password changed ✓</p>
                      <p style="margin:0 0 24px;font-size:15px;color:#8892a4;line-height:1.6;">
                        Hi ${name}, your Programma password was successfully updated.
                      </p>
                      <table width="100%" cellpadding="0" cellspacing="0">
                        <tr>
                          <td style="background:#0a2218;border-radius:8px;padding:16px 20px;border:1px solid #00e5a040;">
                            <p style="margin:0;font-size:13px;color:#8892a4;line-height:1.6;">
                              🔒 If you didn't make this change, <strong style="color:#ff6b6b;">contact support immediately</strong> as your account may be compromised.
                            </p>
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:20px 40px;border-top:1px solid #1e2330;">
                      <p style="margin:0;font-size:12px;color:#4a5168;text-align:center;">
                        © ${new Date().getFullYear()} Programma. All rights reserved.
                      </p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </body>
      </html>
    `,
  };

  try {
    await sgMail.send(msg);
    logger.info("Password changed email sent", { to });
  } catch (err) {
    logger.error("SendGrid error (changed email)", { err: err.message, to });
    // Non-critical — don't throw, just log
  }
};
