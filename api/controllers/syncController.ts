import { Server, Socket } from 'socket.io';

interface StudentState {
  studentId: string;
  studentName: string;
  labSessionId: string;
  socketId: string;
  isOnline: boolean;
  lastAction?: any;
  lastSeen: number;
}

interface LabSession {
  id: string;
  classId: string;
  teacherId: string;
  students: Map<string, StudentState>;
  createdAt: number;
}

export const syncController = {
  handleStudentJoin: (
    io: Server,
    socket: Socket,
    data: {
      studentId: string;
      studentName: string;
      labSessionId: string;
      classId?: string;
    },
    labSessions: Map<string, LabSession>,
    studentToSession: Map<string, string>
  ) => {
    const { studentId, studentName, labSessionId, classId = 'default' } = data;

    if (!labSessions.has(labSessionId)) {
      labSessions.set(labSessionId, {
        id: labSessionId,
        classId,
        teacherId: 'teacher-001',
        students: new Map(),
        createdAt: Date.now(),
      });
    }

    const session = labSessions.get(labSessionId)!;

    const studentState: StudentState = {
      studentId,
      studentName,
      labSessionId,
      socketId: socket.id,
      isOnline: true,
      lastSeen: Date.now(),
    };

    session.students.set(studentId, studentState);
    studentToSession.set(studentId, labSessionId);

    socket.join(`lab:${labSessionId}`);
    socket.join(`student:${studentId}`);

    socket.emit('joined_session', {
      success: true,
      sessionId: labSessionId,
      studentCount: session.students.size,
    });

    io.to(`teacher:${session.teacherId}`).emit('student_joined', {
      studentId,
      studentName,
      studentCount: session.students.size,
      timestamp: Date.now(),
    });

    console.log(`Student ${studentName} joined session ${labSessionId}`);
  },

  handleLabAction: (
    io: Server,
    socket: Socket,
    data: {
      studentId: string;
      labSessionId: string;
      actionType: string;
      payload: any;
      timestamp: number;
    },
    labSessions: Map<string, LabSession>,
    studentToSession: Map<string, string>
  ) => {
    const { studentId, labSessionId, actionType, payload, timestamp } = data;

    const session = labSessions.get(labSessionId);
    if (!session) return;

    const student = session.students.get(studentId);
    if (student) {
      student.lastAction = { actionType, payload, timestamp };
      student.lastSeen = Date.now();
    }

    io.to(`teacher:${session.teacherId}`).emit('student_action', {
      studentId,
      actionType,
      payload,
      timestamp,
    });

    console.log(`Student ${studentId} action: ${actionType}`);
  },

  handleTeacherBroadcast: (
    io: Server,
    socket: Socket,
    data: {
      teacherId: string;
      labSessionId: string;
      broadcastType: string;
      targetStudentIds?: string[];
      message?: string;
    },
    labSessions: Map<string, LabSession>
  ) => {
    const { teacherId, labSessionId, broadcastType, targetStudentIds, message } = data;

    socket.join(`teacher:${teacherId}`);

    const room = `lab:${labSessionId}`;

    if (targetStudentIds && targetStudentIds.length > 0) {
      targetStudentIds.forEach((studentId) => {
        io.to(`student:${studentId}`).emit('teacher_message', {
          broadcastType,
          message,
          timestamp: Date.now(),
        });
      });
    } else {
      io.to(room).emit('teacher_message', {
        broadcastType,
        message,
        timestamp: Date.now(),
      });
    }

    console.log(`Teacher broadcast: ${broadcastType} to ${labSessionId}`);
  },

  handleTeacherMonitor: (
    io: Server,
    socket: Socket,
    data: {
      teacherId: string;
      labSessionId: string;
    },
    labSessions: Map<string, LabSession>
  ) => {
    const { teacherId, labSessionId } = data;

    socket.join(`teacher:${teacherId}`);

    const session = labSessions.get(labSessionId);
    if (session) {
      const studentsList = Array.from(session.students.values()).map((s) => ({
        studentId: s.studentId,
        studentName: s.studentName,
        isOnline: s.isOnline,
        lastAction: s.lastAction,
        lastSeen: s.lastSeen,
      }));

      socket.emit('session_state', {
        sessionId: labSessionId,
        students: studentsList,
        studentCount: studentsList.length,
      });
    }
  },

  handleGetSessionState: (
    io: Server,
    socket: Socket,
    data: {
      labSessionId: string;
    },
    labSessions: Map<string, LabSession>
  ) => {
    const { labSessionId } = data;
    const session = labSessions.get(labSessionId);

    if (session) {
      const studentsList = Array.from(session.students.values()).map((s) => ({
        studentId: s.studentId,
        studentName: s.studentName,
        isOnline: s.isOnline,
        lastAction: s.lastAction,
        lastSeen: s.lastSeen,
      }));

      socket.emit('session_state', {
        sessionId: labSessionId,
        students: studentsList,
        studentCount: studentsList.length,
      });
    } else {
      socket.emit('session_state', {
        sessionId: labSessionId,
        students: [],
        studentCount: 0,
      });
    }
  },

  handleDisconnect: (
    io: Server,
    socket: Socket,
    labSessions: Map<string, LabSession>,
    studentToSession: Map<string, string>
  ) => {
    for (const [studentId, sessionId] of studentToSession) {
      const session = labSessions.get(sessionId);
      if (session) {
        const student = session.students.get(studentId);
        if (student && student.socketId === socket.id) {
          student.isOnline = false;
          student.lastSeen = Date.now();

          io.to(`teacher:${session.teacherId}`).emit('student_left', {
            studentId,
            studentName: student.studentName,
            timestamp: Date.now(),
          });
        }
      }
    }
  },
};
