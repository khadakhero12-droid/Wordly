import { useState, useEffect, useCallback } from 'react';
import GameBoard from './components/GameBoard';
import Keyboard from './components/Keyboard';
import Modal from './components/Modal';
import { WORDS } from './words';
import { getKeyStatuses } from './utils/evaluate';
import './App.css';

const WORD_LENGTH = 5;
const MAX_GUESSES = 6;
const pickWord = () => WORDS[Math.floor(Math.random() * WORDS.length)];

export default function App() {
  const [solutionWord, setSolutionWord] = useState(pickWord);
  const [currentGuess, setCurrentGuess] = useState('');
  const [pastGuesses, setPastGuesses] = useState([]);
  const [gameStatus, setGameStatus] = useState('IN_PROGRESS'); // IN_PROGRESS | WON | LOST
  const [message, setMessage] = useState('');
  const [showModal, setShowModal] = useState(false);

  // Handles both physical and virtual key input
  const handleKey = useCallback(
    (key) => {
      if (gameStatus !== 'IN_PROGRESS') return; // halt input after game over

      if (key === 'BACKSPACE') {
        setCurrentGuess((prev) => prev.slice(0, -1));
        return;
      }

      if (key === 'ENTER') {
        if (currentGuess.length < WORD_LENGTH) {
          setMessage('Not enough letters');
          return;
        }
        const updated = [...pastGuesses, currentGuess];
        setPastGuesses(updated);
        setCurrentGuess('');

        if (currentGuess === solutionWord) {
          setGameStatus('WON');
        } else if (updated.length >= MAX_GUESSES) {
          setGameStatus('LOST');
        }
        return;
      }

      if (/^[A-Z]$/.test(key) && currentGuess.length < WORD_LENGTH) {
        setCurrentGuess((prev) => prev + key);
      }
    },
    [gameStatus, currentGuess, pastGuesses, solutionWord]
  );

  // Physical keyboard listener (re-attached whenever handleKey changes, cleaned up each time)
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Enter') {
        e.preventDefault();
        handleKey('ENTER');
      } else if (e.key === 'Backspace') {
        handleKey('BACKSPACE');
      } else if (/^[a-zA-Z]$/.test(e.key)) {
        handleKey(e.key.toUpperCase());
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleKey]);

  // Auto-clear toast message
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => setMessage(''), 1500);
    return () => clearTimeout(t);
  }, [message]);

  // Show the modal after the tile flip animation finishes
  useEffect(() => {
    if (gameStatus === 'IN_PROGRESS') {
      setShowModal(false);
      return;
    }
    const t = setTimeout(() => setShowModal(true), 1600);
    return () => clearTimeout(t);
  }, [gameStatus]);

  const restart = () => {
    setSolutionWord(pickWord());
    setCurrentGuess('');
    setPastGuesses([]);
    setGameStatus('IN_PROGRESS');
    setMessage('');
    setShowModal(false);
  };

  const keyStatuses = getKeyStatuses(pastGuesses, solutionWord);

  return (
    <div className="app">
      <h1 className="title">WORDLE</h1>
      <div className="toast-area">{message && <div className="toast">{message}</div>}</div>

      <GameBoard
        pastGuesses={pastGuesses}
        currentGuess={currentGuess}
        solutionWord={solutionWord}
        maxGuesses={MAX_GUESSES}
      />

      <Keyboard keyStatuses={keyStatuses} onKey={handleKey} />

      {showModal && (
        <Modal
          status={gameStatus}
          solutionWord={solutionWord}
          guessesUsed={pastGuesses.length}
          onRestart={restart}
        />
      )}
    </div>
  );
}