import React from "react";
import { Link } from "react-router-dom";

function Home() {
  return (
    <div className="home-page">
      <section className="home-top">
        <div className="bg-shape shape-halo" aria-hidden="true" />
        <div className="bg-shape shape-amber" aria-hidden="true" />
        <div className="bg-shape shape-dots" aria-hidden="true" />

        <div className="nav-bar">
          <div className="brand">Skill Exchange</div>
          <div className="nav-links">
            <Link to="/login" className="nav-login">Login</Link>
            <Link to="/register" className="nav-cta">Sign up</Link>
          </div>
        </div>

        <div className="hero">
          <div className="hero-text">
            <h1>
              Trade skills. <span className="accent">Not money.</span>
            </h1>
            <p>
              Teach what you know, learn what you don't. Connect with people
              nearby who want to swap skills — no fees, just fair exchange.
            </p>
            <div className="hero-ctas">
              <Link to="/register" className="btn-fill">Get started</Link>
            </div>
          </div>

          <div className="hero-visual">
            <div className="exchange-graphic">
              <div className="circle-teach">
                Teach
                <span>Share your skill</span>
              </div>
              <div className="circle-learn">
                Learn
                <span>Pick up a new one</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="how-section">
        <h2>How it works</h2>
        <div className="how-steps">
          <div className="how-step">
            <div className="step-num">01</div>
            <h3>List your skills</h3>
            <p>Add what you can teach and what you want to learn.</p>
          </div>
          <div className="how-step">
            <div className="step-num">02</div>
            <h3>Get matched</h3>
            <p>We find people nearby whose skills complement yours.</p>
          </div>
          <div className="how-step">
            <div className="step-num">03</div>
            <h3>Meet & exchange</h3>
            <p>Chat, schedule a session, and swap skills for free.</p>
          </div>
        </div>
      </div>

      <div className="home-footer">
        © 2026 Skill Exchange · Built by Yasasri Mudunuri
      </div>
    </div>
  );
}

export default Home;