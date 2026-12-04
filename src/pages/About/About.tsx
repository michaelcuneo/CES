import { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./About.css";

const sections = [
  { name: "The story", short: "Where it began", label: "01" },
  { name: "What is Ozzy Mate?", short: "The idea", label: "02" },
  { name: "What it does for you", short: "The benefits", label: "03" },
  { name: "Our vision", short: "Where we're heading", label: "04" },
  { name: "What's the mission, mate?", short: "What we'll do", label: "05" }
] as const;

const benefits = [
  {
    icon: "◷", title: "Save me time, mate!", subtitle: "Less admin. More time for people.",
    items: [
      { title: "Take the pressure off administration", detail: "Reduce repeated data entry, copying details into calendars and manually managing reminders." },
      { title: "Keep appointments under control", detail: "Support organised calendars, appointment availability, self-booking rules and confirmations." },
      { title: "Make communication easier", detail: "Bring SMS reminders, confirmations and appropriate follow-up automation into one workflow." }
    ]
  },
  {
    icon: "♡", title: "Keep us connected, mate!", subtitle: "Better follow-up. Stronger engagement.",
    items: [
      { title: "See the client journey", detail: "Connect appointments, attendance, missed sessions, welfare activity and feedback in one place." },
      { title: "Make welfare checks part of everyday care", detail: "Support timely, consistent follow-ups when a client misses an appointment or needs re-engagement." },
      { title: "Listen and respond", detail: "Make feedback easier to request and use patterns in client experience to improve how services work." }
    ]
  },
  {
    icon: "✳", title: "Keep things safe and accountable, mate!", subtitle: "Clearer safeguards. Better decisions.",
    items: [
      { title: "Support staff safety", detail: "Help teams document safety concerns, repeated incidents and booking restrictions, with appropriate review and permissions." },
      { title: "Spot concerns earlier", detail: "Make unresolved follow-ups, repeated no-shows and communication issues easier to identify and manage." },
      { title: "Improve accountability", detail: "Support consistent processes and reporting to strengthen service planning, client trust and management of operational and reputational risk." }
    ]
  }
] as const;

const vision = [
  { number: "01", title: "Build it for our sector", detail: "Develop a practical, scalable system shaped by financial counselling services." },
  { number: "02", title: "Try it in the real world", detail: "Pilot and refine the approach across participating Anglicare sites." },
  { number: "03", title: "Show the difference", detail: "Measure whether the system makes engagement easier for clients and staff." }
] as const;

const mission = [
  { number: "01", title: "Bring the journey together", detail: "Connect bookings, attendance, welfare follow-up and feedback in one place." },
  { number: "02", title: "Make communication easier", detail: "Reduce repetitive administration with digital messages and appropriate automation." },
  { number: "03", title: "Follow up with care", detail: "Help staff respond consistently when clients miss an appointment." },
  { number: "04", title: "Listen to clients", detail: "Make it easier to request feedback and learn from client experiences." },
  { number: "05", title: "Turn activity into insight", detail: "Give teams useful reporting to support planning and service improvement." },
  { number: "06", title: "Learn, test and grow", detail: "Improve the pilot through testing before considering wider sector use." }
] as const;

export default function About() {
  const [step, setStep] = useState(0);
  const [expandedBenefit, setExpandedBenefit] = useState<number | null>(0);
  const navigate = useNavigate();

  function goTo(index: number) {
    setStep(Math.max(0, Math.min(sections.length - 1, index)));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <section className="oz-about" aria-label="About the Client Engagement System">
      <header className="oz-hero">
        <div className="oz-hero-copy">
          <span className="oz-kicker"><span className="oz-kicker-dot" /> A FINANCIAL COUNSELLING INNOVATION PILOT</span>
          <p className="oz-hero-greeting">G'day, meet</p>
          <h1>Ozzy <em>Mate.</em></h1>
          <p className="oz-hero-subtitle">A little more connection. A little less admin. More time for people.</p>
          <div className="oz-hero-meta"><span>Client Engagement System</span><span>Working name · Demonstration pilot</span></div>
        </div>
        <div className="oz-hero-art" aria-hidden="true">
          <div className="oz-sun" />
          <div className="oz-art-ring ring-one" />
          <div className="oz-art-ring ring-two" />
          <div className="oz-character">
            <div className="oz-character-ear left" /><div className="oz-character-ear right" />
            <div className="oz-character-head"><span className="oz-eye left" /><span className="oz-eye right" /><span className="oz-nose" /><span className="oz-smile" /></div>
            <div className="oz-character-body"><span className="oz-character-heart">♥</span></div>
          </div>
          <span className="oz-speech">Here to help, mate!</span>
          <span className="oz-floating-star">✦</span>
        </div>
      </header>

      <div className="oz-navigator" aria-label="About sections">
        <div className="oz-progress-copy"><span>EXPLORE THE PROJECT</span><strong>{String(step + 1).padStart(2, "0")} / {String(sections.length).padStart(2, "0")}</strong></div>
        <div className="oz-steps">
          {sections.map((section, index) => (
            <button key={section.label} type="button" className={`oz-step ${step === index ? "active" : ""}`} aria-current={step === index ? "step" : undefined} onClick={() => goTo(index)}>
              <span className="oz-step-count">{section.label}</span>
              <span className="oz-step-label">{section.name}<small>{section.short}</small></span>
            </button>
          ))}
        </div>
        <div className="oz-progress-track"><span style={{ width: `${((step + 1) / sections.length) * 100}%` }} /></div>
      </div>

      <main className="oz-chapter" key={step}>
        {step === 0 && (
          <div className="oz-story">
            <div className="oz-chapter-lead">
              <span className="oz-eyebrow">CHAPTER ONE · HOW IT STARTED</span>
              <h2>It all started <span>over a cuppa. ☕</span></h2>
              <p>Sometimes the best ideas begin with a simple chat.</p>
            </div>
            <div className="oz-story-panel">
              <div className="oz-quote-mark" aria-hidden="true">“</div>
              <p>It all began when <strong>Ron, a financial counsellor,</strong> and <strong>Chris, his coordinator,</strong> were having a cuppa and chatting about just how important welfare checks are in the community.</p>
              <p>Financial counsellors do meaningful work, but time pressures, changing client needs and technical challenges can make it harder to stay connected.</p>
              <p>So the question became: <strong>What if technology made our work easier, not harder? What if we could spend less time on administration and more time supporting people?</strong></p>
              <p>That conversation sparked an idea at Anglicare: a practical, connected system designed around the way financial counsellors actually work.</p>
              <div className="oz-story-signoff">And that's how <strong>Ozzy Mate</strong> began. <span>✳</span></div>
            </div>
            <div className="oz-credit"><span>THE PEOPLE BEHIND THE IDEA</span><strong>Ron Sharma</strong> · Financial Counsellor <span className="oz-credit-separator">/</span> <strong>Chris Heckenberg</strong> · Coordinator</div>
          </div>
        )}

        {step === 1 && (
          <div>
            <div className="oz-chapter-lead">
              <span className="oz-eyebrow">CHAPTER TWO · WHAT WE'RE BUILDING</span>
              <h2>So, what is <span>Ozzy Mate?</span></h2>
              <p>A friendly name for a serious idea: helping financial counselling services keep the client journey connected.</p>
            </div>
            <div className="oz-feature-intro">
              <strong>One connected place. Less time chasing the details.</strong>
              <p>Ozzy Mate is a sector-led Client Engagement System designed to make everyday financial counselling workflows simpler, safer and more connected.</p>
              <p>Think about how much time goes into sending appointment reminders, entering the same information into calendars, following up missed appointments and keeping track of client communication. These tasks matter, but they can take valuable time away from more complex financial counselling work.</p>
              <p><strong>The goal?</strong> Bring those everyday tasks together, reduce the admin burden and give financial counsellors more time to support clients.</p>
            </div>
            <div className="oz-intro-next"><span>Curious what that looks like day to day?</span><button type="button" onClick={() => goTo(2)}>See what Ozzy Mate can do →</button></div>
            <p className="oz-small-note">This is a working demonstration. Live messaging, identity controls and integrations will require further IT development and approval.</p>
          </div>
        )}

        {step === 2 && (
          <div>
            <div className="oz-chapter-lead">
              <span className="oz-eyebrow">CHAPTER THREE · WHY IT MATTERS</span>
              <h2>What does Ozzy Mate <span>do for you?</span></h2>
              <p>Less admin. Better connections. More time for people. Choose a topic to discover the benefits the pilot aims to deliver.</p>
            </div>
            <div className="oz-benefit-list">
              {benefits.map((benefit, index) => (
                <article className={`oz-benefit-group oz-benefit-${index} ${expandedBenefit === index ? "open" : ""}`} key={benefit.title}>
                  <button type="button" className="oz-benefit-trigger" aria-expanded={expandedBenefit === index} aria-controls={`oz-benefit-details-${index}`} onClick={() => setExpandedBenefit(current => current === index ? null : index)}>
                    <span className="oz-benefit-symbol" aria-hidden="true">{benefit.icon}</span>
                    <span className="oz-benefit-heading"><strong>{benefit.title}</strong><small>{benefit.subtitle}</small></span>
                    <span className="oz-benefit-chevron" aria-hidden="true">{expandedBenefit === index ? "−" : "+"}</span>
                  </button>
                  {expandedBenefit === index && (
                    <div className="oz-benefit-details" id={`oz-benefit-details-${index}`}>
                      {benefit.items.map((item, itemIndex) => (
                        <div className="oz-benefit-point" key={item.title}>
                          <span>{String(itemIndex + 1).padStart(2, "0")}</span>
                          <div><h3>{item.title}</h3><p>{item.detail}</p></div>
                        </div>
                      ))}
                    </div>
                  )}
                </article>
              ))}
            </div>
            <div className="oz-promise"><span>THE OZZY MATE PROMISE</span><p>Technology should support the people doing the caring — not give them more work to do.</p></div>
            <p className="oz-small-note">These are the intended benefits of the pilot, not verified outcomes. Live messaging, safety controls and integrations require further development, testing and organisational approval.</p>
          </div>
        )}

        {step === 3 && (
          <div>
            <div className="oz-chapter-lead">
              <span className="oz-eyebrow">CHAPTER FOUR · THE BIG PICTURE</span>
              <h2>Our <span>vision.</span></h2>
              <p>Something useful today, with the potential to support more financial counselling teams tomorrow.</p>
            </div>
            <div className="oz-vision-quote">Better connections.<br /><em>Better experiences.</em><br />More time for what matters.</div>
            <div className="oz-vision-grid">
              {vision.map((item, index) => (
                <article className={`oz-vision-card oz-tone-${index}`} key={item.number}>
                  <span>{item.number}</span><h3>{item.title}</h3><p>{item.detail}</p>
                </article>
              ))}
            </div>
          </div>
        )}

        {step === 4 && (
          <div>
            <div className="oz-chapter-lead">
              <span className="oz-eyebrow">CHAPTER FIVE · HOW WE GET THERE</span>
              <h2>What's the <span>mission, mate?</span></h2>
              <p>Six simple commitments to keep the project practical, people-focused and worth testing.</p>
            </div>
            <div className="oz-mission-grid">
              {mission.map((item, index) => (
                <article className={`oz-mission-card oz-tone-${index % 3}`} key={item.number}>
                  <span>{item.number}</span>
                  <div><h3>{item.title}</h3><p>{item.detail}</p></div>
                </article>
              ))}
            </div>
            <div className="oz-finish-note">
              <div><span>WHERE WE ARE NOW</span><h3>Demo first. Test properly. Improve together.</h3><p>The system is being prepared for workflow testing. Future implementation and any broader rollout remain subject to evaluation, IT assessment and organisational approval.</p></div>
              <button type="button" onClick={() => navigate("/")}>Back to Dashboard <span aria-hidden="true">↗</span></button>
            </div>
          </div>
        )}
      </main>

      <footer className="oz-chapter-footer">
        <button type="button" className="oz-back" disabled={step === 0} onClick={() => goTo(step - 1)}>← Previous</button>
        <span>{sections[step].name}</span>
        <button type="button" className="oz-next" onClick={() => step === sections.length - 1 ? navigate("/") : goTo(step + 1)}>{step === sections.length - 1 ? "Return to Dashboard" : "Next chapter"} <span aria-hidden="true">→</span></button>
      </footer>
      <div className="oz-footer-credit">Ozzy Mate is a provisional project name. Client Engagement System · Developed as a financial counselling software pilot · Project concept by Ron Sharma and Chris Heckenberg.</div>
    </section>
  );
}
