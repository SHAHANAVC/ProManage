import React from "react";
import AdminTasks from "../admin/AdminTasks";

/**
 * SuperadminTasks Container Component
 * Delegates to canonical AdminTasks component with SuperAdmin privileges.
 */
function SuperadminTasks({ userData }) {
  return <AdminTasks userData={userData} />;
}

export default SuperadminTasks;