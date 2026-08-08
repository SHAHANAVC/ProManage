
// // import React, { useState, useEffect } from 'react';
// // import axios from 'axios';
// // import { Container, Row, Col, Card, Button, Table, Form, InputGroup, Modal, Dropdown } from 'react-bootstrap';
// // import { useNavigate } from 'react-router-dom';
// // import ProjectForm from '../admin/ProjectForm';
// // import InternshipForm from '../admin/InternshipForm';
// // import api from '../../api';
// // // import ProjectForm from './ProjectForm';
// // // import InternshipForm from './InternshipForm';
// // // import api from '../../api';

// // const TLStudent = () => {
// //   const [students, setStudents] = useState([]);
// //   const [showForm, setShowForm] = useState(false);
// //   const [showTypeModal, setShowTypeModal] = useState(false);
// //   const [selectedType, setSelectedType] = useState('');
// //   const [searchTerm, setSearchTerm] = useState('');
// //   const [editingStudent, setEditingStudent] = useState(null);
// //   const [enrollmentFilter, setEnrollmentFilter] = useState('all');

// //   const [showStatusModal, setShowStatusModal] = useState(false);
// // const [selectedStudent, setSelectedStudent] = useState(null);
// // const [newStatus, setNewStatus] = useState('notstarted');

// //   const navigate = useNavigate();

// //   useEffect(() => {
// //     fetchStudents();
// //   }, []);

// //   const fetchStudents = async () => {
// //     try {
// //       const response = await api.get('/registrations')
// //       setStudents(response.data.data);
// //     } catch (error) {
// //       console.error('Error fetching students:', error);
// //     }
// //   };

// //   // Filter students based on search and enrollment type
// //   const filteredStudents = students.filter(student => {
// //     const matchesSearch = 
// //       student.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
// //       student.college?.toLowerCase().includes(searchTerm.toLowerCase()) ||
// //       student.institution?.toLowerCase().includes(searchTerm.toLowerCase()) ||
// //       student.projectName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
// //       student.technology?.toLowerCase().includes(searchTerm.toLowerCase()) ||
// //       student.modeOfCourse?.toLowerCase().includes(searchTerm.toLowerCase()) ||
// //       student.category?.toLowerCase().includes(searchTerm.toLowerCase()) ||
// //       student.formId?.toLowerCase().includes(searchTerm.toLowerCase());

// //     const matchesEnrollment = 
// //       enrollmentFilter === 'all' || 
// //       student.category === enrollmentFilter;

// //     return matchesSearch && matchesEnrollment;
// //   });

// //   const handleAddStudent = async (studentData) => {
// //     if (editingStudent) {
// //       setStudents(students.map(s => 
// //         s.id === editingStudent.id ? { ...studentData, id: editingStudent.id } : s
// //       ));
// //     } else {
// //       const newStudent = {
// //         ...studentData,
// //         id: Date.now().toString(),
// //         category: selectedType,
// //         name: selectedType === 'project' ? studentData.groupMembers?.[0]?.name : studentData.name
// //       };
// //       setStudents([...students, newStudent]);
// //     }
// //     setShowForm(false);
// //     setShowTypeModal(false);
// //     setEditingStudent(null);
// //     setSelectedType('');
// //     await fetchStudents();
// //   };

// //   const handleEdit = (student) => {
// //     setEditingStudent(student);
// //     setSelectedType(student.category);
// //     setShowForm(true);
// //   };

// //   const handleDelete = (id) => {
// //     setStudents(students.filter(s => s.id !== id));
// //   };

// //   const handleAddNewStudent = () => {
// //     setEditingStudent(null);
// //     setSelectedType('');
// //     setShowTypeModal(true);
// //   };

// //   const handleTypeSelect = (type) => {
// //     setSelectedType(type);
// //     setShowTypeModal(false);
// //     setShowForm(true);
// //   };

// //   const handleViewDetails = (student) => {
// //     navigate('/student-details', { state: { student } });
// //   };
// // const handleCurrentStatus = (student) => {
// //   setSelectedStudent(student);
// //   setNewStatus(student.projectStatus);
// //   setShowStatusModal(true);
// // }; 

// //   useEffect(() => {
// //     fetchData();
// //   }, []);

// // const fetchData = async ()=>{
// //   try{
// //     const staffRes = await api.get('/staff/all')
// //     console.log(staffRes, "staff of team lead");

// //   }
// //   catch(e){
// //     console.log(e);

// //   }
// // }



// // // const handleSaveStatus = async () => {
// // //   if (!selectedStudent) return;
// // //   console.log(newStatus,selectedStudent._id,selectedStudent);
// // //   const studentId = selectedStudent._id


// // //   try {
// // //     // Update backend
// // //     // await api.put(`/registrations/${selectedStudent._id}`, { status: newStatus });

// // //     // Update local state
// // //     // setStudents((prev) =>
// // //     //   prev.map((s) =>
// // //     //     s._id === selectedStudent._id ? { ...s, status: newStatus } : s
// // //     //   )
// // //     // );

// // //     setShowStatusModal(false);
// // //     setSelectedStudent(null);
// // //   } catch (error) {
// // //     console.error('Error updating status:', error);
// // //   }
// // // };


// //   // Mobile Card View - Enhanced for very small screens
// //   const handleSaveStatus = async () => {


// //   if (!selectedStudent) return;

// //   const studentId = selectedStudent._id;
// //   const newStatus = "dropped";
// //   console.log(newStatus);

// //   try {
// //     // ✅ Update status in backend
// //     const response = await api.put(`/registrations/${studentId}/projectstatus`, { status: newStatus });
// //     console.log(response,"updated statusssssssssssssssssssssssss");


// //     // ✅ Update local state immediately to reflect changes in UI
// //     // setStudents((prev) =>
// //     //   prev.map((s) =>
// //     //     s._id === studentId ? { ...s, status: newStatus } : s
// //     //   )
// //     // );

// //     // ✅ Close modal and clear selection
// //     alert("Status updated Successfully!!")
// //     setShowStatusModal(false);
// //     setSelectedStudent(null);
// //     fetchStudents();
// //   } catch (error) {
// //     alert("Status updation failed!!")
// //     console.error("Error updating status:", error);

// //   }
// // };



// //   const MobileStudentCard = ({ student }) => (
// //     <Card 
// //       className="bg-dark text-white mb-2 border-secondary"
// //       style={{ cursor: 'pointer' }}
// //       onClick={() => handleViewDetails(student)}
// //     >
// //       <Card.Body className="p-2 p-sm-3">
// //         {/* Header with basic info */}
// //         <div className="d-flex justify-content-between align-items-start mb-2">
// //           <div className="d-flex align-items-center flex-grow-1 me-2">
// //             <div 
// //               className="rounded-circle d-flex align-items-center justify-content-center me-2 flex-shrink-0"
// //               style={{ 
// //                 width: '36px', 
// //                 height: '36px', 
// //                 background: 'rgba(255,255,255,0.1)',
// //                 fontSize: '0.875rem'
// //               }}
// //             >
// //               <i className="bi bi-person-fill"></i>
// //             </div>
// //             <div className="min-w-0 flex-grow-1">
// //               <h6 className="mb-0 fw-bold text-truncate small">
// //                 {student.name || student.projectName}
// //               </h6>
// //               <small className="text-light opacity-75 text-truncate d-block" style={{fontSize: '0.7rem'}}>
// //                 {student.formId}
// //               </small>
// //             </div>
// //           </div>
// //           <span 
// //             className={`badge ${student.category === 'project' ? 'bg-warning text-dark' : 'bg-primary'} flex-shrink-0`}
// //             style={{fontSize: '0.65rem'}}
// //           >
// //             {student.category === 'project' ? 'Project' : 'Internship'}
// //           </span>
// //         </div>

// //         {/* Course/Project Info */}
// //         <div className="mb-2">
// //           <small className="text-light opacity-75 d-block" style={{fontSize: '0.7rem'}}>
// //             {student.category === 'project' ? 'Technology' : 'Technology'}:
// //           </small>
// //           <div className="fw-bold text-truncate" style={{fontSize: '0.8rem'}}>
// //             {student.category === 'project' ? student.technology : student.course}
// //           </div>
// //         </div>

// //         {/* Institute & College */}
// //         <div className="row g-1 mb-2">
// //           <Col xs={6}>
// //             <small className="text-light opacity-75 d-block" style={{fontSize: '0.7rem'}}>Institute</small>
// //             <div className="text-truncate" style={{fontSize: '0.75rem'}}>{student.institution}</div>
// //           </Col>
// //           <Col xs={6}>
// //             <small className="text-light opacity-75 d-block" style={{fontSize: '0.7rem'}}>College</small>
// //             <div className="text-truncate" style={{fontSize: '0.75rem'}}>{student.college}</div>
// //           </Col>
// //         </div>

// //         {/* Date & Mode */}
// //         <div className="row g-1 mb-2">
// //           {/* <Col xs={6}>
// //             <small className="text-light opacity-75 d-block" style={{fontSize: '0.7rem'}}>Date</small>
// //             <div style={{fontSize: '0.75rem'}}>{student.dateOfJoining}</div>
// //           </Col> */}
// //           <Col xs={6}>
// //             <small className="text-light opacity-75 d-block" style={{fontSize: '0.7rem'}}>Mode</small>
// //             <div style={{fontSize: '0.75rem'}}>{student.modeOfCourse}</div>
// //           </Col>
// //           <Col xs={6}>
// //             <small className="text-light opacity-75 d-block" style={{fontSize: '0.7rem'}}>Status</small>
// //             <div style={{fontSize: '0.75rem'}}>{student.projectStatus}</div>
// //           </Col>
// //         </div>

// //         {/* Actions */}
// //         <div className="d-flex gap-1" onClick={(e) => e.stopPropagation()}>
// //           <Button
// //             variant="outline-info"
// //             size="sm"
// //             onClick={() => handleViewDetails(student)}
// //             className="flex-fill d-flex align-items-center justify-content-center gap-1"
// //             style={{fontSize: '0.75rem', padding: '0.25rem 0.5rem'}}
// //           >
// //             <i className="bi bi-eye"></i>
// //             <span className="d-none d-xs-inline">View</span>
// //           </Button>
// //           <Button
// //             variant="outline-light"
// //             size="sm"
// //             onClick={() => handleEdit(student)}
// //             className="flex-fill d-flex align-items-center justify-content-center gap-1"
// //             style={{fontSize: '0.75rem', padding: '0.25rem 0.5rem'}}
// //           >
// //             <i className="bi bi-pencil"></i>
// //             <span className="d-none d-xs-inline">Edit</span>
// //           </Button>
// //           {/* <Button
// //             variant="outline-danger"
// //             size="sm"
// //             onClick={() => handleDelete(student.id)}
// //             className="flex-fill d-flex align-items-center justify-content-center gap-1"
// //             style={{fontSize: '0.75rem', padding: '0.25rem 0.5rem'}}
// //           >
// //             <i className="bi bi-trash"></i>
// //             <span className="d-none d-xs-inline">Delete</span>
// //           </Button> */}
// //           <Button
// //             variant="outline-danger"
// //             size="sm"
// //             onClick={() => handleCurrentStatus(student)}
// //             title="Edit"
// //             className="d-flex align-items-center justify-content-center"
// //             style={{width: '32px', height: '32px'}}
// //           >
// //             <i className="bi bi-trash"></i>
// //           </Button>
// //         </div>
// //       </Card.Body>
// //     </Card>
// //   );

// //   // Desktop Table Row with responsive improvements
// //   const DesktopTableRow = ({ student }) => (
// //     <tr 
// //       className="align-middle cursor-pointer"
// //       style={{ cursor: 'pointer' }}
// //       onClick={() => handleViewDetails(student)}
// //     >
// //       <td style={{borderColor: 'rgba(255,255,255,0.1)'}} className="d-none d-lg-table-cell">
// //         <code className="small">{student.groupNo || student.formId}</code>
// //       </td>
// //       <td style={{borderColor: 'rgba(255,255,255,0.1)'}}>
// //         <div className="d-flex align-items-center">
// //           <div 
// //             className="rounded-circle d-flex align-items-center justify-content-center me-2 me-md-3 flex-shrink-0"
// //             style={{ 
// //               width: '36px', 
// //               height: '36px', 
// //               background: 'rgba(255,255,255,0.1)',
// //               fontSize: '0.875rem'
// //             }}
// //           >
// //             <i className="bi bi-person-fill"></i>
// //           </div>
// //           <div className="min-w-0">
// //             <div className="fw-bold text-truncate small">{student.name || student.projectName}</div>
// //             <small className="text-light opacity-75 d-none d-md-block" style={{fontSize: '0.7rem'}}>
// //               {student.regNumber}
// //             </small>
// //           </div>
// //         </div>
// //       </td>
// //       <td style={{borderColor: 'rgba(255,255,255,0.1)'}} className="d-none d-xl-table-cell">
// //         <div className="text-truncate" style={{maxWidth: '150px'}}>{student.institution}</div>
// //       </td>
// //       <td style={{borderColor: 'rgba(255,255,255,0.1)'}} className="d-none d-lg-table-cell">
// //         <div className="text-truncate" style={{maxWidth: '120px'}}>{student.college}</div>
// //       </td>
// //       {/* <td style={{borderColor: 'rgba(255,255,255,0.1)'}} className="d-none d-md-table-cell">
// //         <span className="small">{student.dateOfJoining}</span>
// //       </td> */}
// //       <td style={{borderColor: 'rgba(255,255,255,0.1)'}} className="d-none d-xl-table-cell">
// //         <span className="small">{student.modeOfCourse}</span>
// //       </td>
// //       <td style={{borderColor: 'rgba(255,255,255,0.1)'}}>
// //         <div className="text-truncate small" style={{maxWidth: '120px'}}>
// //           {student.category === 'project' ? student.technology : student.course}
// //         </div>
// //       </td>
// //       <td style={{borderColor: 'rgba(255,255,255,0.1)'}} className="d-none d-sm-table-cell">
// //         <span 
// //           className={`badge ${student.category === 'project' ? 'bg-warning text-dark' : 'bg-primary'} small`}
// //         >
// //           {student.category}
// //         </span>
// //       </td>
// //       <td style={{borderColor: 'rgba(255,255,255,0.1)'}}>
// //   <span className="badge bg-secondary small">
// //     {student.projectStatus}
// //   </span>
// // </td>

// //       <td style={{borderColor: 'rgba(255,255,255,0.1)'}} onClick={(e) => e.stopPropagation()}>
// //         <div className="d-flex gap-1 flex-nowrap">
// //           <Button
// //             variant="outline-info"
// //             size="sm"
// //             onClick={() => handleViewDetails(student)}
// //             title="View Details"
// //             className="d-flex align-items-center justify-content-center"
// //             style={{width: '32px', height: '32px'}}
// //           >
// //             <i className="bi bi-eye"></i>
// //           </Button>
// //           <Button
// //             variant="outline-light"
// //             size="sm"
// //             onClick={() => handleEdit(student)}
// //             title="Edit"
// //             className="d-flex align-items-center justify-content-center"
// //             style={{width: '32px', height: '32px'}}
// //           >
// //             <i className="bi bi-pencil"></i>
// //           </Button>
// //           <Button
// //             variant="outline-danger"
// //             size="sm"
// //             onClick={() => handleCurrentStatus(student)}
// //             title="Edit"
// //             className="d-flex align-items-center justify-content-center"
// //             style={{width: '32px', height: '32px'}}
// //           >
// //             <i className="bi bi-trash"></i>
// //           </Button>
// //         </div>
// //       </td>
// //     </tr>
// //   );

// //   return (
// //     <Container fluid className="px-1 px-sm-2 px-md-3 py-2">
// //       {/* Header Section */}
// //       <Row className="mb-2 mb-md-3">
// //         <Col>
// //           <div className="d-flex flex-column flex-sm-row justify-content-between align-items-start align-items-sm-center gap-2">
// //             <div className="text-center text-sm-start">
// //               <h2 className="text-white mb-1 fs-5 fs-sm-4 fs-md-3">Student Management</h2>
// //               <p className="text-light mb-0 d-none d-md-block small">Manage student records and enrollment</p>
// //             </div>
// //             <div className='d-flex gap-1 w-100 w-sm-auto justify-content-sm-end'>
// //               <Button
// //                 variant="outline-light" 
// //                 className="bg-transparent border-white text-white d-flex align-items-center"
// //                 onClick={fetchStudents}
// //                 size="sm"
// //               >
// //                 <i className="bi bi-arrow-clockwise pe-1 pe-sm-2"></i>
// //                 <span className="d-none d-sm-inline">Refresh</span>
// //               </Button>
// //               <Button 
// //                 variant="primary" 
// //                 onClick={handleAddNewStudent}
// //                 className="d-none d-sm-flex align-items-center gap-1 gap-md-2"
// //                 size="sm"
// //               >
// //                 <i className="bi bi-plus-circle"></i>
// //                 <span className="d-none d-lg-inline">Add New Student</span>
// //                 <span className="d-lg-none">Add Student</span>
// //               </Button>
// //             </div>
// //           </div>
// //         </Col>
// //       </Row>

// //       {/* Stats Cards */}
// //       <Row className="mb-2 mb-md-3 g-1 g-sm-2 g-md-3">
// //         <Col xs={6} sm={3}>
// //           <Card className="bg-dark text-white h-100" style={{border: 'none'}}>
// //             <Card.Body className="p-2 p-sm-3">
// //               <div className="d-flex justify-content-between align-items-center">
// //                 <div>
// //                   <h4 className="mb-0 fs-6 fs-sm-5 fs-md-4">{students.length}</h4>
// //                   <small className="text-light" style={{fontSize: '0.75rem'}}>Total Students</small>
// //                 </div>
// //                 <i className="bi bi-people text-primary fs-6 fs-sm-5 fs-md-4"></i>
// //               </div>
// //             </Card.Body>
// //           </Card>
// //         </Col>
// //         <Col xs={6} sm={3}>
// //           <Card className="bg-dark text-white h-100" style={{border: 'none'}}>
// //             <Card.Body className="p-2 p-sm-3">
// //               <div className="d-flex justify-content-between align-items-center">
// //                 <div>
// //                   <h4 className="mb-0 fs-6 fs-sm-5 fs-md-4">
// //                     {students.filter(s => s.category === 'project').length}
// //                   </h4>
// //                   <small className="text-light" style={{fontSize: '0.75rem'}}>Project Students</small>
// //                 </div>
// //                 <i className="bi bi-folder text-warning fs-6 fs-sm-5 fs-md-4"></i>
// //               </div>
// //             </Card.Body>
// //           </Card>
// //         </Col>
// //         <Col xs={6} sm={3}>
// //           <Card className="bg-dark text-white h-100" style={{border: 'none'}}>
// //             <Card.Body className="p-2 p-sm-3">
// //               <div className="d-flex justify-content-between align-items-center">
// //                 <div>
// //                   <h4 className="mb-0 fs-6 fs-sm-5 fs-md-4">
// //                     {students.filter(s => s.category === 'internship').length}
// //                   </h4>
// //                   <small className="text-light" style={{fontSize: '0.75rem'}}>Internship Students</small>
// //                 </div>
// //                 <i className="bi bi-briefcase text-info fs-6 fs-sm-5 fs-md-4"></i>
// //               </div>
// //             </Card.Body>
// //           </Card>
// //         </Col>
// //         <Col xs={6} sm={3}>
// //           <Card className="bg-dark text-white h-100" style={{border: 'none'}}>
// //             <Card.Body className="p-2 p-sm-3">
// //               <div className="d-flex justify-content-between align-items-center">
// //                 <div>
// //                   <h4 className="mb-0 fs-6 fs-sm-5 fs-md-4">
// //                     {new Set(students.map(s => s.college)).size}
// //                   </h4>
// //                   <small className="text-light" style={{fontSize: '0.75rem'}}>Colleges</small>
// //                 </div>
// //                 <i className="bi bi-building text-success fs-6 fs-sm-5 fs-md-4"></i>
// //               </div>
// //             </Card.Body>
// //           </Card>
// //         </Col>
// //       </Row>

// //       {/* Search and Controls */}
// //       <Row className="mb-2 mb-md-3 g-2">
// //         <Col xs={12} md={6} lg={5}>
// //           <InputGroup size="sm">
// //             <Form.Control
// //               type="text"
// //               placeholder="Search students..."
// //               value={searchTerm}
// //               onChange={(e) => setSearchTerm(e.target.value)}
// //               className="bg-dark text-white border-secondary"
// //               style={{fontSize: '0.875rem'}}
// //             />
// //             <Button 
// //               variant="outline-secondary" 
// //               className="border-secondary"
// //               size="sm"
// //             >
// //               <i className="bi bi-search"></i>
// //             </Button>
// //           </InputGroup>
// //         </Col>
// //         <Col xs={12} md={6} lg={3} xl={2}>
// //           <div className="d-flex flex-column flex-md-row gap-2 justify-content-md-end">
// //             <Form.Select 
// //               className="bg-dark text-white border-secondary" 
// //               style={{fontSize: '0.875rem'}}
// //               value={enrollmentFilter}
// //               onChange={(e) => setEnrollmentFilter(e.target.value)}
// //               size="sm"
// //             >
// //               <option value="all">All Types</option>
// //               <option value="project">Project</option>
// //               <option value="internship">Internship</option>
// //             </Form.Select>
// //           </div>
// //         </Col>
// //       </Row>

// //       {/* Students List - Mobile Card View */}
// //       <div className="d-block d-md-none">
// //         <Row>
// //           <Col>
// //             {filteredStudents.length === 0 ? (
// //               <div className="text-center py-4">
// //                 <i className="bi bi-people fs-1 text-light opacity-50"></i>
// //                 <h5 className="text-light mt-2 fs-6">No students found</h5>
// //                 <p className="text-light opacity-75 px-3 small">
// //                   {students.length === 0 
// //                     ? "Get started by adding your first student" 
// //                     : "No students match your search criteria"}
// //                 </p>
// //                 {students.length === 0 && (
// //                   <Button 
// //                     variant="primary" 
// //                     onClick={handleAddNewStudent}
// //                     size="sm"
// //                   >
// //                     Add First Student
// //                   </Button>
// //                 )}
// //               </div>
// //             ) : (
// //               <div>
// //                 {filteredStudents.map((student) => (
// //                   <MobileStudentCard key={student.id} student={student} />
// //                 ))}
// //               </div>
// //             )}
// //           </Col>
// //         </Row>
// //       </div>

// //       {/* Students Table - Desktop View */}
// //       <div className="d-none d-md-block">
// //         <Row>
// //           <Col>
// //             <Card className="bg-dark text-white" style={{border: 'none'}}>
// //               <Card.Body className="p-0">
// //                 {filteredStudents.length === 0 ? (
// //                   <div className="text-center py-4">
// //                     <i className="bi bi-people display-1 text-light opacity-50"></i>
// //                     <h5 className="text-light mt-2">No students found</h5>
// //                     <p className="text-light opacity-75 small">
// //                       {students.length === 0 
// //                         ? "Get started by adding your first student" 
// //                         : "No students match your search criteria"}
// //                     </p>
// //                     {students.length === 0 && (
// //                       <Button variant="primary" onClick={handleAddNewStudent} size="sm">
// //                         Add First Student
// //                       </Button>
// //                     )}
// //                   </div>
// //                 ) : (
// //                   <div className="table-responsive" style={{maxHeight: 'calc(100vh - 300px)', overflowY: 'auto'}}>
// //                     <Table hover variant="dark" className="mb-0" style={{border: 'none', fontSize: '0.875rem'}}>
// //                       <thead style={{position: 'sticky', top: 0, zIndex: 1, background: '#212529'}}>
// //                         <tr>
// //                           <th className="border-secondary bg-dark py-2 small d-none d-lg-table-cell">Form ID</th>
// //                           <th className="border-secondary bg-dark py-2 small">Name</th>
// //                           <th className="border-secondary bg-dark py-2 small d-none d-xl-table-cell">Institute</th>
// //                           <th className="border-secondary bg-dark py-2 small d-none d-lg-table-cell">College</th>
// //                           {/* <th className="border-secondary bg-dark py-2 small d-none d-md-table-cell">Date</th> */}
// //                           <th className="border-secondary bg-dark py-2 small d-none d-xl-table-cell">Mode</th>
// //                           <th className="border-secondary bg-dark py-2 small">Technology</th>
// //                           <th className="border-secondary bg-dark py-2 small d-none d-sm-table-cell">Type</th>
// //                           <th className="border-secondary bg-dark py-2 small d-none d-sm-table-cell">Status</th>
// //                           <th className="border-secondary bg-dark py-2 small" style={{width: '100px'}}>Actions</th>
// //                         </tr>
// //                       </thead>
// //                       <tbody>
// //                         {filteredStudents.map((student) => (
// //                           <DesktopTableRow key={student.id} student={student} />
// //                         ))}
// //                       </tbody>
// //                     </Table>
// //                   </div>
// //                 )}
// //               </Card.Body>
// //             </Card>
// //           </Col>
// //         </Row>
// //       </div>

// //       {/* Floating Action Button for Mobile */}
// //       <div className="d-md-none position-fixed bottom-0 end-0 m-2 m-sm-3" style={{zIndex: 1050}}>
// //         <Button
// //           variant="primary"
// //           onClick={handleAddNewStudent}
// //           className="rounded-circle d-flex align-items-center justify-content-center"
// //           style={{ 
// //             width: '50px', 
// //             height: '50px',
// //             boxShadow: '0 4px 12px rgba(0,0,0,0.5)'
// //           }}
// //         >
// //           <i className="bi bi-plus fs-5"></i>
// //         </Button>
// //       </div>

// //       {/* Type Selection Modal */}
// //       <Modal 
// //         show={showTypeModal} 
// //         onHide={() => setShowTypeModal(false)}
// //         centered
// //         contentClassName="bg-dark"
// //         size="sm"
// //       >
// //         <Modal.Header closeButton closeVariant="white" className="bg-dark text-white border-secondary py-2">
// //           <Modal.Title className="fs-6">
// //             <i className="bi bi-person-plus me-2"></i>
// //             Select Enrollment Type
// //           </Modal.Title>
// //         </Modal.Header>
// //         <Modal.Body className="bg-dark text-white text-center py-3">
// //           <div className="row g-2">
// //             <div className="col-12">
// //               <div 
// //                 className="card bg-dark border-warning h-100 cursor-pointer"
// //                 style={{ cursor: 'pointer' }}
// //                 onClick={() => handleTypeSelect('project')}
// //               >
// //                 <div className="card-body text-center py-3">
// //                   <i className="bi bi-folder text-warning fs-2"></i>
// //                   <h6 className="mt-2 mb-1">Project</h6>
// //                   <p className="text-light opacity-75 mb-0 small">Register for project work</p>
// //                 </div>
// //               </div>
// //             </div>
// //             <div className="col-12">
// //               <div 
// //                 className="card bg-dark border-info h-100 cursor-pointer"
// //                 style={{ cursor: 'pointer' }}
// //                 onClick={() => handleTypeSelect('internship')}
// //               >
// //                 <div className="card-body text-center py-3">
// //                   <i className="bi bi-briefcase text-info fs-2"></i>
// //                   <h6 className="mt-2 mb-1">Internship</h6>
// //                   <p className="text-light opacity-75 mb-0 small">Register for internship</p>
// //                 </div>
// //               </div>
// //             </div>
// //           </div>
// //         </Modal.Body>
// //       </Modal>

// //       {/* Student Form Modal */}
// //       <Modal 
// //         show={showForm} 
// //         onHide={() => {
// //           setShowForm(false);
// //           setEditingStudent(null);
// //           setSelectedType('');
// //         }}
// //         size="lg"
// //         centered
// //         contentClassName="bg-dark"
// //         scrollable
// //       >
// //         <Modal.Header closeButton closeVariant="white" className="bg-dark text-white border-secondary py-2">
// //           <Modal.Title className="fs-6">
// //             <i className="bi bi-person-plus me-2"></i>
// //             {editingStudent ? 'Edit Student' : `Add New ${selectedType === 'project' ? 'Project' : 'Internship'} Student`}
// //           </Modal.Title>
// //         </Modal.Header>
// //         <Modal.Body className="bg-dark text-white p-0" style={{maxHeight: '80vh'}}>
// //           {selectedType === 'project' ? (
// //             <ProjectForm
// //               student={editingStudent}
// //               onSave={handleAddStudent}
// //               onCancel={() => {
// //                 setShowForm(false);
// //                 setEditingStudent(null);
// //                 setSelectedType('');
// //               }}
// //             />
// //           ) : (
// //             <InternshipForm
// //               student={editingStudent}
// //               onSave={handleAddStudent}
// //               onCancel={() => {
// //                 setShowForm(false);
// //                 setEditingStudent(null);
// //                 setSelectedType('');
// //               }}
// //             />
// //           )}
// //         </Modal.Body>
// //       </Modal>


// //       <Modal 
// //   show={showStatusModal} 
// //   onHide={() => setShowStatusModal(false)}
// //   centered
// //   contentClassName="bg-dark text-white"
// //   size="sm"
// // >
// //   <Modal.Header closeButton closeVariant="white" className="border-secondary py-2">
// //     <Modal.Title className="fs-6">
// //       <i className="bi bi-gear me-2"></i>
// //       Change Project Status
// //     </Modal.Title>
// //   </Modal.Header>
// //   {/* <Modal.Body className="bg-dark text-white text-center">
// //     <Form.Select
// //   className="bg-dark text-white border-secondary mb-3"
// //   value={newStatus}
// //   onChange={(e) => setNewStatus(e.target.value)}
// // >
// //   <option value="notstarted" disabled>Not Started</option>
// //   <option value="dropped">Dropped</option>
// // </Form.Select>


// //     <div className="d-flex justify-content-center gap-2">
// //       <Button 
// //         variant="secondary" 
// //         size="sm" 
// //         onClick={() => setShowStatusModal(false)}
// //       >
// //         Cancel
// //       </Button>
// //       <Button 
// //         variant="primary" 
// //         size="sm" 
// //         onClick={handleSaveStatus}
// //       >
// //         Save
// //       </Button>
// //     </div>
// //   </Modal.Body> */}
// //   <Modal.Body className="bg-dark text-white text-center">
// //   <p>Are you sure you want to mark this project as <strong>Dropped</strong>?</p>
// //   <div className="d-flex justify-content-center gap-2">
// //     <Button variant="secondary" size="sm" onClick={() => setShowStatusModal(false)}>
// //       Cancel
// //     </Button>
// //     <Button variant="danger" size="sm" onClick={handleSaveStatus}>
// //       Confirm Drop
// //     </Button>
// //   </div>
// // </Modal.Body>

// // </Modal>

// //     </Container>
// //   );
// // };

// // export default TLStudent;

// import React, { useState, useEffect } from 'react';
// import axios from 'axios';
// import { Container, Row, Col, Card, Button, Table, Form, InputGroup, Modal, Dropdown } from 'react-bootstrap';
// import { useNavigate } from 'react-router-dom';
// import ProjectForm from '../admin/ProjectForm';
// import InternshipForm from '../admin/InternshipForm';
// import api from '../../api';
// // import ProjectForm from './ProjectForm';
// // import InternshipForm from './InternshipForm';
// // import api from '../../api';

// const TLStudent = () => {
//   const [students, setStudents] = useState([]);
//   const [showForm, setShowForm] = useState(false);
//   const [showTypeModal, setShowTypeModal] = useState(false);
//   const [selectedType, setSelectedType] = useState('');
//   const [searchTerm, setSearchTerm] = useState('');
//   const [editingStudent, setEditingStudent] = useState(null);
//   const [enrollmentFilter, setEnrollmentFilter] = useState('all');
//   const [showStatusModal, setShowStatusModal] = useState(false);
//   const [selectedStudent, setSelectedStudent] = useState(null);
//   const [newStatus, setNewStatus] = useState('notstarted');

//   // New states for staff assignment
//   const [showStaffModal, setShowStaffModal] = useState(false);
//   const [staffList, setStaffList] = useState([]);
//   const [selectedStaff, setSelectedStaff] = useState([]);
//   const [currentStudentForStaff, setCurrentStudentForStaff] = useState(null);
//   const [staffSearchTerm, setStaffSearchTerm] = useState('');

//   // Get user role (you might need to adjust this based on your auth system)
//   const [userRole, setUserRole] = useState('');

//   const navigate = useNavigate();

//   useEffect(() => {
//     fetchStudents();
//     fetchStaff(); // Fetch staff when component mounts
//     // Get user role from localStorage or context
//     const role = localStorage.getItem('userRole') || 'staff'; // Adjust based on your auth
//     setUserRole(role);
//   }, []);

//   const fetchStudents = async () => {
//     try {
//       const response = await api.get('/registrations')
//       setStudents(response.data.data);
//     } catch (error) {
//       console.error('Error fetching students:', error);
//     }
//   };

//   const fetchStaff = async () => {
//     try {
//       const staffRes = await api.get('/staff/all');
//       setStaffList(staffRes.data.staff || []);
//     } catch (error) {
//       console.error('Error fetching staff:', error);
//     }
//   };

//   // Filter staff based on search term
//   const filteredStaff = staffList.filter(staff => 
//     staff.name?.toLowerCase().includes(staffSearchTerm.toLowerCase())
//   );

//   // Staff assignment functions
//   const assignstaff = (student) => {
//     setCurrentStudentForStaff(student);
//     setSelectedStaff([]); // Reset selected staff when opening modal
//     setStaffSearchTerm(''); // Reset search term
//     setShowStaffModal(true);
//   };

//   const handleStaffSelection = (staffId) => {
//     setSelectedStaff(prev => {
//       if (prev.includes(staffId)) {
//         return prev.filter(id => id !== staffId);
//       } else {
//         return [...prev, staffId];
//       }
//     });
//   };

//   const handleAssignStaff = async () => {
//     if (!currentStudentForStaff || selectedStaff.length === 0) {
//       alert('Please select at least one staff member');
//       return;
//     }

//     try {
//       // Prepare the data for the API call
//       const assignmentData = {
//         studentId: currentStudentForStaff._id,
//         staffIds: selectedStaff
//       };

//       // Make API call to assign staff (you'll need to create this endpoint)
//       const response = await api.post('/registrations/assign-staff', assignmentData);

//       console.log('Staff assigned successfully:', response.data);
//       alert('Staff assigned successfully!');

//       // Close modal and reset states
//       setShowStaffModal(false);
//       setSelectedStaff([]);
//       setCurrentStudentForStaff(null);
//       setStaffSearchTerm('');

//       // Refresh students data if needed
//       fetchStudents();

//     } catch (error) {
//       console.error('Error assigning staff:', error);
//       alert('Error assigning staff. Please try again.');
//     }
//   };

//   // Filter students based on search and enrollment type
//   const filteredStudents = students.filter(student => {
//     const matchesSearch = 
//       student.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
//       student.college?.toLowerCase().includes(searchTerm.toLowerCase()) ||
//       student.institution?.toLowerCase().includes(searchTerm.toLowerCase()) ||
//       student.projectName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
//       student.technology?.toLowerCase().includes(searchTerm.toLowerCase()) ||
//       student.modeOfCourse?.toLowerCase().includes(searchTerm.toLowerCase()) ||
//       student.category?.toLowerCase().includes(searchTerm.toLowerCase()) ||
//       student.formId?.toLowerCase().includes(searchTerm.toLowerCase());

//     const matchesEnrollment = 
//       enrollmentFilter === 'all' || 
//       student.category === enrollmentFilter;

//     return matchesSearch && matchesEnrollment;
//   });

//   const handleAddStudent = async (studentData) => {
//     if (editingStudent) {
//       setStudents(students.map(s => 
//         s.id === editingStudent.id ? { ...studentData, id: editingStudent.id } : s
//       ));
//     } else {
//       const newStudent = {
//         ...studentData,
//         id: Date.now().toString(),
//         category: selectedType,
//         name: selectedType === 'project' ? studentData.groupMembers?.[0]?.name : studentData.name
//       };
//       setStudents([...students, newStudent]);
//     }
//     setShowForm(false);
//     setShowTypeModal(false);
//     setEditingStudent(null);
//     setSelectedType('');
//     await fetchStudents();
//   };

//   const handleEdit = (student) => {
//     setEditingStudent(student);
//     setSelectedType(student.category);
//     setShowForm(true);
//   };

//   const handleDelete = (id) => {
//     setStudents(students.filter(s => s.id !== id));
//   };

//   const handleAddNewStudent = () => {
//     setEditingStudent(null);
//     setSelectedType('');
//     setShowTypeModal(true);
//   };

//   const handleTypeSelect = (type) => {
//     setSelectedType(type);
//     setShowTypeModal(false);
//     setShowForm(true);
//   };

//   const handleViewDetails = (student) => {
//     navigate('/student-details', { state: { student } });
//   };

//   const handleCurrentStatus = (student) => {
//     setSelectedStudent(student);
//     setNewStatus(student.projectStatus);
//     setShowStatusModal(true);
//   }; 

//   const handleSaveStatus = async () => {
//     if (!selectedStudent) return;

//     const studentId = selectedStudent._id;
//     const newStatus = "dropped";
//     console.log(newStatus);

//     try {
//       const response = await api.put(`/registrations/${studentId}/projectstatus`, { status: newStatus });
//       console.log(response,"updated statusssssssssssssssssssssssss");

//       alert("Status updated Successfully!!")
//       setShowStatusModal(false);
//       setSelectedStudent(null);
//       fetchStudents();
//     } catch (error) {
//       alert("Status updation failed!!")
//       console.error("Error updating status:", error);
//     }
//   };

//   // Check if user is teamlead (you can adjust the role name as needed)
//   const isTeamLead = userRole === 'teamlead';

//   // Mobile Card View - Enhanced for very small screens
//   const MobileStudentCard = ({ student }) => (
//     <Card 
//       className="bg-dark text-white mb-2 border-secondary"
//       style={{ cursor: 'pointer' }}
//       onClick={() => handleViewDetails(student)}
//     >
//       <Card.Body className="p-2 p-sm-3">
//         {/* Header with basic info */}
//         <div className="d-flex justify-content-between align-items-start mb-2">
//           <div className="d-flex align-items-center flex-grow-1 me-2">
//             <div 
//               className="rounded-circle d-flex align-items-center justify-content-center me-2 flex-shrink-0"
//               style={{ 
//                 width: '36px', 
//                 height: '36px', 
//                 background: 'rgba(255,255,255,0.1)',
//                 fontSize: '0.875rem'
//               }}
//             >
//               <i className="bi bi-person-fill"></i>
//             </div>
//             <div className="min-w-0 flex-grow-1">
//               <h6 className="mb-0 fw-bold text-truncate small">
//                 {student.name || student.projectName}
//               </h6>
//               <small className="text-light opacity-75 text-truncate d-block" style={{fontSize: '0.7rem'}}>
//                 {student.formId}
//               </small>
//             </div>
//           </div>
//           <span 
//             className={`badge ${student.category === 'project' ? 'bg-warning text-dark' : 'bg-primary'} flex-shrink-0`}
//             style={{fontSize: '0.65rem'}}
//           >
//             {student.category === 'project' ? 'Project' : 'Internship'}
//           </span>
//         </div>

//         {/* Course/Project Info */}
//         <div className="mb-2">
//           <small className="text-light opacity-75 d-block" style={{fontSize: '0.7rem'}}>
//             {student.category === 'project' ? 'Technology' : 'Technology'}:
//           </small>
//           <div className="fw-bold text-truncate" style={{fontSize: '0.8rem'}}>
//             {student.category === 'project' ? student.technology : student.course}
//           </div>
//         </div>

//         {/* Institute & College */}
//         <div className="row g-1 mb-2">
//           <Col xs={6}>
//             <small className="text-light opacity-75 d-block" style={{fontSize: '0.7rem'}}>Institute</small>
//             <div className="text-truncate" style={{fontSize: '0.75rem'}}>{student.institution}</div>
//           </Col>
//           <Col xs={6}>
//             <small className="text-light opacity-75 d-block" style={{fontSize: '0.7rem'}}>College</small>
//             <div className="text-truncate" style={{fontSize: '0.75rem'}}>{student.college}</div>
//           </Col>
//         </div>

//         {/* Date & Mode */}
//         <div className="row g-1 mb-2">
//           <Col xs={6}>
//             <small className="text-light opacity-75 d-block" style={{fontSize: '0.7rem'}}>Mode</small>
//             <div style={{fontSize: '0.75rem'}}>{student.modeOfCourse}</div>
//           </Col>
//           <Col xs={6}>
//             <small className="text-light opacity-75 d-block" style={{fontSize: '0.7rem'}}>Status</small>
//             <div style={{fontSize: '0.75rem'}}>{student.projectStatus}</div>
//           </Col>
//         </div>

//         {/* Actions */}
//         <div className="d-flex gap-1" onClick={(e) => e.stopPropagation()}>
//           <Button
//             variant="outline-info"
//             size="sm"
//             onClick={() => handleViewDetails(student)}
//             className="flex-fill d-flex align-items-center justify-content-center gap-1"
//             style={{fontSize: '0.75rem', padding: '0.25rem 0.5rem'}}
//           >
//             <i className="bi bi-eye"></i>
//             <span className="d-none d-xs-inline">View</span>
//           </Button>
//           <Button
//             variant="outline-light"
//             size="sm"
//             onClick={() => handleEdit(student)}
//             className="flex-fill d-flex align-items-center justify-content-center gap-1"
//             style={{fontSize: '0.75rem', padding: '0.25rem 0.5rem'}}
//           >
//             <i className="bi bi-pencil"></i>
//             <span className="d-none d-xs-inline">Edit</span>
//           </Button>
//           {/* Conditionally render Assign Staff button for teamlead only */}
//           {isTeamLead && (
//             <Button
//               variant="outline-warning"
//               size="sm"
//               onClick={() => assignstaff(student)}
//               className="flex-fill d-flex align-items-center justify-content-center gap-1"
//               style={{fontSize: '0.75rem', padding: '0.25rem 0.5rem'}}
//             >
//               <i className="bi bi-person-plus"></i>
//               <span className="d-none d-xs-inline">Assign</span>
//             </Button>
//           )}
//           <Button
//             variant="outline-danger"
//             size="sm"
//             onClick={() => handleCurrentStatus(student)}
//             title="Drop Project"
//             className="d-flex align-items-center justify-content-center"
//             style={{width: '32px', height: '32px'}}
//           >
//             <i className="bi bi-trash"></i>
//           </Button>
//         </div>
//       </Card.Body>
//     </Card>
//   );

//   // Desktop Table Row with responsive improvements
//   const DesktopTableRow = ({ student }) => (
//     <tr 
//       className="align-middle cursor-pointer"
//       style={{ cursor: 'pointer' }}
//       onClick={() => handleViewDetails(student)}
//     >
//       <td style={{borderColor: 'rgba(255,255,255,0.1)'}} className="d-none d-lg-table-cell">
//         <code className="small">{student.groupNo || student.formId}</code>
//       </td>
//       <td style={{borderColor: 'rgba(255,255,255,0.1)'}}>
//         <div className="d-flex align-items-center">
//           <div 
//             className="rounded-circle d-flex align-items-center justify-content-center me-2 me-md-3 flex-shrink-0"
//             style={{ 
//               width: '36px', 
//               height: '36px', 
//               background: 'rgba(255,255,255,0.1)',
//               fontSize: '0.875rem'
//             }}
//           >
//             <i className="bi bi-person-fill"></i>
//           </div>
//           <div className="min-w-0">
//             <div className="fw-bold text-truncate small">{student.name || student.projectName}</div>
//             <small className="text-light opacity-75 d-none d-md-block" style={{fontSize: '0.7rem'}}>
//               {student.regNumber}
//             </small>
//           </div>
//         </div>
//       </td>
//       <td style={{borderColor: 'rgba(255,255,255,0.1)'}} className="d-none d-xl-table-cell">
//         <div className="text-truncate" style={{maxWidth: '150px'}}>{student.institution}</div>
//       </td>
//       <td style={{borderColor: 'rgba(255,255,255,0.1)'}} className="d-none d-lg-table-cell">
//         <div className="text-truncate" style={{maxWidth: '120px'}}>{student.college}</div>
//       </td>
//       <td style={{borderColor: 'rgba(255,255,255,0.1)'}} className="d-none d-xl-table-cell">
//         <span className="small">{student.modeOfCourse}</span>
//       </td>
//       <td style={{borderColor: 'rgba(255,255,255,0.1)'}}>
//         <div className="text-truncate small" style={{maxWidth: '120px'}}>
//           {student.category === 'project' ? student.technology : student.course}
//         </div>
//       </td>
//       <td style={{borderColor: 'rgba(255,255,255,0.1)'}} className="d-none d-sm-table-cell">
//         <span 
//           className={`badge ${student.category === 'project' ? 'bg-warning text-dark' : 'bg-primary'} small`}
//         >
//           {student.category}
//         </span>
//       </td>
//       <td style={{borderColor: 'rgba(255,255,255,0.1)'}}>
//         <span className="badge bg-secondary small">
//           {student.projectStatus}
//         </span>
//       </td>

//       <td style={{borderColor: 'rgba(255,255,255,0.1)'}} onClick={(e) => e.stopPropagation()}>
//         <div className="d-flex gap-1 flex-nowrap">
//           <Button
//             variant="outline-info"
//             size="sm"
//             onClick={() => handleViewDetails(student)}
//             title="View Details"
//             className="d-flex align-items-center justify-content-center"
//             style={{width: '32px', height: '32px'}}
//           >
//             <i className="bi bi-eye"></i>
//           </Button>
//           <Button
//             variant="outline-light"
//             size="sm"
//             onClick={() => handleEdit(student)}
//             title="Edit"
//             className="d-flex align-items-center justify-content-center"
//             style={{width: '32px', height: '32px'}}
//           >
//             <i className="bi bi-pencil"></i>
//           </Button>
//           {/* Conditionally render Assign Staff button for teamlead only */}
//           {isTeamLead && (
//             <Button
//               variant="outline-warning"
//               size="sm"
//               onClick={() => assignstaff(student)}
//               title="Assign Staff"
//               className="d-flex align-items-center justify-content-center"
//               style={{width: '32px', height: '32px'}}
//             >
//               <i className="bi bi-person-plus"></i>
//             </Button>
//           )}
//           <Button
//             variant="outline-danger"
//             size="sm"
//             onClick={() => handleCurrentStatus(student)}
//             title="Drop Project"
//             className="d-flex align-items-center justify-content-center"
//             style={{width: '32px', height: '32px'}}
//           >
//             <i className="bi bi-trash"></i>
//           </Button>
//         </div>
//       </td>
//     </tr>
//   );

//   return (
//     <Container fluid className="px-1 px-sm-2 px-md-3 py-2">
//       {/* Header Section */}
//       <Row className="mb-2 mb-md-3">
//         <Col>
//           <div className="d-flex flex-column flex-sm-row justify-content-between align-items-start align-items-sm-center gap-2">
//             <div className="text-center text-sm-start">
//               <h2 className="text-white mb-1 fs-5 fs-sm-4 fs-md-3">Student Management</h2>
//               <p className="text-light mb-0 d-none d-md-block small">Manage student records and enrollment</p>
//             </div>
//             <div className='d-flex gap-1 w-100 w-sm-auto justify-content-sm-end'>
//               <Button
//                 variant="outline-light" 
//                 className="bg-transparent border-white text-white d-flex align-items-center"
//                 onClick={fetchStudents}
//                 size="sm"
//               >
//                 <i className="bi bi-arrow-clockwise pe-1 pe-sm-2"></i>
//                 <span className="d-none d-sm-inline">Refresh</span>
//               </Button>
//               <Button 
//                 variant="primary" 
//                 onClick={handleAddNewStudent}
//                 className="d-none d-sm-flex align-items-center gap-1 gap-md-2"
//                 size="sm"
//               >
//                 <i className="bi bi-plus-circle"></i>
//                 <span className="d-none d-lg-inline">Add New Student</span>
//                 <span className="d-lg-none">Add Student</span>
//               </Button>
//             </div>
//           </div>
//         </Col>
//       </Row>

//       {/* Stats Cards */}
//       <Row className="mb-2 mb-md-3 g-1 g-sm-2 g-md-3">
//         <Col xs={6} sm={3}>
//           <Card className="bg-dark text-white h-100" style={{border: 'none'}}>
//             <Card.Body className="p-2 p-sm-3">
//               <div className="d-flex justify-content-between align-items-center">
//                 <div>
//                   <h4 className="mb-0 fs-6 fs-sm-5 fs-md-4">{students.length}</h4>
//                   <small className="text-light" style={{fontSize: '0.75rem'}}>Total Students</small>
//                 </div>
//                 <i className="bi bi-people text-primary fs-6 fs-sm-5 fs-md-4"></i>
//               </div>
//             </Card.Body>
//           </Card>
//         </Col>
//         <Col xs={6} sm={3}>
//           <Card className="bg-dark text-white h-100" style={{border: 'none'}}>
//             <Card.Body className="p-2 p-sm-3">
//               <div className="d-flex justify-content-between align-items-center">
//                 <div>
//                   <h4 className="mb-0 fs-6 fs-sm-5 fs-md-4">
//                     {students.filter(s => s.category === 'project').length}
//                   </h4>
//                   <small className="text-light" style={{fontSize: '0.75rem'}}>Project Students</small>
//                 </div>
//                 <i className="bi bi-folder text-warning fs-6 fs-sm-5 fs-md-4"></i>
//               </div>
//             </Card.Body>
//           </Card>
//         </Col>
//         <Col xs={6} sm={3}>
//           <Card className="bg-dark text-white h-100" style={{border: 'none'}}>
//             <Card.Body className="p-2 p-sm-3">
//               <div className="d-flex justify-content-between align-items-center">
//                 <div>
//                   <h4 className="mb-0 fs-6 fs-sm-5 fs-md-4">
//                     {students.filter(s => s.category === 'internship').length}
//                   </h4>
//                   <small className="text-light" style={{fontSize: '0.75rem'}}>Internship Students</small>
//                 </div>
//                 <i className="bi bi-briefcase text-info fs-6 fs-sm-5 fs-md-4"></i>
//               </div>
//             </Card.Body>
//           </Card>
//         </Col>
//         <Col xs={6} sm={3}>
//           <Card className="bg-dark text-white h-100" style={{border: 'none'}}>
//             <Card.Body className="p-2 p-sm-3">
//               <div className="d-flex justify-content-between align-items-center">
//                 <div>
//                   <h4 className="mb-0 fs-6 fs-sm-5 fs-md-4">
//                     {new Set(students.map(s => s.college)).size}
//                   </h4>
//                   <small className="text-light" style={{fontSize: '0.75rem'}}>Colleges</small>
//                 </div>
//                 <i className="bi bi-building text-success fs-6 fs-sm-5 fs-md-4"></i>
//               </div>
//             </Card.Body>
//           </Card>
//         </Col>
//       </Row>

//       {/* Search and Controls */}
//       <Row className="mb-2 mb-md-3 g-2">
//         <Col xs={12} md={6} lg={5}>
//           <InputGroup size="sm">
//             <Form.Control
//               type="text"
//               placeholder="Search students..."
//               value={searchTerm}
//               onChange={(e) => setSearchTerm(e.target.value)}
//               className="bg-dark text-white border-secondary"
//               style={{fontSize: '0.875rem'}}
//             />
//             <Button 
//               variant="outline-secondary" 
//               className="border-secondary"
//               size="sm"
//             >
//               <i className="bi bi-search"></i>
//             </Button>
//           </InputGroup>
//         </Col>
//         <Col xs={12} md={6} lg={3} xl={2}>
//           <div className="d-flex flex-column flex-md-row gap-2 justify-content-md-end">
//             <Form.Select 
//               className="bg-dark text-white border-secondary" 
//               style={{fontSize: '0.875rem'}}
//               value={enrollmentFilter}
//               onChange={(e) => setEnrollmentFilter(e.target.value)}
//               size="sm"
//             >
//               <option value="all">All Types</option>
//               <option value="project">Project</option>
//               <option value="internship">Internship</option>
//             </Form.Select>
//           </div>
//         </Col>
//       </Row>

//       {/* Students List - Mobile Card View */}
//       <div className="d-block d-md-none">
//         <Row>
//           <Col>
//             {filteredStudents.length === 0 ? (
//               <div className="text-center py-4">
//                 <i className="bi bi-people fs-1 text-light opacity-50"></i>
//                 <h5 className="text-light mt-2 fs-6">No students found</h5>
//                 <p className="text-light opacity-75 px-3 small">
//                   {students.length === 0 
//                     ? "Get started by adding your first student" 
//                     : "No students match your search criteria"}
//                 </p>
//                 {students.length === 0 && (
//                   <Button 
//                     variant="primary" 
//                     onClick={handleAddNewStudent}
//                     size="sm"
//                   >
//                     Add First Student
//                   </Button>
//                 )}
//               </div>
//             ) : (
//               <div>
//                 {filteredStudents.map((student) => (
//                   <MobileStudentCard key={student.id} student={student} />
//                 ))}
//               </div>
//             )}
//           </Col>
//         </Row>
//       </div>

//       {/* Students Table - Desktop View */}
//       <div className="d-none d-md-block">
//         <Row>
//           <Col>
//             <Card className="bg-dark text-white" style={{border: 'none'}}>
//               <Card.Body className="p-0">
//                 {filteredStudents.length === 0 ? (
//                   <div className="text-center py-4">
//                     <i className="bi bi-people display-1 text-light opacity-50"></i>
//                     <h5 className="text-light mt-2">No students found</h5>
//                     <p className="text-light opacity-75 small">
//                       {students.length === 0 
//                         ? "Get started by adding your first student" 
//                         : "No students match your search criteria"}
//                     </p>
//                     {students.length === 0 && (
//                       <Button variant="primary" onClick={handleAddNewStudent} size="sm">
//                         Add First Student
//                       </Button>
//                     )}
//                   </div>
//                 ) : (
//                   <div className="table-responsive" style={{maxHeight: 'calc(100vh - 300px)', overflowY: 'auto'}}>
//                     <Table hover variant="dark" className="mb-0" style={{border: 'none', fontSize: '0.875rem'}}>
//                       <thead style={{position: 'sticky', top: 0, zIndex: 1, background: '#212529'}}>
//                         <tr>
//                           <th className="border-secondary bg-dark py-2 small d-none d-lg-table-cell">Form ID</th>
//                           <th className="border-secondary bg-dark py-2 small">Name</th>
//                           <th className="border-secondary bg-dark py-2 small d-none d-xl-table-cell">Institute</th>
//                           <th className="border-secondary bg-dark py-2 small d-none d-lg-table-cell">College</th>
//                           <th className="border-secondary bg-dark py-2 small d-none d-xl-table-cell">Mode</th>
//                           <th className="border-secondary bg-dark py-2 small">Technology</th>
//                           <th className="border-secondary bg-dark py-2 small d-none d-sm-table-cell">Type</th>
//                           <th className="border-secondary bg-dark py-2 small d-none d-sm-table-cell">Status</th>
//                           <th className="border-secondary bg-dark py-2 small" style={{width: '100px'}}>Actions</th>
//                         </tr>
//                       </thead>
//                       <tbody>
//                         {filteredStudents.map((student) => (
//                           <DesktopTableRow key={student.id} student={student} />
//                         ))}
//                       </tbody>
//                     </Table>
//                   </div>
//                 )}
//               </Card.Body>
//             </Card>
//           </Col>
//         </Row>
//       </div>

//       {/* Floating Action Button for Mobile */}
//       <div className="d-md-none position-fixed bottom-0 end-0 m-2 m-sm-3" style={{zIndex: 1050}}>
//         <Button
//           variant="primary"
//           onClick={handleAddNewStudent}
//           className="rounded-circle d-flex align-items-center justify-content-center"
//           style={{ 
//             width: '50px', 
//             height: '50px',
//             boxShadow: '0 4px 12px rgba(0,0,0,0.5)'
//           }}
//         >
//           <i className="bi bi-plus fs-5"></i>
//         </Button>
//       </div>

//       {/* Type Selection Modal */}
//       <Modal 
//         show={showTypeModal} 
//         onHide={() => setShowTypeModal(false)}
//         centered
//         contentClassName="bg-dark"
//         size="sm"
//       >
//         <Modal.Header closeButton closeVariant="white" className="bg-dark text-white border-secondary py-2">
//           <Modal.Title className="fs-6">
//             <i className="bi bi-person-plus me-2"></i>
//             Select Enrollment Type
//           </Modal.Title>
//         </Modal.Header>
//         <Modal.Body className="bg-dark text-white text-center py-3">
//           <div className="row g-2">
//             <div className="col-12">
//               <div 
//                 className="card bg-dark border-warning h-100 cursor-pointer"
//                 style={{ cursor: 'pointer' }}
//                 onClick={() => handleTypeSelect('project')}
//               >
//                 <div className="card-body text-center py-3">
//                   <i className="bi bi-folder text-warning fs-2"></i>
//                   <h6 className="mt-2 mb-1">Project</h6>
//                   <p className="text-light opacity-75 mb-0 small">Register for project work</p>
//                 </div>
//               </div>
//             </div>
//             <div className="col-12">
//               <div 
//                 className="card bg-dark border-info h-100 cursor-pointer"
//                 style={{ cursor: 'pointer' }}
//                 onClick={() => handleTypeSelect('internship')}
//               >
//                 <div className="card-body text-center py-3">
//                   <i className="bi bi-briefcase text-info fs-2"></i>
//                   <h6 className="mt-2 mb-1">Internship</h6>
//                   <p className="text-light opacity-75 mb-0 small">Register for internship</p>
//                 </div>
//               </div>
//             </div>
//           </div>
//         </Modal.Body>
//       </Modal>

//       {/* Student Form Modal */}
//       <Modal 
//         show={showForm} 
//         onHide={() => {
//           setShowForm(false);
//           setEditingStudent(null);
//           setSelectedType('');
//         }}
//         size="lg"
//         centered
//         contentClassName="bg-dark"
//         scrollable
//       >
//         <Modal.Header closeButton closeVariant="white" className="bg-dark text-white border-secondary py-2">
//           <Modal.Title className="fs-6">
//             <i className="bi bi-person-plus me-2"></i>
//             {editingStudent ? 'Edit Student' : `Add New ${selectedType === 'project' ? 'Project' : 'Internship'} Student`}
//           </Modal.Title>
//         </Modal.Header>
//         <Modal.Body className="bg-dark text-white p-0" style={{maxHeight: '80vh'}}>
//           {selectedType === 'project' ? (
//             <ProjectForm
//               student={editingStudent}
//               onSave={handleAddStudent}
//               onCancel={() => {
//                 setShowForm(false);
//                 setEditingStudent(null);
//                 setSelectedType('');
//               }}
//             />
//           ) : (
//             <InternshipForm
//               student={editingStudent}
//               onSave={handleAddStudent}
//               onCancel={() => {
//                 setShowForm(false);
//                 setEditingStudent(null);
//                 setSelectedType('');
//               }}
//             />
//           )}
//         </Modal.Body>
//       </Modal>

//       {/* Status Change Modal */}
//       <Modal 
//         show={showStatusModal} 
//         onHide={() => setShowStatusModal(false)}
//         centered
//         contentClassName="bg-dark text-white"
//         size="sm"
//       >
//         <Modal.Header closeButton closeVariant="white" className="border-secondary py-2">
//           <Modal.Title className="fs-6">
//             <i className="bi bi-gear me-2"></i>
//             Change Project Status
//           </Modal.Title>
//         </Modal.Header>
//         <Modal.Body className="bg-dark text-white text-center">
//           <p>Are you sure you want to mark this project as <strong>Dropped</strong>?</p>
//           <div className="d-flex justify-content-center gap-2">
//             <Button variant="secondary" size="sm" onClick={() => setShowStatusModal(false)}>
//               Cancel
//             </Button>
//             <Button variant="danger" size="sm" onClick={handleSaveStatus}>
//               Confirm Drop
//             </Button>
//           </div>
//         </Modal.Body>
//       </Modal>

//       {/* Staff Assignment Modal */}
//       <Modal 
//         show={showStaffModal} 
//         onHide={() => setShowStaffModal(false)}
//         centered
//         contentClassName="bg-dark text-white"
//         size="lg"
//       >
//         <Modal.Header closeButton closeVariant="white" className="border-secondary py-2">
//           <Modal.Title className="fs-6">
//             <i className="bi bi-person-plus me-2"></i>
//             Assign Staff to {currentStudentForStaff?.name}
//           </Modal.Title>
//         </Modal.Header>
//         <Modal.Body className="bg-dark text-white">
//           <div className="mb-3">
//             <p className="mb-2">
//               <strong>Student:</strong> {currentStudentForStaff?.name} ({currentStudentForStaff?.formId})
//             </p>
//             <p className="mb-3 text-light opacity-75">
//               Select one or more staff members to assign to this student:
//             </p>
//           </div>

//           {/* Staff Search Input */}
//           <div className="mb-3">
//             <InputGroup size="sm">
//               <Form.Control
//                 type="text"
//                 placeholder="Search staff by name..."
//                 value={staffSearchTerm}
//                 onChange={(e) => setStaffSearchTerm(e.target.value)}
//                 className="bg-dark text-white border-secondary"
//               />
//               <Button 
//                 variant="outline-secondary" 
//                 className="border-secondary"
//                 size="sm"
//               >
//                 <i className="bi bi-search"></i>
//               </Button>
//             </InputGroup>
//           </div>

//           <div className="staff-list" style={{maxHeight: '400px', overflowY: 'auto'}}>
//             {filteredStaff.length === 0 ? (
//               <div className="text-center py-4">
//                 <i className="bi bi-people fs-1 text-light opacity-50"></i>
//                 <p className="text-light mt-2">
//                   {staffSearchTerm ? 'No staff members match your search' : 'No staff members found'}
//                 </p>
//               </div>
//             ) : (
//               <Row>
//                 {filteredStaff.map((staff) => (
//                   <Col xs={12} sm={6} key={staff._id} className="mb-2">
//                     <div 
//                       className={`p-3 border rounded cursor-pointer ${
//                         selectedStaff.includes(staff._id) 
//                           ? 'border-primary bg-primary bg-opacity-10' 
//                           : 'border-secondary bg-dark'
//                       }`}
//                       style={{ cursor: 'pointer' }}
//                       onClick={() => handleStaffSelection(staff._id)}
//                     >
//                       <div className="d-flex align-items-center">
//                         <Form.Check
//                           type="checkbox"
//                           checked={selectedStaff.includes(staff._id)}
//                           onChange={() => handleStaffSelection(staff._id)}
//                           className="me-3"
//                         />
//                         <div>
//                           <h6 className="mb-1">{staff.name}</h6>
//                           <small className="text-light opacity-75">
//                             {staff.employeeId} • {staff.email}
//                           </small>
//                         </div>
//                       </div>
//                     </div>
//                   </Col>
//                 ))}
//               </Row>
//             )}
//           </div>

//           {selectedStaff.length > 0 && (
//             <div className="mt-3 p-3 bg-secondary bg-opacity-25 rounded">
//               <strong>Selected Staff ({selectedStaff.length}):</strong>
//               <div className="mt-1">
//                 {staffList
//                   .filter(staff => selectedStaff.includes(staff._id))
//                   .map(staff => (
//                     <span key={staff._id} className="badge bg-primary me-1">
//                       {staff.name}
//                     </span>
//                   ))
//                 }
//               </div>
//             </div>
//           )}
//         </Modal.Body>
//         <Modal.Footer className="border-secondary">
//           <Button variant="secondary" size="sm" onClick={() => setShowStaffModal(false)}>
//             Cancel
//           </Button>
//           <Button 
//             variant="primary" 
//             size="sm" 
//             onClick={handleAssignStaff}
//             disabled={selectedStaff.length === 0}
//           >
//             Assign Selected Staff ({selectedStaff.length})
//           </Button>
//         </Modal.Footer>
//       </Modal>

//     </Container>
//   );
// };

// export default TLStudent;


import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Container, Row, Col, Card, Button, Table, Form, InputGroup, Modal, ProgressBar, Badge, Accordion } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import api from '../../api';

const Adminstudent = () => {
  const [students, setStudents] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [enrollmentFilter, setEnrollmentFilter] = useState('project');
  const [pcategoryFilter, setPcategoryFilter] = useState('all');
  const [viewMode, setViewMode] = useState('cards'); // 'cards' or 'table'
  const [progressFilter, setProgressFilter] = useState('all'); // 'all' | '0-25' | '25-75' | '75-99' | '100'
  const [deliveredFilter, setDeliveredFilter] = useState('all'); // 'all' | 'delivered' | 'not-delivered'


  // Student Details Modal State
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedStudentForDetails, setSelectedStudentForDetails] = useState(null);

  // Edit Modal State for Team Lead
  const [showEditModal, setShowEditModal] = useState(false);
  const [editFormData, setEditFormData] = useState({
    id: '',
    phone: '',
    projectName: '',
    technology: '',
    description: '',
    isDelivered: false,
    category: '',
    paymentStatus: ''
  });

  const handleOpenEditModal = (student) => {
    console.log('DEBUG paymentStatus:', student.paymentStatus, '| category:', student.category);
    setEditFormData({
      id: student._id,
      phone: student.phone || student.phoneNumber || '',
      projectName: student.projectName || student.name || '',
      technology: student.category === 'project' ? (student.technology || '') : (student.course || ''),
      description: student.description || '',
      isDelivered: student.isDelivered || false,
      category: student.category || '',
      paymentStatus: student.paymentStatus || ''
    });
    setShowEditModal(true);
  };


  const handleSaveEdit = async () => {
    if (!editFormData.id) return;
    try {
      const payload = {
        phone: editFormData.phone,
        description: editFormData.description,
        isDelivered: editFormData.isDelivered,
        ...(editFormData.isDelivered && { projectStatus: 'completed' })
      };
      if (editFormData.projectName) payload.projectName = editFormData.projectName;
      if (editFormData.technology) payload.technology = editFormData.technology;

      await api.put(`/registrations/${editFormData.id}`, payload);
      alert('Project details updated successfully!');
      setShowEditModal(false);
      fetchStudents();
    } catch (err) {
      console.error('Error updating project details:', err);
      alert('Failed to update project details. Please try again.');
    }
  };

  const handleToggleDelivered = async (student, e) => {
    if (e) e.stopPropagation();
    const nextDeliveredStatus = !student.isDelivered;
    try {
      await api.put(`/registrations/${student._id}`, { isDelivered: nextDeliveredStatus });
      setStudents(prev => prev.map(s => s._id === student._id ? { ...s, isDelivered: nextDeliveredStatus } : s));
    } catch (err) {
      console.error('Error toggling delivery status:', err);
      alert('Failed to update delivery status. Please try again.');
    }
  };


  // States for staff assignment
  const [showStaffModal, setShowStaffModal] = useState(false);
  const [staffList, setStaffList] = useState([]);
  const [selectedStaff, setSelectedStaff] = useState([]);
  const [currentStudentForStaff, setCurrentStudentForStaff] = useState(null);
  const [staffSearchTerm, setStaffSearchTerm] = useState('');

  const navigate = useNavigate();

  useEffect(() => {
    fetchStudents();
    fetchStaff();
  }, []);

  const fetchStudents = async () => {
    try {
      const response = await api.get('/registrations')
      setStudents(response.data.data);
    } catch (error) {
      console.error('Error fetching students:', error);
    }
  };

  const fetchStaff = async () => {
    try {
      const staffRes = await api.get('/staff/all');
      setStaffList(staffRes.data.staff || []);
    } catch (error) {
      console.error('Error fetching staff:', error);
    }
  };

  // Filter staff: Technical staff (role === 'staff') and Team Leads (role === 'teamlead')
  const filteredStaff = staffList.filter(staff =>
    (staff.role === 'staff' || staff.role === 'teamlead') &&
    (staff.name?.toLowerCase().includes(staffSearchTerm.toLowerCase()) ||
      staff.email?.toLowerCase().includes(staffSearchTerm.toLowerCase()))
  );

  // Staff assignment functions
  const assignstaff = (student) => {
    setCurrentStudentForStaff(student);
    const existingStaffIds = [];
    if (student?.assignedStaff && Array.isArray(student.assignedStaff)) {
      student.assignedStaff.forEach(s => {
        let id = null;
        if (s && typeof s.staffId === 'object' && s.staffId !== null) {
          id = (s.staffId._id || s.staffId.id || '').toString();
        } else if (s && s.staffId) {
          id = s.staffId.toString();
        } else if (s && typeof s === 'object' && s._id) {
          id = s._id.toString();
        } else if (typeof s === 'string') {
          id = s;
        }

        if (id) {
          existingStaffIds.push(id);
        } else if (s && s.staffName) {
          const matched = staffList.find(st => st.name?.toLowerCase() === s.staffName.toLowerCase());
          if (matched && matched._id) {
            existingStaffIds.push(matched._id.toString());
          }
        }
      });
    }
    setSelectedStaff([...new Set(existingStaffIds)]);
    setStaffSearchTerm('');
    setShowStaffModal(true);
  };

  const handleStaffSelection = (staffId) => {
    setSelectedStaff(prev => {
      if (prev.includes(staffId)) {
        return prev.filter(id => id !== staffId);
      } else {
        return [...prev, staffId];
      }
    });
  };

  const handleAssignStaff = async () => {
    if (!currentStudentForStaff || selectedStaff.length === 0) {
      alert('Please select at least one staff member');
      return;
    }

    try {
      const assignmentData = {
        studentId: currentStudentForStaff._id,
        staffIds: selectedStaff
      };
      console.log(assignmentData, 'asssssssss');

      const response = await api.post('/registrations/assign-staff', assignmentData);

      console.log('Staff assigned successfully:', response.data);
      alert('Staff assigned successfully!');

      setShowStaffModal(false);
      setSelectedStaff([]);
      setCurrentStudentForStaff(null);
      setStaffSearchTerm('');

      fetchStudents();

    } catch (error) {
      console.error('Error assigning staff:', error);
      alert('Error assigning staff. Please try again.');
    }
  };

  // Filter students based on multi-field search and prominent category tabs
  const filteredStudents = students.filter(student => {
    const term = searchTerm.toLowerCase().trim();

    const matchesSearch = !term ||
      student.name?.toLowerCase().includes(term) ||
      student.leaderName?.toLowerCase().includes(term) ||
      student.groupMembers?.some(m => m.name?.toLowerCase().includes(term)) ||
      student.projectName?.toLowerCase().includes(term) ||
      student.college?.toLowerCase().includes(term) ||
      student.phone?.toLowerCase().includes(term) ||
      student.phoneNumber?.toLowerCase().includes(term) ||
      student.pcategory?.toLowerCase().includes(term) ||
      student.department?.toLowerCase().includes(term) ||
      student.qualification?.toLowerCase().includes(term) ||
      student.course?.toLowerCase().includes(term) ||
      student.technology?.toLowerCase().includes(term) ||
      student.technologyPreferred?.toLowerCase().includes(term) ||
      student.modeOfCourse?.toLowerCase().includes(term) ||
      student.category?.toLowerCase().includes(term) ||
      student.formId?.toLowerCase().includes(term) ||
      student.groupNo?.toLowerCase().includes(term);

    const matchesEnrollment =
      enrollmentFilter === 'all' ||
      student.category?.toLowerCase() === enrollmentFilter.toLowerCase() ||
      (enrollmentFilter === 'academic internship' && (student.category?.toLowerCase() === 'academic' || student.category?.toLowerCase() === 'academic internship'));

    const matchesPcategory =
      pcategoryFilter === 'all' ||
      enrollmentFilter !== 'project' ||
      (student.pcategory && student.pcategory.toLowerCase() === pcategoryFilter.toLowerCase());

    const pct = student.completionPercentage || 0;
    const matchesProgress =
      progressFilter === 'all' ||
      (progressFilter === '0-25' && pct >= 0 && pct < 25) ||
      (progressFilter === '25-75' && pct >= 25 && pct < 75) ||
      (progressFilter === '75-99' && pct >= 75 && pct < 100) ||
      (progressFilter === '100' && pct === 100);

    const matchesDelivered =
      deliveredFilter === 'all' ||
      (deliveredFilter === 'delivered' && student.isDelivered === true) ||
      (deliveredFilter === 'not-delivered' && !student.isDelivered);

    return matchesSearch && matchesEnrollment && matchesPcategory && matchesProgress && matchesDelivered;
  });

  const handleViewDetails = (student) => {
    setSelectedStudentForDetails(student);
    setShowDetailsModal(true);
  };


  // Mobile Card View
  const MobileStudentCard = ({ student }) => {
    const isDropped = student.projectStatus === 'dropped';
    const isProject = student.category === 'project';
    const hasValidName = isProject ? !!student.projectName : !!student.name;
    const bgColor = isDropped ? 'rgba(220, 53, 69, 0.15)' : '';

    return (
      <Card
        className="text-white mb-2 border-secondary overflow-hidden"
        style={{
          cursor: 'pointer',
          backgroundColor: bgColor
        }}
        onClick={() => handleViewDetails(student)}
      >
        <Card.Body className="p-2 p-sm-3">
          {/* Header with basic info */}
          <div className="d-flex justify-content-between align-items-start mb-2">
            <div className="d-flex align-items-center flex-grow-1 me-2">
              <div
                className="rounded-circle d-flex align-items-center justify-content-center me-2 flex-shrink-0"
                style={{
                  width: '36px',
                  height: '36px',
                  background: 'rgba(255,255,255,0.1)',
                  fontSize: '0.875rem'
                }}
              >
                <i className="bi bi-person-fill"></i>
              </div>
              <div className="min-w-0 flex-grow-1">
                <h6 className="mb-0 fw-bold text-truncate small">
                  {isProject ? (student.projectName || student.name || "N/A") : (student.name || "N/A")}
                </h6>
                {student.category === 'project' && (
                  <small className="text-light opacity-75 text-truncate d-block" style={{ fontSize: '0.7rem' }}>
                    Lead: {student.groupMembers?.[0]?.name || "N/A"}
                  </small>
                )}
                {student.assignedStaff && student.assignedStaff.length > 0 && (
                  <small className="text-info text-truncate d-block" style={{ fontSize: '0.7rem' }}>
                    Assigned: {student.assignedStaff.map(s => s.staffName).join(', ')}
                  </small>
                )}
                <small className="d-block text-truncate fw-bold" style={{ fontSize: '0.75rem', color: (student.paymentStatus === 'completed' || student.paymentStatus === 'paid') ? '#22c55e' : '#e879f9' }}>
                  {student.groupNo || student.formId}
                </small>

              </div>
            </div>
            {/* <span
              className={`badge ${student.category === 'project' ? 'bg-warning text-dark' : 'bg-primary'} flex-shrink-0`}
              style={{ fontSize: '0.65rem' }}
            >
              {student.category?.toUpperCase()}
            </span> */}
          </div>

          {/* Course/Project Info */}
          <div className="mb-2">
            <small className="text-light opacity-75 d-block" style={{ fontSize: '0.7rem' }}>
              {student.category === 'project' ? 'Technology' : 'Technology'}:
            </small>
            <div className="fw-bold text-truncate" style={{ fontSize: '0.8rem' }}>
              {student.category === 'project' ? student.technology : student.course}
            </div>
          </div>

          {/* Institute & College */}
          <div className="row g-1 mb-2">
            <Col xs={6}>
              <small className="text-light opacity-75 d-block" style={{ fontSize: '0.7rem' }}>Institute</small>
              <div className="text-truncate text-uppercase" style={{ fontSize: '0.75rem' }}>{student.institution}</div>
            </Col>
            <Col xs={6}>
              <small className="text-light opacity-75 d-block" style={{ fontSize: '0.7rem' }}>{student.college ? 'College' : 'Qualification'}</small>
              <div className="text-truncate" style={{ fontSize: '0.75rem' }}>{student.college || student.qualification || 'N/A'}</div>
            </Col>
          </div>

          {/* Date & Mode */}
          <div className="row g-1 mb-2">
            <Col xs={6}>
              <small className="text-light opacity-75 d-block" style={{ fontSize: '0.7rem' }}>Mode</small>
              <div className="text-uppercase" style={{ fontSize: '0.75rem' }}>{student.modeOfCourse}</div>
            </Col>

            <Col xs={6}>
              <small className="text-light opacity-75 d-block" style={{ fontSize: '0.7rem' }}>Progress</small>
              <div style={{ fontSize: '0.75rem' }} className="fw-semibold">
                {student.completionPercentage || 0}%
              </div>
            </Col>
            <Col xs={12} className="mt-2 text-info">
              <small className="text-light opacity-75 d-block" style={{ fontSize: '0.7rem' }}>Latest Update</small>
              <div className="text-truncate" style={{ fontSize: '0.75rem' }}>
                {student.progressHistory && student.progressHistory.length > 0
                  ? student.progressHistory[student.progressHistory.length - 1].message
                  : "No updates yet"}
              </div>
            </Col>
          </div>

          {/* Actions - Only View and Assign */}
          <div className="d-flex gap-1" onClick={(e) => e.stopPropagation()}>
            <Button
              variant="outline-info"
              size="sm"
              onClick={() => handleViewDetails(student)}
              className="flex-fill d-flex align-items-center justify-content-center gap-1"
              style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem' }}
            >
              <i className="bi bi-eye"></i>
              <span className="d-none d-xs-inline">View</span>
            </Button>
            <Button
              variant="outline-warning"
              size="sm"
              onClick={() => assignstaff(student)}
              className="flex-fill d-flex align-items-center justify-content-center gap-1"
              style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem' }}
              disabled={isDropped}
            >
              <i className="bi bi-person-plus"></i>
              <span className="d-none d-xs-inline">Assign</span>
            </Button>
          </div>
        </Card.Body>
      </Card>
    );
  };

  // Desktop Table Row
  const DesktopTableRow = ({ student }) => {
    const isDropped = student.projectStatus === 'dropped';
    const isProject = student.category === 'project';
    const bgColor = isDropped ? 'rgba(220, 53, 69, 0.15)' : '';

    if (enrollmentFilter === 'project') {
      const leaderPhone = student.groupMembers?.[0]?.phone || student.phone || student.phoneNumber || 'N/A';
      return (
        <tr
          className="align-middle cursor-pointer"
          style={{ cursor: 'pointer', ...(bgColor ? { backgroundColor: bgColor, '--bs-table-bg': bgColor } : {}) }}
          onClick={() => handleViewDetails(student)}
        >
          <td style={{ borderColor: 'rgba(255,255,255,0.1)' }} className="d-none d-lg-table-cell">
            {student.isDelivered ? (
              <span className="badge bg-success text-white font-monospace fw-bold px-2 py-1 shadow-sm d-inline-flex align-items-center gap-1" style={{ fontSize: '0.75rem' }} title="Project Delivered">
                {/* <i className="bi bi-box-seam-fill me-0.5"></i> */}
                {student.groupNo || student.formId}
                {/* <i className="bi bi-patch-check-fill ms-0.5"></i> */}
              </span>
            ) : (
              <code className="small" style={{ color: (student.paymentStatus === 'completed' || student.paymentStatus === 'paid') ? '#22c55e' : '#e879f9', fontWeight: 'bold' }}>
                {student.groupNo || student.formId}
              </code>
            )}
          </td>
          <td style={{ borderColor: 'rgba(255,255,255,0.1)' }}>
            <div className="fw-bold text-truncate small text-warning" style={{ maxWidth: '140px' }}>{student.projectName || "N/A"}</div>
            <small className="text-light opacity-75 d-block text-truncate" style={{ fontSize: '0.7rem', maxWidth: '140px' }}>
              Lead: {student.groupMembers?.[0]?.name || student.leaderName || "N/A"}
            </small>
            {student.assignedStaff && student.assignedStaff.length > 0 && (
              <small className="text-info d-block text-truncate" style={{ fontSize: '0.7rem', maxWidth: '140px' }}>
                Assigned: {student.assignedStaff.map(s => s.staffName).join(', ')}
              </small>
            )}
          </td>
          <td style={{ borderColor: 'rgba(255,255,255,0.1)' }} className="d-none d-lg-table-cell">
            <div className="text-truncate" style={{ maxWidth: '120px' }}>{student.college || "N/A"}</div>
          </td>
          <td style={{ borderColor: 'rgba(255,255,255,0.1)' }} className="d-none d-md-table-cell">
            <div className="text-truncate small opacity-90" style={{ maxWidth: '120px' }} title={student.department || student.qualification || student.course || "N/A"}>
              {student.department || student.qualification || student.course || "N/A"}
            </div>
          </td>
          <td style={{ borderColor: 'rgba(255,255,255,0.1)' }} className="d-none d-md-table-cell">
            <small className="text-light opacity-90">{leaderPhone}</small>
          </td>
          <td style={{ borderColor: 'rgba(255,255,255,0.1)' }} className="d-none d-xl-table-cell">
            <span className="small text-uppercase">{student.modeOfCourse || 'N/A'}</span>
          </td>
          <td style={{ borderColor: 'rgba(255,255,255,0.1)' }}>
            <div className="text-truncate small" style={{ maxWidth: '110px' }}>{student.technology || 'N/A'}</div>
          </td>
          <td style={{ borderColor: 'rgba(255,255,255,0.1)' }} className="d-none d-sm-table-cell">
            {student.pcategory ? (
              <span className="badge bg-info text-dark fw-bold" style={{ fontSize: '0.75rem' }}>{student.pcategory.toUpperCase()}</span>
            ) : (
              <span className="text-light opacity-50 small">—</span>
            )}
          </td>
          {/* Student Status */}
          <td style={{ borderColor: 'rgba(255,255,255,0.1)' }}>
            <div className="d-flex align-items-center gap-1">
              <span className={`badge ${student.completionPercentage === 100 ? 'bg-success text-white' : 'bg-warning text-dark'}`} style={{ fontSize: '0.725rem' }}>{student.completionPercentage || 0}%</span>
            </div>
            <small className="text-light opacity-75 d-block text-truncate mt-0.5" style={{ fontSize: '0.7rem', maxWidth: '130px' }} title={student.progressHistory?.slice(-1)[0]?.message || 'No student update'}>
              {student.progressHistory && student.progressHistory.length > 0
                ? student.progressHistory[student.progressHistory.length - 1].message
                : "No student update"}
            </small>
          </td>

          {/* Staff Status */}
          <td style={{ borderColor: 'rgba(255,255,255,0.1)' }} className="d-none d-lg-table-cell">
            <div className="d-flex align-items-center gap-1">
              <span className={`badge ${student.staffCompletionPercentage === 100 ? 'bg-success text-white' : 'bg-info text-dark'}`} style={{ fontSize: '0.725rem' }}>{student.staffCompletionPercentage || 0}%</span>
            </div>
            <small className="text-info opacity-90 d-block text-truncate mt-0.5" style={{ fontSize: '0.7rem', maxWidth: '130px' }} title={student.staffProgressHistory?.slice(-1)[0]?.message || 'No staff update'}>
              {student.staffProgressHistory && student.staffProgressHistory.length > 0
                ? student.staffProgressHistory[student.staffProgressHistory.length - 1].message
                : "No staff update"}
            </small>
          </td>


          <td style={{ borderColor: 'rgba(255,255,255,0.1)' }} onClick={(e) => e.stopPropagation()}>
            <div className="d-flex gap-1 flex-nowrap">
              <Button variant="outline-info" size="sm" onClick={() => handleViewDetails(student)} title="View Details" style={{ width: '30px', height: '30px', padding: 0 }} className="d-flex align-items-center justify-content-center">
                <i className="bi bi-eye"></i>
              </Button>
              <Button variant="outline-primary" size="sm" onClick={() => handleOpenEditModal(student)} title="Edit Project Details" style={{ width: '30px', height: '30px', padding: 0 }} className="d-flex align-items-center justify-content-center">
                <i className="bi bi-pencil"></i>
              </Button>
              <Button variant="outline-warning" size="sm" onClick={() => assignstaff(student)} title="Assign Staff" style={{ width: '30px', height: '30px', padding: 0 }} className="d-flex align-items-center justify-content-center" disabled={isDropped}>
                <i className="bi bi-person-plus"></i>
              </Button>
            </div>
          </td>
        </tr>
      );
    }

    if (enrollmentFilter === 'internship') {
      return (
        <tr
          className="align-middle cursor-pointer"
          style={{ cursor: 'pointer', ...(bgColor ? { backgroundColor: bgColor, '--bs-table-bg': bgColor } : {}) }}
          onClick={() => handleViewDetails(student)}
        >
          <td style={{ borderColor: 'rgba(255,255,255,0.1)' }} className="d-none d-lg-table-cell">
            {student.isDelivered ? (
              <span className="badge bg-success text-white font-monospace fw-bold px-2 py-1 shadow-sm d-inline-flex align-items-center gap-1" style={{ fontSize: '0.75rem' }} title="Completed">
                <i className="bi bi-patch-check-fill me-0.5"></i>
                {student.formId}
              </span>
            ) : (
              <code className="small" style={{ color: (student.paymentStatus === 'completed' || student.paymentStatus === 'paid') ? '#22c55e' : '#e879f9', fontWeight: 'bold' }}>
                {student.formId}
              </code>
            )}
          </td>
          <td style={{ borderColor: 'rgba(255,255,255,0.1)' }}>
            <div className="fw-bold text-truncate small text-primary" style={{ maxWidth: '140px' }}>{student.name || "N/A"}</div>
            {student.assignedStaff && student.assignedStaff.length > 0 && (
              <small className="text-info d-block text-truncate" style={{ fontSize: '0.7rem', maxWidth: '140px' }}>
                Assigned: {student.assignedStaff.map(s => s.staffName).join(', ')}
              </small>
            )}
          </td>
          <td style={{ borderColor: 'rgba(255,255,255,0.1)' }} className="d-none d-md-table-cell">
            <div className="text-truncate small opacity-90" style={{ maxWidth: '120px' }} title={student.department || student.qualification || student.course || "N/A"}>
              {student.department || student.qualification || student.course || "N/A"}
            </div>
          </td>
          <td style={{ borderColor: 'rgba(255,255,255,0.1)' }} className="d-none d-md-table-cell">
            <small className="text-light opacity-90">{student.phone || student.phoneNumber || 'N/A'}</small>
          </td>
          <td style={{ borderColor: 'rgba(255,255,255,0.1)' }} className="d-none d-sm-table-cell">
            <span className="badge bg-primary small">{student.category?.toUpperCase()}</span>
          </td>
          <td style={{ borderColor: 'rgba(255,255,255,0.1)' }} className="d-none d-sm-table-cell">
            <span className="small text-light opacity-90">
              {student.dateOfJoining ? new Date(student.dateOfJoining).toLocaleDateString('en-GB') : (student.createdAt ? new Date(student.createdAt).toLocaleDateString('en-GB') : 'N/A')}
            </span>
          </td>
          <td style={{ borderColor: 'rgba(255,255,255,0.1)' }} onClick={(e) => e.stopPropagation()}>
            <div className="d-flex gap-1 flex-nowrap">
              <Button variant="outline-info" size="sm" onClick={() => handleViewDetails(student)} title="View Details" style={{ width: '30px', height: '30px', padding: 0 }} className="d-flex align-items-center justify-content-center">
                <i className="bi bi-eye"></i>
              </Button>
              <Button variant="outline-primary" size="sm" onClick={() => handleOpenEditModal(student)} title="Edit Student Details" style={{ width: '30px', height: '30px', padding: 0 }} className="d-flex align-items-center justify-content-center">
                <i className="bi bi-pencil"></i>
              </Button>
              <Button variant="outline-warning" size="sm" onClick={() => assignstaff(student)} title="Assign Staff" style={{ width: '30px', height: '30px', padding: 0 }} className="d-flex align-items-center justify-content-center" disabled={isDropped}>
                <i className="bi bi-person-plus"></i>
              </Button>
            </div>
          </td>
        </tr>
      );
    }


    return (
      <tr
        className="align-middle cursor-pointer"
        style={{
          cursor: 'pointer',
          ...(bgColor ? { backgroundColor: bgColor, '--bs-table-bg': bgColor } : {})
        }}
        onClick={() => handleViewDetails(student)}
      >
        <td style={{ borderColor: 'rgba(255,255,255,0.1)' }} className="d-none d-lg-table-cell">
          <code className="small" style={{ color: (student.paymentStatus === 'completed' || student.paymentStatus === 'paid') ? '#22c55e' : '#e879f9', fontWeight: 'bold' }}>
            {student.groupNo || student.formId}
          </code>
        </td>

        <td style={{ borderColor: 'rgba(255,255,255,0.1)' }}>
          <div className="d-flex align-items-center">
            <div className="min-w-0">
              <div className="fw-bold text-truncate small" style={{ maxWidth: '140px' }}>
                {isProject ? (student.projectName || "N/A") : (student.name || "N/A")}
              </div>
              {student.category === 'project' && (
                <small className="text-light opacity-75 d-block text-truncate" style={{ fontSize: '0.7rem', maxWidth: '140px' }}>
                  Lead: {student.groupMembers?.[0]?.name || "N/A"}
                </small>
              )}
              {student.assignedStaff && student.assignedStaff.length > 0 && (
                <small className="text-info d-block text-truncate" style={{ fontSize: '0.7rem', maxWidth: '140px' }}>
                  Assigned: {student.assignedStaff.map(s => s.staffName).join(', ')}
                </small>
              )}
              <small className="text-light opacity-75 d-none d-md-block" style={{ fontSize: '0.7rem' }}>
                {student.regNumber}
              </small>
            </div>
          </div>
        </td>
        <td style={{ borderColor: 'rgba(255,255,255,0.1)' }} className="d-none d-lg-table-cell">
          <div className="text-truncate" style={{ maxWidth: '120px' }}>{student.college || "N/A"}</div>
        </td>
        <td style={{ borderColor: 'rgba(255,255,255,0.1)' }} className="d-none d-md-table-cell">
          <div className="text-truncate small opacity-90" style={{ maxWidth: '120px' }} title={student.department || student.qualification || student.course || "N/A"}>
            {student.department || student.qualification || student.course || "N/A"}
          </div>
        </td>
        <td style={{ borderColor: 'rgba(255,255,255,0.1)' }} className="d-none d-md-table-cell">
          <small className="text-light opacity-90">
            {student.phone || student.phoneNumber || 'N/A'}
          </small>
        </td>
        <td style={{ borderColor: 'rgba(255,255,255,0.1)' }} className="d-none d-xl-table-cell">
          <span className="small text-uppercase">{student.modeOfCourse || 'N/A'}</span>
        </td>
        <td style={{ borderColor: 'rgba(255,255,255,0.1)' }}>
          <div className="text-truncate small" style={{ maxWidth: '110px' }}>
            {student.category === 'project' ? (student.technology || 'N/A') : (student.course || 'N/A')}
          </div>
        </td>
        <td style={{ borderColor: 'rgba(255,255,255,0.1)' }} className="d-none d-sm-table-cell">
          {student.category === 'project' ? (
            student.pcategory ? (
              <span className="badge bg-info text-dark fw-bold" style={{ fontSize: '0.75rem' }}>{student.pcategory.toUpperCase()}</span>
            ) : (
              <span className="badge bg-warning text-dark small">{student.category?.toUpperCase()}</span>
            )
          ) : (
            <span className="badge bg-primary small">{student.category?.toUpperCase()}</span>
          )}
        </td>

        <td style={{ borderColor: 'rgba(255,255,255,0.1)' }} className="d-none d-sm-table-cell">
          <span className="small text-light opacity-90">
            {student.dateOfJoining ? new Date(student.dateOfJoining).toLocaleDateString('en-GB') : (student.createdAt ? new Date(student.createdAt).toLocaleDateString('en-GB') : 'N/A')}
          </span>
        </td>

        <td style={{ borderColor: 'rgba(255,255,255,0.1)' }}>
          <span className="fw-semibold">
            {student.completionPercentage || 0}%
          </span>
        </td>
        <td style={{ borderColor: 'rgba(255,255,255,0.1)' }} className="d-none d-lg-table-cell">
          <div className="text-truncate text-info small" style={{ maxWidth: '130px' }} title={student.progressHistory && student.progressHistory.length > 0 ? student.progressHistory[student.progressHistory.length - 1].message : ""}>
            {student.progressHistory && student.progressHistory.length > 0
              ? student.progressHistory[student.progressHistory.length - 1].message
              : "No updates"}
          </div>
        </td>

        <td style={{ borderColor: 'rgba(255,255,255,0.1)' }} onClick={(e) => e.stopPropagation()}>
          <div className="d-flex gap-1 flex-nowrap">
            <Button
              variant="outline-info"
              size="sm"
              onClick={() => handleViewDetails(student)}
              title="View Details"
              className="d-flex align-items-center justify-content-center"
              style={{ width: '30px', height: '30px', padding: 0 }}
            >
              <i className="bi bi-eye"></i>
            </Button>
            <Button
              variant="outline-primary"
              size="sm"
              onClick={() => handleOpenEditModal(student)}
              title="Edit Student Details"
              className="d-flex align-items-center justify-content-center"
              style={{ width: '30px', height: '30px', padding: 0 }}
            >
              <i className="bi bi-pencil"></i>
            </Button>
            <Button
              variant="outline-warning"
              size="sm"
              onClick={() => assignstaff(student)}
              title="Assign Staff"
              className="d-flex align-items-center justify-content-center"
              style={{ width: '30px', height: '30px', padding: 0 }}
              disabled={isDropped}
            >
              <i className="bi bi-person-plus"></i>
            </Button>
          </div>
        </td>
      </tr>
    );
  };

  return (
    <Container fluid className="px-1 px-sm-2 px-md-3 py-2">
      {/* Header Section */}
      <Row className="mb-2 mb-md-3">
        <Col>
          <div className="d-flex flex-column flex-sm-row justify-content-between align-items-start align-items-sm-center gap-2">
            <div className="text-center text-sm-start">
              <h2 className="text-white mb-1 fs-5 fs-sm-4 fs-md-3">Student Management</h2>
              <p className="text-light mb-0 d-none d-md-block small">Manage student records and enrollment</p>
            </div>
            <div className='d-flex gap-1 w-100 w-sm-auto justify-content-sm-end'>
              <Button
                variant="outline-light"
                className="bg-transparent border-white text-white d-flex align-items-center"
                onClick={fetchStudents}
                size="sm"
              >
                <i className="bi bi-arrow-clockwise pe-1 pe-sm-2"></i>
                <span className="d-none d-sm-inline">Refresh</span>
              </Button>
            </div>
          </div>
        </Col>
      </Row>

      {/* Stats Cards */}
      <Row className="mb-2 mb-md-3 g-1 g-sm-2 g-md-3">
        <Col xs={6} sm={3}>
          <Card className="bg-dark text-white h-100" style={{ border: 'none' }}>
            <Card.Body className="p-2 p-sm-3">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h4 className="mb-0 fs-6 fs-sm-5 fs-md-4">{students.length}</h4>
                  <small className="text-light" style={{ fontSize: '0.75rem' }}>Total Students</small>
                </div>
                <i className="bi bi-people text-primary fs-6 fs-sm-5 fs-md-4"></i>
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col xs={6} sm={3}>
          <Card className="bg-dark text-white h-100" style={{ border: 'none' }}>
            <Card.Body className="p-2 p-sm-3">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h4 className="mb-0 fs-6 fs-sm-5 fs-md-4">
                    {students.filter(s => s.category === 'project').length}
                  </h4>
                  <small className="text-light" style={{ fontSize: '0.75rem' }}>Project Students</small>
                </div>
                <i className="bi bi-folder text-warning fs-6 fs-sm-5 fs-md-4"></i>
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col xs={6} sm={3}>
          <Card className="bg-dark text-white h-100" style={{ border: 'none' }}>
            <Card.Body className="p-2 p-sm-3">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h4 className="mb-0 fs-6 fs-sm-5 fs-md-4">
                    {students.filter(s => s.category === 'internship').length}
                  </h4>
                  <small className="text-light" style={{ fontSize: '0.75rem' }}>Internship Students</small>
                </div>
                <i className="bi bi-briefcase text-info fs-6 fs-sm-5 fs-md-4"></i>
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col xs={6} sm={3}>
          <Card className="bg-dark text-white h-100" style={{ border: 'none' }}>
            <Card.Body className="p-2 p-sm-3">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h4 className="mb-0 fs-6 fs-sm-5 fs-md-4">
                    {new Set(students.map(s => s.college)).size}
                  </h4>
                  <small className="text-light" style={{ fontSize: '0.75rem' }}>Colleges</small>
                </div>
                <i className="bi bi-building text-success fs-6 fs-sm-5 fs-md-4"></i>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Search and Prominent Filter Controls */}
      <Row className="mb-3 g-2 align-items-center">
        <Col xs={12} lg={5}>
          <InputGroup size="sm">
            <Form.Control
              type="text"
              placeholder="Search by student, leader, project, college, phone, dept (BCA/MCA/CS)..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-dark text-white border-secondary"
              style={{ fontSize: '0.875rem', borderRadius: '8px 0 0 8px' }}
            />
            <Button
              variant="outline-secondary"
              className="border-secondary text-white"
              size="sm"
              style={{ borderRadius: '0 8px 8px 0' }}
            >
              <i className="bi bi-search"></i>
            </Button>
          </InputGroup>
        </Col>

        {/* Prominent View Switcher Buttons & CS/EC Filters */}
        <Col xs={12} lg={7}>
          <div className="d-flex flex-wrap gap-2 justify-content-start justify-content-lg-end align-items-center">
            {/* Category Sub-Filter Pills for Projects */}
            {enrollmentFilter === 'project' && (
              <div className="d-flex align-items-center gap-1 p-1 rounded-pill border border-secondary border-opacity-50" style={{ background: 'rgba(30,30,40,0.85)' }}>
                <button
                  type="button"
                  onClick={() => setPcategoryFilter('all')}
                  className={`btn btn-xs rounded-pill fw-semibold border-0 ${pcategoryFilter === 'all' ? 'btn-light text-dark' : 'text-white'}`}
                  style={{ fontSize: '0.75rem', padding: '3px 10px', background: pcategoryFilter === 'all' ? undefined : 'rgba(255,255,255,0.08)' }}
                >
                  All
                </button>
                <button
                  type="button"
                  onClick={() => setPcategoryFilter('cs')}
                  className={`btn btn-xs rounded-pill fw-semibold border-0 ${pcategoryFilter === 'cs' ? 'btn-info text-dark fw-bold' : 'text-white'}`}
                  style={{ fontSize: '0.75rem', padding: '3px 10px', background: pcategoryFilter === 'cs' ? undefined : 'rgba(255,255,255,0.08)' }}
                >
                  💻 CS ({students.filter(s => s.category === 'project' && s.pcategory?.toLowerCase() === 'cs').length})
                </button>
                <button
                  type="button"
                  onClick={() => setPcategoryFilter('ec')}
                  className={`btn btn-xs rounded-pill fw-semibold border-0 ${pcategoryFilter === 'ec' ? 'btn-info text-dark fw-bold' : 'text-white'}`}
                  style={{ fontSize: '0.75rem', padding: '3px 10px', background: pcategoryFilter === 'ec' ? undefined : 'rgba(255,255,255,0.08)' }}
                >
                  ⚡ EC ({students.filter(s => s.category === 'project' && s.pcategory?.toLowerCase() === 'ec').length})
                </button>
              </div>
            )}

            {/* Progress Filter */}
            <div className="d-flex align-items-center gap-1 p-1 rounded-pill border border-secondary border-opacity-50" style={{ background: 'rgba(30,30,40,0.85)' }}>
              <button
                type="button"
                onClick={() => setProgressFilter('all')}
                className={`btn btn-xs rounded-pill fw-semibold border-0 ${progressFilter === 'all' ? 'btn-light text-dark' : 'text-white'}`}
                style={{ fontSize: '0.72rem', padding: '3px 10px', background: progressFilter === 'all' ? undefined : 'rgba(255,255,255,0.08)' }}
                title="All progress"
              >
                📊 All
              </button>
              <button
                type="button"
                onClick={() => setProgressFilter('0-25')}
                className={`btn btn-xs rounded-pill fw-semibold border-0 ${progressFilter === '0-25' ? 'btn-danger text-white' : 'text-white'}`}
                style={{ fontSize: '0.72rem', padding: '3px 10px', background: progressFilter === '0-25' ? undefined : 'rgba(255,255,255,0.08)' }}
                title="0% - 25%"
              >
                0-25%
              </button>
              <button
                type="button"
                onClick={() => setProgressFilter('25-75')}
                className={`btn btn-xs rounded-pill fw-semibold border-0 ${progressFilter === '25-75' ? 'btn-warning text-dark' : 'text-white'}`}
                style={{ fontSize: '0.72rem', padding: '3px 10px', background: progressFilter === '25-75' ? undefined : 'rgba(255,255,255,0.08)' }}
                title="25% - 75%"
              >
                25-75%
              </button>
              <button
                type="button"
                onClick={() => setProgressFilter('75-99')}
                className={`btn btn-xs rounded-pill fw-semibold border-0 ${progressFilter === '75-99' ? 'btn-primary text-white' : 'text-white'}`}
                style={{ fontSize: '0.72rem', padding: '3px 10px', background: progressFilter === '75-99' ? undefined : 'rgba(255,255,255,0.08)' }}
                title="75% - 99%"
              >
                75-99%
              </button>
              <button
                type="button"
                onClick={() => setProgressFilter('100')}
                className={`btn btn-xs rounded-pill fw-semibold border-0 ${progressFilter === '100' ? 'btn-success text-white' : 'text-white'}`}
                style={{ fontSize: '0.72rem', padding: '3px 10px', background: progressFilter === '100' ? undefined : 'rgba(255,255,255,0.08)' }}
                title="100% Complete"
              >
                ✅ 100%
              </button>
            </div>

            {/* Delivered / Completed Filter */}
            <div className="d-flex align-items-center gap-1 p-1 rounded-pill border border-secondary border-opacity-50" style={{ background: 'rgba(30,30,40,0.85)' }}>
              <button
                type="button"
                onClick={() => setDeliveredFilter('all')}
                className={`btn btn-xs rounded-pill fw-semibold border-0 ${deliveredFilter === 'all' ? 'btn-light text-dark' : 'text-white'}`}
                style={{ fontSize: '0.72rem', padding: '3px 10px', background: deliveredFilter === 'all' ? undefined : 'rgba(255,255,255,0.08)' }}
              >
                {enrollmentFilter === 'project' ? '📦' : '📝'} All
              </button>
              <button
                type="button"
                onClick={() => setDeliveredFilter('delivered')}
                className={`btn btn-xs rounded-pill fw-semibold border-0 ${deliveredFilter === 'delivered' ? 'btn-success text-white' : 'text-white'}`}
                style={{ fontSize: '0.72rem', padding: '3px 10px', background: deliveredFilter === 'delivered' ? undefined : 'rgba(255,255,255,0.08)' }}
              >
                {enrollmentFilter === 'project'
                  ? <><i className="bi bi-box-seam-fill me-1"></i>Delivered</>
                  : <><i className="bi bi-patch-check-fill me-1"></i>Completed</>}
              </button>
              <button
                type="button"
                onClick={() => setDeliveredFilter('not-delivered')}
                className={`btn btn-xs rounded-pill fw-semibold border-0 ${deliveredFilter === 'not-delivered' ? 'btn-warning text-dark' : 'text-white'}`}
                style={{ fontSize: '0.72rem', padding: '3px 10px', background: deliveredFilter === 'not-delivered' ? undefined : 'rgba(255,255,255,0.08)' }}
              >
                {enrollmentFilter === 'project'
                  ? <><i className="bi bi-box-seam me-1"></i>Pending</>
                  : <><i className="bi bi-clock me-1"></i>Ongoing</>}
              </button>
            </div>

            <div className="d-flex align-items-center gap-1 p-1 bg-dark rounded-pill border border-secondary border-opacity-50 shadow-sm">
              <button
                type="button"
                onClick={() => { setEnrollmentFilter('project'); setPcategoryFilter('all'); }}
                className={`btn btn-sm rounded-pill px-3 py-1.5 fw-semibold border-0 ${enrollmentFilter === 'project' ? 'btn-warning text-dark shadow-sm' : 'text-white bg-transparent'}`}
                style={{ fontSize: '0.82rem' }}
              >
                <i className="bi bi-folder2-open me-1.5"></i>Projects List ({students.filter(s => s.category === 'project').length})
              </button>
              <button
                type="button"
                onClick={() => { setEnrollmentFilter('internship'); setPcategoryFilter('all'); }}
                className={`btn btn-sm rounded-pill px-3 py-1.5 fw-semibold border-0 ${enrollmentFilter === 'internship' || enrollmentFilter === 'academic internship' ? 'btn-primary text-white shadow-sm' : 'text-white bg-transparent'}`}
                style={{ fontSize: '0.82rem' }}
              >
                <i className="bi bi-mortarboard me-1.5"></i>Internships List ({students.filter(s => s.category === 'internship' || s.category === 'academic internship' || s.category === 'academic').length})
              </button>
              <button
                type="button"
                onClick={() => { setEnrollmentFilter('all'); setPcategoryFilter('all'); }}
                className={`btn btn-sm rounded-pill px-3 py-1.5 fw-semibold border-0 ${enrollmentFilter === 'all' ? 'btn-secondary text-white shadow-sm' : 'text-white'}`}
                style={{ fontSize: '0.82rem', background: enrollmentFilter === 'all' ? undefined : 'rgba(255,255,255,0.06)' }}
              >
                <i className="bi bi-people me-1.5"></i>All ({students.length})
              </button>
            </div>
          </div>
        </Col>
      </Row>

      {/* Students List - Mobile Card View */}
      <div className="d-block d-md-none">
        <Row>
          <Col>
            {filteredStudents.length === 0 ? (
              <div className="text-center py-4">
                <i className="bi bi-people fs-1 text-light opacity-50"></i>
                <h5 className="text-light mt-2 fs-6">No students found</h5>
                <p className="text-light opacity-75 px-3 small">
                  {students.length === 0
                    ? "No students available"
                    : "No students match your search criteria"}
                </p>
              </div>
            ) : (
              <div>
                {filteredStudents.map((student, index) => (
                  <MobileStudentCard key={student._id || student.formId || index} student={student} />
                ))}
              </div>
            )}
          </Col>
        </Row>
      </div>

      {/* Students Table - Desktop View */}
      <div className="d-none d-md-block">
        <Row>
          <Col>
            <Card className="bg-dark text-white" style={{ border: 'none' }}>
              <Card.Body className="p-0">
                {filteredStudents.length === 0 ? (
                  <div className="text-center py-4">
                    <i className="bi bi-people display-1 text-light opacity-50"></i>
                    <h5 className="text-light mt-2">No students found</h5>
                    <p className="text-light opacity-75 small">
                      {students.length === 0
                        ? "No students available"
                        : "No students match your search criteria"}
                    </p>
                  </div>
                ) : (
                  <div className="table-responsive">
                    <Table hover variant="dark" className="mb-0" style={{ border: 'none', fontSize: '0.875rem' }}>
                      <thead style={{ position: 'sticky', top: 0, zIndex: 1 }} className="table-dark">
                        {enrollmentFilter === 'project' ? (
                          <tr>
                            <th className="border-secondary py-2 small d-none d-lg-table-cell">Form ID</th>
                            <th className="border-secondary py-2 small">Project Name</th>
                            <th className="border-secondary py-2 small d-none d-lg-table-cell">College</th>
                            <th className="border-secondary py-2 small d-none d-md-table-cell">Dept / Qual</th>
                            <th className="border-secondary py-2 small d-none d-md-table-cell">Phone</th>
                            <th className="border-secondary py-2 small d-none d-xl-table-cell">Mode</th>
                            <th className="border-secondary py-2 small">Technology</th>
                            <th className="border-secondary py-2 small d-none d-sm-table-cell">Category</th>
                            <th className="border-secondary py-2 small">Student Status</th>
                            <th className="border-secondary py-2 small d-none d-lg-table-cell">Staff Status</th>

                            <th className="border-secondary py-2 small" style={{ width: '120px' }}>Actions</th>
                          </tr>
                        ) : enrollmentFilter === 'internship' ? (
                          <tr>
                            <th className="border-secondary py-2 small d-none d-lg-table-cell">Form ID</th>
                            <th className="border-secondary py-2 small">Student Name</th>
                            <th className="border-secondary py-2 small d-none d-md-table-cell">Dept / Qual</th>
                            <th className="border-secondary py-2 small d-none d-md-table-cell">Phone</th>
                            <th className="border-secondary py-2 small d-none d-sm-table-cell">Type</th>
                            <th className="border-secondary py-2 small d-none d-sm-table-cell">Joining Date</th>
                            <th className="border-secondary py-2 small" style={{ width: '120px' }}>Actions</th>
                          </tr>
                        ) : (
                          <tr>
                            <th className="border-secondary py-2 small d-none d-lg-table-cell">Form ID</th>
                            <th className="border-secondary py-2 small">Name / Project</th>
                            <th className="border-secondary py-2 small d-none d-lg-table-cell">College</th>
                            <th className="border-secondary py-2 small d-none d-md-table-cell">Dept / Qual</th>
                            <th className="border-secondary py-2 small d-none d-md-table-cell">Phone</th>
                            <th className="border-secondary py-2 small d-none d-xl-table-cell">Mode</th>
                            <th className="border-secondary py-2 small">Technology</th>
                            <th className="border-secondary py-2 small d-none d-sm-table-cell">Type</th>
                            <th className="border-secondary py-2 small d-none d-sm-table-cell">Joining Date</th>
                            <th className="border-secondary py-2 small">Progress</th>
                            <th className="border-secondary py-2 small d-none d-lg-table-cell">Latest Update</th>
                            <th className="border-secondary py-2 small" style={{ width: '120px' }}>Actions</th>
                          </tr>
                        )}
                      </thead>
                      <tbody>
                        {filteredStudents.map((student, index) => (
                          <DesktopTableRow key={student._id || student.formId || index} student={student} />
                        ))}
                      </tbody>
                    </Table>
                  </div>
                )}
              </Card.Body>
            </Card>
          </Col>
        </Row>
      </div>

      {/* Staff Assignment Modal */}
      <Modal
        show={showStaffModal}
        onHide={() => setShowStaffModal(false)}
        centered
        contentClassName="bg-dark text-white"
        size="lg"
      >
        <Modal.Header closeButton closeVariant="white" className="border-secondary py-2">
          <Modal.Title className="fs-6">
            <i className="bi bi-person-plus me-2"></i>
            Assign Staff to {currentStudentForStaff?.name}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className="bg-dark text-white">
          <div className="mb-3">
            <p className="mb-2">
              <strong>Student:</strong> {currentStudentForStaff?.name} ({currentStudentForStaff?.formId})
            </p>
            <p className="mb-3 text-light opacity-75">
              Select one or more staff members to assign to this student:
            </p>
          </div>

          {/* Staff Search Input */}
          <div className="mb-3">
            <InputGroup size="sm">
              <Form.Control
                type="text"
                placeholder="Search staff by name..."
                value={staffSearchTerm}
                onChange={(e) => setStaffSearchTerm(e.target.value)}
                className="bg-dark text-white border-secondary"
              />
              <Button
                variant="outline-secondary"
                className="border-secondary"
                size="sm"
              >
                <i className="bi bi-search"></i>
              </Button>
            </InputGroup>
          </div>

          <div className="staff-list pe-1" style={{ maxHeight: '380px', overflowY: 'auto', overflowX: 'hidden' }}>
            {filteredStaff.length === 0 ? (
              <div className="text-center py-4">
                <i className="bi bi-people fs-1 text-light opacity-50"></i>
                <p className="text-light mt-2">
                  {staffSearchTerm ? 'No technical staff members match your search' : 'No technical staff members available'}
                </p>
              </div>
            ) : (
              <Row className="g-2 m-0">
                {filteredStaff.map((staff) => {
                  const isSelected = selectedStaff.includes(staff._id);
                  return (
                    <Col xs={12} sm={6} key={staff._id} className="p-1">
                      <div
                        className="p-3 rounded d-flex align-items-center justify-content-between"
                        style={{
                          cursor: 'pointer',
                          transition: 'all 0.2s ease',
                          border: isSelected ? '2px solid #2563eb' : '1px solid #cbd5e1',
                          backgroundColor: isSelected ? 'rgba(37, 99, 235, 0.15)' : 'rgba(255, 255, 255, 0.05)',
                          boxShadow: isSelected ? '0 0 10px rgba(37, 99, 235, 0.3)' : 'none'
                        }}
                        onClick={() => handleStaffSelection(staff._id)}
                      >
                        <div className="d-flex align-items-center gap-2 overflow-hidden me-2">
                          <div
                            className="rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
                            style={{
                              width: '38px',
                              height: '38px',
                              background: isSelected ? '#2563eb' : '#64748b',
                              color: 'white',
                              fontWeight: 'bold'
                            }}
                          >
                            {isSelected ? <i className="bi bi-check-lg fs-5"></i> : (staff.name ? staff.name.charAt(0).toUpperCase() : 'S')}
                          </div>
                          <div className="overflow-hidden">
                            <div className="fw-bold text-truncate small d-flex align-items-center gap-1" style={{ lineHeight: 1.2 }}>
                              <span>{staff.name}</span>
                              {staff.role === 'teamlead' && (
                                <Badge bg="warning" text="dark" style={{ fontSize: '0.6rem' }}>TL</Badge>
                              )}
                            </div>
                            <small className="text-muted text-truncate d-block" style={{ fontSize: '0.725rem' }}>
                              {staff.role === 'teamlead' ? 'Team Lead' : 'Staff'} • {staff.email}
                            </small>
                          </div>
                        </div>

                        <div className="d-flex align-items-center">
                          {isSelected ? (
                            <span className="badge bg-primary d-flex align-items-center gap-1 px-2 py-1" style={{ fontSize: '0.75rem' }}>
                              <i className="bi bi-check-circle-fill"></i> Selected
                            </span>
                          ) : (
                            <i className="bi bi-circle text-muted fs-5"></i>
                          )}
                        </div>
                      </div>
                    </Col>
                  );
                })}
              </Row>
            )}
          </div>

          {selectedStaff.length > 0 && (
            <div className="mt-3 p-3 bg-secondary bg-opacity-25 rounded">
              <strong>Selected Staff ({selectedStaff.length}):</strong>
              <div className="mt-1">
                {staffList
                  .filter(staff => selectedStaff.includes(staff._id))
                  .map(staff => (
                    <span key={staff._id} className="badge bg-primary me-1">
                      {staff.name}
                    </span>
                  ))
                }
              </div>
            </div>
          )}
        </Modal.Body>
        <Modal.Footer className="border-secondary">
          <Button variant="secondary" size="sm" onClick={() => setShowStaffModal(false)}>
            Cancel
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handleAssignStaff}
            disabled={selectedStaff.length === 0}
          >
            Assign Selected Staff ({selectedStaff.length})
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Edit Student / Project Details Modal */}
      <Modal show={showEditModal} onHide={() => setShowEditModal(false)} centered className="text-white">
        <Modal.Header closeButton className="bg-dark text-white border-secondary">
          <Modal.Title className="fs-6 fw-bold">
            <i className="bi bi-pencil-square me-2 text-warning"></i>Update Project Details
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className="bg-dark text-white">
          <Form>
            <Form.Group className="mb-3">
              <Form.Label className="small text-secondary fw-semibold">Project Name</Form.Label>
              <Form.Control
                type="text"
                value={editFormData.projectName}
                onChange={(e) => setEditFormData({ ...editFormData, projectName: e.target.value })}
                placeholder="Enter project name"
                className="bg-secondary bg-opacity-25 text-white border-secondary"
              />
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label className="small text-secondary fw-semibold">Technology</Form.Label>
              <Form.Control
                type="text"
                value={editFormData.technology}
                onChange={(e) => setEditFormData({ ...editFormData, technology: e.target.value })}
                placeholder="Enter technology (e.g. MERN, Python, Flutter)"
                className="bg-secondary bg-opacity-25 text-white border-secondary"
              />
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label className="small text-secondary fw-semibold">Project Description</Form.Label>
              <Form.Control
                as="textarea"
                rows={3}
                value={editFormData.description}
                onChange={(e) => setEditFormData({ ...editFormData, description: e.target.value })}
                placeholder="Enter project overview or description"
                className="bg-secondary bg-opacity-25 text-white border-secondary"
              />
            </Form.Group>

            {/* Delivered / Completed Toggle — all categories */}
            <Form.Group className="mb-2">
              {(() => {
                const paymentLower = (editFormData.paymentStatus || '').toLowerCase().trim();
                const isPaymentDone = paymentLower === 'completed' || paymentLower === 'paid';
                const isProject = editFormData.category === 'project';
                const isBlocked = isProject && !isPaymentDone;


                return (
                  <>
                    <div
                      className={`d-flex align-items-center justify-content-between p-3 rounded border ${
                        isBlocked
                          ? 'border-danger bg-danger bg-opacity-10'
                          : editFormData.isDelivered
                            ? 'border-success bg-success bg-opacity-10'
                            : 'border-secondary bg-secondary bg-opacity-10'
                      }`}
                      style={{ cursor: isBlocked ? 'not-allowed' : 'pointer', userSelect: 'none', opacity: isBlocked ? 0.7 : 1 }}
                      onClick={() => {
                        if (!isBlocked) setEditFormData({ ...editFormData, isDelivered: !editFormData.isDelivered });
                      }}
                    >
                      <div className="d-flex align-items-center gap-2">
                        <i className={`bi ${
                          isBlocked
                            ? 'bi-lock-fill text-danger'
                            : editFormData.isDelivered
                              ? (isProject ? 'bi-box-seam-fill' : 'bi-patch-check-fill')
                              : (isProject ? 'bi-box-seam' : 'bi-clock')
                        } ${isBlocked ? '' : editFormData.isDelivered ? 'text-success' : 'text-secondary'} fs-5`}></i>
                        <div>
                          <div className="fw-semibold small">
                            {isBlocked
                              ? 'Payment Not Completed'
                              : editFormData.isDelivered
                                ? (isProject ? 'Project Delivered 🚚' : 'Internship Completed ✅')
                                : (isProject ? 'Not Delivered' : 'Not Completed')}
                          </div>
                          <div className={`${isBlocked ? 'text-danger' : 'text-light'} opacity-75`} style={{ fontSize: '0.72rem' }}>
                            {isBlocked
                              ? 'Complete payment before marking as delivered'
                              : isProject ? 'Click to toggle delivery status' : 'Click to mark internship as completed'}
                          </div>
                        </div>
                      </div>
                      <div
                        className={`rounded-pill border ${
                          isBlocked
                            ? 'bg-secondary bg-opacity-25 border-danger'
                            : editFormData.isDelivered
                              ? 'bg-success border-success'
                              : 'bg-secondary bg-opacity-25 border-secondary'
                        }`}
                        style={{ width: '44px', height: '24px', position: 'relative', transition: 'all 0.2s' }}
                      >
                        <div
                          className="bg-white rounded-circle"
                          style={{
                            width: '18px', height: '18px',
                            position: 'absolute', top: '3px',
                            left: (!isBlocked && editFormData.isDelivered) ? '23px' : '3px',
                            transition: 'left 0.2s'
                          }}
                        />
                      </div>
                    </div>
                  </>
                );
              })()}
            </Form.Group>
          </Form>

        </Modal.Body>
        <Modal.Footer className="bg-dark text-white border-secondary">
          <Button variant="secondary" size="sm" onClick={() => setShowEditModal(false)}>
            Cancel
          </Button>
          <Button variant="primary" size="sm" onClick={handleSaveEdit}>
            Save Changes
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Student Details Modal */}
      <Modal
        show={showDetailsModal}
        onHide={() => setShowDetailsModal(false)}
        size="xl"
        centered
        scrollable
        contentClassName="bg-dark text-white"
      >
        <Modal.Header closeButton closeVariant="white" className="border-secondary py-3">
          <Modal.Title className="fs-5 fw-bold d-flex align-items-center gap-2">
            <i className="bi bi-person-bounding-box text-info"></i>
            <span>
              {selectedStudentForDetails?.projectName || selectedStudentForDetails?.name || 'Student Details'}
            </span>
            <Badge
              bg={selectedStudentForDetails?.category === 'project' ? 'warning' : 'primary'}
              className="ms-2 fs-7 px-2.5 py-1 text-uppercase text-dark"
            >
              {selectedStudentForDetails?.category || 'Student'}
            </Badge>
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className="bg-dark text-white p-3 p-md-4">
          {selectedStudentForDetails && (() => {
            const student = selectedStudentForDetails;
            const isProject = student.category === 'project';
            return (
              <div className="d-flex flex-column gap-4">
                {/* Section 1: Overview Cards */}
                <Row className="g-3">
                  <Col md={6} lg={3}>
                    <div className="p-3 rounded border border-secondary border-opacity-50 bg-secondary bg-opacity-10">
                      <small className="text-light opacity-75 d-block mb-1">Form ID / Group No</small>
                      <span className="fw-bold text-info fs-6">{student.groupNo || student.formId || 'N/A'}</span>
                    </div>
                  </Col>
                  <Col md={6} lg={3}>
                    <div className="p-3 rounded border border-secondary border-opacity-50 bg-secondary bg-opacity-10">
                      <small className="text-light opacity-75 d-block mb-1">Work Status</small>
                      <Badge bg={student.projectStatus === 'dropped' ? 'danger' : 'success'} className="fs-7 text-uppercase">
                        {student.isDelivered ? (isProject ? 'Delivered' : 'Completed') : (student.projectStatus || 'Active')}
                      </Badge>
                    </div>
                  </Col>
                  <Col md={6} lg={3}>
                    <div className="p-3 rounded border border-secondary border-opacity-50 bg-secondary bg-opacity-10">
                      <small className="text-light opacity-75 d-block mb-1">Payment Status</small>
                      <Badge bg={student.paymentStatus === 'paid' || student.paymentStatus === 'Completed' ? 'success' : 'warning'} className="fs-7 text-uppercase">
                        {student.paymentStatus || 'Pending'}
                      </Badge>
                    </div>
                  </Col>
                  <Col md={6} lg={3}>
                    <div className="p-3 rounded border border-secondary border-opacity-50 bg-secondary bg-opacity-10">
                      <small className="text-light opacity-75 d-block mb-1">Progress Overview</small>
                      <div className="d-flex align-items-center gap-2 mt-1">
                        <span className="badge bg-warning text-dark" title="Student Progress">Student: {student.completionPercentage || 0}%</span>
                        <span className="badge bg-info text-dark" title="Staff Progress">Staff: {student.staffCompletionPercentage || 0}%</span>
                      </div>
                    </div>
                  </Col>
                </Row>



                {/* Section 2: General & Academic Details */}
                <Card className="bg-dark text-white border-secondary">
                  <Card.Header className="border-secondary py-2.5">
                    <h6 className="mb-0 fw-bold text-info">
                      <i className="bi bi-info-circle me-2"></i>General & Academic Details
                    </h6>
                  </Card.Header>
                  <Card.Body>
                    <Row className="g-3">
                      <Col sm={6} md={4}>
                        <small className="text-light opacity-75 d-block">Institution</small>
                        <div className="fw-semibold text-uppercase">{student.institution || 'N/A'}</div>
                      </Col>
                      <Col sm={6} md={4}>
                        <small className="text-light opacity-75 d-block">College / Qualification</small>
                        <div className="fw-semibold">{student.college || student.qualification || 'N/A'}</div>
                      </Col>
                      <Col sm={6} md={4}>
                        <small className="text-light opacity-75 d-block">Department</small>
                        <div className="fw-semibold">{student.department || 'N/A'}</div>
                      </Col>
                      <Col sm={6} md={4}>
                        <small className="text-light opacity-75 d-block">Mode of Course</small>
                        <div className="fw-semibold text-uppercase">{student.modeOfCourse || 'N/A'}</div>
                      </Col>
                      <Col sm={6} md={4}>
                        <small className="text-light opacity-75 d-block">Date of Joining</small>
                        <div className="fw-semibold">
                          {student.dateOfJoining ? new Date(student.dateOfJoining).toLocaleDateString('en-GB') : (student.createdAt ? new Date(student.createdAt).toLocaleDateString('en-GB') : 'N/A')}
                        </div>
                      </Col>
                      <Col sm={6} md={4}>
                        <small className="text-light opacity-75 d-block">Total Fees</small>
                        <div className="fw-semibold text-success">₹{student.fees || 0}</div>
                      </Col>
                      <Col xs={12}>
                        <small className="text-light opacity-75 d-block mb-1">Assigned Staff / Team Leads</small>
                        <div className="d-flex flex-wrap gap-1">
                          {student.assignedStaff && student.assignedStaff.length > 0 ? (
                            student.assignedStaff.map((s, idx) => (
                              <Badge key={idx} bg="info" text="dark" className="px-2.5 py-1">
                                <i className="bi bi-person-fill me-1"></i>{s.staffName}
                              </Badge>
                            ))
                          ) : (
                            <span className="text-muted fst-italic small">Unassigned</span>
                          )}
                        </div>
                      </Col>
                    </Row>

                    {/* Project Specific Info */}
                    {isProject && (
                      <>
                        <hr className="border-secondary my-3" />
                        <h6 className="mb-3 text-warning fw-bold">
                          <i className="bi bi-folder2-open me-2"></i>Project Specifications
                        </h6>
                        <Row className="g-3">
                          <Col sm={6} md={4}>
                            <small className="text-light opacity-75 d-block">Project Name</small>
                            <div className="fw-bold text-warning">{student.projectName || 'N/A'}</div>
                          </Col>
                          <Col sm={6} md={4}>
                            <small className="text-light opacity-75 d-block">Technology Stack</small>
                            <Badge bg="info" text="dark" className="fw-bold">{student.technology || 'N/A'}</Badge>
                          </Col>
                          <Col sm={6} md={4}>
                            <small className="text-light opacity-75 d-block">Project Category</small>
                            <div className="fw-semibold text-uppercase">{student.pcategory || 'CS'}</div>
                          </Col>
                          {student.leaderName && (
                            <Col sm={6} md={4}>
                              <small className="text-light opacity-75 d-block">Group Leader</small>
                              <div className="fw-semibold">{student.leaderName}</div>
                            </Col>
                          )}
                          {student.description && (
                            <Col xs={12}>
                              <small className="text-light opacity-75 d-block">Description</small>
                              <div className="fw-normal small text-slate-300 mt-0.5">{student.description}</div>
                            </Col>
                          )}
                        </Row>
                      </>
                    )}

                    {/* Internship Specific Info */}
                    {!isProject && (
                      <>
                        <hr className="border-secondary my-3" />
                        <h6 className="mb-3 text-primary fw-bold">
                          <i className="bi bi-mortarboard me-2"></i>Internship Specifications
                        </h6>
                        <Row className="g-3">
                          <Col sm={6} md={4}>
                            <small className="text-light opacity-75 d-block">Course / Domain</small>
                            <div className="fw-bold text-primary">{student.course || 'N/A'}</div>
                          </Col>
                          {student.qualification && (
                            <Col sm={6} md={4}>
                              <small className="text-light opacity-75 d-block">Qualification</small>
                              <div className="fw-semibold">{student.qualification}</div>
                            </Col>
                          )}
                          {student.preferredDuration && (
                            <Col sm={6} md={4}>
                              <small className="text-light opacity-75 d-block">Duration</small>
                              <div className="fw-semibold">{student.preferredDuration}</div>
                            </Col>
                          )}
                          {student.semester && (
                            <Col sm={6} md={4}>
                              <small className="text-light opacity-75 d-block">Semester</small>
                              <div className="fw-semibold">{student.semester}</div>
                            </Col>
                          )}
                        </Row>
                      </>
                    )}
                  </Card.Body>
                </Card>

                {/* Section 3: Group Members (For Projects) */}
                {isProject && student.groupMembers && student.groupMembers.length > 0 && (
                  <Card className="bg-dark text-white border-secondary">
                    <Card.Header className="border-secondary py-2.5">
                      <h6 className="mb-0 fw-bold text-warning">
                        <i className="bi bi-people me-2"></i>Group Members ({student.groupMembers.length})
                      </h6>
                    </Card.Header>
                    <Card.Body className="p-0">
                      <div className="table-responsive">
                        <Table hover variant="dark" className="mb-0 small align-middle">
                          <thead>
                            <tr>
                              <th className="border-secondary">Member Name</th>
                              <th className="border-secondary">Email</th>
                              <th className="border-secondary">Phone</th>
                              <th className="border-secondary">Reg Number</th>
                            </tr>
                          </thead>
                          <tbody>
                            {student.groupMembers.map((member, idx) => (
                              <tr key={idx}>
                                <td className="border-secondary fw-semibold">
                                  <i className="bi bi-person me-1 text-info"></i>{member.name}
                                </td>
                                <td className="border-secondary">{member.email || 'N/A'}</td>
                                <td className="border-secondary">{member.phone || member.phoneNumber || 'N/A'}</td>
                                <td className="border-secondary">{member.regNumber || 'N/A'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </Table>
                      </div>
                    </Card.Body>
                  </Card>
                )}

                {/* Section 4: Contact Information */}
                <Card className="bg-dark text-white border-secondary">
                  <Card.Header className="border-secondary py-2.5">
                    <h6 className="mb-0 fw-bold text-success">
                      <i className="bi bi-telephone me-2"></i>Contact Information
                    </h6>
                  </Card.Header>
                  <Card.Body>
                    <Row className="g-3">
                      <Col sm={6}>
                        <small className="text-light opacity-75 d-block">Phone Number</small>
                        <div className="fw-semibold">
                          {student.phone || student.phoneNumber || student.groupMembers?.[0]?.phone || 'N/A'}
                        </div>
                      </Col>
                      <Col sm={6}>
                        <small className="text-light opacity-75 d-block">Email Address</small>
                        <div className="fw-semibold">{student.email || student.groupMembers?.[0]?.email || 'N/A'}</div>
                      </Col>
                      {student.address && (
                        <Col xs={12}>
                          <small className="text-light opacity-75 d-block">Address</small>
                          <div className="fw-normal small">
                            {student.address}
                            {student.city ? `, ${student.city}` : ''}
                            {student.district ? `, ${student.district}` : ''}
                            {student.state ? `, ${student.state}` : ''}
                            {student.pincode ? ` - ${student.pincode}` : ''}
                          </div>
                        </Col>
                      )}
                    </Row>
                  </Card.Body>
                </Card>

                {/* Section 5: Progress History (Student & Staff Accordion) */}
                <Card className="bg-dark text-white border-secondary">
                  <Card.Header className="border-secondary py-2.5 d-flex justify-content-between align-items-center">
                    <h6 className="mb-0 fw-bold text-info">
                      <i className="bi bi-clock-history me-2"></i>Progress History
                    </h6>
                    <div className="d-flex align-items-center gap-2">
                      <Badge bg="info">
                        Student: {student.progressHistory ? student.progressHistory.length : 0}
                      </Badge>
                      <Badge bg="warning" text="dark">
                        Staff: {student.staffProgressHistory ? student.staffProgressHistory.length : 0}
                      </Badge>
                    </div>
                  </Card.Header>
                  <Card.Body className="p-2">
                    <Accordion alwaysOpen className="custom-dark-accordion">
                      {/* Accordion Item 1: Student Progress History */}
                      <Accordion.Item eventKey="0" className="bg-dark text-white border-secondary mb-2">
                        <Accordion.Header>
                          <div className="d-flex justify-content-between align-items-center w-100 me-2">
                            <span className="fw-semibold text-info">
                              <i className="bi bi-person me-2"></i>Student Progress History
                            </span>
                            <div className="d-flex align-items-center gap-2 me-2">
                              <Badge bg={student.completionPercentage === 100 ? "success" : "warning"} className="text-dark fw-bold">
                                {student.completionPercentage || 0}%
                              </Badge>
                              <Badge bg="info">
                                {student.progressHistory ? student.progressHistory.length : 0} Update(s)
                              </Badge>
                            </div>
                          </div>
                        </Accordion.Header>
                        <Accordion.Body className="p-0 bg-dark text-white">
                          {!student.progressHistory || student.progressHistory.length === 0 ? (
                            <div className="text-center py-3 text-muted small">
                              <i className="bi bi-info-circle fs-5 d-block mb-1 opacity-50"></i>
                              No student progress updates recorded yet.
                            </div>
                          ) : (
                            <div className="table-responsive">
                              <Table hover variant="dark" className="mb-0 small align-middle">
                                <thead>
                                  <tr>
                                    <th className="border-secondary">Date & Time</th>
                                    <th className="border-secondary">Progress</th>
                                    <th className="border-secondary">Message</th>
                                    <th className="border-secondary">Updated By</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {student.progressHistory.slice().reverse().map((history, idx) => (
                                    <tr key={idx}>
                                      <td className="border-secondary">
                                        {new Date(history.updatedAt || history.date).toLocaleString('en-GB')}
                                      </td>
                                      <td className="border-secondary">
                                        <Badge bg={history.percentage === 100 ? "success" : "primary"}>
                                          {history.percentage}%
                                        </Badge>
                                      </td>
                                      <td className="border-secondary text-wrap">{history.message}</td>
                                      <td className="border-secondary text-info">{history.updatedBy || "Student"}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </Table>
                            </div>
                          )}
                        </Accordion.Body>
                      </Accordion.Item>

                      {/* Accordion Item 2: Staff Progress History */}
                      <Accordion.Item eventKey="1" className="bg-dark text-white border-secondary">
                        <Accordion.Header>
                          <div className="d-flex justify-content-between align-items-center w-100 me-2">
                            <span className="fw-semibold text-warning">
                              <i className="bi bi-person-workspace me-2"></i>Staff Progress History
                            </span>
                            <div className="d-flex align-items-center gap-2 me-2">
                              <Badge bg={student.staffCompletionPercentage === 100 ? "success" : "info"} className="text-dark fw-bold">
                                {student.staffCompletionPercentage || 0}%
                              </Badge>
                              <Badge bg="warning" text="dark">
                                {student.staffProgressHistory ? student.staffProgressHistory.length : 0} Update(s)
                              </Badge>
                            </div>
                          </div>
                        </Accordion.Header>
                        <Accordion.Body className="p-0 bg-dark text-white">
                          {!student.staffProgressHistory || student.staffProgressHistory.length === 0 ? (
                            <div className="text-center py-3 text-muted small">
                              <i className="bi bi-info-circle fs-5 d-block mb-1 opacity-50"></i>
                              No staff progress updates recorded yet.
                            </div>
                          ) : (
                            <div className="table-responsive">
                              <Table hover variant="dark" className="mb-0 small align-middle">
                                <thead>
                                  <tr>
                                    <th className="border-secondary">Date & Time</th>
                                    <th className="border-secondary">Progress</th>
                                    <th className="border-secondary">Message</th>
                                    <th className="border-secondary">Updated By</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {student.staffProgressHistory.slice().reverse().map((history, idx) => (
                                    <tr key={idx}>
                                      <td className="border-secondary">
                                        {new Date(history.updatedAt || history.date).toLocaleString('en-GB')}
                                      </td>
                                      <td className="border-secondary">
                                        <Badge bg={history.percentage === 100 ? "success" : "info"}>
                                          {history.percentage}%
                                        </Badge>
                                      </td>
                                      <td className="border-secondary text-wrap">{history.message}</td>
                                      <td className="border-secondary text-warning">{history.updatedBy || "Staff"}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </Table>
                            </div>
                          )}
                        </Accordion.Body>
                      </Accordion.Item>
                    </Accordion>
                  </Card.Body>
                </Card>


              </div>
            );
          })()}
        </Modal.Body>
        <Modal.Footer className="border-secondary py-2">
          <Button variant="secondary" size="sm" onClick={() => setShowDetailsModal(false)}>
            Close
          </Button>
        </Modal.Footer>
      </Modal>

    </Container>
  );
};


export default Adminstudent;