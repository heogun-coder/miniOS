import React, { useState, useEffect } from 'react';

const FileSystemItem = ({ item }) => {
  const [isOpen, setIsOpen] = useState(false);
  const isDirectory = item.type === 'directory';

  return (
    <div style={{ marginLeft: '20px' }}>
      <div onClick={() => isDirectory && setIsOpen(!isOpen)} style={{ cursor: isDirectory ? 'pointer' : 'default' }}>
        {isDirectory ? (
          <span>{isOpen ? '📂' : '📁'} {item.name}</span>
        ) : (
          <span>📄 {item.name}</span>
        )}
      </div>
      {isDirectory && isOpen && item.children && (
        <div>
          {item.children.map((child) => (
            <FileSystemItem key={child.name} item={child} />
          ))}
        </div>
      )}
    </div>
  );
};

const DirectoryViewer = () => {
  const [fileSystem, setFileSystem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchFileSystem = async () => {
      try {
        const response = await fetch('http://localhost:5000/files');
        if (!response.ok) {
          throw new Error('파일 시스템을 가져오는데 실패했습니다.');
        }
        const data = await response.json();
        setFileSystem(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchFileSystem();
  }, []);

  if (loading) {
    return (
      <div style={{ padding: '20px', border: '1px solid #ccc', borderRadius: '5px', backgroundColor: '#f9f9f9', maxHeight: 'calc(100% - 40px)', overflowY: 'auto' }}>
        <h2>File System</h2>
        <p>파일 시스템을 로딩 중...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: '20px', border: '1px solid #ccc', borderRadius: '5px', backgroundColor: '#f9f9f9', maxHeight: 'calc(100% - 40px)', overflowY: 'auto' }}>
        <h2>File System</h2>
        <p style={{ color: 'red' }}>오류: {error}</p>
        <p>백엔드 서버가 실행 중인지 확인해주세요. (http://localhost:5000)</p>
      </div>
    );
  }

  return (
    <div style={{ padding: '20px', border: '1px solid #ccc', borderRadius: '5px', backgroundColor: '#f9f9f9', maxHeight: 'calc(100% - 40px)', overflowY: 'auto' }}>
      <h2>File System</h2>
      {fileSystem ? <FileSystemItem item={fileSystem} /> : <p>파일 시스템 데이터가 없습니다.</p>}
    </div>
  );
};

export default DirectoryViewer;
