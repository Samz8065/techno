import { logger } from '../utils/logger';

/**
 * Email Service
 * TODO: Integrate with email provider (SendGrid, Resend, etc.)
 */

interface InviteEmailData {
  to: string;
  workspaceName: string;
  inviteUrl: string;
  inviterName?: string;
}

/**
 * Send workspace invite email
 */
export async function sendInviteEmail(data: InviteEmailData): Promise<boolean> {
  try {
    // TODO: Implement actual email sending
    // For now, just log the invite details
    
    logger.info('📧 Workspace invite email (not sent - email service not configured)', {
      to: data.to,
      workspace: data.workspaceName,
      url: data.inviteUrl,
    });

    console.log('\n' + '='.repeat(60));
    console.log('📧 WORKSPACE INVITE');
    console.log('='.repeat(60));
    console.log(`To: ${data.to}`);
    console.log(`Workspace: ${data.workspaceName}`);
    console.log(`Invited by: ${data.inviterName || 'Unknown'}`);
    console.log(`Invite URL: ${data.inviteUrl}`);
    console.log('='.repeat(60) + '\n');

    return true;
  } catch (error) {
    logger.error('Failed to send invite email', error);
    return false;
  }
}

/**
 * Send welcome email to new workspace member
 */
export async function sendWelcomeEmail(
  email: string,
  workspaceName: string,
  role: string
): Promise<boolean> {
  try {
    logger.info('📧 Welcome email (not sent - email service not configured)', {
      email,
      workspace: workspaceName,
      role,
    });

    return true;
  } catch (error) {
    logger.error('Failed to send welcome email', error);
    return false;
  }
}

/**
 * Email templates
 */
export const emailTemplates = {
  invite: (workspaceName: string, inviteUrl: string, inviterName?: string) => `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>You've been invited to ${workspaceName}</title>
    </head>
    <body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="background: #f8fafc; padding: 30px; border-radius: 8px;">
        <h1 style="color: #1e293b; margin-bottom: 20px;">
          You've been invited to join ${workspaceName}
        </h1>
        
        ${inviterName ? `<p style="color: #475569; font-size: 16px;">${inviterName} has invited you to collaborate.</p>` : ''}
        
        <p style="color: #475569; font-size: 16px;">
          Click the button below to accept the invitation and join the workspace.
        </p>
        
        <a href="${inviteUrl}" 
           style="display: inline-block; background: #3b82f6; color: white; padding: 12px 24px; 
                  text-decoration: none; border-radius: 6px; margin: 20px 0; font-weight: 600;">
          Accept Invitation
        </a>
        
        <p style="color: #94a3b8; font-size: 14px; margin-top: 30px;">
          Or copy this link: <br>
          <code style="background: #e2e8f0; padding: 4px 8px; border-radius: 4px;">${inviteUrl}</code>
        </p>
        
        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 30px 0;">
        
        <p style="color: #94a3b8; font-size: 12px;">
          This invitation will expire in 7 days.
        </p>
      </div>
    </body>
    </html>
  `,
};

// Future: Add email provider configuration
// Example with SendGrid:
/*
import sgMail from '@sendgrid/mail';

sgMail.setApiKey(process.env.SENDGRID_API_KEY!);

export async function sendInviteEmail(data: InviteEmailData) {
  const msg = {
    to: data.to,
    from: process.env.FROM_EMAIL!,
    subject: `You've been invited to ${data.workspaceName}`,
    html: emailTemplates.invite(data.workspaceName, data.inviteUrl, data.inviterName),
  };
  
  await sgMail.send(msg);
}
*/