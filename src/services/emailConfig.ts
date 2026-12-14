/**
 * Client-Side Email Service Configuration & Utilities for Mboko Jobs
 */

export const ADMIN_TARGET_EMAIL = 'mbokojobs@gmail.com';

export interface SendEmailPayload {
  to?: string;
  subject: string;
  html?: string;
  text?: string;
  replyTo?: string;
  recipientName?: string;
  domain?: string;
}

/**
 * Client-side function for dispatching emails via the secure Express server API (/api/send-email).
 */
export async function sendEmail(payload: SendEmailPayload): Promise<{ success: boolean; messageId?: string; error?: string }> {
  const recipient = payload.to || ADMIN_TARGET_EMAIL;

  try {
    const response = await fetch('/api/send-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        to: recipient,
        subject: payload.subject,
        message: payload.text || payload.html,
        replyTo: payload.replyTo,
        recipientName: payload.recipientName,
        domain: payload.domain
      })
    });

    const data = await response.json().catch(() => null);
    if (response.ok && data?.success) {
      return { success: true, messageId: data.messageId };
    }
    return { success: false, error: data?.message || 'Erreur lors de l\'envoi de l\'email.' };
  } catch (err: any) {
    console.error('[EMAIL DISPATCH ERROR] Client API call failed:', err);
    return { success: false, error: err?.message || 'Erreur réseau.' };
  }
}

/**
 * Method for submitting candidate admission applications to mbokojobs@gmail.com
 */
export async function sendAdmissionApplicationEmail(formData: FormData): Promise<{
  success: boolean;
  message?: string;
  whatsAppUrl?: string;
  adminEmail?: string;
}> {
  try {
    const response = await fetch('/api/admission', {
      method: 'POST',
      body: formData
    });
    const data = await response.json().catch(() => null);
    if (!response.ok || !data?.success) {
      return {
        success: false,
        message: data?.message || 'Erreur serveur lors de l\'enregistrement de la candidature.'
      };
    }
    return {
      success: true,
      message: data.message,
      whatsAppUrl: data.whatsAppUrl,
      adminEmail: data.adminEmail
    };
  } catch (err: any) {
    console.error('Error submitting admission application:', err);
    return { success: false, message: 'Erreur réseau lors de la soumission de la candidature.' };
  }
}

/**
 * Method for sending contact form messages to mbokojobs@gmail.com
 */
export async function sendContactMessageEmail(contactData: {
  name: string;
  email: string;
  phone?: string;
  subject?: string;
  message: string;
}): Promise<{ success: boolean; message?: string }> {
  try {
    const response = await fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(contactData)
    });
    const data = await response.json().catch(() => null);
    if (!response.ok || !data?.success) {
      return {
        success: false,
        message: data?.message || 'Erreur serveur lors de l\'envoi du message.'
      };
    }
    return {
      success: true,
      message: data.message
    };
  } catch (err: any) {
    console.error('Error sending contact message:', err);
    return { success: false, message: 'Erreur réseau lors de l\'envoi du message de contact.' };
  }
}


