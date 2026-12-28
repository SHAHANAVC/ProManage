import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import mongoose from "mongoose";
import nodemailer from "nodemailer";
import {
  formatISTBackupTimestamp,
  generateExcelBackupPayload,
} from "../services/backupService.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Optionally delivers the generated Excel backup via Nodemailer when
 * EMAIL_USER, EMAIL_PASS, and BACKUP_EMAIL_TO are configured.
 */
export const sendWeeklyBackupEmailIfConfigured = async ({
  filePath,
  filename,
  metadata,
  env = process.env,
  createTransport = nodemailer.createTransport,
} = {}) => {
  const emailUser = env.EMAIL_USER?.trim();
  const emailPass = env.EMAIL_PASS?.trim();
  const recipientsRaw = env.BACKUP_EMAIL_TO?.trim();

  if (!emailUser || !emailPass || !recipientsRaw) {
    console.log(
      "Weekly backup email skipped (configure EMAIL_USER, EMAIL_PASS, and BACKUP_EMAIL_TO secrets to enable automatic email delivery)."
    );
    return { sent: false, skipped: true };
  }

  const transporter = createTransport({
    host: env.SMTP_HOST || "smtp.gmail.com",
    port: parseInt(env.SMTP_PORT || "587", 10),
    secure: env.SMTP_SECURE === "true",
    auth: {
      user: emailUser,
      pass: emailPass,
    },
  });

  const fromName = env.EMAIL_FROM_NAME || "ProManage Weekly Backup";
  const totalRecords = metadata?.totalDocuments ?? 0;
  const exportedAtIST = metadata?.exportedAtIST || formatISTBackupTimestamp();

  await transporter.sendMail({
    from: `"${fromName}" <${emailUser}>`,
    to: recipientsRaw,
    subject: `ProManage Weekly Excel Backup (${exportedAtIST})`,
    text: `Attached is the automated weekly Excel database backup for ProManage.\n\nExported At (IST): ${exportedAtIST}\nTotal Records: ${totalRecords}\n\nNote: Passwords, OTPs, refresh tokens, and push keys are excluded for security.`,
    attachments: [
      {
        filename,
        path: filePath,
      },
    ],
  });

  console.log("Weekly backup email sent successfully.");
  return { sent: true, skipped: false };
};

/**
 * Generates the weekly Excel backup workbook and optionally emails it.
 */
export const runWeeklyExcelBackup = async ({
  env = process.env,
  db = mongoose,
  createExcelPayload = generateExcelBackupPayload,
  sendEmail = sendWeeklyBackupEmailIfConfigured,
} = {}) => {
  const mongoUri = env.MONGO_URI?.trim();
  if (!mongoUri) {
    throw new Error("MONGO_URI environment variable is required.");
  }

  const outputDir = path.resolve(env.BACKUP_OUTPUT_DIR || path.join(__dirname, "../../backups"));
  fs.mkdirSync(outputDir, { recursive: true });

  await db.connect(mongoUri);
  try {
    const { buffer, metadata } = await createExcelPayload({
      exportedBy: "Automated Weekly GitHub Backup",
    });

    const stamp = metadata?.exportedAtIST || formatISTBackupTimestamp();
    const filename = `promanage-weekly-backup-${stamp}.xlsx`;
    const filePath = path.join(outputDir, filename);

    fs.writeFileSync(filePath, buffer);
    console.log(`Generated weekly Excel backup: ${filename} (${metadata.totalDocuments} records)`);

    const emailResult = await sendEmail({ filePath, filename, metadata, env });
    return { filePath, filename, metadata, emailResult };
  } finally {
    await db.disconnect();
  }
};

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  runWeeklyExcelBackup().catch((error) => {
    console.error("Weekly Excel backup failed:", error.message || error);
    process.exit(1);
  });
}
