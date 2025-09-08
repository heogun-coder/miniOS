# WebOS - GraphFS 

A local web-based operating system with GraphFS (N:M relationship file system) and file policy management.

## 🚀 Features

### GraphFS (Dynamic Directory Management)
- **N:M Parent-Child Relationships**: Files can have multiple parents (not just a tree structure)
- **DAG Structure**: `parent-of` edges form a Directed Acyclic Graph (no cycles allowed)
- **Multiple Relationship Types**: `parent-of`, `tag`, `ref`, `part-of`
- **Dynamic Views**: Query-based virtual folders (e.g., `tag:research`, `name:*.txt`)

### File Policy Management
- **Lifespan Control**: Set start/end times for file access
- **Print Quotas**: Limit maximum number of prints per file
- **MIME Type Restrictions**: Control which file types can be accessed
- **Audit Logging**: All policy changes and prints logged to `/uploads/policy.log`

### Advanced Features
- **D3 Force-Directed Graph**: Visual representation of file relationships
- **Print Watermarking**: Automatic watermark addition with user/time/token
- **Real-time Updates**: Changes reflected immediately across all views

## 🛠️ Tech Stack

**Frontend**: Vite + React + JavaScript + D3.js  
**Backend**: Node.js + Express + JavaScript  
**Storage**: File system only (no database)

## 📋 Quick Start

### Installation
```bash
# Clone and install dependencies (already done)
cd miniOS
npm install
```

### Run the Application
```bash
# Start both backend (port 5174) and frontend (port 5173)
npm run dev

# Or run separately:
npm run server  # Backend only
npm run client  # Frontend only
```

### Access the Application
- Frontend: http://localhost:5173
- Backend API: http://localhost:5174

## 📁 Project Structure

```
miniOS/
├── server/
│   ├── index.js          # Express server with all API endpoints
│   └── package.json      # Backend dependencies
├── src/
│   ├── lib/
│   │   └── api.js        # API helper functions
│   ├── components/
│   │   ├── Files.jsx     # File explorer with tree navigation
│   │   ├── Graph.jsx     # D3 force-directed graph view
│   │   └── PolicyPanel.jsx # Policy management interface
│   ├── App.jsx           # Main application with tabs
│   ├── App.css           # Styles and utility classes
│   └── main.jsx          # React entry point
├── uploads/
│   ├── files/            # Binary file storage
│   ├── graph.json        # Objects, edges, and views
│   └── policy.log        # Audit log (append-only)
└── public/               # Static assets
```

## 🔧 API Endpoints

### Graph Operations
- `GET /api/graph` - Get complete graph structure
- `POST /api/object` - Create new object (file/dir/view)
- `POST /api/edge` - Create relationship (with DAG cycle detection)
- `POST /api/view` - Create dynamic view
- `GET /api/list/:dirId` - List directory children
- `GET /api/resolve?path=/a/b` - POSIX-style path resolution

### File Operations
- `POST /api/upload` - Upload file (multipart)
- `GET /api/open/:objId` - Open file (with lifespan check)

### Policy Management
- `POST /api/policy` - Update security policy
- `POST /api/print` - Request print token (HMAC signed)

## 🎯 Usage Examples

### 1. File with Multiple Parents (A1)
```javascript
// Upload a file
const file = await api.uploadFile(myFile);

// Link it to multiple directories
await api.createEdge('dir1', file.object.id, 'parent-of');
await api.createEdge('dir2', file.object.id, 'parent-of');
await api.createEdge('dir3', file.object.id, 'parent-of');

// Same file accessible via 3 different paths
```

### 2. DAG Cycle Prevention (A2)
```javascript
// This will fail with "Creating this edge would create a cycle"
await api.createEdge('childDir', 'parentDir', 'parent-of');
```

### 3. Dynamic Views (A3)
```javascript
// Create a view that shows all files tagged with 'research'
await api.createView('someDir', 'Research Files', 'tag:research');
```

### 4. File Upload (A4)
```javascript
// File is stored in /uploads/files/ and metadata in graph.json
const result = await api.uploadFile(file);
console.log(result.object.size, result.object.mtime);
```

### 5. Lifespan Check (A5)
```javascript
// Set expiration date
await api.updatePolicy(objId, {
  lifespan: { 
    start: '2025-01-01T00:00:00', 
    end: '2025-12-31T23:59:59' 
  }
});

// Opening expired file returns HTTP 409
```

### 6. Print Quotas (A6)
```javascript
// Set print limit
await api.updatePolicy(objId, { maxPrints: 1 });

// First print succeeds, second returns HTTP 429
const token1 = await api.requestPrintToken(objId); // ✅
const token2 = await api.requestPrintToken(objId); // ❌ 429
```

### 7. Audit Logging (A7)
Every policy change and print action appends a JSON line to `/uploads/policy.log`:
```json
{"type":"policy_update","objId":"abc123","secPatch":{"maxPrints":5},"timestamp":"2025-01-08T..."}
{"type":"print","objId":"abc123","user":"anonymous","remainingPrints":4,"timestamp":"2025-01-08T..."}
```

## 🔒 Security Features

### File Policies
- **Lifespan**: Automatic access denial for expired files
- **Print Quotas**: Prevent unlimited printing
- **MIME Restrictions**: Control file type access
- **HMAC Tokens**: Cryptographically signed print tokens

### Print Watermarking
- Canvas-based rendering with overlay watermarks
- Includes: user, timestamp, token hash
- Automatic download of watermarked version

## 🐛 Testing the Implementation

### Test A1: Multiple Parents
1. Upload a file via Files tab
2. Use "객체 연결" to link it to multiple directories
3. Verify same object ID appears in different paths

### Test A2: DAG Validation
1. Create nested directories: A → B → C
2. Try to link C → A (should fail with cycle error)

### Test A3: Views
1. Upload files and add tags via policy panel
2. Create view with expression `tag:research`
3. Verify filtered results appear

### Test A4-A7: Policy & Print
1. Set lifespan and maxPrints in Policy tab
2. Test file access and print functionality
3. Check `/uploads/policy.log` for audit entries

## 🚀 Development

### Add New Features
1. **New Relationship Types**: Add to edge creation logic
2. **Advanced Queries**: Extend view expression parser
3. **User Authentication**: Add user context to policies
4. **Encryption**: Implement file-level encryption

### File Structure
- Backend logic: `server/index.js`
- Frontend components: `src/components/`
- API helpers: `src/lib/api.js`
- Styles: `src/App.css`

## 📄 License

MIT License - Build, modify, and distribute freely.

---

**WebOS GraphFS** - Next-generation file system with graph relationships and policy enforcement 🚀