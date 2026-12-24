/**
 * @license
 * SPDX-License-Identifier: MIT
 */

interface FooterProps {
  onLinkHighlight?: () => void;
}

export default function Footer({ onLinkHighlight }: FooterProps) {
  return (
    <footer className="relative z-10 w-full bg-brand-bg/45 backdrop-blur-[2px] border-t border-brand-surface-highest/80 mt-12">
      <div className="editorial-shell py-8 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="font-sans text-[12.5px] tracking-wide text-brand-secondary">© 2026 TUNG HOANG</div>

        <div className="flex flex-wrap items-center gap-5 font-sans text-[12px] text-brand-secondary">
          <a href="mailto:hxtunq@gmail.com" className="hover:text-brand-primary underline-offset-4 hover:underline transition-colors">
            Email
          </a>
          <a
            href="https://github.com/hxtunq"
            target="_blank"
            rel="noopener noreferrer"
            onClick={onLinkHighlight}
            className="hover:text-brand-primary underline-offset-4 hover:underline transition-colors"
          >
            GitHub
          </a>
          <a
            href="https://orcid.org"
            target="_blank"
            rel="noopener noreferrer"
            onClick={onLinkHighlight}
            className="hover:text-brand-primary underline-offset-4 hover:underline transition-colors"
          >
            ORCID
          </a>
          <a
            href="https://www.linkedin.com/in/hxtung/"
            target="_blank"
            rel="noopener noreferrer"
            onClick={onLinkHighlight}
            className="hover:text-brand-primary underline-offset-4 hover:underline transition-colors"
          >
            LinkedIn
          </a>
        </div>
      </div>
    </footer>
  );
}
