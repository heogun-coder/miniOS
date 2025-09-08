import React, { useState } from 'react';

const FileOperations = () => {
  const [fileName, setFileName] = useState('');
  const [fileContent, setFileContent] = useState('');
  const [message, setMessage] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);

  const handleReadFile = async () => {
    if (!fileName) {
      setMessage('파일 이름을 입력해주세요.');
      return;
    }

    try {
      const response = await fetch(`http://localhost:5000/file/${fileName}`);
      if (!response.ok) {
        throw new Error('파일을 찾을 수 없거나 읽을 수 없습니다.');
      }
      const content = await response.text();
      setFileContent(content);
      setMessage(`파일 ${fileName}을 성공적으로 읽었습니다.`);
    } catch (error) {
      setFileContent('');
      setMessage(`오류: ${error.message}`);
    }
  };

  const handleSaveFile = async () => {
    if (!fileName) {
      setMessage('파일 이름을 입력해주세요.');
      return;
    }

    try {
      const response = await fetch(`http://localhost:5000/file/${fileName}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ content: fileContent }),
      });

      if (!response.ok) {
        throw new Error('파일 저장에 실패했습니다.');
      }

      const result = await response.text();
      setMessage(`파일 ${fileName}: ${result}`);
    } catch (error) {
      setMessage(`오류: ${error.message}`);
    }
  };

  const handleFileUpload = async () => {
    if (!selectedFile) {
      setMessage('업로드할 파일을 선택해주세요.');
      return;
    }

    const formData = new FormData();
    formData.append('file', selectedFile);

    try {
      const response = await fetch('http://localhost:5000/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('파일 업로드에 실패했습니다.');
      }

      const result = await response.json();
      setMessage(result.message);
      setSelectedFile(null); // 업로드 후 파일 선택 초기화
    } catch (error) {
      setMessage(`오류: ${error.message}`);
    }
  };

  const handleEncryptFile = () => {
    setMessage('파일 암호화 기능은 아직 구현되지 않았습니다.');
  };

  const handleSignFile = () => {
    setMessage('전자서명 기능은 아직 구현되지 않았습니다.');
  };

  return (
    <div style={{ padding: '20px', border: '1px solid #ccc', borderRadius: '5px', backgroundColor: '#f9f9f9', marginTop: '20px' }}>
      <h3>File Operations</h3>
      
      {/* 파일 업로드 섹션 */}
      <div style={{ marginBottom: '20px', padding: '10px', border: '1px solid #ddd', borderRadius: '5px' }}>
        <h4>파일 업로드</h4>
        <input
          type="file"
          onChange={(e) => setSelectedFile(e.target.files[0])}
          style={{ marginRight: '10px', padding: '8px' }}
        />
        <button onClick={handleFileUpload} style={{ padding: '8px 15px' }}>업로드</button>
      </div>

      {/* 파일 읽기/쓰기 섹션 */}
      <div style={{ marginBottom: '20px', padding: '10px', border: '1px solid #ddd', borderRadius: '5px' }}>
        <h4>파일 읽기/쓰기</h4>
        <div style={{ marginBottom: '10px' }}>
          <input
            type="text"
            placeholder="파일 이름 (예: test.txt)"
            value={fileName}
            onChange={(e) => setFileName(e.target.value)}
            style={{ marginRight: '10px', padding: '8px', width: '200px' }}
          />
          <button onClick={handleReadFile} style={{ padding: '8px 15px' }}>읽기</button>
        </div>
        <textarea
          placeholder="파일 내용"
          value={fileContent}
          onChange={(e) => setFileContent(e.target.value)}
          rows="10"
          cols="50"
          style={{ width: '100%', marginBottom: '10px', padding: '8px' }}
        ></textarea>
        <button onClick={handleSaveFile} style={{ marginRight: '10px', padding: '8px 15px' }}>저장</button>
      </div>

      {/* 보안 기능 섹션 */}
      <div style={{ marginBottom: '20px', padding: '10px', border: '1px solid #ddd', borderRadius: '5px' }}>
        <h4>보안 기능 (미구현)</h4>
        <button onClick={handleEncryptFile} style={{ marginRight: '10px', padding: '8px 15px' }}>암호화</button>
        <button onClick={handleSignFile} style={{ padding: '8px 15px' }}>전자서명</button>
      </div>

      {/* 메시지 표시 */}
      {message && <p style={{ marginTop: '10px', color: 'blue', fontWeight: 'bold' }}>{message}</p>}
    </div>
  );
};

export default FileOperations;
