import React from 'react';
import { Button, Form } from 'react-bootstrap';

const PaginationBar = ({ 
  currentPage = 1, 
  totalPages = 1, 
  totalItems = 0, 
  itemsPerPage = 10, 
  onPageChange, 
  onItemsPerPageChange 
}) => {
  if (totalItems <= 0) return null;

  const startItem = (currentPage - 1) * itemsPerPage + 1;
  const endItem = Math.min(currentPage * itemsPerPage, totalItems);

  // Generate page numbers array with ellipsis for clean view
  const getPageNumbers = () => {
    const pages = [];
    const maxVisiblePages = 5;

    if (totalPages <= maxVisiblePages) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      if (currentPage > 3) pages.push('...');

      const start = Math.max(2, currentPage - 1);
      const end = Math.min(totalPages - 1, currentPage + 1);

      for (let i = start; i <= end; i++) {
        if (!pages.includes(i)) pages.push(i);
      }

      if (currentPage < totalPages - 2) pages.push('...');
      if (!pages.includes(totalPages)) pages.push(totalPages);
    }
    return pages;
  };

  return (
    <div className="d-flex flex-column flex-md-row justify-content-between align-items-center gap-2.5 py-3 px-1 w-100" style={{ maxWidth: '100%', overflowX: 'hidden' }}>
      {/* Items count & page size select */}
      <div className="d-flex flex-wrap align-items-center justify-content-center justify-content-md-start gap-2 text-muted small text-center text-md-start">
        <span>
          Showing <strong>{startItem}</strong>-<strong>{endItem}</strong> of <strong>{totalItems}</strong> entries
        </span>
        {onItemsPerPageChange && (
          <div className="d-flex align-items-center gap-1">
            <span>Per page:</span>
            <Form.Select 
              size="sm" 
              value={itemsPerPage} 
              onChange={(e) => onItemsPerPageChange(Number(e.target.value))}
              style={{ width: '65px', borderRadius: '6px', fontSize: '0.78rem', padding: '2px 6px' }}
              className="bg-dark text-white border-secondary"
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </Form.Select>
          </div>
        )}
      </div>

      {/* Page Navigation Buttons */}
      <div className="d-flex flex-wrap align-items-center justify-content-center gap-1">
        <Button
          variant="outline-secondary"
          size="sm"
          disabled={currentPage === 1}
          onClick={() => onPageChange(currentPage - 1)}
          style={{ borderRadius: '6px', padding: '3px 8px', fontSize: '0.75rem' }}
          className="border-secondary text-white"
        >
          Prev
        </Button>

        {getPageNumbers().map((page, index) => (
          typeof page === 'number' ? (
            <Button
              key={index}
              variant={currentPage === page ? 'primary' : 'outline-secondary'}
              size="sm"
              onClick={() => onPageChange(page)}
              style={{
                borderRadius: '6px',
                minWidth: '28px',
                padding: '3px 6px',
                fontSize: '0.75rem',
                fontWeight: currentPage === page ? 'bold' : 'normal'
              }}
              className={currentPage === page ? '' : 'border-secondary text-white'}
            >
              {page}
            </Button>
          ) : (
            <span key={index} className="px-0.5 text-muted small">...</span>
          )
        ))}

        <Button
          variant="outline-secondary"
          size="sm"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(currentPage + 1)}
          style={{ borderRadius: '6px', padding: '3px 8px', fontSize: '0.75rem' }}
          className="border-secondary text-white"
        >
          Next
        </Button>
      </div>
    </div>
  );
};

export default PaginationBar;
