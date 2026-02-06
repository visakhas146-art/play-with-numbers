import { useEffect, useState, useRef } from 'react';
import Router from 'next/router';
import { submitGameAnswer } from '../api';

export default function Game(){
  const [game, setGame] = useState(null);
  const [index, setIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(30);
  const timerRef = useRef(null);

  useEffect(()=>{
    const g = localStorage.getItem('currentGame');
    if (!g) Router.push('/home'); else setGame(JSON.parse(g));
  },[]);

  useEffect(()=>{
    if (!game) return;
    setTimeLeft(30);
    timerRef.current = setInterval(()=> setTimeLeft(t => { if (t<=1) { clearInterval(timerRef.current); onTimeout(); return 0;} return t-1 }), 1000);
    return ()=> clearInterval(timerRef.current);
  },[game, index]);

  async function submitChoice(choiceIndex){
    clearInterval(timerRef.current);
    const token = localStorage.getItem('token');
    const body = { gameId: game.gameId, qIndex: index, selectedIndex: choiceIndex, timedOut: false };
    try {
      await submitGameAnswer(body, token);
      next();
    } catch (error) {
      console.error(error);
      next();
    }
  }

  async function onTimeout(){
    const token = localStorage.getItem('token');
    const body = { gameId: game.gameId, qIndex: index, selectedIndex: null, timedOut: true };
    try {
      await submitGameAnswer(body, token);
      next();
    } catch (error) {
      console.error(error);
      next();
    }
  }

  function next(){
    if (index+1 >= game.questions.length) {
      Router.push(`/result?gameId=${game.gameId}`);
    } else setIndex(i=>i+1);
  }

  function exitGame(){
    localStorage.removeItem('currentGame');
    Router.push('/home');
  }

  if (!game) return null;
  const q = game.questions[index];
  return (
    <div className="game-container">
      <button className="exit-btn" onClick={exitGame} title="Exit Game">✕</button>
      <div className="game-card">
        <h3>Question {index+1} / 10</h3>
        <div className="equation-row">
          <input value={q.left} readOnly />
          <input value={q.operator} readOnly />
          <input value={q.right} readOnly />
        </div>
        <div className="choices">
          {q.choices.map((c, i)=> (
            <button key={i} className="choice-btn" onClick={()=>submitChoice(i)}>{c}</button>
          ))}
        </div>
        <div className={`timer ${timeLeft <= 10 ? 'warning' : ''}`}>⏱ Time left: {timeLeft}s</div>
      </div>
    </div>
  )
}
