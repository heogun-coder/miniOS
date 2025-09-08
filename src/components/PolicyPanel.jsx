import React, { useState, useEffect } from 'react';
import { api } from '../lib/api.js';

const PolicyPanel = () => {
  const [graph, setGraph] = useState(null);
  const [selectedObject, setSelectedObject] = useState('');
  const [policy, setPolicy] = useState({
    lifespan: {
      start: '',
      end: ''
    },
    maxPrints: '',
    mimeAllow: ['text/plain', 'application/pdf']
  });
  const [printResult, setPrintResult] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadGraph();
  }, []);

  useEffect(() => {
    if (selectedObject && graph) {
      const obj = graph.objects.find(o => o.id === selectedObject);
      if (obj && obj.xattrs.sec) {
        setPolicy({
          lifespan: obj.xattrs.sec.lifespan || { start: '', end: '' },
          maxPrints: obj.xattrs.sec.maxPrints || '',
          mimeAllow: obj.xattrs.sec.mimeAllow || ['text/plain', 'application/pdf']
        });
      } else {
        setPolicy({
          lifespan: { start: '', end: '' },
          maxPrints: '',
          mimeAllow: ['text/plain', 'application/pdf']
        });
      }
    }
  }, [selectedObject, graph]);

  const loadGraph = async () => {
    try {
      setLoading(true);
      const graphData = await api.getGraph();
      setGraph(graphData);
    } catch (error) {
      console.error('Failed to load graph:', error);
    } finally {
      setLoading(false);
    }
  };

  const updatePolicy = async () => {
    if (!selectedObject) {
      alert('객체를 선택해주세요.');
      return;
    }

    try {
      const secPatch = {
        lifespan: policy.lifespan.start && policy.lifespan.end ? policy.lifespan : undefined,
        maxPrints: policy.maxPrints ? parseInt(policy.maxPrints) : undefined,
        mimeAllow: policy.mimeAllow
      };

      // undefined 값 제거
      Object.keys(secPatch).forEach(key => {
        if (secPatch[key] === undefined) {
          delete secPatch[key];
        }
      });

      await api.updatePolicy(selectedObject, secPatch);
      await loadGraph();
      alert('정책이 성공적으로 업데이트되었습니다.');
    } catch (error) {
      alert('정책 업데이트 실패: ' + error.message);
    }
  };

  const requestPrint = async () => {
    if (!selectedObject) {
      alert('객체를 선택해주세요.');
      return;
    }

    try {
      const result = await api.requestPrintToken(selectedObject);
      setPrintResult(result);
      
      // 실제 프린트 시뮬레이션
      await simulatePrint(result);
      
      // 그래프 새로고침 (maxPrints 업데이트 반영)
      await loadGraph();
    } catch (error) {
      alert('프린트 요청 실패: ' + error.message);
      setPrintResult(null);
    }
  };

  const simulatePrint = async (printToken) => {
    const obj = graph.objects.find(o => o.id === selectedObject);
    if (!obj) return;

    // Canvas를 사용한 프린트 시뮬레이션
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    canvas.width = 800;
    canvas.height = 600;

    // 흰 배경
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 문서 내용 (시뮬레이션)
    ctx.fillStyle = 'black';
    ctx.font = '16px Arial';
    ctx.fillText(`문서: ${obj.name}`, 50, 50);
    ctx.fillText(`ID: ${obj.id}`, 50, 80);
    ctx.fillText(`크기: ${obj.size} bytes`, 50, 110);

    // 워터마크 추가
    ctx.save();
    ctx.globalAlpha = 0.3;
    ctx.font = '24px Arial';
    ctx.fillStyle = 'gray';
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate(-Math.PI / 6);
    ctx.fillText(`PRINTED BY: anonymous`, -150, 0);
    ctx.fillText(`DATE: ${new Date().toLocaleString()}`, -150, 30);
    ctx.fillText(`TOKEN: ${printToken.token.substring(0, 16)}...`, -150, 60);
    ctx.restore();

    // Canvas를 이미지로 변환하여 다운로드
    canvas.toBlob((blob) => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${obj.name}_printed.png`;
      a.click();
      URL.revokeObjectURL(url);
    });
  };

  const checkFileAccess = async () => {
    if (!selectedObject) {
      alert('객체를 선택해주세요.');
      return;
    }

    try {
      const response = await api.openFile(selectedObject);
      alert('파일 접근 가능합니다.');
    } catch (error) {
      alert('파일 접근 실패: ' + error.message);
    }
  };

  if (loading) return <div className="p-4">로딩 중...</div>;

  const fileObjects = graph?.objects.filter(obj => obj.type === 'file') || [];
  const selectedObj = selectedObject ? graph.objects.find(o => o.id === selectedObject) : null;

  return (
    <div className="p-4">
      <h2 className="text-xl font-bold mb-4">파일 정책 관리</h2>

      {/* 객체 선택 */}
      <div className="mb-6 p-4 border rounded">
        <h3 className="font-medium mb-2">파일 선택</h3>
        <select
          value={selectedObject}
          onChange={(e) => setSelectedObject(e.target.value)}
          className="w-full px-3 py-2 border rounded"
        >
          <option value="">파일을 선택하세요</option>
          {fileObjects.map(obj => (
            <option key={obj.id} value={obj.id}>
              {obj.name} ({obj.id})
            </option>
          ))}
        </select>

        {selectedObj && (
          <div className="mt-3 p-3 bg-gray-50 rounded text-sm">
            <div><strong>이름:</strong> {selectedObj.name}</div>
            <div><strong>크기:</strong> {selectedObj.size} bytes</div>
            <div><strong>MIME 타입:</strong> {selectedObj.xattrs.mimetype || 'unknown'}</div>
            <div><strong>현재 정책:</strong></div>
            <pre className="mt-1 text-xs bg-white p-2 rounded overflow-auto">
              {JSON.stringify(selectedObj.xattrs.sec || {}, null, 2)}
            </pre>
          </div>
        )}
      </div>

      {/* 정책 설정 */}
      <div className="mb-6 p-4 border rounded">
        <h3 className="font-medium mb-3">보안 정책 설정</h3>
        
        {/* 수명 설정 */}
        <div className="mb-4">
          <h4 className="font-medium mb-2">파일 수명 (Lifespan)</h4>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm mb-1">시작 시간:</label>
              <input
                type="datetime-local"
                value={policy.lifespan.start}
                onChange={(e) => setPolicy({
                  ...policy,
                  lifespan: { ...policy.lifespan, start: e.target.value }
                })}
                className="w-full px-3 py-2 border rounded"
              />
            </div>
            <div>
              <label className="block text-sm mb-1">종료 시간:</label>
              <input
                type="datetime-local"
                value={policy.lifespan.end}
                onChange={(e) => setPolicy({
                  ...policy,
                  lifespan: { ...policy.lifespan, end: e.target.value }
                })}
                className="w-full px-3 py-2 border rounded"
              />
            </div>
          </div>
        </div>

        {/* 프린트 제한 */}
        <div className="mb-4">
          <label className="block text-sm font-medium mb-1">최대 프린트 횟수:</label>
          <input
            type="number"
            value={policy.maxPrints}
            onChange={(e) => setPolicy({ ...policy, maxPrints: e.target.value })}
            placeholder="제한 없음"
            className="px-3 py-2 border rounded"
            min="0"
          />
        </div>

        {/* 허용 MIME 타입 */}
        <div className="mb-4">
          <label className="block text-sm font-medium mb-1">허용 MIME 타입:</label>
          <div className="space-y-2">
            {['text/plain', 'application/pdf', 'image/jpeg', 'image/png'].map(mime => (
              <label key={mime} className="flex items-center">
                <input
                  type="checkbox"
                  checked={policy.mimeAllow.includes(mime)}
                  onChange={(e) => {
                    if (e.target.checked) {
                      setPolicy({
                        ...policy,
                        mimeAllow: [...policy.mimeAllow, mime]
                      });
                    } else {
                      setPolicy({
                        ...policy,
                        mimeAllow: policy.mimeAllow.filter(m => m !== mime)
                      });
                    }
                  }}
                  className="mr-2"
                />
                {mime}
              </label>
            ))}
          </div>
        </div>

        <button
          onClick={updatePolicy}
          className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
        >
          정책 업데이트
        </button>
      </div>

      {/* 작업 버튼들 */}
      <div className="mb-6 p-4 border rounded">
        <h3 className="font-medium mb-3">파일 작업</h3>
        <div className="flex gap-3">
          <button
            onClick={checkFileAccess}
            className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600"
            disabled={!selectedObject}
          >
            접근 확인
          </button>
          <button
            onClick={requestPrint}
            className="px-4 py-2 bg-orange-500 text-white rounded hover:bg-orange-600"
            disabled={!selectedObject}
          >
            프린트
          </button>
        </div>
      </div>

      {/* 프린트 결과 */}
      {printResult && (
        <div className="p-4 border rounded bg-green-50">
          <h3 className="font-medium mb-2">프린트 완료</h3>
          <div className="text-sm space-y-1">
            <div><strong>토큰:</strong> {printResult.token.substring(0, 32)}...</div>
            <div><strong>남은 프린트 횟수:</strong> {printResult.remainingPrints ?? '무제한'}</div>
            <div><strong>사용자:</strong> {printResult.tokenData.user}</div>
            <div><strong>시간:</strong> {new Date(printResult.tokenData.timestamp).toLocaleString()}</div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PolicyPanel;
