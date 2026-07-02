import { io } from 'socket.io-client';

const defaultHost = typeof window !== 'undefined' ? window.location.hostname : 'localhost';

export const SERVER_URL = import.meta.env.VITE_SERVER_URL || `http://${defaultHost}:4000`;

// autoConnect: false so we can identify() the user before the server
// starts routing conversations/presence to this socket.
export const socket = io(SERVER_URL, { autoConnect: false });
