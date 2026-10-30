/**
 * @license
 * SPDX-License-Identifier: MIT
 */

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Calendar, Mail, MapPin, ExternalLink, Clock3, UserRound, Languages } from "lucide-react";
import { RenderMarkdown } from "../lib/markdown";
import aboutMarkdown from "../../content/about.md?raw";

interface AboutViewProps {
  onContactClick?: () => void;
}

const localTime = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Ho_Chi_Minh",
  hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});
const showProfileDetails = false;

export function AboutProfile() {
  const [showAvatarInfo, setShowAvatarInfo] = useState(false);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    if (!showProfileDetails) return;
    const interval = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(interval);
  }, []);

  return (
    <aside aria-label="Profile" className="flex flex-col items-center shrink-0">
      <div className="relative">
        <button
          onClick={() => setShowAvatarInfo(value => !value)}
          aria-label="Toggle character avatar information"
          aria-expanded={showAvatarInfo}
          aria-controls="avatar-information"
          title="Click to view avatar details"
          className="w-[148px] h-[148px] sm:w-[198px] sm:h-[198px] md:w-[214px] md:h-[214px] rounded-full border-2 border-brand-surface-highest overflow-hidden shadow-sm bg-brand-bg flex items-center justify-center cursor-pointer hover:border-brand-primary/60 transition-all outline-none focus:ring-2 focus:ring-brand-primary/20"
        >
          <img src="/assets/images/user-nam8.png" alt="Chiikawa HUSTer" className="w-full h-full object-cover object-center scale-[1.2] sm:scale-[1.22]" />
        </button>
        <AnimatePresence>
          {showAvatarInfo && (
            <motion.div
              id="avatar-information"
              initial={{ opacity: 0, x: 4 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 4 }}
              transition={{ duration: .18 }}
              style={{ left: "max(-160px, calc(12px - max(16px, calc((100vw - 1120px) / 2))))" }}
              className="absolute top-1/2 -translate-y-1/2 z-30 w-[148px] px-3.5 py-2 rounded-md bg-brand-surface-lowest/95 backdrop-blur-xs border border-brand-surface-highest shadow-md text-right whitespace-nowrap"
            >
              <div className="font-sans font-semibold text-[11.5px] text-brand-primary">Chiikawa HUSTer</div>
              <div className="font-sans text-[10px] text-brand-secondary mt-0.5">(Edited by Minh Ngọc)</div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      {showProfileDetails && <div className="mt-5 space-y-2.5 font-sans text-[12.5px] text-brand-secondary">
        <div className="flex items-center gap-3 whitespace-nowrap">
          <div className="flex items-center gap-1.5"><Clock3 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" /><time dateTime={now.toISOString()} className="tabular-nums">{localTime.format(now)} (UTC+7)</time></div>
          <div className="flex items-center gap-1.5"><UserRound className="w-3.5 h-3.5 shrink-0" aria-hidden="true" /><span>he/him</span></div>
        </div>
        <div className="flex items-center gap-2"><Languages className="w-3.5 h-3.5 shrink-0" aria-hidden="true" /><span>Vietnamese/English</span></div>
      </div>}
    </aside>
  );
}

export function AboutContent({ onContactClick }: AboutViewProps) {
  const showContactActions = false;
  const calendarUrl = "https://calendar.app.google/hPtV7Dy8gpNQLtAS7";
  const favPlaceUrl = "https://maps.app.goo.gl/UmcaU3WdBH1uFqth8";

  return (
    <div className="min-w-0 w-full space-y-6">
        <div>
          <h1 className="font-sans text-[18px] sm:text-[21px] font-bold text-brand-primary tracking-tight mb-4">
            About Me &amp; This Website
          </h1>
          <div className="about-content font-sans text-[14.5px] sm:text-[15.5px] leading-relaxed text-brand-on-surface-variant space-y-4 text-justify [&_p]:text-justify">
            <RenderMarkdown markdown={aboutMarkdown} fullWidth />
          </div>
        </div>

        {/* Action Buttons: Get in Touch + My Availability + My Fav Place */}
        {showContactActions && <div className="flex flex-wrap items-center gap-3 pt-3">
          {onContactClick && (
            <button
              onClick={onContactClick}
              className="font-sans font-medium text-[12px] sm:text-[12.5px] tracking-wider uppercase bg-brand-surface-low border border-brand-surface-highest text-brand-primary hover:border-brand-primary/60 hover:bg-brand-surface-lowest transition-all px-5 py-2.5 cursor-pointer outline-none rounded-[0.25rem] flex items-center gap-2 shadow-xs group"
            >
              <Mail className="w-4 h-4 text-brand-secondary group-hover:text-brand-accent transition-colors" />
              <span>Get in Touch</span>
            </button>
          )}

          <a
            href={calendarUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="font-sans font-medium text-[12px] sm:text-[12.5px] tracking-wider uppercase bg-brand-surface-low border border-brand-surface-highest text-brand-primary hover:border-brand-primary/60 hover:bg-brand-surface-lowest transition-all px-5 py-2.5 outline-none rounded-[0.25rem] flex items-center gap-2 shadow-xs group cursor-pointer"
          >
            <Calendar className="w-4 h-4 text-brand-secondary group-hover:text-brand-accent transition-colors" />
            <span>My Availability</span>
            <ExternalLink className="w-3.5 h-3.5 text-brand-secondary/60 group-hover:text-brand-accent transition-colors ml-0.5" />
          </a>

          <a
            href={favPlaceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="font-sans font-medium text-[12px] sm:text-[12.5px] tracking-wider uppercase bg-brand-surface-low border border-brand-surface-highest text-brand-primary hover:border-brand-primary/60 hover:bg-brand-surface-lowest transition-all px-5 py-2.5 outline-none rounded-[0.25rem] flex items-center gap-2 shadow-xs group cursor-pointer"
          >
            <MapPin className="w-4 h-4 text-brand-secondary group-hover:text-brand-accent transition-colors" />
            <span>Where to Find Me</span>
            <ExternalLink className="w-3.5 h-3.5 text-brand-secondary/60 group-hover:text-brand-accent transition-colors ml-0.5" />
          </a>
        </div>}
    </div>
  );
}
