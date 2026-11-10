import React, { useState, useRef, useMemo } from "react";
import {
  Row,
  Col,
  Card,
  Form,
  Button,
  Table,
  Badge,
  Alert,
  Spinner,
  ProgressBar,
  Modal,
  InputGroup,
} from "react-bootstrap";
import * as XLSX from "xlsx";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import { QRCodeSVG } from "qrcode.react";
import api from "../../api";

export default function BulkCertificateTab() {
  // Helper to format date as DD/MM/YYYY
  const getTodayFormatted = () => {
    const d = new Date();
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
  };

  // State for parsed student list from Excel
  const [students, setStudents] = useState([]);
  const [fileName, setFileName] = useState("");
  const fileInputRef = useRef(null);

  // Batch Settings
  const [theme, setTheme] = useState("trycode"); // "trycode" | "nexus"
  const [certTemplate, setCertTemplate] = useState("diploma_ktu"); // "diploma_ktu" | "project" | "fyugp" | "normal"
  const [customIssueDate, setCustomIssueDate] = useState(getTodayFormatted());
  const [signatoryName, setSignatoryName] = useState("NIKHIL P");
  const [signatoryRole, setSignatoryRole] = useState("Technical Head");
  const [signatoryMarginTop, setSignatoryMarginTop] = useState(175);
  const [includeBackground, setIncludeBackground] = useState(true);

  // Batch Fallbacks (applied if empty in Excel)
  const [defaultCollege, setDefaultCollege] = useState("");
  const [defaultDepartment, setDefaultDepartment] = useState("");
  const [defaultCourse, setDefaultCourse] = useState("");
  const [defaultPeriod, setDefaultPeriod] = useState("");
  const [defaultDuration, setDefaultDuration] = useState("60 Hours");
  const [defaultProgramTitle, setDefaultProgramTitle] = useState("INTERNSHIP TRAINING");

  // Filter / Search inside uploaded list
  const [filterSearch, setFilterSearch] = useState("");

  // Progress & Generation states
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0, name: "" });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Single Student Preview Modal State
  const [previewStudent, setPreviewStudent] = useState(null);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [isSavingSingle, setIsSavingSingle] = useState(false);

  // Currently rendering student for offscreen bulk DOM capture
  const [activeRenderStudent, setActiveRenderStudent] = useState(null);

  // Handle template preset change
  const handleTemplatePresetChange = (presetKey) => {
    setCertTemplate(presetKey);
    if (presetKey === "project") {
      setDefaultProgramTitle("INTERNSHIP AND ACADEMIC PROJECT");
      setSignatoryRole("Project Manager");
      setSignatoryName("NIKHIL P");
    } else if (presetKey === "fyugp") {
      setDefaultProgramTitle("FYUGP Internship Training");
      setSignatoryRole("Technical Head");
      setSignatoryName("Nikhil P");
    } else if (presetKey === "diploma_ktu") {
      setDefaultProgramTitle("INTERNSHIP TRAINING");
      setSignatoryRole("Technical Head");
      setSignatoryName("NIKHIL P");
    } else if (presetKey === "normal") {
      setDefaultProgramTitle("INTERNSHIP");
      setSignatoryRole("Technical Head");
      setSignatoryName("NIKHIL P");
    }
  };

  // 1. Download Sample Excel Template
  const downloadSampleTemplate = () => {
    const sampleData = [
      {
        "Student Name": "Arun Kumar M",
        "Gender": "Male",
        "Registration Number": "TVE21CS012",
        "College": "College of Engineering Trivandrum",
        "Department": "Computer Science & Engineering",
        "Course / Technology": "Full Stack Web Development",
        "Period": "1st June 2026 to 30th June 2026",
        "Duration": "60 Hours",
        "Project Title": "Smart Automated Certificate Portal"
      },
      {
        "Student Name": "Ananya S",
        "Gender": "Female",
        "Registration Number": "TVE21CS018",
        "College": "College of Engineering Trivandrum",
        "Department": "Computer Science & Engineering",
        "Course / Technology": "Full Stack Web Development",
        "Period": "1st June 2026 to 30th June 2026",
        "Duration": "60 Hours",
        "Project Title": "AI-Powered Patient Record Portal"
      },
      {
        "Student Name": "Rahul R",
        "Gender": "Male",
        "Registration Number": "KTE21EC045",
        "College": "Government Engineering College Barton Hill",
        "Department": "Electronics & Communication",
        "Course / Technology": "Embedded Systems & IoT",
        "Period": "1st July 2026 to 31st July 2026",
        "Duration": "60 Hours",
        "Project Title": "Smart Energy Metering System"
      },
      {
        "Student Name": "Sneha Thomas",
        "Gender": "Female",
        "Registration Number": "MAC21IT023",
        "College": "Mar Athanasius College of Engineering",
        "Department": "Information Technology",
        "Course / Technology": "Cloud Computing & DevOps",
        "Period": "1st July 2026 to 31st July 2026",
        "Duration": "60 Hours",
        "Project Title": "Multi-Tenant Enterprise Workflow"
      }
    ];

    const worksheet = XLSX.utils.json_to_sheet(sampleData);

    // Auto width for columns
    worksheet["!cols"] = [
      { wch: 22 }, // Student Name
      { wch: 10 }, // Gender
      { wch: 22 }, // Reg No
      { wch: 35 }, // College
      { wch: 30 }, // Department
      { wch: 28 }, // Course
      { wch: 32 }, // Period
      { wch: 14 }, // Duration
      { wch: 36 }  // Project Title
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Certificates");
    XLSX.writeFile(workbook, "Sample_Certificate_Bulk_Upload.xlsx");
  };

  // Helper to normalize keys from user Excel
  const findValue = (row, possibleKeys) => {
    for (const key of possibleKeys) {
      if (row[key] !== undefined && row[key] !== null && String(row[key]).trim() !== "") {
        return String(row[key]).trim();
      }
    }
    // Also try case-insensitive match
    const rowKeys = Object.keys(row);
    for (const pKey of possibleKeys) {
      const match = rowKeys.find((k) => k.trim().toLowerCase() === pKey.toLowerCase());
      if (match && row[match] !== undefined && row[match] !== null && String(row[match]).trim() !== "") {
        return String(row[match]).trim();
      }
    }
    return "";
  };

  // 2. Parse Uploaded Excel File
  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError("");
    setSuccess("");
    setFileName(file.name);

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const data = new Uint8Array(evt.target.result);
        const workbook = XLSX.read(data, { type: "array" });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const rawRows = XLSX.utils.sheet_to_json(worksheet, { defval: "" });

        if (!rawRows || rawRows.length === 0) {
          setError("The uploaded Excel file contains no data rows.");
          return;
        }

        const parsed = rawRows
          .map((row, idx) => {
            const name = findValue(row, ["Student Name", "Name", "StudentName", "student_name", "Full Name"]);
            const formId = findValue(row, ["Form ID", "FormId", "form_id", "Form No", "KTU ID", "KTU Form ID", "Application ID"]);
            const rawGender = findValue(row, ["Gender", "gender", "Sex", "sex"]);
            const regNo = findValue(row, ["Registration Number", "Reg Number", "Reg No", "RegNo", "registration_number", "Exam Reg No", "KTU Reg No"]);
            const college = findValue(row, ["College", "College Name", "college", "Institution"]);
            const dept = findValue(row, ["Department", "Dept", "Branch", "department"]);
            const course = findValue(row, ["Course / Technology", "Course", "Technology", "Technology / Course", "Domain", "tech"]);
            const period = findValue(row, ["Period", "Period / Dates", "Dates", "Duration Period", "period"]);
            const duration = findValue(row, ["Duration", "duration", "Hours"]);
            const project = findValue(row, ["Project Title", "Project", "project_title", "title", "Project Name"]);

            // Normalize gender to 'male' or 'female'
            let gender = "male";
            if (rawGender) {
              const gLower = rawGender.trim().toLowerCase();
              if (gLower.startsWith("f") || gLower.includes("female") || gLower.includes("girl") || gLower.includes("she")) {
                gender = "female";
              }
            }

            // Auto-generate a sequential Cert ID preview
            const certId = `CERT-${theme.toUpperCase()}-${new Date().getFullYear()}-${String(idx + 1).padStart(3, "0")}`;

            return {
              id: `row-${idx + 1}`,
              index: idx + 1,
              name,
              formId,
              gender,
              regNumber: regNo,
              college,
              department: dept,
              course,
              period,
              duration,
              projectTitle: project,
              certId
            };
          })
          .filter((st) => st.name || st.regNumber || st.college); // skip completely empty rows

        if (parsed.length === 0) {
          setError("Could not find student data in the uploaded sheet. Please use the Sample Template.");
          return;
        }

        setStudents(parsed);
        setSuccess(`Successfully loaded ${parsed.length} students from "${file.name}"!`);
      } catch (err) {
        console.error("Excel parse error:", err);
        setError("Failed to parse Excel file. Please ensure it is a valid .xlsx or .xls file.");
      }
    };
    reader.readAsArrayBuffer(file);
  };

  // Update a single student's field in the table
  const handleStudentFieldChange = (index, field, value) => {
    setStudents((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  // Toggle gender for a student
  const toggleStudentGender = (index) => {
    setStudents((prev) => {
      const updated = [...prev];
      const current = updated[index].gender;
      updated[index] = { ...updated[index], gender: current === "male" ? "female" : "male" };
      return updated;
    });
  };

  // Delete a student from the list
  const deleteStudent = (index) => {
    setStudents((prev) => prev.filter((_, i) => i !== index));
  };

  // Clear all loaded students
  const clearAllStudents = () => {
    setStudents([]);
    setFileName("");
    if (fileInputRef.current) fileInputRef.current.value = "";
    setError("");
    setSuccess("");
  };

  // Filtered students for table view
  const filteredStudents = useMemo(() => {
    if (!filterSearch.trim()) return students;
    const q = filterSearch.trim().toLowerCase();
    return students.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.regNumber.toLowerCase().includes(q) ||
        s.college.toLowerCase().includes(q) ||
        s.department.toLowerCase().includes(q) ||
        s.course.toLowerCase().includes(q)
    );
  }, [students, filterSearch]);

  // Open preview modal for a specific student
  const openStudentPreview = (student) => {
    setPreviewStudent(student);
    setShowPreviewModal(true);
  };

  // 3. Download Single Certificate from Preview Modal
  const handleDownloadSingleFromModal = async (withBg) => {
    const element = document.getElementById("single-preview-card");
    if (!element || !previewStudent) return;
    setIsSavingSingle(true);

    let currentCertId = previewStudent.certId;
    try {
      // 1. Record single certificate in database first
      try {
        const payload = {
          certificateId: previewStudent.certId && !previewStudent.certId.startsWith("TEMP-") ? previewStudent.certId : undefined,
          studentId: previewStudent.dbId || previewStudent.studentId,
          formId: (previewStudent.formId || "").trim(),
          certTemplate: certTemplate,
          studentName: (previewStudent.name || "").trim(),
          regNumber: (previewStudent.regNumber || "").trim(),
          college: (previewStudent.college || defaultCollege || "").trim(),
          department: (previewStudent.department || defaultDepartment || "").trim(),
          course: (previewStudent.course || defaultCourse || "").trim(),
          period: (previewStudent.period || defaultPeriod || "").trim(),
          duration: (previewStudent.duration || defaultDuration || "60 Hours").trim(),
          projectTitle: (previewStudent.projectTitle || "").trim(),
          gender: previewStudent.gender || "male",
          category: certTemplate === "project" ? "project" : "internship",
          theme: theme,
          institution: theme === "nexus" ? "nexus" : "trycode",
          issueDate: customIssueDate ? new Date(customIssueDate.split("/").reverse().join("-")) : new Date()
        };

        const res = await api.post("/certificates/bulk-record", {
          certificates: [payload],
          theme,
          institution: theme === "nexus" ? "nexus" : "trycode"
        });

        const saved = res.data?.data?.[0];
        if (saved) {
          currentCertId = saved.certificateId;
          setPreviewStudent((prev) => ({
            ...prev,
            certId: saved.certificateId,
            formId: saved.formId,
            dbId: saved._id
          }));
          setStudents((prev) =>
            prev.map((s) =>
              (s.id === previewStudent.id || s.index === previewStudent.index)
                ? { ...s, certId: saved.certificateId, formId: saved.formId, dbId: saved._id }
                : s
            )
          );
          // Wait briefly for React to re-render preview DOM with the confirmed ID
          await new Promise((r) => setTimeout(r, 80));
        }
      } catch (dbErr) {
        console.warn("Could not save single certificate to DB:", dbErr);
      }

      const bgImage = element.querySelector(".bg-image");
      if (bgImage) {
        bgImage.style.display = withBg ? "block" : "none";
        if (!bgImage.complete) {
          await new Promise((resolve) => (bgImage.onload = resolve));
        }
      }

      await new Promise((resolve) => setTimeout(resolve, 150));

      const pdfWidth = theme === "trycode" ? 750 : 635;
      const pdfHeight = theme === "trycode" ? 950 : 898;

      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        backgroundColor: null,
        scrollX: 0,
        scrollY: 0,
        windowWidth: element.offsetWidth,
        windowHeight: element.offsetHeight,
      });

      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF("portrait", "px", [pdfWidth, pdfHeight]);
      pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, pdfHeight);

      const namePart = (previewStudent.name || "Student").trim().slice(0, 20).replace(/[^a-zA-Z0-9]/g, "_");
      const idPart = (currentCertId || "CERT").replace(/[^a-zA-Z0-9]/g, "_");
      pdf.save(`${namePart}_${idPart}.pdf`);
      setSuccess(`Certificate ${currentCertId} saved to database and downloaded successfully!`);
    } catch (err) {
      console.error("Single PDF download error:", err);
      setError("Failed to download PDF for this student.");
    } finally {
      setIsSavingSingle(false);
    }
  };

  // 4. Bulk Generate Combined Multi-Page PDF
  const handleGenerateBulkCombinedPDF = async () => {
    if (students.length === 0) {
      setError("Please upload an Excel file with students first.");
      return;
    }

    const invalidStudents = students.filter((s) => !s.name.trim());
    if (invalidStudents.length > 0) {
      setError(`There are ${invalidStudents.length} students with empty names. Please enter their names or delete those rows before generating.`);
      return;
    }

    setIsGenerating(true);
    setError("");
    setSuccess("");
    setProgress({ current: 0, total: students.length, name: "Recording certificates in database..." });

    try {
      // 1. Bulk Record in MongoDB to generate unique sequential Certificate IDs and save to history
      let workingStudents = [...students];
      try {
        const payload = students.map((s) => ({
          certificateId: s.certId && !s.certId.startsWith("TEMP-") ? s.certId : undefined,
          studentId: s.dbId || s.studentId,
          formId: (s.formId || "").trim(),
          certTemplate: certTemplate,
          studentName: (s.name || "").trim(),
          regNumber: (s.regNumber || "").trim(),
          college: (s.college || defaultCollege || "").trim(),
          department: (s.department || defaultDepartment || "").trim(),
          course: (s.course || defaultCourse || "").trim(),
          period: (s.period || defaultPeriod || "").trim(),
          duration: (s.duration || defaultDuration || "60 Hours").trim(),
          projectTitle: (s.projectTitle || "").trim(),
          gender: s.gender || "male",
          category: certTemplate === "project" ? "project" : "internship",
          theme: theme,
          institution: theme === "nexus" ? "nexus" : "trycode",
          issueDate: customIssueDate ? new Date(customIssueDate.split("/").reverse().join("-")) : new Date()
        }));

        const res = await api.post("/certificates/bulk-record", {
          certificates: payload,
          theme,
          institution: theme === "nexus" ? "nexus" : "trycode"
        });

        const savedList = res.data?.data || [];
        if (savedList.length > 0) {
          workingStudents = students.map((st, i) => {
            const saved = savedList[i];
            return {
              ...st,
              certId: saved ? saved.certificateId : st.certId,
              formId: saved ? saved.formId : st.formId,
              dbId: saved ? saved._id : undefined
            };
          });
          setStudents(workingStudents);
        }
      } catch (dbErr) {
        console.warn("Could not record bulk certificates to DB:", dbErr);
      }

      let pdfDoc = null;

      for (let i = 0; i < workingStudents.length; i++) {
        const student = workingStudents[i];
        setProgress({
          current: i + 1,
          total: workingStudents.length,
          name: `${student.name || `Student #${i + 1}`} (${student.certId || 'Unique ID'})`,
        });
        setActiveRenderStudent(student);

        // Allow React state & QRCodeCanvas time to cleanly render the DOM
        await new Promise((resolve) => setTimeout(resolve, 140));

        const element = document.getElementById("bulk-certificate-render-target");
        if (!element) {
          console.warn(`Render element not found for student ${i + 1}`);
          continue;
        }

        const bgImage = element.querySelector(".bg-image");
        if (bgImage) {
          bgImage.style.display = includeBackground ? "block" : "none";
          if (!bgImage.complete) {
            await new Promise((resolve) => (bgImage.onload = resolve));
          }
        }

        const pdfWidth = theme === "trycode" ? 750 : 635;
        const pdfHeight = theme === "trycode" ? 950 : 898;

        const canvas = await html2canvas(element, {
          scale: 2,
          useCORS: true,
          allowTaint: true,
          backgroundColor: null,
          scrollX: 0,
          scrollY: 0,
          windowWidth: element.offsetWidth,
          windowHeight: element.offsetHeight,
        });

        const imgData = canvas.toDataURL("image/png");

        if (i === 0) {
          pdfDoc = new jsPDF("portrait", "px", [pdfWidth, pdfHeight]);
          pdfDoc.addImage(imgData, "PNG", 0, 0, pdfWidth, pdfHeight);
        } else {
          pdfDoc.addPage([pdfWidth, pdfHeight], "portrait");
          pdfDoc.addImage(imgData, "PNG", 0, 0, pdfWidth, pdfHeight);
        }

        if (bgImage) bgImage.style.display = "block";
      }

      if (pdfDoc) {
        const timestamp = new Date().toISOString().slice(0, 10);
        const fileNameToSave = `Bulk_Certificates_${theme.toUpperCase()}_${workingStudents.length}_Students_${timestamp}.pdf`;
        pdfDoc.save(fileNameToSave);
        setSuccess(`🎉 Successfully recorded in database and generated ${workingStudents.length} certificates with unique QR codes in one combined PDF document!`);
      }
    } catch (err) {
      console.error("Bulk generation error:", err);
      setError(`Bulk PDF generation failed: ${err.message || "Unknown error"}`);
    } finally {
      setIsGenerating(false);
      setActiveRenderStudent(null);
    }
  };

  // Reusable Certificate Card Content Renderer
  const renderCertificateContent = (student, isOffscreen = false) => {
    if (!student) return null;

    const studentName = student.name || "STUDENT NAME";
    const regNumber = student.regNumber || "";
    const college = student.college || defaultCollege || "";
    const department = student.department || defaultDepartment || "";
    const course = student.course || defaultCourse || "";
    const periodText = student.period || defaultPeriod || "the period";
    const duration = student.duration || defaultDuration || "60 Hours";
    const projectTitle = student.projectTitle || "";
    const gender = student.gender || "male";

    // Dynamic pronouns based on gender
    const pronoun = gender === "female" ? "she" : "he";
    const possessive = gender === "female" ? "her" : "his";
    const objective = gender === "female" ? "her" : "him";

    const certId = student.certId || `CERT-${theme.toUpperCase()}-${new Date().getFullYear()}`;
    const verifyUrl = `${window.location.origin}/verify-certificate/${encodeURIComponent(certId)}`;
    const qrValue = `Certificate ID: ${certId}\nName: ${studentName}\nReg No: ${regNumber || "N/A"}\nYear: ${new Date().getFullYear()}\nVerify: ${verifyUrl}`;

    return (
      <div
        id={isOffscreen ? "bulk-certificate-render-target" : "single-preview-card"}
        style={{
          width: theme === "trycode" ? "750px" : "635px",
          height: theme === "trycode" ? "950px" : "898px",
          padding: "40px",
          margin: "auto",
          position: "relative",
          overflow: "hidden",
          border: "1px solid #ccc",
          color: "#000000",
          backgroundColor: "#ffffff",
          boxShadow: "0 10px 25px rgba(0,0,0,0.3)",
          fontFamily: "'Times New Roman', Times, serif",
        }}
      >
        {/* Background Image */}
        <img
          src={theme === "nexus" ? "/images/nexus.jpeg" : "/images/trycode.jpg"}
          alt="Certificate Background"
          className="bg-image"
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            objectFit: "cover",
            zIndex: 0,
          }}
        />

        <div
          style={{
            position: "relative",
            zIndex: 1,
            width: "530px",
            margin: "auto",
            marginTop: "100px",
            marginLeft: theme === "trycode" ? "100px" : "10px",
          }}
        >
          {/* Top Right Date */}
          <div
            style={{
              fontSize: "16px",
              marginBottom: "50px",
              marginTop: "135px",
              textAlign: "end",
              color: "#000000",
              fontWeight: "normal",
            }}
          >
            Date : {customIssueDate || getTodayFormatted()}
          </div>

          {/* Centered Heading */}
          <div style={{ textAlign: "center", marginBottom: "65px" }}>
            <div
              className="cert-heading"
              style={{
                fontSize: "18px",
                fontWeight: "bold",
                color: "#000000",
                borderBottom: "2px solid #000000",
                display: "inline-block",
                paddingBottom: "4px",
                letterSpacing: "1.5px",
                textTransform: "uppercase",
              }}
            >
              TO WHOM IT MAY CONCERN
            </div>
          </div>

          {/* DIPLOMA & KTU INTERNSHIP TEMPLATE */}
          {certTemplate === "diploma_ktu" && (
            <>
              <p
                style={{
                  fontSize: "15.5px",
                  textAlign: "justify",
                  marginTop: "20px",
                  lineHeight: "1.65",
                  color: "#000000",
                }}
              >
                This is to certify that{" "}
                <strong>
                  {studentName}
                  {regNumber ? ` (${regNumber.trim().toUpperCase()})` : ""}
                </strong>{" "}
                student in{" "}
                {department ? <strong>{department.toUpperCase()}</strong> : null}{" "}
                {college ? <>from <strong>{college.toUpperCase()}</strong></> : null}{" "}
                has successfully completed {possessive}{" "}
                <strong>{(defaultProgramTitle || "INTERNSHIP TRAINING").toUpperCase()}</strong> in{" "}
                <strong>{(course || "").toUpperCase()}</strong> under the
                guidance of our senior developers during the period{" "}
                <strong>{periodText}</strong>.
              </p>

              <p
                style={{
                  fontSize: "15.5px",
                  marginTop: "16px",
                  textAlign: "justify",
                  lineHeight: "1.65",
                  color: "#000000",
                }}
              >
                During this period, {pronoun} was found hardworking, punctual and efficient. We
                wish {objective} a successful future.
              </p>
            </>
          )}

          {/* ACADEMIC PROJECT / PROJECT TEMPLATE */}
          {certTemplate === "project" && (
            <>
              <p
                style={{
                  fontSize: "15.5px",
                  textAlign: "justify",
                  marginTop: "20px",
                  lineHeight: "1.65",
                  color: "#000000",
                }}
              >
                This is to certify{" "}
                <strong>
                  {studentName}
                  {regNumber ? ` (${regNumber.trim().toUpperCase()})` : ""}
                </strong>{" "}
                student of{" "}
                {college ? <strong>{college.toUpperCase()}</strong> : null}{" "}
                has successfully completed {possessive}{" "}
                <strong>{(defaultProgramTitle || "INTERNSHIP AND ACADEMIC PROJECT").toUpperCase()}</strong>
                {projectTitle ? <> entitled <strong>“{projectTitle.toUpperCase()}”</strong></> : null} in{" "}
                <strong>{(course || "").toUpperCase()}</strong> under the
                guidance of our senior developers during the period{" "}
                <strong>{periodText}</strong>.
              </p>

              <p
                style={{
                  fontSize: "15.5px",
                  marginTop: "16px",
                  textAlign: "justify",
                  lineHeight: "1.65",
                  color: "#000000",
                }}
              >
                During this period {pronoun} was found hardworking, punctual and efficient. We
                wish {objective} a successful future.
              </p>
            </>
          )}

          {/* FYUGP INTERNSHIP TEMPLATE */}
          {certTemplate === "fyugp" && (
            <>
              <p
                style={{
                  fontSize: "15.5px",
                  textAlign: "justify",
                  marginTop: "20px",
                  lineHeight: "1.65",
                  color: "#000000",
                }}
              >
                This is to certify that{" "}
                <strong>
                  {studentName}
                  {regNumber ? ` (${regNumber.trim().toUpperCase()})` : ""}
                </strong>{" "}
                {college ? <>from <strong>{college.toUpperCase()}</strong></> : null}{" "}
                has successfully completed the{" "}
                <strong>{defaultProgramTitle || "FYUGP Internship Training"}</strong> in{" "}
                <strong>{(course || "").toUpperCase()}</strong> at our organization for a duration{" "}
                <strong>{duration || "60 Hours"}</strong>.
              </p>

              <p
                style={{
                  fontSize: "15.5px",
                  marginTop: "16px",
                  textAlign: "justify",
                  lineHeight: "1.65",
                  color: "#000000",
                }}
              >
                The internship was carried out from <strong>{periodText}</strong>. During this period, the student demonstrated sincere effort,
                good technical understanding, and active participation in all assigned tasks.
              </p>

              <p
                style={{
                  fontSize: "15.5px",
                  marginTop: "16px",
                  textAlign: "justify",
                  lineHeight: "1.65",
                  color: "#000000",
                }}
              >
                We wish {objective} all the best for {possessive} future endeavors.
              </p>
            </>
          )}

          {/* NORMAL INTERNSHIP TEMPLATE */}
          {certTemplate === "normal" && (
            <>
              <p
                style={{
                  fontSize: "15.5px",
                  textAlign: "justify",
                  marginTop: "20px",
                  lineHeight: "1.65",
                  color: "#000000",
                }}
              >
                This is to certify that{" "}
                <strong>
                  {studentName}
                  {regNumber ? ` (${regNumber.trim().toUpperCase()})` : ""}
                </strong>{" "}
                has successfully completed an{" "}
                <strong>{(defaultProgramTitle || "INTERNSHIP").toUpperCase()}</strong> in{" "}
                <strong>{(course || "").toUpperCase()}</strong> under the
                guidance of our senior developers during the period{" "}
                <strong>{periodText || duration || "the program duration"}</strong>.
              </p>

              <p
                style={{
                  fontSize: "15.5px",
                  marginTop: "16px",
                  textAlign: "justify",
                  lineHeight: "1.65",
                  color: "#000000",
                }}
              >
                During this period, {pronoun} was found hardworking, punctual and efficient. We
                wish {objective} a successful future.
              </p>
            </>
          )}

          {/* Signatory Details */}
          <div
            style={{
              textAlign: "left",
              marginTop: `${signatoryMarginTop ?? (theme === "nexus" ? 90 : 175)}px`,
              color: "#000000",
            }}
          >
            <div style={{ fontWeight: "bold", fontSize: "16px", marginBottom: "2px" }}>
              {signatoryName || "NIKHIL P"}
            </div>
            <div style={{ fontSize: "15px", fontWeight: "normal" }}>
              {signatoryRole || "Technical Head"}
            </div>
          </div>
        </div>

        {/* QR Code */}
        <div
          style={{
            position: "absolute",
            bottom: theme === "trycode" ? "90px" : "80px",
            right: "40px",
            zIndex: 2,
            textAlign: "center",
          }}
        >
          <div
            style={{
              backgroundColor: "white",
              padding: "5px",
              display: "inline-block",
              border: "1px solid #000",
            }}
          >
            <QRCodeSVG
              key={certId}
              value={qrValue}
              size={70}
              level="H"
              includeMargin={false}
            />
          </div>
        </div>
      </div>
    );
  };

  return (
    <div>
      {/* Alert / Notice regarding Gender & English Grammar */}
      <Alert variant="info" className="bg-dark text-info border-info d-flex align-items-start gap-3 mb-4">
        <i className="bi bi-info-circle-fill fs-4 mt-1"></i>
        <div>
          <strong className="d-block mb-1">
            Student Gender is Required for Proper Certificate Grammar:
          </strong>
          <span>
            Certificate text uses gendered pronouns: <strong>Male</strong> gets <em>"his / he / him"</em> and <strong>Female</strong> gets <em>"her / she / her"</em> (e.g. <em>"completed his/her internship"</em>). Make sure your Excel has a <strong>Gender</strong> column (values: <code>Male</code> or <code>Female</code>).
          </span>
        </div>
      </Alert>

      {/* Notifications */}
      {error && <Alert variant="danger" onClose={() => setError("")} dismissible>{error}</Alert>}
      {success && <Alert variant="success" onClose={() => setSuccess("")} dismissible>{success}</Alert>}

      {/* Step 1 & 2 Cards */}
      <Row className="g-3 mb-4">
        {/* Step 1: Upload Card */}
        <Col lg={5}>
          <Card className="bg-dark text-white border-secondary h-100 shadow-sm">
            <Card.Header className="bg-secondary bg-opacity-25 border-secondary py-2 d-flex justify-content-between align-items-center">
              <span className="fw-bold text-warning d-flex align-items-center gap-2">
                <i className="bi bi-file-earmark-spreadsheet-fill"></i>
                1. Upload Excel Sheet
              </span>
              <Button
                variant="outline-info"
                size="sm"
                onClick={downloadSampleTemplate}
                className="py-1 px-2"
                style={{ fontSize: "0.75rem" }}
              >
                <i className="bi bi-download me-1"></i> Sample Template (.xlsx)
              </Button>
            </Card.Header>
            <Card.Body className="p-3">
              <Form.Group className="mb-3">
                <Form.Label className="small text-light opacity-75">
                  Select Excel file (.xlsx, .xls, .csv) with student records:
                </Form.Label>
                <Form.Control
                  type="file"
                  accept=".xlsx, .xls, .csv"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  className="bg-dark text-white border-secondary"
                  disabled={isGenerating}
                />
              </Form.Group>

              {students.length > 0 && (
                <div className="d-flex align-items-center justify-content-between p-2 rounded bg-secondary bg-opacity-25 border border-secondary mb-2">
                  <span className="small text-white">
                    <i className="bi bi-check-circle-fill text-success me-2"></i>
                    <strong>{students.length}</strong> students parsed from {fileName || "file"}
                  </span>
                  <Button
                    variant="outline-danger"
                    size="sm"
                    onClick={clearAllStudents}
                    disabled={isGenerating}
                    className="py-0 px-2"
                    style={{ fontSize: "0.75rem" }}
                  >
                    Clear
                  </Button>
                </div>
              )}

              <div className="small text-light opacity-50 mt-2">
                <i className="bi bi-lightbulb me-1"></i>
                Supported columns: <em>Student Name, Gender (M/F), Reg No, College, Department, Course, Period, Duration, Project Title</em>.
              </div>
            </Card.Body>
          </Card>
        </Col>

        {/* Step 2: Batch Settings Card */}
        <Col lg={7}>
          <Card className="bg-dark text-white border-secondary h-100 shadow-sm">
            <Card.Header className="bg-secondary bg-opacity-25 border-secondary py-2">
              <span className="fw-bold text-info d-flex align-items-center gap-2">
                <i className="bi bi-sliders"></i>
                2. Batch Design & Fallback Settings
              </span>
            </Card.Header>
            <Card.Body className="p-3">
              <Row className="g-2">
                {/* Theme Switcher */}
                <Col sm={6}>
                  <Form.Group>
                    <Form.Label className="small text-light">Certificate Theme</Form.Label>
                    <Form.Select
                      value={theme}
                      onChange={(e) => {
                        const newTheme = e.target.value;
                        setTheme(newTheme);
                        setSignatoryMarginTop(newTheme === "nexus" ? 65 : 140);
                      }}
                      className="form-select-sm bg-dark text-white border-secondary"
                      disabled={isGenerating}
                    >
                      <option value="trycode">TryCode Theme (Margin: 140px)</option>
                      <option value="nexus">Nexus Theme (Margin: 65px)</option>
                    </Form.Select>
                  </Form.Group>
                </Col>

                {/* Template Preset */}
                <Col sm={6}>
                  <Form.Group>
                    <Form.Label className="small text-light">Format Template</Form.Label>
                    <Form.Select
                      value={certTemplate}
                      onChange={(e) => handleTemplatePresetChange(e.target.value)}
                      className="form-select-sm bg-dark text-white border-secondary"
                      disabled={isGenerating}
                    >
                      <option value="diploma_ktu">Diploma & KTU Internship</option>
                      <option value="project">Academic Project</option>
                      <option value="fyugp">FYUGP Internship Training</option>
                      <option value="normal">Normal Internship</option>
                    </Form.Select>
                  </Form.Group>
                </Col>

                {/* Issue Date */}
                <Col sm={3}>
                  <Form.Group>
                    <Form.Label className="small text-light">Date on Certificate</Form.Label>
                    <Form.Control
                      type="text"
                      placeholder="DD/MM/YYYY"
                      value={customIssueDate}
                      onChange={(e) => setCustomIssueDate(e.target.value)}
                      className="form-control-sm bg-dark text-white border-secondary"
                      disabled={isGenerating}
                    />
                  </Form.Group>
                </Col>

                {/* Signatory Name */}
                <Col sm={3}>
                  <Form.Group>
                    <Form.Label className="small text-light">Signatory Name</Form.Label>
                    <Form.Control
                      type="text"
                      value={signatoryName}
                      onChange={(e) => setSignatoryName(e.target.value)}
                      className="form-control-sm bg-dark text-white border-secondary"
                      disabled={isGenerating}
                    />
                  </Form.Group>
                </Col>

                {/* Signatory Role */}
                <Col sm={3}>
                  <Form.Group>
                    <Form.Label className="small text-light">Signatory Role</Form.Label>
                    <Form.Control
                      type="text"
                      value={signatoryRole}
                      onChange={(e) => setSignatoryRole(e.target.value)}
                      className="form-control-sm bg-dark text-white border-secondary"
                      disabled={isGenerating}
                    />
                  </Form.Group>
                </Col>

                {/* Signatory Position (px) */}
                <Col sm={3}>
                  <Form.Group>
                    <Form.Label className="small text-light">Signatory Position (px)</Form.Label>
                    <Form.Control
                      type="number"
                      min="60"
                      max="260"
                      step="5"
                      value={signatoryMarginTop}
                      onChange={(e) => setSignatoryMarginTop(Number(e.target.value))}
                      className="form-control-sm bg-dark text-white border-secondary"
                      disabled={isGenerating}
                      title="Adjust vertical distance below paragraph"
                    />
                  </Form.Group>
                </Col>

                {/* Batch Fallbacks (applied if missing in Excel) */}
                <Col sm={6}>
                  <Form.Group>
                    <Form.Label className="small text-light">Default College (if blank in Excel)</Form.Label>
                    <Form.Control
                      type="text"
                      placeholder="e.g. College of Engineering Trivandrum"
                      value={defaultCollege}
                      onChange={(e) => setDefaultCollege(e.target.value)}
                      className="form-control-sm bg-dark text-white border-secondary"
                      disabled={isGenerating}
                    />
                  </Form.Group>
                </Col>

                <Col sm={6}>
                  <Form.Group>
                    <Form.Label className="small text-light">Default Course/Tech (if blank in Excel)</Form.Label>
                    <Form.Control
                      type="text"
                      placeholder="e.g. Full Stack Web Development"
                      value={defaultCourse}
                      onChange={(e) => setDefaultCourse(e.target.value)}
                      className="form-control-sm bg-dark text-white border-secondary"
                      disabled={isGenerating}
                    />
                  </Form.Group>
                </Col>

                <Col sm={6}>
                  <Form.Group>
                    <Form.Label className="small text-light">Default Period (if blank in Excel)</Form.Label>
                    <Form.Control
                      type="text"
                      placeholder="e.g. 1st July 2026 to 31st July 2026"
                      value={defaultPeriod}
                      onChange={(e) => setDefaultPeriod(e.target.value)}
                      className="form-control-sm bg-dark text-white border-secondary"
                      disabled={isGenerating}
                    />
                  </Form.Group>
                </Col>

                {/* Include Background design */}
                <Col sm={6} className="d-flex align-items-center pt-3">
                  <Form.Check
                    type="switch"
                    id="include-bg-switch"
                    label="Include Certificate Background Image"
                    checked={includeBackground}
                    onChange={(e) => setIncludeBackground(e.target.checked)}
                    className="text-white small"
                    disabled={isGenerating}
                  />
                </Col>
              </Row>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Generation Action Banner & Progress */}
      {students.length > 0 && (
        <Card className="bg-dark text-white border-primary mb-4 shadow">
          <Card.Body className="p-3">
            <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
              <div>
                <h5 className="mb-1 text-primary fw-bold d-flex align-items-center gap-2">
                  <i className="bi bi-file-earmark-pdf-fill"></i>
                  Ready to Generate {students.length} Certificates
                </h5>
                <p className="mb-0 small text-light opacity-75">
                  Click below to generate a single combined PDF document with 1 page per certificate (ready to print).
                </p>
              </div>

              <div className="d-flex flex-wrap gap-2">
                <Button
                  variant="success"
                  size="lg"
                  onClick={handleGenerateBulkCombinedPDF}
                  disabled={isGenerating}
                  className="fw-bold px-4 shadow"
                >
                  {isGenerating ? (
                    <>
                      <Spinner animation="border" size="sm" className="me-2" />
                      Generating ({progress.current}/{progress.total})...
                    </>
                  ) : (
                    <>
                      <i className="bi bi-download me-2"></i>
                      Download Combined PDF ({students.length} Pages)
                    </>
                  )}
                </Button>
              </div>
            </div>

            {/* Live Progress Bar during generation */}
            {isGenerating && (
              <div className="mt-3 pt-3 border-top border-secondary">
                <div className="d-flex justify-content-between small text-white mb-1">
                  <span>Processing: <strong>{progress.name}</strong></span>
                  <span>{progress.current} of {progress.total} ({Math.round((progress.current / progress.total) * 100)}%)</span>
                </div>
                <ProgressBar
                  animated
                  variant="success"
                  now={(progress.current / progress.total) * 100}
                  style={{ height: "10px" }}
                />
              </div>
            )}
          </Card.Body>
        </Card>
      )}

      {/* Uploaded Students Table */}
      {students.length > 0 && (
        <Card className="bg-dark text-white border-secondary mb-4 shadow-sm">
          <Card.Header className="bg-secondary bg-opacity-25 border-secondary d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-2 py-2">
            <div className="d-flex align-items-center gap-2">
              <span className="fw-bold text-white">Student Review List ({students.length})</span>
              <Badge bg="primary">{students.filter((s) => s.gender === "male").length} Male</Badge>
              <Badge bg="danger">{students.filter((s) => s.gender === "female").length} Female</Badge>
            </div>

            <InputGroup size="sm" style={{ maxWidth: "260px" }}>
              <InputGroup.Text className="bg-dark text-white border-secondary">
                <i className="bi bi-search"></i>
              </InputGroup.Text>
              <Form.Control
                type="text"
                placeholder="Search name, reg no..."
                value={filterSearch}
                onChange={(e) => setFilterSearch(e.target.value)}
                className="bg-dark text-white border-secondary"
              />
            </InputGroup>
          </Card.Header>

          <Card.Body className="p-0">
            <div className="table-responsive" style={{ maxHeight: "420px", overflowY: "auto" }}>
              <Table hover variant="dark" className="align-middle mb-0" style={{ fontSize: "0.82rem" }}>
                <thead className="table-secondary text-dark text-uppercase sticky-top" style={{ fontSize: "0.72rem" }}>
                  <tr>
                    <th style={{ width: "40px" }}>#</th>
                    <th>Student Name</th>
                    <th style={{ width: "110px" }}>Gender</th>
                    <th>Reg Number</th>
                    <th>College</th>
                    <th>Department</th>
                    <th>Course / Tech</th>
                    <th>Period</th>
                    <th className="text-center" style={{ width: "120px" }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStudents.map((st, i) => (
                    <tr key={st.id || i}>
                      <td className="text-muted">{i + 1}</td>
                      <td>
                        <input
                          type="text"
                          value={st.name}
                          onChange={(e) => handleStudentFieldChange(i, "name", e.target.value)}
                          className={`form-control form-control-sm bg-dark text-white border-secondary ${!st.name.trim() ? "is-invalid" : ""}`}
                          placeholder="Student Name"
                          style={{ fontSize: "0.82rem", minWidth: "140px" }}
                        />
                        {st.certId && (
                          <div className="badge bg-secondary bg-opacity-50 text-info font-monospace py-0 px-1 mt-1" style={{ fontSize: "0.68rem" }}>
                            {st.certId}
                          </div>
                        )}
                      </td>
                      <td>
                        <Button
                          variant={st.gender === "female" ? "outline-danger" : "outline-primary"}
                          size="sm"
                          onClick={() => toggleStudentGender(i)}
                          className="py-0 px-2 fw-bold text-nowrap"
                          style={{ fontSize: "0.74rem" }}
                          title="Click to toggle Gender"
                        >
                          {st.gender === "female" ? "♀ Female" : "♂ Male"}
                        </Button>
                      </td>
                      <td>
                        <input
                          type="text"
                          value={st.regNumber}
                          onChange={(e) => handleStudentFieldChange(i, "regNumber", e.target.value)}
                          className="form-control form-control-sm bg-dark text-white border-secondary"
                          placeholder="Reg No"
                          style={{ fontSize: "0.82rem", minWidth: "100px" }}
                        />
                      </td>
                      <td>
                        <span className="small text-light">
                          {st.college || defaultCollege || <span className="text-muted italic">Default</span>}
                        </span>
                      </td>
                      <td>
                        <span className="small text-light">
                          {st.department || defaultDepartment || <span className="text-muted italic">Default</span>}
                        </span>
                      </td>
                      <td>
                        <span className="small text-light">
                          {st.course || defaultCourse || <span className="text-muted italic">Default</span>}
                        </span>
                      </td>
                      <td>
                        <span className="small text-light">
                          {st.period || defaultPeriod || <span className="text-muted italic">Default</span>}
                        </span>
                      </td>
                      <td className="text-center">
                        <div className="d-flex justify-content-center gap-1">
                          <Button
                            variant="outline-info"
                            size="sm"
                            onClick={() => openStudentPreview(st)}
                            className="py-1 px-2"
                            title="Preview Certificate"
                            style={{ fontSize: "0.75rem" }}
                          >
                            <i className="bi bi-eye"></i>
                          </Button>
                          <Button
                            variant="outline-danger"
                            size="sm"
                            onClick={() => deleteStudent(i)}
                            className="py-1 px-2"
                            title="Remove"
                            style={{ fontSize: "0.75rem" }}
                          >
                            <i className="bi bi-trash"></i>
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
          </Card.Body>
        </Card>
      )}

      {/* OFF-SCREEN DOM CONTAINER FOR HIGH-RES BULK PDF CAPTURE */}
      <div
        style={{
          position: "fixed",
          left: "-9999px",
          top: 0,
          opacity: 0,
          pointerEvents: "none",
          zIndex: -1,
        }}
      >
        {activeRenderStudent && (
          <div key={activeRenderStudent.certId || activeRenderStudent.id}>
            {renderCertificateContent(activeRenderStudent, true)}
          </div>
        )}
      </div>

      {/* SINGLE STUDENT PREVIEW MODAL */}
      <Modal
        show={showPreviewModal}
        onHide={() => setShowPreviewModal(false)}
        size="xl"
        centered
      >
        <Modal.Header closeButton className="bg-dark text-white border-secondary py-2">
          <Modal.Title className="fs-6 d-flex align-items-center gap-2">
            <i className="bi bi-award-fill text-warning"></i>
            Certificate Preview: {previewStudent?.name} ({previewStudent?.gender === "female" ? "Female: she/her" : "Male: he/his"})
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className="bg-secondary bg-opacity-10 text-center py-4">
          {/* Live Signatory Position Adjuster */}
          <div className="d-inline-flex align-items-center justify-content-center gap-2 mb-3 px-3 py-2 bg-dark rounded shadow-sm border border-secondary text-white">
            <span className="small text-light">
              <i className="bi bi-pen-fill text-warning me-1"></i>
              <strong>Signatory Vertical Position:</strong>
            </span>
            <Button 
              variant="outline-light" 
              size="sm" 
              className="py-0 px-2"
              onClick={() => setSignatoryMarginTop(prev => Math.max(40, prev - 5))}
              title="Move Up"
            >
              <i className="bi bi-arrow-up"></i> Move Up (5px)
            </Button>
            <span className="badge bg-primary px-2 py-1 font-monospace">{signatoryMarginTop}px</span>
            <Button 
              variant="outline-light" 
              size="sm" 
              className="py-0 px-2"
              onClick={() => setSignatoryMarginTop(prev => Math.min(320, prev + 5))}
              title="Move Down"
            >
              <i className="bi bi-arrow-down"></i> Move Down (5px)
            </Button>
            <small className="text-secondary ms-2 d-none d-md-inline">
              (Adjust if signature overlaps NIKHIL P)
            </small>
          </div>

          {previewStudent && renderCertificateContent(previewStudent, false)}

          <div className="mt-4 d-flex justify-content-center gap-2">
            <Button
              variant="success"
              onClick={() => handleDownloadSingleFromModal(true)}
              disabled={isSavingSingle}
            >
              {isSavingSingle ? (
                <>
                  <Spinner animation="border" size="sm" className="me-1" />
                  Generating...
                </>
              ) : (
                <>
                  <i className="bi bi-download me-1"></i> Download Single (With Background)
                </>
              )}
            </Button>
            <Button
              variant="secondary"
              onClick={() => handleDownloadSingleFromModal(false)}
              disabled={isSavingSingle}
            >
              {isSavingSingle ? (
                <>
                  <Spinner animation="border" size="sm" className="me-1" />
                  Generating...
                </>
              ) : (
                <>
                  <i className="bi bi-file-earmark me-1"></i> Download Without Background
                </>
              )}
            </Button>
          </div>
        </Modal.Body>
      </Modal>
    </div>
  );
}
