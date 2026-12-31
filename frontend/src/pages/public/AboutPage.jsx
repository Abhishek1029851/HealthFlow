import { FiHeart, FiLock, FiUsers } from "react-icons/fi";
import PageIntro from "../../components/PageIntro.jsx";

const principles = [
  {
    icon: FiHeart,
    title: "Care begins with listening",
    description: "We believe good care starts with understanding the person, not just the appointment.",
  },
  {
    icon: FiUsers,
    title: "People deserve clear choices",
    description: "A thoughtful experience makes it easier to explore options and take the next step.",
  },
  {
    icon: FiLock,
    title: "Trust is part of care",
    description: "Privacy and responsible handling of health information must be designed in from the start.",
  },
];

function AboutPage() {
  return (
    <section className="section-space">
      <div className="container">
        <PageIntro
          eyebrow="About HealthFlow"
          title="A more human way to navigate care."
          description="HealthFlow is being built to make the journey to care feel clearer, more connected, and more centered around you."
        />
        <div className="about-highlight">
          <div className="about-highlight-mark" aria-hidden="true">+</div>
          <div>
            <p className="eyebrow">Our purpose</p>
            <h2>Make the next step feel possible.</h2>
            <p>From discovering a provider to preparing for a conversation, every detail should help people feel informed and supported.</p>
          </div>
        </div>
        <div className="principle-grid">
          {principles.map(({ icon: Icon, title, description }) => (
            <article className="principle-card" key={title}>
              <span className="benefit-icon"><Icon aria-hidden="true" /></span>
              <h3>{title}</h3>
              <p>{description}</p>
            </article>
          ))}
        </div>
        <p className="data-disclaimer about-disclaimer">
          HealthFlow is an application project in development. It is not a healthcare provider and does not provide medical advice.
        </p>
      </div>
    </section>
  );
}

export default AboutPage;
