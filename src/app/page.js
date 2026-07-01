'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

export default function Dashboard() {
  const [calls, setCalls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Upload form state
  const [file, setFile] = useState(null);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState('');
  const [provider, setProvider] = useState('groq');
  
  // Upload UI state
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  // Fetch calls
  useEffect(() => {
    fetchCalls();
  }, []);

  async function fetchCalls() {
    try {
      setLoading(true);
      const res = await fetch('/api/calls');
      if (res.ok) {
        const data = await res.json();
        setCalls(data);
      } else {
        console.error('Failed to fetch calls');
      }
    } catch (err) {
      console.error('Error fetching calls:', err);
    } finally {
      setLoading(false);
    }
  }

  // Handle call deletion
  async function handleDelete(id, e) {
    e.preventDefault();
    if (!confirm('هل أنت متأكد من رغبتك في حذف هذا التسجيل؟')) {
      return;
    }
    
    try {
      const res = await fetch(`/api/calls/${id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setCalls(calls.filter(call => call.id !== id));
      } else {
        alert('فشل في حذف التسجيل');
      }
    } catch (err) {
      console.error('Error deleting call:', err);
    }
  }

  // Handle file selection
  function handleFileChange(e) {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  }

  // Handle Form Submit
  async function handleSubmit(e) {
    e.preventDefault();
    if (!file) {
      setErrorMessage('الرجاء اختيار ملف صوتي للرفع.');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);
    formData.append('date', date);
    formData.append('notes', notes.trim());
    formData.append('provider', provider);

    setIsUploading(true);
    setErrorMessage('');
    
    const statusPhases = provider === 'gemini' ? [
      'جاري حفظ الملف الصوتي محلياً...',
      'جاري رفع الملف إلى خوادم Google Gemini...',
      'يقوم نموذج Gemini 3.5 Flash بتحليل ملف الصوت مباشرة...',
      'يقوم الذكاء الاصطناعي باستخراج أصل المشكلة والتفريغ النصي العربي...',
      'جاري صياغة تقرير التدريب النهائي...'
    ] : [
      'جاري حفظ الملف الصوتي محلياً...',
      'جاري إرسال الملف إلى Groq Whisper STT...',
      'يقوم الذكاء الاصطناعي بتفريغ المكالمة صوتياً...',
      'يقوم الذكاء الاصطناعي بتحليل الأداء واستخراج مصدر المشكلة...',
      'جاري صياغة تقرير التدريب والتفريغ النصي بالكامل بالعربية...'
    ];
    
    let phaseIndex = 0;
    setUploadStatus(statusPhases[0]);
    const interval = setInterval(() => {
      if (phaseIndex < statusPhases.length - 1) {
        phaseIndex++;
        setUploadStatus(statusPhases[phaseIndex]);
      }
    }, 4500);

    try {
      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      clearInterval(interval);

      if (res.ok) {
        const newCall = await res.json();
        setCalls([newCall, ...calls]);
        // Reset form
        setFile(null);
        setNotes('');
        setIsUploading(false);
        // Clear file input manually
        const fileInput = document.getElementById('audio-upload');
        if (fileInput) fileInput.value = '';
      } else {
        const errData = await res.json();
        setErrorMessage(errData.error || 'فشلت عملية الرفع والتحليل.');
        setIsUploading(false);
      }
    } catch (err) {
      clearInterval(interval);
      console.error('Error uploading call:', err);
      setErrorMessage('حدث خطأ في الاتصال بالشبكة. يرجى المحاولة مرة أخرى.');
      setIsUploading(false);
    }
  }

  // Filter calls by search
  const filteredCalls = calls.filter(call => {
    const nameSearch = call.fileName.toLowerCase().includes(searchQuery.toLowerCase());
    const notesSearch = call.notes && call.notes.toLowerCase().includes(searchQuery.toLowerCase());
    return nameSearch || notesSearch;
  });

  const totalCalls = calls.length;
  const averageScore = totalCalls > 0 
    ? (calls.reduce((sum, c) => sum + (c.score || 0), 0) / totalCalls).toFixed(1)
    : '0.0';

  return (
    <div className="container animate-fade-in">
      <div className="margin-bottom-xl flex-between" style={{ flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '0.25rem' }}>Sales Call Analysis</h1>
          <p>Upload call recordings and get instant Arabic brief, coaching feedback, and root cause analysis.</p>
        </div>
      </div>

      {/* Summary Statistics */}
      <div className="stats-grid">
        <div className="glass-card flex-align-center" style={{ gap: '1.25rem' }}>
          <div style={{
            background: 'rgba(99, 102, 241, 0.15)',
            color: 'var(--accent-primary)',
            width: '48px', height: '48px', borderRadius: '12px',
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem'
          }}>🎙️</div>
          <div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 500 }}>Total Analyzed Recordings</div>
            <div style={{ fontSize: '1.75rem', fontWeight: 800 }}>{totalCalls}</div>
          </div>
        </div>

        <div className="glass-card flex-align-center" style={{ gap: '1.25rem' }}>
          <div style={{
            background: 'rgba(6, 182, 212, 0.15)',
            color: 'var(--accent-secondary)',
            width: '48px', height: '48px', borderRadius: '12px',
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem'
          }}>🎯</div>
          <div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 500 }}>Average AI Sales Score</div>
            <div style={{ fontSize: '1.75rem', fontWeight: 800 }}>{averageScore} <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>/ 10</span></div>
          </div>
        </div>
      </div>

      {/* Dashboard Grid */}
      <div className="dashboard-layout">
        {/* Left Side: Calls History */}
        <div className="glass-card">
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1.25rem' }}>Transcripts & Reviews</h2>
          
          {/* Search */}
          <div className="search-filter-bar">
            <input 
              type="text" 
              placeholder="Search by file name or keywords..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="form-control search-input"
            />
          </div>

          {loading ? (
            <div style={{ textAlign: 'center', padding: '3rem' }}>
              <div className="spinner" style={{ margin: '0 auto 1rem' }}></div>
              <p>Loading transcripts...</p>
            </div>
          ) : filteredCalls.length === 0 ? (
            <div className="empty-state">
              <span className="empty-state-icon">📂</span>
              <h3>No Call Recordings Found</h3>
              <p style={{ marginTop: '0.5rem' }}>
                {searchQuery 
                  ? 'No results match your search query.' 
                  : 'Start by uploading a call recording audio file on the right.'}
              </p>
            </div>
          ) : (
            <div className="table-container">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Recording File Name</th>
                    <th>Date Uploaded</th>
                    <th>AI Score</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCalls.map((call) => {
                    const scoreColor = call.score >= 8 
                      ? 'var(--color-success)' 
                      : call.score >= 5 
                      ? 'var(--color-warning)' 
                      : 'var(--color-danger)';
                      
                    const scoreBg = call.score >= 8 
                      ? 'var(--color-success-bg)' 
                      : call.score >= 5 
                      ? 'var(--color-warning-bg)' 
                      : 'var(--color-danger-bg)';

                    return (
                      <tr key={call.id}>
                        <td style={{ maxWidth: '280px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          <div style={{ fontWeight: 600 }}>{call.fileName}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center', gap: '4px', marginTop: '2px' }}>
                            <span>AI:</span> 
                            <span style={{ 
                              textTransform: 'uppercase', 
                              fontWeight: 700, 
                              color: call.provider === 'gemini' ? 'var(--accent-secondary)' : 'var(--accent-primary)',
                              background: 'rgba(255, 255, 255, 0.03)',
                              padding: '1px 5px',
                              borderRadius: '4px'
                            }}>{call.provider || 'groq'}</span>
                          </div>
                        </td>
                        <td style={{ color: 'var(--text-secondary)' }}>
                          {new Date(call.date).toLocaleDateString(undefined, { 
                            year: 'numeric', month: 'short', day: 'numeric' 
                          })}
                        </td>
                        <td>
                          <span style={{ 
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 700,
                            padding: '0.25rem 0.6rem',
                            borderRadius: '6px',
                            background: scoreBg,
                            color: scoreColor,
                            fontSize: '0.85rem'
                          }}>
                            {call.score || 0}/10
                          </span>
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <div style={{ display: 'inline-flex', gap: '0.5rem' }}>
                            <Link href={`/calls/${call.id}`} className="btn btn-secondary" style={{ padding: '0.4rem 0.75rem', fontSize: '0.8rem' }}>
                              View Analysis
                            </Link>
                            <button 
                              onClick={(e) => handleDelete(call.id, e)} 
                              className="btn btn-danger" 
                              style={{ padding: '0.4rem 0.75rem', fontSize: '0.8rem' }}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right Side: Upload Form */}
        <div className="glass-card glow-effect">
          {isUploading ? (
            <div className="uploader-loading">
              <div className="spinner"></div>
              <h3 className="loader-status-text" style={{ direction: 'rtl' }}>{uploadStatus}</h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                يقوم النظام بتحويل الصوت إلى نص بالذكاء الاصطناعي وتنسيقه بالكامل باللغة العربية وتحليل المشاكل البيعية.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ color: 'var(--accent-primary)' }}>📤</span> Upload Call Record
              </h2>
              
              {errorMessage && (
                <div style={{ 
                  background: 'var(--color-danger-bg)', 
                  border: '1px solid rgba(239, 68, 68, 0.3)', 
                  color: 'var(--color-danger)',
                  padding: '0.75rem',
                  borderRadius: '8px',
                  fontSize: '0.85rem',
                  marginBottom: '1.25rem',
                  direction: 'rtl'
                }}>
                  {errorMessage}
                </div>
              )}

              <div className="form-group">
                <label>Audio Recording *</label>
                <div 
                  className="drag-drop-zone"
                  onClick={() => document.getElementById('audio-upload').click()}
                >
                  <span className="drag-drop-icon">🎵</span>
                  <span style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-primary)', display: 'block', marginBottom: '0.25rem' }}>
                    {file ? file.name : 'Select call audio file'}
                  </span>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    Supports MP3, WAV, M4A (Max 100MB)
                  </span>
                </div>
                <input 
                  type="file" 
                  id="audio-upload"
                  accept="audio/*" 
                  style={{ display: 'none' }}
                  onChange={handleFileChange}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="provider">AI Model Provider</label>
                <select 
                  id="provider" 
                  value={provider}
                  onChange={(e) => setProvider(e.target.value)}
                  className="form-control"
                >
                  <option value="groq">Groq Cloud (Whisper + Llama) - Free & Ultra Fast</option>
                  <option value="gemini">Google Gemini (Gemini 2.5 Flash) - Native Audio</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="call-date">Call Date</label>
                <input 
                  type="date" 
                  id="call-date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="form-control"
                />
              </div>

              <div className="form-group">
                <label htmlFor="notes">Notes / Context (Optional)</label>
                <textarea 
                  id="notes" 
                  placeholder="Deal size, account name, or general details..." 
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="form-control"
                  rows={4}
                  style={{ resize: 'vertical' }}
                />
              </div>

              <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '0.5rem' }}>
                Analyze with AI
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
