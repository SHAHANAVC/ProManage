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
});
