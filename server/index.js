const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const app = express();
const PORT = 5174;

// CORS 설정
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// uploads 폴더 경로 설정
const uploadsDir = path.join(__dirname, '..', 'uploads');
const filesDir = path.join(uploadsDir, 'files');
const graphPath = path.join(uploadsDir, 'graph.json');
const policyLogPath = path.join(uploadsDir, 'policy.log');

// 폴더 생성
[uploadsDir, filesDir].forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

// 서버 시크릿 (HMAC용)
const SERVER_SECRET = 'webos-secret-key';

// 그래프 초기화
function initializeGraph() {
  if (!fs.existsSync(graphPath)) {
    const initialGraph = {
      objects: [
        {
          id: 'root',
          type: 'dir',
          name: 'root',
          size: 0,
          mtime: new Date().toISOString(),
          xattrs: {}
        }
      ],
      edges: [],
      views: []
    };
    fs.writeFileSync(graphPath, JSON.stringify(initialGraph, null, 2));
  }
}

// 그래프 로드
function loadGraph() {
  try {
    const data = fs.readFileSync(graphPath, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    console.error('Error loading graph:', error);
    initializeGraph();
    return loadGraph();
  }
}

// 그래프 저장
function saveGraph(graph) {
  fs.writeFileSync(graphPath, JSON.stringify(graph, null, 2));
}

// DAG 사이클 체크
function hasCycle(graph, parentId, childId) {
  const visited = new Set();
  const recStack = new Set();
  
  function dfs(nodeId) {
    if (recStack.has(nodeId)) return true;
    if (visited.has(nodeId)) return false;
    
    visited.add(nodeId);
    recStack.add(nodeId);
    
    const children = graph.edges
      .filter(edge => edge.parent === nodeId && edge.rel === 'parent-of')
      .map(edge => edge.child);
    
    for (const child of children) {
      if (dfs(child)) return true;
    }
    
    recStack.delete(nodeId);
    return false;
  }
  
  // 임시로 엣지 추가해서 사이클 체크
  graph.edges.push({ parent: parentId, child: childId, rel: 'parent-of' });
  const hasCycleResult = dfs(parentId);
  graph.edges.pop(); // 임시 엣지 제거
  
  return hasCycleResult;
}

// 정책 로그 추가
function appendPolicyLog(event) {
  const logEntry = JSON.stringify({ ...event, timestamp: new Date().toISOString() }) + '\n';
  fs.appendFileSync(policyLogPath, logEntry);
}

// Multer 설정
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, filesDir);
  },
  filename: (req, file, cb) => {
    const id = crypto.randomUUID();
    cb(null, `${id}_${file.originalname}`);
  },
});
const upload = multer({ storage: storage });

// 서버 시작시 그래프 초기화
initializeGraph();

// API 엔드포인트

// 그래프 조회
app.get('/api/graph', (req, res) => {
  try {
    const graph = loadGraph();
    res.json(graph);
  } catch (error) {
    res.status(500).json({ error: 'Failed to load graph' });
  }
});

// 객체 생성
app.post('/api/object', (req, res) => {
  try {
    const { type, name, xattrs = {} } = req.body;
    
    if (!type || !name) {
      return res.status(400).json({ error: 'Type and name are required' });
    }
    
    const graph = loadGraph();
    const id = crypto.randomUUID();
    
    const newObject = {
      id,
      type,
      name,
      size: 0,
      mtime: new Date().toISOString(),
      xattrs
    };
    
    graph.objects.push(newObject);
    saveGraph(graph);
    
    res.json(newObject);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create object' });
  }
});

// 엣지 생성
app.post('/api/edge', (req, res) => {
  try {
    const { parent, child, rel, name = '' } = req.body;
    
    if (!parent || !child || !rel) {
      return res.status(400).json({ error: 'Parent, child, and rel are required' });
    }
    
    const graph = loadGraph();
    
    // DAG 체크 (parent-of 관계만)
    if (rel === 'parent-of' && hasCycle(graph, parent, child)) {
      return res.status(400).json({ error: 'Creating this edge would create a cycle' });
    }
    
    const newEdge = {
      id: crypto.randomUUID(),
      parent,
      child,
      rel,
      name
    };
    
    graph.edges.push(newEdge);
    saveGraph(graph);
    
    res.json(newEdge);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create edge' });
  }
});

// 뷰 생성
app.post('/api/view', (req, res) => {
  try {
    const { dirId, name, expr } = req.body;
    
    if (!dirId || !name || !expr) {
      return res.status(400).json({ error: 'DirId, name, and expr are required' });
    }
    
    const graph = loadGraph();
    const id = crypto.randomUUID();
    
    const newView = { id, dirId, name, expr };
    graph.views.push(newView);
    saveGraph(graph);
    
    res.json(newView);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create view' });
  }
});

// 디렉토리 리스트
app.get('/api/list/:dirId', (req, res) => {
  try {
    const { dirId } = req.params;
    const graph = loadGraph();
    
    const childIds = graph.edges
      .filter(edge => edge.parent === dirId && edge.rel === 'parent-of')
      .map(edge => edge.child);
    
    const children = graph.objects.filter(obj => childIds.includes(obj.id));
    
    res.json(children);
  } catch (error) {
    res.status(500).json({ error: 'Failed to list directory' });
  }
});

// 경로 해결
app.get('/api/resolve', (req, res) => {
  try {
    const { path: requestPath } = req.query;
    
    if (!requestPath) {
      return res.status(400).json({ error: 'Path is required' });
    }
    
    const graph = loadGraph();
    const pathParts = requestPath.split('/').filter(part => part);
    
    let currentId = 'root';
    
    for (const part of pathParts) {
      const childEdges = graph.edges.filter(edge => 
        edge.parent === currentId && 
        edge.rel === 'parent-of'
      );
      
      const childId = childEdges.find(edge => {
        const childObj = graph.objects.find(obj => obj.id === edge.child);
        return childObj && childObj.name === part;
      })?.child;
      
      if (!childId) {
        return res.status(404).json({ error: `Path not found: ${part}` });
      }
      
      currentId = childId;
    }
    
    const object = graph.objects.find(obj => obj.id === currentId);
    res.json(object);
  } catch (error) {
    res.status(500).json({ error: 'Failed to resolve path' });
  }
});

// 파일 업로드
app.post('/api/upload', upload.single('file'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }
    
    const graph = loadGraph();
    const id = req.file.filename.split('_')[0];
    
    const fileObject = {
      id,
      type: 'file',
      name: req.file.originalname,
      size: req.file.size,
      mtime: new Date().toISOString(),
      xattrs: {
        filename: req.file.filename,
        mimetype: req.file.mimetype || 'application/octet-stream'
      }
    };
    
    graph.objects.push(fileObject);
    saveGraph(graph);
    
    res.json({ 
      message: 'File uploaded successfully', 
      object: fileObject 
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to upload file' });
  }
});

// 정책 업데이트
app.post('/api/policy', (req, res) => {
  try {
    const { objId, secPatch } = req.body;
    
    if (!objId || !secPatch) {
      return res.status(400).json({ error: 'ObjId and secPatch are required' });
    }
    
    const graph = loadGraph();
    const object = graph.objects.find(obj => obj.id === objId);
    
    if (!object) {
      return res.status(404).json({ error: 'Object not found' });
    }
    
    // Deep merge security policy
    if (!object.xattrs.sec) {
      object.xattrs.sec = {};
    }
    
    Object.assign(object.xattrs.sec, secPatch);
    saveGraph(graph);
    
    // 정책 로그 추가
    appendPolicyLog({
      type: 'policy_update',
      objId,
      secPatch
    });
    
    res.json({ message: 'Policy updated successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update policy' });
  }
});

// 프린트 토큰 발급
app.post('/api/print', (req, res) => {
  try {
    const { objId } = req.body;
    
    if (!objId) {
      return res.status(400).json({ error: 'ObjId is required' });
    }
    
    const graph = loadGraph();
    const object = graph.objects.find(obj => obj.id === objId);
    
    if (!object) {
      return res.status(404).json({ error: 'Object not found' });
    }
    
    const sec = object.xattrs.sec || {};
    const maxPrints = sec.maxPrints;
    
    if (maxPrints !== undefined && maxPrints <= 0) {
      return res.status(429).json({ error: 'Print quota exceeded' });
    }
    
    // 프린트 토큰 생성 (HMAC)
    const tokenData = {
      objId,
      timestamp: Date.now(),
      user: 'anonymous'
    };
    
    const token = crypto
      .createHmac('sha256', SERVER_SECRET)
      .update(JSON.stringify(tokenData))
      .digest('hex');
    
    // maxPrints 감소
    if (maxPrints !== undefined) {
      object.xattrs.sec.maxPrints = maxPrints - 1;
      saveGraph(graph);
    }
    
    // 프린트 로그 추가
    appendPolicyLog({
      type: 'print',
      objId,
      user: 'anonymous',
      remainingPrints: object.xattrs.sec.maxPrints
    });
    
    res.json({ 
      token,
      tokenData,
      remainingPrints: object.xattrs.sec.maxPrints
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to issue print token' });
  }
});

// 파일 내용 조회 (lifespan 체크 포함)
app.get('/api/open/:objId', (req, res) => {
  try {
    const { objId } = req.params;
    const graph = loadGraph();
    const object = graph.objects.find(obj => obj.id === objId);
    
    if (!object) {
      return res.status(404).json({ error: 'Object not found' });
    }
    
    // Lifespan 체크
    const sec = object.xattrs.sec || {};
    if (sec.lifespan) {
      const now = new Date();
      const start = new Date(sec.lifespan.start);
      const end = new Date(sec.lifespan.end);
      
      if (now < start || now > end) {
        return res.status(409).json({ error: 'File access expired or not yet available' });
      }
    }
    
    if (object.type === 'file' && object.xattrs.filename) {
      const filePath = path.join(filesDir, object.xattrs.filename);
      if (fs.existsSync(filePath)) {
        const content = fs.readFileSync(filePath);
        res.set('Content-Type', object.xattrs.mimetype || 'application/octet-stream');
        res.send(content);
      } else {
        res.status(404).json({ error: 'File not found on disk' });
      }
    } else {
      res.json(object);
    }
  } catch (error) {
    res.status(500).json({ error: 'Failed to open object' });
  }
});

// 서버 시작
app.listen(PORT, () => {
  console.log(`WebOS Server running on http://localhost:${PORT}`);
});
