import React from 'react';
import { FiDownload, FiCheckCircle, FiExternalLink } from "react-icons/fi";
import { supabase } from "../../services/supabase";

function SuccessModal({ isOpen, orderItems = [], onClose }) {
  if (!isOpen) return null;

  const handleDownload = async (filePath, fileName) => {
    try {
      if (!filePath) {
        alert('Asset is not available for direct download. Please visit your library.');
        return;
      }

      const isAbsoluteUrl = /^https?:\/\//i.test(filePath);
      if (isAbsoluteUrl) {
        const link = document.createElement('a');
        link.href = filePath;
        link.target = '_blank';
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        return;
      }

      const normalizedPath = filePath.replace(/^\//, '');
      const { data, error } = await supabase.storage
        .from('digital-assets')
        .createSignedUrl(normalizedPath, 60);

      if (error) throw error;

      const link = document.createElement('a');
      link.href = data.signedUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      alert("Download failed. Please try again from your library.");
    }
  };

  return (
    <div className="dm-modal-overlay">
      <div className="dm-modal-card">
        <div className="dm-modal-header">
          <div className="dm-success-icon"><FiCheckCircle /></div>
          <h2>Order Placed Successfully!</h2>
          <p>Your digital assets are ready for download.</p>
        </div>

        <div className="dm-download-list">
          {orderItems.map((item, index) => (
            <div key={index} className="dm-download-row">
              <div className="dm-item-info">
                <strong>{item.products?.name}</strong>
                <span>.zip archive</span>
              </div>
              {item.products?.file_url ? (
                <button 
                  className="dm-download-btn" 
                  onClick={() => handleDownload(item.products.file_url, item.products.name)}
                >
                  <FiDownload /> Download
                </button>
              ) : (
                <button 
                  className="dm-download-btn dm-library-btn" 
                  onClick={onClose}
                >
                  Go to Library
                </button>
              )}
            </div>
          ))}
        </div>

        <div className="dm-modal-footer">
          <button className="dm-close-btn" onClick={onClose}>Close & View Library</button>
          <div className="dm-email-note">
            <FiExternalLink /> <span>A copy of these links was sent to your email.</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default SuccessModal;