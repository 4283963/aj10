import { Server, Socket } from 'socket.io';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface ViolationRecord {
  id: string;
  studentId: string;
  studentName: string;
  labSessionId: string;
  dangerId: string;
  dangerName: string;
  description: string;
  beakerId: string;
  timestamp: number;
  acknowledged: boolean;
}

let violations: ViolationRecord[] = [];

function loadViolations(): void {
  try {
    const filePath = path.join(__dirname, '../data/violations.json');
    if (fs.existsSync(filePath)) {
      const data = fs.readFileSync(filePath, 'utf-8');
      violations = JSON.parse(data);
    }
  } catch (error) {
    console.error('Error loading violations:', error);
    violations = [];
  }
}

function saveViolations(): void {
  try {
    const dirPath = path.join(__dirname, '../data');
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
    }
    
    const filePath = path.join(dirPath, 'violations.json');
    fs.writeFileSync(filePath, JSON.stringify(violations, null, 2), 'utf-8');
  } catch (error) {
    console.error('Error saving violations:', error);
  }
}

loadViolations();

export const violationController = {
  handleViolation: (
    io: Server,
    socket: Socket,
    data: {
      studentId: string;
      studentName?: string;
      labSessionId: string;
      dangerId: string;
      dangerName: string;
      description: string;
      beakerId: string;
      timestamp: number;
    }
  ): void => {
    const record: ViolationRecord = {
      id: `violation-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      studentId: data.studentId,
      studentName: data.studentName || 'Unknown',
      labSessionId: data.labSessionId,
      dangerId: data.dangerId,
      dangerName: data.dangerName,
      description: data.description,
      beakerId: data.beakerId,
      timestamp: data.timestamp || Date.now(),
      acknowledged: false,
    };

    violations.push(record);
    
    if (violations.length > 5000) {
      violations = violations.slice(-2000);
    }
    
    saveViolations();

    io.to(`teacher:${data.labSessionId}`).emit('violation_recorded', {
      ...record,
      type: 'danger_operation',
    });

    io.to(`teacher:default`).emit('violation_recorded', {
      ...record,
      type: 'danger_operation',
    });

    socket.emit('violation_acknowledged', {
      success: true,
      message: '违规操作已记录',
      recordId: record.id,
    });

    console.log(`[Violation] Student ${data.studentId}: ${data.dangerName}`);
  },

  getViolations: (
    io: Server,
    socket: Socket,
    data: {
      teacherId: string;
      labSessionId?: string;
      studentId?: string;
      limit?: number;
    }
  ): void => {
    let filteredViolations = violations;

    if (data.labSessionId) {
      filteredViolations = filteredViolations.filter(
        (v) => v.labSessionId === data.labSessionId
      );
    }

    if (data.studentId) {
      filteredViolations = filteredViolations.filter(
        (v) => v.studentId === data.studentId
      );
    }

    const limit = data.limit || 100;
    const result = filteredViolations.slice(-limit).reverse();

    socket.emit('violations_list', {
      violations: result,
      total: filteredViolations.length,
    });
  },

  acknowledgeViolation: (
    io: Server,
    socket: Socket,
    data: {
      teacherId: string;
      violationId: string;
    }
  ): void => {
    const violation = violations.find((v) => v.id === data.violationId);
    
    if (violation) {
      violation.acknowledged = true;
      saveViolations();

      socket.emit('violation_acknowledged_teacher', {
        success: true,
        violationId: data.violationId,
      });
    }
  },

  getViolationStats: (
    io: Server,
    socket: Socket,
    data: {
      teacherId: string;
      labSessionId?: string;
    }
  ): void => {
    let filteredViolations = violations;

    if (data.labSessionId) {
      filteredViolations = filteredViolations.filter(
        (v) => v.labSessionId === data.labSessionId
      );
    }

    const stats = {
      total: filteredViolations.length,
      byStudent: filteredViolations.reduce((acc, v) => {
        if (!acc[v.studentId]) {
          acc[v.studentId] = {
            studentId: v.studentId,
            studentName: v.studentName,
            count: 0,
          };
        }
        acc[v.studentId].count++;
        return acc;
      }, {} as Record<string, { studentId: string; studentName: string; count: number }>),
      byType: filteredViolations.reduce((acc, v) => {
        if (!acc[v.dangerId]) {
          acc[v.dangerId] = {
            dangerId: v.dangerId,
            dangerName: v.dangerName,
            count: 0,
          };
        }
        acc[v.dangerId].count++;
        return acc;
      }, {} as Record<string, { dangerId: string; dangerName: string; count: number }>),
    };

    socket.emit('violation_stats', stats);
  },
};

export { violations, ViolationRecord };
