import { motion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { useState } from "react";
import Footer from "@/components/Footer";

const faqs = [
  {
    q: "What is Akira+?",
    a: "Akira+ is a premium anime streaming platform offering a curated library of anime series with high-quality video playback, watchlist management, and personalized recommendations.",
  },
  {
    q: "Is Akira+ free to use?",
    a: "Akira+ offers both free and premium tiers. Free users can browse the catalog and watch select episodes. Premium members get unlimited access to all content in HD and 4K quality.",
  },
  {
    q: "How do I create an account?",
    a: "Click the 'Sign Up' button in the navigation bar. Enter your email and create a password. You'll receive a verification email — click the link to activate your account.",
  },
  {
    q: "Can I watch on multiple devices?",
    a: "Yes! Akira+ works on any modern web browser across desktop, tablet, and mobile devices. Your watch progress syncs automatically across all devices.",
  },
  {
    q: "How does the watchlist work?",
    a: "Click the '+' or 'Add to List' button on any anime page to save it to your personal watchlist. Access your watchlist anytime from the navigation menu.",
  },
  {
    q: "What video quality is available?",
    a: "We support up to 1080p Full HD streaming. Quality adapts automatically based on your internet connection, but you can manually select your preferred quality in the video player settings.",
  },
  {
    q: "Are subtitles available?",
    a: "Yes, we provide subtitles for our content. Subtitle availability varies by title — check the player controls for subtitle options when watching.",
  },
  {
    q: "How do I report a problem?",
    a: "Visit our Contact page to reach out via email or use the live support chat. Our team typically responds within 24 hours.",
  },
  {
    q: "Can I request a specific anime?",
    a: "Absolutely! Use the support chat on our Contact page or email us with your request. We're always looking to expand our library based on community feedback.",
  },
  {
    q: "How do I delete my account?",
    a: "Go to Settings and look for account management options, or contact our support team for assistance with account deletion.",
  },
];

const FAQItem = ({ q, a, index }: { q: string; a: string; index: number }) => {
  const [open, setOpen] = useState(false);
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04 }}
      className="border border-border rounded-xl overflow-hidden"
    >
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between p-5 text-left hover:bg-secondary/50 transition-colors"
      >
        <span className="font-medium text-foreground text-sm pr-4">{q}</span>
        <ChevronDown
          size={18}
          className={`text-muted-foreground flex-shrink-0 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          className="px-5 pb-5"
        >
          <p className="text-sm text-muted-foreground leading-relaxed">{a}</p>
        </motion.div>
      )}
    </motion.div>
  );
};

const FAQPage = () => (
  <main className="min-h-screen bg-background pt-24 pb-12">
    <div className="container mx-auto px-4 max-w-3xl">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="font-display text-3xl font-bold text-foreground mb-2">Frequently Asked Questions</h1>
        <p className="text-muted-foreground mb-8">Everything you need to know about Akira+.</p>
        <div className="space-y-3">
          {faqs.map((faq, i) => (
            <FAQItem key={i} q={faq.q} a={faq.a} index={i} />
          ))}
        </div>
      </motion.div>
    </div>
    <Footer />
  </main>
);

export default FAQPage;
