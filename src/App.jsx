import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence, useAnimation } from 'framer-motion';
import confetti from 'canvas-confetti';

const STAGES = {
  INTRO: 0,
  LEVEL_1: 1,
  LEVEL_2: 2,
  LEVEL_3: 3,
  SUCCESS: 4
};

// --- JUICY COMPONENTS ---

const JuicyButton = ({ children, onClick, className = "", style, disabled }) => (
  <motion.button
    whileHover={{ scale: 1.1, rotate: Math.random() * 4 - 2 }}
    whileTap={{ scale: 0.85, rotate: 0 }}
    onClick={onClick}
    disabled={disabled}
    style={style}
    className={`relative transition-colors duration-200 select-none ${className}`}
  >
    {children}
  </motion.button>
);

const ShakeContainer = ({ children, trigger }) => {
  const controls = useAnimation();

  useEffect(() => {
    if (trigger) {
      controls.start({
        x: [0, -10, 10, -10, 10, 0],
        transition: { duration: 0.4 }
      });
    }
  }, [trigger, controls]);

  return <motion.div animate={controls}>{children}</motion.div>;
};

const FloatingText = ({ text, x, y, onComplete }) => (
  <motion.div
    initial={{ opacity: 1, y: 0, scale: 0.5 }}
    animate={{ opacity: 0, y: -50, scale: 1.5 }}
    transition={{ duration: 0.8, ease: "easeOut" }}
    onAnimationComplete={onComplete}
    className="fixed pointer-events-none text-2xl md:text-4xl font-bold text-white z-50 drop-shadow-[2px_2px_0_#000]"
    style={{ left: x, top: y }}
  >
    {text}
  </motion.div>
);

const HUD = ({ level, hearts, title, combo, isMuted, toggleMute }) => (
  <nav className="fixed top-0 left-0 right-0 p-4 flex justify-between items-center z-50 pointer-events-none">
    <div className="bg-white border-4 border-black p-2 shadow-brutal text-sm md:text-base flex gap-4 pointer-events-auto">
      <span>LVL.{level} {title}</span>
      {combo > 1 && (
        <motion.span
          key={combo}
          initial={{ scale: 1.5, color: '#FF0000' }}
          animate={{ scale: 1, color: '#000000' }}
          className="font-bold"
        >
          COMBO x{combo}!
        </motion.span>
      )}
    </div>
    <div className="flex gap-2 pointer-events-auto">
      <button
        onClick={toggleMute}
        className="bg-white border-4 border-black p-2 shadow-brutal hover:bg-gray-100 active:translate-y-1 active:shadow-none transition-all"
      >
        {isMuted ? "🔇" : "🔊"}
      </button>
      <div className="bg-white border-4 border-black p-2 shadow-brutal flex gap-2">
        {Array(hearts).fill(0).map((_, i) => (
          <motion.span
            key={i}
            animate={{ scale: [1, 1.2, 1] }}
            transition={{ repeat: Infinity, duration: 0.8, delay: i * 0.2 }}
            className="text-red-500"
          >
            ❤
          </motion.span>
        ))}
      </div>
    </div>
  </nav>
);

const GameContainer = ({ children, bgInfo, className = "" }) => (
  <div className={`min-h-screen w-full flex flex-col items-center justify-center p-4 transition-colors duration-1000 ${bgInfo} ${className}`}>
    <div className="w-full max-w-2xl relative">
      {children}
    </div>
  </div>
);

const BrutalBox = ({ children, className = "" }) => (
  <motion.div
    initial={{ scale: 0.8, opacity: 0, y: 50 }}
    animate={{ scale: 1, opacity: 1, y: 0 }}
    exit={{ scale: 1.1, opacity: 0, y: -50 }}
    transition={{ type: "spring", bounce: 0.4 }}
    className={`bg-white border-4 border-black shadow-brutal p-6 md:p-10 ${className}`}
  >
    {children}
  </motion.div>
);

const Toast = ({ message }) => (
  <AnimatePresence>
    {message && (
      <motion.div
        initial={{ y: 50, opacity: 0, scale: 0.5, rotate: -5 }}
        animate={{ y: 0, opacity: 1, scale: 1, rotate: 0 }}
        exit={{ y: 50, opacity: 0, scale: 0.5, rotate: 5 }}
        className="fixed bottom-10 left-1/2 -translate-x-1/2 bg-black text-white border-4 border-white p-4 shadow-brutal z-50 text-center pointer-events-none text-xl md:text-2xl whitespace-nowrap"
      >
        {message}
      </motion.div>
    )}
  </AnimatePresence>
);

export default function App() {
  const [level, setLevel] = useState(STAGES.INTRO);
  const [toastMsg, setToastMsg] = useState("");
  const [popups, setPopups] = useState([]); // {id, text, x, y}

  // Audio State
  const audioRef = useRef(null);
  const [isMuted, setIsMuted] = useState(false);

  // Initialize Audio
  useEffect(() => {
    // Create audio object only once
    const audio = new Audio('/8-bit-romance.mp3');
    audio.loop = true;
    audio.volume = 0.5;
    audioRef.current = audio;

    // Try autoplay
    audio.play().catch(() => {
      // Expected to fail without interaction, ignore
    });

    return () => {
      audio.pause();
      audio.src = "";
    };
  }, []);

  // Handle Mute
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.muted = isMuted;
    }
  }, [isMuted]);

  const toggleMute = () => setIsMuted(prev => !prev);

  // Shared State
  const [shakeTrigger, setShakeTrigger] = useState(0);

  // Level 1 State
  const [hasKey, setHasKey] = useState(false);

  // Level 2 State
  const [climbProgress, setClimbProgress] = useState(0);
  const [combo, setCombo] = useState(0);
  const [comboTimeout, setComboTimeout] = useState(null);

  // Level 3 State
  const [noBtnPos, setNoBtnPos] = useState({ top: 'auto', left: 'auto' });
  const [isNoBtnAbsolute, setIsNoBtnAbsolute] = useState(false);

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(""), 1500);
  };

  const addPopup = (text, e) => {
    const id = Date.now() + Math.random();
    // Default to center if no event
    const x = e ? e.clientX : window.innerWidth / 2;
    const y = e ? e.clientY : window.innerHeight / 2;
    setPopups(prev => [...prev, { id, text, x, y }]);
  };

  const removePopup = (id) => {
    setPopups(prev => prev.filter(p => p.id !== id));
  };

  const triggerShake = () => setShakeTrigger(t => t + 1);

  const handleNextLevel = () => {
    // Ensure audio plays on interaction if it hasn't started
    if (level === STAGES.INTRO && audioRef.current && audioRef.current.paused) {
      audioRef.current.play().catch(e => console.warn("Audio play blocked:", e));
    }

    // Reset transient states
    setCombo(0);
    setLevel(l => l + 1);
  };

  // --- STAGE COMPONENTS ---

  const Intro = () => (
    <div className="flex flex-col items-center gap-8 text-center bg-black min-h-screen w-full justify-center p-4">
      <motion.h1
        animate={{ scale: [1, 1.05, 1], textShadow: ["4px 4px 0px #C25E00", "6px 6px 0px #FF0000", "4px 4px 0px #C25E00"] }}
        transition={{ duration: 0.5, repeat: Infinity }}
        className="text-white text-3xl md:text-5xl leading-relaxed cursor-default"
      >
        PLAYER SELECT:<br /><span className="text-yellow-400">COOKIE</span>
      </motion.h1>
      <JuicyButton
        onClick={handleNextLevel}
        className="bg-white text-black px-10 py-6 border-4 border-gray-400 shadow-[8px_8px_0_0_#fff] text-2xl hover:shadow-[4px_4px_0_0_#fff]"
      >
        START GAME
      </JuicyButton>
    </div>
  );

  const LevelOne = () => {
    const handleWrongClick = (e, msg) => {
      triggerShake();
      showToast(msg);
      addPopup("NOPE", e);
    };

    return (
      <GameContainer bgInfo="bg-level1-bg">
        <HUD level="1" hearts={1} title="HOME" combo={0} isMuted={isMuted} toggleMute={toggleMute} />
        <ShakeContainer trigger={shakeTrigger}>
          <BrutalBox>
            <h2 className="text-xl md:text-2xl mb-4 text-center">LOCKED OUT!</h2>
            <p className="mb-8 text-gray-600 text-center leading-loose">
              "Find the key! Mash stuff until it works!"
            </p>

            {!hasKey ? (
              <div className="flex justify-center gap-4 md:gap-8 flex-wrap">
                <JuicyButton
                  onClick={(e) => handleWrongClick(e, "Just dirt. 🌿")}
                  className="text-4xl md:text-6xl p-6 border-2 border-transparent hover:border-black rounded-xl bg-orange-100"
                >
                  🪴
                </JuicyButton>
                <JuicyButton
                  onClick={(e) => handleWrongClick(e, "Meow? 🐈")}
                  className="text-4xl md:text-6xl p-6 border-2 border-transparent hover:border-black rounded-xl bg-orange-100"
                >
                  🐈
                </JuicyButton>
                <JuicyButton
                  onClick={(e) => {
                    setHasKey(true);
                    showToast("FOUND IT! 🔑");
                    addPopup("NICE!", e);
                    confetti({ particleCount: 50, spread: 50, origin: { y: 0.7 } });
                  }}
                  className="text-4xl md:text-6xl p-6 border-2 border-transparent hover:border-black rounded-xl bg-orange-100"
                >
                  🚪
                </JuicyButton>
              </div>
            ) : (
              <div className="text-center flex flex-col items-center gap-6">
                <motion.div
                  initial={{ scale: 0, rotate: -180 }}
                  animate={{ scale: 1.5, rotate: 0 }}
                  className="text-6xl"
                >
                  🔓
                </motion.div>
                <JuicyButton
                  onClick={handleNextLevel}
                  className="bg-level1-accent text-white px-6 py-3 border-4 border-black shadow-brutal"
                >
                  ENTER HOUSE &rarr;
                </JuicyButton>
              </div>
            )}
          </BrutalBox>
        </ShakeContainer>
      </GameContainer>
    );
  };

  const LevelTwo = () => {
    const handleClimb = (e) => {
      // Combo Logic
      setCombo(c => c + 1);
      clearTimeout(comboTimeout);
      setComboTimeout(setTimeout(() => setCombo(0), 1000));

      const bonus = combo > 5 ? 2 : 1;
      const progressToAdd = 10 * bonus;

      const newProgress = Math.min(climbProgress + progressToAdd, 100);
      setClimbProgress(newProgress);

      // Feedback
      if (combo > 2) addPopup(`x${combo}!`, e);
      if (newProgress < 100) triggerShake(); // Slight rumble for impact

      if (newProgress === 100 && climbProgress < 100) {
        showToast("SUMMIT CONQUERED! 🚩");
        confetti({ particleCount: 150, spread: 100 });
      }
    };

    return (
      <GameContainer bgInfo={combo > 10 ? "bg-red-200" : "bg-level2-bg text-level2-accent"}>
        <HUD level="2" hearts={2} title="THE CLIMB" combo={combo} isMuted={isMuted} toggleMute={toggleMute} />
        <ShakeContainer trigger={shakeTrigger}>
          <BrutalBox>
            <h2 className="text-xl md:text-2xl mb-4 text-center">MASH TO CLIMB!</h2>
            <p className="mb-8 text-center leading-loose">
              "Don't stop! Keep the combo alive!"
            </p>

            <div className="w-full h-12 border-4 border-black mb-8 relative bg-white overflow-hidden">
              <motion.div
                className="h-full bg-blue-500"
                initial={{ width: 0 }}
                animate={{ width: `${climbProgress}%` }}
                transition={{ type: 'spring', bounce: 0, duration: 0.2 }}
              />
              <div className="absolute top-0 left-0 w-full h-full flex items-center justify-center font-bold text-lg mix-blend-difference text-white">
                {climbProgress}%
              </div>
            </div>

            <div className="text-center h-24">
              {climbProgress < 100 ? (
                <JuicyButton
                  onClick={handleClimb}
                  className="bg-blue-500 text-white px-10 py-5 text-2xl border-4 border-black shadow-brutal hover:bg-blue-400 active:bg-blue-600 w-full"
                >
                  CLIMB!! ⛏️
                </JuicyButton>
              ) : (
                <JuicyButton
                  onClick={handleNextLevel}
                  className="bg-green-500 text-white px-8 py-4 border-4 border-black shadow-brutal w-full"
                >
                  NEXT LEVEL &rarr;
                </JuicyButton>
              )}
            </div>
          </BrutalBox>
        </ShakeContainer>
      </GameContainer>
    );
  };

  const LevelThree = () => {
    const moveNoButton = () => {
      setIsNoBtnAbsolute(true);
      const x = Math.random() * (window.innerWidth - 150);
      const y = Math.random() * (window.innerHeight - 80);
      setNoBtnPos({ top: `${y}px`, left: `${x}px` });
      triggerShake(); // Screen shake when it runs away
      addPopup("GLITCH!", { clientX: x, clientY: y }); // Fake localized popup
    };

    const handleYes = () => {
      setLevel(STAGES.SUCCESS);
      const end = Date.now() + 5000;
      const colors = ['#bb0000', '#ffffff'];

      (function frame() {
        confetti({
          particleCount: 2,
          angle: 60,
          spread: 55,
          origin: { x: 0 },
          colors: colors
        });
        confetti({
          particleCount: 2,
          angle: 120,
          spread: 55,
          origin: { x: 1 },
          colors: colors
        });

        if (Date.now() < end) {
          requestAnimationFrame(frame);
        }
      }());
    };

    return (
      <GameContainer bgInfo="bg-level3-bg" className="overflow-hidden">
        <HUD level="3" hearts={3} title="FINAL BOSS" combo={0} isMuted={isMuted} toggleMute={toggleMute} />
        <ShakeContainer trigger={shakeTrigger}>
          <BrutalBox className="flex flex-col items-center">
            <motion.h2
              animate={{ scale: [1, 1.1, 1], rotate: [0, 2, -2, 0] }}
              transition={{ repeat: Infinity, duration: 2 }}
              className="text-2xl md:text-3xl mb-8 text-center text-level3-accent"
            >
              WILL YOU BE MY VALENTINE?
            </motion.h2>

            <div className="flex gap-8 justify-center w-full relative h-32 items-center">
              <JuicyButton
                onClick={handleYes}
                className="bg-level3-accent text-white px-10 py-5 border-4 border-black shadow-brutal z-10 text-2xl"
              >
                YES! 💖
              </JuicyButton>

              <motion.button
                onMouseEnter={moveNoButton}
                onClick={moveNoButton}
                style={isNoBtnAbsolute ? { position: 'fixed', ...noBtnPos } : {}}
                className="bg-gray-400 text-white px-8 py-4 border-4 border-black shadow-brutal cursor-not-allowed absolute md:static"
                animate={isNoBtnAbsolute ? { opacity: [1, 0.5, 1], x: [0, 5, -5, 0] } : {}}
              >
                NO 🏃‍♂️
              </motion.button>
            </div>
          </BrutalBox>
        </ShakeContainer>
      </GameContainer>
    );
  };

  const Success = () => (
    <div className="min-h-screen bg-pink-200 flex flex-col items-center justify-center p-4 text-center relative overflow-hidden">
      <div className="absolute inset-0 opacity-20 pointer-events-none">
        {/* Background Pattern */}
        {Array(20).fill(0).map((_, i) => (
          <motion.div
            key={i}
            initial={{ y: -100, x: Math.random() * window.innerWidth }}
            animate={{ y: window.innerHeight + 100 }}
            transition={{ duration: Math.random() * 5 + 5, repeat: Infinity, ease: 'linear' }}
            className="absolute text-4xl"
          >
            💖
          </motion.div>
        ))}
      </div>

      <motion.div
        initial={{ scale: 0, rotate: 180 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: "spring", bounce: 0.6 }}
        className="bg-white border-4 border-black p-8 shadow-brutal-lg max-w-lg z-10"
      >
        <motion.h1
          animate={{ scale: [1, 1.2, 1] }}
          transition={{ repeat: Infinity, duration: 0.5 }}
          className="text-4xl md:text-5xl text-level3-accent mb-6"
        >
          SHE SAID YES!
        </motion.h1>
        <p className="leading-loose mb-8 text-xl">
          GAME OVER!<br />COOKIE WINS THE HEART. 🏆
        </p>
        <JuicyButton
          onClick={() => window.location.reload()}
          className="text-sm underline text-gray-400 hover:text-black bg-transparent border-0 shadow-none hover:shadow-none"
        >
          New Game?
        </JuicyButton>
      </motion.div>
    </div>
  );

  return (
    <>
      {popups.map(p => (
        <FloatingText
          key={p.id}
          text={p.text}
          x={p.x}
          y={p.y}
          onComplete={() => removePopup(p.id)}
        />
      ))}
      <Toast message={toastMsg} />
      <AnimatePresence mode="wait">
        {level === STAGES.INTRO && (
          <motion.div key="intro" exit={{ y: -1000, opacity: 0 }} transition={{ duration: 0.5 }}>
            <Intro />
          </motion.div>
        )}
        {level === STAGES.LEVEL_1 && (
          <motion.div key="l1" initial={{ x: 1000, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -1000, opacity: 0 }} transition={{ type: 'spring', bounce: 0.3 }}>
            <LevelOne />
          </motion.div>
        )}
        {level === STAGES.LEVEL_2 && (
          <motion.div key="l2" initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 1.5, opacity: 0 }} transition={{ type: 'spring', bounce: 0.3 }}>
            <LevelTwo />
          </motion.div>
        )}
        {level === STAGES.LEVEL_3 && (
          <motion.div key="l3" initial={{ rotate: 180, scale: 0 }} animate={{ rotate: 0, scale: 1 }} exit={{ opacity: 0 }} transition={{ type: 'spring', duration: 0.8 }}>
            <LevelThree />
          </motion.div>
        )}
        {level === STAGES.SUCCESS && (
          <motion.div key="success" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <Success />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
