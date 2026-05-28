import { Server, Socket } from 'socket.io';
import { syncController } from '../controllers/syncController.js';
import { materialController } from '../controllers/materialController.js';
import { violationController } from '../controllers/violationController.js';

interface StudentState {
  studentId: string;
  studentName: string;
  labSessionId: string;
  socketId: string;
  isOnline: boolean;
  lastAction?: any;
  lastSeen: number;
  lastPing: number;
}

interface LabSession {
  id: string;
  classId: string;
  teacherId: string;
  students: Map<string, StudentState>;
  createdAt: number;
  actionQueue: Map<string, { data: any; timestamp: number }[]>;
  lastFlush: number;
}

const labSessions = new Map<string, LabSession>();
const studentToSession = new Map<string, string>();

const HEARTBEAT_INTERVAL = 25000;
const FLUSH_INTERVAL = 50;
const MAX_ACTIONS_PER_FLUSH = 20;

function setupSessionFlush(io: Server) {
  setInterval(() => {
    const now = Date.now();
    labSessions.forEach((session) => {
      if (now - session.lastFlush < FLUSH_INTERVAL) return;

      session.students.forEach((student) => {
        const actions = session.actionQueue.get(student.studentId);
        if (actions && actions.length > 0) {
          const toFlush = actions.splice(0, Math.min(actions.length, MAX_ACTIONS_PER_FLUSH));
          io.to(`teacher:${session.teacherId}`).emit('student_actions_batch', {
            studentId: student.studentId,
            actions: toFlush,
            timestamp: now,
          });
        }
      });

      session.lastFlush = now;
    });
  }, FLUSH_INTERVAL);
}

function setupHeartbeat(io: Server) {
  setInterval(() => {
    const now = Date.now();
    io.sockets.sockets.forEach((socket) => {
      if (now - (socket.data.lastPing || now) > HEARTBEAT_INTERVAL * 2) {
        console.log(`Socket ${socket.id} timed out, disconnecting`);
        socket.disconnect(true);
      }
    });
  }, HEARTBEAT_INTERVAL);
}

export default function setupWebSocket(io: Server) {
  io.engine.opts.pingInterval = 25000;
  io.engine.opts.pingTimeout = 60000;
  io.engine.opts.maxHttpBufferSize = 1e6;

  setupSessionFlush(io);
  setupHeartbeat(io);

  io.on('connection', (socket: Socket) => {
    console.log('Client connected:', socket.id);
    socket.data.lastPing = Date.now();

    socket.conn.on('packet', (packet) => {
      if (packet.type === 'ping') {
        socket.data.lastPing = Date.now();
      }
    });

    socket.on('heartbeat', () => {
      socket.data.lastPing = Date.now();
      socket.emit('heartbeat_ack', { timestamp: Date.now() });
    });

    socket.on('student_join', (data) => {
      try {
        syncController.handleStudentJoin(io, socket, data, labSessions, studentToSession);

        const sessionId = data.labSessionId;
        if (!labSessions.has(sessionId)) {
          labSessions.set(sessionId, {
            id: sessionId,
            classId: data.classId || 'default',
            teacherId: 'teacher-001',
            students: new Map(),
            createdAt: Date.now(),
            actionQueue: new Map(),
            lastFlush: Date.now(),
          });
        }

        const session = labSessions.get(sessionId)!;
        if (!session.actionQueue.has(data.studentId)) {
          session.actionQueue.set(data.studentId, []);
        }
      } catch (error) {
        console.error('Error in student_join:', error);
        socket.emit('error', { message: '加入会话失败' });
      }
    });

    socket.on('lab_action', (data) => {
      try {
        const session = labSessions.get(data.labSessionId);
        if (!session) return;

        const actionData = {
          studentId: data.studentId,
          actionType: data.actionType,
          payload: data.payload,
          timestamp: data.timestamp,
        };

        const queue = session.actionQueue.get(data.studentId);
        if (queue) {
          if (queue.length > 100) {
            queue.shift();
          }
          queue.push({ data: actionData, timestamp: Date.now() });
        }

        syncController.handleLabAction(io, socket, data, labSessions, studentToSession);
      } catch (error) {
        console.error('Error in lab_action:', error);
      }
    });

    socket.on('lab_action_batch', (data) => {
      try {
        const { studentId, labSessionId, actions } = data;
        const session = labSessions.get(labSessionId);
        if (!session) return;

        const queue = session.actionQueue.get(studentId);
        if (queue) {
          actions.forEach((action: any) => {
            if (queue.length > 100) queue.shift();
            queue.push({ data: action, timestamp: Date.now() });
          });
        }

        io.to(`teacher:${session.teacherId}`).emit('student_actions_batch', {
          studentId,
          actions: actions.map((a: any) => ({ data: a, timestamp: Date.now() })),
          timestamp: Date.now(),
        });
      } catch (error) {
        console.error('Error in lab_action_batch:', error);
      }
    });

    socket.on('material_consume', (data) => {
      try {
        materialController.handleMaterialConsume(io, socket, data);
      } catch (error) {
        console.error('Error in material_consume:', error);
        socket.emit('material_error', { success: false, message: '耗材扣减失败' });
      }
    });

    socket.on('teacher_broadcast', (data) => {
      try {
        syncController.handleTeacherBroadcast(io, socket, data, labSessions);
      } catch (error) {
        console.error('Error in teacher_broadcast:', error);
      }
    });

    socket.on('teacher_monitor', (data) => {
      try {
        syncController.handleTeacherMonitor(io, socket, data, labSessions);
      } catch (error) {
        console.error('Error in teacher_monitor:', error);
      }
    });

    socket.on('disconnect', (reason) => {
      console.log('Client disconnected:', socket.id, 'reason:', reason);
      try {
        syncController.handleDisconnect(io, socket, labSessions, studentToSession);
      } catch (error) {
        console.error('Error in disconnect handler:', error);
      }
    });

    socket.on('get_session_state', (data) => {
      try {
        syncController.handleGetSessionState(io, socket, data, labSessions);
      } catch (error) {
        console.error('Error in get_session_state:', error);
      }
    });

    socket.on('violation_record', (data) => {
      try {
        violationController.handleViolation(io, socket, {
          ...data,
          studentId: data.studentId,
          labSessionId: data.labSessionId || 'default',
        });
      } catch (error) {
        console.error('Error in violation_record:', error);
      }
    });

    socket.on('get_violations', (data) => {
      try {
        violationController.getViolations(io, socket, data);
      } catch (error) {
        console.error('Error in get_violations:', error);
      }
    });

    socket.on('get_violation_stats', (data) => {
      try {
        violationController.getViolationStats(io, socket, data);
      } catch (error) {
        console.error('Error in get_violation_stats:', error);
      }
    });

    socket.on('acknowledge_violation', (data) => {
      try {
        violationController.acknowledgeViolation(io, socket, data);
      } catch (error) {
        console.error('Error in acknowledge_violation:', error);
      }
    });

    socket.on('error', (error) => {
      console.error('Socket error:', socket.id, error);
    });
  });
}

export { labSessions, studentToSession };
