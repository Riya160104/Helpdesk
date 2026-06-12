// server/server.js
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3000',
  credentials: true
}));
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:3000',
    methods: ['GET', 'POST'],
    credentials: true
  }
});

// In-memory data stores
let tickets = [
  { id: '1', title: 'Truck breakdown on I-35', description: 'Vehicle ID #4421, needs towing', status: 'open' },
  { id: '2', title: 'Delivery delayed - missed window', description: 'Customer in Austin, reschedule requested', status: 'open' },
  { id: '3', title: 'Billing discrepancy', description: 'Double charge on invoice #INV-982', status: 'open' },
];
let nextId = 4;

// Lock management: ticketId -> { socketId, agentName, lockedAt }
const ticketLocks = new Map();
// Reverse lookup: socketId -> Set of ticketIds (for fast disconnect cleanup)
const socketLocks = new Map();
// Store agent names per socket
const socketAgents = new Map();

// Helper: Broadcast lock update to all clients
function broadcastLockUpdate(ticketId, isLocked, socketId = null, agentName = null) {
  const eventData = isLocked
    ? { ticketId, locked: true, lockedByAgentName: agentName, lockedBySocketId: socketId }
    : { ticketId, locked: false };
  io.emit('lock_updated', eventData);
}

// Helper: Release all locks held by a socket (ghost disconnect)
function releaseAllLocksForSocket(socketId) {
  const lockedTickets = socketLocks.get(socketId);
  if (!lockedTickets) return [];

  const releasedTickets = [];
  for (const ticketId of lockedTickets) {
    if (ticketLocks.get(ticketId)?.socketId === socketId) {
      ticketLocks.delete(ticketId);
      broadcastLockUpdate(ticketId, false);
      releasedTickets.push(ticketId);
    }
  }
  socketLocks.delete(socketId);
  return releasedTickets;
}

io.on('connection', (socket) => {
  console.log(`Socket connected: ${socket.id}`);

  socket.on('join_dashboard', ({ agentName }) => {
    socketAgents.set(socket.id, agentName);
    console.log(`Agent ${agentName} (${socket.id}) joined dashboard`);

    // Send current tickets
    socket.emit('init_tickets', tickets);

    // Send current locks
    const currentLocks = Array.from(ticketLocks.entries()).map(([ticketId, lock]) => ({
      ticketId,
      lockedByAgentName: lock.agentName,
      lockedBySocketId: lock.socketId,
    }));
    socket.emit('init_locks', currentLocks);
  });

  socket.on('create_ticket', ({ title, description }) => {
    const newTicket = {
      id: String(nextId++),
      title: title || 'Untitled Ticket',
      description: description || '',
      status: 'open',
      createdAt: new Date().toISOString(),
    };
    tickets.push(newTicket);
    io.emit('ticket_created', newTicket);
    console.log(`Ticket created: ${newTicket.id} by ${socketAgents.get(socket.id)}`);
  });

  socket.on('lock_ticket', ({ ticketId }, callback) => {
    const agentName = socketAgents.get(socket.id);
    if (!agentName) {
      callback({ success: false, error: 'Agent not registered' });
      return;
    }

    const existingLock = ticketLocks.get(ticketId);
    if (existingLock && existingLock.socketId !== socket.id) {
      callback({ success: false, error: `Ticket locked by ${existingLock.agentName}` });
      return;
    }

    if (!existingLock) {
      ticketLocks.set(ticketId, {
        socketId: socket.id,
        agentName: agentName,
        lockedAt: Date.now(),
      });

      // Update reverse lookup
      if (!socketLocks.has(socket.id)) {
        socketLocks.set(socket.id, new Set());
      }
      socketLocks.get(socket.id).add(ticketId);

      broadcastLockUpdate(ticketId, true, socket.id, agentName);
    }

    callback({ success: true });
  });

  socket.on('unlock_ticket', ({ ticketId }, callback) => {
    const lock = ticketLocks.get(ticketId);
    if (lock && lock.socketId === socket.id) {
      ticketLocks.delete(ticketId);
      const socketLockSet = socketLocks.get(socket.id);
      if (socketLockSet) {
        socketLockSet.delete(ticketId);
        if (socketLockSet.size === 0) socketLocks.delete(socket.id);
      }
      broadcastLockUpdate(ticketId, false);
      callback({ success: true });
    } else if (callback) {
      callback({ success: false, error: 'Not holding this lock' });
    }
  });

  socket.on('update_ticket', (updatedTicket, callback) => {
    const ticketIndex = tickets.findIndex(t => t.id === updatedTicket.id);
    if (ticketIndex !== -1) {
      const lock = ticketLocks.get(updatedTicket.id);
      if (lock && lock.socketId !== socket.id) {
        callback({ success: false, error: 'Ticket locked by another agent' });
        return;
      }
      tickets[ticketIndex] = { ...tickets[ticketIndex], ...updatedTicket };
      io.emit('ticket_updated', tickets[ticketIndex]);
      callback({ success: true });
    } else {
      callback({ success: false, error: 'Ticket not found' });
    }
  });

  socket.on('disconnect', () => {
    console.log(`Socket disconnected: ${socket.id}, Agent: ${socketAgents.get(socket.id)}`);
    const released = releaseAllLocksForSocket(socket.id);
    if (released.length > 0) {
      console.log(`Released locks for ghost disconnect: ${released.join(', ')}`);
    }
    socketAgents.delete(socket.id);
  });
});

const PORT = process.env.PORT || 4000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});