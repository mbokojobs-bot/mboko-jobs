import nodemailer from 'nodemailer';

export interface EmailParams {
  candidateEmail: string;
  candidateName: string;
  domain: string;
  applicationId: string;
}

export async function sendCandidateConfirmationEmail({
  candidateEmail,
  candidateName,
  domain,
  applicationId
}: EmailParams) {
  try {
    let transporter: nodemailer.Transporter;

    if (process.env.SMTP_HOST && process.env.SMTP_USER) {
      transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT) || 587,
        secure: process.env.SMTP_SECURE === 'true',
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });
    } else {
      // Stream transport for non-blocking local dev/preview
      transporter = nodemailer.createTransport({
        streamTransport: true,
        newline: 'unix',
        buffer: true,
      });
    }

    const fromAddress = process.env.SMTP_USER || 'mbokojobs@gmail.com';

    const mailOptions = {
      from: `"Mboko Jobs Cameroun" <${fromAddress}>`,
      to: candidateEmail,
      subject: `[Mboko Jobs] Confirmation de votre dépôt de CV - Réf: ${applicationId}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden; background-color: #ffffff;">
          <div style="background: linear-gradient(135deg, #059669 0%, #ea580c 100%); padding: 28px; text-align: center; color: #ffffff;">
            <h1 style="margin: 0; font-size: 26px; font-weight: 900; letter-spacing: 0.5px;">MBOKO JOBS</h1>
            <p style="margin: 6px 0 0 0; font-size: 13px; font-weight: 600; opacity: 0.95;">Passerelle Emploi & Recrutement de Proximité au Cameroun</p>
          </div>
          <div style="padding: 28px; color: #334155; line-height: 1.6;">
            <h2 style="color: #0f172a; margin-top: 0; font-size: 18px;">Bonjour ${candidateName},</h2>
            <p>Nous vous confirmons la bonne réception de votre CV et de vos informations dans la base de données Mboko Jobs.</p>
            
            <div style="background-color: #f8fafc; border-left: 4px solid #ea580c; padding: 18px; margin: 20px 0; border-radius: 8px;">
              <p style="margin: 0; font-size: 13px; color: #1e293b;"><strong>Référence Candidat :</strong> <span style="font-family: monospace; font-weight: bold; color: #ea580c;">${applicationId}</span></p>
              <p style="margin: 6px 0 0 0; font-size: 13px; color: #1e293b;"><strong>Domaine d'Activité :</strong> ${domain}</p>
              <p style="margin: 6px 0 0 0; font-size: 13px; color: #1e293b;"><strong>Statut du Dossier :</strong> <span style="color: #059669; font-weight: bold;">✔ En cours de qualification RH</span></p>
            </div>

            <p style="font-size: 14px;">Votre profil sera directement transmis aux entreprises et PME partenaires en recherche de compétences dans votre secteur à Yaoundé, Douala, Garoua, Bafoussam et dans l'ensemble du Cameroun.</p>
            
            <div style="margin-top: 24px; padding: 16px; background-color: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 12px; text-align: center;">
              <p style="margin: 0 0 12px 0; font-size: 13px; font-weight: bold; color: #166534;">Besoin d'un suivi prioritaire sur WhatsApp ?</p>
              <a href="https://wa.me/12896301143?text=Bonjour%20Mboko%20Jobs%20!%20Je%20souhaite%20suivre%20mon%20CV%20Ref%20${applicationId}" style="display: inline-block; background-color: #25D366; color: white; text-decoration: none; padding: 12px 24px; border-radius: 10px; font-weight: bold; font-size: 13px; shadow: 0 4px 12px rgba(37, 211, 102, 0.3);">
                💬 Discuter avec le Service RH sur WhatsApp
              </a>
            </div>
          </div>
          <div style="background-color: #f1f5f9; padding: 18px; text-align: center; font-size: 11px; color: #64748b; border-top: 1px solid #e2e8f0;">
            Mboko Jobs Cameroun • Yaoundé & Douala • Support : +1 (289) 630 1143
          </div>
        </div>
      `
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`[NODEMAILER SUCCESS] Automated confirmation email sent to ${candidateEmail}:`, info.messageId || 'sent_via_stream');
    return { success: true, messageId: info.messageId };
  } catch (err: any) {
    console.error('[NODEMAILER ERROR] Failed to send automated email:', err);
    return { success: false, error: err.message };
  }
}
