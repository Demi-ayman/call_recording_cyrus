'use client';

import { useState, useEffect, use } from 'react';
import Link from 'next/link';

export default function CallDetails({ params }) {
  const { id } = use(params);
  const [call, setCall] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('coaching'); // 'coaching' | 'transcript'

  useEffect(() => {
    async function fetchCallDetails() {
      try {
        setLoading(true);
        const res = await fetch(`/api/calls/${id}`);
        if (res.ok) {
          const data = await res.json();
          setCall(data);
        } else {
          setError('فشل العثور على تفاصيل التسجيل. ربما تم حذفه.');
        }
      } catch (err) {
        console.error('Error fetching call details:', err);
        setError('حدث خطأ في الشبكة أثناء تحميل البيانات.');
      } finally {
        setLoading(false);
      }
    }
    fetchCallDetails();
  }, [id]);

  if (loading) {
    return (
      <div className="container" style={{ textAlign: 'center', padding: '6rem 2rem' }}>
        <div className="spinner" style={{ margin: '0 auto 1.5rem' }}></div>
        <h2>جاري تحميل التحليل والتفريغ النصي...</h2>
        <p>يرجى الانتظار لحين استرجاع تقرير الذكاء الاصطناعي من الخادم.</p>
      </div>
    );
  }

  if (error || !call) {
    return (
      <div className="container" style={{ textAlign: 'center', padding: '6rem 2rem' }}>
        <span style={{ fontSize: '3rem', display: 'block', marginBottom: '1rem' }}>⚠️</span>
        <h2>التحليل غير متوفر</h2>
        <p style={{ margin: '0.5rem 0 1.5rem' }}>{error || 'تعذر تحميل سجل المكالمة المطلوبة.'}</p>
        <Link href="/" className="btn btn-primary">
          العودة للوحة التحكم (Return to Dashboard)
        </Link>
      </div>
    );
  }

  // Determine score color
  const scoreColor = call.score >= 8 
    ? 'var(--color-success)' 
    : call.score >= 5 
    ? 'var(--color-warning)' 
    : 'var(--color-danger)';

  // Format date
  const callDate = new Date(call.date).toLocaleDateString('ar-EG', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
  });

  return (
    <div className="container animate-fade-in">
      {/* Back Button */}
      <div className="margin-bottom-lg">
        <Link href="/" className="btn btn-secondary" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}>
          ← Back to Dashboard
        </Link>
      </div>

      {/* Header Info Card */}
      <div className="glass-card margin-bottom-lg" style={{ borderLeft: `4px solid ${scoreColor}` }}>
        <div className="flex-between" style={{ flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>تاريخ التحليل: {callDate}</span>
            </div>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              {call.fileName}
              <span style={{ 
                fontSize: '0.7rem', 
                fontWeight: 700, 
                textTransform: 'uppercase', 
                color: call.provider === 'gemini' ? 'var(--accent-secondary)' : 'var(--accent-primary)',
                background: 'rgba(255, 255, 255, 0.05)',
                padding: '2px 8px',
                borderRadius: '4px',
                border: call.provider === 'gemini' ? '1px solid rgba(6, 182, 212, 0.2)' : '1px solid rgba(99, 102, 241, 0.2)',
                display: 'inline-block'
              }}>
                {call.provider || 'groq'}
              </span>
            </h1>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
              حجم الملف: {(call.fileSize / (1024 * 1024)).toFixed(2)} ميجابايت
            </p>
          </div>

          <div style={{ textAlign: 'center', minWidth: '120px' }}>
            <div 
              className="score-radial" 
              style={{ 
                '--score-percent': (call.score || 0) * 10, 
                '--score-color': scoreColor 
              }}
            >
              <div className="score-number" style={{ color: scoreColor }}>{call.score || 0}</div>
            </div>
            <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05rem', color: 'var(--text-muted)', fontWeight: 700 }}>
              AI Sales Score
            </span>
          </div>
        </div>

        {call.notes && (
          <div style={{ 
            marginTop: '1.25rem', 
            paddingTop: '1rem', 
            borderTop: '1px solid var(--border-color)',
            fontSize: '0.9rem',
            color: 'var(--text-secondary)'
          }}>
            <strong>ملاحظات المدير:</strong> {call.notes}
          </div>
        )}
      </div>

      {/* Audio Playback */}
      <div className="glass-card margin-bottom-lg">
        <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          🔊 الاستماع إلى التسجيل (Play Recording)
        </h3>
        <div className="audio-player-card">
          <audio controls src={call.audioPath}>
            متصفحك لا يدعم مشغل الصوت.
          </audio>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div style={{ 
        display: 'flex', 
        borderBottom: '1px solid var(--border-color)', 
        marginBottom: '1.5rem',
        gap: '1.5rem'
      }}>
        <button 
          onClick={() => setActiveTab('coaching')}
          style={{
            background: 'none',
            border: 'none',
            borderBottom: activeTab === 'coaching' ? '2px solid var(--accent-primary)' : '2px solid transparent',
            color: activeTab === 'coaching' ? 'var(--text-primary)' : 'var(--text-secondary)',
            padding: '0.75rem 0.5rem',
            fontSize: '1rem',
            fontWeight: 600,
            cursor: 'pointer',
            transition: 'all var(--transition-fast)'
          }}
        >
          ملخص وتحليل الأداء (Coaching & Summary)
        </button>
        <button 
          onClick={() => setActiveTab('transcript')}
          style={{
            background: 'none',
            border: 'none',
            borderBottom: activeTab === 'transcript' ? '2px solid var(--accent-primary)' : '2px solid transparent',
            color: activeTab === 'transcript' ? 'var(--text-primary)' : 'var(--text-secondary)',
            padding: '0.75rem 0.5rem',
            fontSize: '1rem',
            fontWeight: 600,
            cursor: 'pointer',
            transition: 'all var(--transition-fast)'
          }}
        >
          التفريغ النصي للمكالمة (Transcript)
        </button>
      </div>

      {/* Analysis Content */}
      {activeTab === 'coaching' ? (
        <div className="analysis-layout" style={{ direction: 'rtl' }}>
          
          {/* Metrics Section */}
          {(call.talkListenRatio || call.longestMonologue || call.openQuestionsCount) && (
            <div className="stats-grid" style={{ gridColumn: 'span 2', marginBottom: '0rem' }}>
              <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '1.25rem' }}>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600, marginBottom: '0.25rem' }}>نسبة الكلام / الاستماع (Talk/Listen Ratio)</span>
                <div style={{ fontSize: '1.75rem', fontWeight: 800, margin: '0.5rem 0', color: 'var(--accent-primary)', fontFamily: 'monospace' }}>
                  {call.talkListenRatio || 'غير متوفر'}
                </div>
                {call.talkListenRatio && call.talkListenRatio.includes('%') && (
                  <div style={{ width: '100%', height: '6px', background: 'var(--accent-secondary)', borderRadius: '3px', overflow: 'hidden', display: 'flex', marginTop: '0.25rem' }}>
                    <div style={{ 
                      width: `${parseInt(call.talkListenRatio.split('/')[0]) || 50}%`, 
                      height: '100%', 
                      background: 'var(--accent-primary)' 
                    }} />
                  </div>
                )}
              </div>
              
              <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '1.25rem' }}>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600, marginBottom: '0.25rem' }}>أطول مونولوج متواصل (Longest Monologue)</span>
                <div style={{ fontSize: '1.75rem', fontWeight: 800, margin: '0.5rem 0', color: 'var(--accent-secondary)', fontFamily: 'var(--font-family)' }}>
                  {call.longestMonologue || 'غير متوفر'}
                </div>
              </div>

              <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '1.25rem' }}>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600, marginBottom: '0.25rem' }}>عدد الأسئلة المفتوحة (Open Questions)</span>
                <div style={{ fontSize: '1.75rem', fontWeight: 800, margin: '0.5rem 0', color: 'var(--color-success)', fontFamily: 'monospace' }}>
                  {call.openQuestionsCount || 0}
                </div>
              </div>
            </div>
          )}

          {/* Deal Stage Status Badge / Active Process */}
          {call.activeProcessReason && (
            <div style={{ gridColumn: 'span 2' }} className="glass-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem', flexWrap: 'wrap' }}>
                <span className={`badge ${call.activeProcess ? 'badge-accepted' : 'badge-rejected'}`} style={{ fontSize: '0.8rem', padding: '0.35rem 0.85rem', borderRadius: '6px' }}>
                  {call.activeProcess ? '✓ صفقة نشطة ومستمرة' : '✗ صفقة متوقفة / راكدة'}
                </span>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
                  متابعة حالة الصفقة ومستقبلها (Deal Stage Progress)
                </h3>
              </div>
              <p style={{ fontSize: '0.95rem', lineHeight: '1.6', color: 'var(--text-secondary)', margin: 0 }}>
                {call.activeProcessReason}
              </p>
            </div>
          )}
          
          {/* Brief Card */}
          <div style={{ gridColumn: 'span 2' }} className="glass-card">
            <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '0.75rem', color: 'var(--accent-secondary)' }}>
              📝 ملخص المكالمة ومراجعة الأداء (Call Brief & Review)
            </h3>
            <p style={{ fontSize: '0.98rem', lineHeight: '1.7', textAlign: 'justify', whiteSpace: 'pre-line' }}>
              {call.summary}
            </p>
          </div>

          {/* Root Cause Card - Where the problem came from */}
          {call.rootCause && (
            <div style={{ gridColumn: 'span 2', borderLeft: 'none', borderRight: '4px solid var(--color-danger)', background: 'rgba(239, 68, 68, 0.03)' }} className="glass-card">
              <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '0.75rem', color: 'var(--color-danger)' }}>
                🔍 مصدر وأصل المشكلة (Where did the problem come from?)
              </h3>
              <p style={{ fontSize: '0.98rem', lineHeight: '1.7', textAlign: 'justify', color: 'var(--text-primary)' }}>
                {call.rootCause}
              </p>
            </div>
          )}

          {/* Behavioral Review (Negative Seller Behaviors) */}
          {call.negativeSellerBehaviors && (
            <div className="glass-card" style={{ borderLeft: 'none', borderRight: '4px solid var(--color-danger)', background: 'rgba(239, 68, 68, 0.03)' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.75rem', color: 'var(--color-danger)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                ⚠️ سلوكيات البائع السلبية (Seller Objections/Negative)
              </h3>
              <p style={{ fontSize: '0.95rem', lineHeight: '1.6', color: 'var(--text-primary)' }}>
                {call.negativeSellerBehaviors}
              </p>
            </div>
          )}

          {/* Behavioral Review (Negative Client Behaviors) */}
          {call.negativeClientBehaviors && (
            <div className="glass-card" style={{ borderLeft: 'none', borderRight: '4px solid var(--color-warning)', background: 'rgba(245, 158, 11, 0.03)' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.75rem', color: 'var(--color-warning)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                ⚠️ سلوكيات العميل السلبية والتردد (Client Resistance)
              </h3>
              <p style={{ fontSize: '0.95rem', lineHeight: '1.6', color: 'var(--text-primary)' }}>
                {call.negativeClientBehaviors}
              </p>
            </div>
          )}

          {/* Strengths Card */}
          <div className="glass-card">
            <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '1rem', color: 'var(--color-success)' }}>
              👍 نقاط القوة للبائع (Strengths)
            </h3>
            {call.strengths && call.strengths.length > 0 ? (
              <ul className="coaching-list" style={{ gap: '0.75rem' }}>
                {call.strengths.map((strength, index) => (
                  <li key={index} style={{ paddingLeft: 0, paddingRight: '1.75rem', position: 'relative', textAlign: 'right' }}>
                    <span style={{ position: 'absolute', right: 0, color: 'var(--color-success)', fontWeight: 'bold' }}>✓</span>
                    {strength}
                  </li>
                ))}
              </ul>
            ) : (
              <p>لم يتم تحديد نقاط قوة محددة في هذا التقرير.</p>
            )}
          </div>

          {/* Improvements Card */}
          <div className="glass-card">
            <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '1rem', color: 'var(--color-warning)' }}>
              ⚡ نقاط التطوير والتحسين للبائع (Seller Feedback)
            </h3>
            {call.improvements && call.improvements.length > 0 ? (
              <ul className="coaching-list" style={{ gap: '0.75rem' }}>
                {call.improvements.map((improvement, index) => (
                  <li key={index} style={{ paddingLeft: 0, paddingRight: '1.75rem', position: 'relative', textAlign: 'right' }}>
                    <span style={{ position: 'absolute', right: 0, color: 'var(--color-warning)' }}>⚡</span>
                    {improvement}
                  </li>
                ))}
              </ul>
            ) : (
              <p>لم يتم تحديد نقاط تطويرية في هذا التقرير.</p>
            )}
          </div>

          {/* SBI Coaching Card */}
          {call.sbiFeedback && (
            <div style={{ gridColumn: 'span 2', borderLeft: 'none', borderRight: '4px solid var(--accent-primary)', background: 'rgba(99, 102, 241, 0.04)' }} className="glass-card">
              <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '0.75rem', color: 'var(--accent-primary)' }}>
                🎓 نموذج التدريب العملي SBI (Situation - Behavior - Impact)
              </h3>
              <p style={{ fontSize: '0.98rem', lineHeight: '1.7', textAlign: 'justify', whiteSpace: 'pre-line' }}>
                {call.sbiFeedback}
              </p>
            </div>
          )}

          {/* Action Items List */}
          {call.actionItems && call.actionItems.length > 0 && (
            <div style={{ gridColumn: 'span 2' }} className="glass-card">
              <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '0.75rem', color: 'var(--accent-secondary)' }}>
                📋 الخطوات التالية والمهام المتفق عليها (Action Items)
              </h3>
              <ul className="coaching-list" style={{ gap: '0.75rem' }}>
                {call.actionItems.map((item, index) => (
                  <li key={index} style={{ paddingLeft: 0, paddingRight: '1.75rem', position: 'relative', textAlign: 'right', color: 'var(--text-primary)' }}>
                    <span style={{ position: 'absolute', right: 0, color: 'var(--accent-secondary)', fontWeight: 'bold' }}>☐</span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ) : (
        /* Arabic Transcript Tab */
        <div className="glass-card animate-fade-in" style={{ direction: 'rtl' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 700 }}>التفريغ النصي التفاعلي للمكالمة</h3>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              تم استخراجه وتنسيقه بالذكاء الاصطناعي
            </span>
          </div>

          <div className="transcript-panel" style={{ paddingLeft: 0, paddingRight: '0.5rem' }}>
            {call.transcript && call.transcript.length > 0 ? (
              call.transcript.map((msg, index) => {
                const isSeller = msg.speaker === 'البائع';
                const messageClass = isSeller 
                  ? 'transcript-message-seller' 
                  : 'transcript-message-client';
                
                // For RTL layout adjustments
                const borderSideStyle = isSeller 
                  ? { borderLeft: 'none', borderRight: '3px solid var(--accent-primary)', marginLeft: '2rem', marginRight: 0 }
                  : { borderLeft: 'none', borderRight: '3px solid var(--accent-secondary)', marginRight: '2rem', marginLeft: 0 };
                  
                return (
                  <div 
                    key={index} 
                    className={`transcript-message ${messageClass}`}
                    style={{ ...borderSideStyle, ...{ textAlign: 'right' } }}
                  >
                    <div className="transcript-meta" style={{ flexDirection: 'row-reverse' }}>
                      <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                        {msg.speaker}
                      </span>
                      <span className="transcript-timestamp" style={{ direction: 'ltr' }}>
                        {msg.timestamp || '0:00'}
                      </span>
                    </div>
                    <p style={{ fontSize: '0.94rem', marginTop: '0.3rem', color: 'var(--text-primary)', lineHeight: '1.6' }}>
                      {msg.text}
                    </p>
                  </div>
                );
              })
            ) : (
              <p style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-secondary)' }}>
                لا يوجد تفريغ نصي متاح لهذه المكالمة.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
