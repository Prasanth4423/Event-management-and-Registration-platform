// Renders a landing page exactly as a visitor would see it.
// Used both by the builder's live preview pane and by the public
// event page (/event/:slug), so the preview never drifts from reality.
//
// landingPage = { template, primary_color, secondary_color,
//                 font_family, sections: [{id, type, title, content, visible}] }
// Content shape depends on the section type:
//   about / venue / contact -> plain text string
//   schedule -> [{time, title, description}]
//   speakers -> [{name, role, bio}]
//   sponsors -> [{name}]
//   faqs     -> [{question, answer}]
export const SECTION_TYPES = [
  { value: 'about', label: 'About' },
  { value: 'schedule', label: 'Schedule' },
  { value: 'speakers', label: 'Speakers' },
  { value: 'sponsors', label: 'Sponsors' },
  { value: 'venue', label: 'Venue' },
  { value: 'faqs', label: 'FAQs' },
  { value: 'contact', label: 'Contact' },
];

export const FONT_OPTIONS = [
  { value: 'Inter', label: 'Inter (modern sans)' },
  { value: 'Georgia', label: 'Georgia (serif)' },
  { value: 'system', label: 'System default' },
];

// Map the stored font name to a CSS font-family value.
// The backend may store a short name ("Inter") or a full CSS stack
// ("Inter, system-ui, sans-serif") — both are handled.
export function fontFamilyCss(fontFamily) {
  const value = String(fontFamily || '');
  if (/georgia/i.test(value)) return 'Georgia, "Times New Roman", serif';
  if (/inter/i.test(value)) return 'Inter, system-ui, -apple-system, sans-serif';
  if (value.includes(',')) return value; // already a full CSS stack
  return 'system-ui, -apple-system, sans-serif';
}

// Normalise a stored font value to one of the picker's option values
// ("Inter" / "Georgia" / "system") so the <select> shows the right one.
export function normalizeFontOption(fontFamily) {
  const value = String(fontFamily || '');
  if (/georgia/i.test(value)) return 'Georgia';
  if (/inter/i.test(value)) return 'Inter';
  return 'system';
}

function SectionBody({ section }) {
  const content = section.content;

  switch (section.type) {
    case 'schedule':
      return (
        <ul className="lp-schedule">
          {(Array.isArray(content) ? content : []).map((item, i) => (
            <li key={i}>
              <strong>{item.time}</strong>
              <span>
                {item.title}
                {item.description ? ` — ${item.description}` : ''}
              </span>
            </li>
          ))}
        </ul>
      );
    case 'speakers':
      return (
        <div className="lp-speakers">
          {(Array.isArray(content) ? content : []).map((sp, i) => (
            <div key={i} className="lp-speaker">
              <strong>{sp.name}</strong>
              {sp.role && <span className="lp-speaker-role">{sp.role}</span>}
              {sp.bio && <p>{sp.bio}</p>}
            </div>
          ))}
        </div>
      );
    case 'sponsors':
      return (
        <ul className="lp-sponsors">
          {(Array.isArray(content) ? content : []).map((s, i) => (
            <li key={i}>{s.name}</li>
          ))}
        </ul>
      );
    case 'faqs':
      return (
        <div className="lp-faqs">
          {(Array.isArray(content) ? content : []).map((faq, i) => (
            <div key={i} className="lp-faq">
              <strong>Q: {faq.question}</strong>
              <p>{faq.answer}</p>
            </div>
          ))}
        </div>
      );
    default:
      // about / venue / contact: plain text (may be multi-line).
      return <p className="lp-text">{typeof content === 'string' ? content : ''}</p>;
  }
}

export default function LandingPreview({ landingPage }) {
  if (!landingPage) return null;
  const visible = (landingPage.sections || []).filter((s) => s.visible !== false);
  const style = {
    '--lp-primary': landingPage.primary_color || '#2563eb',
    '--lp-secondary': landingPage.secondary_color || '#0f172a',
    fontFamily: fontFamilyCss(landingPage.font_family),
  };

  return (
    <div
      className={`landing-preview template-${landingPage.template || 'modern'}`}
      style={style}
    >
      {visible.map((section) => (
        <section key={section.id} className="lp-section">
          <h3 className="lp-section-title">{section.title}</h3>
          <SectionBody section={section} />
        </section>
      ))}
      {visible.length === 0 && (
        <p className="lp-empty">No visible sections yet — add one in the builder.</p>
      )}
    </div>
  );
}
