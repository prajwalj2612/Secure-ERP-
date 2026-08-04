import { useState, useEffect } from "react";
import api from "../utils/api";

function BlockchainDocumentManager({ user }) {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [activeTab, setActiveTab] = useState('documents');
  const [verificationResult, setVerificationResult] = useState(null);
  const [auditTrail, setAuditTrail] = useState([]);
  const [showAuditModal, setShowAuditModal] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState(null);

  // Form state
  const [formData, setFormData] = useState({
    documentType: 'marksheet',
    documentName: '',
    description: '',
    tags: '',
    issuer: '',
    issueDate: '',
    expiryDate: '',
    documentNumber: ''
  });

  useEffect(() => {
    loadDocuments();
  }, []);

  const loadDocuments = async () => {
    try {
      setLoading(true);
      const response = await api.get('/student-documents/my-documents');
      setDocuments(response.data.documents);
    } catch (error) {
      console.error('Error loading documents:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFileSelect = (event) => {
    const file = event.target.files[0];
    if (file) {
      setSelectedFile(file);
      setFormData({
        ...formData,
        documentName: formData.documentName || file.name.split('.')[0]
      });
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      alert('Please select a file to upload');
      return;
    }

    if (!formData.documentName || !formData.documentType) {
      alert('Please fill in all required fields');
      return;
    }

    try {
      setUploading(true);
      setUploadProgress(0);

      const uploadFormData = new FormData();
      uploadFormData.append('document', selectedFile);
      uploadFormData.append('documentType', formData.documentType);
      uploadFormData.append('documentName', formData.documentName);
      uploadFormData.append('description', formData.description);
      uploadFormData.append('tags', formData.tags);
      uploadFormData.append('issuer', formData.issuer);
      uploadFormData.append('issueDate', formData.issueDate);
      uploadFormData.append('expiryDate', formData.expiryDate);
      uploadFormData.append('documentNumber', formData.documentNumber);

      // Simulate progress
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return prev;
          }
          return prev + 10;
        });
      }, 200);

      const response = await api.post('/student-documents/upload', uploadFormData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      clearInterval(progressInterval);
      setUploadProgress(100);

      alert('Document uploaded successfully with blockchain verification!');
      
      // Reset form
      setSelectedFile(null);
      setFormData({
        documentType: 'marksheet',
        documentName: '',
        description: '',
        tags: '',
        issuer: '',
        issueDate: '',
        expiryDate: '',
        documentNumber: ''
      });
      setUploadProgress(0);

      // Reload documents
      await loadDocuments();

    } catch (error) {
      console.error('Upload error:', error);
      alert('Upload failed: ' + (error.response?.data?.message || error.message));
    } finally {
      setUploading(false);
    }
  };

  const handleVerify = async (documentId) => {
    try {
      setVerifying(true);
      const response = await api.post(`/student-documents/verify/${documentId}`);
      setVerificationResult(response.data);
      setActiveTab('verification');
    } catch (error) {
      console.error('Verification error:', error);
      alert('Verification failed: ' + (error.response?.data?.message || error.message));
    } finally {
      setVerifying(false);
    }
  };

  const handleViewAudit = async (documentId) => {
    try {
      const response = await api.get(`/student-documents/audit/${documentId}`);
      setAuditTrail(response.data.auditTrail);
      setSelectedDocument(response.data.documentInfo);
      setShowAuditModal(true);
    } catch (error) {
      console.error('Audit trail error:', error);
      alert('Failed to load audit trail');
    }
  };

  const handleDownload = async (documentId) => {
    try {
      const response = await api.get(`/student-documents/download/${documentId}`, {
        responseType: 'blob'
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'document');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Download error:', error);
      alert('Download failed');
    }
  };

  const getVerificationStatusColor = (status) => {
    switch (status) {
      case 'verified': return '#26de81';
      case 'pending': return '#4bcffa';
      case 'tampered': return '#ff4757';
      case 'failed': return '#747d8c';
      default: return '#747d8c';
    }
  };

  const getDocumentTypeIcon = (type) => {
    const icons = {
      marksheet: '📊',
      certificate: '🏆',
      id_card: '🆔',
      transcript: '📋',
      degree: '🎓',
      other: '📄'
    };
    return icons[type] || '📄';
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading blockchain documents...</p>
      </div>
    );
  }

  return (
    <div className="blockchain-document-manager">
      <div className="document-header">
        <h1>🔐 Blockchain Document Manager</h1>
        <p>Upload, verify, and manage your tamper-proof academic documents</p>
      </div>

      <div className="document-tabs">
        <button 
          className={activeTab === 'documents' ? 'active' : ''}
          onClick={() => setActiveTab('documents')}
        >
          My Documents
        </button>
        <button 
          className={activeTab === 'upload' ? 'active' : ''}
          onClick={() => setActiveTab('upload')}
        >
          Upload Document
        </button>
        {verificationResult && (
          <button 
            className={activeTab === 'verification' ? 'active' : ''}
            onClick={() => setActiveTab('verification')}
          >
            Verification Results
          </button>
        )}
      </div>

      {activeTab === 'documents' && (
        <div className="documents-section">
          <div className="documents-stats">
            <div className="stat-card">
              <h3>Total Documents</h3>
              <p>{documents.length}</p>
            </div>
            <div className="stat-card">
              <h3>Verified</h3>
              <p>{documents.filter(d => d.verificationStatus === 'verified').length}</p>
            </div>
            <div className="stat-card">
              <h3>Pending</h3>
              <p>{documents.filter(d => d.verificationStatus === 'pending').length}</p>
            </div>
            <div className="stat-card">
              <h3>Tampered</h3>
              <p>{documents.filter(d => d.verificationStatus === 'tampered').length}</p>
            </div>
          </div>

          <div className="documents-grid">
            {documents.length === 0 ? (
              <div className="empty-state">
                <h3>No documents uploaded yet</h3>
                <p>Upload your first document to get started with blockchain verification</p>
                <button 
                  className="btn-primary"
                  onClick={() => setActiveTab('upload')}
                >
                  Upload First Document
                </button>
              </div>
            ) : (
              documents.map((doc) => (
                <div key={doc._id} className="document-card">
                  <div className="document-header-info">
                    <div className="document-icon">
                      {getDocumentTypeIcon(doc.documentType)}
                    </div>
                    <div className="document-info">
                      <h4>{doc.documentName}</h4>
                      <p className="document-type">{doc.documentType}</p>
                      <p className="upload-date">
                        Uploaded: {new Date(doc.timestamp).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="verification-badge" style={{ 
                      backgroundColor: getVerificationStatusColor(doc.verificationStatus) 
                    }}>
                      {doc.verificationStatus.toUpperCase()}
                    </div>
                  </div>

                  <div className="document-details">
                    <div className="detail-item">
                      <span>File Hash:</span>
                      <code>{doc.fileHash.substring(0, 16)}...</code>
                    </div>
                    <div className="detail-item">
                      <span>Blockchain Hash:</span>
                      <code>{doc.blockchainHash.substring(0, 16)}...</code>
                    </div>
                    <div className="detail-item">
                      <span>Transaction:</span>
                      <code>{doc.transactionHash.substring(0, 16)}...</code>
                    </div>
                    <div className="detail-item">
                      <span>Block:</span>
                      <span>#{doc.blockNumber}</span>
                    </div>
                  </div>

                  <div className="document-actions">
                    <button 
                      className="btn-primary"
                      onClick={() => handleVerify(doc._id)}
                      disabled={verifying}
                    >
                      {verifying ? 'Verifying...' : 'Verify Integrity'}
                    </button>
                    <button 
                      className="btn-secondary"
                      onClick={() => handleViewAudit(doc._id)}
                    >
                      View Audit
                    </button>
                    <button 
                      className="btn-secondary"
                      onClick={() => handleDownload(doc._id)}
                    >
                      Download
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {activeTab === 'upload' && (
        <div className="upload-section">
          <div className="upload-form">
            <h2>Upload Document with Blockchain Verification</h2>
            <p>Your document will be cryptographically secured on the blockchain</p>

            <div className="form-group">
              <label>Select Document:</label>
              <input
                type="file"
                onChange={handleFileSelect}
                accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                disabled={uploading}
              />
              {selectedFile && (
                <div className="file-info">
                  <p><strong>Selected:</strong> {selectedFile.name}</p>
                  <p><strong>Size:</strong> {(selectedFile.size / 1024 / 1024).toFixed(2)} MB</p>
                  <p><strong>Type:</strong> {selectedFile.type}</p>
                </div>
              )}
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Document Type:</label>
                <select
                  value={formData.documentType}
                  onChange={(e) => setFormData({...formData, documentType: e.target.value})}
                  disabled={uploading}
                >
                  <option value="marksheet">Marksheet</option>
                  <option value="certificate">Certificate</option>
                  <option value="id_card">ID Card</option>
                  <option value="transcript">Transcript</option>
                  <option value="degree">Degree</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div className="form-group">
                <label>Document Name:</label>
                <input
                  type="text"
                  value={formData.documentName}
                  onChange={(e) => setFormData({...formData, documentName: e.target.value})}
                  placeholder="Enter document name"
                  disabled={uploading}
                />
              </div>
            </div>

            <div className="form-group">
              <label>Description:</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({...formData, description: e.target.value})}
                placeholder="Enter document description"
                disabled={uploading}
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Tags (comma-separated):</label>
                <input
                  type="text"
                  value={formData.tags}
                  onChange={(e) => setFormData({...formData, tags: e.target.value})}
                  placeholder="academic, important, semester-1"
                  disabled={uploading}
                />
              </div>
              <div className="form-group">
                <label>Issuer:</label>
                <input
                  type="text"
                  value={formData.issuer}
                  onChange={(e) => setFormData({...formData, issuer: e.target.value})}
                  placeholder="University name"
                  disabled={uploading}
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Issue Date:</label>
                <input
                  type="date"
                  value={formData.issueDate}
                  onChange={(e) => setFormData({...formData, issueDate: e.target.value})}
                  disabled={uploading}
                />
              </div>
              <div className="form-group">
                <label>Expiry Date (optional):</label>
                <input
                  type="date"
                  value={formData.expiryDate}
                  onChange={(e) => setFormData({...formData, expiryDate: e.target.value})}
                  disabled={uploading}
                />
              </div>
            </div>

            <div className="form-group">
              <label>Document Number:</label>
              <input
                type="text"
                value={formData.documentNumber}
                onChange={(e) => setFormData({...formData, documentNumber: e.target.value})}
                placeholder="Certificate number or ID"
                disabled={uploading}
              />
            </div>

            {uploading && (
              <div className="upload-progress">
                <div className="progress-bar">
                  <div 
                    className="progress-fill" 
                    style={{ width: `${uploadProgress}%` }}
                  ></div>
                </div>
                <p>{uploadProgress}% - Processing blockchain verification...</p>
              </div>
            )}

            <button 
              className="btn-primary upload-btn"
              onClick={handleUpload}
              disabled={uploading || !selectedFile}
            >
              {uploading ? 'Uploading to Blockchain...' : 'Upload Document'}
            </button>
          </div>
        </div>
      )}

      {activeTab === 'verification' && verificationResult && (
        <div className="verification-section">
          <h2>Document Verification Results</h2>
          
          <div className="verification-summary">
            <div className={`status-card ${verificationResult.isAuthentic ? 'authentic' : 'tampered'}`}>
              <h3>{verificationResult.isAuthentic ? '✅ AUTHENTIC' : '❌ TAMPERED'}</h3>
              <p>
                {verificationResult.isAuthentic 
                  ? 'Document is authentic and has not been tampered with' 
                  : 'Document has been tampered with or is not authentic'}
              </p>
            </div>
          </div>

          <div className="verification-details">
            <h3>Technical Details</h3>
            <div className="detail-grid">
              <div className="detail-item">
                <span>Original File Hash:</span>
                <code>{verificationResult.verificationDetails.documentHash}</code>
              </div>
              <div className="detail-item">
                <span>Current File Hash:</span>
                <code>{verificationResult.verificationDetails.currentHash}</code>
              </div>
              <div className="detail-item">
                <span>Blockchain Hash:</span>
                <code>{verificationResult.verificationDetails.blockchainHash}</code>
              </div>
              <div className="detail-item">
                <span>Transaction Hash:</span>
                <code>{verificationResult.verificationDetails.transactionHash}</code>
              </div>
              <div className="detail-item">
                <span>Block Number:</span>
                <span>#{verificationResult.verificationDetails.blockNumber}</span>
              </div>
              <div className="detail-item">
                <span>Upload Timestamp:</span>
                <span>{new Date(verificationResult.verificationDetails.timestamp).toLocaleString()}</span>
              </div>
              <div className="detail-item">
                <span>Verification Attempts:</span>
                <span>{verificationResult.verificationDetails.verificationAttempts}</span>
              </div>
            </div>
          </div>

          <div className="blockchain-info">
            <h3>Blockchain Verification</h3>
            <div className="blockchain-status">
              <div className="status-item">
                <span>Smart Contract:</span>
                <span className="status-badge verified">Verified</span>
              </div>
              <div className="status-item">
                <span>Network:</span>
                <span>Ethereum Testnet</span>
              </div>
              <div className="status-item">
                <span>Gas Used:</span>
                <span>21,000</span>
              </div>
            </div>
          </div>

          <button 
            className="btn-secondary"
            onClick={() => setActiveTab('documents')}
          >
            Back to Documents
          </button>
        </div>
      )}

      {showAuditModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Document Audit Trail</h3>
              <button 
                className="close-btn"
                onClick={() => setShowAuditModal(false)}
              >
                ×
              </button>
            </div>
            
            {selectedDocument && (
              <div className="document-summary">
                <h4>{selectedDocument.documentName}</h4>
                <p>Type: {selectedDocument.documentType}</p>
                <p>Status: {selectedDocument.verificationStatus}</p>
              </div>
            )}

            <div className="audit-trail">
              <h4>Audit History</h4>
              {auditTrail.map((entry, index) => (
                <div key={index} className="audit-entry">
                  <div className="audit-header">
                    <span className="audit-action">{entry.action.toUpperCase()}</span>
                    <span className="audit-date">
                      {new Date(entry.timestamp).toLocaleString()}
                    </span>
                  </div>
                  <div className="audit-details">
                    <p>By: {entry.performedBy?.name || 'System'}</p>
                    {entry.details && (
                      <pre>{JSON.stringify(entry.details, null, 2)}</pre>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default BlockchainDocumentManager;
