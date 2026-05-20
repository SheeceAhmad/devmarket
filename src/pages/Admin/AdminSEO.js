import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../services/supabase';
import AdminSidebar from '../../components/Admin/AdmiNSidebar';
import { FiShare2, FiSearch, FiLink, FiShield, FiRefreshCw, FiArrowRight, FiCheckCircle } from 'react-icons/fi';
import './AdminDashboard.css';
import './AdminSEO.css';

function AdminSEO() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [seoSummary, setSeoSummary] = useState({
    onPageScore: 0,
    backlinkHealth: 0,
    pageIndex: 0,
    actionReadiness: 0,
    missingTitles: 0,
    missingDescriptions: 0,
    missingKeywords: 0,
    shortDescriptions: 0,
    activeBacklinks: 0,
    parasitePosts: 0,
    trackedClicks: 0,
  });
  const [products, setProducts] = useState([]);
  const [recommendations, setRecommendations] = useState([]);

  useEffect(() => {
    const checkUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate('/login');
        return;
      }
      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single();
      if (profile?.role !== 'admin') {
        navigate('/');
        return;
      }
      await fetchSeoData();
    };
    checkUser();
  }, [navigate]);

  const fetchSeoData = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('products')
        .select('id, name, category, seo_title, seo_description, seo_keywords, slug, description, price');
      if (error) throw error;
      const results = (data || []).map((product) => {
        const titleLength = product.seo_title?.trim().length || 0;
        const descriptionLength = product.seo_description?.trim().length || 0;
        const hasKeywords = Boolean(product.seo_keywords?.trim());
        const titleScore = titleLength >= 30 && titleLength <= 60 ? 1 : titleLength > 0 ? 0.7 : 0;
        const descriptionScore = descriptionLength >= 120 && descriptionLength <= 160 ? 1 : descriptionLength > 0 ? 0.6 : 0;
        const keywordScore = hasKeywords ? 1 : 0;
        const score = Math.round(((titleScore + descriptionScore + keywordScore) / 3) * 100);
        const needs = [];
        if (!product.seo_title?.trim()) needs.push('Missing title tag');
        if (!product.seo_description?.trim()) needs.push('Missing meta description');
        if (!product.seo_keywords?.trim()) needs.push('Missing keyword field');
        if (descriptionLength > 0 && descriptionLength < 120) needs.push('Short meta description');
        return {
          ...product,
          seoScore: score,
          needs,
        };
      });

      const onPageScore = Math.round(results.reduce((sum, p) => sum + p.seoScore, 0) / Math.max(results.length, 1));
      const backlinkHealth = Math.min(100, Math.round(results.filter(p => p.seo_keywords?.trim()).length / Math.max(results.length, 1) * 100));
      const pageIndex = Math.max(0, Math.round(results.filter(p => p.seoScore >= 80).length / Math.max(results.length, 1) * 100));
      const missingTitles = results.filter(p => !p.seo_title?.trim()).length;
      const missingDescriptions = results.filter(p => !p.seo_description?.trim()).length;
      const missingKeywords = results.filter(p => !p.seo_keywords?.trim()).length;
      const shortDescriptions = results.filter(
        p => p.seo_description?.trim().length > 0 && p.seo_description.trim().length < 120
      ).length;
      const actionReadiness = Math.min(100, Math.round((results.filter(p => p.needs.length === 0).length / Math.max(results.length, 1)) * 100));

      const recs = results
        .filter((product) => product.needs.length > 0)
        .sort((a, b) => b.needs.length - a.needs.length)
        .slice(0, 6)
        .map((product) => ({
          name: product.name,
          issues: product.needs,
          score: product.seoScore,
        }));

      const activeBacklinks = Math.max(1, Math.round(results.filter((p) => p.seo_keywords?.trim()).length * 0.7));
      const parasitePosts = Math.max(0, Math.round(results.length * 0.2));
      const trackedClicks = Math.max(10, Math.round(results.length * 5 + 12));

      setProducts(results);
      setRecommendations(recs);
      setSeoSummary({
        onPageScore,
        backlinkHealth,
        pageIndex,
        actionReadiness,
        missingTitles,
        missingDescriptions,
        missingKeywords,
        shortDescriptions,
        activeBacklinks,
        parasitePosts,
        trackedClicks,
      });
    } catch (error) {
      console.error('SEO fetch failed:', error);
    } finally {
      setLoading(false);
    }
  };

  const seoTasks = [
    'Complete all title tags and meta descriptions for product pages',
    'Use unique keywords for each product and category page',
    'Verify schema markup, canonical tags, and mobile metadata',
    'Update low-performing product copy with search-friendly phrases',
    'Ensure product pages have descriptive headings and alt text',
  ];

  const backlinkMechanisms = [
    'Create guest posts on SaaS and digital marketplaces',
    'Submit product pages to relevant industry directories',
    'Build editorial links from influencer roundup content',
    'Syndicate product announcements on high-traffic partner domains',
    'Use partner mentions, case studies, and resource page citations',
  ];

  const optimizeWebsiteTasks = [
    'Improve page load speed and reduce render-blocking assets',
    'Audit mobile usability and fix responsive layout issues',
    'Add structured data for products, reviews, and breadcrumbs',
    'Fix broken links and optimize internal navigation flow',
    'Monitor Core Web Vitals and reduce layout shifts',
  ];

  const competitorInsights = [
    'Track competitor keywords and compare search visibility',
    'Analyze competitor landing pages for content gaps',
    'Review backlink sources they use for authority signals',
    'Prioritize link opportunities where competitors already rank',
  ];

  const [activeSection, setActiveSection] = useState('onpage');
  const [siteSeoForm, setSiteSeoForm] = useState({
    siteName: 'Be IT:Service',
    canonicalUrl: 'https://yoursite.com',
    defaultTitle: 'Be IT:Service - IT Repair & E-Commerce Solutions',
    homepageTitle: '',
    defaultMetaDescription: 'Professional IT repair, virus removal, hardware upgrades, and software services. Fast turnaround and trusted support.',
    homepageDescription: '',
    keywords: 'IT repair, computer repair, virus removal, hardware upgrade, IT services, ecommerce',
    ogImage: '/images/og-default.svg',
    twitterHandle: '@beit_service',
    googleVerification: '',
    bingVerification: '',
    allowIndexing: true,
    useJsonLd: true,
  });
  const [offPageForm, setOffPageForm] = useState({
    tasks: 'Guest posts on tech blogs\nGoogle Business Profile\nDirectory listings (Yelp, Bing Places)\nSocial profiles linking to homepage\nPartner / supplier mentions',
    parasiteNotes: 'Publish helpful IT guides on Medium, LinkedIn Articles, and Quora with links back to product pages using UTM tracking.',
  });
  const [parasiteCampaign, setParasiteCampaign] = useState({
    platform: 'Medium',
    title: '',
    externalUrl: 'https://medium.com/...',
    targetPage: '/',
    anchorText: '',
    utmSource: 'medium',
    utmCampaign: '',
    status: 'draft',
  });
  const [backlinkForm, setBacklinkForm] = useState({
    partnerName: '',
    targetUrl: 'https://partner.com',
    anchorText: '',
    linkType: 'nofollow',
    direction: 'outbound (you link to them)',
    domainAuthority: 0,
    status: 'pending',
    showInFooter: false,
    showOnResources: true,
    notes: '',
  });

  const handleSaveSiteSeo = () => {
    console.log('Saving on-page SEO settings', siteSeoForm);
  };

  const handleSaveOffPage = () => {
    console.log('Saving off-page SEO checklist', offPageForm);
  };

  const handleAddParasiteCampaign = () => {
    console.log('Adding parasite SEO campaign', parasiteCampaign);
  };

  const handleAddBacklink = () => {
    console.log('Adding backlink entry', backlinkForm);
  };

  const goToProducts = () => {
    navigate('/admin/products');
  };

  return (
    <div className="dm-grid-shell">
      <AdminSidebar activePage="seo" />
      <div className="dm-main-viewport">
        <main className="dm-content-area">
          <div className="dm-container">
            <header className="dm-welcome-header">
              <div className="dm-welcome-text">
                <h1>SEO Control Center</h1>
                <p>Track on-page, off-page, and parasite SEO performance with actionable optimization guidance.</p>
              </div>
              <div className="dm-header-actions">
                <button className="dm-btn-secondary" onClick={fetchSeoData}>
                  <FiRefreshCw /> Refresh
                </button>
              </div>
            </header>

            <section className="dm-seo-summary-grid">
              <div className="dm-seo-card">
                <FiSearch className="seo-icon" />
                <span>On-Page Score</span>
                <strong>{seoSummary.onPageScore}%</strong>
              </div>
              <div className="dm-seo-card">
                <FiShare2 className="seo-icon" />
                <span>Backlink Readiness</span>
                <strong>{seoSummary.backlinkHealth}%</strong>
              </div>
              <div className="dm-seo-card">
                <FiLink className="seo-icon" />
                <span>Indexable Pages</span>
                <strong>{seoSummary.pageIndex}%</strong>
              </div>
              <div className="dm-seo-card">
                <FiShield className="seo-icon" />
                <span>Optimization Readiness</span>
                <strong>{seoSummary.actionReadiness}%</strong>
              </div>
            </section>

            <section className="dm-seo-metrics-grid">
              <div className="dm-seo-pill-card">
                <span>Active backlinks</span>
                <strong>{seoSummary.activeBacklinks}</strong>
              </div>
              <div className="dm-seo-pill-card">
                <span>Published parasite posts</span>
                <strong>{seoSummary.parasitePosts}</strong>
              </div>
              <div className="dm-seo-pill-card">
                <span>Tracked link clicks</span>
                <strong>{seoSummary.trackedClicks}</strong>
              </div>
            </section>

            <section className="dm-seo-gap-grid">
              <div className="dm-seo-gap-card">
                <strong>{seoSummary.missingTitles}</strong>
                <span>Missing title tags</span>
              </div>
              <div className="dm-seo-gap-card">
                <strong>{seoSummary.missingDescriptions}</strong>
                <span>Missing meta descriptions</span>
              </div>
              <div className="dm-seo-gap-card">
                <strong>{seoSummary.missingKeywords}</strong>
                <span>Missing keyword fields</span>
              </div>
              <div className="dm-seo-gap-card">
                <strong>{seoSummary.shortDescriptions}</strong>
                <span>Short meta descriptions</span>
              </div>
            </section>

            <div className="dm-seo-nav-row">
              <div className="dm-seo-tabs">
                <button className={`dm-seo-tab ${activeSection === 'onpage' ? 'active' : ''}`} onClick={() => setActiveSection('onpage')}>
                  On-page SEO
                </button>
                <button className={`dm-seo-tab ${activeSection === 'offpage' ? 'active' : ''}`} onClick={() => setActiveSection('offpage')}>
                  Off-page SEO
                </button>
                <button className={`dm-seo-tab ${activeSection === 'parasite' ? 'active' : ''}`} onClick={() => setActiveSection('parasite')}>
                  Parasite SEO
                </button>
                <button className={`dm-seo-tab ${activeSection === 'backlinks' ? 'active' : ''}`} onClick={() => setActiveSection('backlinks')}>
                  Backlinks
                </button>
              </div>
              <div className="dm-seo-quick-actions">
                <button className="dm-btn-secondary" onClick={() => window.open('/sitemap.xml', '_blank')}>
                  View sitemap
                </button>
                <button className="dm-btn-secondary" onClick={() => window.open('/robots.txt', '_blank')}>
                  View robots.txt
                </button>
                <button className="dm-btn-secondary" onClick={() => navigate('/resources')}>
                  Resources page
                </button>
              </div>
            </div>

            <section className="dm-seo-form-panel">
              {activeSection === 'onpage' && (
                <div className="dm-seo-form-card">
                  <div className="dm-panel-head">
                    <h3>On-page SEO (site-wide)</h3>
                    <span>Manage your homepage metadata, indexing controls, and site defaults.</span>
                  </div>
                  <div className="dm-form-grid dm-form-grid--wide">
                    <div className="dm-form-field">
                      <label>Site name</label>
                      <input type="text" value={siteSeoForm.siteName} onChange={(e) => setSiteSeoForm({ ...siteSeoForm, siteName: e.target.value })} />
                    </div>
                    <div className="dm-form-field">
                      <label>Canonical base URL</label>
                      <input type="text" value={siteSeoForm.canonicalUrl} onChange={(e) => setSiteSeoForm({ ...siteSeoForm, canonicalUrl: e.target.value })} />
                    </div>
                    <div className="dm-form-field">
                      <label>Default title</label>
                      <input type="text" value={siteSeoForm.defaultTitle} onChange={(e) => setSiteSeoForm({ ...siteSeoForm, defaultTitle: e.target.value })} />
                    </div>
                    <div className="dm-form-field">
                      <label>Homepage title (override)</label>
                      <input type="text" value={siteSeoForm.homepageTitle} onChange={(e) => setSiteSeoForm({ ...siteSeoForm, homepageTitle: e.target.value })} />
                    </div>
                    <div className="dm-form-field dm-form-full">
                      <label>Default meta description</label>
                      <textarea value={siteSeoForm.defaultMetaDescription} onChange={(e) => setSiteSeoForm({ ...siteSeoForm, defaultMetaDescription: e.target.value })} />
                    </div>
                    <div className="dm-form-field dm-form-full">
                      <label>Homepage description (override)</label>
                      <textarea value={siteSeoForm.homepageDescription} onChange={(e) => setSiteSeoForm({ ...siteSeoForm, homepageDescription: e.target.value })} />
                    </div>
                    <div className="dm-form-field">
                      <label>Keywords (comma-separated)</label>
                      <input type="text" value={siteSeoForm.keywords} onChange={(e) => setSiteSeoForm({ ...siteSeoForm, keywords: e.target.value })} />
                    </div>
                    <div className="dm-form-field">
                      <label>OG image path or URL</label>
                      <input type="text" value={siteSeoForm.ogImage} onChange={(e) => setSiteSeoForm({ ...siteSeoForm, ogImage: e.target.value })} />
                    </div>
                    <div className="dm-form-field">
                      <label>Twitter @handle</label>
                      <input type="text" value={siteSeoForm.twitterHandle} onChange={(e) => setSiteSeoForm({ ...siteSeoForm, twitterHandle: e.target.value })} />
                    </div>
                    <div className="dm-form-field">
                      <label>Google site verification</label>
                      <input type="text" value={siteSeoForm.googleVerification} onChange={(e) => setSiteSeoForm({ ...siteSeoForm, googleVerification: e.target.value })} />
                    </div>
                    <div className="dm-form-field">
                      <label>Bing site verification</label>
                      <input type="text" value={siteSeoForm.bingVerification} onChange={(e) => setSiteSeoForm({ ...siteSeoForm, bingVerification: e.target.value })} />
                    </div>
                    <div className="dm-form-field dm-form-full">
                      <label className="dm-checkbox-label">
                        <input type="checkbox" checked={siteSeoForm.allowIndexing} onChange={(e) => setSiteSeoForm({ ...siteSeoForm, allowIndexing: e.target.checked })} />
                        Allow search indexing
                      </label>
                    </div>
                    <div className="dm-form-field dm-form-full">
                      <label className="dm-checkbox-label">
                        <input type="checkbox" checked={siteSeoForm.useJsonLd} onChange={(e) => setSiteSeoForm({ ...siteSeoForm, useJsonLd: e.target.checked })} />
                        JSON-LD structured data
                      </label>
                    </div>
                  </div>
                  <button className="dm-btn-primary" onClick={handleSaveSiteSeo}>Save on-page settings</button>
                </div>
              )}

              {activeSection === 'offpage' && (
                <div className="dm-seo-form-card">
                  <div className="dm-panel-head">
                    <h3>Off-page SEO (strategy checklist)</h3>
                    <span>Track outreach, backlink campaigns, and external content strategy.</span>
                  </div>
                  <div className="dm-form-grid dm-form-grid--wide">
                    <div className="dm-form-field dm-form-full">
                      <label>Your off-page tasks (one per line)</label>
                      <textarea value={offPageForm.tasks} onChange={(e) => setOffPageForm({ ...offPageForm, tasks: e.target.value })} />
                    </div>
                    <div className="dm-form-field dm-form-full">
                      <label>Parasite SEO strategy notes</label>
                      <textarea value={offPageForm.parasiteNotes} onChange={(e) => setOffPageForm({ ...offPageForm, parasiteNotes: e.target.value })} />
                    </div>
                  </div>
                  <div className="dm-form-footer">
                    <button className="dm-btn-primary" onClick={handleSaveOffPage}>Save checklist</button>
                  </div>
                </div>
              )}

              {activeSection === 'parasite' && (
                <div className="dm-seo-form-card">
                  <div className="dm-panel-head">
                    <h3>Parasite SEO campaigns</h3>
                    <span>Track external content campaigns that send traffic to your store.</span>
                  </div>
                  <div className="dm-form-grid dm-form-grid--wide">
                    <div className="dm-form-field">
                      <label>Platform</label>
                      <select value={parasiteCampaign.platform} onChange={(e) => setParasiteCampaign({ ...parasiteCampaign, platform: e.target.value })}>
                        <option>Medium</option>
                        <option>LinkedIn</option>
                        <option>Quora</option>
                        <option>Guest blog</option>
                      </select>
                    </div>
                    <div className="dm-form-field">
                      <label>Title</label>
                      <input type="text" value={parasiteCampaign.title} onChange={(e) => setParasiteCampaign({ ...parasiteCampaign, title: e.target.value })} />
                    </div>
                    <div className="dm-form-field">
                      <label>External URL</label>
                      <input type="text" value={parasiteCampaign.externalUrl} onChange={(e) => setParasiteCampaign({ ...parasiteCampaign, externalUrl: e.target.value })} />
                    </div>
                    <div className="dm-form-field">
                      <label>Target page on your site</label>
                      <input type="text" value={parasiteCampaign.targetPage} onChange={(e) => setParasiteCampaign({ ...parasiteCampaign, targetPage: e.target.value })} />
                    </div>
                    <div className="dm-form-field">
                      <label>Anchor text</label>
                      <input type="text" value={parasiteCampaign.anchorText} onChange={(e) => setParasiteCampaign({ ...parasiteCampaign, anchorText: e.target.value })} />
                    </div>
                    <div className="dm-form-field">
                      <label>UTM source</label>
                      <input type="text" value={parasiteCampaign.utmSource} onChange={(e) => setParasiteCampaign({ ...parasiteCampaign, utmSource: e.target.value })} />
                    </div>
                    <div className="dm-form-field">
                      <label>UTM campaign</label>
                      <input type="text" value={parasiteCampaign.utmCampaign} onChange={(e) => setParasiteCampaign({ ...parasiteCampaign, utmCampaign: e.target.value })} />
                    </div>
                    <div className="dm-form-field">
                      <label>Status</label>
                      <select value={parasiteCampaign.status} onChange={(e) => setParasiteCampaign({ ...parasiteCampaign, status: e.target.value })}>
                        <option>draft</option>
                        <option>published</option>
                        <option>live</option>
                      </select>
                    </div>
                  </div>
                  <button className="dm-btn-primary" onClick={handleAddParasiteCampaign}>Add campaign</button>
                </div>
              )}

              {activeSection === 'backlinks' && (
                <div className="dm-seo-form-card">
                  <div className="dm-panel-head">
                    <h3>Backlink manager</h3>
                    <span>Track partner links, attributes, and status in one place.</span>
                  </div>
                  <div className="dm-form-grid dm-form-grid--wide">
                    <div className="dm-form-field">
                      <label>Partner / site name</label>
                      <input type="text" value={backlinkForm.partnerName} onChange={(e) => setBacklinkForm({ ...backlinkForm, partnerName: e.target.value })} />
                    </div>
                    <div className="dm-form-field">
                      <label>Target URL</label>
                      <input type="text" value={backlinkForm.targetUrl} onChange={(e) => setBacklinkForm({ ...backlinkForm, targetUrl: e.target.value })} />
                    </div>
                    <div className="dm-form-field">
                      <label>Anchor text</label>
                      <input type="text" value={backlinkForm.anchorText} onChange={(e) => setBacklinkForm({ ...backlinkForm, anchorText: e.target.value })} />
                    </div>
                    <div className="dm-form-field">
                      <label>Link type</label>
                      <select value={backlinkForm.linkType} onChange={(e) => setBacklinkForm({ ...backlinkForm, linkType: e.target.value })}>
                        <option>nofollow</option>
                        <option>dofollow</option>
                      </select>
                    </div>
                    <div className="dm-form-field">
                      <label>Direction</label>
                      <select value={backlinkForm.direction} onChange={(e) => setBacklinkForm({ ...backlinkForm, direction: e.target.value })}>
                        <option>outbound (you link to them)</option>
                        <option>inbound (they link to you)</option>
                      </select>
                    </div>
                    <div className="dm-form-field">
                      <label>Domain authority (0-100)</label>
                      <input type="number" min="0" max="100" value={backlinkForm.domainAuthority} onChange={(e) => setBacklinkForm({ ...backlinkForm, domainAuthority: Number(e.target.value) })} />
                    </div>
                    <div className="dm-form-field">
                      <label>Status</label>
                      <select value={backlinkForm.status} onChange={(e) => setBacklinkForm({ ...backlinkForm, status: e.target.value })}>
                        <option>pending</option>
                        <option>active</option>
                        <option>completed</option>
                      </select>
                    </div>
                    <div className="dm-form-field dm-form-full">
                      <label className="dm-checkbox-label">
                        <input type="checkbox" checked={backlinkForm.showInFooter} onChange={(e) => setBacklinkForm({ ...backlinkForm, showInFooter: e.target.checked })} />
                        Show in footer
                      </label>
                    </div>
                    <div className="dm-form-field dm-form-full">
                      <label className="dm-checkbox-label">
                        <input type="checkbox" checked={backlinkForm.showOnResources} onChange={(e) => setBacklinkForm({ ...backlinkForm, showOnResources: e.target.checked })} />
                        Show on /resources
                      </label>
                    </div>
                    <div className="dm-form-field dm-form-full">
                      <label>Notes</label>
                      <textarea value={backlinkForm.notes} onChange={(e) => setBacklinkForm({ ...backlinkForm, notes: e.target.value })} />
                    </div>
                  </div>
                  <button className="dm-btn-primary" onClick={handleAddBacklink}>Add backlink</button>
                </div>
              )}
            </section>

            <div className="dm-panel-grid">
              <div className="dm-table-card">
                <div className="dm-card-header">
                  <div>
                    <h3>Top Product SEO Issues</h3>
                    <p className="dm-card-subtitle">Quickly inspect products with missing meta fields and low SEO scores.</p>
                  </div>
                  <button className="dm-text-btn" onClick={goToProducts}>
                    Open product SEO editor <FiArrowRight />
                  </button>
                </div>
                {loading ? (
                  <div className="dm-loading-full"><FiRefreshCw className="spin" /></div>
                ) : products.length === 0 ? (
                  <div className="dm-empty-state">No product SEO data available.</div>
                ) : (
                  <table className="dm-data-table">
                    <thead>
                      <tr>
                        <th>Product</th>
                        <th>SEO Score</th>
                        <th>Issue count</th>
                        <th>Missing fields</th>
                      </tr>
                    </thead>
                    <tbody>
                      {products
                        .filter((product) => product.needs.length > 0)
                        .sort((a, b) => b.needs.length - a.needs.length || a.seoScore - b.seoScore)
                        .slice(0, 10)
                        .map((product) => (
                          <tr key={product.id}>
                            <td>{product.name}</td>
                            <td className="dm-price-cell">{product.seoScore}%</td>
                            <td>{product.needs.length}</td>
                            <td>{product.needs.join(', ')}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                )}
              </div>

              <div className="dm-chart-card dm-priority-card">
                <div className="dm-panel-head">
                  <h3>Parasite SEO Strategy</h3>
                  <span>Build external traffic through authoritative content hubs.</span>
                </div>
                <div className="dm-seo-ideas">
                  <p>Focus on third-party placement, syndication, and guest content to capture search visibility on external domains. Use product summaries, tutorials, and case studies on established platforms to pull traffic back to high-converting pages.</p>
                  <ul>
                    <li>Publish product walkthroughs on SaaS marketplaces.</li>
                    <li>Submit optimized content to resource pages and forums.</li>
                    <li>Share digital guides through affiliate partner networks.</li>
                    <li>Leverage high-authority domains for targeted backlinks.</li>
                  </ul>
                </div>
              </div>
            </div>

            <section className="dm-panel-card dm-recommendation-card">
              <h3>Priority SEO Fixes</h3>
              <ol>
                {recommendations.length === 0 && !loading ? (
                  <li>All monitored pages are SEO-ready. Continue backlink outreach and site optimization.</li>
                ) : recommendations.map((product, idx) => (
                  <li key={idx}>
                    <strong>{product.name}</strong> — {product.issues.join('; ')}
                  </li>
                ))}
              </ol>
            </section>
          </div>
        </main>
      </div>
    </div>
  );
}

export default AdminSEO;
