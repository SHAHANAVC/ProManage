import { describe, it, expect } from 'vitest';
import { getStudentPaymentPercentage } from './Adminstudent';

describe('Payment Percentage Calculation & Filter Rules', () => {
  it('correctly calculates 100% for completed or delivered students', () => {
    expect(getStudentPaymentPercentage({ isDelivered: true })).toBe(100);
    expect(getStudentPaymentPercentage({ paymentStatus: 'completed' })).toBe(100);
    expect(getStudentPaymentPercentage({ paymentStatus: 'Paid' })).toBe(100);
  });

  it('correctly calculates 100% when balance is 0 or totalPaid >= fees', () => {
    expect(getStudentPaymentPercentage({
      fees: 5000,
      paymentInfo: { totalPaid: 5000, balance: 0 }
    })).toBe(100);

    expect(getStudentPaymentPercentage({
      fees: 5000,
      paymentInfo: { totalPaid: 4500, totalDiscount: 500, balance: 0 }
    })).toBe(100);
  });

  it('correctly calculates partial payments (e.g. 20%)', () => {
    expect(getStudentPaymentPercentage({
      fees: 5000,
      paymentInfo: { totalPaid: 1000, balance: 4000 }
    })).toBe(20);

    expect(getStudentPaymentPercentage({
      fees: 10000,
      paymentInfo: { totalPaid: 1500, balance: 8500 }
    })).toBe(15);
  });

  it('strictly excludes 100% paid students from 0-20% filter', () => {
    const fullyPaidStudent = {
      name: 'John Done',
      fees: 5000,
      paymentStatus: 'completed',
      completionPercentage: 20, // milestone progress is 20, but payment is 100%
      paymentInfo: { totalPaid: 5000, balance: 0 }
    };

    const partialStudent = {
      name: 'Jane Pending',
      fees: 5000,
      paymentStatus: 'pending',
      completionPercentage: 20,
      paymentInfo: { totalPaid: 1000, balance: 4000 }
    };

    const checkMatches = (student, filter) => {
      const payPct = getStudentPaymentPercentage(student);
      const isPaid100 = payPct >= 100 || (student.paymentStatus || '').toLowerCase() === 'completed' || Boolean(student.isDelivered);

      if (filter === '0-20') {
        return payPct >= 0 && payPct <= 20 && !isPaid100;
      } else if (filter === '20-50') {
        return payPct > 20 && payPct <= 50 && !isPaid100;
      } else if (filter === '100') {
        return isPaid100;
      }
      return true;
    };

    // fullyPaidStudent must NOT match 0-20% filter despite completionPercentage being 20
    expect(checkMatches(fullyPaidStudent, '0-20')).toBe(false);
    expect(checkMatches(fullyPaidStudent, '100')).toBe(true);

    // partialStudent who actually paid 20% MUST match 0-20% filter
    expect(checkMatches(partialStudent, '0-20')).toBe(true);
    expect(checkMatches(partialStudent, '100')).toBe(false);
  });

  it('strictly filters individual payment transaction receipts based on receipt balance (e.g. Anu and Biju)', () => {
    // Receipt 1 for Biju: paid 2,000 out of 20,000, pending 18,000
    const bijuReceipt1 = {
      memberName: 'BIJU',
      paidAmount: 2000,
      fees: 20000,
      balance: 18000
    };

    // Receipt 2 for Biju: paid 18,000 out of 20,000, pending 0
    const bijuReceipt2 = {
      memberName: 'BIJU',
      paidAmount: 18000,
      fees: 20000,
      balance: 0
    };

    // Receipt 1 for Anu: paid 10,000 out of 20,000, pending 10,000
    const anuReceipt1 = {
      memberName: 'ANU',
      paidAmount: 10000,
      fees: 20000,
      balance: 10000
    };

    // Receipt 2 for Anu: paid 10,000 out of 20,000, pending 0
    const anuReceipt2 = {
      memberName: 'ANU',
      paidAmount: 10000,
      fees: 20000,
      balance: 0
    };

    const getReceiptCompletion = (payment) => {
      const totalFees = Number(payment.fees) || 0;
      const balance = (payment.balance !== undefined && payment.balance !== null) ? Number(payment.balance) : totalFees;
      const paidAmount = Math.max(totalFees - balance, 0);
      const percentage = totalFees > 0 
        ? (balance <= 0 ? 100 : Math.min(99, Math.round((paidAmount / totalFees) * 100))) 
        : (balance <= 0 ? 100 : 0);
      return { percentage, isPaid100: percentage >= 100 || balance <= 0 };
    };

    const filterReceipt = (payment, filter) => {
      const { percentage, isPaid100 } = getReceiptCompletion(payment);
      if (filter === '0-20') return percentage >= 0 && percentage <= 20 && !isPaid100;
      if (filter === '20-50') return percentage > 20 && percentage <= 50 && !isPaid100;
      if (filter === '100') return isPaid100;
      return true;
    };

    // Biju receipt 1 (Pending 18k): 10% paid -> matches 0-20, does NOT match 100
    expect(filterReceipt(bijuReceipt1, '0-20')).toBe(true);
    expect(filterReceipt(bijuReceipt1, '100')).toBe(false);

    // Biju receipt 2 (Pending 0): 100% paid -> matches 100, does NOT match 0-20
    expect(filterReceipt(bijuReceipt2, '100')).toBe(true);
    expect(filterReceipt(bijuReceipt2, '0-20')).toBe(false);

    // Anu receipt 1 (Pending 10k): 50% paid -> matches 20-50, does NOT match 100
    expect(filterReceipt(anuReceipt1, '20-50')).toBe(true);
    expect(filterReceipt(anuReceipt1, '100')).toBe(false);

    // Anu receipt 2 (Pending 0): 100% paid -> matches 100, does NOT match 20-50
    expect(filterReceipt(anuReceipt2, '100')).toBe(true);
    expect(filterReceipt(anuReceipt2, '20-50')).toBe(false);
  });
});
