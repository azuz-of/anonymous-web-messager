/**
 * Session management service
 * Handles session token storage and retrieval
 */

const SESSION_TOKEN_KEY = 'messenger_session_token';
const SESSION_NICKNAME_KEY = 'messenger_session_nickname';
const ROOM_PASS_PREFIX = 'messenger_room_pass_';

export const sessionService = {
  getToken() {
    return localStorage.getItem(SESSION_TOKEN_KEY);
  },

  getNickname() {
    return localStorage.getItem(SESSION_NICKNAME_KEY);
  },

  setSession(token, nickname) {
    localStorage.setItem(SESSION_TOKEN_KEY, token);
    localStorage.setItem(SESSION_NICKNAME_KEY, nickname);
  },

  clearSession() {
    localStorage.removeItem(SESSION_TOKEN_KEY);
    localStorage.removeItem(SESSION_NICKNAME_KEY);
    // Clear all stored room passphrases
    const keysToRemove = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key.startsWith(ROOM_PASS_PREFIX)) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach((key) => localStorage.removeItem(key));
  },

  hasSession() {
    return !!this.getToken();
  },

  setRoomPassphrase(roomCode, passphrase) {
    localStorage.setItem(ROOM_PASS_PREFIX + roomCode, passphrase);
  },

  getRoomPassphrase(roomCode) {
    return localStorage.getItem(ROOM_PASS_PREFIX + roomCode);
  },

  clearRoomPassphrase(roomCode) {
    localStorage.removeItem(ROOM_PASS_PREFIX + roomCode);
  },
};
