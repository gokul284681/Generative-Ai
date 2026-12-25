import { useMemo, useState } from 'react';
import { FileText, FolderKanban, Search, X } from 'lucide-react';
import type { DocumentItem, NavId, Submission } from '../types/portal';

interface GlobalSearchModalProps {
  submissions: Submission[];
  documents: DocumentItem[];
  onClose: () => void;
  onSelectSubmission: (subId: string) => void;
  onSelectDocument: (docId: string) => void;
  onNavigate: (nav: NavId) => void;
}

export function GlobalSearchModal({
  submissions,
  documents,
  onClose,
  onSelectSubmission,
  onSelectDocument,
  onNavigate,
}: GlobalSearchModalProps) {
  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matchedSubs = submissions.filter(
      (s) =>
        !q ||
        s.id.toLowerCase().includes(q) ||
        s.insuredName.toLowerCase().includes(q) ||
        s.brokerOrg.toLowerCase().includes(q) ||
        s.businessLine.toLowerCase().includes(q)
    );
    const matchedDocs = documents.filter(
      (d) =>
        !q ||
        d.filename.toLowerCase().includes(q) ||
        d.docType.toLowerCase().includes(q) ||
        d.ocrTextLines.some((l) => l.text.toLowerCase().includes(q))
    );
    return { matchedSubs: matchedSubs.slice(0, 4), matchedDocs: matchedDocs.slice(0, 4) };
  }, [query, submissions, documents]);

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Global Search">
      <div className="modal-card" style={{ maxWidth: 620 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '12px 16px',
            borderBottom: '1px solid var(--color-border)',
          }}
        >
          <Search size={18} color="var(--color-secondary-text)" />
          <input
            autoFocus
            className="input"
            style={{ border: 'none', boxShadow: 'none', padding: 0 }}
            placeholder="Search submissions, insureds, OCR text, documents, or screens..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Escape' && onClose()}
          />
          <button className="icon-btn" style={{ width: 28, height: 28 }} onClick={onClose} aria-label="Close search">
            <X size={14} />
          </button>
        </div>

        <div style={{ padding: 16, maxHeight: 420, overflowY: 'auto', display: 'grid', gap: 14 }}>
          <div>
            <div className="nav-section-label" style={{ paddingLeft: 0 }}>
              Submissions ({results.matchedSubs.length})
            </div>
            <div style={{ display: 'grid', gap: 6 }}>
              {results.matchedSubs.map((sub) => (
                <button
                  key={sub.id}
                  className="btn btn-secondary"
                  style={{ justifyContent: 'space-between', width: '100%' }}
                  onClick={() => {
                    onSelectSubmission(sub.id);
                    onNavigate('doc-processing');
                    onClose();
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <FolderKanban size={15} color="var(--color-primary)" />
                    <span className="font-mono">{sub.id}</span>
                    <span>— {sub.insuredName}</span>
                  </span>
                  <span style={{ fontSize: 12, color: 'var(--color-secondary-text)' }}>{sub.status}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="nav-section-label" style={{ paddingLeft: 0 }}>
              Documents & OCR Full-Text ({results.matchedDocs.length})
            </div>
            <div style={{ display: 'grid', gap: 6 }}>
              {results.matchedDocs.map((doc) => (
                <button
                  key={doc.id}
                  className="btn btn-secondary"
                  style={{ justifyContent: 'space-between', width: '100%' }}
                  onClick={() => {
                    onSelectDocument(doc.id);
                    onNavigate('doc-processing');
                    onClose();
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <FileText size={15} color="var(--color-info)" />
                    <span>{doc.filename}</span>
                  </span>
                  <span style={{ fontSize: 12, color: 'var(--color-secondary-text)' }}>{doc.docType}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
