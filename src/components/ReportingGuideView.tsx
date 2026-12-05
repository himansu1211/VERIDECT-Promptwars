import { ArrowRight, Check, PhoneCall, ShieldCheck } from 'lucide-react';
import {
  EVIDENCE_CHECKLIST,
  REPORT_SAFETY_TIP,
  REPORTING_SECTIONS,
} from '../engines/reportingGuide';

// Dedicated "Where & How to Complain" view for India.
export function ReportingGuideView() {
  return (
    <section className="workspace guide-workspace">
      <div className="panel">
        <div className="panel-heading">
          <div>
            <div className="eyebrow">WHERE & HOW TO COMPLAIN · INDIA</div>
            <h2>Report it to the right place, fast.</h2>
          </div>
          <span className="private-label"><ShieldCheck size={13} /> Official channels only</span>
        </div>
        <p className="panel-intro">
          Reporting quickly matters more than reporting perfectly. Two numbers cover most cases:
          <b> 1930</b> for money already lost, and <b>Chakshu on Sanchar Saathi</b> for suspected fraud
          calls, SMS, and WhatsApp messages.
        </p>

        <div className="guide-grid">
          {REPORTING_SECTIONS.map((section) => (
            <div className={`guide-card guide-${section.urgency}`} key={section.id}>
              <div className="guide-card-head">
                <span className="guide-index">{section.urgency === 'critical' ? <PhoneCall size={16} /> : <ShieldCheck size={16} />}</span>
                <div>
                  <h3>{section.title}</h3>
                  <small>{section.tagline}</small>
                </div>
              </div>
              <ol className="guide-steps">
                {section.steps.map((step) => (
                  <li key={step.title}>
                    <b>{step.title}</b>
                    <span>{step.detail}</span>
                  </li>
                ))}
              </ol>
              {section.link && (
                <a className="secondary-button guide-link" href={section.link.href} target="_blank" rel="noreferrer">
                  {section.link.label} <ArrowRight size={14} />
                </a>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="panel evidence-panel">
        <div className="eyebrow">KEEP READY · EVIDENCE CHECKLIST</div>
        <h2>Save these before you report.</h2>
        <div className="evidence-grid">
          {EVIDENCE_CHECKLIST.map((item) => (
            <div className="evidence-item" key={item}><Check size={14} />{item}</div>
          ))}
        </div>
        <div className="important-note">
          <ShieldCheck size={15} />
          <span>{REPORT_SAFETY_TIP}</span>
        </div>
      </div>
    </section>
  );
}
