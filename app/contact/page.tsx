import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export const metadata = { title: "Contact" };

export default function Contact() {
  return (
    <div className="page-shell section-shell">
      <div className="page-kicker">CONTACT / GET IN TOUCH</div>
      <h1 className="page-title">Have a project<br /><em>in mind?</em></h1>
      <p className="page-lede">
        The best place to start is with a little context about your business
        and what you would like to achieve.
      </p>
      <div className="contact-panel">
        <span className="eyebrow">PROJECT INQUIRIES</span>
        <p>
          The project form creates a structured brief that you can review,
          copy, and download. It does not send an inquiry to Redevella yet.
        </p>
        <Link className="button button-dark" href="/start">
          Start a project inquiry <ArrowUpRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
