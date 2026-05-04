import React, { useEffect, useRef, useState } from 'react';
import { apiService } from '../services/api';
import { decryptBlob } from '../services/crypto';
import './AudioMessage.css';

function AudioMessage({ attachmentId, cryptoKey }) {
  const [audioUrl, setAudioUrl] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const objectUrlRef = useRef(null);

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
    };
  }, []);

  const handleLoad = async () => {
    if (audioUrl || loading || !cryptoKey) return;
    setLoading(true);
    setError('');
    try {
      const data = await apiService.getAttachment(attachmentId);
      const decrypted = await decryptBlob(data.encrypted_data, cryptoKey);
      if (!decrypted) {
        setError('Decryption failed');
        return;
      }
      const blob = new Blob([decrypted], { type: 'audio/webm' });
      const url = URL.createObjectURL(blob);
      objectUrlRef.current = url;
      setAudioUrl(url);
    } catch (err) {
      setError('Failed to load audio');
    } finally {
      setLoading(false);
    }
  };

  if (!attachmentId) return null;

  if (audioUrl) {
    return <audio controls src={audioUrl} className="audio-message-player" />;
  }

  return (
    <button onClick={handleLoad} className="audio-message-load" disabled={loading}>
      {loading ? 'Decrypting...' : error || '▶ Load voice message'}
    </button>
  );
}

export default AudioMessage;
