// client/src/components/CreateTicketForm.jsx
import React, { useState } from 'react';
import { useSocket } from '../contexts/SocketContext';

const CreateTicketForm = () => {
  const { socket } = useSocket();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    socket.emit('create_ticket', {
      title: title.trim(),
      description: description.trim(),
    });
    setTitle('');
    setDescription('');
  };

  return (
    <form className="create-form" onSubmit={handleSubmit}>
      <div className="form-title">➕ Create New Support Ticket</div>
      <div className="form-group">
        <label>Ticket Title</label>
        <input
          type="text"
          placeholder="e.g., Delivery delayed at checkpoint"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />
      </div>
      <div className="form-group">
        <label>Description</label>
        <textarea
          placeholder="Describe the issue..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>
      <button type="submit" className="create-btn">Create Ticket</button>
    </form>
  );
};

export default CreateTicketForm;