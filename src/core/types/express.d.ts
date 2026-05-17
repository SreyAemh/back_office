import { Server as SocketIoServer } from "socket.io"

// Extend the Request object provided by express
declare global {
  namespace Express {
    interface Request {
      io: SocketIoServer; // Add the 'io' property of type Socket.IO Server to the Request
    };
  };
};

export {}; 
