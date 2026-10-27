import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { Container, Card, Spinner, Alert, Badge, Table, Button } from "react-bootstrap";
import axios from "axios";

const API_BASE =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.PROD ? "/api" : "http://localhost:5000/api");

export default function VerifyCertificate() {
  const { certificateId } = useParams();
  const [loading, setLoading] = useState(true);
  const [cert, setCert] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;

    const fetchVerification = async () => {
      if (!certificateId) {
        setError("No Certificate ID provided");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError("");
        const res = await axios.get(`${API_BASE}/certificates/verify/${encodeURIComponent(certificateId.trim())}`);
        if (isMounted) {
          if (res.data?.success && res.data?.data) {
            setCert(res.data.data);
          } else {
            setError(res.data?.message || "Certificate record could not be verified.");
          }
        }
      } catch (err) {
        if (isMounted) {
          console.error("Verification error:", err);
          setError(
            err.response?.data?.message ||
              "This certificate could not be verified. It may be invalid or not recorded in the system."
          );
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchVerification();

    return () => {
      isMounted = false;
    };
  }, [certificateId]);

  const isNexus = cert?.institution === "nexus";
  const orgName = isNexus ? "NEXUS ACADEMY" : "TRYCODE INNOVATIONS";
  const brandColor = isNexus ? "#8b5cf6" : "#0284c7";

  return (
    <div
      style={{
        minHeight: "100vh",
        backgroundColor: "#0b1329",
        color: "#f8fafc",
        padding: "40px 16px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Container style={{ maxWidth: "620px" }}>
        {loading && (
          <div className="text-center py-5">
            <Spinner animation="border" variant="primary" style={{ width: "3.5rem", height: "3.5rem" }} />
            <h5 className="mt-3 text-light">Verifying Certificate Authenticity...</h5>
            <p className="text-muted small">Querying ProManage cryptographic credential registry</p>
          </div>
        )}

        {!loading && error && (
          <Card className="bg-dark text-white border-danger shadow-lg text-center p-4">
            <div className="mb-3">
              <i className="bi bi-x-octagon-fill text-danger" style={{ fontSize: "3.5rem" }}></i>
            </div>
            <h4 className="fw-bold text-danger">Verification Failed</h4>
            <p className="text-light opacity-75 mb-3">{error}</p>
            <div className="bg-secondary bg-opacity-25 p-2 rounded text-muted font-monospace small mb-4">
              Query ID: {certificateId || "None"}
            </div>
            <p className="small text-muted mb-4">
              If you believe this is an error, please verify the QR code was scanned properly or contact our academic administration office.
            </p>
            <Link to="/" className="btn btn-outline-light btn-sm mx-auto">
              Return to Portal Home
            </Link>
          </Card>
        )}

        {!loading && cert && (
          <Card
            className="bg-dark text-white border-secondary shadow-lg overflow-hidden"
            style={{ borderRadius: "18px", border: "1px solid rgba(255, 255, 255, 0.15)" }}
          >
            {/* Header Band */}
            <div
              style={{
                backgroundColor: brandColor,
                padding: "20px 24px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <div>
                <div style={{ fontSize: "0.75rem", letterSpacing: "1.5px", fontWeight: "bold", opacity: 0.9 }}>
                  OFFICIAL VERIFICATION
                </div>
                <h5 className="mb-0 fw-bold">{orgName}</h5>
              </div>
              <Badge bg="success" className="d-flex align-items-center gap-1 px-3 py-2 fs-6">
                <i className="bi bi-patch-check-fill"></i> VERIFIED
              </Badge>
            </div>

            <Card.Body className="p-4">
              {/* Certificate ID Pill */}
              <div className="text-center mb-4">
                <span className="badge bg-secondary bg-opacity-50 text-info font-monospace px-3 py-2 fs-6 border border-secondary">
                  <i className="bi bi-shield-check me-2 text-success"></i>
                  {cert.certificateId}
                </span>
                <div className="text-success small fw-bold mt-2">
                  <i className="bi bi-check-circle-fill me-1"></i> Authentic Credential Recognized
                </div>
              </div>

              {/* Student Header */}
              <div className="text-center pb-3 mb-3 border-bottom border-secondary">
                <h3 className="fw-bold text-white mb-1">{cert.studentName}</h3>
                {cert.regNumber && (
                  <div className="text-info font-monospace small">
                    Registration No: <strong>{cert.regNumber}</strong>
                  </div>
                )}
              </div>

              {/* Verified Details Table */}
              <Table variant="dark" hover responsive className="align-middle mb-4" style={{ fontSize: "0.9rem" }}>
                <tbody>
                  {cert.college && cert.college !== "N/A" && (
                    <tr>
                      <td className="text-muted" style={{ width: "35%" }}>Institution / College</td>
                      <td className="fw-semibold text-white">{cert.college}</td>
                    </tr>
                  )}
                  {cert.department && cert.department !== "N/A" && (
                    <tr>
                      <td className="text-muted">Department</td>
                      <td className="fw-semibold text-white">{cert.department}</td>
                    </tr>
                  )}
                  {cert.course && cert.course !== "N/A" && (
                    <tr>
                      <td className="text-muted">Course / Domain</td>
                      <td className="fw-semibold text-white">{cert.course}</td>
                    </tr>
                  )}
                  {cert.period && cert.period !== "N/A" && (
                    <tr>
                      <td className="text-muted">Training Period</td>
                      <td className="fw-semibold text-white">{cert.period}</td>
                    </tr>
                  )}
                  {cert.duration && cert.duration !== "N/A" && (
                    <tr>
                      <td className="text-muted">Duration</td>
                      <td className="fw-semibold text-white">{cert.duration}</td>
                    </tr>
                  )}
                  {cert.projectTitle && (
                    <tr>
                      <td className="text-muted">Project Title</td>
                      <td className="fw-semibold text-white">{cert.projectTitle}</td>
                    </tr>
                  )}
                  <tr>
                    <td className="text-muted">Issue Date</td>
                    <td className="fw-semibold text-white">
                      {cert.issueDate ? new Date(cert.issueDate).toLocaleDateString("en-GB") : "N/A"}
                    </td>
                  </tr>
                  <tr>
                    <td className="text-muted">Status</td>
                    <td>
                      <Badge bg="success">Valid & Active</Badge>
                    </td>
                  </tr>
                </tbody>
              </Table>

              {/* Official Seal / Disclaimer */}
              <div className="p-3 rounded bg-secondary bg-opacity-10 border border-secondary text-center small text-muted">
                <i className="bi bi-info-circle me-1 text-info"></i>
                This record verifies that the individual named above has successfully completed the program as indicated in the records of {orgName}.
              </div>

              <div className="text-center mt-4">
                <Button
                  variant="outline-secondary"
                  size="sm"
                  onClick={() => window.print()}
                  className="px-3"
                >
                  <i className="bi bi-printer me-1"></i> Print Verification
                </Button>
              </div>
            </Card.Body>
          </Card>
        )}
      </Container>
    </div>
  );
}
