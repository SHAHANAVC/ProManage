import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export const PRESET_CATEGORIES = [
  "Office Rent",
  "Electricity & Utilities",
  "Internet & Telecom",
  "Salaries & Stipends",
  "Office Supplies & Stationery",
  "Refreshments & Pantry",
  "Hardware & IT Equipment",
  "Software & Subscriptions",
  "Marketing & Advertising",
  "Maintenance & Repairs",
  "Travel & Logistics",
  "Miscellaneous / Other",
];

// Format currency into Indian Rupees
export const formatINR = (val) => {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(val || 0);
};

// Format Payment Mode with source account tag (NSIB, TSIB, Other)
export const formatPaymentMethod = (item) => {
  if (!item?.paymentMethod) return "-";
  if (item.paymentMethod === "gpay" && item.gpayAccount) {
    const acc =
      item.gpayAccount === "other"
        ? item.otherAccount
          ? `Other: ${item.otherAccount}`
          : "Other A/C"
        : item.gpayAccount.toUpperCase();
    return `GPAY (${acc})`;
  }
  return item.paymentMethod.toUpperCase();
};

// Export Expenses to Excel
export const exportExpensesToExcel = (expenses) => {
  if (!expenses || expenses.length === 0) {
    alert("No expense records to export");
    return;
  }

  const excelData = expenses.map((exp, idx) => ({
    "Sl No": idx + 1,
    Date: new Date(exp.date).toLocaleDateString("en-IN"),
    Company: exp.company?.toUpperCase(),
    Category: exp.category,
    "Amount (INR)": exp.amount,
    "Payment Mode": formatPaymentMethod(exp),
    Remark: exp.remark || "-",
    "Recorded By": `${exp.createdByName} (${exp.createdByRole})`,
    "Created At": new Date(exp.createdAt).toLocaleString("en-IN"),
  }));

  const worksheet = XLSX.utils.json_to_sheet(excelData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Expenses");
  XLSX.writeFile(
    workbook,
    `ProManage_Expenses_${new Date().toISOString().split("T")[0]}.xlsx`
  );
};

// Export Expenses to PDF
export const exportExpensesToPDF = (expenses, companyFilter = "all") => {
  if (!expenses || expenses.length === 0) {
    alert("No expense records to export");
    return;
  }

  const doc = new jsPDF("landscape");
  doc.setFontSize(16);
  doc.text("ProManage — Operational Expenses Statement", 14, 15);
  doc.setFontSize(10);
  doc.text(
    `Generated on: ${new Date().toLocaleString("en-IN")} | Filter: ${companyFilter.toUpperCase()} | Records: ${expenses.length}`,
    14,
    22
  );

  const tableRows = expenses.map((exp, idx) => [
    idx + 1,
    new Date(exp.date).toLocaleDateString("en-IN"),
    exp.company?.toUpperCase(),
    exp.category,
    `₹ ${exp.amount.toLocaleString("en-IN")}`,
    formatPaymentMethod(exp),
    exp.remark || "-",
    `${exp.createdByName} (${exp.createdByRole})`,
  ]);

  const totalFilteredAmount = expenses.reduce((sum, e) => sum + (e.amount || 0), 0);

  autoTable(doc, {
    head: [
      [
        "#",
        "Date",
        "Company",
        "Category",
        "Amount",
        "Mode",
        "Remark",
        "Recorded By",
      ],
    ],
    body: tableRows,
    foot: [
      [
        "",
        "",
        "",
        "Total Displayed",
        `₹ ${totalFilteredAmount.toLocaleString("en-IN")}`,
        "",
        "",
        "",
      ],
    ],
    startY: 28,
    theme: "striped",
    headStyles: { fillColor: [30, 41, 59] },
    footStyles: { fillColor: [15, 23, 42], fontStyle: "bold" },
    styles: { fontSize: 8 },
  });

  doc.save(`ProManage_Expenses_${new Date().toISOString().split("T")[0]}.pdf`);
};

// Export Combined Cash Flow to Excel
export const exportCashflowToExcel = (cashflowTransactions) => {
  if (!cashflowTransactions || cashflowTransactions.length === 0) {
    alert("No financial records to export");
    return;
  }

  const excelData = cashflowTransactions.map((tx, idx) => ({
    "Sl No": idx + 1,
    Date: new Date(tx.date).toLocaleDateString("en-IN"),
    Flow: tx.type === "income" ? "INCOME (+)" : "EXPENSE (-)",
    Company: tx.company?.toUpperCase(),
    Category: tx.category,
    "Amount (INR)": tx.type === "income" ? tx.amount : -tx.amount,
    "Payment Mode": formatPaymentMethod(tx),
    "Party / Description": tx.partyName ? `${tx.partyName} - ${tx.remark}` : tx.remark || "-",
    "Recorded By": tx.recordedBy,
  }));

  const worksheet = XLSX.utils.json_to_sheet(excelData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Cash_Flow");
  XLSX.writeFile(
    workbook,
    `ProManage_Income_Expense_Statement_${new Date().toISOString().split("T")[0]}.xlsx`
  );
};

// Export Combined Cash Flow to PDF
export const exportCashflowToPDF = (cashflowTransactions, cashflowSummary = {}) => {
  if (!cashflowTransactions || cashflowTransactions.length === 0) {
    alert("No financial records to export");
    return;
  }

  const doc = new jsPDF("landscape");
  doc.setFontSize(16);
  doc.text("ProManage — Income vs Expense Statement", 14, 15);
  doc.setFontSize(9);
  doc.text(
    `Generated: ${new Date().toLocaleString("en-IN")} | Total Revenue: ${formatINR(
      cashflowSummary.totalIncome
    )} | Total Expenses: ${formatINR(cashflowSummary.totalExpense)} | Net Balance: ${formatINR(
      cashflowSummary.netBalance
    )}`,
    14,
    22
  );

  const tableRows = cashflowTransactions.map((tx, idx) => [
    idx + 1,
    new Date(tx.date).toLocaleDateString("en-IN"),
    tx.type === "income" ? "+ INCOME" : "- EXPENSE",
    tx.company?.toUpperCase(),
    tx.category,
    `${tx.type === "income" ? "+" : "-"} ₹ ${tx.amount.toLocaleString("en-IN")}`,
    formatPaymentMethod(tx),
    tx.partyName ? `${tx.partyName} (${tx.remark})` : tx.remark || "-",
    tx.recordedBy,
  ]);

  autoTable(doc, {
    head: [
      [
        "#",
        "Date",
        "Flow",
        "Company",
        "Category",
        "Amount",
        "Mode",
        "Description",
        "Recorded By",
      ],
    ],
    body: tableRows,
    startY: 28,
    theme: "striped",
    headStyles: { fillColor: [30, 41, 59] },
    styles: { fontSize: 8 },
  });

  doc.save(
    `ProManage_Income_Expense_Statement_${new Date().toISOString().split("T")[0]}.pdf`
  );
};
