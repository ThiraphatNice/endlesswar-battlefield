"use client";

import { useState } from "react";
import styles from "./start-screen.module.css";

export function StartButton() {
  const [isWaiting, setIsWaiting] = useState(false);

  return (
    <div className={styles.startAction}>
      <button
        className={styles.startButton}
        type="button"
        aria-describedby="game-status"
        onClick={() => setIsWaiting(true)}
      >
        <span className={styles.buttonDiamond} aria-hidden="true" />
        <span>Start Game</span>
      </button>
      <p id="game-status" className={styles.gameStatus} role="status">
        {isWaiting ? "The battlefield is being prepared. See you soon." : "Your next adventure awaits."}
      </p>
    </div>
  );
}
