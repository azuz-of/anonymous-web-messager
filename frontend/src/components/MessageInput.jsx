import React, { useRef, useState } from 'react';
import './MessageInput.css';

function MessageInput({ onSendMessage, onSendVoice }) {
  const [message, setMessage] = useState('');
  const [isBurnMode, setIsBurnMode] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingError, setRecordingError] = useState('');
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const streamRef = useRef(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (message.trim()) {
      onSendMessage(message.trim(), { isEphemeral: isBurnMode });
      setMessage('');
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const startRecording = async () => {
    setRecordingError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        chunksRef.current = [];
        if (streamRef.current) {
          streamRef.current.getTracks().forEach((t) => t.stop());
          streamRef.current = null;
        }
        if (blob.size > 0 && onSendVoice) {
          await onSendVoice(blob, { isEphemeral: isBurnMode });
        }
      };
      recorder.start();
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
    } catch (err) {
      setRecordingError('Microphone access denied');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const cancelRecording = () => {
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current.ondataavailable = null;
      mediaRecorderRef.current.onstop = null;
      try {
        mediaRecorderRef.current.stop();
      } catch {}
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    chunksRef.current = [];
    setIsRecording(false);
  };

  return (
    <div className="message-input-container">
      {recordingError && <div className="recording-error">{recordingError}</div>}
      <form onSubmit={handleSubmit} className="message-input-form">
        <button
          type="button"
          className={`burn-toggle${isBurnMode ? ' active' : ''}`}
          onClick={() => setIsBurnMode((v) => !v)}
          title={isBurnMode ? 'Burn after reading: ON' : 'Burn after reading: OFF'}
          aria-label="Toggle burn after reading"
        >
          {isBurnMode ? '🔥' : '🕯️'}
        </button>
        {isRecording ? (
          <>
            <div className="recording-indicator">
              <span className="recording-dot" /> Recording...
            </div>
            <button type="button" onClick={cancelRecording} className="cancel-record">
              Cancel
            </button>
            <button type="button" onClick={stopRecording} className="send-button">
              Send
            </button>
          </>
        ) : (
          <>
            <input
              type="text"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder={isBurnMode ? 'Message will burn after reading...' : 'Type a message...'}
              maxLength={1000}
              className={`message-input${isBurnMode ? ' burn-mode' : ''}`}
            />
            <button
              type="button"
              onClick={startRecording}
              className="record-button"
              title="Record voice message"
              aria-label="Record voice"
            >
              🎤
            </button>
            <button type="submit" disabled={!message.trim()} className="send-button">
              Send
            </button>
          </>
        )}
      </form>
    </div>
  );
}

export default MessageInput;
