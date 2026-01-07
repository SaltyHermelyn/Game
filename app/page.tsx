'use client';

import { useEffect, useRef, useState } from 'react';

type ScoreEntry = {
  name: string;
  score: number;
};

export default function Game() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [name, setName] = useState('');
  const [leaderboard, setLeaderboard] = useState<ScoreEntry[]>([]);

  const player = useRef({ x: 50, y: 50, size: 20, speed: 4 });
  const enemies = useRef<any[]>([]);
  const point = useRef({ x: 200, y: 200, size: 10 });
  const keys = useRef<Record<string, boolean>>({});

  /* ===============================
     LOAD LEADERBOARD
  =============================== */
  useEffect(() => {
    fetch('/api/score')
      .then(res => res.json())
      .then(setLeaderboard)
      .catch(() => {});
  }, []);

  /* ===============================
     GAME LOOP
  =============================== */
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const spawnEnemy = () => {
      enemies.current.push({
        x: Math.random() * 380,
        y: Math.random() * 380,
        size: 20,
        speed: 1.2,
      });
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      keys.current[e.key] = true;
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keys.current[e.key] = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    const loop = () => {
      if (gameOver) return;

      ctx.clearRect(0, 0, 400, 400);

      /* PLAYER MOVEMENT */
      if (keys.current['ArrowUp']) player.current.y -= player.current.speed;
      if (keys.current['ArrowDown']) player.current.y += player.current.speed;
      if (keys.current['ArrowLeft']) player.current.x -= player.current.speed;
      if (keys.current['ArrowRight']) player.current.x += player.current.speed;

      // Clamp player to canvas
      player.current.x = Math.max(0, Math.min(380, player.current.x));
      player.current.y = Math.max(0, Math.min(380, player.current.y));

      /* DRAW PLAYER */
      ctx.fillStyle = 'green';
      ctx.fillRect(
        player.current.x,
        player.current.y,
        player.current.size,
        player.current.size
      );

      /* DRAW POINT */
      ctx.fillStyle = 'gold';
      ctx.fillRect(point.current.x, point.current.y, point.current.size, point.current.size);

      /* POINT COLLISION */
      if (
        Math.abs(player.current.x - point.current.x) < 20 &&
        Math.abs(player.current.y - point.current.y) < 20
      ) {
        setScore(s => {
          const newScore = s + 1;
          if (newScore % 3 === 0) spawnEnemy();
          return newScore;
        });

        point.current.x = Math.random() * 380;
        point.current.y = Math.random() * 380;
      }

      /* ENEMIES */
      ctx.fillStyle = 'red';
      enemies.current.forEach(enemy => {
        enemy.x += (player.current.x - enemy.x) * 0.01;
        enemy.y += (player.current.y - enemy.y) * 0.01;

        ctx.fillRect(enemy.x, enemy.y, enemy.size, enemy.size);

        if (
          Math.abs(player.current.x - enemy.x) < 20 &&
          Math.abs(player.current.y - enemy.y) < 20
        ) {
          setGameOver(true);
        }
      });

      requestAnimationFrame(loop);
    };

    loop();

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [gameOver]);

  /* ===============================
     SUBMIT SCORE
  =============================== */
  const submitScore = async () => {
    if (!name.trim()) return;

    await fetch('/api/score', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, score }),
    });

    location.reload();
  };

  /* ===============================
     RENDER
  =============================== */
  return (
    <div style={{ padding: 20 }}>
      <h1>Square Game</h1>

      <canvas
        ref={canvasRef}
        width={400}
        height={400}
        style={{ border: '1px solid black' }}
      />

      <p>Score: {score}</p>

      {gameOver && (
        <div>
          <h2>Game Over</h2>
          <input
            placeholder="Your name"
            value={name}
            onChange={e => setName(e.target.value)}
          />
          <button onClick={submitScore}>Save score</button>
        </div>
      )}

      <h2>Leaderboard</h2>
      <ol>
        {leaderboard.map((entry, i) => (
          <li key={i}>
            {entry.name} – {entry.score}
          </li>
        ))}
      </ol>
    </div>
  );
}
