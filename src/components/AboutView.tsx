/**
 * @license
 * SPDX-License-Identifier: MIT
 */

import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { RenderMarkdown } from "../lib/markdown";
import aboutMarkdown from "../../content/about.md?raw";

interface AboutViewProps {
  onContactClick?: () => void;
}

export function AboutProfile() {
  const [showAvatarInfo, setShowAvatarInfo] = useState(false);

  return (
    <aside aria-label="Profile" className="flex flex-col items-center shrink-0 w-fit mx-auto md:mx-0 gap-3">
      <div className="relative">
        <button
          onClick={() => setShowAvatarInfo((value) => !value)}
          aria-label="Toggle character avatar information"
          aria-expanded={showAvatarInfo}
          aria-controls="avatar-information"
          title="Click to view avatar credit"
          className="w-[116px] h-[116px] sm:w-[136px] sm:h-[136px] rounded-full border border-brand-surface-highest overflow-hidden bg-brand-bg flex items-center justify-center cursor-pointer hover:border-brand-primary/50 transition-all outline-none"
        >
          <img
            src="/assets/images/user-nam8.png"
            alt="Chiikawa HUSTer"
            className="w-full h-full object-cover object-center scale-[1.2]"
          />
        </button>
        {/* Credit card opens to the left of the avatar on mobile & wide screens */}
        <AnimatePresence>
          {showAvatarInfo && (
            <motion.div
              id="avatar-information"
              initial={{ opacity: 0, x: 6 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 6 }}
              transition={{ duration: 0.16 }}
              className="absolute z-20 top-1/2 right-full -translate-y-1/2 mr-2.5 md:top-full md:right-auto md:left-1/2 md:-translate-x-1/2 md:translate-y-0 md:mt-2 md:mr-0 xl:top-1/2 xl:left-auto xl:right-full xl:translate-x-0 xl:-translate-y-1/2 xl:mt-0 xl:mr-3 px-2 sm:px-2.5 py-1.5 rounded bg-brand-surface-low border border-brand-surface-highest text-right md:text-center xl:text-right whitespace-nowrap shadow-sm"
            >
              <div className="font-sans font-medium text-[10.5px] sm:text-[11px] text-brand-primary">Chiikawa HUSTer</div>
              <div className="font-sans text-[9.5px] sm:text-[10px] text-brand-secondary">Edited by Minh Ngọc</div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="font-sans font-medium text-[12.5px] text-brand-primary text-center">Tung Hoang</div>
    </aside>
  );
}

// onContactClick is kept in the props for compatibility with HomeView
export function AboutContent(_props: AboutViewProps) {
  return (
    <div className="min-w-0 w-full">
      <div className="about-content font-sans text-[14.5px] sm:text-[15px] leading-[1.75] text-brand-on-surface space-y-4">
        <RenderMarkdown markdown={aboutMarkdown} fullWidth />
      </div>
    </div>
  );
}
