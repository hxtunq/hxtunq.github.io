/**
 * @license
 * SPDX-License-Identifier: MIT
 */

import { motion } from "motion/react";
import { AboutContent, AboutProfile } from "./AboutView";
import ActivityHeatmap from "./ActivityHeatmap";

export default function HomeView({ onContactClick }: { onContactClick?: () => void }) {
  return (
    <section className="w-full min-h-[calc(100svh-4rem)] flex items-start justify-center px-4 md:px-6 pt-[57px] pb-6 md:pt-[65px] md:pb-8 bg-brand-bg">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: .1, ease: "easeOut" }}
        className="max-w-container-max w-full flex flex-col gap-8 md:gap-12"
      >
        <div className="home-profile-row grid items-start gap-8 md:gap-14">
          <div className="flex justify-start"><AboutProfile /></div>
          <AboutContent onContactClick={onContactClick} />
        </div>

        <div className="mt-[5px]">
          <ActivityHeatmap
            leftHeaderSlot={<h2 className="font-sans text-[12.5px] sm:text-[13.5px] text-brand-secondary font-semibold">My Motivation</h2>}
            leftSlot={
              <blockquote className="flex-1 min-w-0 bg-brand-surface-lowest border border-brand-surface-highest rounded-md px-5 py-3 sm:px-6 sm:py-3.5 shadow-sm flex flex-col justify-between">
                <p className="font-sans text-[12px] sm:text-[12.5px] leading-relaxed text-brand-on-surface-variant text-justify">
                  Biology is like magic, but there's also this saying: <em>"any sufficiently advanced technology is indistinguishable from magic"</em> (Clarke's 3rd law). In other words, biology is probably one of the most advanced technologies that we see but are still struggling to understand (and it is the task of biologists, such as the future you, to crack this tech wide open!).
                </p>
                <footer className="pt-2 text-right font-sans text-[11.5px] sm:text-[12px] text-brand-secondary font-medium">— <cite className="not-italic">Dr. XOONG</cite></footer>
              </blockquote>
            }
          />
        </div>
      </motion.div>
    </section>
  );
}
