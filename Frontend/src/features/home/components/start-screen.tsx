import Image from "next/image";
import gameLogo from "@/assets/brand/Endless War Battlefield-LogoWhiteBG.png";
import { AuthControls } from "@/features/auth/components/auth-controls";
import { StartButton } from "./start-button";
import styles from "./start-screen.module.css";

export function StartScreen() {
  return (
    <main className={styles.screen}>
      <div className={styles.artwork} aria-hidden="true">
        <Image
          src="/images/characters/yuki-moonlit-command.png"
          alt=""
          fill
          priority
          sizes="(max-width: 760px) 100vw, 72vw"
          className={styles.characterImage}
        />
      </div>
      <div className={styles.atmosphere} aria-hidden="true" />

      <header className={styles.header}>
        <div className={styles.brandMark} aria-label="Endless War Battlefield">
          <span className={styles.headerTitle}>ENDLESS WAR<span>BATTLEFIELD</span></span>
        </div>
        <AuthControls />
      </header>

      <section className={styles.content} aria-labelledby="game-title">
        <p className={styles.eyebrow}><span aria-hidden="true" />KINGDOM&apos;S BATTLE CARD GAME</p>
        <h1 id="game-title" className={styles.title}>
          <span className="sr-only">Endless War Battlefield</span>
          <Image
            src={gameLogo}
            alt=""
            unoptimized
            priority
            sizes="(max-width: 760px) 90vw, 560px"
            className={styles.logo}
          />
        </h1>
        <div className={styles.divider} aria-hidden="true"><span /></div>
        <p className={styles.tagline}>Every card holds power.<br />Every choice shapes the battle.</p>
        <p className={styles.description}>Step into a world of strategy and forge a legend of your own.</p>
        <StartButton />
      </section>

      <aside className={styles.characterCaption} aria-label="Featured character">
        <span className={styles.captionLine} aria-hidden="true" />
        <p>YUUKI VERMIEL<span>THE UNWANTED KING</span></p>
      </aside>

      <footer className={styles.footer}>
        <span>ENDLESS WAR BATTLEFIELD</span>
        <span className={styles.footerDiamond} aria-hidden="true">◇</span>
        <span>IN DEVELOPMENT</span>
      </footer>
    </main>
  );
}
