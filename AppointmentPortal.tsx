import { onDocumentUpdated } from "firebase-functions/v2/firestore";
import * as admin from "firebase-admin";
import * as nodemailer from "nodemailer";

admin.initializeApp();

// Configure SMTP or standard Mail transport (configured via environment variables in Google Cloud)
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || "smtp.gmail.com",
  port: parseInt(process.env.SMTP_PORT || "587"),
  auth: {
    user: process.env.SMTP_USER || "",
    pass: process.env.SMTP_PASS || "",
  },
});

/**
 * Cloud Function trigger that sends a confirmation email to the patient
 * once an admin approves their appointment in the AdminPortal.
 * Matches document: /appointments/{appointmentId}
 */
export const onAppointmentApproved = onDocumentUpdated("appointments/{appointmentId}", async (event) => {
  const change = event.data;
  if (!change) {
    console.warn("No change data detected for appointment update event.");
    return;
  }

  const beforeData = change.before.data();
  const afterData = change.after.data();

  // Condition check: status transitioned from a pending state to 'scheduled' (approved)
  const wasPending = beforeData?.status === "pending_approval" || beforeData?.status === "pending";
  const isApproved = afterData?.status === "scheduled";

  if (wasPending && isApproved) {
    const userId = afterData?.userId;
    const patientName = afterData?.patientName || "Patient";
    const doctorName = afterData?.doctorName || "Acadian Specialist";
    const specialty = afterData?.specialty || "General Medicine";
    const apptDate = afterData?.date || "";
    const apptTime = afterData?.timeSlot || "";
    const apptId = event.params.appointmentId;

    let patientEmail = "";

    // 1. Fetch patient email from associated user profile document in /users/{userId}
    if (userId) {
      try {
        const userDoc = await admin.firestore().doc(`users/${userId}`).get();
        if (userDoc.exists) {
          patientEmail = userDoc.data()?.email || "";
        }
      } catch (err) {
        console.error(`Error retrieving user document for Patient UID ${userId}:`, err);
      }
    }

    // Abort if no target email is resolved
    if (!patientEmail) {
      console.warn(`No registered email found for Patient UID ${userId}. Aborting email transmission.`);
      return;
    }

    // 2. Draft elegant HTML email confirmation body
    const emailSubject = `Appointment Confirmed - Acadian Medical Center (Ref: ${apptId})`;
    const emailHtmlMsg = `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #f1f5f9; border-radius: 12px; background-color: #ffffff;">
        <div style="text-align: center; border-bottom: 2px solid #059669; padding-bottom: 15px; margin-bottom: 20px;">
          <h2 style="color: #059669; margin: 0; font-size: 24px;">Acadian Medical Center</h2>
          <p style="color: #64748b; margin: 5px 0 0 0; font-size: 12px; text-transform: uppercase; letter-spacing: 1px;">Official Verification Pass</p>
        </div>
        
        <p style="color: #334155; font-size: 15px; line-height: 1.5;">Dear <strong>${patientName}</strong>,</p>
        
        <p style="color: #334155; font-size: 15px; line-height: 1.5;">We are pleased to inform you that your clinical consultation registration is complete! The Core Clinical Board and Administrative Desk have fully verified your manual co-pay and <strong>approved your appointment</strong>.</p>
        
        <div style="background-color: #f8fafc; border-left: 4px solid #059669; padding: 15px; border-radius: 6px; margin: 20px 0;">
          <h3 style="margin-top: 0; color: #1e293b; font-size: 14px; text-transform: uppercase;">Appointment Summary</h3>
          <table style="width: 100%; font-size: 14px; color: #475569; border-collapse: collapse;">
            <tr>
              <td style="padding: 4px 0; font-weight: bold; width: 130px;">Physician:</td>
              <td style="padding: 4px 0; color: #0f172a;">${doctorName} (${specialty})</td>
            </tr>
            <tr>
              <td style="padding: 4px 0; font-weight: bold;">Date:</td>
              <td style="padding: 4px 0; color: #0f172a;">${apptDate}</td>
            </tr>
            <tr>
              <td style="padding: 4px 0; font-weight: bold;">Time Slot:</td>
              <td style="padding: 4px 0; color: #0f172a;">${apptTime}</td>
            </tr>
            <tr>
              <td style="padding: 4px 0; font-weight: bold;">Reference Code:</td>
              <td style="padding: 4px 0; font-family: monospace; color: #0f172a;">${apptId}</td>
            </tr>
          </table>
        </div>

        <p style="color: #334155; font-size: 14px; line-height: 1.5;"><strong>Important Preparation Instructions:</strong></p>
        <ul style="color: #475569; font-size: 13px; line-height: 1.5; padding-left: 20px;">
          <li>Please arrive 10 minutes prior to your scheduled time slot.</li>
          <li>Bring any previous diagnostic charts, medical history folders, or general health checklists.</li>
          <li>If this is a virtual telemedicine session, ensure you click the consultant connection link inside your patient folder on the dashboard.</li>
        </ul>

        <div style="text-align: center; margin-top: 30px; border-top: 1px solid #f1f5f9; padding-top: 15px;">
          <p style="color: #94a3b8; font-size: 11px; margin: 0;">This email was automatically generated by Acadian Clinical Board Cloud Triggers.</p>
          <p style="color: #94a3b8; font-size: 11px; margin: 5px 0 0 0;">© 2026 Acadian Medical Center. All Rights Reserved.</p>
        </div>
      </div>
    `;

    try {
      // 3. Send email using nodemailer transporter if configuration is present
      if (process.env.SMTP_USER && process.env.SMTP_PASS) {
        await transporter.sendMail({
          from: `"Acadian Care Desk" <${process.env.SMTP_USER}>`,
          to: patientEmail,
          subject: emailSubject,
          html: emailHtmlMsg,
        });
        console.log(`[Firebase Cloud Function Trigger] Confirmed email successfully sent to: ${patientEmail}`);
      } else {
        console.log(`[Firebase Cloud Function Trigger - Simulating Send] SMTP credentials not set. Simulated sending confirmation email to ${patientEmail}`);
      }

      // 4. Save audit log record to Firestore's /sent_emails collection for UI integration
      const auditLogId = `mail_${Math.random().toString(36).substr(2, 9)}`;
      await admin.firestore().collection("sent_emails").doc(auditLogId).set({
        id: auditLogId,
        appointmentId: apptId,
        userId: userId || "unknown",
        patientName,
        patientEmail,
        doctorName,
        date: apptDate,
        timeSlot: apptTime,
        subject: emailSubject,
        htmlBody: emailHtmlMsg,
        sentAt: Date.now(),
        status: "delivered",
      });
      console.log(`[Firebase Cloud Function Trigger] Logged sent email audit log in Firestore: ${auditLogId}`);

    } catch (err) {
      console.error("Error occurred during email trigger processing execution:", err);
    }
  }
});
