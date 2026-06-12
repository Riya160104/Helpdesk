// client/src/components/EditTicketModal.jsx
import React, { useState } from 'react';

const EditTicketModal = ({ ticket, lockInfo, currentSocketId, onSave, onCancel }) => {
  const [title, setTitle] = useState(ticket.title);
  const [description, setDescription] = useState(ticket.description);
  const lockedByMe = lockInfo?.lockedBySocketId === currentSocketId;

  const handleSave = () => {
    if (!title.trim()) return;
    onSave({
      ...ticket,
      title: title.trim(),
      description: description.trim(),
    });
  };

  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>Edit Ticket #{ticket.id}</h3>
        {lockInfo && !lockedByMe && (
          <div className="modal-lock-info">
            🔒 This ticket is locked by {lockInfo.lockedByAgentName}. You are in read-only mode.
          </div>
        )}
        <div className="form-group">
          <label>Title</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            disabled={lockInfo && !lockedByMe}
          />
        </div>
        <div className="form-group">
          <label>Description</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            disabled={lockInfo && !lockedByMe}
          />
        </div>
        <div className="modal-actions">
          <button className="cancel-btn" onClick={onCancel}>
            Cancel
          </button>
          {(!lockInfo || lockedByMe) && (
            <button className="save-btn" onClick={handleSave}>
              Save Changes
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default EditTicketModal;