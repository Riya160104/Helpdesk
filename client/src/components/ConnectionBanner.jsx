// client/src/components/ConnectionBanner.jsx
import React from 'react';
import { useSocket } from '../contexts/SocketContext';

const ConnectionBanner = () => {
  const { isConnected } = useSocket();

  if (isConnected) return null;

  return (
    <div className="connection-banner">
      ⚠️ Connection Lost: Reconnecting... Your changes may not be saved.
    </div>
  );
};

export default ConnectionBanner;