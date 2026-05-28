import { Request, Response } from "express";
import { z } from "zod";
import { getCurrentUserId } from "../../core/context/current-user.js";
import { RecruiterMessagesService } from "./service.js";

const enqueueOutreachSchema = z.object({
  jobId: z.string().min(1),
  applicationId: z.string().min(1).optional(),
  resumeId: z.string().min(1).optional(),
  subject: z.string().min(1).optional(),
  content: z.string().min(1),
  recipientEmail: z.string().email(),
  recipientName: z.string().min(1).optional()
});

export class RecruiterMessagesController {
  constructor(private readonly service: RecruiterMessagesService) {}

  getAuthUrl = async (req: Request, res: Response) => {
    const url = await this.service.getAuthUrl();
    res.status(200).json({ data: { url } });
  };

  handleCallback = async (req: Request, res: Response) => {
    const code = req.query.code as string;
    if (!code) {
      res.status(400).send("Authorization code is missing");
      return;
    }

    const userId = getCurrentUserId();
    const email = await this.service.handleCallback(userId, code);

    // Return a gorgeous HTML success screen for the user
    res.status(200).send(`
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Gmail Connected successfully</title>
  <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;600;700&display=swap" rel="stylesheet">
  <style>
    body {
      background-color: #0f172a;
      font-family: 'Outfit', sans-serif;
      margin: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
      color: #f8fafc;
      overflow: hidden;
    }
    .background-glow {
      position: absolute;
      width: 600px;
      height: 600px;
      background: radial-gradient(circle, rgba(99, 102, 241, 0.15) 0%, rgba(15, 23, 42, 0) 70%);
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      z-index: 1;
    }
    .card {
      position: relative;
      z-index: 2;
      background: rgba(30, 41, 59, 0.7);
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 24px;
      padding: 48px 40px;
      text-align: center;
      max-width: 440px;
      width: 100%;
      box-shadow: 0 20px 25px -5px rgb(0 0 0 / 0.5), 0 8px 10px -6px rgb(0 0 0 / 0.5);
      animation: fadeInUp 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards;
    }
    .icon-container {
      position: relative;
      width: 80px;
      height: 80px;
      margin: 0 auto 28px;
    }
    .icon-bg {
      position: absolute;
      inset: 0;
      background: #10b981;
      border-radius: 50%;
      opacity: 0.2;
      animation: pulseGlow 2s infinite ease-in-out;
    }
    .icon {
      position: absolute;
      inset: 10px;
      background: linear-gradient(135deg, #10b981 0%, #059669 100%);
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 10px 15px -3px rgba(16, 185, 129, 0.3);
    }
    .icon svg {
      width: 32px;
      height: 32px;
      fill: none;
      stroke: white;
      stroke-width: 3;
      stroke-linecap: round;
      stroke-linejoin: round;
      stroke-dasharray: 100;
      stroke-dashoffset: 100;
      animation: drawCheck 0.8s 0.2s cubic-bezier(0.16, 1, 0.3, 1) forwards;
    }
    h1 {
      font-size: 26px;
      font-weight: 700;
      margin: 0 0 12px;
      background: linear-gradient(to right, #f8fafc, #cbd5e1);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }
    p {
      color: #94a3b8;
      font-size: 15px;
      line-height: 1.6;
      margin: 0 0 24px;
    }
    .email-badge {
      display: inline-block;
      background: rgba(99, 102, 241, 0.1);
      border: 1px solid rgba(99, 102, 241, 0.2);
      color: #818cf8;
      font-weight: 600;
      font-size: 14px;
      padding: 8px 16px;
      border-radius: 9999px;
      margin-bottom: 24px;
    }
    .close-hint {
      font-size: 13px;
      color: #64748b;
    }
    @keyframes fadeInUp {
      from {
        opacity: 0;
        transform: translateY(20px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }
    @keyframes pulseGlow {
      0%, 100% {
        transform: scale(1);
        opacity: 0.15;
      }
      50% {
        transform: scale(1.2);
        opacity: 0.3;
      }
    }
    @keyframes drawCheck {
      to {
        stroke-dashoffset: 0;
      }
    }
  </style>
</head>
<body>
  <div class="background-glow"></div>
  <div class="card">
    <div class="icon-container">
      <div class="icon-bg"></div>
      <div class="icon">
        <svg viewBox="0 0 24 24">
          <polyline points="20 6 9 17 4 12"></polyline>
        </svg>
      </div>
    </div>
    <h1>Gmail Connected</h1>
    <p>Your Gmail account has been securely linked to AIJobFind. You can now send automated recruiter outreach emails.</p>
    <div class="email-badge">${email}</div>
    <div class="close-hint">This window will close automatically in 3 seconds.</div>
  </div>
  <script>
    setTimeout(() => {
      window.close();
    }, 3000);
  </script>
</body>
</html>
    `);
  };

  getStatus = async (req: Request, res: Response) => {
    const userId = getCurrentUserId();
    const status = await this.service.getStatus(userId);
    res.status(200).json({ data: status });
  };

  disconnect = async (req: Request, res: Response) => {
    const userId = getCurrentUserId();
    await this.service.disconnect(userId);
    res.status(200).json({ message: "Gmail disconnected successfully" });
  };

  enqueueOutreach = async (req: Request, res: Response) => {
    const body = enqueueOutreachSchema.parse(req.body);
    const userId = getCurrentUserId();
    const message = await this.service.enqueueOutreach(userId, body);
    res.status(202).json({ data: message });
  };

  listMessages = async (req: Request, res: Response) => {
    const userId = getCurrentUserId();
    const messages = await this.service.listMessages(userId);
    res.status(200).json({ data: messages });
  };
}
