import React, { useState, useEffect } from 'react';
import { Calendar, dateFnsLocalizer } from 'react-big-calendar';
import { format, parse, startOfWeek, getDay } from 'date-fns';
import { enUS } from 'date-fns/locale/en-US';
import 'react-big-calendar/lib/css/react-big-calendar.css';
import { Container, Card, Modal, Button, Form, Badge } from 'react-bootstrap';
import api from '../api';

const locales = {
  'en-US': enUS,
};

const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek,
  getDay,
  locales,
});

const CalendarView = ({ role }) => {
  const [events, setEvents] = useState([]);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [currentView, setCurrentView] = useState('month');
  const [showModal, setShowModal] = useState(false);
  const [selectedDate, setSelectedDate] = useState(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState('holiday');
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [showEventModal, setShowEventModal] = useState(false);

  const fetchEvents = async () => {
    try {
      const response = await api.get('/calendar');
      const formattedEvents = response.data.map(event => ({
        ...event,
        start: new Date(event.start),
        end: new Date(event.end)
      }));
      setEvents(formattedEvents);
    } catch (error) {
      console.error('Error fetching events:', error);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  const handleSelectSlot = ({ start }) => {
    if (role === 'admin' || role === 'superAdmin') {
      setSelectedDate(start);
      setTitle('');
      setDescription('');
      setType('holiday');
      setShowModal(true);
    }
  };

  const handleAddEvent = async (e) => {
    e.preventDefault();
    try {
      await api.post('/calendar', {
        title,
        date: selectedDate,
        description,
        type
      });
      setShowModal(false);
      fetchEvents();
      alert('Event added successfully!');
    } catch (error) {
      console.error('Error adding event:', error);
      alert(`Failed to save event. Reason: ${error.response?.data?.message || error.message}`);
    }
  };

  const handleSelectEvent = (event) => {
    setSelectedEvent(event);
    setShowEventModal(true);
  };

  const handleDeleteEvent = async () => {
    if (role === 'admin' || role === 'superAdmin') {
      try {
        await api.delete(`/calendar/${selectedEvent._id}`);
        setShowEventModal(false);
        fetchEvents();
      } catch (error) {
        console.error('Error deleting event:', error);
      }
    }
  };

  const eventStyleGetter = (event) => {
    let backgroundColor = '#51cf66'; // Green for Holiday
    let color = 'white';
    let border = '0px';

    if (event.type === 'event') {
      backgroundColor = '#3788d8'; // Blue for Event
    } else if (event.type === 'task') {
      backgroundColor = '#ff6b6b'; // Red for Task Deadline
    } else if (event.type === 'birthday') {
      backgroundColor = 'transparent';
      color = '#e64980'; // Pink/Red text for birthday
      border = '1px dashed #e64980';
    }
    
    return {
      style: {
        backgroundColor,
        borderRadius: '5px',
        opacity: 0.9,
        color,
        border,
        display: 'block',
        padding: '2px 5px',
        fontWeight: 'bold',
        fontSize: '0.8rem'
      }
    };
  };

  const dayPropGetter = (date) => {
    // 0 is Sunday in JS Date
    if (date.getDay() === 0) {
      return {
        className: 'sunday-holiday-bg',
        style: {
          backgroundColor: 'rgba(239, 68, 68, 0.22)', // Clearly visible red tint for Sundays
        },
      };
    }
    return {};
  };

  return (
    <Container fluid className="px-1 px-sm-3 py-2 py-sm-4">
      <Card className="bg-dark text-white border-secondary mb-4 shadow-lg">
        <Card.Header className="border-secondary d-flex justify-content-between align-items-center py-3 flex-wrap gap-2">
          <h4 className="mb-0 fw-bold fs-5 text-white"><i className="bi bi-calendar3 me-2 text-primary"></i>Organization Calendar</h4>
          {(role === 'admin' || role === 'superAdmin') ? (
            <Badge bg="info" className="px-3 py-2 text-dark font-medium">Click a date to add Event/Holiday</Badge>
          ) : (
            <Badge bg="secondary" className="px-3 py-2">View Holidays & Birthdays</Badge>
          )}
        </Card.Header>
        <Card.Body className="p-2 p-sm-3">
          <div className="d-flex gap-2 gap-sm-3 mb-3 justify-content-center justify-content-sm-end flex-wrap small">
             <div className="d-flex align-items-center px-2 py-1 rounded bg-dark border border-secondary border-opacity-25">
               <div style={{width: 12, height: 12, backgroundColor: '#51cf66', borderRadius: 3, marginRight: 6}}></div> 
               <span className="text-light">Holiday</span>
             </div>
             <div className="d-flex align-items-center px-2 py-1 rounded bg-dark border border-secondary border-opacity-25">
               <div style={{width: 12, height: 12, backgroundColor: '#3788d8', borderRadius: 3, marginRight: 6}}></div> 
               <span className="text-light">Event</span>
             </div>
             <div className="d-flex align-items-center px-2 py-1 rounded bg-dark border border-secondary border-opacity-25">
               <div style={{width: 12, height: 12, backgroundColor: '#ff6b6b', borderRadius: 3, marginRight: 6}}></div> 
               <span className="text-light">Task Deadline</span>
             </div>
             <div className="d-flex align-items-center px-2 py-1 rounded bg-dark border border-secondary border-opacity-25">
               <div style={{width: 12, height: 12, backgroundColor: 'transparent', border: '1px dashed #e64980', borderRadius: 3, marginRight: 6}}></div> 
               <span style={{color: '#e64980', fontWeight: '600'}}>Birthday</span>
             </div>
          </div>

          <style>{`
            /* Responsive & Dark Calendar Wrapper */
            .calendar-wrapper {
              background-color: #0f172a !important;
              border: 1px solid rgba(255, 255, 255, 0.1);
              border-radius: 12px;
              padding: 14px;
              color: #ffffff;
              min-height: 520px;
              height: 75vh;
            }

            /* Responsive Toolbar */
            .rbc-toolbar {
              display: flex;
              flex-wrap: wrap;
              align-items: center;
              justify-content: space-between;
              gap: 10px;
              margin-bottom: 16px !important;
            }
            .rbc-toolbar-label {
              color: #ffffff !important;
              font-weight: 700;
              font-size: 1.25rem;
            }

            /* Dark Theme Toolbar Buttons */
            .rbc-btn-group {
              display: inline-flex;
            }
            .rbc-btn-group button {
              color: #e2e8f0 !important;
              background-color: #1e293b !important;
              border: 1px solid rgba(255, 255, 255, 0.15) !important;
              font-weight: 500;
              font-size: 0.85rem;
              padding: 6px 12px;
              transition: all 0.2s ease;
            }
            .rbc-btn-group button:hover {
              background-color: #334155 !important;
            }
            .rbc-btn-group button.rbc-active {
              background-color: #2563eb !important;
              color: #ffffff !important;
              border-color: #2563eb !important;
              box-shadow: 0 2px 8px rgba(37, 99, 235, 0.4);
            }

            /* Mobile View Toolbar Stacking */
            @media (max-width: 640px) {
              .rbc-toolbar {
                flex-direction: column;
                justify-content: center;
                text-align: center;
              }
              .rbc-toolbar-label {
                order: -1;
                font-size: 1.1rem !important;
                margin: 4px 0 !important;
              }
              .rbc-btn-group {
                width: 100%;
                display: flex;
                justify-content: center;
              }
              .rbc-btn-group button {
                flex: 1;
                padding: 6px 6px !important;
                font-size: 0.75rem !important;
              }
              .calendar-wrapper {
                padding: 8px !important;
                height: 68vh !important;
                min-height: 440px !important;
              }
              .rbc-header {
                font-size: 0.7rem !important;
                padding: 6px 2px !important;
              }
            }

            /* Dark Grid Theme */
            .rbc-month-view, .rbc-time-view, .rbc-agenda-view {
              border-color: rgba(255, 255, 255, 0.1) !important;
              border-radius: 8px;
              overflow: hidden;
            }
            .rbc-header {
              background-color: #1e293b !important;
              color: #94a3b8 !important;
              padding: 8px 4px !important;
              font-weight: 600;
              font-size: 0.8rem;
              border-bottom: 1px solid rgba(255, 255, 255, 0.1) !important;
            }
            .rbc-month-view .rbc-header:first-child {
              color: #f87171 !important;
              font-weight: 700 !important;
            }
            .sunday-holiday-bg, .rbc-month-row .rbc-day-bg:first-child {
              background-color: rgba(239, 68, 68, 0.22) !important;
            }
            .rbc-month-row {
              border-color: rgba(255, 255, 255, 0.08) !important;
            }
            .rbc-day-bg {
              border-color: rgba(255, 255, 255, 0.08) !important;
            }
            .rbc-day-bg + .rbc-day-bg {
              border-left: 1px solid rgba(255, 255, 255, 0.08) !important;
            }
            .rbc-off-range-bg {
              background-color: rgba(0, 0, 0, 0.25) !important;
            }
            .rbc-today {
              background-color: rgba(37, 99, 235, 0.15) !important;
            }
            .rbc-date-cell {
              padding: 4px 6px !important;
              font-size: 0.8rem;
              font-weight: 600;
              color: #cbd5e1;
            }
            .rbc-row-segment {
              padding: 1px 2px !important;
            }

            /* Agenda Dark View */
            .rbc-agenda-view table.rbc-agenda-table {
              border-color: rgba(255, 255, 255, 0.1) !important;
              color: #ffffff !important;
            }
            .rbc-agenda-view table.rbc-agenda-table tbody > tr > td {
              border-color: rgba(255, 255, 255, 0.08) !important;
              padding: 8px !important;
            }
            .rbc-agenda-date-cell, .rbc-agenda-time-cell {
              color: #94a3b8 !important;
            }
          `}</style>
          
          <div className="calendar-wrapper shadow">
            <Calendar
              localizer={localizer}
              events={events}
              date={currentDate}
              view={currentView}
              onNavigate={(date) => setCurrentDate(date)}
              onView={(view) => setCurrentView(view)}
              startAccessor="start"
              endAccessor="end"
              selectable={role === 'admin' || role === 'superAdmin'}
              onSelectSlot={handleSelectSlot}
              onSelectEvent={handleSelectEvent}
              eventPropGetter={eventStyleGetter}
              dayPropGetter={dayPropGetter}
              views={['month', 'agenda']}
              style={{ color: '#fff' }}
            />
          </div>
        </Card.Body>
      </Card>

      {/* Add Event Modal */}
      <Modal show={showModal} onHide={() => setShowModal(false)} centered data-bs-theme="dark">
        <Modal.Header closeButton className="border-secondary bg-dark text-white">
          <Modal.Title><i className="bi bi-calendar-plus me-2 text-info"></i>Add to Calendar</Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleAddEvent}>
          <Modal.Body className="bg-dark text-white">
            <div className="mb-3">
              <small className="text-light opacity-75">Date</small>
              <div className="fw-bold fs-5 text-primary">{selectedDate && format(selectedDate, 'PPP')}</div>
            </div>
            <Form.Group className="mb-3">
              <Form.Label>Title</Form.Label>
              <Form.Control
                type="text"
                required
                placeholder="E.g. Onam Holiday"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="bg-dark text-white border-secondary"
              />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Type</Form.Label>
              <Form.Select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="bg-dark text-white border-secondary"
              >
                <option value="holiday">Holiday</option>
                <option value="event">Event</option>
              </Form.Select>
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Description (Optional)</Form.Label>
              <Form.Control
                as="textarea"
                rows={3}
                placeholder="Any additional details..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="bg-dark text-white border-secondary"
              />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer className="border-secondary bg-dark">
            <Button variant="outline-secondary" onClick={() => setShowModal(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              Save Event
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>

      {/* View Event Modal */}
      <Modal show={showEventModal} onHide={() => setShowEventModal(false)} centered data-bs-theme="dark">
        <Modal.Header closeButton className="border-secondary bg-dark text-white">
          <Modal.Title className="d-flex align-items-center">
            {selectedEvent?.type === 'birthday' ? '🎂 ' : (selectedEvent?.type === 'event' ? '🎉 ' : '🌴 ')}
            {selectedEvent?.title}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className="bg-dark text-white">
          <p><strong>Date:</strong> <span className="text-info">{selectedEvent && format(selectedEvent.start, 'PPPP')}</span></p>
          <p className="text-capitalize"><strong>Type:</strong> <Badge bg={selectedEvent?.type === 'birthday' ? 'danger' : (selectedEvent?.type === 'event' ? 'success' : 'primary')}>{selectedEvent?.type}</Badge></p>
          {selectedEvent?.description && (
            <div>
              <strong>Description:</strong> 
              <p className="mt-1 text-light opacity-75">{selectedEvent.description}</p>
            </div>
          )}
        </Modal.Body>
        <Modal.Footer className="border-secondary bg-dark">
          {selectedEvent?.type !== 'birthday' && (role === 'admin' || role === 'superAdmin') && (
            <Button variant="outline-danger" onClick={handleDeleteEvent}>
              <i className="bi bi-trash me-2"></i>Delete
            </Button>
          )}
          <Button variant="secondary" onClick={() => setShowEventModal(false)}>
            Close
          </Button>
        </Modal.Footer>
      </Modal>
    </Container>
  );
};

export default CalendarView;
