const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 5000;

// CORS 설정
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// uploads 폴더 경로 설정 (프로젝트 루트에 uploads 폴더가 있다고 가정)
const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir);
}

// Multer 설정
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    cb(null, file.originalname); // 원본 파일 이름 사용
  },
});
const upload = multer({ storage: storage });

// 파일 업로드 API
app.post('/upload', upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).send('파일이 업로드되지 않았습니다.');
  }
  res.send({ message: `${req.file.originalname} 파일이 성공적으로 업로드되었습니다.`, filePath: `/uploads/${req.file.originalname}` });
});

// 디렉토리 구조 읽기 API
app.get('/files', (req, res) => {
  const readDirectory = (dirPath) => {
    const items = fs.readdirSync(dirPath, { withFileTypes: true });
    return items.map(item => {
      const itemPath = path.join(dirPath, item.name);
      if (item.isDirectory()) {
        return {
          name: item.name,
          type: 'directory',
          children: readDirectory(itemPath),
        };
      } else {
        return {
          name: item.name,
          type: 'file',
        };
      }
    });
  };

  try {
    const fileSystem = {
      name: 'root',
      type: 'directory',
      children: [
        { name: 'uploads', type: 'directory', children: readDirectory(uploadsDir) },
        // 여기에 다른 가상 디렉토리들을 추가할 수 있습니다.
        // 예: { name: 'home', type: 'directory', children: [] }
      ]
    };
    res.json(fileSystem);
  } catch (error) {
    res.status(500).send('디렉토리 구조를 읽는 중 오류가 발생했습니다: ' + error.message);
  }
});

// 파일 내용 읽기 API
app.get('/file/:fileName', (req, res) => {
  const filePath = path.join(uploadsDir, req.params.fileName);
  fs.readFile(filePath, 'utf8', (err, data) => {
    if (err) {
      return res.status(404).send('파일을 찾을 수 없거나 읽을 수 없습니다.');
    }
    res.send(data);
  });
});

// 파일 내용 쓰기 (수정) API
app.post('/file/:fileName', (req, res) => {
  const filePath = path.join(uploadsDir, req.params.fileName);
  const content = req.body.content;

  if (content === undefined) {
    return res.status(400).send('파일 내용이 제공되지 않았습니다.');
  }

  fs.writeFile(filePath, content, 'utf8', (err) => {
    if (err) {
      return res.status(500).send('파일을 저장하는 중 오류가 발생했습니다: ' + err.message);
    }
    res.send('파일이 성공적으로 저장되었습니다.');
  });
});

// 서버 시작
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
