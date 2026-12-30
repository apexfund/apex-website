import { useParams, Navigate, Link } from 'react-router-dom';
import { useEffect } from 'react';
import { useQuery } from 'convex/react';
import { api } from '../../convex/_generated/api';
import logo from '../assets/logo.png';
import ArticleContent from '../components/ArticleContent';
import ConvexErrorBoundary from '../components/ConvexErrorBoundary';

function ArticleLayout({ content }: { content: string }) {
  return (
    <div className="article-page" style={{ position: 'relative', minHeight: '100vh', paddingTop: 72 }}>
      <div style={{ position: 'relative', zIndex: 1 }}>
        <header style={{ backgroundColor: '#ffffff', borderBottom: '1px solid #e5e5e5' }}>
          <div style={{ maxWidth: '1280px', margin: '0 auto', padding: '0 32px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: '128px', paddingTop: '24px', paddingBottom: '16px' }}>
              <img src={logo} alt="Apex Fund Logo" style={{ maxWidth: '220px', width: 'auto', marginLeft: '20px', marginTop: '12px' }} />
              <Link
                to="/our-work"
                style={{
                  marginRight: '20px',
                  marginTop: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  color: '#121212',
                  fontSize: '15px',
                  fontWeight: 500,
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  padding: '6px 0',
                  borderBottom: '2px solid transparent',
                  transition: 'color 0.2s, border-color 0.2s',
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.color = '#96BFCF';
                  e.currentTarget.style.borderBottomColor = '#96BFCF';
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.color = '#121212';
                  e.currentTarget.style.borderBottomColor = 'transparent';
                }}
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M10 3L5 8L10 13" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                Back to Our Work
              </Link>
            </div>
          </div>
        </header>

        <main className="article-page__main"><ArticleContent content={content} /></main>
      </div>
    </div>
  );
}

function ArticleStatus({ message, loading = false }: { message: string, loading?: boolean }) {
  return (
    <main className="article-status">
      <p role="status">{message}</p>
      {!loading && <Link to="/our-work">Back to Our Work</Link>}
    </main>
  );
}

function ConvexArticlePage({ slug }: { slug: string }) {
  const article = useQuery(api.articles.getBySlug, { slug });

  if (article === undefined) {
    return <ArticleStatus message="Loading article…" loading />;
  }
  if (!article) {
    return <ArticleStatus message="Article not found." />;
  }

  return <ArticleLayout content={article.content} />;
}

export default function MarkdownPage() {
  const { slug } = useParams<{ slug: string }>();

  useEffect(() => {
    const prev = document.body.style.backgroundColor;
    document.body.style.backgroundColor = '#ffffff';
    return () => { document.body.style.backgroundColor = prev; };
  }, []);

  if (!slug) return <Navigate to="/our-work" replace />;
  const unavailable = <ArticleStatus message="This article is currently unavailable." />;
  if (!import.meta.env.VITE_CONVEX_URL) return unavailable;

  return <ConvexErrorBoundary key={slug} fallback={unavailable}><ConvexArticlePage slug={slug} /></ConvexErrorBoundary>;
}
