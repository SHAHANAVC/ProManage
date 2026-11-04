import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import CreditManager from './CreditManager';
import api from '../../api';

// Mock API
vi.mock('../../api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    delete: vi.fn(),
  },
}));

describe('CreditManager Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.get.mockImplementation((url) => {
      if (url.includes('/credits/stats/liabilities')) {
        return Promise.resolve({
          data: {
            success: true,
            data: {
              trycode: { totalBorrowed: 100000, totalRepaid: 20000, pendingBalance: 80000, count: 1 },
              nexus: { totalBorrowed: 0, totalRepaid: 0, pendingBalance: 0, count: 0 },
              overall: { totalBorrowed: 100000, totalRepaid: 20000, pendingBalance: 80000, count: 1 },
            },
          },
        });
      }
      if (url.includes('/credits')) {
        return Promise.resolve({
          data: {
            success: true,
            data: [
              {
                _id: 'c1',
                creditId: 'CR26-0001',
                institution: 'trycode',
                lenderName: 'Nikhil',
                lenderContact: '9876543210',
                borrowedAmount: 100000,
                totalRepaid: 20000,
                balance: 80000,
                status: 'partially_repaid',
                paymentMethod: 'gpay',
                gpayAccount: 'tsib',
                receivedDate: '2026-11-04T00:00:00.000Z',
              },
            ],
            pagination: { total: 1, page: 1, limit: 10, totalPages: 1 },
          },
        });
      }
      return Promise.resolve({ data: { success: true } });
    });
  });

  it('renders header, title, and "Record New Loan" button for admin', async () => {
    render(<CreditManager userData={{ role: 'admin' }} />);

    expect(screen.getByText('Liability Ledger')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Record New Loan/i })).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('CR26-0001')).toBeInTheDocument();
      expect(screen.getByText('Nikhil')).toBeInTheDocument();
    });
  });

  it('renders the 3 summary KPI cards with correct amounts', async () => {
    render(<CreditManager userData={{ role: 'admin' }} />);

    await waitFor(() => {
      expect(screen.getAllByText(/Total Borrowed/i).length).toBeGreaterThan(0);
      expect(screen.getAllByText(/Total Repaid/i).length).toBeGreaterThan(0);
      expect(screen.getAllByText(/Current Liability/i).length).toBeGreaterThan(0);
      expect(screen.getAllByText('₹1,00,000').length).toBeGreaterThan(0);
    });
  });

  it('opens the Record New Loan modal on click', async () => {
    render(<CreditManager userData={{ role: 'admin' }} />);

    const newLoanBtn = screen.getByRole('button', { name: /Record New Loan/i });
    fireEvent.click(newLoanBtn);

    expect(screen.getByText(/Record New Loan \/ Borrowing/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/John Doe/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/100000/i)).toBeInTheDocument();
  });

  it('renders actions including Pay Back and Passbook for active loan', async () => {
    render(<CreditManager userData={{ role: 'admin' }} />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Pay Back/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Passbook/i })).toBeInTheDocument();
    });
  });
});
