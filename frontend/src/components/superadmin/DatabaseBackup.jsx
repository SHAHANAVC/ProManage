import React, { useEffect, useState } from "react";
import { Alert, Badge, Button, Card, Col, Container, Row, Spinner, Table } from "react-bootstrap";
import api from "../../api";
import { useTheme } from "../../context/ThemeContext";
import { getTodayISTDateString } from "../../utils/dateUtils";

const extractDownloadFilename = (headers) => {
  const headerName = headers?.["x-backup-filename"];
  if (headerName) return headerName;

  const disposition = headers?.["content-disposition"] || "";
  const match = disposition.match(/filename="?([^"]+)"?/i);
  if (match && match[1]) return match[1];

  return `promanage_backup_${getTodayISTDateString()}.json`;
};

const formatFileSize = (bytes) => {
  if (!bytes || bytes <= 0) return "0 KB";
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const DatabaseBackup = () => {
  const { theme } = useTheme();
  const isLight = theme === "light";

  const [summary, setSummary] = useState(null);
  const [loadingSummary, setLoadingSummary] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState("");
  const [successInfo, setSuccessInfo] = useState(null);

  const fetchSummary = async () => {
    try {
      setLoadingSummary(true);
      setError("");
      const res = await api.get("/backup/summary");
      if (res.data?.success) {
        setSummary(res.data.data);
      } else {
        setError("Failed to fetch database backup summary.");
      }
    } catch (err) {
      console.error("Error fetching backup summary:", err);
      setError(err.response?.data?.message || "Failed to load database summary.");
    } finally {
      setLoadingSummary(false);
    }
  };

  useEffect(() => {
    fetchSummary();
  }, []);

  const handleDownloadBackup = async () => {
    try {
      setDownloading(true);
      setError("");
      setSuccessInfo(null);

      const res = await api.get("/backup/download", {
        responseType: "blob",
        timeout: 120000,
      });

      const blob = new Blob([res.data], { type: "application/json;charset=utf-8" });
      const filename = extractDownloadFilename(res.headers);
      const url = window.URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", filename);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      setSuccessInfo({
        filename,
        size: formatFileSize(blob.size),
      });
    } catch (err) {
      console.error("Error downloading backup:", err);
      setError("Failed to download database backup. Please try again.");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Container fluid className="px-1 px-sm-2 px-md-3 py-2">
      {/* Header Banner */}
      <Row className="mb-3 align-items-center g-2">
        <Col xs={12} md={7}>
          <div className="d-flex align-items-center gap-2.5">
            <span
              className="d-inline-flex align-items-center justify-content-center rounded-3 flex-shrink-0"
              style={{
                width: "40px",
                height: "40px",
                background: "linear-gradient(135deg, #2563eb 0%, #06b6d4 100%)",
                color: "#fff",
                boxShadow: "0 4px 12px rgba(37, 99, 235, 0.3)",
              }}
            >
              <i className="bi bi-cloud-arrow-down-fill fs-5"></i>
            </span>
            <div>
              <h2 className={`mb-0 fs-5 fs-md-4 fw-bold ${isLight ? "text-dark" : "text-white"}`}>
                Database Backups
              </h2>
              <p className={`mb-0 small ${isLight ? "text-secondary" : "text-light opacity-75"}`}>
                Download instant SuperAdmin snapshots &amp; review daily automated cloud backups
              </p>
            </div>
          </div>
        </Col>
        <Col xs={12} md={5} className="d-flex justify-content-md-end gap-2 flex-wrap">
          <Button
            variant={isLight ? "outline-secondary" : "outline-light"}
            size="sm"
            onClick={fetchSummary}
            disabled={loadingSummary || downloading}
            className="d-inline-flex align-items-center gap-1.5"
          >
            {loadingSummary ? <Spinner animation="border" size="sm" /> : <i className="bi bi-arrow-clockwise"></i>}
            Refresh Counts
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handleDownloadBackup}
            disabled={downloading}
            className="d-inline-flex align-items-center gap-1.5 fw-semibold px-3"
          >
            {downloading ? (
              <>
                <Spinner animation="border" size="sm" />
                Preparing Backup...
              </>
            ) : (
              <>
                <i className="bi bi-download"></i>
                Download Full Backup (.json)
              </>
            )}
          </Button>
        </Col>
      </Row>

      {error && (
        <Alert variant="danger" className="py-2 small mb-3" dismissible onClose={() => setError("")}>
          <i className="bi bi-exclamation-triangle-fill me-2"></i>
          {error}
        </Alert>
      )}

      {successInfo && (
        <Alert variant="success" className="py-2 small mb-3" dismissible onClose={() => setSuccessInfo(null)}>
          <i className="bi bi-check-circle-fill me-2"></i>
          Backup downloaded: <strong>{successInfo.filename}</strong> ({successInfo.size})
        </Alert>
      )}

      <Row className="g-3">
        {/* Manual 1-Click Backup Summary */}
        <Col xs={12} lg={7}>
          <Card
            className={`h-100 border ${isLight ? "bg-white text-dark border-secondary border-opacity-25 shadow-sm" : "bg-dark text-white border-secondary"}`}
          >
            <Card.Header className={`py-2.5 d-flex justify-content-between align-items-center ${isLight ? "bg-light border-bottom" : "border-secondary"}`}>
              <span className="fw-bold small d-flex align-items-center gap-2">
                <i className="bi bi-database-fill-check text-info"></i>
                Instant Backup Overview
              </span>
              {summary && (
                <Badge bg="info" pill className="px-2.5 py-1">
                  {summary.totalDocuments.toLocaleString("en-IN")} total records
                </Badge>
              )}
            </Card.Header>
            <Card.Body className="p-0">
              {loadingSummary ? (
                <div className="text-center py-5">
                  <Spinner animation="border" variant="info" size="sm" className="me-2" />
                  <span className="small">Loading collection summary...</span>
                </div>
              ) : !summary ? (
                <div className="text-center py-4 small text-muted">
                  Unable to load collection summary.
                </div>
              ) : (
                <div className="table-responsive">
                  <Table
                    hover
                    variant={isLight ? undefined : "dark"}
                    size="sm"
                    className="mb-0 align-middle small"
                  >
                    <thead>
                      <tr>
                        <th className="ps-3 py-2">Collection</th>
                        <th className="py-2">Key</th>
                        <th className="pe-3 py-2 text-end">Records</th>
                      </tr>
                    </thead>
                    <tbody>
                      {summary.collections.map((col) => (
                        <tr key={col.key}>
                          <td className="ps-3 py-2 fw-medium">{col.label}</td>
                          <td className="py-2">
                            <code className="text-info">{col.key}</code>
                          </td>
                          <td className="pe-3 py-2 text-end fw-bold">
                            {col.count.toLocaleString("en-IN")}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </div>
              )}
            </Card.Body>
            <Card.Footer className={`py-2 px-3 small ${isLight ? "bg-light text-secondary border-top" : "border-secondary text-light opacity-75"}`}>
              <i className="bi bi-shield-lock-fill text-success me-1.5"></i>
              Downloads directly to your device (uses zero Hostinger disk space). Sensitive credentials (password hashes, OTPs, refresh tokens, push keys) are automatically excluded from JSON downloads.
            </Card.Footer>
          </Card>
        </Col>

        {/* Automated Daily Backup Info */}
        <Col xs={12} lg={5}>
          <Card
            className={`h-100 border ${isLight ? "bg-white text-dark border-secondary border-opacity-25 shadow-sm" : "bg-dark text-white border-secondary"}`}
          >
            <Card.Header className={`py-2.5 d-flex justify-content-between align-items-center ${isLight ? "bg-light border-bottom" : "border-secondary"}`}>
              <span className="fw-bold small d-flex align-items-center gap-2">
                <i className="bi bi-clock-history text-warning"></i>
                Automated Daily Backup
              </span>
              <Badge bg="success">Daily 12:00 AM IST</Badge>
            </Card.Header>
            <Card.Body className="p-3 d-flex flex-column gap-3 small">
              <div
                className="p-3 rounded border border-info border-opacity-25"
                style={{ background: isLight ? "#f0f9ff" : "rgba(6, 182, 212, 0.08)" }}
              >
                <div className="fw-bold text-info mb-1">
                  <i className="bi bi-github me-1.5"></i>
                  GitHub Actions Cloud Schedule
                </div>
                <p className="mb-0 opacity-90" style={{ lineHeight: 1.5 }}>
                  Runs full <code>mongodump --gzip</code> every night at <strong>12:00 AM IST</strong> (<code>18:30 UTC</code>) and stores compressed <code>.archive.gz</code> snapshots in your Private GitHub Actions Artifacts.
                </p>
              </div>

              <div className="d-flex flex-column gap-2">
                <div className="d-flex align-items-start gap-2">
                  <i className="bi bi-trash3-fill text-success mt-0.5"></i>
                  <div>
                    <strong>Automatic Cleanup (30-Day Retention):</strong> GitHub automatically deletes backups older than <strong>30 days</strong>, so you never have to manually remove old files.
                  </div>
                </div>
                <div className="d-flex align-items-start gap-2">
                  <i className="bi bi-hdd-network-fill text-info mt-0.5"></i>
                  <div>
                    <strong>Zero Hostinger Disk Usage:</strong> Automated backups stay outside Hostinger inside your private GitHub repository artifacts.
                  </div>
                </div>
                <div className="d-flex align-items-start gap-2">
                  <i className="bi bi-key-fill text-warning mt-0.5"></i>
                  <div>
                    <strong>One-Time Setup Required on GitHub:</strong> Add <code>MONGO_URI</code> in your private repo under{" "}
                    <em>Settings ➔ Secrets and variables ➔ Actions ➔ New repository secret</em>, then test anytime via <em>Actions ➔ Automated MongoDB Backup ➔ Run workflow</em>.
                  </div>
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default DatabaseBackup;
