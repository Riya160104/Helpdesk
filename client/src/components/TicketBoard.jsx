// client/src/components/TicketBoard.jsx
import React, { useState, useEffect, useReducer } from 'react';
import { useSocket } from '../contexts/SocketContext';
import { useSocketEvent } from '../hooks/useSocket';
import TicketRow from './TicketRow';
import EditTicketModal from './EditTicketModal';

const initialState = {
  tickets: [],
  locks: {}, // ticketId -> { locked, lockedByAgentName, lockedBySocketId }
};

function ticketReducer(state, action) {
  switch (action.type) {
    case 'INIT_TICKETS':
      return { ...state, tickets: action.payload };
    case 'INIT_LOCKS':
      const locksMap = {};
      action.payload.forEach(lock => {
        locksMap[lock.ticketId] = {
          locked: true,
          lockedByAgentName: lock.lockedByAgentName,
          lockedBySocketId: lock.lockedBySocketId,
        };
      });
      return { ...state, locks: locksMap };
    case 'TICKET_CREATED':
      return { ...state, tickets: [...state.tickets, action.payload] };
    case 'TICKET_UPDATED':
      return {
        ...state,
        tickets: state.tickets.map(t =>
          t.id === action.payload.id ? action.payload : t
        ),
      };
    case 'LOCK_UPDATED':
      const { ticketId, locked, lockedByAgentName, lockedBySocketId } = action.payload;
      const newLocks = { ...state.locks };
      if (locked) {
        newLocks[ticketId] = { locked, lockedByAgentName, lockedBySocketId };
      } else {
        delete newLocks[ticketId];
      }
      return { ...state, locks: newLocks };
    default:
      return state;
  }
}

const TicketBoard = () => {
  const { socket, socketId } = useSocket();
  const [state, dispatch] = useReducer(ticketReducer, initialState);
  const [editingTicket, setEditingTicket] = useState(null);
  const [editingLock, setEditingLock] = useState(null);

  useSocketEvent('init_tickets', (tickets) => {
    dispatch({ type: 'INIT_TICKETS', payload: tickets });
  });

  useSocketEvent('init_locks', (locks) => {
    dispatch({ type: 'INIT_LOCKS', payload: locks });
  });

  useSocketEvent('ticket_created', (ticket) => {
    dispatch({ type: 'TICKET_CREATED', payload: ticket });
  });

  useSocketEvent('ticket_updated', (ticket) => {
    dispatch({ type: 'TICKET_UPDATED', payload: ticket });
  });

  useSocketEvent('lock_updated', (lockData) => {
    dispatch({ type: 'LOCK_UPDATED', payload: lockData });
  });

  const handleEdit = (ticket, lockInfo) => {
    const currentLock = state.locks[ticket.id];
    if (currentLock?.locked && currentLock.lockedBySocketId !== socketId) {
      alert(`Ticket is locked by ${currentLock.lockedByAgentName}`);
      return;
    }

    if (!currentLock?.locked) {
      socket.emit('lock_ticket', { ticketId: ticket.id }, (response) => {
        if (response?.success) {
          setEditingTicket(ticket);
          setEditingLock(null);
        } else {
          alert(response?.error || 'Could not lock ticket');
        }
      });
    } else {
      setEditingTicket(ticket);
      setEditingLock(currentLock);
    }
  };

  const handleSave = (updatedTicket) => {
    socket.emit('update_ticket', updatedTicket, (response) => {
      if (response?.success) {
        socket.emit('unlock_ticket', { ticketId: updatedTicket.id });
        setEditingTicket(null);
      } else {
        alert(response?.error || 'Failed to save');
      }
    });
  };

  const handleCancel = () => {
    if (editingTicket) {
      const currentLock = state.locks[editingTicket.id];
      if (currentLock?.lockedBySocketId === socketId) {
        socket.emit('unlock_ticket', { ticketId: editingTicket.id });
      }
    }
    setEditingTicket(null);
  };

  return (
    <div className="ticket-board">
      <div className="ticket-header">
        <div>Ticket ID</div>
        <div>Title</div>
        <div>Description</div>
        <div>Lock Status</div>
        <div>Action</div>
      </div>
      {state.tickets.map(ticket => (
        <TicketRow
          key={ticket.id}
          ticket={ticket}
          lockInfo={state.locks[ticket.id]}
          currentSocketId={socketId}
          onEdit={handleEdit}
        />
      ))}
      {state.tickets.length === 0 && (
        <div style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>
          No tickets yet. Create one above!
        </div>
      )}
      {editingTicket && (
        <EditTicketModal
          ticket={editingTicket}
          lockInfo={state.locks[editingTicket.id]}
          currentSocketId={socketId}
          onSave={handleSave}
          onCancel={handleCancel}
        />
      )}
    </div>
  );
};

export default TicketBoard;