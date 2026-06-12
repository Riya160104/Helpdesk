// client/src/hooks/useSocket.js
import { useEffect, useRef, useCallback } from 'react';
import { useSocket } from '../contexts/SocketContext';

export const useSocketEvent = (event, handler) => {
  const { socket } = useSocket();
  const handlerRef = useRef(handler);

  useEffect(() => {
    handlerRef.current = handler;
  }, [handler]);

  useEffect(() => {
    if (!socket) return;

    const eventHandler = (...args) => {
      handlerRef.current(...args);
    };

    socket.on(event, eventHandler);
    return () => {
      socket.off(event, eventHandler);
    };
  }, [socket, event]);
};