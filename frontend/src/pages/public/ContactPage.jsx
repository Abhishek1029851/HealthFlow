import { FiMail, FiMapPin, FiMessageCircle } from "react-icons/fi";
import PageIntro from "../../components/PageIntro.jsx";

function ContactPage() {
  return (
    <section className="section-space">
      <div className="container">
        <PageIntro
          eyebrow="Get in touch"
          title="We’re here to listen."
          description="Have a question about the HealthFlow project? Reach out using the contact details below."
        />
        <div className="contact-grid">
          <div className="contact-options">
            <article className="contact-option">
              <span className="benefit-icon"><FiMail aria-hidden="true" /></span>
              <div><h2>Email</h2><a href="mailto:hello@healthflow.example">hello@healthflow.example</a></div>
            </article>
            <article className="contact-option">
              <span className="benefit-icon benefit-icon-2"><FiMessageCircle aria-hidden="true" /></span>
              <div><h2>Project support</h2><p>Support messaging will be connected in a future phase.</p></div>
            </article>
            <article className="contact-option">
              <span className="benefit-icon benefit-icon-3"><FiMapPin aria-hidden="true" /></span>
              <div><h2>Location</h2><p>HealthFlow is an online-first project.</p></div>
            </article>
          </div>
          <div className="contact-form-card">
            <h2>Send us a note</h2>
            <p className="muted">The contact form is a visual preview and does not send messages yet.</p>
            <form onSubmit={(event) => event.preventDefault()}>
              <div className="form-field">
                <label htmlFor="contact-name">Your name</label>
                <input id="contact-name" type="text" placeholder="Your name" disabled />
              </div>
              <div className="form-field">
                <label htmlFor="contact-email">Email address</label>
                <input id="contact-email" type="email" placeholder="you@example.com" disabled />
              </div>
              <div className="form-field">
                <label htmlFor="contact-message">How can we help?</label>
                <textarea id="contact-message" rows="4" placeholder="Write your message..." disabled />
              </div>
              <button className="btn btn-primary-custom w-100" type="submit" disabled>
                Send message
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}

export default ContactPage;
