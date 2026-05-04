import React, { useEffect, useRef, useState } from 'react';
import { sessionService } from '../services/session';
import AudioMessage from './AudioMessage';
import './MessageItem.css';

const BURN_SECONDS = 10;

function MessageItem({ message, onBurnExpired, cryptoKey }) {
  const isOwnMessage = sessionService.getNickname() === message.session_nickname;
  const timestamp = new Date(message.timestamp);
  const timeString = timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const isEphemeral = !!message.is_ephemeral;
  const hasAudio = !!message.attachment_id && message.attachment_kind === 'audio';
  const containerRef = useRef(null);
  const burnStartedRef = useRef(false);
  const [burnRemaining, setBurnRemaining] = useState(null);

  useEffect(() => {
    if (!isEphemeral || !containerRef.current || burnStartedRef.current) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && !burnStartedRef.current) {
            burnStartedRef.current = true;
            observer.disconnect();
            setBurnRemaining(BURN_SECONDS);
          }
        }
      },
      { threshold: 0.5 }
    );

    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [isEphemeral]);

  useEffect(() => {
    if (burnRemaining === null) return;
    if (burnRemaining <= 0) {
      onBurnExpired?.(message.id);
      return;
    }
    const t = setTimeout(() => setBurnRemaining((r) => r - 1), 1000);
    return () => clearTimeout(t);
  }, [burnRemaining, message.id, onBurnExpired]);

  return (
    <div
      ref={containerRef}
      className={`message-item ${isOwnMessage ? 'own' : ''}${isEphemeral ? ' ephemeral' : ''}`}
    >
      <div className="message-content">
        {!isOwnMessage && (
          <div className="message-sender">{message.session_nickname}</div>
        )}
        <div className={`message-text${message.content === '[Decryption failed - wrong passphrase?]' ? ' decryption-failed' : ''}`}>
          {message.content}
        </div>
        {hasAudio && (
          <AudioMessage attachmentId={message.attachment_id} cryptoKey={cryptoKey} />
        )}
        <div className="message-time">
          {isEphemeral && burnRemaining !== null && (
            <span className="burn-countdown" title="Burning after reading">
              🔥 {burnRemaining}s ·
            </span>
          )}
          {isEphemeral && burnRemaining === null && (
            <span className="burn-pending" title="Will burn after viewing">🕯️ </span>
          )}
          {timeString}
        </div>
      </div>
    </div>
  );
}

export default MessageItem;
