export function generateOutreachEmailHtml(
  recipientName: string,
  bodyContent: string,
  senderName: string,
  senderEmail: string
): string {
  // Replace newlines with <p> or <br> to format text elegantly if not already HTML
  const formattedBody = bodyContent
    .split("\n\n")
    .map(
      (paragraph) =>
        `<p style="margin-top: 0; margin-bottom: 16px; line-height: 1.6; color: #374151;">${paragraph.replace(
          /\n/g,
          "<br>"
        )}</p>`
    )
    .join("");

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Application Inquiry</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      background-color: #f3f4f6;
      margin: 0;
      padding: 0;
      -webkit-font-smoothing: antialiased;
    }
    .wrapper {
      width: 100%;
      background-color: #f3f4f6;
      padding: 40px 20px;
      box-sizing: border-box;
    }
    .container {
      max-width: 600px;
      margin: 0 auto;
      background-color: #ffffff;
      border-radius: 12px;
      box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.03);
      overflow: hidden;
      border: 1px solid #e5e7eb;
    }
    .header {
      background: linear-gradient(135deg, #4f46e5 0%, #3730a3 100%);
      padding: 32px;
      text-align: center;
    }
    .header h1 {
      color: #ffffff;
      margin: 0;
      font-size: 22px;
      font-weight: 700;
      letter-spacing: -0.025em;
    }
    .content {
      padding: 40px 32px;
    }
    .salutation {
      font-size: 16px;
      font-weight: 600;
      color: #111827;
      margin-top: 0;
      margin-bottom: 16px;
    }
    .message-body {
      font-size: 15px;
    }
    .divider {
      height: 1px;
      background-color: #e5e7eb;
      margin: 32px 0;
    }
    .signature {
      font-size: 15px;
      color: #4b5563;
    }
    .signature-name {
      font-weight: 600;
      color: #111827;
      margin-bottom: 4px;
    }
    .footer {
      background-color: #f9fafb;
      padding: 24px 32px;
      text-align: center;
      border-top: 1px solid #f3f4f6;
    }
    .footer p {
      margin: 0;
      font-size: 12px;
      color: #9ca3af;
      line-height: 1.5;
    }
    .footer a {
      color: #4f46e5;
      text-decoration: none;
      font-weight: 500;
    }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="container">
      <div class="header">
        <h1>Outreach from ${senderName}</h1>
      </div>
      <div class="content">
        <p class="salutation">Dear ${recipientName || "Hiring Manager"},</p>
        <div class="message-body">
          ${formattedBody}
        </div>
        <div class="divider"></div>
        <div class="signature">
          <p style="margin: 0 0 8px 0;">Best regards,</p>
          <p class="signature-name" style="margin: 0;">${senderName}</p>
          <p style="margin: 0; font-size: 13px; color: #6b7280;">${senderEmail}</p>
        </div>
      </div>
      <div class="footer">
        <p>Sent via <a href="https://aijobfind.dev">AIJobFind</a> — Streamlining your career search.</p>
      </div>
    </div>
  </div>
</body>
</html>
  `;
}
