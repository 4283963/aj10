import { io } from 'socket.io-client';

const SERVER_URL = 'http://localhost:3002';
const STUDENT_COUNT = 50;
const ACTIONS_PER_STUDENT = 100;
const ACTION_INTERVAL = 100;

console.log(`Starting load test with ${STUDENT_COUNT} students...`);
console.log(`Each student will send ${ACTIONS_PER_STUDENT} actions`);

const students = [];
let connectedCount = 0;
let actionsSent = 0;
let actionsReceived = 0;
let errors = 0;

function createStudent(index) {
  return new Promise((resolve) => {
    const studentId = `student-${index}`;
    const studentName = `学生${index}`;
    const labSessionId = 'class-101';

    const socket = io(SERVER_URL, {
      transports: ['websocket'],
      reconnection: true,
      reconnectionAttempts: 5,
      timeout: 10000,
    });

    socket.on('connect', () => {
      connectedCount++;
      console.log(`[${studentId}] Connected (${connectedCount}/${STUDENT_COUNT})`);
      
      socket.emit('student_join', {
        studentId,
        studentName,
        labSessionId,
      });
    });

    socket.on('joined_session', (data) => {
      console.log(`[${studentId}] Joined session:`, data);
      resolve({ socket, studentId });
    });

    socket.on('connect_error', (err) => {
      errors++;
      console.error(`[${studentId}] Connect error:`, err.message);
      resolve({ socket: null, studentId });
    });

    socket.on('error', (err) => {
      errors++;
      console.error(`[${studentId}] Error:`, err);
    });

    socket.on('disconnect', (reason) => {
      console.log(`[${studentId}] Disconnected:`, reason);
    });
  });
}

async function sendActions(student, index) {
  const { socket, studentId } = student;
  if (!socket) return;

  const labSessionId = 'class-101';
  const actionTypes = ['component_add', 'component_update', 'connection_add', 'switch_toggle'];

  for (let i = 0; i < ACTIONS_PER_STUDENT; i++) {
    if (!socket.connected) {
      console.log(`[${studentId}] Socket disconnected, stopping actions`);
      break;
    }

    const actionType = actionTypes[Math.floor(Math.random() * actionTypes.length)];
    const payload = {
      componentId: `comp-${index}-${i}`,
      type: 'resistor',
      position: { x: Math.random() * 10, y: Math.random() * 6 },
      value: Math.random() * 100,
    };

    socket.emit('lab_action', {
      studentId,
      labSessionId,
      actionType,
      payload,
      timestamp: Date.now(),
    });

    actionsSent++;
    
    if (i % 20 === 0) {
      console.log(`[${studentId}] Sent ${i + 1}/${ACTIONS_PER_STUDENT} actions`);
    }

    await new Promise(r => setTimeout(r, ACTION_INTERVAL + Math.random() * 50));
  }

  console.log(`[${studentId}] Completed all actions`);
}

async function runTest() {
  console.log('\n=== Creating student connections ===');
  const startTime = Date.now();

  const createPromises = [];
  for (let i = 0; i < STUDENT_COUNT; i++) {
    createPromises.push(createStudent(i));
    await new Promise(r => setTimeout(r, 100));
  }

  const results = await Promise.all(createPromises);
  const connectedStudents = results.filter(r => r.socket);
  
  console.log(`\n=== Connection Summary ===`);
  console.log(`Total students: ${STUDENT_COUNT}`);
  console.log(`Connected: ${connectedStudents.length}`);
  console.log(`Errors: ${errors}`);
  console.log(`Time taken: ${Date.now() - startTime}ms`);

  if (connectedStudents.length === 0) {
    console.error('No students connected, aborting test');
    process.exit(1);
  }

  console.log(`\n=== Starting action stress test ===`);
  const actionStartTime = Date.now();

  const actionPromises = connectedStudents.map((student, idx) => 
    sendActions(student, idx)
  );

  await Promise.all(actionPromises);

  console.log(`\n=== Test Complete ===`);
  console.log(`Total actions sent: ${actionsSent}`);
  console.log(`Total errors: ${errors}`);
  console.log(`Action test time: ${Date.now() - actionStartTime}ms`);
  console.log(`Average actions/sec: ${(actionsSent / ((Date.now() - actionStartTime) / 1000)).toFixed(2)}`);
  console.log(`Total test time: ${Date.now() - startTime}ms`);

  console.log('\n=== Cleanup ===');
  results.forEach(({ socket }) => {
    if (socket) socket.disconnect();
  });

  console.log('Load test completed successfully!');
  process.exit(0);
}

runTest().catch((err) => {
  console.error('Load test failed:', err);
  process.exit(1);
});
