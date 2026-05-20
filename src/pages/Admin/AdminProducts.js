import React, { useEffect, useState } from 'react';
import { supabase } from '../../services/supabase';
import AdminSidebar from "../../components/Admin/AdmiNSidebar";
import './AdminProducts.css';
import { 
  FiPlus, FiDownload, FiEdit3, FiTrash2, FiX, FiRefreshCw, FiSearch, FiLink, FiUpload, FiFile, FiCheckCircle, FiEyeOff
} from 'react-icons/fi';

const AdminProducts = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  const initialFormState = {
    name: '', slug: '', description: '', price: '', category: '', 
    image_url: '', file_url: '', tag: 'New', rating: 5.0, 
    reviews_count: 0, seo_title: '', seo_description: '', seo_keywords: '',
    is_deleted: false // Ensure default state
  };

  const [formData, setFormData] = useState(initialFormState);

  useEffect(() => { fetchProducts(); }, []);

  const fetchProducts = async () => {
    setLoading(true);
    // Note: We fetch EVERYTHING here so admins can see inactive items
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('created_at', { ascending: false });
    if (!error) setProducts(data || []);
    setLoading(false);
  };

  // --- TOGGLE STATUS (Soft Delete / Restore) ---
  const toggleProductStatus = async (product) => {
    const newStatus = !product.is_deleted;
    const confirmMsg = newStatus 
      ? "Hide this product from customers?" 
      : "Make this product visible to customers again?";
    
    if (!window.confirm(confirmMsg)) return;

    const { error } = await supabase
      .from('products')
      .update({ is_deleted: newStatus })
      .eq('id', product.id);

    if (!error) {
      fetchProducts();
    } else {
      alert("Error updating status: " + error.message);
    }
  };

  const handleOpenModal = (product = null) => {
    if (product) {
      setEditingId(product.id);
      setFormData({ ...initialFormState, ...product });
    } else {
      setEditingId(null);
      setFormData(initialFormState);
    }
    setSelectedFile(null);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingId(null);
    setFormData(initialFormState);
    setSelectedFile(null);
  };

  const uploadAsset = async () => {
    if (!selectedFile) return formData.file_url;
    const fileExt = selectedFile.name.split('.').pop();
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
    const filePath = `products/${fileName}`;
    const { error: uploadError } = await supabase.storage.from('digital-assets').upload(filePath, selectedFile);
    if (uploadError) { alert("Storage Error: " + uploadError.message); return null; }
    return filePath;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setUploading(true);
    const uploadedPath = await uploadAsset();
    
    const { name, slug, description, price, category, image_url, tag, rating, reviews_count, seo_title, seo_description, seo_keywords } = formData;
    const dataToSave = { 
      name, slug, description, price: parseFloat(price), category, image_url, tag, 
      rating: parseFloat(rating), reviews_count: parseInt(reviews_count),
      seo_title, seo_description, seo_keywords,
      file_url: uploadedPath || formData.file_url 
    };

    try {
      const action = editingId 
        ? supabase.from('products').update(dataToSave).eq('id', editingId)
        : supabase.from('products').insert([dataToSave]);

      const { error } = await action;
      if (error) throw error;
      handleCloseModal();
      fetchProducts();
    } catch (error) {
      alert("Error: " + error.message);
    } finally {
      setUploading(false);
    }
  };

  const handleNameChange = (e) => {
    const nameValue = e.target.value;
    const slugValue = nameValue.toLowerCase().trim().replace(/[^\w ]+/g, '').replace(/ +/g, '-');
    setFormData({ ...formData, name: nameValue, slug: slugValue });
  };

  return (
    <div className="dm-grid-shell">
      <AdminSidebar activePage="products" />
      <div className="dm-main-viewport">
        <main className="dm-content-area">
          <div className="dm-container">
            <header className="dm-welcome-header">
              <div className="dm-welcome-text">
                <h1>Catalog Management</h1>
                <p>Manage visibility and details of your digital assets.</p>
              </div>
              <div className="dm-header-actions">
                <button className="dm-btn-primary" onClick={() => handleOpenModal()}>
                  <FiPlus /> Add Product
                </button>
              </div>
            </header>

            <div className="dm-product-list">
              {loading ? (
                <div className="dm-loading-full"><FiRefreshCw className="spin" /></div>
              ) : (
                products.map((p) => (
                  <div key={p.id} className={`dm-admin-card ${p.is_deleted ? 'is-inactive' : ''}`}>
                    <div className="dm-admin-card-main">
                      <div className="dm-admin-img-wrapper">
                        <img src={p.image_url || 'https://via.placeholder.com/150'} alt="" />
                      </div>
                      <div className="dm-admin-details">
                        <span className="dm-admin-id">#{p.id.slice(0, 8)}</span>
                        <h3 className="dm-admin-title">{p.name}</h3>
                        {/* Status Badge */}
                        <span className={`dm-status-pill ${p.is_deleted ? 'status-offline' : 'status-online'}`}>
                          {p.is_deleted ? 'Inactive' : 'Active'}
                        </span>
                      </div>
                    </div>

                    <div className="dm-stat-group price-zone">
                      <label>Price</label>
                      <span className="dm-admin-price">${p.price}</span>
                    </div>

                    <div className="dm-admin-actions">
                      <button className="dm-icon-btn edit-trigger" title="Edit" onClick={() => handleOpenModal(p)}><FiEdit3 /></button>
                      
                      {/* Toggle Visibility Button */}
                      <button 
                        className={`dm-icon-btn ${p.is_deleted ? 'restore-trigger' : 'delete-trigger'}`} 
                        title={p.is_deleted ? "Restore" : "Deactivate"}
                        onClick={() => toggleProductStatus(p)}
                      >
                        {p.is_deleted ? <FiCheckCircle /> : <FiEyeOff />}
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </main>
      </div>
      {isModalOpen && (
        <div className="dm-modal-overlay" onClick={handleCloseModal}>
          <div className="dm-modal-card wide-modal" onClick={(e) => e.stopPropagation()}>
            <div className="dm-modal-top">
              <h2>{editingId ? 'Update Product' : 'New Product'}</h2>
              <FiX className="dm-close-x" onClick={handleCloseModal} />
            </div>
            
            <form onSubmit={handleSubmit} className="dm-product-form">
              <div className="dm-form-grid">
                <div className="dm-form-left">
                  <div className="dm-form-group">
                    <label>Product Title</label>
                    <input type="text" value={formData.name} onChange={handleNameChange} required />
                  </div>
                  <div className="dm-form-group">
                    <label><FiLink /> URL Slug</label>
                    <input type="text" value={formData.slug} onChange={e => setFormData({...formData, slug: e.target.value})} required />
                  </div>
                  <div className="dm-form-row">
                    <div className="dm-form-group">
                      <label>Price ($)</label>
                      <input type="number" step="0.01" value={formData.price} onChange={e => setFormData({...formData, price: e.target.value})} required />
                    </div>
                    <div className="dm-form-group">
                      <label>Category</label>
                      <input type="text" value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})} />
                    </div>
                  </div>
                  <div className="dm-form-group">
                    <label>Description</label>
                    <textarea rows="4" value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} />
                  </div>
                </div>

                <div className="dm-form-right">
                  {/* --- DIGITAL ASSET UPLOAD SECTION --- */}
                  <div className="dm-upload-section">
                    <h4 className="dm-section-title"><FiUpload /> Digital Asset (Zip/PDF)</h4>
                    <div className="dm-file-dropzone">
                      <input 
                        type="file" 
                        id="asset-upload"
                        onChange={(e) => setSelectedFile(e.target.files[0])}
                        style={{ display: 'none' }}
                      />
                      <label htmlFor="asset-upload" className="dm-file-label">
                        {selectedFile ? (
                          <div className="dm-file-selected">
                            <FiFile className="file-icon" />
                            <span>{selectedFile.name}</span>
                          </div>
                        ) : (
                          <div className="dm-file-placeholder">
                            <FiUpload />
                            <span>{formData.file_url ? 'Change Digital File' : 'Click to Upload Asset'}</span>
                          </div>
                        )}
                      </label>
                      {formData.file_url && !selectedFile && (
                        <span className="dm-current-file">Current: {formData.file_url.split('/').pop()}</span>
                      )}
                    </div>
                  </div>

                  <div className="dm-form-group" style={{marginTop: '15px'}}>
                    <label>Thumbnail URL</label>
                    <input type="text" value={formData.image_url} onChange={e => setFormData({...formData, image_url: e.target.value})} />
                  </div>
                </div>
              </div>

              <div className="dm-seo-section">
                <h4 className="dm-seo-divider"><FiSearch /> On-Page SEO</h4>
                <div className="dm-form-group">
                  <label>SEO Title Tag</label>
                  <input type="text" value={formData.seo_title} onChange={e => setFormData({...formData, seo_title: e.target.value})} />
                </div>
                <div className="dm-form-group">
                  <label>Meta Description</label>
                  <textarea rows="2" value={formData.seo_description} onChange={e => setFormData({...formData, seo_description: e.target.value})} />
                </div>
              </div>

              <button type="submit" className="dm-btn-primary dm-save-btn" disabled={uploading}>
                {uploading ? <FiRefreshCw className="spin" /> : (editingId ? 'Update Listing' : 'Save New Product')}
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default AdminProducts;
      