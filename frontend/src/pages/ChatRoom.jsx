import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { apiService } from '../services/api';
import { sessionService } from '../services/session';
import { WebSocketService } from '../services/websocket';
import { deriveRoomKey, encryptMessage, decryptMessage, isEncryptedPayload } from '../services/crypto';
import MessageList from '../components/MessageList';
import MessageInput from '../components/MessageInput';
import RoomHeader from '../components/RoomHeader';
import './ChatRoom.css';

function ChatRoom() {
  const { roomCode } = useParams();
  const navigate = useNavigate();
  const [room, setRoom] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const wsServiceRef = useRef(null);
  const cryptoKeyRef = useRef(null);
  const messagesEndRef = useRef(null);
  const [isOwner, setIsOwner] = useState(false);
  const [needsPassphrase, setNeedsPassphrase] = useState(false);
  const [passphraseInput, setPassphraseInput] = useState('');

  useEffect(() => {
    // Check session
    if (!sessionService.hasSession()) {
      navigate('/');
      return;
    }

    initRoom();
    return () => {
      if (wsServiceRef.current) {
        wsServiceRef.current.disconnect();
        wsServiceRef.current = null;
      }
    };
  }, [roomCode]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const initRoom = async () => {
    const passphrase = sessionService.getRoomPassphrase(roomCode);
    if (!passphrase) {
      setNeedsPassphrase(true);
      setLoading(false);
      return;
    }

    try {
      cryptoKeyRef.current = await deriveRoomKey(passphrase, roomCode);
      await loadRoom();
    } catch (err) {
      setError('Failed to derive encryption key');
      setLoading(false);
    }
  };

  const handlePassphraseSubmit = async (e) => {
    e.preventDefault();
    if (passphraseInput.length < 8) {
      setError('Passphrase must be at least 8 characters');
      return;
    }

    setLoading(true);
    setError('');
    sessionService.setRoomPassphrase(roomCode, passphraseInput);

    try {
      cryptoKeyRef.current = await deriveRoomKey(passphraseInput, roomCode);
      setNeedsPassphrase(false);
      await loadRoom();
    } catch (err) {
      setError('Failed to derive encryption key');
      setLoading(false);
    }
  };

  const decryptContent = async (content) => {
    if (!isEncryptedPayload(content)) {
      return content; // Legacy plaintext message
    }
    const decrypted = await decryptMessage(content, cryptoKeyRef.current);
    return decrypted !== null ? decrypted : '[Decryption failed - wrong passphrase?]';
  };

  const loadRoom = async () => {
    try {
      const roomData = await apiService.getRoom(roomCode);
      setRoom(roomData);

      const token = sessionService.getToken();
      setIsOwner(roomData.owner_session && roomData.owner_session.toString() === token);

      // Load and decrypt message history
      const messagesData = await apiService.getRoomMessages(roomCode);
      const reversed = messagesData.results.reverse();
      const decryptedMessages = await Promise.all(
        reversed.map(async (msg) => ({
          ...msg,
          content: await decryptContent(msg.content),
        }))
      );
      setMessages(decryptedMessages);

      // Connect WebSocket
      connectWebSocket(roomData);

      setLoading(false);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load room');
      setLoading(false);
    }
  };

  const connectWebSocket = (roomData) => {
    if (wsServiceRef.current) {
      wsServiceRef.current.disconnect();
    }

    const token = sessionService.getToken();
    const ws = new WebSocketService(
      roomCode,
      token,
      handleNewMessage,
      handleWebSocketError,
      handleWebSocketClose
    );

    ws.connect();
    wsServiceRef.current = ws;
  };

  const handleNewMessage = async (messageData) => {
    const decryptedContent = await decryptContent(messageData.content);
    setMessages((prev) => [...prev, { ...messageData, content: decryptedContent }]);
  };

  const handleWebSocketError = (errorMessage) => {
    console.error('WebSocket error:', errorMessage);
    setError(errorMessage);
  };

  const handleWebSocketClose = () => {
    console.log('WebSocket closed, attempting to reconnect...');
  };

  const handleSendMessage = async (content) => {
    const encrypted = await encryptMessage(content, cryptoKeyRef.current);

    if (wsServiceRef.current && wsServiceRef.current.sendMessage(encrypted)) {
      return true;
    } else {
      try {
        const message = await apiService.sendMessage(roomCode, encrypted);
        const decryptedContent = await decryptContent(message.content);
        handleNewMessage({
          id: message.id,
          session_nickname: message.session_nickname,
          content: decryptedContent,
          timestamp: message.timestamp,
        });
      } catch (err) {
        setError(err.response?.data?.error || 'Failed to send message');
      }
      return false;
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleCopyRoomCode = () => {
    navigator.clipboard.writeText(roomCode);
  };

  if (needsPassphrase) {
    return (
      <div className="chat-room">
        <div className="passphrase-prompt">
          <h2>Enter Room Passphrase</h2>
          <p>This room uses end-to-end encryption. Enter the passphrase to decrypt messages.</p>
          <form onSubmit={handlePassphraseSubmit}>
            <input
              type="password"
              value={passphraseInput}
              onChange={(e) => setPassphraseInput(e.target.value)}
              placeholder="Room passphrase"
              minLength={8}
              required
              autoFocus
            />
            {error && <div className="error-message">{error}</div>}
            <button type="submit" className="btn btn-primary">
              Unlock Room
            </button>
          </form>
          <button onClick={() => navigate('/')} className="btn btn-secondary">
            Go Back
          </button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="chat-room loading">
        <div className="loading-spinner">Loading...</div>
      </div>
    );
  }

  if (error && !room) {
    return (
      <div className="chat-room error">
        <div className="error-container">
          <p>{error}</p>
          <button onClick={() => navigate('/')} className="btn btn-primary">
            Go Home
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="chat-room">
      <RoomHeader
        roomCode={roomCode}
        roomName={room?.name}
        isOwner={isOwner}
        onCopyCode={handleCopyRoomCode}
      />

      {error && <div className="error-banner">{error}</div>}

      <div className="chat-messages-container">
        <MessageList messages={messages} />
        <div ref={messagesEndRef} />
      </div>

      <MessageInput onSendMessage={handleSendMessage} />
    </div>
  );
}

export default ChatRoom;
