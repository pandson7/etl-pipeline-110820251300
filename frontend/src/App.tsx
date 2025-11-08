import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';

const API_BASE_URL = 'http://localhost:8000';

interface FileItem {
  fileId: string;
  fileName: string;
  fileSize: number;
  uploadTimestamp: string;
  status: string;
  jobs: JobItem[];
}

interface JobItem {
  jobId: string;
  status: string;
  startTime: string;
  endTime?: string;
}

function App() {
  const [files, setFiles] = useState<FileItem[]>([]);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    fetchFiles();
    const interval = setInterval(fetchFiles, 5000); // Poll every 5 seconds
    return () => clearInterval(interval);
  }, []);

  const fetchFiles = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/files`);
      setFiles(response.data);
    } catch (error) {
      console.error('Error fetching files:', error);
    }
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && file.name.endsWith('.parquet')) {
      setSelectedFile(file);
      setMessage('');
    } else {
      setMessage('Please select a .parquet file');
      setSelectedFile(null);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    setUploading(true);
    setMessage('Uploading file...');

    try {
      const reader = new FileReader();
      reader.onload = async (e) => {
        const arrayBuffer = e.target?.result as ArrayBuffer;
        const base64 = btoa(String.fromCharCode(...new Uint8Array(arrayBuffer)));

        const response = await axios.post(`${API_BASE_URL}/api/files/upload`, {
          fileName: selectedFile.name,
          fileContent: base64
        });

        setMessage(`File uploaded successfully! File ID: ${response.data.fileId}`);
        setSelectedFile(null);
        fetchFiles();
      };
      reader.readAsArrayBuffer(selectedFile);
    } catch (error) {
      setMessage('Error uploading file');
      console.error('Upload error:', error);
    } finally {
      setUploading(false);
    }
  };

  const startETLJob = async (fileId: string) => {
    try {
      const response = await axios.post(`${API_BASE_URL}/api/jobs/start`, {
        fileId
      });
      setMessage(`ETL job started! Job ID: ${response.data.jobId}`);
      fetchFiles();
    } catch (error) {
      setMessage('Error starting ETL job');
      console.error('ETL job error:', error);
    }
  };

  const downloadFile = async (fileId: string, fileName: string) => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/files/${fileId}/download`);
      const downloadUrl = response.data.downloadUrl;
      
      // Create a temporary link to download the file
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = fileName.replace('.parquet', '.json');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      setMessage('Error downloading file');
      console.error('Download error:', error);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'UPLOADED': return '#007bff';
      case 'PROCESSING': return '#ffc107';
      case 'COMPLETED': return '#28a745';
      case 'FAILED': return '#dc3545';
      default: return '#6c757d';
    }
  };

  return (
    <div className="App">
      <header className="App-header">
        <h1>ETL Pipeline Dashboard</h1>
        <p>Upload parquet files and transform them to JSON</p>
      </header>

      <main className="main-content">
        {/* Upload Section */}
        <section className="upload-section">
          <h2>Upload Parquet File</h2>
          <div className="upload-form">
            <input
              type="file"
              accept=".parquet"
              onChange={handleFileSelect}
              disabled={uploading}
            />
            <button
              onClick={handleUpload}
              disabled={!selectedFile || uploading}
              className="btn btn-primary"
            >
              {uploading ? 'Uploading...' : 'Upload File'}
            </button>
          </div>
          {message && <div className="message">{message}</div>}
        </section>

        {/* Files List */}
        <section className="files-section">
          <h2>Files and Jobs</h2>
          {files.length === 0 ? (
            <p>No files uploaded yet.</p>
          ) : (
            <div className="files-grid">
              {files.map((file) => (
                <div key={file.fileId} className="file-card">
                  <div className="file-header">
                    <h3>{file.fileName}</h3>
                    <span 
                      className="status-badge"
                      style={{ backgroundColor: getStatusColor(file.status) }}
                    >
                      {file.status}
                    </span>
                  </div>
                  
                  <div className="file-details">
                    <p><strong>Size:</strong> {(file.fileSize / 1024).toFixed(2)} KB</p>
                    <p><strong>Uploaded:</strong> {new Date(file.uploadTimestamp).toLocaleString()}</p>
                  </div>

                  <div className="file-actions">
                    {file.status === 'UPLOADED' && (
                      <button
                        onClick={() => startETLJob(file.fileId)}
                        className="btn btn-success"
                      >
                        Start ETL Job
                      </button>
                    )}
                    
                    {file.status === 'COMPLETED' && (
                      <button
                        onClick={() => downloadFile(file.fileId, file.fileName)}
                        className="btn btn-info"
                      >
                        Download JSON
                      </button>
                    )}
                  </div>

                  {/* Jobs List */}
                  {file.jobs.length > 0 && (
                    <div className="jobs-list">
                      <h4>Jobs:</h4>
                      {file.jobs.map((job) => (
                        <div key={job.jobId} className="job-item">
                          <span 
                            className="job-status"
                            style={{ color: getStatusColor(job.status) }}
                          >
                            {job.status}
                          </span>
                          <span className="job-time">
                            Started: {new Date(job.startTime).toLocaleString()}
                          </span>
                          {job.endTime && (
                            <span className="job-time">
                              Ended: {new Date(job.endTime).toLocaleString()}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default App;
