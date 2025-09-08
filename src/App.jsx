import React, { useState } from 'react';
import './App.css';
import Files from './components/Files.jsx';
import Graph from './components/Graph.jsx';
import PolicyPanel from './components/PolicyPanel.jsx';

function App() {
  const [activeTab, setActiveTab] = useState('files');

  const tabs = [
    { id: 'files', label: '파일 탐색기', component: Files },
    { id: 'graph', label: '그래프 뷰', component: Graph },
    { id: 'policy', label: '정책 관리', component: PolicyPanel }
  ];

  const ActiveComponent = tabs.find(tab => tab.id === activeTab)?.component || Files;

  return (
    <div className="webos-container">
      {/* 헤더 */}
      <header className="webos-header">
        <h1 className="webos-title">WebOS - GraphFS</h1>
        <div className="webos-tabs">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`webos-tab ${activeTab === tab.id ? 'active' : ''}`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      {/* 메인 컨텐츠 */}
      <main className="webos-main">
        <ActiveComponent />
      </main>

      {/* 푸터 */}
      <footer className="webos-footer">
        <div className="text-sm text-gray-600">
          WebOS GraphFS - N:M 관계 지원 파일 시스템 | 
          백엔드: <span className="text-green-600">http://localhost:5174</span> | 
          프론트엔드: <span className="text-blue-600">http://localhost:5173</span>
        </div>
      </footer>
    </div>
  );
}

export default App;