import React, { useState, useEffect } from 'react';
import Confetti from 'react-confetti';
import { Modal, Button } from 'react-bootstrap';
import api from '../api';

const BirthdayGreeting = ({ userData }) => {
  const [show, setShow] = useState(false);
  const [windowDimension, setWindowDimension] = useState({
    width: window.innerWidth,
    height: window.innerHeight,
  });

  const detectSize = () => {
    setWindowDimension({
      width: window.innerWidth,
      height: window.innerHeight,
    });
  };

  useEffect(() => {
    window.addEventListener('resize', detectSize);
    return () => {
      window.removeEventListener('resize', detectSize);
    };
  }, []);

  useEffect(() => {
    const checkBirthday = async () => {
      if (!userData) return;

      const userId = userData._id || userData.id;
      let dobStr = userData.dob;

      // Fallback: If DOB is missing in userData, fetch staff profile
      if (!dobStr && userId) {
        try {
          const res = await api.get(`/staff/staffalldata/${userId}`);
          if (res.data?.StaffDetails?.dob) {
            dobStr = res.data.StaffDetails.dob;
          }
        } catch (err) {
          console.error('Error fetching staff DOB for birthday check:', err);
        }
      }

      if (dobStr) {
        const today = new Date();
        const todayMonth = today.getMonth(); // 0-indexed
        const todayDate = today.getDate();

        let isBirthdayToday = false;

        // Direct string parsing for YYYY-MM-DD or ISO strings to avoid timezone shift
        if (typeof dobStr === 'string' && dobStr.includes('-')) {
          const datePart = dobStr.split('T')[0];
          const parts = datePart.split('-');
          if (parts.length === 3) {
            const dobMonth = parseInt(parts[1], 10) - 1;
            const dobDate = parseInt(parts[2], 10);
            if (dobMonth === todayMonth && dobDate === todayDate) {
              isBirthdayToday = true;
            }
          }
        }

        // Fallback Date object parsing (checking local and UTC)
        if (!isBirthdayToday) {
          const dob = new Date(dobStr);
          if (!isNaN(dob.getTime())) {
            const localMatch = dob.getMonth() === todayMonth && dob.getDate() === todayDate;
            const utcMatch = dob.getUTCMonth() === todayMonth && dob.getUTCDate() === todayDate;
            if (localMatch || utcMatch) {
              isBirthdayToday = true;
            }
          }
        }

        if (isBirthdayToday) {
          const storageKey = `birthdayGreetingShown_${userId || userData.email || 'user'}`;
          const lastShown = localStorage.getItem(storageKey);
          const todayStr = today.toDateString();
          
          if (lastShown !== todayStr) {
            setShow(true);
            localStorage.setItem(storageKey, todayStr);
          }
        }
      }
    };

    checkBirthday();
  }, [userData]);

  return (
    <>
      {show && (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', zIndex: 9999, pointerEvents: 'none' }}>
          <Confetti
            width={windowDimension.width}
            height={windowDimension.height}
            recycle={false}
            numberOfPieces={600}
            gravity={0.12}
          />
        </div>
      )}

      <Modal show={show} onHide={() => setShow(false)} centered data-bs-theme="dark" backdrop="static">
        <Modal.Header className="border-secondary bg-dark text-white border-0 pb-0 justify-content-end">
          <Button variant="link" className="text-light opacity-50" onClick={() => setShow(false)}>
            <i className="bi bi-x-lg"></i>
          </Button>
        </Modal.Header>
        <Modal.Body className="bg-dark text-center text-white pb-5 pt-0">
          <div className="mb-3">
            <span style={{ fontSize: '5rem' }}>🎂</span>
          </div>
          <h2 className="text-warning mb-3 fw-bold">Happy Birthday!</h2>
          <h3 className="mb-4 text-capitalize">{userData?.name}</h3>
          <p className="text-light opacity-75 px-3">
            Wishing you a fantastic day filled with joy, laughter, and great memories! 
            Have a wonderful year ahead from all of us.
          </p>
          <Button variant="outline-warning" onClick={() => setShow(false)} className="mt-4 px-5 rounded-pill fw-bold">
            Thank You! 🎉
          </Button>
        </Modal.Body>
      </Modal>
    </>
  );
};

export default BirthdayGreeting;
