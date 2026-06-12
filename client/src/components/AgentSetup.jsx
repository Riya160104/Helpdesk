// client/src/components/AgentSetup.jsx
import React, { useState } from 'react';

const AgentSetup = ({ onSetAgent }) => {
  const [name, setName] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (name.trim()) {
      onSetAgent(name.trim());
    }
  };

  return (
    <div className="agent-setup">
      <h2>👋 Welcome to Live Ops Helpdesk</h2>
      <p style={{ marginBottom: '20px', color: '#475569' }}>
        Enter your agent name to join the dashboard
      </p>
      <form onSubmit={handleSubmit}>
        <input
          type="text"
          placeholder="e.g., Sarah Johnson"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoFocus
        />
        <button type="submit">Join Dashboard</button>
      </form>
    </div>
  );
};

export default AgentSetup;