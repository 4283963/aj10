import { useEffect, useRef, useCallback, useState } from "react";
import { io, Socket } from "socket.io-client";

interface UseWebSocketOptions {
  url?: string;
  autoConnect?: boolean;
  batchInterval?: number;
  maxBatchSize?: number;
}

interface PendingAction {
  studentId: string;
  labSessionId: string;
  actionType: string;
  payload: any;
  timestamp: number;
}

export function useWebSocket({
  url = "http://localhost:3002",
  autoConnect = true,
  batchInterval = 50,
  maxBatchSize = 20,
}: UseWebSocketOptions = {}) {
  const socketRef = useRef<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [lastMessage, setLastMessage] = useState<any>(null);
  const reconnectAttemptsRef = useRef(0);
  const heartbeatIntervalRef = useRef<number | null>(null);
  const batchIntervalRef = useRef<number | null>(null);
  const pendingActionsRef = useRef<PendingAction[]>([]);
  const isReconnectingRef = useRef(false);

  const flushBatch = useCallback(() => {
    if (pendingActionsRef.current.length === 0) return;
    if (!socketRef.current?.connected) return;

    const toSend = pendingActionsRef.current.splice(0, Math.min(pendingActionsRef.current.length, maxBatchSize));
    
    if (toSend.length === 1) {
      socketRef.current.emit("lab_action", toSend[0]);
    } else if (toSend.length > 1) {
      const first = toSend[0];
      socketRef.current.emit("lab_action_batch", {
        studentId: first.studentId,
        labSessionId: first.labSessionId,
        actions: toSend.map(a => ({
          actionType: a.actionType,
          payload: a.payload,
          timestamp: a.timestamp,
        })),
      });
    }
  }, [maxBatchSize]);

  const startHeartbeat = useCallback((socket: Socket) => {
    if (heartbeatIntervalRef.current) {
      clearInterval(heartbeatIntervalRef.current);
    }
    
    heartbeatIntervalRef.current = window.setInterval(() => {
      if (socket.connected) {
        socket.emit("heartbeat");
      }
    }, 20000);
  }, []);

  const stopHeartbeat = useCallback(() => {
    if (heartbeatIntervalRef.current) {
      clearInterval(heartbeatIntervalRef.current);
      heartbeatIntervalRef.current = null;
    }
  }, []);

  const startBatching = useCallback(() => {
    if (batchIntervalRef.current) {
      clearInterval(batchIntervalRef.current);
    }
    batchIntervalRef.current = window.setInterval(flushBatch, batchInterval);
  }, [batchInterval, flushBatch]);

  const stopBatching = useCallback(() => {
    if (batchIntervalRef.current) {
      clearInterval(batchIntervalRef.current);
      batchIntervalRef.current = null;
    }
  }, []);

  const connect = useCallback(() => {
    if (socketRef.current?.connected) return;
    if (isReconnectingRef.current) return;

    isReconnectingRef.current = true;

    const socket = io(url, {
      transports: ["websocket", "polling"],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout: 20000,
    });

    socket.on("connect", () => {
      console.log("WebSocket connected");
      setIsConnected(true);
      reconnectAttemptsRef.current = 0;
      isReconnectingRef.current = false;
      startHeartbeat(socket);
      startBatching();
    });

    socket.on("disconnect", (reason) => {
      console.log("WebSocket disconnected:", reason);
      setIsConnected(false);
      stopHeartbeat();
      stopBatching();
      
      if (reason === "io server disconnect") {
        isReconnectingRef.current = false;
      }
    });

    socket.on("connect_error", (error) => {
      console.error("WebSocket connect error:", error.message);
      reconnectAttemptsRef.current++;
      if (reconnectAttemptsRef.current >= 10) {
        console.error("Max reconnection attempts reached");
        isReconnectingRef.current = false;
      }
    });

    socket.on("heartbeat_ack", (data) => {
    });

    socket.on("message", (data) => {
      setLastMessage(data);
    });

    socket.on("teacher_message", (data) => {
      setLastMessage({ type: "teacher_message", ...data });
    });

    socket.on("joined_session", (data) => {
      setLastMessage({ type: "joined_session", ...data });
    });

    socket.on("session_state", (data) => {
      setLastMessage({ type: "session_state", ...data });
    });

    socket.on("student_action", (data) => {
      setLastMessage({ type: "student_action", ...data });
    });

    socket.on("student_actions_batch", (data) => {
      setLastMessage({ type: "student_actions_batch", ...data });
    });

    socket.on("student_joined", (data) => {
      setLastMessage({ type: "student_joined", ...data });
    });

    socket.on("student_left", (data) => {
      setLastMessage({ type: "student_left", ...data });
    });

    socket.on("material_consumed", (data) => {
      setLastMessage({ type: "material_consumed", ...data });
    });

    socket.on("material_error", (data) => {
      setLastMessage({ type: "material_error", ...data });
    });

    socket.on("material_update", (data) => {
      setLastMessage({ type: "material_update", ...data });
    });

    socket.on("error", (error) => {
      console.error("WebSocket error:", error);
    });

    socketRef.current = socket;
  }, [url, startHeartbeat, startBatching, stopHeartbeat, stopBatching]);

  const disconnect = useCallback(() => {
    flushBatch();
    stopHeartbeat();
    stopBatching();
    pendingActionsRef.current = [];
    
    if (socketRef.current) {
      socketRef.current.disconnect();
      socketRef.current = null;
    }
    setIsConnected(false);
    isReconnectingRef.current = false;
  }, [flushBatch, stopHeartbeat, stopBatching]);

  const send = useCallback((event: string, data: any) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit(event, data);
    }
  }, []);

  const joinLabSession = useCallback(
    (studentId: string, studentName: string, labSessionId: string) => {
      send("student_join", {
        studentId,
        studentName,
        labSessionId,
      });
    },
    [send]
  );

  const sendLabAction = useCallback(
    (
      studentId: string,
      labSessionId: string,
      actionType: string,
      payload: any,
      immediate = false
    ) => {
      const action: PendingAction = {
        studentId,
        labSessionId,
        actionType,
        payload,
        timestamp: Date.now(),
      };

      if (immediate || actionType === "component_add" || actionType === "component_remove") {
        if (socketRef.current?.connected) {
          socketRef.current.emit("lab_action", action);
        }
      } else {
        if (pendingActionsRef.current.length > 200) {
          pendingActionsRef.current.shift();
        }
        pendingActionsRef.current.push(action);
      }
    },
    []
  );

  const consumeMaterial = useCallback(
    (
      studentId: string,
      materialId: string,
      amount: number,
      labSessionId: string
    ) => {
      send("material_consume", {
        studentId,
        materialId,
        amount,
        labSessionId,
      });
    },
    [send]
  );

  const teacherBroadcast = useCallback(
    (
      teacherId: string,
      labSessionId: string,
      broadcastType: string,
      message?: string,
      targetStudentIds?: string[]
    ) => {
      send("teacher_broadcast", {
        teacherId,
        labSessionId,
        broadcastType,
        message,
        targetStudentIds,
      });
    },
    [send]
  );

  const teacherMonitor = useCallback(
    (teacherId: string, labSessionId: string) => {
      send("teacher_monitor", {
        teacherId,
        labSessionId,
      });
    },
    [send]
  );

  const getSessionState = useCallback(
    (labSessionId: string) => {
      send("get_session_state", {
        labSessionId,
      });
    },
    [send]
  );

  const recordViolation = useCallback(
    (
      studentId: string,
      studentName: string,
      labSessionId: string,
      dangerId: string,
      dangerName: string,
      description: string,
      beakerId: string
    ) => {
      send("violation_record", {
        studentId,
        studentName,
        labSessionId,
        dangerId,
        dangerName,
        description,
        beakerId,
        timestamp: Date.now(),
      });
    },
    [send]
  );

  const getViolations = useCallback(
    (
      teacherId: string,
      labSessionId?: string,
      studentId?: string,
      limit?: number
    ) => {
      send("get_violations", {
        teacherId,
        labSessionId,
        studentId,
        limit,
      });
    },
    [send]
  );

  const getViolationStats = useCallback(
    (teacherId: string, labSessionId?: string) => {
      send("get_violation_stats", {
        teacherId,
        labSessionId,
      });
    },
    [send]
  );

  const acknowledgeViolation = useCallback(
    (teacherId: string, violationId: string) => {
      send("acknowledge_violation", {
        teacherId,
        violationId,
      });
    },
    [send]
  );

  useEffect(() => {
    if (autoConnect) {
      connect();
    }

    return () => {
      disconnect();
    };
  }, [connect, disconnect, autoConnect]);

  return {
    socket: socketRef.current,
    isConnected,
    lastMessage,
    connect,
    disconnect,
    send,
    joinLabSession,
    sendLabAction,
    consumeMaterial,
    teacherBroadcast,
    teacherMonitor,
    getSessionState,
    flushBatch,
    recordViolation,
    getViolations,
    getViolationStats,
    acknowledgeViolation,
  };
}
