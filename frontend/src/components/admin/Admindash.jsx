// Admindash.jsx
import React, { useState, useEffect } from "react";
import { Container, Row, Col, Card, Badge, Table, Spinner } from "react-bootstrap";
import api from "../../api";
import { formatISTDate } from "../../utils/dateUtils";

function Admindash() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [data, setData] = useState(null);
  const [hoveredIndex, setHoveredIndex] = useState(null);

  const handleMouseMove = (e) => {
    const svg = e.currentTarget;
    const rect = svg.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const svgX = (mouseX / rect.width) * 500;
    
    if (trendData && trendData.length > 0) {
      const paddingX = 40;
      const chartWidth = 500 - paddingX * 2;
      const xStep = chartWidth / (trendData.length - 1 || 1);
      
      let nearestIndex = 0;
      let minDiff = Infinity;
      for (let i = 0; i < trendData.length; i++) {
        const ptX = paddingX + i * xStep;
        const diff = Math.abs(svgX - ptX);
        if (diff < minDiff) {
          minDiff = diff;
          nearestIndex = i;
        }
      }
      setHoveredIndex(nearestIndex);
    }
  };

  useEffect(() => {
    const fetchStats = async () => {
      try {
        setLoading(true);
        const res = await api.get("/auth/dashboard-stats");
        if (res.data && res.data.success) {
          setData(res.data.stats);
        } else {
          throw new Error("Failed to fetch dashboard statistics");
        }
      } catch (err) {
        console.error("Error fetching dashboard statistics:", err);
        setError(err.response?.data?.message || err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  if (loading) {
    return (
      <Container fluid className="px-0">
        <style>{`
          .shimmer-placeholder {
            background: linear-gradient(90deg, 
              var(--card-bg) 25%, 
              var(--table-hover) 50%, 
              var(--card-bg) 75%
            );
            background-size: 200% 100%;
            animation: shimmer 1.5s infinite linear;
            border-radius: 8px;
            display: inline-block;
          }
          @keyframes shimmer {
            0% { background-position: -200% 0; }
            100% { background-position: 200% 0; }
          }
        `}</style>
        {/* Page Header Skeleton */}
        <Row className="mb-4">
          <Col>
            <div className="shimmer-placeholder" style={{ width: "250px", height: "32px", marginBottom: "8px" }}></div>
            <br />
            <div className="shimmer-placeholder" style={{ width: "400px", height: "18px" }}></div>
          </Col>
        </Row>

        {/* Stats Cards Skeleton */}
        <Row className="mb-4">
          {[1, 2, 3, 4].map((i) => (
            <Col key={i} xl={3} lg={6} md={6} className="mb-3">
              <Card className="glass-card p-4" style={{ border: "1px solid var(--card-border)", minHeight: "130px", background: "var(--card-bg)" }}>
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <div>
                    <div className="shimmer-placeholder mb-2" style={{ width: "100px", height: "14px" }}></div>
                    <div className="shimmer-placeholder" style={{ width: "130px", height: "28px" }}></div>
                  </div>
                  <div className="shimmer-placeholder" style={{ width: "48px", height: "48px", borderRadius: "12px" }}></div>
                </div>
                <div className="shimmer-placeholder" style={{ width: "160px", height: "12px" }}></div>
              </Card>
            </Col>
          ))}
        </Row>

        {/* Charts & Details Section Skeleton */}
        <Row className="mb-4">
          <Col xs={12} lg={8} className="mb-4 mb-lg-0">
            <Card className="glass-card p-4" style={{ border: "1px solid var(--card-border)", minHeight: "350px", background: "var(--card-bg)" }}>
              <div className="d-flex justify-content-between mb-4">
                <div className="shimmer-placeholder" style={{ width: "180px", height: "24px" }}></div>
                <div className="shimmer-placeholder" style={{ width: "100px", height: "20px" }}></div>
              </div>
              <div className="shimmer-placeholder w-100" style={{ height: "240px" }}></div>
            </Card>
          </Col>
          <Col xs={12} lg={4}>
            <Card className="glass-card p-4" style={{ border: "1px solid var(--card-border)", minHeight: "350px", background: "var(--card-bg)" }}>
              <div className="shimmer-placeholder mb-4" style={{ width: "150px", height: "24px" }}></div>
              <div className="d-flex justify-content-center align-items-center mb-4">
                <div className="shimmer-placeholder" style={{ width: "180px", height: "180px", borderRadius: "50%" }}></div>
              </div>
              <div className="shimmer-placeholder w-100 mt-2" style={{ height: "40px" }}></div>
            </Card>
          </Col>
        </Row>
      </Container>
    );
  }

  if (error) {
    return (
      <Container fluid className="py-4">
        <div className="alert alert-danger">
          <h4 className="alert-heading">⚠️ Error loading statistics</h4>
          <p className="mb-0">{error}</p>
        </div>
      </Container>
    );
  }

  // Safe variables mapping
  const totalStudents = data?.students?.total || 0;
  
  // Extract internships count
  const internshipsData = data?.students?.byCategory?.find(c => c._id === "internship");
  const totalInternships = internshipsData?.count || 0;

  // Extract projects count
  const projectsData = data?.students?.byCategory?.find(c => c._id === "project");
  const totalProjects = projectsData?.count || 0;

  // Extract academic internships count
  const academicData = data?.students?.byCategory?.find(c => c._id === "academic internship" || c._id === "academic");
  const totalAcademic = academicData?.count || 0;
  
  // Generate dynamic subtitle for all categories
  const studentSubtitle = (data?.students?.byCategory || [])
    .filter(c => c.count > 0)
    .map(c => {
      const categoryName = c._id ? c._id.charAt(0).toUpperCase() + c._id.slice(1) : "Other";
      return `${c.count} ${categoryName}`;
    })
    .join(', ') || "No students yet";

  const totalRevenue = data?.finance?.totalRevenue || 0;
  const totalBalance = data?.finance?.totalBalance || 0;

  // Calculate percentages
  const internshipPercent = totalStudents > 0 ? Math.round((totalInternships / totalStudents) * 100) : 0;
  const projectPercent = totalStudents > 0 ? Math.round((totalProjects / totalStudents) * 100) : 0;
  const academicPercent = totalStudents > 0 ? Math.round((totalAcademic / totalStudents) * 100) : 0;

  // Donut chart calculations
  const donutCircumference = 345.58;
  const internshipArc = (internshipPercent / 100) * donutCircumference;
  const projectArc = (projectPercent / 100) * donutCircumference;
  const academicArc = (academicPercent / 100) * donutCircumference;
  const internshipAngle = (internshipPercent / 100) * 360;
  const projectAngle = (projectPercent / 100) * 360;

  // Prepare Technology statistics
  const techStats = data?.technology || [];

  // Generate Area/Line SVG Path helpers
  const generateAreaPath = (trendData, key, width, height, customMax) => {
    if (!trendData || trendData.length === 0) return { linePath: "", areaPath: "", points: [] };
    const paddingX = 40;
    const paddingY = 20;
    const chartWidth = width - paddingX * 2;
    const chartHeight = height - paddingY * 2;
    
    const maxVal = customMax || Math.max(...trendData.map(d => d[key] || 0), 5);
    const xStep = chartWidth / (trendData.length - 1 || 1);
    
    let points = [];
    for (let i = 0; i < trendData.length; i++) {
      const val = trendData[i][key] || 0;
      const x = paddingX + i * xStep;
      const y = paddingY + chartHeight - (val / maxVal) * chartHeight;
      points.push({ x, y, val, label: trendData[i].month });
    }
    
    let d = `M ${points[0].x} ${points[0].y}`;
    for (let i = 1; i < points.length; i++) {
      d += ` L ${points[i].x} ${points[i].y}`;
    }
    
    const areaD = `${d} L ${points[points.length - 1].x} ${paddingY + chartHeight} L ${points[0].x} ${paddingY + chartHeight} Z`;
    
    return { linePath: d, areaPath: areaD, points };
  };

  const trendData = data?.monthlyTrends || [];
  const maxTrendVal = Math.max(...trendData.map(d => d.total || 0), 5);
  const internshipGraph = generateAreaPath(trendData, "internships", 500, 200, maxTrendVal);
  const projectGraph = generateAreaPath(trendData, "projects", 500, 200, maxTrendVal);

  return (
    <>
      <style>{`
        .glass-card {
          background: rgba(255, 255, 255, 0.05) !important;
          backdrop-filter: blur(10px) !important;
          border: 1px solid rgba(255, 255, 255, 0.1) !important;
          border-radius: 16px !important;
          transition: transform 0.3s ease, box-shadow 0.3s ease !important;
        }
        .glass-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 8px 30px rgba(0, 0, 0, 0.3) !important;
          border: 1px solid rgba(255, 255, 255, 0.2) !important;
        }
        .stats-badge {
          background: rgba(255, 255, 255, 0.1);
          padding: 8px 12px;
          border-radius: 8px;
          font-weight: 600;
        }
        .custom-progress-bar {
          height: 8px;
          border-radius: 4px;
          background: rgba(255, 255, 255, 0.1);
          overflow: hidden;
        }
        .custom-progress-fill {
          height: 100%;
          border-radius: 4px;
          transition: width 1s ease-in-out;
        }
        .table-dark-custom {
          background: transparent !important;
        }
        .table-dark-custom th, .table-dark-custom td {
          border-color: var(--card-border) !important;
          color: var(--text-secondary) !important;
          background: transparent !important;
        }
        .table-dark-custom th {
          font-weight: 600;
          color: var(--text-primary) !important;
        }
        .circle-chart {
          transform: rotate(-90deg);
        }
        .chart-point {
          cursor: pointer;
          transition: r 0.2s ease;
        }
        .chart-point:hover {
          r: 6 !important;
        }
      `}</style>

      <Container fluid className="px-0">
        {/* Page Header */}
        <Row className="mb-4">
          <Col>
            <div>
              <h2 className="mb-1 text-white" style={{ fontWeight: "600" }}>
                Admin Dashboard Overview
              </h2>
              <p className="text-light opacity-75 mb-0">
                Welcome back! Here's an overview of student registrations, tasks, and payments.
              </p>
            </div>
          </Col>
        </Row>

        {/* Stats Cards */}
        <Row className="mb-4">
          {[
            {
              title: "Total Students",
              value: totalStudents,
              subtitle: studentSubtitle,
              icon: "people-fill",
              color: "linear-gradient(135deg, #4f46e5 0%, #3b82f6 100%)",
            },
            {
              title: "Completed Tasks",
              value: data?.tasks?.byStatus?.find(t => t._id?.toLowerCase() === "completed")?.count || 0,
              subtitle: `Total tasks: ${data?.tasks?.total || 0}`,
              icon: "check-circle-fill",
              color: "linear-gradient(135deg, #10b981 0%, #059669 100%)",
            },
            {
              title: "Processed Revenue",
              value: `₹${totalRevenue.toLocaleString("en-IN")}`,
              subtitle: "Total fee payments processed",
              icon: "credit-card-2-back-fill",
              color: "linear-gradient(135deg, #f59e0b 0%, #d97706 100%)",
            },
            {
              title: "Fee Balance Due",
              value: `₹${totalBalance.toLocaleString("en-IN")}`,
              subtitle: "Outstanding balance payments",
              icon: "wallet2",
              color: "linear-gradient(135deg, #ef4444 0%, #dc2626 100%)",
            },
          ].map((stat, index) => (
            <Col xl={3} lg={6} md={6} className="mb-3" key={index}>
              <Card className="glass-card h-100">
                <Card.Body className="p-4 d-flex flex-column justify-content-between">
                  <div className="d-flex justify-content-between align-items-start mb-3">
                    <div>
                      <small className="text-light opacity-75 d-block mb-1">{stat.title}</small>
                      <h3 className="fw-bold mb-0 text-white">{stat.value}</h3>
                    </div>
                    <div 
                      className="d-flex align-items-center justify-content-center rounded-3"
                      style={{ 
                        background: stat.color, 
                        width: "48px", 
                        height: "48px",
                        boxShadow: "0 4px 15px rgba(0, 0, 0, 0.2)"
                      }}
                    >
                      <i className={`bi bi-${stat.icon} text-white fs-4`}></i>
                    </div>
                  </div>
                  <div className="pt-2 border-top border-secondary border-opacity-25">
                    <small className="text-light opacity-50">{stat.subtitle}</small>
                  </div>
                </Card.Body>
              </Card>
            </Col>
          ))}
        </Row>

        {/* Company Liabilities (Trycode & Nexus) */}
        {data?.liabilities && (
          <Row className="mb-4">
            <Col xl={6} className="mb-3 mb-xl-0">
              <Card className="glass-card h-100 p-3" style={{ border: "1px solid rgba(59, 130, 246, 0.25)" }}>
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <div className="d-flex align-items-center gap-2">
                    <span className="badge bg-primary px-2 py-1">TRYCODE</span>
                    <span className="text-white fw-bold">Company Liabilities</span>
                  </div>
                  <span className="text-muted small">
                    {data.liabilities.trycode?.count || 0} loan agreement(s)
                  </span>
                </div>
                <Row className="g-2 text-center mt-1">
                  <Col xs={4}>
                    <div className="p-2 rounded" style={{ background: "rgba(255,255,255,0.03)" }}>
                      <small className="text-muted d-block">Borrowed</small>
                      <strong className="text-white">
                        ₹{(data.liabilities.trycode?.totalBorrowed || 0).toLocaleString("en-IN")}
                      </strong>
                    </div>
                  </Col>
                  <Col xs={4}>
                    <div className="p-2 rounded" style={{ background: "rgba(255,255,255,0.03)" }}>
                      <small className="text-muted d-block">Repaid</small>
                      <strong className="text-success">
                        ₹{(data.liabilities.trycode?.totalRepaid || 0).toLocaleString("en-IN")}
                      </strong>
                    </div>
                  </Col>
                  <Col xs={4}>
                    <div className="p-2 rounded" style={{ background: "rgba(239, 68, 68, 0.1)" }}>
                      <small className="text-danger d-block fw-semibold">Pending</small>
                      <strong className="text-danger">
                        ₹{(data.liabilities.trycode?.pendingBalance || 0).toLocaleString("en-IN")}
                      </strong>
                    </div>
                  </Col>
                </Row>
              </Card>
            </Col>

            <Col xl={6}>
              <Card className="glass-card h-100 p-3" style={{ border: "1px solid rgba(139, 92, 246, 0.25)" }}>
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <div className="d-flex align-items-center gap-2">
                    <span className="badge bg-secondary px-2 py-1">NEXUS</span>
                    <span className="text-white fw-bold">Company Liabilities</span>
                  </div>
                  <span className="text-muted small">
                    {data.liabilities.nexus?.count || 0} loan agreement(s)
                  </span>
                </div>
                <Row className="g-2 text-center mt-1">
                  <Col xs={4}>
                    <div className="p-2 rounded" style={{ background: "rgba(255,255,255,0.03)" }}>
                      <small className="text-muted d-block">Borrowed</small>
                      <strong className="text-white">
                        ₹{(data.liabilities.nexus?.totalBorrowed || 0).toLocaleString("en-IN")}
                      </strong>
                    </div>
                  </Col>
                  <Col xs={4}>
                    <div className="p-2 rounded" style={{ background: "rgba(255,255,255,0.03)" }}>
                      <small className="text-muted d-block">Repaid</small>
                      <strong className="text-success">
                        ₹{(data.liabilities.nexus?.totalRepaid || 0).toLocaleString("en-IN")}
                      </strong>
                    </div>
                  </Col>
                  <Col xs={4}>
                    <div className="p-2 rounded" style={{ background: "rgba(239, 68, 68, 0.1)" }}>
                      <small className="text-danger d-block fw-semibold">Pending</small>
                      <strong className="text-danger">
                        ₹{(data.liabilities.nexus?.pendingBalance || 0).toLocaleString("en-IN")}
                      </strong>
                    </div>
                  </Col>
                </Row>
              </Card>
            </Col>
          </Row>
        )}

        {/* Charts & Graphs Row */}
        <Row className="mb-4">
          {/* 1. Monthly Registration Trend Area Chart */}
          <Col lg={8} className="mb-3">
            <Card className="glass-card h-100">
              <Card.Body className="p-4">
                <h5 className="fw-bold text-white mb-3">Registration Trends (Last 6 Months)</h5>
                {trendData.length > 0 ? (
                  <div className="text-center">
                    <svg 
                      viewBox="0 0 500 200" 
                      className="w-100" 
                      style={{ maxHeight: "250px", cursor: "crosshair" }}
                      onMouseMove={handleMouseMove}
                      onMouseLeave={() => setHoveredIndex(null)}
                    >
                      <defs>
                        <linearGradient id="internshipGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#4f46e5" stopOpacity="0.25" />
                          <stop offset="100%" stopColor="#4f46e5" stopOpacity="0.0" />
                        </linearGradient>
                        <linearGradient id="projectGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#10b981" stopOpacity="0.25" />
                          <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
                        </linearGradient>
                        <filter id="neonGlowIndigo" x="-20%" y="-20%" width="140%" height="140%">
                          <feGaussianBlur stdDeviation="2.5" result="blur" />
                          <feMerge>
                            <feMergeNode in="blur" />
                            <feMergeNode in="SourceGraphic" />
                          </feMerge>
                        </filter>
                        <filter id="neonGlowGreen" x="-20%" y="-20%" width="140%" height="140%">
                          <feGaussianBlur stdDeviation="2.5" result="blur" />
                          <feMerge>
                            <feMergeNode in="blur" />
                            <feMergeNode in="SourceGraphic" />
                          </feMerge>
                        </filter>
                      </defs>
                      
                      {/* Grid Lines */}
                      {[0, 0.25, 0.5, 0.75, 1].map((r, i) => (
                        <line 
                          key={i}
                          x1="40" 
                          y1={20 + r * 160} 
                          x2="460" 
                          y2={20 + r * 160} 
                          stroke="rgba(255, 255, 255, 0.05)" 
                          strokeWidth="1"
                        />
                      ))}
                      
                      {/* Internship Graph Area & Line */}
                      {internshipGraph.areaPath && (
                        <path d={internshipGraph.areaPath} fill="url(#internshipGradient)" />
                      )}
                      {internshipGraph.linePath && (
                        <>
                          <path 
                            d={internshipGraph.linePath} 
                            fill="none" 
                            stroke="#4f46e5" 
                            strokeWidth="3" 
                            strokeLinecap="round"
                            filter="url(#neonGlowIndigo)"
                            opacity="0.6"
                          />
                          <path 
                            d={internshipGraph.linePath} 
                            fill="none" 
                            stroke="#818cf8" 
                            strokeWidth="2" 
                            strokeLinecap="round"
                          />
                        </>
                      )}

                      {/* Project Graph Area & Line */}
                      {projectGraph.areaPath && (
                        <path d={projectGraph.areaPath} fill="url(#projectGradient)" />
                      )}
                      {projectGraph.linePath && (
                        <>
                          <path 
                            d={projectGraph.linePath} 
                            fill="none" 
                            stroke="#10b981" 
                            strokeWidth="3" 
                            strokeLinecap="round"
                            filter="url(#neonGlowGreen)"
                            opacity="0.6"
                          />
                          <path 
                            d={projectGraph.linePath} 
                            fill="none" 
                            stroke="#34d399" 
                            strokeWidth="2" 
                            strokeLinecap="round"
                          />
                        </>
                      )}

                      {/* X Axis labels */}
                      {internshipGraph.points.map((p, i) => (
                        <text 
                          key={`x-${i}`}
                          x={p.x} 
                          y="195" 
                          fill="rgba(255, 255, 255, 0.4)" 
                          fontSize="8" 
                          textAnchor="middle"
                        >
                          {p.label}
                        </text>
                      ))}

                      {/* Static Points & Labels (Only show when not hovering, like stock market dashboard) */}
                      {hoveredIndex === null && internshipGraph.points.map((p, i) => (
                        <g key={`int-${i}`}>
                          <circle 
                            className="chart-point"
                            cx={p.x} 
                            cy={p.y} 
                            r="3.5" 
                            fill="#818cf8" 
                            stroke="#ffffff" 
                            strokeWidth="1.5"
                          />
                          <text 
                            x={p.x} 
                            y={p.y - 8} 
                            fill="#818cf8" 
                            fontSize="8" 
                            textAnchor="middle"
                            fontWeight="600"
                          >
                            {p.val}
                          </text>
                        </g>
                      ))}

                      {hoveredIndex === null && projectGraph.points.map((p, i) => (
                        <g key={`proj-${i}`}>
                          <circle 
                            className="chart-point"
                            cx={p.x} 
                            cy={p.y} 
                            r="3.5" 
                            fill="#34d399" 
                            stroke="#ffffff" 
                            strokeWidth="1.5"
                          />
                          <text 
                            x={p.x} 
                            y={p.y - 8} 
                            fill="#34d399" 
                            fontSize="8" 
                            textAnchor="middle"
                            fontWeight="600"
                          >
                            {p.val}
                          </text>
                        </g>
                      ))}

                      {/* Hover Tracker / Interactive Crosshair Line */}
                      {hoveredIndex !== null && (
                        <>
                          <line 
                            x1={internshipGraph.points[hoveredIndex].x} 
                            y1="20" 
                            x2={internshipGraph.points[hoveredIndex].x} 
                            y2="180" 
                            stroke="rgba(255, 255, 255, 0.25)" 
                            strokeWidth="1.5" 
                            strokeDasharray="3,3" 
                          />
                          
                          {/* Pulsing highlighted dots */}
                          <circle 
                            cx={internshipGraph.points[hoveredIndex].x} 
                            cy={internshipGraph.points[hoveredIndex].y} 
                            r="7" 
                            fill="#4f46e5" 
                            fillOpacity="0.4"
                          />
                          <circle 
                            cx={internshipGraph.points[hoveredIndex].x} 
                            cy={internshipGraph.points[hoveredIndex].y} 
                            r="4" 
                            fill="#818cf8" 
                            stroke="#ffffff" 
                            strokeWidth="1.5"
                          />

                          <circle 
                            cx={projectGraph.points[hoveredIndex].x} 
                            cy={projectGraph.points[hoveredIndex].y} 
                            r="7" 
                            fill="#10b981" 
                            fillOpacity="0.4"
                          />
                          <circle 
                            cx={projectGraph.points[hoveredIndex].x} 
                            cy={projectGraph.points[hoveredIndex].y} 
                            r="4" 
                            fill="#34d399" 
                            stroke="#ffffff" 
                            strokeWidth="1.5"
                          />

                          {/* Floating Stock Market Ticker Tooltip Box */}
                          <g transform={`translate(${internshipGraph.points[hoveredIndex].x > 250 ? internshipGraph.points[hoveredIndex].x - 125 : internshipGraph.points[hoveredIndex].x + 15}, 30)`}>
                            <rect 
                              width="110" 
                              height="52" 
                              rx="8" 
                              fill="rgba(15, 23, 42, 0.95)" 
                              stroke="rgba(255, 255, 255, 0.15)" 
                              strokeWidth="1" 
                              style={{ filter: "drop-shadow(0 4px 12px rgba(0, 0, 0, 0.5))" }}
                            />
                            <text x="10" y="15" fill="rgba(255, 255, 255, 0.5)" fontSize="7" fontWeight="bold" letterSpacing="0.5">
                              {internshipGraph.points[hoveredIndex].label}
                            </text>
                            <text x="10" y="29" fill="#818cf8" fontSize="8" fontWeight="700">
                              ● Internships: {internshipGraph.points[hoveredIndex].val}
                            </text>
                            <text x="10" y="42" fill="#34d399" fontSize="8" fontWeight="700">
                              ● Projects: {projectGraph.points[hoveredIndex].val}
                            </text>
                          </g>
                        </>
                      )}
                    </svg>
                    <div className="d-flex justify-content-center gap-3 mt-2">
                      <span className="small text-light opacity-75">
                        <i className="bi bi-circle-fill me-1" style={{ color: "#4f46e5" }}></i> Internships
                      </span>
                      <span className="small text-light opacity-75">
                        <i className="bi bi-circle-fill me-1" style={{ color: "#10b981" }}></i> Projects
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-5 text-light opacity-50">No registration history available yet</div>
                )}
              </Card.Body>
            </Card>
          </Col>

          {/* 2. Course Category Donut Chart */}
          <Col lg={4} className="mb-3">
            <Card className="glass-card h-100">
              <Card.Body className="p-4 d-flex flex-column justify-content-between">
                <h5 className="fw-bold text-white mb-2">Category Split</h5>
                {totalStudents > 0 ? (
                  <div className="d-flex flex-column align-items-center my-auto">
                    {/* SVG Donut */}
                    <svg width="140" height="140" className="circle-chart">
                      <circle
                        cx="70"
                        cy="70"
                        r="55"
                        fill="transparent"
                        stroke="rgba(255, 255, 255, 0.05)"
                        strokeWidth="16"
                      />
                      {/* Internships - Blue */}
                      {internshipPercent > 0 && (
                        <circle
                          cx="70"
                          cy="70"
                          r="55"
                          fill="transparent"
                          stroke="#4f46e5"
                          strokeWidth="16"
                          strokeDasharray={`${Math.max(0, internshipArc - (projectPercent > 0 || academicPercent > 0 ? 3 : 0))} ${donutCircumference}`}
                          strokeDashoffset="0"
                          strokeLinecap="round"
                        />
                      )}
                      {/* Projects - Green */}
                      {projectPercent > 0 && (
                        <circle
                          cx="70"
                          cy="70"
                          r="55"
                          fill="transparent"
                          stroke="#10b981"
                          strokeWidth="16"
                          strokeDasharray={`${Math.max(0, projectArc - (academicPercent > 0 || internshipPercent > 0 ? 3 : 0))} ${donutCircumference}`}
                          strokeDashoffset="0"
                          strokeLinecap="round"
                          transform={`rotate(${internshipAngle} 70 70)`}
                        />
                      )}
                      {/* Academic Internships - Info / Cyan */}
                      {academicPercent > 0 && (
                        <circle
                          cx="70"
                          cy="70"
                          r="55"
                          fill="transparent"
                          stroke="#06b6d4"
                          strokeWidth="16"
                          strokeDasharray={`${Math.max(0, academicArc - (internshipPercent > 0 || projectPercent > 0 ? 3 : 0))} ${donutCircumference}`}
                          strokeDashoffset="0"
                          strokeLinecap="round"
                          transform={`rotate(${internshipAngle + projectAngle} 70 70)`}
                        />
                      )}
                    </svg>
                    
                    <div className="w-100 mt-4">
                      <div className="d-flex justify-content-between align-items-center mb-2">
                        <span className="text-light opacity-75">
                          <i className="bi bi-circle-fill text-primary me-2"></i> Internships
                        </span>
                        <span className="fw-bold text-white">{totalInternships} ({internshipPercent}%)</span>
                      </div>
                      <div className="custom-progress-bar mb-3">
                        <div className="custom-progress-fill bg-primary" style={{ width: `${internshipPercent}%` }}></div>
                      </div>
                      
                      <div className="d-flex justify-content-between align-items-center mb-2">
                        <span className="text-light opacity-75">
                          <i className="bi bi-circle-fill text-success me-2"></i> Projects
                        </span>
                        <span className="fw-bold text-white">{totalProjects} ({projectPercent}%)</span>
                      </div>
                      <div className={`custom-progress-bar ${totalAcademic > 0 ? "mb-3" : ""}`}>
                        <div className="custom-progress-fill bg-success" style={{ width: `${projectPercent}%` }}></div>
                      </div>

                      {totalAcademic > 0 && (
                        <>
                          <div className="d-flex justify-content-between align-items-center mb-2">
                            <span className="text-light opacity-75">
                              <i className="bi bi-circle-fill text-info me-2"></i> Academic Internships
                            </span>
                            <span className="fw-bold text-white">{totalAcademic} ({academicPercent}%)</span>
                          </div>
                          <div className="custom-progress-bar">
                            <div className="custom-progress-fill bg-info" style={{ width: `${academicPercent}%` }}></div>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-5 text-light opacity-50">No students registered yet</div>
                )}
              </Card.Body>
            </Card>
          </Col>
        </Row>

        {/* Detailed Data Row */}
        <Row>
          {/* Left: Popular Technologies & Recent Registrations */}
          <Col lg={6} className="mb-4">
            {/* Tech preferences */}
            <Card className="glass-card mb-4">
              <Card.Body className="p-4">
                <h5 className="fw-bold text-white mb-3">Popular Courses & Technologies</h5>
                {techStats.length > 0 ? (
                  techStats.map((tech, idx) => {
                    const maxCount = Math.max(...techStats.map(t => t.count), 1);
                    const percent = Math.round((tech.count / maxCount) * 100);
                    return (
                      <div key={idx} className="mb-3">
                        <div className="d-flex justify-content-between mb-1">
                          <span className="text-light text-truncate" style={{ maxWidth: "80%" }}>{tech._id || "Not Specified"}</span>
                          <span className="text-white fw-bold">{tech.count}</span>
                        </div>
                        <div className="custom-progress-bar">
                          <div className="custom-progress-fill" style={{ width: `${percent}%`, background: "linear-gradient(90deg, #6366f1 0%, #3b82f6 100%)" }}></div>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="text-center py-5 text-light opacity-50">No course data populated yet</div>
                )}
              </Card.Body>
            </Card>

            {/* Recent Registrations list */}
            <Card className="glass-card">
              <Card.Body className="p-4">
                <h5 className="fw-bold text-white mb-3">Recent Registrations</h5>
                {data?.recentRegistrations && data.recentRegistrations.length > 0 ? (
                  <div className="table-responsive">
                    <Table className="table-dark-custom mb-0">
                      <thead>
                        <tr>
                          <th>Name</th>
                          <th>Category</th>
                          <th>Institution</th>
                          <th>Registered</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.recentRegistrations.map((reg, idx) => (
                          <tr key={idx}>
                            <td style={{maxWidth: '180px'}}>
                              <div className="text-truncate" title={reg.name || reg.leaderName || "Student Group"}>{reg.name || reg.leaderName || "Student Group"}</div>
                            </td>
                            <td>
                              <Badge bg={reg.category === "project" ? "success" : "primary"} className="text-capitalize">{reg.category}</Badge>
                            </td>
                            <td className="text-capitalize">{reg.institution}</td>
                            <td>{formatISTDate(reg.createdAt)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  </div>
                ) : (
                  <div className="text-center py-4 text-light opacity-50">No student registrations logged yet</div>
                )}
              </Card.Body>
            </Card>
          </Col>

          {/* Right: Recent Ledger & Task Logs */}
          <Col lg={6} className="mb-4">
            <Card className="glass-card mb-4">
              <Card.Body className="p-4">
                <h5 className="fw-bold text-white mb-3">Recent Payments Ledger</h5>
                {data?.recentPayments && data.recentPayments.length > 0 ? (
                  <div className="table-responsive">
                    <Table className="table-dark-custom mb-0">
                      <thead>
                        <tr>
                          <th>Student</th>
                          <th>Method</th>
                          <th>Amount</th>
                          <th>Date</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.recentPayments.map((pay, idx) => (
                          <tr key={idx}>
                            <td style={{maxWidth: '160px'}}>
                              <div className="text-truncate" title={pay.memberName || pay.memberEmail || ""}>{pay.memberName || pay.memberEmail}</div>
                            </td>
                            <td>
                              <Badge bg="secondary" className="text-capitalize">{pay.paymentMethod}</Badge>
                            </td>
                            <td className="text-success fw-bold">₹{pay.paidAmount.toLocaleString("en-IN")}</td>
                            <td>{formatISTDate(pay.paymentDate)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  </div>
                ) : (
                  <div className="text-center py-5 text-light opacity-50">No payments captured yet</div>
                )}
              </Card.Body>
            </Card>

            <Card className="glass-card">
              <Card.Body className="p-4">
                <h5 className="fw-bold text-white mb-3">Recent Tasks Log</h5>
                {data?.recentTasks && data.recentTasks.length > 0 ? (
                  <div className="table-responsive">
                    <Table className="table-dark-custom mb-0">
                      <thead>
                        <tr>
                          <th>Task Title</th>
                          <th>Assigned To</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.recentTasks.map((task, idx) => {
                          const statusColors = {
                            pending: "warning",
                            "in-progress": "info",
                            ongoing: "info",
                            completed: "success"
                          };
                          const badgeColor = statusColors[task.status?.toLowerCase()] || "secondary";
                          return (
                            <tr key={idx}>
                              <td style={{maxWidth: '180px'}}>
                                <div className="text-truncate" title={task.title || ""}>{task.title}</div>
                              </td>
                              <td style={{maxWidth: '140px'}}>
                                <div className="text-truncate" title={task.assignedTo?.name || "Unassigned"}>{task.assignedTo?.name || "Unassigned"}</div>
                              </td>
                              <td>
                                <Badge bg={badgeColor} className="text-capitalize">{task.status}</Badge>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </Table>
                  </div>
                ) : (
                  <div className="text-center py-5 text-light opacity-50">No tasks created yet</div>
                )}
              </Card.Body>
            </Card>
          </Col>
        </Row>
      </Container>
    </>
  );
}

export default Admindash;
