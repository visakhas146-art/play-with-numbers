import { useEffect, useState } from 'react';
import Router from 'next/router';
import { getGameResult } from '../api';
import { useToast, ToastContainer } from '../hooks/useToast';

export default function Result(){
  const [result, setResult] = useState(null);
  const { toasts, showToast } = useToast();

  useEffect(()=>{
    const params = new URLSearchParams(window.location.search);
    const gameId = params.get('gameId');
    const token = localStorage.getItem('token');
    if (!gameId) return Router.push('/home');
    getGameResult(gameId, token)
      .then(res => { setResult(res.data); })
      .catch(err => { console.error(err); showToast('Failed to load results', 'error'); setTimeout(() => Router.push('/home'), 1000); });
  },[]);

  if (!result) return <div style={{minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', background:'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'}}>Loading...</div>;
  return (
    <div className="result-container">
      <div className="result-card">
        <h2>Your Result: {result.score}/10 ⭐</h2>
        <table border={1} cellPadding={6} style={{width:'100%'}}>
          <thead><tr><th>#</th><th>Equation</th><th>Choices</th><th>Selected</th><th>Correct</th><th>Timed Out</th></tr></thead>
          <tbody>
            {result.rows.map((r, idx)=> (
              <tr key={idx}>
                <td>{idx+1}</td>
                <td><strong>{r.left} {r.operator} {r.right}</strong> = {r.correct_answer}</td>
                <td>{r.choices.join(', ')}</td>
                <td>{r.selected_index===null?'-':r.choices[r.selected_index]}</td>
                <td style={{color: r.correct ? '#27ae60' : '#e74c3c', fontWeight: 'bold'}}>{r.correct? '✓':'✗'}</td>
                <td>{r.timed_out? '⏱ Yes':'-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div style={{marginTop:30, textAlign:'center'}}><button onClick={()=>Router.push('/home')} className="btn-primary">Return Home</button></div>
      </div>
      <ToastContainer toasts={toasts} onRemove={() => {}} />
    </div>
  )
}
