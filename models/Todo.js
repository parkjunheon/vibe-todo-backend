const { ObjectId } = require('mongodb');

class Todo {
  constructor(db) {
    this.collection = db.collection('todos');
    this.initIndexes();
  }

  // MongoDB 문서를 프론트엔드 형식으로 변환 (_id -> id)
  transformTodo(todo) {
    if (!todo) return null;
    const transformed = {
      id: todo._id.toString(),
      title: todo.title,
      description: todo.description,
      completed: todo.completed,
      createdAt: todo.createdAt,
      updatedAt: todo.updatedAt
    };
    return transformed;
  }

  // 배열 변환
  transformTodos(todos) {
    return todos.map(todo => this.transformTodo(todo)).filter(todo => todo !== null);
  }

  // 인덱스 생성
  async initIndexes() {
    try {
      await this.collection.createIndex({ createdAt: -1 });
      await this.collection.createIndex({ completed: 1 });
      console.log('Todo 컬렉션 인덱스가 생성되었습니다.');
    } catch (error) {
      console.error('인덱스 생성 실패:', error);
    }
  }

  // 할일 생성
  async create(todoData) {
    const todo = {
      title: todoData.title || '',
      description: todoData.description || '',
      completed: false,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    // 제목 필수 검증
    if (!todo.title.trim()) {
      throw new Error('할일 제목은 필수입니다.');
    }

    const result = await this.collection.insertOne(todo);
    const insertedTodo = {
      ...todo,
      _id: result.insertedId
    };
    return this.transformTodo(insertedTodo);
  }

  // 모든 할일 조회
  async findAll() {
    const todos = await this.collection.find({}).sort({ createdAt: -1 }).toArray();
    return this.transformTodos(todos);
  }

  // ID로 할일 조회
  async findById(id) {
    if (!ObjectId.isValid(id)) {
      throw new Error('유효하지 않은 ID입니다.');
    }
    const todo = await this.collection.findOne({ _id: new ObjectId(id) });
    return this.transformTodo(todo);
  }

  // 할일 수정
  async update(id, updateData) {
    if (!ObjectId.isValid(id)) {
      throw new Error('유효하지 않은 ID입니다.');
    }

    const update = {
      ...updateData,
      updatedAt: new Date()
    };

    const result = await this.collection.updateOne(
      { _id: new ObjectId(id) },
      { $set: update }
    );

    if (result.matchedCount === 0) {
      throw new Error('할일을 찾을 수 없습니다.');
    }

    return await this.findById(id);
  }

  // 할일 삭제
  async delete(id) {
    if (!ObjectId.isValid(id)) {
      throw new Error('유효하지 않은 ID입니다.');
    }

    const result = await this.collection.deleteOne({ _id: new ObjectId(id) });

    if (result.deletedCount === 0) {
      throw new Error('할일을 찾을 수 없습니다.');
    }

    return { success: true };
  }

  // 완료 상태 토글
  async toggleComplete(id) {
    const todo = await this.findById(id);
    if (!todo) {
      throw new Error('할일을 찾을 수 없습니다.');
    }

    return await this.update(id, { completed: !todo.completed });
  }
}

module.exports = Todo;

