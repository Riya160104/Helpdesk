// client/src/App.jsx
import React, { useState, useEffect } from 'react';
import { SocketProvider, useSocket } from './contexts/SocketContext';
import TicketBoard from './components/TicketBoard';
import CreateTicketForm from './components/CreateTicketForm';
import ConnectionBanner from './components/ConnectionBanner';
import AgentSetup from './components/AgentSetup';
import './App.css';

const AppContent = () => {
  const { socket, isConnected, socketId } = useSocket();
  const [agentName, setAgentName] = useState(() => {
    return localStorage.getItem('agentName') || '';
  });

  useEffect(() => {
    if (agentName) {
      localStorage.setItem('agentName', agentName);
    }
  }, [agentName]);

  if (!agentName) {
    return <AgentSetup onSetAgent={setAgentName} />;
  }

  return (
    <>
      <ConnectionBanner />
      <div className="app-container">
        <div className="agent-badge">
          👤 Logged in as: {agentName} {!isConnected && '(Disconnected)'}
        </div>
        <h1>🚚 Live Ops Helpdesk</h1>
        <div className="subtitle">
          Real-time collaborative ticket management • Instant lock synchronization
        </div>
        <CreateTicketForm />
        <TicketBoard />
      </div>
    </>
  );
};

function App() {
  const [agentName, setAgentName] = useState(() => {
    return localStorage.getItem('agentName') || '';
  });

  return (
    <SocketProvider agentName={agentName}>
      {!agentName ? (
        <AgentSetup onSetAgent={setAgentName} />
      ) : (
        <AppContent />
      )}
    </SocketProvider>
  );
}

export default App;