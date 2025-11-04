// 할일 라우터
function createTodoRouter(todoModel) {
  return {
    // 할일 목록 조회 핸들러
    getAllTodos: async (req, res) => {
      try {
        const todos = await todoModel.findAll();
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(todos));
      } catch (error) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ 
          error: '할일 목록 조회 실패', 
          message: error.message 
        }));
      }
    },
    
    // 할일 생성 핸들러
    createTodo: async (req, res) => {
      let body = '';
      
      req.on('data', chunk => {
        body += chunk.toString();
      });
      
      req.on('end', async () => {
        try {
          const data = JSON.parse(body);
          const todo = await todoModel.create(data);
          
          res.writeHead(201, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify(todo));
        } catch (error) {
          const statusCode = error.message.includes('필수') ? 400 : 500;
          res.writeHead(statusCode, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: error.message }));
        }
      });
    },
    
    // 할일 수정 핸들러
    updateTodo: async (req, res, todoId) => {
      let body = '';
      
      req.on('data', chunk => {
        body += chunk.toString();
      });
      
      req.on('end', async () => {
        try {
          const data = JSON.parse(body);
          
          // 수정 가능한 필드만 추출 (보안을 위해)
          const updateData = {};
          if (data.title !== undefined) updateData.title = data.title;
          if (data.description !== undefined) updateData.description = data.description;
          if (data.completed !== undefined) updateData.completed = data.completed;
          
          // 제목이 비어있으면 에러
          if (updateData.title !== undefined && !updateData.title.trim()) {
            res.writeHead(400, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: '할일 제목은 필수입니다.' }));
            return;
          }
          
          const updatedTodo = await todoModel.update(todoId, updateData);
          
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify(updatedTodo));
        } catch (error) {
          let statusCode = 500;
          if (error.message.includes('유효하지 않은') || error.message.includes('찾을 수 없습니다')) {
            statusCode = 404;
          } else if (error.message.includes('필수')) {
            statusCode = 400;
          }
          
          res.writeHead(statusCode, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: error.message }));
        }
      });
    },
    
    // 할일 삭제 핸들러
    deleteTodo: async (req, res, todoId) => {
      try {
        await todoModel.delete(todoId);
        
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ 
          message: '할일이 삭제되었습니다.',
          success: true
        }));
      } catch (error) {
        let statusCode = 500;
        if (error.message.includes('유효하지 않은') || error.message.includes('찾을 수 없습니다')) {
          statusCode = 404;
        }
        
        res.writeHead(statusCode, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: error.message }));
      }
    }
  };
}

module.exports = createTodoRouter;

