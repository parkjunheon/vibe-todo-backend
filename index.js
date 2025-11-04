// Todo Backend Server
require('dotenv').config();
const http = require('http');
const { MongoClient } = require('mongodb');
const Todo = require('./models/Todo');
const createTodoRouter = require('./routers/todoRoutes');

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/todo-db';
const DB_NAME = 'todo-db';

// 환경변수 로드 확인
if (process.env.MONGO_URI) {
  console.log('✓ 환경변수 MONGO_URI가 성공적으로 로드되었습니다.');
} else {
  console.warn('⚠ 경고: 환경변수 MONGO_URI를 찾을 수 없습니다. 기본값을 사용합니다.');
}

// MongoDB 연결
const client = new MongoClient(MONGO_URI);
let db;
let todoModel;
let todoRouter;

async function connectDB() {
  try {
    await client.connect();
    console.log('연결성공');
    
    // 데이터베이스 선택
    db = client.db(DB_NAME);
    
    // Todo 모델 초기화
    todoModel = new Todo(db);
    
    // Todo 라우터 초기화
    todoRouter = createTodoRouter(todoModel);
    
    console.log(`데이터베이스 '${DB_NAME}'의 Todo 모델이 준비되었습니다.`);
    
    return client;
  } catch (error) {
    console.error('MongoDB 연결 실패:', error);
    process.exit(1);
  }
}

// 서버 생성
const server = http.createServer(async (req, res) => {
  // CORS 헤더 설정
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  
  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }
  
  const url = new URL(req.url, `http://${req.headers.host}`);
  
  // 기본 경로
  if (url.pathname === '/' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ 
      message: 'Todo Backend API is running!',
      status: 'OK',
      database: DB_NAME
    }));
    return;
  }
  
  // 할일 목록 조회 (/api/todos 또는 /todos)
  if ((url.pathname === '/api/todos' || url.pathname === '/todos') && req.method === 'GET') {
    todoRouter.getAllTodos(req, res);
    return;
  }
  
  // 할일 생성 (/api/todos 또는 /todos)
  if ((url.pathname === '/api/todos' || url.pathname === '/todos') && req.method === 'POST') {
    todoRouter.createTodo(req, res);
    return;
  }
  
  // 할일 수정/삭제 (/api/todos/:id 또는 /todos/:id)
  const todoIdMatch = url.pathname.match(/^\/(?:api\/)?todos\/([^\/]+)$/);
  if (todoIdMatch) {
    const todoId = todoIdMatch[1];
    
    // undefined 문자열 체크
    if (!todoId || todoId === 'undefined' || todoId === 'null') {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ 
        error: '유효하지 않은 할일 ID입니다.',
        message: '할일 ID가 제공되지 않았습니다.'
      }));
      return;
    }
    
    if (req.method === 'PUT') {
      todoRouter.updateTodo(req, res, todoId);
      return;
    }
    
    if (req.method === 'DELETE') {
      todoRouter.deleteTodo(req, res, todoId);
      return;
    }
  }
  
  // 404 처리
  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Not Found' }));
});

// MongoDB 연결 후 서버 시작
connectDB().then(() => {
  server.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
  });
}).catch(error => {
  console.error('서버 시작 실패:', error);
  process.exit(1);
});

