import React, { useState, useEffect } from 'react';
import { api } from '../lib/api.js';

const Files = () => {
  const [graph, setGraph] = useState(null);
  const [currentDir, setCurrentDir] = useState('root');
  const [children, setChildren] = useState([]);
  const [breadcrumb, setBreadcrumb] = useState(['root']);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);

  // 그래프 로드
  useEffect(() => {
    loadGraph();
  }, []);

  // 디렉토리 변경시 자식 로드
  useEffect(() => {
    if (currentDir) {
      loadChildren(currentDir);
    }
  }, [currentDir]);

  const loadGraph = async () => {
    try {
      setLoading(true);
      const graphData = await api.getGraph();
      setGraph(graphData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const loadChildren = async (dirId) => {
    try {
      const childrenData = await api.listDirectory(dirId);
      setChildren(childrenData);
    } catch (err) {
      setError(err.message);
    }
  };

  const navigateToDir = (dirId, dirName) => {
    setCurrentDir(dirId);
    setBreadcrumb([...breadcrumb, dirName]);
  };

  const navigateUp = () => {
    if (breadcrumb.length > 1) {
      // 부모 찾기 (DAG에서 parent-of 관계 역추적)
      const parentEdge = graph.edges.find(edge => 
        edge.child === currentDir && edge.rel === 'parent-of'
      );
      
      if (parentEdge) {
        setCurrentDir(parentEdge.parent);
        setBreadcrumb(breadcrumb.slice(0, -1));
      }
    }
  };

  const handleFileUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    try {
      const result = await api.uploadFile(file);
      
      // 현재 디렉토리에 파일 연결
      await api.createEdge(currentDir, result.object.id, 'parent-of');
      
      // 화면 새로고침
      await loadGraph();
      await loadChildren(currentDir);
      
      alert('파일이 성공적으로 업로드되었습니다.');
    } catch (err) {
      alert('파일 업로드 실패: ' + err.message);
    }
  };

  const createNewFolder = async () => {
    const name = prompt('새 폴더 이름을 입력하세요:');
    if (!name) return;

    try {
      const newFolder = await api.createObject('dir', name);
      await api.createEdge(currentDir, newFolder.id, 'parent-of');
      
      await loadGraph();
      await loadChildren(currentDir);
    } catch (err) {
      alert('폴더 생성 실패: ' + err.message);
    }
  };

  const createView = async () => {
    const name = prompt('뷰 이름을 입력하세요:');
    if (!name) return;
    
    const expr = prompt('뷰 표현식을 입력하세요 (예: tag:research, name:*.txt):');
    if (!expr) return;

    try {
      await api.createView(currentDir, name, expr);
      await loadGraph();
      await loadChildren(currentDir);
    } catch (err) {
      alert('뷰 생성 실패: ' + err.message);
    }
  };

  const linkExistingObject = async () => {
    if (!graph) return;
    
    const objectId = prompt('연결할 객체 ID를 입력하세요:');
    if (!objectId) return;

    const object = graph.objects.find(obj => obj.id === objectId);
    if (!object) {
      alert('객체를 찾을 수 없습니다.');
      return;
    }

    try {
      await api.createEdge(currentDir, objectId, 'parent-of');
      await loadChildren(currentDir);
      alert(`${object.name}이(가) 현재 디렉토리에 연결되었습니다.`);
    } catch (err) {
      alert('객체 연결 실패: ' + err.message);
    }
  };

  const openFile = async (fileObj) => {
    try {
      const response = await api.openFile(fileObj.id);
      
      if (fileObj.xattrs.mimetype?.startsWith('text/')) {
        const content = await response.text();
        alert(`파일 내용:\n${content}`);
      } else {
        // 바이너리 파일의 경우 다운로드
        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileObj.name;
        a.click();
        URL.revokeObjectURL(url);
      }
    } catch (err) {
      alert('파일 열기 실패: ' + err.message);
    }
  };

  if (loading) return <div className="p-4">로딩 중...</div>;
  if (error) return <div className="p-4 text-red-500">오류: {error}</div>;

  return (
    <div className="p-4">
      <div className="mb-4">
        <h2 className="text-xl font-bold mb-2">파일 탐색기</h2>
        
        {/* 브레드크럼 */}
        <div className="flex items-center mb-4 text-sm">
          {breadcrumb.map((crumb, index) => (
            <span key={index}>
              {index > 0 && <span className="mx-1">/</span>}
              <span className="text-blue-600">{crumb}</span>
            </span>
          ))}
          {breadcrumb.length > 1 && (
            <button
              onClick={navigateUp}
              className="ml-2 px-2 py-1 bg-gray-200 rounded text-xs"
            >
              ↑ 상위
            </button>
          )}
        </div>

        {/* 액션 버튼들 */}
        <div className="flex gap-2 mb-4">
          <input
            type="file"
            onChange={handleFileUpload}
            className="hidden"
            id="fileUpload"
          />
          <label
            htmlFor="fileUpload"
            className="px-3 py-1 bg-blue-500 text-white rounded cursor-pointer text-sm"
          >
            파일 업로드
          </label>
          <button
            onClick={createNewFolder}
            className="px-3 py-1 bg-green-500 text-white rounded text-sm"
          >
            새 폴더
          </button>
          <button
            onClick={createView}
            className="px-3 py-1 bg-purple-500 text-white rounded text-sm"
          >
            뷰 생성
          </button>
          <button
            onClick={linkExistingObject}
            className="px-3 py-1 bg-orange-500 text-white rounded text-sm"
          >
            객체 연결
          </button>
        </div>
      </div>

      {/* 파일/폴더 리스트 */}
      <div className="border rounded p-4">
        {children.length === 0 ? (
          <div className="text-gray-500 text-center py-8">
            이 디렉토리는 비어있습니다.
          </div>
        ) : (
          <div className="space-y-2">
            {children.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between p-2 border rounded hover:bg-gray-50"
              >
                <div className="flex items-center">
                  <span className="mr-2">
                    {item.type === 'dir' ? '📁' : 
                     item.type === 'view' ? '👁️' : '📄'}
                  </span>
                  <span
                    className={`cursor-pointer ${
                      item.type === 'dir' ? 'text-blue-600 hover:underline' : ''
                    }`}
                    onClick={() => {
                      if (item.type === 'dir') {
                        navigateToDir(item.id, item.name);
                      } else if (item.type === 'file') {
                        openFile(item);
                      }
                    }}
                  >
                    {item.name}
                  </span>
                  {item.type === 'file' && (
                    <span className="ml-2 text-xs text-gray-500">
                      ({item.size} bytes)
                    </span>
                  )}
                </div>
                <div className="text-xs text-gray-400">
                  {new Date(item.mtime).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Files;
