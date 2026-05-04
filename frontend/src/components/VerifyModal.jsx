import React from 'react';
import './VerifyModal.css';

function VerifyModal({ fingerprint, onClose }) {
  if (!fingerprint) return null;

  return (
    <div className="verify-modal-backdrop" onClick={onClose}>
      <div className="verify-modal" onClick={(e) => e.stopPropagation()}>
        <h3>Safety Number</h3>
        <p className="verify-explainer">
          Compare these numbers with the other participant out-of-band (in person, voice call, etc.).
          If they match, your encryption keys are identical and the conversation is secure.
        </p>
        <div className="fingerprint-grid">
          {fingerprint.map((group, idx) => (
            <span key={idx} className="fingerprint-group">{group}</span>
          ))}
        </div>
        <button onClick={onClose} className="btn btn-primary verify-close">
          Close
        </button>
      </div>
    </div>
  );
}

export default VerifyModal;
