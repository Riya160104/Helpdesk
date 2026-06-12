// client/src/components/TicketRow.jsx
import React from 'react';
import { useSocket } from '../contexts/SocketContext';

const TicketRow = ({ ticket, lockInfo, currentSocketId, onEdit }) => {
  const { socketId } = useSocket();
  const isLocked = lockInfo?.locked || false;
  const lockedByMe = lockInfo?.lockedBySocketId === socketId;
  const lockedByOther = isLocked && !lockedByMe;
  const canEdit = !isLocked || lockedByMe;

  const handleEditClick = () => {
    if (!canEdit) return;
    onEdit(ticket, lockInfo);
  };

  return (
    <div className={`ticket-row ${isLocked ? 'locked' : ''}`}>
      <div className="ticket-id">#{ticket.id}</div>
      <div className="ticket-title">{ticket.title}</div>
      <div className="ticket-description">{ticket.description}</div>
      <div className="lock-info">
        {isLocked ? (
          <>
            🔒 <span>Locked by {lockInfo.lockedByAgentName}</span>
          </>
        ) : (
          <>🔓 Unlocked</>
        )}
      </div>
      <div>
        <button
          className="edit-btn"
          onClick={handleEditClick}
          disabled={lockedByOther}
        >
          {lockedByMe ? 'Editing...' : 'Edit'}
        </button>
      </div>
    </div>
  );
};

export default TicketRow;