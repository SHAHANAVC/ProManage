import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import PaginationBar from './PaginationBar';

describe('PaginationBar Component', () => {
  it('renders nothing when totalItems is 0', () => {
    const { container } = render(<PaginationBar totalItems={0} />);
    expect(container.firstChild).toBeNull();
  });

  it('renders entries range and total count correctly', () => {
    render(
      <PaginationBar
        currentPage={1}
        totalPages={5}
        totalItems={50}
        itemsPerPage={10}
        onPageChange={() => {}}
      />
    );

    expect(screen.getByText(/Showing/i)).toBeInTheDocument();
    expect(screen.getAllByText('1')[0]).toBeInTheDocument();
    expect(screen.getByText('10')).toBeInTheDocument();
    expect(screen.getByText('50')).toBeInTheDocument();
  });

  it('calls onPageChange when clicking next and previous buttons', () => {
    const handlePageChange = vi.fn();
    render(
      <PaginationBar
        currentPage={2}
        totalPages={5}
        totalItems={50}
        itemsPerPage={10}
        onPageChange={handlePageChange}
      />
    );

    const prevBtn = screen.getByRole('button', { name: /Prev/i });
    const nextBtn = screen.getByRole('button', { name: /Next/i });

    fireEvent.click(prevBtn);
    expect(handlePageChange).toHaveBeenCalledWith(1);

    fireEvent.click(nextBtn);
    expect(handlePageChange).toHaveBeenCalledWith(3);
  });

  it('disables previous button on first page', () => {
    render(
      <PaginationBar
        currentPage={1}
        totalPages={3}
        totalItems={30}
        itemsPerPage={10}
        onPageChange={() => {}}
      />
    );

    const prevBtn = screen.getByRole('button', { name: /Prev/i });
    expect(prevBtn).toBeDisabled();
  });

  it('disables next button on last page', () => {
    render(
      <PaginationBar
        currentPage={3}
        totalPages={3}
        totalItems={30}
        itemsPerPage={10}
        onPageChange={() => {}}
      />
    );

    const nextBtn = screen.getByRole('button', { name: /Next/i });
    expect(nextBtn).toBeDisabled();
  });
});
