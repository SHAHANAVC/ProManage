import React from "react";
import { Card, Row, Col, Table } from "react-bootstrap";

/* ─── Animated shimmer keyframes injected once ─── */
const shimmerStyle = `
@keyframes shimmer {
  0%   { background-position: -600px 0; }
  100% { background-position:  600px 0; }
}
.skeleton-box {
  display: inline-block;
  border-radius: 4px;
  background: linear-gradient(90deg, var(--skeleton-base) 25%, var(--skeleton-highlight) 50%, var(--skeleton-base) 75%);
  background-size: 600px 100%;
  animation: shimmer 1.4s infinite linear;
}
`;

/* ─── Primitive skeleton block ─── */
export const SkeletonBox = ({ width = "100%", height = "14px", className = "" }) => (
  <>
    <style>{shimmerStyle}</style>
    <span
      className={`skeleton-box ${className}`}
      style={{ width, height, display: "block" }}
    />
  </>
);

/* ─── Stat card skeleton (matches the 4-card row) ─── */
export const SkeletonStatCards = ({ count = 4 }) => (
  <Row className="mb-4">
    {Array.from({ length: count }).map((_, i) => (
      <Col xs={6} md={3} className="mb-3" key={i}>
        <Card className="bg-dark border-secondary h-100">
          <Card.Body>
            <SkeletonBox width="60%" height="12px" className="mb-2" />
            <SkeletonBox width="40%" height="28px" />
          </Card.Body>
        </Card>
      </Col>
    ))}
  </Row>
);

/* ─── Table skeleton rows ─── */
export const SkeletonTableRows = ({ rows = 6, cols = 5 }) => (
  <>
    {Array.from({ length: rows }).map((_, ri) => (
      <tr key={ri}>
        {Array.from({ length: cols }).map((_, ci) => (
          <td key={ci} className="border-secondary py-3">
            <SkeletonBox
              width={ci === 0 ? "80%" : ci === cols - 1 ? "50%" : "70%"}
              height="14px"
            />
            {ci === 0 && (
              <SkeletonBox width="50%" height="10px" className="mt-1" />
            )}
          </td>
        ))}
      </tr>
    ))}
  </>
);

/* ─── Full table skeleton (header + rows) ─── */
export const SkeletonTable = ({ rows = 6, cols = 5, headers = [] }) => (
  <Card className="bg-dark text-white border-secondary">
    <Card.Header className="bg-secondary bg-opacity-25 border-secondary">
      <SkeletonBox width="140px" height="16px" />
    </Card.Header>
    <Card.Body className="p-0">
      <div className="table-responsive">
        <Table variant="dark" className="mb-0">
          <thead className="bg-secondary bg-opacity-25">
            <tr>
              {(headers.length ? headers : Array.from({ length: cols })).map((h, i) => (
                <th key={i} className="border-secondary">
                  {h || <SkeletonBox width="70px" height="12px" />}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <SkeletonTableRows rows={rows} cols={cols} />
          </tbody>
        </Table>
      </div>
    </Card.Body>
  </Card>
);

/* ─── Card grid skeleton (for ViewTasks staff card layout) ─── */
export const SkeletonCardGrid = ({ count = 4 }) => (
  <Row>
    {Array.from({ length: count }).map((_, i) => (
      <Col key={i} xs={12} lg={6} className="mb-4">
        <Card className="bg-dark border-secondary h-100">
          <Card.Header className="bg-secondary bg-opacity-25 border-secondary">
            <SkeletonBox width="55%" height="16px" />
          </Card.Header>
          <Card.Body>
            <SkeletonBox width="100%" height="12px" className="mb-1" />
            <SkeletonBox width="80%" height="12px" className="mb-3" />
            <Row>
              <Col xs={6}>
                <SkeletonBox width="50%" height="10px" className="mb-1" />
                <SkeletonBox width="70%" height="14px" />
              </Col>
              <Col xs={6}>
                <SkeletonBox width="50%" height="10px" className="mb-1" />
                <SkeletonBox width="50%" height="20px" />
              </Col>
            </Row>
          </Card.Body>
          <Card.Footer className="border-secondary bg-transparent">
            <Row className="g-2">
              <Col><SkeletonBox width="100%" height="32px" /></Col>
              <Col><SkeletonBox width="100%" height="32px" /></Col>
            </Row>
          </Card.Footer>
        </Card>
      </Col>
    ))}
  </Row>
);

export default SkeletonTable;
