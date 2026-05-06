import { Server as SocketIOServer, Socket } from 'socket.io';


const socketRooms = new Map<string, string>();

const roomMembers = new Map<string, Set<string>>();

export function registerWebRTCHandlers(io: SocketIOServer): void {
 
  const webrtcNamespace = io.of('/webrtc');

  webrtcNamespace.on('connection', (socket: Socket) => {
    console.log(`🔌 WebRTC peer connected: ${socket.id}`);

    socket.on('join-room', (roomId: string) => {
      if (!roomId || typeof roomId !== 'string') return;

     
      const previousRoom = socketRooms.get(socket.id);
      if (previousRoom) {
        leaveRoom(socket, previousRoom);
      }

    
      socket.join(roomId);
      socketRooms.set(socket.id, roomId);

      if (!roomMembers.has(roomId)) {
        roomMembers.set(roomId, new Set());
      }
      roomMembers.get(roomId)!.add(socket.id);

      const memberCount = roomMembers.get(roomId)!.size;
      console.log(`🏠 Socket ${socket.id} joined room "${roomId}" (${memberCount} members)`);

      
      socket.emit('room-joined', { roomId, memberCount });

      
      socket.to(roomId).emit('peer-joined', { peerId: socket.id });
    });

   
    socket.on('offer', (data: { offer: object; roomId: string }) => {
      console.log(`📡 Relaying offer from ${socket.id} in room "${data.roomId}"`);
      socket.to(data.roomId).emit('offer', {
        offer: data.offer,
        fromId: socket.id,
      });
    });

   
    socket.on('answer', (data: { answer: object; roomId: string }) => {
      console.log(`📡 Relaying answer from ${socket.id} in room "${data.roomId}"`);
      socket.to(data.roomId).emit('answer', {
        answer: data.answer,
        fromId: socket.id,
      });
    });

    socket.on('ice-candidate', (data: { candidate: object; roomId: string }) => {
      socket.to(data.roomId).emit('ice-candidate', {
        candidate: data.candidate,
        fromId: socket.id,
      });
    });


    socket.on('disconnect', (reason) => {
      console.log(`🔌 WebRTC peer disconnected: ${socket.id} (${reason})`);
      const roomId = socketRooms.get(socket.id);
      if (roomId) {
        leaveRoom(socket, roomId);
        // Notify remaining peers so they can show a "peer left" UI state.
        webrtcNamespace.to(roomId).emit('peer-left', { peerId: socket.id });
      }
    });
  });
}

function leaveRoom(socket: Socket, roomId: string): void {
  socket.leave(roomId);
  socketRooms.delete(socket.id);

  const members = roomMembers.get(roomId);
  if (members) {
    members.delete(socket.id);
    if (members.size === 0) {
      roomMembers.delete(roomId); 
    }
  }
}
