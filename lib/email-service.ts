import { EmailPayload, DeliveryResult } from './delivery-types';

// Email template generator
export function generateAlertEmail(
  alertName: string,
  query: string,
  matchCount: number,
  subreddits: string[],
  topResults?: Array<{ title: string; url: string; score: number; subreddit: string }>
): EmailPayload {
  const subredditText = subreddits.length === 0 ? 'All of Reddit' : subreddits.map(s => `r/${s}`).join(', ');

  const htmlBody = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; border-radius: 8px; margin-bottom: 20px; }
    .header h1 { margin: 0; font-size: 24px; }
    .meta { color: rgba(255,255,255,0.9); font-size: 14px; margin-top: 10px; }
    .content { background: #f8f9fa; padding: 20px; border-radius: 8px; margin-bottom: 20px; }
    .stat { font-size: 32px; font-weight: bold; color: #667eea; margin: 10px 0; }
    .results { background: white; border-radius: 8px; overflow: hidden; }
    .result-item { padding: 15px; border-bottom: 1px solid #e9ecef; }
    .result-item:last-child { border-bottom: none; }
    .result-title { font-weight: 600; color: #212529; margin-bottom: 5px; }
    .result-meta { font-size: 13px; color: #6c757d; }
    .score { background: #28a745; color: white; padding: 2px 8px; border-radius: 12px; font-size: 12px; font-weight: 600; }
    .footer { text-align: center; color: #6c757d; font-size: 12px; margin-top: 30px; padding-top: 20px; border-top: 1px solid #e9ecef; }
    a { color: #667eea; text-decoration: none; }
    a:hover { text-decoration: underline; }
  </style>
</head>
<body>
  <div class="header">
    <h1>🔔 ${alertName}</h1>
    <div class="meta">Query: "${query}" | ${subredditText}</div>
  </div>

  <div class="content">
    <div style="color: #495057; margin-bottom: 10px;">New matches found:</div>
    <div class="stat">${matchCount}</div>
    <div style="color: #6c757d; font-size: 14px;">Total posts and comments matching your alert</div>
  </div>

  ${topResults && topResults.length > 0 ? `
  <div class="results">
    ${topResults.map(result => `
      <div class="result-item">
        <div class="result-title">
          <a href="${result.url}" target="_blank">${result.title}</a>
        </div>
        <div class="result-meta">
          <span class="score">↑ ${result.score}</span>
          in r/${result.subreddit}
        </div>
      </div>
    `).join('')}
  </div>
  ` : ''}

  <div class="footer">
    <p>Reddit Keyword Tracker Alert | <a href="http://localhost:3000/alerts">Manage Alerts</a></p>
    <p>To stop receiving these alerts, pause or delete this alert from your dashboard.</p>
  </div>
</body>
</html>
  `.trim();

  const textBody = `
${alertName}
Query: "${query}" | ${subredditText}

New matches found: ${matchCount}
Total posts and comments matching your alert

${topResults && topResults.length > 0 ? `
Top Results:
${topResults.map((r, i) => `${i + 1}. ${r.title}\n   Score: ${r.score} | r/${r.subreddit}\n   ${r.url}`).join('\n\n')}
` : ''}

---
Reddit Keyword Tracker Alert
Manage your alerts: http://localhost:3000/alerts
  `.trim();

  return {
    to: '', // Will be filled by the delivery service
    subject: `[Reddit Alert] ${alertName}: ${matchCount} new matches`,
    htmlBody,
    textBody,
  };
}

// Mock SMTP service (in production, use nodemailer or similar)
export async function sendEmail(payload: EmailPayload): Promise<DeliveryResult> {
  // In production, you would use nodemailer or an email service API like:
  // - SendGrid
  // - AWS SES
  // - Mailgun
  // - Postmark

  // For demo purposes, we'll simulate email sending
  console.log('[EMAIL SERVICE] Sending email:', {
    to: payload.to,
    subject: payload.subject,
    bodyLength: payload.htmlBody.length,
  });

  // Simulate network delay
  await new Promise(resolve => setTimeout(resolve, 100));

  // Simulate success/failure (95% success rate for demo)
  const success = Math.random() > 0.05;

  if (!success) {
    return {
      success: false,
      status: 'failed',
      smtpError: 'SMTP connection timeout',
      errorMessage: 'Failed to connect to SMTP server',
    };
  }

  // In production, you would actually send the email here:
  /*
  const nodemailer = require('nodemailer');
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  try {
    await transporter.sendMail({
      from: process.env.SMTP_FROM || 'alerts@reddit-tracker.com',
      to: payload.to,
      subject: payload.subject,
      text: payload.textBody,
      html: payload.htmlBody,
    });

    return {
      success: true,
      status: 'sent',
    };
  } catch (error) {
    return {
      success: false,
      status: 'failed',
      smtpError: error.message,
      errorMessage: 'Email delivery failed',
    };
  }
  */

  return {
    success: true,
    status: 'sent',
  };
}
