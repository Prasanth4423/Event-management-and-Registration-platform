// Landing-page builder: template / colours / font, editable sections
// (add, remove, move up/down, edit content), live preview, save.
//
// Section content shape depends on the type:
//   text types (about/venue/contact) -> string
//   schedule -> [{time, title, description}]
//   speakers -> [{name, role, bio}]
//   sponsors -> [{name}]
//   faqs     -> [{question, answer}]
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { apiErrorMessage } from '../api';
import EventSubNav from '../components/EventSubNav';
import LandingPreview, { FONT_OPTIONS, SECTION_TYPES, normalizeFontOption } from '../components/LandingPreview';
import { Spinner } from '../components/ui';

const EMPTY_CONTENT = {
  schedule: [{ time: '', title: '', description: '' }],
  speakers: [{ name: '', role: '', bio: '' }],
  sponsors: [{ name: '' }],
  faqs: [{ question: '', answer: '' }],
};

function emptyContentFor(type) {
  return EMPTY_CONTENT[type] ? structuredClone(EMPTY_CONTENT[type]) : '';
}

const ROW_FIELDS = {
  schedule: [
    { key: 'time', label: 'Time', placeholder: '10:00 AM' },
    { key: 'title', label: 'Title', placeholder: 'Opening keynote' },
    { key: 'description', label: 'Description', placeholder: 'What happens' },
  ],
  speakers: [
    { key: 'name', label: 'Name', placeholder: 'Speaker name' },
    { key: 'role', label: 'Role', placeholder: 'CTO, Acme' },
    { key: 'bio', label: 'Bio', placeholder: 'Short bio' },
  ],
  sponsors: [{ key: 'name', label: 'Sponsor name', placeholder: 'Company name' }],
  faqs: [
    { key: 'question', label: 'Question', placeholder: 'What should I bring?' },
    { key: 'answer', label: 'Answer', placeholder: 'Just yourself.' },
  ],
};

// Editor for one repeatable-row section (schedule / speakers / sponsors / faqs).
function RowEditor({ section, onChange }) {
  const rows = Array.isArray(section.content) ? section.content : [];
  const fields = ROW_FIELDS[section.type] || [];

  function updateRow(index, key, value) {
    const next = rows.map((row, i) => (i === index ? { ...row, [key]: value } : row));
    onChange(next);
  }

  function addRow() {
    const blank = {};
    fields.forEach((f) => (blank[f.key] = ''));
    onChange([...rows, blank]);
  }

  function removeRow(index) {
    onChange(rows.filter((_, i) => i !== index));
  }

  return (
    <div className="row-editor">
      {rows.map((row, i) => (
        <div key={i} className="row-editor-row">
          {fields.map((f) => (
            <input
              key={f.key}
              value={row[f.key] || ''}
              onChange={(e) => updateRow(i, f.key, e.target.value)}
              placeholder={f.placeholder}
              aria-label={f.label}
            />
          ))}
          <button type="button" className="btn btn-danger btn-sm" onClick={() => removeRow(i)}>
            Remove
          </button>
        </div>
      ))}
      <button type="button" className="btn btn-ghost btn-sm" onClick={addRow}>
        + Add row
      </button>
    </div>
  );
}

export default function EventBuilder() {
  const { id } = useParams();
  const [event, setEvent] = useState(null);
  const [page, setPage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);
  const [newSectionType, setNewSectionType] = useState('about');

  useEffect(() => {
    Promise.all([api.get(`/events/${id}/`), api.get(`/events/${id}/landing-page/`)])
      .then(([eventRes, pageRes]) => {
        setEvent(eventRes.data);
        setPage({
          template: pageRes.data.template || 'modern',
          primary_color: pageRes.data.primary_color || '#2563eb',
          secondary_color: pageRes.data.secondary_color || '#0f172a',
          font_family: normalizeFontOption(pageRes.data.font_family) || 'Inter',
          sections: pageRes.data.sections || [],
        });
      })
      .catch((err) => setError(apiErrorMessage(err, 'Could not load the landing page.')))
      .finally(() => setLoading(false));
  }, [id]);

  function updateSection(index, patch) {
    setPage((prev) => ({
      ...prev,
      sections: prev.sections.map((s, i) => (i === index ? { ...s, ...patch } : s)),
    }));
  }

  function moveSection(index, direction) {
    const target = index + direction;
    if (target < 0 || target >= page.sections.length) return;
    const next = [...page.sections];
    [next[index], next[target]] = [next[target], next[index]];
    setPage((prev) => ({ ...prev, sections: next }));
  }

  function addSection() {
    const type = SECTION_TYPES.find((t) => t.value === newSectionType);
    const section = {
      id: `new-${Date.now()}`,
      type: newSectionType,
      title: type.label,
      content: emptyContentFor(newSectionType),
      visible: true,
    };
    setPage((prev) => ({ ...prev, sections: [...prev.sections, section] }));
  }

  async function handleSave() {
    setSaving(true);
    setNotice('');
    setError('');
    try {
      await api.put(`/events/${id}/landing-page/`, page);
      setNotice('Landing page saved.');
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not save the landing page.'));
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <Spinner label="Loading landing page…" />;
  if (error && !page) return <p className="alert alert-error">{error}</p>;
  if (!page) return null;

  return (
    <div>
      <EventSubNav eventId={id} eventName={event?.name} />
      <div className="page-head">
        <h1>Landing page builder</h1>
        <Link to={`/event/${event?.slug}`} className="btn btn-ghost" target="_blank" rel="noreferrer">
          View public page
        </Link>
      </div>

      {error && <p className="alert alert-error">{error}</p>}
      {notice && <p className="alert alert-success">{notice}</p>}

      <div className="builder-grid">
        <div className="card">
          <h2 className="section-heading">Design</h2>
          <div className="form-row">
            <label className="field">
              <span>Template</span>
              <select value={page.template} onChange={(e) => setPage({ ...page, template: e.target.value })}>
                <option value="modern">Modern</option>
                <option value="classic">Classic</option>
              </select>
            </label>
            <label className="field">
              <span>Font</span>
              <select value={page.font_family} onChange={(e) => setPage({ ...page, font_family: e.target.value })}>
                {FONT_OPTIONS.map((f) => (
                  <option key={f.value} value={f.value}>{f.label}</option>
                ))}
              </select>
            </label>
          </div>
          <div className="form-row">
            <label className="field">
              <span>Primary colour</span>
              <input
                type="color"
                value={page.primary_color}
                onChange={(e) => setPage({ ...page, primary_color: e.target.value })}
              />
            </label>
            <label className="field">
              <span>Secondary colour</span>
              <input
                type="color"
                value={page.secondary_color}
                onChange={(e) => setPage({ ...page, secondary_color: e.target.value })}
              />
            </label>
          </div>

          <h2 className="section-heading">Sections</h2>
          {page.sections.map((section, i) => (
            <div key={section.id} className="section-editor">
              <div className="section-editor-head">
                <strong>{SECTION_TYPES.find((t) => t.value === section.type)?.label || section.type}</strong>
                <div className="section-editor-actions">
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => moveSection(i, -1)} disabled={i === 0}>
                    ↑
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => moveSection(i, 1)}
                    disabled={i === page.sections.length - 1}
                  >
                    ↓
                  </button>
                  <label className="visible-toggle">
                    <input
                      type="checkbox"
                      checked={section.visible !== false}
                      onChange={(e) => updateSection(i, { visible: e.target.checked })}
                    />
                    Visible
                  </label>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => setPage((prev) => ({ ...prev, sections: prev.sections.filter((_, j) => j !== i) }))}
                  >
                    Remove
                  </button>
                </div>
              </div>

              <label className="field">
                <span>Section title</span>
                <input value={section.title} onChange={(e) => updateSection(i, { title: e.target.value })} />
              </label>

              {ROW_FIELDS[section.type] ? (
                <RowEditor section={section} onChange={(content) => updateSection(i, { content })} />
              ) : (
                <label className="field">
                  <span>Content</span>
                  <textarea
                    rows={4}
                    value={typeof section.content === 'string' ? section.content : ''}
                    onChange={(e) => updateSection(i, { content: e.target.value })}
                  />
                </label>
              )}
            </div>
          ))}

          <div className="add-section-row">
            <select value={newSectionType} onChange={(e) => setNewSectionType(e.target.value)}>
              {SECTION_TYPES.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
            <button type="button" className="btn btn-ghost" onClick={addSection}>
              + Add section
            </button>
          </div>

          <button className="btn btn-primary btn-block" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving…' : 'Save landing page'}
          </button>
        </div>

        <div className="card preview-card">
          <h2 className="section-heading">Live preview</h2>
          <LandingPreview landingPage={page} />
        </div>
      </div>
    </div>
  );
}
