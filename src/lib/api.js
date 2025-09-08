const API_BASE = 'http://localhost:5174/api';

// API 헬퍼 함수들
export const api = {
  // 그래프 조회
  async getGraph() {
    const response = await fetch(`${API_BASE}/graph`);
    if (!response.ok) throw new Error('Failed to fetch graph');
    return response.json();
  },

  // 객체 생성
  async createObject(type, name, xattrs = {}) {
    const response = await fetch(`${API_BASE}/object`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, name, xattrs })
    });
    if (!response.ok) throw new Error('Failed to create object');
    return response.json();
  },

  // 엣지 생성
  async createEdge(parent, child, rel, name = '') {
    const response = await fetch(`${API_BASE}/edge`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ parent, child, rel, name })
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to create edge');
    }
    return response.json();
  },

  // 뷰 생성
  async createView(dirId, name, expr) {
    const response = await fetch(`${API_BASE}/view`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ dirId, name, expr })
    });
    if (!response.ok) throw new Error('Failed to create view');
    return response.json();
  },

  // 디렉토리 리스트
  async listDirectory(dirId) {
    const response = await fetch(`${API_BASE}/list/${dirId}`);
    if (!response.ok) throw new Error('Failed to list directory');
    return response.json();
  },

  // 경로 해결
  async resolvePath(path) {
    const response = await fetch(`${API_BASE}/resolve?path=${encodeURIComponent(path)}`);
    if (!response.ok) throw new Error('Failed to resolve path');
    return response.json();
  },

  // 파일 업로드
  async uploadFile(file) {
    const formData = new FormData();
    formData.append('file', file);
    
    const response = await fetch(`${API_BASE}/upload`, {
      method: 'POST',
      body: formData
    });
    if (!response.ok) throw new Error('Failed to upload file');
    return response.json();
  },

  // 정책 업데이트
  async updatePolicy(objId, secPatch) {
    const response = await fetch(`${API_BASE}/policy`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ objId, secPatch })
    });
    if (!response.ok) throw new Error('Failed to update policy');
    return response.json();
  },

  // 프린트 토큰 요청
  async requestPrintToken(objId) {
    const response = await fetch(`${API_BASE}/print`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ objId })
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to request print token');
    }
    return response.json();
  },

  // 파일 열기
  async openFile(objId) {
    const response = await fetch(`${API_BASE}/open/${objId}`);
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to open file');
    }
    return response;
  }
};

// 뷰 표현식 평가 함수
export function evaluateViewExpression(expr, objects) {
  // 간단한 표현식 파서 (tag:research, name:*.txt 등)
  const results = [];
  
  if (expr.startsWith('tag:')) {
    const tag = expr.substring(4);
    results.push(...objects.filter(obj => 
      obj.xattrs.tags && obj.xattrs.tags.includes(tag)
    ));
  } else if (expr.startsWith('name:')) {
    const pattern = expr.substring(5);
    const regex = new RegExp(pattern.replace(/\*/g, '.*'));
    results.push(...objects.filter(obj => regex.test(obj.name)));
  } else if (expr.startsWith('type:')) {
    const type = expr.substring(5);
    results.push(...objects.filter(obj => obj.type === type));
  }
  
  return results;
}
