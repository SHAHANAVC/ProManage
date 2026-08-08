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
    const dateStr = start.toDateString();
    const existingEvent = events.find(e => new Date(e.start).toDateString() === dateStr);
    
    if (existingEvent) {
      setSelectedEvent(existingEvent);
      setShowEventModal(true);
    } else if (role === 'admin' || role === 'superAdmin') {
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
    return {
      style: {
        display: 'none'
      }
    };
  };

  const dayPropGetter = (date) => {
    const dateStr = date.toDateString();
    const eventOnDay = events.find(e => new Date(e.start).toDateString() === dateStr);

    let backgroundColor = '';
    let borderLeft = '';
    let title = '';
    
    if (eventOnDay) {
      title = `${eventOnDay.title} (${eventOnDay.type.toUpperCase()})`;
      if (eventOnDay.type === 'holiday') {
        backgroundColor = 'rgba(5, 150, 105, 0.22)';
        borderLeft = '3px solid #10b981';
      } else if (eventOnDay.type === 'event') {
        backgroundColor = 'rgba(59, 130, 246, 0.12)';
        borderLeft = '3px solid #60a5fa';
      } else if (eventOnDay.type === 'task') {
        backgroundColor = 'rgba(244, 63, 94, 0.12)';
        borderLeft = '3px solid #fb7185';
      } else if (eventOnDay.type === 'birthday') {
        backgroundColor = 'rgba(236, 72, 153, 0.12)';
        borderLeft = '3px solid #f472b6';
      }
    }

    // 0 is Sunday in JS Date
    if (date.getDay() === 0 && !backgroundColor) {
      backgroundColor = 'rgba(5, 150, 105, 0.22)';
      borderLeft = '3px solid #10b981';
    }

    if (backgroundColor || title) {
      return {
        className: date.getDay() === 0 && !eventOnDay ? 'sunday-holiday-bg' : '',
        style: {
          backgroundColor,
          borderLeft,
          cursor: eventOnDay ? 'pointer' : 'default'
        },
        title, // Hover tooltip displaying full event details
      };
    }

    return {};
  };

  return (
    <Container fluid className="px-1 px-sm-3 py-2 py-sm-4">
      {/* Sleek Glassmorphic Container Card */}
      <Card 
        className="text-white border-0 shadow-lg"
        style={{
          background: 'linear-gradient(135deg, rgba(15, 23, 42, 0.95) 0%, rgba(30, 41, 59, 0.95) 100%)',
          borderRadius: '16px',
          border: '1px solid rgba(255, 255, 255, 0.12)',
          boxShadow: '0 20px 40px rgba(0, 0, 0, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.1)',
          backdropFilter: 'blur(16px)'
        }}
      >
        {/* Card Header */}
        <Card.Header 
          className="d-flex justify-content-between align-items-center py-3 px-3 px-sm-4 flex-wrap gap-2"
          style={{
            background: 'rgba(255, 255, 255, 0.03)',
            borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
            borderTopLeftRadius: '16px',
            borderTopRightRadius: '16px'
          }}
        >
          <div className="d-flex align-items-center gap-2">
            <div 
              className="d-flex align-items-center justify-content-center rounded-circle"
              style={{
                width: '38px',
                height: '38px',
                background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.25), rgba(79, 70, 229, 0.25))',
                border: '1px solid rgba(99, 102, 241, 0.4)',
                boxShadow: '0 0 12px rgba(99, 102, 241, 0.3)'
              }}
            >
              <i className="bi bi-calendar-event-fill text-indigo" style={{ color: '#818cf8', fontSize: '1.1rem' }}></i>
            </div>
            <div>
              <h4 className="mb-0 fw-bold fs-5 text-white" style={{ letterSpacing: '-0.3px' }}>
                Organization Calendar
              </h4>
              <small className="text-muted d-none d-sm-block" style={{ fontSize: '0.75rem' }}>
                Company schedule, holidays & events overview
              </small>
            </div>
          </div>

          {(role === 'admin' || role === 'superAdmin') ? (
            <span 
              className="badge px-3 py-2 d-flex align-items-center gap-2"
              style={{
                background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.15), rgba(59, 130, 246, 0.15))',
                border: '1px solid rgba(99, 102, 241, 0.35)',
                color: '#a5b4fc',
                borderRadius: '20px',
                fontSize: '0.78rem',
                fontWeight: '500'
              }}
            >
              <i className="bi bi-info-circle-fill"></i>
              Click a date to add Event/Holiday
            </span>
          ) : (
            <span 
              className="badge px-3 py-2"
              style={{
                background: 'rgba(255, 255, 255, 0.08)',
                border: '1px solid rgba(255, 255, 255, 0.12)',
                color: '#cbd5e1',
                borderRadius: '20px',
                fontSize: '0.78rem'
              }}
            >
              View Holidays & Birthdays
            </span>
          )}
        </Card.Header>

        <Card.Body className="p-2 p-sm-4">
          {/* Legend Pills */}
          <div className="d-flex gap-2 gap-sm-3 mb-3 justify-content-center justify-content-sm-end flex-wrap small">
             <div 
               className="d-flex align-items-center px-3 py-1.5 rounded-pill"
               style={{
                 background: 'rgba(16, 185, 129, 0.12)',
                 border: '1px solid rgba(16, 185, 129, 0.3)',
                 color: '#34d399',
                 fontSize: '0.78rem',
                 fontWeight: '500'
               }}
             >
               <div style={{ width: 8, height: 8, backgroundColor: '#34d399', borderRadius: '50%', marginRight: 8, boxShadow: '0 0 6px #34d399' }}></div> 
               <span>Holiday</span>
             </div>

             <div 
               className="d-flex align-items-center px-3 py-1.5 rounded-pill"
               style={{
                 background: 'rgba(59, 130, 246, 0.12)',
                 border: '1px solid rgba(59, 130, 246, 0.3)',
                 color: '#60a5fa',
                 fontSize: '0.78rem',
                 fontWeight: '500'
               }}
             >
               <div style={{ width: 8, height: 8, backgroundColor: '#60a5fa', borderRadius: '50%', marginRight: 8, boxShadow: '0 0 6px #60a5fa' }}></div> 
               <span>Event</span>
             </div>

             <div 
               className="d-flex align-items-center px-3 py-1.5 rounded-pill"
               style={{
                 background: 'rgba(244, 63, 94, 0.12)',
                 border: '1px solid rgba(244, 63, 94, 0.3)',
                 color: '#fb7185',
                 fontSize: '0.78rem',
                 fontWeight: '500'
               }}
             >
               <div style={{ width: 8, height: 8, backgroundColor: '#fb7185', borderRadius: '50%', marginRight: 8, boxShadow: '0 0 6px #fb7185' }}></div> 
               <span>Task Deadline</span>
             </div>

             <div 
               className="d-flex align-items-center px-3 py-1.5 rounded-pill"
               style={{
                 background: 'rgba(236, 72, 153, 0.12)',
                 border: '1px dashed rgba(236, 72, 153, 0.5)',
                 color: '#f472b6',
                 fontSize: '0.78rem',
                 fontWeight: '600'
               }}
             >
               <div style={{ width: 8, height: 8, backgroundColor: 'transparent', border: '1px dashed #f472b6', borderRadius: '50%', marginRight: 8 }}></div> 
               <span>Birthday</span>
             </div>
          </div>

          <style>{`
            /* Modern Glassmorphic Dark Calendar Wrapper */
            .calendar-wrapper {
              background: rgba(15, 23, 42, 0.6) !important;
              border: 1px solid rgba(255, 255, 255, 0.08);
              border-radius: 14px;
              padding: 18px;
              color: #ffffff;
              min-height: 540px;
              height: 75vh;
              box-shadow: inset 0 2px 8px rgba(0, 0, 0, 0.3);
            }

            /* Responsive Toolbar Header */
            .rbc-toolbar {
              display: flex;
              flex-wrap: wrap;
              align-items: center;
              justify-content: space-between;
              gap: 12px;
              margin-bottom: 20px !important;
            }
            .rbc-toolbar-label {
              color: #f8fafc !important;
              font-weight: 700;
              font-size: 1.35rem;
              letter-spacing: -0.4px;
            }

            /* Modern Pill Button Groups */
            .rbc-btn-group {
              display: inline-flex;
              gap: 2px;
              background: rgba(30, 41, 59, 0.7);
              padding: 3px;
              border-radius: 10px;
              border: 1px solid rgba(255, 255, 255, 0.1);
            }
            .rbc-btn-group button {
              color: #94a3b8 !important;
              background: transparent !important;
              border: none !important;
              border-radius: 8px !important;
              font-weight: 500;
              font-size: 0.82rem;
              padding: 6px 14px;
              transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
            }
            .rbc-btn-group button:hover {
              color: #f8fafc !important;
              background: rgba(255, 255, 255, 0.08) !important;
            }
            .rbc-btn-group button.rbc-active {
              background: linear-gradient(135deg, #6366f1 0%, #4f46e5 100%) !important;
              color: #ffffff !important;
              font-weight: 600;
              box-shadow: 0 2px 10px rgba(99, 102, 241, 0.4);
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
                font-size: 1.15rem !important;
                margin: 4px 0 !important;
              }
              .rbc-btn-group {
                width: 100%;
                display: flex;
                justify-content: center;
              }
              .rbc-btn-group button {
                flex: 1;
                padding: 6px 4px !important;
                font-size: 0.75rem !important;
              }
              .calendar-wrapper {
                padding: 10px !important;
                height: 68vh !important;
                min-height: 450px !important;
              }
              .rbc-header {
                font-size: 0.72rem !important;
                padding: 6px 2px !important;
              }
            }

            /* Dark Month & Day Grid Styling */
            .rbc-month-view, .rbc-time-view, .rbc-agenda-view {
              border: 1px solid rgba(255, 255, 255, 0.15) !important;
              border-radius: 10px;
              overflow: hidden;
            }
            .rbc-header {
              background: #1e293b !important;
              color: #f1f5f9 !important;
              padding: 12px 4px !important;
              font-weight: 700;
              font-size: 0.85rem;
              text-transform: uppercase;
              letter-spacing: 0.6px;
              border-bottom: 1px solid rgba(255, 255, 255, 0.15) !important;
            }
            .rbc-month-view .rbc-header:first-child {
              color: #34d399 !important;
              font-weight: 800 !important;
            }
            .sunday-holiday-bg, .rbc-month-row .rbc-day-bg:first-child {
              background-color: rgba(5, 150, 105, 0.22) !important;
              border-left: 3px solid #10b981 !important;
            }
            .rbc-month-row {
              border-color: rgba(255, 255, 255, 0.12) !important;
            }
            .rbc-day-bg {
              border-color: rgba(255, 255, 255, 0.12) !important;
              transition: background-color 0.15s ease;
            }
            .rbc-day-bg:hover {
              background-color: rgba(255, 255, 255, 0.08);
            }
            .rbc-day-bg + .rbc-day-bg {
              border-left: 1px solid rgba(255, 255, 255, 0.12) !important;
            }
            .rbc-off-range-bg {
              background-color: rgba(0, 0, 0, 0.5) !important;
            }
            .rbc-today {
              background-color: rgba(99, 102, 241, 0.25) !important;
              box-shadow: inset 0 0 0 2px #6366f1;
            }
            .rbc-date-cell {
              padding: 6px 8px !important;
              font-size: 0.88rem;
              font-weight: 700;
              color: #ffffff !important;
            }
            .rbc-date-cell.rbc-now {
              color: #818cf8 !important;
              font-weight: 900;
            }
            .rbc-row-segment {
              padding: 2px 4px !important;
            }

            /* Event Hover Animation */
            .rbc-event:hover {
              transform: translateY(-1px);
              filter: brightness(1.1);
            }

            /* Agenda View Customization */
            .rbc-agenda-view table.rbc-agenda-table {
              border-color: rgba(255, 255, 255, 0.08) !important;
              color: #ffffff !important;
            }
            .rbc-agenda-view table.rbc-agenda-table tbody > tr > td {
              border-color: rgba(255, 255, 255, 0.06) !important;
              padding: 10px 12px !important;
            }
            .rbc-agenda-date-cell, .rbc-agenda-time-cell {
              color: #94a3b8 !important;
            }
          `}</style>
          
          <div className="calendar-wrapper">
            <Calendar
              localizer={localizer}
              events={events}
              date={currentDate}
              view={currentView}
              onNavigate={(date) => setCurrentDate(date)}
              onView={(view) => setCurrentView(view)}
              startAccessor="start"
              endAccessor="end"
              selectable={true}
              onSelectSlot={handleSelectSlot}
              onSelectEvent={handleSelectEvent}
              eventPropGetter={eventStyleGetter}
              dayPropGetter={dayPropGetter}
              views={['month']}
              style={{ color: '#fff' }}
              components={{
                dateHeader: ({ label, date }) => {
                  const dateStr = date.toDateString();
                  const eventOnDay = events.find(e => new Date(e.start).toDateString() === dateStr);
                  return (
                    <div 
                      className="d-flex justify-content-between align-items-center w-100 px-1"
                      title={eventOnDay ? `${eventOnDay.title} (${eventOnDay.type.toUpperCase()})` : ''}
                    >
                      <span className="fw-semibold">{label}</span>
                      {eventOnDay && (
                        <span 
                          className="rounded-circle d-inline-block"
                          style={{
                            width: '8px',
                            height: '8px',
                            backgroundColor: 
                              eventOnDay.type === 'holiday' ? '#34d399' :
                              eventOnDay.type === 'event' ? '#60a5fa' :
                              eventOnDay.type === 'task' ? '#fb7185' : '#f472b6',
                            boxShadow: `0 0 6px ${
                              eventOnDay.type === 'holiday' ? '#34d399' :
                              eventOnDay.type === 'event' ? '#60a5fa' :
                              eventOnDay.type === 'task' ? '#fb7185' : '#f472b6'
                            }`
                          }}
                        />
                      )}
                    </div>
                  );
                }
              }}
            />
          </div>
        </Card.Body>
      </Card>

      {/* Add Event Modal */}
      <Modal show={showModal} onHide={() => setShowModal(false)} centered data-bs-theme="dark">
        <Modal.Header closeButton className="border-secondary bg-dark text-white">
          <Modal.Title className="d-flex align-items-center gap-2">
            <i className="bi bi-calendar-plus-fill text-indigo" style={{ color: '#818cf8' }}></i>
            Add to Calendar
          </Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleAddEvent}>
          <Modal.Body className="bg-dark text-white">
            <div className="mb-3 p-3 rounded" style={{ background: 'rgba(255, 255, 255, 0.04)', border: '1px solid rgba(255, 255, 255, 0.08)' }}>
              <small className="text-muted d-block mb-1">Selected Date</small>
              <div className="fw-bold fs-5" style={{ color: '#818cf8' }}>
                {selectedDate && format(selectedDate, 'EEEE, MMMM d, yyyy')}
              </div>
            </div>
            <Form.Group className="mb-3">
              <Form.Label className="small fw-semibold">Title</Form.Label>
              <Form.Control
                type="text"
                required
                placeholder="E.g. Onam Holiday"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="bg-dark text-white border-secondary"
                style={{ borderRadius: '8px' }}
              />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label className="small fw-semibold">Type</Form.Label>
              <Form.Select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="bg-dark text-white border-secondary"
                style={{ borderRadius: '8px' }}
              >
                <option value="holiday">🌴 Holiday</option>
                <option value="event">🎉 Event</option>
              </Form.Select>
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label className="small fw-semibold">Description (Optional)</Form.Label>
              <Form.Control
                as="textarea"
                rows={3}
                placeholder="Any additional details..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="bg-dark text-white border-secondary"
                style={{ borderRadius: '8px' }}
              />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer className="border-secondary bg-dark">
            <Button variant="outline-secondary" onClick={() => setShowModal(false)} style={{ borderRadius: '8px' }}>
              Cancel
            </Button>
            <Button 
              variant="primary" 
              type="submit"
              style={{
                background: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)',
                border: 'none',
                borderRadius: '8px',
                boxShadow: '0 4px 12px rgba(99, 102, 241, 0.3)'
              }}
            >
              Save Event
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>

      {/* View Event Modal */}
      <Modal show={showEventModal} onHide={() => setShowEventModal(false)} centered data-bs-theme="dark">
        <Modal.Header closeButton className="border-secondary bg-dark text-white">
          <Modal.Title className="d-flex align-items-center gap-2">
            {selectedEvent?.type === 'birthday' ? '🎂 ' : (selectedEvent?.type === 'event' ? '🎉 ' : '🌴 ')}
            {selectedEvent?.title}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className="bg-dark text-white">
          <p className="mb-2">
            <strong className="text-muted small d-block">Date:</strong> 
            <span className="fw-semibold text-info">{selectedEvent && format(selectedEvent.start, 'PPPP')}</span>
          </p>
          <p className="text-capitalize mb-3">
            <strong className="text-muted small d-block mb-1">Type:</strong> 
            <Badge 
              bg={selectedEvent?.type === 'birthday' ? 'danger' : (selectedEvent?.type === 'event' ? 'primary' : 'success')}
              className="px-3 py-1.5"
              style={{ borderRadius: '12px' }}
            >
              {selectedEvent?.type}
            </Badge>
          </p>
          {selectedEvent?.description && (
            <div className="p-3 rounded" style={{ background: 'rgba(255, 255, 255, 0.04)', border: '1px solid rgba(255, 255, 255, 0.08)' }}>
              <strong className="text-muted small d-block mb-1">Description:</strong> 
              <p className="mb-0 text-light opacity-90">{selectedEvent.description}</p>
            </div>
          )}
        </Modal.Body>
        <Modal.Footer className="border-secondary bg-dark">
          {selectedEvent?.type !== 'birthday' && (role === 'admin' || role === 'superAdmin') && (
            <Button variant="outline-danger" onClick={handleDeleteEvent} style={{ borderRadius: '8px' }}>
              <i className="bi bi-trash me-2"></i>Delete
            </Button>
          )}
          <Button variant="secondary" onClick={() => setShowEventModal(false)} style={{ borderRadius: '8px' }}>
            Close
          </Button>
        </Modal.Footer>
      </Modal>
    </Container>
  );
};

export default CalendarView;
