/**
 * Configuration et Service d'envoi d'Emails Nodemailer pour Mboko Jobs.
 * 
 * ============================================================================
 * GUIDE POUR CONFIGURER VOS VARIABLES D'ENVIRONNEMENT DANS GOOGLE AI STUDIO / CLOUD
 * ============================================================================
 * Pour activer l'envoi direct d'emails via votre propre serveur SMTP (ex: Gmail, Mailgun, SendGrid),
 * veuillez ouvrir le menu "Settings" / "Environment Variables" de l'application et ajouter :
 * 
 * 1. SMTP_HOST   : Le serveur SMTP (ex: `smtp.gmail.com` pour Gmail, ou `smtp.mailgun.org`)
 * 2. SMTP_PORT   : Le port (ex: `587` pour TLS, ou `465` pour SSL)
 * 3. SMTP_USER   : Votre adresse email d'envoi (ex: `mbokojobs@gmail.com`)
 * 4. SMTP_PASS   : Votre mot de passe d'application généré (ex: Gmail App Password 16 caractères)
 * 5. SMTP_SECURE : `true` pour le port 465, `false` pour le port 587
 * 
 * Si ces variables ne sont pas définies, le serveur utilise le mode sécurisé de simulation
 * "Stream Transport" afin que vos formulaires et le site fonctionnent parfaitement sans erreur.
 */

export interface EmailData {
  to: string;
  subject: string;
  recipientName?: string;
  domain?: string;
  message?: string;
  type?: 'cv_submission' | 'company_request' | 'general';
}

/**
 * Fonction utilitaire 'sendEmail' sécurisée appelée depuis les composants formulaires (front-end).
 * Elle communique avec le serveur Express (/api/send-email) pour exécuter l'envoi Nodemailer côté serveur.
 */
export async function sendEmail(data: EmailData): Promise<{ success: boolean; message: string; messageId?: string }> {
  try {
    const response = await fetch('/api/send-email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.message || 'Échec de la communication avec le serveur email.');
    }

    const result = await response.json();
    return result;
  } catch (error: any) {
    console.error('[sendEmail Service Error]:', error);
    return {
      success: false,
      message: error.message || "Impossible d'envoyer l'email pour le moment.",
    };
  }
}
