/**
 * @license
 * SPDX-License-Identifier: MIT
 */

import { motion } from "motion/react";
import { AboutContent, AboutProfile } from "./AboutView";

const showMotivation = false;

export default function HomeView({ onContactClick }: { onContactClick?: () => void }) {
  return (
    <section id="home-profile" className="w-full">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.2, ease: "easeOut" }}
        className="editorial-shell pt-10 md:pt-14 pb-10 space-y-10"
      >
        <div className="editorial-grid items-start">
          <AboutProfile />
          <AboutContent onContactClick={onContactClick} />
        </div>

        {showMotivation && (
          <div className="editorial-grid pt-6 border-t border-brand-surface-highest">
            <div className="font-mono text-[10.5px] uppercase tracking-wider text-brand-secondary">
              Epigraph
            </div>
            <blockquote className="border-l-2 border-brand-surface-highest pl-4 py-1">
              <p className="font-serif italic text-[15px] leading-relaxed text-brand-on-surface-variant">
                Biology is like magic, but there's also this saying: “any sufficiently advanced technology is indistinguishable from magic” (Clarke's 3rd law). In other words, biology is probably one of the most advanced technologies that we see but are still struggling to understand.
              </p>
              <footer className="pt-2 font-mono text-[11px] text-brand-secondary">
                — Dr. XOONG
              </footer>
            </blockquote>
          </div>
        )}
      </motion.div>
    </section>
  );
}
