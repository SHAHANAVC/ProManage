import {
  formatISTBackupTimestamp,
  generateExcelBackupPayload,
  generateJsonBackupPayload,
  getBackupSummary,
} from "../services/backupService.js";
import { notifySuperAdmins } from "./notificationController.js";

/**
 * GET /api/backup/summary
 * Returns collection counts so SuperAdmin can preview backup size before downloading.
 */
export const getBackupSummaryHandler = async (req, res) => {
  try {
    const summary = await getBackupSummary();
    return res.status(200).json({ success: true, data: summary });
  } catch (error) {
    console.error("Error fetching backup summary:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load database backup summary",
    });
  }
};

/**
 * GET /api/backup/download
 * Streams a complete JSON snapshot of all business collections as a downloadable file.
 */
export const downloadDatabaseBackup = async (req, res) => {
  try {
    const exportedBy = req.user?.name || req.user?.email || "SuperAdmin";
    const backupPayload = await generateJsonBackupPayload({ exportedBy });
    const filename = `promanage_backup_${formatISTBackupTimestamp()}.json`;

    await notifySuperAdmins({
      title: "Database Backup Downloaded 💾",
      message: `${exportedBy} downloaded a full database backup (${backupPayload.metadata.totalDocuments} records).`,
      type: "audit",
      link: "backups",
      excludeUser: req.user?._id,
    });

    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.setHeader("X-Backup-Filename", filename);
    return res.status(200).send(JSON.stringify(backupPayload, null, 2));
  } catch (error) {
    console.error("Error generating database backup:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to generate database backup",
    });
  }
};

/**
 * GET /api/backup/download-excel
 * Streams a multi-sheet .xlsx workbook containing all business collections.
 */
export const downloadExcelBackup = async (req, res) => {
  try {
    const exportedBy = req.user?.name || req.user?.email || "SuperAdmin";
    const { buffer, metadata } = await generateExcelBackupPayload({ exportedBy });
    const filename = `promanage_backup_${formatISTBackupTimestamp()}.xlsx`;

    await notifySuperAdmins({
      title: "Excel Backup Downloaded 📊",
      message: `${exportedBy} downloaded a full Excel backup (${metadata.totalDocuments} records).`,
      type: "audit",
      link: "backups",
      excludeUser: req.user?._id,
    });

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.setHeader("X-Backup-Filename", filename);
    return res.status(200).send(buffer);
  } catch (error) {
    console.error("Error generating Excel database backup:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to generate Excel backup",
    });
  }
};
