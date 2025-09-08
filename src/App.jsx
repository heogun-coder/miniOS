import './App.css'
import DirectoryViewer from './components/DirectoryViewer';
import FileOperations from './components/FileOperations';

function App() {
  return (
    <div className="os-background">
      <div className="os-container">
        {/* 여기에 OS의 다양한 컴포넌트들이 위치할 것입니다. */}
        <h1>Welcome to miniOS</h1>
        <p>Your personalized web-based operating system.</p>
        <DirectoryViewer />
        <FileOperations />
      </div>
    </div>
  )
}

export default App
