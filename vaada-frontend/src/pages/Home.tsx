
import { useState } from "react";
import "./Home.css";

type Language = "en" | "kn" | "hi";

interface OnboardingData {
  language: Language;
  displayName: string;
}

interface HomeProps {
  onComplete: (data: OnboardingData) => void;
}

const languages = [
  { code: "en" as const, label: "English" },
  { code: "kn" as const, label: "Kannada (ಕನ್ನಡ)" },
  { code: "hi" as const, label: "Hindi (हिन्दी)" },
];

function Home({ onComplete }: HomeProps) {
  const [step, setStep] = useState(1);
  const [language, setLanguage] = useState<Language>("en");
  const [displayName, setDisplayName] = useState("");

  const handleContinue = () => {
    if (step === 1) {
      setStep(2);
      return;
    }

    if (step === 2) {
      if (!displayName.trim()) return;
      setStep(3);
      return;
    }

    const data = {
      language,
      displayName: displayName.trim(),
    };

    localStorage.setItem("vaada_onboarding", JSON.stringify(data));
    onComplete(data);
  };

  return (
    <main className="onboarding">
      <div className="onboarding-content">

        <div className="brand">
          <div className="logo-placeholder">V</div>
          <h1>Vaada</h1>
          <p>Your word matters. Vaada remembers.</p>
        </div>

        <div className="progress">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className={`progress-step ${
                step >= item ? "active" : ""
              }`}
            />
          ))}
        </div>

        {step === 1 && (
          <section>
            <span className="step-label">STEP 1 OF 3</span>
            <h2>Choose language</h2>
            <p className="description">
              Select your preferred language.
              You can use Vaada in your own language.
            </p>

            <div className="language-list">
              {languages.map((item) => (
                <button
                  key={item.code}
                  className={`language-option ${
                    language === item.code ? "selected" : ""
                  }`}
                  onClick={() => setLanguage(item.code)}
                  type="button"
                >
                  <span>{item.label}</span>
                  <span className="radio">
                    {language === item.code ? "●" : "○"}
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        {step === 2 && (
          <section>
            <span className="step-label">STEP 2 OF 3</span>
            <h2>What should we call you?</h2>
            <p className="description">
              Enter your name so others can recognise you
              when you create or confirm an agreement.
            </p>

            <label htmlFor="displayName">Your name</label>
            <input
              id="displayName"
              type="text"
              placeholder="Enter your name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              maxLength={50}
              autoComplete="name"
            />

            <p className="helper-text">
              You can change this later.
            </p>
          </section>
        )}

        {step === 3 && (
          <section>
            <span className="step-label">STEP 3 OF 3</span>
            <h2>How Vaada works</h2>
            <p className="description">
              Every agreement is shared and confirmed
              by both people.
            </p>

            <div className="explanation-list">
              <div className="explanation-item">
                <span className="explanation-icon">01</span>
                <div>
                  <h3>Create an agreement</h3>
                  <p>One person records the agreed details.</p>
                </div>
              </div>

              <div className="explanation-item">
                <span className="explanation-icon">02</span>
                <div>
                  <h3>Review together</h3>
                  <p>The other person receives it and reviews the details.</p>
                </div>
              </div>

              <div className="explanation-item">
                <span className="explanation-icon">03</span>
                <div>
                  <h3>Both confirm</h3>
                  <p>Both people must explicitly confirm the agreement.</p>
                </div>
              </div>

              <div className="explanation-item">
                <span className="explanation-icon">04</span>
                <div>
                  <h3>Keep a record</h3>
                  <p>Both people can keep a record of what was agreed.</p>
                </div>
              </div>
            </div>

            <p className="notice">
              Vaada records mutual understanding.
              An agreement is not confirmed until both parties
              explicitly confirm it.
            </p>
          </section>
        )}

        <div className="onboarding-actions">
          {step > 1 && (
            <button
              className="back-button"
              onClick={() => setStep(step - 1)}
              type="button"
            >
              Back
            </button>
          )}

          <button
            className="primary-button"
            onClick={handleContinue}
            disabled={step === 2 && !displayName.trim()}
            type="button"
          >
            {step === 3 ? "Get started" : "Continue"}
          </button>
          
        </div>

      </div>
    </main>
  );
}

export default Home;
