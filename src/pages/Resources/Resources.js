import React from 'react';
import { Link } from 'react-router-dom';
import './Resources.css';

function Resources() {
  return (
    <div className="res-shell">
      <div className="res-card">
        <div className="res-header">
          <div>
            <p className="res-eyebrow">SEO Resources Hub</p>
            <h1>Site Resources & Search Tools</h1>
            <p className="res-copy">A central location for sitemap, robots rules, backlink guidance, and SEO audit resources for your storefront.</p>
          </div>
        </div>

        <div className="res-grid">
          <div className="res-tile">
            <h2>Website Sitemap</h2>
            <p>Review your sitemap XML to ensure search engines can crawl the core pages of your site.</p>
            <a href="/sitemap.xml" target="_blank" rel="noreferrer" className="res-btn">Open sitemap.xml</a>
          </div>
          <div className="res-tile">
            <h2>Robots Instructions</h2>
            <p>Audit robots.txt to manage crawler access, block staging content, and expose the pages you want indexed.</p>
            <a href="/robots.txt" target="_blank" rel="noreferrer" className="res-btn">Open robots.txt</a>
          </div>
          <div className="res-tile">
            <h2>Backlink Strategy</h2>
            <p>Use these tips to build stronger off-page SEO and place content on high-authority domains.</p>
            <ul className="res-list">
              <li>Publish guest posts with relevant anchor text</li>
              <li>Submit product pages to category directories</li>
              <li>Track partner links and placement status</li>
            </ul>
          </div>
        </div>

        <div className="res-section">
          <h2>Resources page overview</h2>
          <p>Use the built-in SEO control center to manage on-page metadata, register off-page tasks, and keep parasite SEO campaigns organized. This page is your quick access point for the site’s SEO infrastructure.</p>
          <Link to="/admin/seo" className="res-link">Return to SEO Control</Link>
        </div>
      </div>
    </div>
  );
}

export default Resources;
