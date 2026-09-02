import React from "react";
import Adminstudent from "../admin/Adminstudent";

/**
 * SuperadminStudent Container Component
 * Delegates to canonical Adminstudent component with SuperAdmin privileges.
 */
const SuperadminStudent = (props) => {
  return <Adminstudent {...props} />;
};

export default SuperadminStudent;